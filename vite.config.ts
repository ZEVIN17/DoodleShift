import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  optimizeDeps: { include: ['gifenc'] },
  server: { watch: { ignored: ['**/.lab/**', '**/film/**', '**/test-results/**'] } },
  build: { target: 'es2022' },
})
