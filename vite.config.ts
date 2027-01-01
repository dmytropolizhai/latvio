import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { TEZAURS_DEV_PATH, TEZAURS_SITE } from './src/lookup/tezaursSite.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      [TEZAURS_DEV_PATH]: {
        target: TEZAURS_SITE,
        changeOrigin: true,
        // A redirect passed on to the browser would lead it out of the proxy.
        followRedirects: true,
        rewrite: (path) => path.slice(TEZAURS_DEV_PATH.length - 1),
      },
    },
  },
})
