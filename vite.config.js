// vite.config.js
import { resolve } from "path";
import { defineConfig } from "vite";

export default defineConfig({
    build: {
        lib: {
        entry: resolve(__dirname, "src/ImageParticleEffect.js"),
        name: "ImageParticleEffect",
        fileName: "index",
        },
        minify: false,
    },
});
