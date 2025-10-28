import { resolve } from 'path';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

export default defineConfig({
    publicDir: false,
    plugins: [
        dts({ 
        insertTypesEntry: true, 
        })
    ],
    build: {
        lib: {
        entry: resolve(__dirname, 'src/ImageParticleEffect.js'),
        name: 'ImageParticleEffect',
        fileName: 'index',
        formats: ['es', 'umd']
        },
        minify: false, 
        rollupOptions: { 
        external: [],
        output: {
            globals: {},
        },
        },
    },
});