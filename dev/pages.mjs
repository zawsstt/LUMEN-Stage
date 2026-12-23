// Assemble Pages only after the show has built its offline cache manifest.
// Keep optional downloads out of the initial visit. No developer endpoints run here.
import { createHash } from 'node:crypto'
import * as http from 'node:http'
import { readFileSync, copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { buildGuide } from './guide.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const out = join(root, 'dist-pages')
const original = 'd21395b526ae568ac90829a8cb177c7668bf92c9'
const filmDigest = '804792247e9d69dc1c8d26721d85bddb8d1e1f5819b6cbe351853781f94e2140'
const study = '5827cb1926528fbb6e91a1c86ebdc7059579e7f5'
const wallDigest = '97753043b472744db12e1d5ff881058eec90937ef72bc5f5263890bd8876d6f0'
http.setGlobalProxyFromEnv?.()
async function video(folder, revision, total, path, digest) {
  const parts = new Array(total)
  let next = 0
  async function load() {
    while (next < parts.length) {
      const i = next++
      const name = String(i).padStart(2, '0') + '.bin'
      const url = `https://raw.githubusercontent.com/zawsstt/LUMEN-Stage/${revision}/${folder}/${name}`
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(45000) })
          if (!response.ok) throw new Error(`Film segment ${folder}/${name} returned ${response.status}`)
          parts[i] = Buffer.from(await response.arrayBuffer())
          break
        } catch (error) {
          if (attempt === 3) throw error
          await new Promise(done => setTimeout(done, 1000 * attempt))
        }
      }
    }
  }
  if (!path) await Promise.all([load(), load(), load(), load()])
  const data = path ? readFileSync(path) : Buffer.concat(parts)
  assert.equal(createHash('sha256').update(data).digest('hex'), digest, 'Wrong LUMEN film in ' + folder)
  return data
}
const film = await video('trailer', original, 26, process.env.LUMEN_FILM, filmDigest)
const wall = await video('wall', study, 42, process.env.LUMEN_WALL_FILM, wallDigest)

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
buildGuide(join(out, 'guide'))
mkdirSync(join(out, 'film'))
copyFileSync(join(root, 'docs/film/index.html'), join(out, 'film/index.html'))
writeFileSync(join(out, 'film/LUMEN-Mobile.mp4'), film)
writeFileSync(join(out, 'film/LUMEN-LED-Master.mp4'), wall)
copyFileSync(join(root, 'docs/visuals/dragon-led.jpg'), join(out, 'film/dragon-led.jpg'))
copyFileSync(join(root, 'docs/visuals/launch.jpg'), join(out, 'film/launch.jpg'))
console.log('GitHub Pages ready in dist-pages/ (show, desk, scene guide and films)')
