// Assemble Pages only after the show has built its offline cache manifest.
// Keep optional downloads out of the initial visit. No developer endpoints run here.
import { createHash } from 'node:crypto'
import * as http from 'node:http'
import { readFileSync, copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const out = join(root, 'dist-pages')
const revision = 'd21395b526ae568ac90829a8cb177c7668bf92c9'
const digest = '804792247e9d69dc1c8d26721d85bddb8d1e1f5819b6cbe351853781f94e2140'
async function trailer() {
  if (process.env.LUMEN_FILM) return readFileSync(process.env.LUMEN_FILM)
  http.setGlobalProxyFromEnv?.()
  const parts = new Array(26)
  let next = 0
  async function load() {
    while (next < parts.length) {
      const i = next++
      const name = String(i).padStart(2, '0') + '.bin'
      const url = `https://raw.githubusercontent.com/zawsstt/LUMEN-Stage/${revision}/trailer/${name}`
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(45000) })
          if (!response.ok) throw new Error(`Film segment ${name} returned ${response.status}`)
          parts[i] = Buffer.from(await response.arrayBuffer())
          break
        } catch (error) {
          if (attempt === 3) throw error
          await new Promise(done => setTimeout(done, 1000 * attempt))
        }
      }
    }
  }
  await Promise.all([load(), load(), load()])
  return Buffer.concat(parts)
}
const film = await trailer()
assert.equal(createHash('sha256').update(film).digest('hex'), digest, 'Wrong LUMEN film')

const marker = join(out, '.nojekyll')
if (existsSync(out)) {
  assert(existsSync(marker) || !readdirSync(out).length, 'Refusing to replace an unmanaged dist-pages directory')
  rmSync(out, { recursive: true })
}
mkdirSync(out)
writeFileSync(marker, '')
const bundle = (name, dest) => cpSync(join(root, name), join(out, dest), {
  recursive: true,
  filter: file => !file.endsWith('.br') && !file.endsWith('.map')
})
bundle('dist', '.')
bundle('dist-panel', 'desk')
mkdirSync(join(out, 'film'))
copyFileSync(join(root, 'docs/film/index.html'), join(out, 'film/index.html'))
writeFileSync(join(out, 'film/LUMEN-Mobile.mp4'), film)
copyFileSync(join(root, 'docs/visuals/launch.jpg'), join(out, 'film/launch.jpg'))
console.log('GitHub Pages ready in dist-pages/ (show, desk and film)')
