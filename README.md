# Image Particle Effect

A lightweight, zero-dependency Vanilla JS library that creates interactive WebGL particle animations from any image.

[![NPM Version](https://img.shields.io/npm/v/webgl-particle-image.svg)](https://www.npmjs.com/package/webgl-particle-image)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## ✨ Features

- **Zero dependencies** - Pure Vanilla JavaScript with WebGL
- **High performance** - Hardware-accelerated particle rendering
- **Interactive** - Particles respond to mouse/touch input
- **Customizable** - Extensive options for fine-tuning the effect
- **TypeScript support** - Full type definitions included
- **Easy cleanup** - Built-in destroy method for SPAs

## 🚀 Demo

[**Live Demo →**](https://YOUR-WEBSITE-URL.com)

> **Note:** Add a demo GIF here to showcase your effect!
> 
> `![Demo of Image Particle Effect](YOUR-DEMO-GIF-URL.gif)`

## 📦 Installation
```bash
npm install webgl-particle-image
```

## 🎯 Quick Start

### 1. Add a container to your HTML
```html
<div id="particle-container"></div>
```

### 2. Style your container
```css
body {
  margin: 0;
  background-color: #111;
  overflow: hidden;
}

#particle-container {
  width: 100vw;
  height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  pointer-events: none; /* Optional: allows clicks to pass through */
}
```

### 3. Initialize in your JavaScript
```javascript
import { ImageParticleEffect } from 'webgl-particle-image';

// Get the container element
const container = document.getElementById('particle-container');

// Configure options
const options = {
  img: '/path/to/your-image.png', // Required: path to your image
  particleDensity: 1.2,           // Optional: adjust particle density
  forceStrength: 0.002            // Optional: mouse interaction strength
};

// Initialize the effect
const particleEffect = new ImageParticleEffect(container, options);

// Clean up when done (important for SPAs)
// particleEffect.destroy();
```

## ⚙️ Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `img` | `string` | **Required** | Path or URL to the image you want to particlize |
| `particleDensity` | `number` | `1.5` | Sampling step size (lower = more particles) |
| `imageSize` | `number` | `750` | Internal resolution in pixels (larger = more detail) |
| `forceStrength` | `number` | `0.001` | Mouse interaction repulsion strength |
| `distortionRadius` | `number` | `2500` | Pixel radius of mouse repulsion effect |
| `maxDisplacement` | `number` | `50` | Maximum distance particles can move from origin |
| `returnForce` | `number` | `0.04` | Speed particles return to origin (0.01 - 0.1 recommended) |
| `className` | `string` | `'particle-canvas'` | CSS class name for the canvas element |

### Example with Custom Options
```javascript
const particleEffect = new ImageParticleEffect(container, {
  img: '/images/logo.png',
  particleDensity: 1.0,      // More particles
  imageSize: 1000,           // Higher detail
  forceStrength: 0.003,      // Stronger mouse interaction
  distortionRadius: 3000,    // Wider interaction area
  maxDisplacement: 80,       // Allow more movement
  returnForce: 0.06,         // Faster return to origin
  className: 'my-particles'  // Custom class name
});
```

## 📚 API Reference

### `new ImageParticleEffect(container, options)`

Creates a new particle effect instance.

**Parameters:**
- `container` (HTMLElement) - The DOM element to append the canvas to
- `options` (Object) - Configuration options (see table above)

**Returns:** ImageParticleEffect instance

### `.destroy()`

Cleans up the effect by:
- Stopping the animation loop
- Removing event listeners (mouse, touch, resize)
- Cleaning up WebGL resources (buffers, programs, VAO)
- Removing the canvas from the DOM

**Important:** Always call `destroy()` when removing the effect, especially in Single Page Applications (SPAs), to prevent memory leaks.
```javascript
// Clean up when navigating away or unmounting component
particleEffect.destroy();
```

## 💡 Tips

- **Image placement:** When using a bundler like Vite or Webpack, place images in the `public` folder and reference them with `/image-name.png`
- **Performance:** Adjust `particleDensity` and `imageSize` to balance visual quality with performance
- **Interaction tuning:** Experiment with `forceStrength` and `distortionRadius` for different interaction feels
- **Responsive design:** The effect automatically handles window resize events

## 🔧 Browser Support

Works in all modern browsers that support:
- WebGL
- ES6+ JavaScript
- Canvas API

## 📄 License

MIT © [Nikhil Dhakad]

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

Feel free to check the [issues page](https://github.com/Tech-Nickkk/Image-particle-effect/issues).

## 📮 Support

If you encounter any issues or have questions:
- 📫 Open an [issue](https://github.com/Tech-Nickkk/Image-particle-effect/issues)
- ⭐ Star the project on [GitHub](https://github.com/Tech-Nickkk/Image-particle-effect)
- 📖 Read the [documentation](https://github.com/Tech-Nickkk/Image-particle-effect#readme)
---

**Made with ❤️ using WebGL**