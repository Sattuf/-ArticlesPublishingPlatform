/* eslint-env node */
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const GOOGLE_GSI = 'https://accounts.google.com/gsi'

function originOf(url) {
  try {
    const { protocol, origin } = new URL(url)
    return protocol === 'http:' || protocol === 'https:' ? origin : ''
  } catch {
    return '' // relative URL such as /api: served from 'self'
  }
}

function buildCsp({ isDev, apiOrigin }) {
  const directives = {
    'default-src': ["'self'"],
    // The dev server needs inline and eval for React Fast Refresh; production builds do not.
    'script-src': ["'self'", `${GOOGLE_GSI}/client`, ...(isDev ? ["'unsafe-inline'", "'unsafe-eval'"] : [])],
    'style-src': ["'self'", "'unsafe-inline'", `${GOOGLE_GSI}/style`, 'https://cdn.jsdelivr.net', 'https://fonts.googleapis.com'],
    'img-src': ["'self'", 'data:', 'blob:', 'https://lh3.googleusercontent.com', apiOrigin],
    'connect-src': ["'self'", `${GOOGLE_GSI}/`, apiOrigin, ...(isDev ? ['ws:'] : [])],
    'frame-src': [`${GOOGLE_GSI}/`],
    'font-src': ["'self'", 'data:', 'https://cdn.jsdelivr.net', 'https://fonts.gstatic.com'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
  }

  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.filter(Boolean).join(' ')}`)
    .join('; ')
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const apiUrl = process.env.VITE_API_URL || env.VITE_API_URL || 'http://localhost:5001/api'
  const csp = buildCsp({ isDev: command === 'serve', apiOrigin: originOf(apiUrl) })

  // Google Sign-In needs the page origin as referrer, also on plain-HTTP localhost.
  const headers = { 'Referrer-Policy': 'no-referrer-when-downgrade' }

  return {
    plugins: [
      react(),
      {
        name: 'inject-csp',
        transformIndexHtml: () => [
          {
            tag: 'meta',
            attrs: { 'http-equiv': 'Content-Security-Policy', content: csp },
            injectTo: 'head-prepend',
          },
        ],
      },
    ],
    server: {
      port: 5173,
      headers,
      proxy: {
        '/api': {
          target: 'http://localhost:5001',
          changeOrigin: true,
          secure: false,
        },
      },
    },
    preview: { headers },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-router-dom', '@reduxjs/toolkit', 'react-redux'],
      esbuildOptions: {
        target: 'esnext',
      },
    },
  }
})
