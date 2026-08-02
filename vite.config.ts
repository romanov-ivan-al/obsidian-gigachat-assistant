import { defineConfig } from 'vite'
import path from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './')
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    target: 'es2015',
    rollupOptions: {
      input: path.resolve(__dirname, 'main.ts'),
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return '[name][extname]'
          }
          return 'assets/[name][extname]'
        }
      },
      external: ['obsidian']
    },
    cssCodeSplit: false,
    lib: {
      entry: path.resolve(__dirname, 'main.ts'),
      formats: ['cjs']
    },
    // Включаем node: модули в бандл (для Electron/Node.js среды Obsidian)
    commonjsOptions: {
      include: [/node:/, /node_modules/]
    },
    ssr: {
      noExternal: ['node:https', 'node:http', 'node:url', 'node-fetch', 'https', 'http']
    }
  },
  plugins: [],
  define: {
    'process.env.NODE_ENV': '"production"'
  }
})
