import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'
import glsl from 'vite-plugin-glsl'

// Builds js/highlights.js (a small loader), js/highlights-engine.js (Three.js and the effect, loaded only when the effect can run) and css/highlights.css,
// with fixed names: the generated Highlights page links to them (D180).
export default defineConfig({
  base: './',
  plugins: [glsl()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    target: 'es2022',
    rollupOptions: {
      input: 'src/main.js',
      preserveEntrySignatures: false,
      output: {
        banner: '/*! Highlights page. Based on codrops-depth-gallery by Houmahani Kane, MIT License, Copyright (c) Codrops. See highlights-LICENSE.txt */',
        entryFileNames: 'highlights.js',
        chunkFileNames: 'highlights-[name].js',
        assetFileNames: (asset) => (String(asset.names?.[0] ?? asset.name ?? '').endsWith('.css') ? 'highlights.css' : 'highlights-[name][extname]'),
      },
    },
  },
})
