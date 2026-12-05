
/// <reference types="vitest/config" />

import legacy from '@vitejs/plugin-legacy'
import react from '@vitejs/plugin-react'

import { defineConfig } from 'vite'
import i18nextLoader from 'vite-plugin-i18next-loader';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    legacy(),
    i18nextLoader({ paths: ['./locales'], namespaceResolution: "basename", logLevel: 'warn'}),
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:9080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/energystore': {
        // target: 'http://localhost:9081',
        target: 'http://localhost:9081',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/energystore/, ''),
      },
      '/cash': {
        target: 'http://localhost:9095',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/cash/, ''),
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    // one time zone for every test file: local dates and DST days do not depend on the machine (CI: UTC)
    env: {TZ: 'Europe/Vienna'},
    setupFiles: './src/setupTests.ts',
    // globals stubbed by a test (vi.stubGlobal) never reach the next one (261205-mm2-4)
    unstubGlobals: true,
  }
})
