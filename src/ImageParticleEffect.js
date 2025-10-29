// src/ImageParticleEffect.js

// --- 1. SHADER CODE (from app/lib/shaders.js) ---
const vertexShader = `
    precision highp float;
    uniform vec2 u_resolution;
    attribute vec2 a_position;
    attribute vec4 a_color;
    varying vec4 v_color;
    void main() {
        vec2 zeroToOne = a_position / u_resolution;
        vec2 clipSpace = (zeroToOne * 2.0 - 1.0);
        v_color = a_color;
        gl_Position = vec4(clipSpace * vec2(1.0, -1.0), 0.0, 1.0);
        gl_PointSize = 3.5;
    }
`;

const fragmentShader = `
    precision highp float;
    varying vec4 v_color;
    void main() {
        if (v_color.a < 0.01) discard;
        vec2 coord = gl_PointCoord - vec2(0.5);
        float dist = length(coord);
        float alpha = 1.0 - smoothstep(0.0, 0.4, dist);
        gl_FragColor = vec4(v_color.rgb, min(1.0, v_color.a * alpha * 2.0));
    }
`;

// --- 2. THE VANILLA JS CLASS ---
export class ImageParticleEffect {
    constructor(containerElement, options = {}) {
        if (!containerElement) {
            console.error('No container element provided.');
            return;
        }
        this.container = containerElement;

        // --- Class Properties (replaces React state and refs) ---
        this.canvas = document.createElement('canvas');
        this.gl = null;
        this.program = null;
        this.particles = [];
        this.positionBuffer = null;
        this.colorBuffer = null;
        this.positionArray = null;
        this.animationFrameId = null;
        this.animationCount = 180;
        this.mouse = { x: -9999, y: -9999 };
        this.lastTime = 0;
        this.vao = null;
        this.vaoExt = null;
        this.isMobile = window.innerWidth < 768;

        // --- Configuration (replaces config object and props) ---
        this.options = {
            logoPath: options.img,
            logoSize: this.isMobile ? (options.imageSize || 750) / 1.25 : (options.imageSize || 750),
            particleDensity: options.particleDensity || 1.5,
            distortionRadius: options.distortionRadius || 2500,
            forceStrength: options.forceStrength || 0.001,
            maxDisplacement: options.maxDisplacement || 50,
            returnForce: options.returnForce || 0.04,
            className: options.className || 'particle-canvas'
        };

        // --- Start the effect ---
        this.init();
    }

    /**
     * Initializes the canvas, WebGL context, shaders, and listeners.
     * This replaces the main `useEffect` hook.
     */
    init() {
        // --- Setup Canvas ---
        this.canvas.className = this.options.className;
        this.container.appendChild(this.canvas);

        this.setupCanvas();
        this.gl = this.setupWebGL();
        if (!this.gl) return;

        this.program = this.setupShaders(this.gl);
        if (!this.program) return;

        // --- Bind 'this' for callbacks ---
        // This is crucial for event listeners and animation loops
        this.animate = this.animate.bind(this);
        this.updateInteraction = this.updateInteraction.bind(this);
        this.resetInteraction = this.resetInteraction.bind(this);
        this.onResize = this.onResize.bind(this);

        // --- Load Assets & Start ---
        this.loadLogo(this.gl, this.program);
        this.bindEvents();
    }

    // --- 3. SETUP METHODS ---

    setupCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.canvas.width = width * dpr;
        this.canvas.height = height * dpr;
        this.canvas.style.width = width + "px";
        this.canvas.style.height = height + "px";
    }

    setupWebGL() {
        const gl = this.canvas.getContext("webgl", {
            alpha: true,
            depth: false,
            stencil: false,
            antialias: false,
            powerPreference: "high-performance",
            premultipliedAlpha: false,
        });
        if (!gl) return null;
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        return gl;
    }

    compileShader(gl, type, source) {
        const shader = gl.createShader(type);
        if (!shader) return null;

        gl.shaderSource(shader, source);
        gl.compileShader(shader);

        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error("Shader Compile Error: " + gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    setupShaders(gl) {
        const vs = this.compileShader(gl, gl.VERTEX_SHADER, vertexShader);
        const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader);
        const program = gl.createProgram();
        if (!vs || !fs || !program) return null;

        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error("Program Link Error: " + gl.getProgramInfoLog(program));
            return null;
        }
        return program;
    }

    setupVAO(gl, program) {
        const ext = gl.getExtension("OES_vertex_array_object");
        if (!ext) {
            console.error("VAO extension not supported");
            return;
        }
        this.vaoExt = ext;
        const vao = ext.createVertexArrayOES();
        ext.bindVertexArrayOES(vao);

        const positionLoc = gl.getAttribLocation(program, "a_position");
        gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
        gl.enableVertexAttribArray(positionLoc);
        gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

        const colorLoc = gl.getAttribLocation(program, "a_color");
        gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
        gl.enableVertexAttribArray(colorLoc);
        gl.vertexAttribPointer(colorLoc, 4, gl.FLOAT, false, 0, 0);

        ext.bindVertexArrayOES(null);
        this.vao = vao;
    }

    // --- 4. PARTICLE CREATION ---

    createParticles(pixels, gl) {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2 + 50;
        const positions = [];
        const colors = [];
        const localParticles = [];
        const step = this.options.particleDensity;
        const logoSize = this.options.logoSize;

        for (let i = 0; i < logoSize; i += step) {
            for (let j = 0; j < logoSize; j += step) {
                const pixelIndex = (Math.floor(i) * logoSize + Math.floor(j)) * 4;
                const alpha = pixels[pixelIndex + 3];

                if (alpha > 10) {
                    const particleX = centerX + (j - logoSize / 2);
                    const particleY = centerY + (i - logoSize / 2);
                    positions.push(particleX, particleY);

                    const r = pixels[pixelIndex] / 255;
                    const g = pixels[pixelIndex + 1] / 255;
                    const b = pixels[pixelIndex + 2] / 255;
                    colors.push(r, g, b, 1);

                    localParticles.push({
                        originX: particleX,
                        originY: particleY,
                        velocityX: 0,
                        velocityY: 0,
                    });
                }
            }
        }

        this.particles = localParticles;
        this.positionArray = new Float32Array(positions);
        const colorArray = new Float32Array(colors);

        this.positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, this.positionArray, gl.DYNAMIC_DRAW);

        this.colorBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, colorArray, gl.STATIC_DRAW);
    }

    loadLogo(gl, program) {
        const image = new Image();
        image.onload = () => {
            const tempCanvas = document.createElement("canvas");
            const ctx = tempCanvas.getContext("2d");
            if (!ctx) return;

            const logoSize = this.options.logoSize;
            tempCanvas.width = logoSize;
            tempCanvas.height = logoSize;
            const scale = 0.9;
            const size = logoSize * scale;
            const offset = (logoSize - size) / 2;
            ctx.drawImage(image, offset, offset, size, size);

            const imageData = ctx.getImageData(0, 0, logoSize, logoSize);

            this.createParticles(imageData.data, gl);
            this.setupVAO(gl, program);
            this.render();
            this.animate(0); // Start the animation loop
        };
        image.src = this.options.logoPath;
    }

    // --- 5. ANIMATION & RENDERING ---

    render() {
        const gl = this.gl;
        const program = this.program;
        if (!gl || !program || this.particles.length === 0 || !this.vaoExt) return;

        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);

        const resolutionLoc = gl.getUniformLocation(program, "u_resolution");
        gl.uniform2f(resolutionLoc, this.canvas.width, this.canvas.height);

        this.vaoExt.bindVertexArrayOES(this.vao);
        gl.drawArrays(gl.POINTS, 0, this.particles.length);
        this.vaoExt.bindVertexArrayOES(null);
    }

    updatePhysics(dt) {
        this.animationCount--;
        const timeScale = Math.min(2, dt / (1 / 60));
        const particles = this.particles;
        const positionArray = this.positionArray;
        if (!positionArray) return;

        const radiusSquared = this.options.distortionRadius * this.options.distortionRadius;

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const currentX = positionArray[i * 2];
            const currentY = positionArray[i * 2 + 1];
            const deltaX = this.mouse.x - currentX;
            const deltaY = this.mouse.y - currentY;
            const distanceSquared = deltaX * deltaX + deltaY * deltaY;

            if (distanceSquared < radiusSquared && distanceSquared > 0) {
                const force = -radiusSquared / distanceSquared;
                const angle = Math.atan2(deltaY, deltaX);
                const distFromOrigin = Math.sqrt(
                    (currentX - p.originX) ** 2 + (currentY - p.originY) ** 2
                );
                const forceMultiplier = Math.max(
                    0.1,
                    1 - distFromOrigin / (this.options.maxDisplacement * 2)
                );

                p.velocityX += force * Math.cos(angle) * this.options.forceStrength * forceMultiplier * timeScale;
                p.velocityY += force * Math.sin(angle) * this.options.forceStrength * forceMultiplier * timeScale;
            }

            const damping = Math.pow(0.82, timeScale);
            p.velocityX *= damping;
            p.velocityY *= damping;
            const returnForce = 1 - Math.pow(1 - this.options.returnForce, timeScale);
            const targetX = currentX + p.velocityX + (p.originX - currentX) * returnForce;
            const targetY = currentY + p.velocityY + (p.originY - currentY) * returnForce;
            const offsetX = targetX - p.originX;
            const offsetY = targetY - p.originY;
            const distSq = offsetX * offsetX + offsetY * offsetY;
            const maxDispSq = this.options.maxDisplacement * this.options.maxDisplacement;

            if (distSq > maxDispSq) {
                const dist = Math.sqrt(distSq);
                const scale = this.options.maxDisplacement / dist;
                positionArray[i * 2] = p.originX + offsetX * scale;
                positionArray[i * 2 + 1] = p.originY + offsetY * scale;
                p.velocityX *= 0.7;
                p.velocityY *= 0.7;
            } else {
                positionArray[i * 2] = targetX;
                positionArray[i * 2 + 1] = targetY;
            }
        }

        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
        this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, positionArray);
    }

    animate(currentTime) {
        if (this.lastTime === 0) this.lastTime = currentTime;
        const dt = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        if (this.animationCount > 0) {
            this.updatePhysics(dt);
            this.render();
        }

        this.animationFrameId = requestAnimationFrame(this.animate);
    }

    // --- 6. EVENT LISTENERS ---

    bindEvents() {
        if (this.isMobile) {
            document.addEventListener("touchstart", this.updateInteraction, { passive: false });
            document.addEventListener("touchmove", this.updateInteraction, { passive: false });
            document.addEventListener("touchend", this.resetInteraction);
        } else {
            document.addEventListener("mousemove", this.updateInteraction);
            document.addEventListener("mouseleave", this.resetInteraction);
        }
        window.addEventListener("resize", this.onResize);
    }

    updateInteraction(e) {
        const rect = this.canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const x = "touches" in e ? e.touches[0].clientX : e.clientX;
        const y = "touches" in e ? e.touches[0].clientY : e.clientY;

        this.mouse.x = (x - rect.left) * dpr;
        this.mouse.y = (y - rect.top) * dpr;
        this.animationCount = 300;
    }

    resetInteraction() {
        this.mouse.x = -9999;
        this.mouse.y = -9999;
        this.animationCount = 300;
    }

    onResize() {
        const oldCenterX = this.canvas.width / 2;
        const oldCenterY = this.canvas.height / 2;

        this.setupCanvas(); // Re-calculates canvas size

        const particles = this.particles;
        const positionArray = this.positionArray;

        if (particles.length > 0 && positionArray) {
            const newCenterX = this.canvas.width / 2;
            const newCenterY = this.canvas.height / 2;
            const deltaX = newCenterX - oldCenterX;
            const deltaY = newCenterY - oldCenterY;

            for (let i = 0; i < particles.length; i++) {
                particles[i].originX += deltaX;
                particles[i].originY += deltaY;
                positionArray[i * 2] += deltaX;
                positionArray[i * 2 + 1] += deltaY;
            }

            if (this.gl) {
                this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
                this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, positionArray);
                this.render();
            }
        }
    }

    // --- 7. CLEANUP METHOD ---

    /**
     * Stops animations and removes listeners.
     * This replaces the `useEffect` cleanup function.
     */
    destroy() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }

        // Remove event listeners
        if (this.isMobile) {
            document.removeEventListener("touchstart", this.updateInteraction);
            document.removeEventListener("touchmove", this.updateInteraction);
            document.removeEventListener("touchend", this.resetInteraction);
        } else {
            document.removeEventListener("mousemove", this.updateInteraction);
            document.removeEventListener("mouseleave", this.resetInteraction);
        }
        window.removeEventListener("resize", this.onResize);

        // Clean up WebGL resources
        if (this.gl) {
            if (this.vao) this.vaoExt?.deleteVertexArrayOES(this.vao);
            if (this.positionBuffer) this.gl.deleteBuffer(this.positionBuffer);
            if (this.colorBuffer) this.gl.deleteBuffer(this.colorBuffer);
            if (this.program) this.gl.deleteProgram(this.program);
        }

        // Remove canvas from DOM
        if (this.canvas.parentNode) {
            this.canvas.parentNode.removeChild(this.canvas);
        }
    }
}