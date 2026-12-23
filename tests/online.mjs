// Run after npm run build. No third-party servers, local music or login required.
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

function pulse(seconds, frequency) {
  const rate = 22050, samples = seconds * rate
  const wav = Buffer.alloc(44 + samples * 2)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(samples * 2, 40)
  for (let i = 0; i < samples; i++) {
    const t = i / rate, phase = t % .5
    const beat = Math.exp(-18 * phase) * Math.sin(frequency * phase)
    wav.writeInt16LE(Math.round((t < 16 ? 4500 : 20000) * beat), 44 + i * 2)
  }
  return wav
}

const audio = n => '/api/musicdl/audio/' + String(n).padStart(32, '0')
const wav = pulse(32, 430), queued = pulse(36, 505)
function track(id, title) {
  return {
    id: 'commons:' + id, title, artist: 'LUMEN test', source: 'Wikimedia Commons',
    license: 'CC0 1.0', page: 'https://commons.wikimedia.org/wiki/File:Example' + id + '.wav',
    duration: id === 4 ? 36 : 32,
    files: [
      // The best WAV is last. Neither the MP3 nor the lower resolution WAV should be fetched.
      { url: audio(9), format: 'mp3', size: 190000 },
      { url: audio(8), format: 'wav', size: 256044, rate: 8000, bits: 8 },
      { url: audio(id), format: 'wav', size: (id === 4 ? queued : wav).length, rate: 22050, bits: 16 },
    ],
  }
}
const tracks = [track(1, 'Pulse Cancel'), track(2, 'Pulse Late'), track(3, 'Pulse Live'), track(4, 'Pulse Queue')]
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome', executablePath: process.env.BROWSER_PATH,
  headless: true, args: ['--enable-unsafe-swiftshader'],
})
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
const page = await browser.newPage({ viewport: { width: 1040, height: 815 }, serviceWorkers: 'block' })
page.setDefaultTimeout(Number(process.env.BROWSER_TIMEOUT_MS || 60000))
const errors = [], downloads = [], searches = []
const held = new Map(['stale', audio(1), audio(2)].map(key => [key, Promise.withResolvers()]))
const button = name => page.getByRole('button', { name, exact: true })
const row = title => page.locator('.online-song', { hasText: title })
const title = page.locator('.player .row b')
const search = page.getByLabel('搜索', { exact: true })
const select = async (name, id) => {
  await Promise.all([page.waitForRequest(origin + audio(id)), row(name).click()])
}
async function playing(name, duration) {
  await page.locator('.player .row b', { hasText: name }).waitFor()
  await button('暂停').waitFor()
  await page.waitForFunction(seconds => window.played.includes(seconds), duration)
  const progress = page.getByLabel('播放进度', { exact: true })
  assert.equal(Math.round(Number(await progress.getAttribute('max'))), duration)
}

// Observe the decoded source actually entering the audio graph, even if the song
// name and slider were updated prematurely. Short sound effects are ignored.
await page.addInitScript(() => {
  window.played = []
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    const result = start.apply(this, args)
    if (this.buffer?.duration >= 30) window.played.push(Math.round(this.buffer.duration))
    return result
  }
})
page.on('pageerror', e => errors.push(e.message))
await page.route('**/*', async route => {
  const request = route.request()
  const url = new URL(request.url())
  if (url.origin !== origin || request.method() !== 'GET') {
    errors.push('Unexpected request: ' + url.origin + url.pathname)
    return route.abort()
  }
  if (url.pathname === '/') {
    const response = await route.fetch()
    const body = (await response.text()).replace('</head>', '<meta name="lumen-musicdl" content="/api/musicdl/"><meta name="lumen-personal" content="navidrome"></head>')
    return route.fulfill({ response, body })
  }
  if (url.pathname === '/api/musicdl/search') {
    const q = url.searchParams.get('q')
    if (url.searchParams.get('source') === 'personal') {
      const own = {...track(6,'Private Song'),source:'Navidrome',page:'/api/musicdl/library',license:'个人曲库'}
      return route.fulfill({json:{tracks:[own]}})
    }
    searches.push(q)
    await held.get(q)?.promise
    const results = structuredClone(q === 'Pulse' ? tracks : [track(5, 'stale')])
    if (q === 'Pulse' && searches.filter(s => s === 'Pulse').length === 2) {
      // Renewal may see new titles in the results. Keep the original song ID.
      results[3].files[2].url = audio(6)
      results.unshift(track(7, 'Pulse Queue'))
    }
    return route.fulfill({ json: { tracks: results } })
  }
  if (url.pathname.startsWith('/api/musicdl/audio/')) {
    downloads.push(url.pathname)
    await held.get(url.pathname)?.promise
    if (url.pathname === audio(4)) return route.fulfill({ status: 410, json: { error: 'search again' } })
    return route.fulfill({ contentType: 'audio/wav', body: url.pathname === audio(6) ? queued : wav })
  }
  return route.continue()
})

try {
  await page.goto(origin + '/')
  await page.locator('.enter').click()
  await button('打开现场曲库').click()
  const original = await title.innerText()
  await search.fill('lx')
  await page.locator('.song').nth(1).waitFor()
  await search.fill('')
  assert.deepEqual(searches, [], 'Built-in searches must stay local')
  await button('在线').click()
  assert.equal(await page.getByLabel('在线曲库来源').inputValue(), 'musicdl')
  assert.equal(await page.getByLabel('仅无损').isChecked(), false)
  await page.getByLabel('仅无损').check()
  await Promise.all([
    page.waitForRequest(req => new URL(req.url()).searchParams.get('q') === 'stale'),
    search.fill('stale'),
  ])
  await search.fill('Pulse')
  await row('Pulse Live').waitFor()
  held.get('stale').resolve()
  await button('加入队列 Pulse Queue').click()
  await page.getByRole('button', { name: /队列\s*1$/ }).waitFor()
  assert.equal(await row('stale').count(), 0)
  assert.deepEqual(downloads, [], 'Listing and enqueueing must not fetch audio')

  await select('Pulse Cancel', 1)
  await button('取消加载').click()
  held.get(audio(1)).resolve()
  await button('取消加载').waitFor({ state: 'hidden' })
  await select('Pulse Late', 2)
  assert.equal(await title.innerText(), original, 'Keep the current track during background work')
  await select('Pulse Live', 3)
  held.get(audio(2)).resolve()
  await playing('Pulse Live', 32)
  await page.locator('.player .credit', { hasText: 'WAV' }).waitFor()
  const [file] = await Promise.all([page.waitForEvent('download'),button('保存原文件').click()])
  assert.equal(file.suggestedFilename(), 'LUMEN test - Pulse Live.wav')
  const {readFile}=await import('node:fs/promises')
  assert.ok(wav.equals(await readFile(await file.path())), 'Saving must reuse the original bytes without re-encoding')
  if (process.env.ONLINE_PREVIEW) {
    await page.screenshot({ path: process.env.ONLINE_PREVIEW, type: 'jpeg', quality: 92 })
  }
  assert.deepEqual(downloads, [audio(1), audio(2), audio(3)])
  assert.deepEqual(await page.evaluate(() => window.played), [32], 'Cancelled audio must never play')

  await button('下一首').click()
  await playing('Pulse Queue', 36)
  assert.deepEqual(downloads, [audio(1), audio(2), audio(3), audio(4), audio(6)])
  assert.deepEqual(searches, ['stale', 'Pulse', 'Pulse'])
  assert.equal(await page.locator('.modeon').innerText(), '现场演出')
  await button('暂停').click()
  await button('播放').waitFor()
  await button('收起曲库').click()
  await button('自定义').click()
  await page.locator('.local input[type=file]').setInputFiles({
    name: 'Local beat.wav', mimeType: 'audio/wav', buffer: pulse(34, 605),
  })
  await page.locator('.timeline').waitFor()
  await page.locator('.local .chosen b', { hasText: 'Local beat' }).waitFor()
  await page.locator('.local .solid').click()
  await page.locator('.rail', { hasText: 'Local beat' }).waitFor()
  assert.deepEqual(await page.evaluate(() => window.played), [32, 36, 34])
  await button('打开现场曲库').click()
  await button('在线').click()
  const selector = page.getByLabel('在线曲库来源')
  await selector.selectOption('personal')
  await search.fill('Private')
  await row('Private Song').waitFor()
  await selector.selectOption('musicdl')
  assert.equal(await search.inputValue(),'')
  await selector.selectOption('device')
  await page.locator('input[type=file][multiple]').setInputFiles([
    { name:'Blue - Midnight.wav', mimeType:'audio/wav',buffer:pulse(38,705) },
    { name:'Gold - Sunrise.wav', mimeType:'audio/wav',buffer:pulse(39,805) }
  ])
  await row('Sunrise').waitFor()
  await search.fill('Blue')
  await row('Midnight').click()
  await playing('Midnight',38)
  assert.equal(await row('Sunrise').count(),0)
  await selector.selectOption('musicdl')
  assert.equal(await search.inputValue(),'')
  assert.deepEqual(searches, ['stale','Pulse','Pulse'],'No private library queries may be forwarded')
  assert.deepEqual(downloads, [audio(1), audio(2), audio(3), audio(4), audio(6)])
  assert.deepEqual(errors, [])
  console.log('PASS online search, stale responses, lossless playback, cancellation, ticket renewal, original bytes, local import and private libraries')
} catch (error) {
  console.error({ searches, downloads, errors, ui: await page.locator('body').innerText() })
  throw error
} finally {
  for (const hold of held.values()) hold.resolve()
  await browser.close()
  await new Promise(resolve => server.httpServer.close(resolve))
}
