import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { presetsPlugin } from './dev/presets.ts'

export default defineConfig(({ mode }) => ({
  base: './',
  // Keep the panel build self-contained. A local .env file is unnecessary.
  define: mode === 'panel' ? { 'import.meta.env.VITE_DEBUG_PANEL': JSON.stringify('true') } : {},
  plugins: [
    presetsPlugin(), svelte(),
    {
      name: 'lumen-license',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset', fileName: 'LICENSE.txt',
          source: readFileSync(new URL('./LICENSE', import.meta.url), 'utf8')
        })
      }
    }
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 1300, license: { fileName: 'NOTICES.md' } },
  // Do not scan the standalone review pages, the offline image sequences
  // or Blender exports as Vite applications on every cold start.
  optimizeDeps: { entries: ['index.html'] },
  server: {
    host: '127.0.0.1',
    watch: { ignored: ['**/.qa/**','**/docs/**','**/dist-panel/**','**/art/*.blend*'] }
  },
}))
