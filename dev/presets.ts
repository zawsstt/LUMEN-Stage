import { lstat, readFile, realpath, rename, unlink, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import path from 'node:path'
import { normalizePath } from 'vite'
import type { Plugin } from 'vite'
import { source, viewer } from '../src/config/source.ts'
import { applyPreset, domain, domains, parsePreset, serialize } from '../src/config/domains.ts'
import type { Config } from '../src/config/runtime.ts'

export const endpoint = '/__presets/'
const files = new Map(domains.map(d => [endpoint + d.id, d.id]))
const folder = 'src/config/presets'
const limit = 16 * 1024

async function directory(root: string) {
  const dir = path.join(await realpath(root), folder)
  if (await realpath(dir) !== dir) throw new Error('预设目录不允许重定向')
  return dir
}

async function existing(file: string) {
  try {
    const info = await lstat(file)
    if (!info.isFile() || info.isSymbolicLink()) throw new Error('无效目标')
    return true
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw err
  }
}

export async function resolveSource(root: string) {
  const config: Config = structuredClone(source)
  const dir = await directory(root)
  for (const { id } of domains) {
    const file = path.join(dir, id + '.json')
    if (!await existing(file)) continue
    const data = parsePreset(JSON.parse(await readFile(file,'utf8')))
    if (data.domain !== id) throw new Error('配置域与文件名不符 ' + id)
    applyPreset(config, data)
  }
  Object.assign(config.defaults, config.tiers[config.defaults.quality])
  return config
}

export async function persist(root: string, id: string, body: unknown) {
  const data = parsePreset(body)
  if (data.domain !== domain(id).id) throw new Error('写入域不匹配')
  const dir = await directory(root)
  const file = path.join(dir, id + '.json')
  await existing(file)
  const temp = path.join(dir, '.' + randomUUID() + '.tmp')
  await writeFile(temp, serialize(data), { flag: 'wx' })
  try {
    await rename(temp, file)
  } finally {
    await unlink(temp).catch(() => {})
  }
}

export function localRequest(req: Pick<IncomingMessage, 'headers'>) {
  const { origin, host } = req.headers
  if (!origin || !host || !/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(origin)) return false
  return new URL(origin).host === host && req.headers['x-preset-write'] === '1' &&
    req.headers['content-type']?.split(';')[0] === 'application/json'
}

// The browser receives only the data object. No schema, validation code, or server
// handlers need to be retained in the production module graph.
export function presetsPlugin(): Plugin {
  let root: string, sourcePath: string
  return {
    name: 'stage-presets',
    enforce: 'pre',
    configResolved(config) {
      root = config.root
      sourcePath = normalizePath(path.join(root, 'src/config/source.ts'))
    },
    async load(id) {
      if (normalizePath(id.split('?')[0]) !== sourcePath) return
      const resolved = await resolveSource(root)
      return 'export const source = ' + JSON.stringify(resolved) +
        ';export const viewer = ' + JSON.stringify(viewer)
    },
    configureServer(server) {
      server.middlewares.use(async (req,res,next) => {
        if (!req.url?.startsWith(endpoint)) return next()
        const id = files.get(req.url)
        res.setHeader('Cache-Control', 'no-store')
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        if (!id || req.method !== 'POST' || !localRequest(req)) {
          res.statusCode = 403
          res.end('仅允许从本机开发服务写入指定配置域')
          return
        }
        try {
          const chunks: Buffer[] = []
          let length = 0
          for await (const chunk of req) {
            length += chunk.length
            if (length > limit) { res.statusCode = 413; res.end('预设超过限制'); return }
            chunks.push(chunk)
          }
          await persist(root, id, JSON.parse(Buffer.concat(chunks).toString('utf8')))
          const mod = server.moduleGraph.getModuleById(sourcePath)
          if (mod) server.moduleGraph.invalidateModule(mod)
          res.statusCode = 204
          res.end()
        } catch {
          res.statusCode = 400
          res.end('未写入，请检查预设数值与目录权限')
        }
      })
    }
  }
}
