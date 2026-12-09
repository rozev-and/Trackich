import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'

const version = (JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }).version

// TRACKICH — тайм-трекер для телефона. Сборка кладётся в dist, оттуда её забирает Capacitor (android/)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { port: 5180, host: '127.0.0.1' },
})
