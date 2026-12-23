// Only anonymous, complete, downloadable recordings. A catalog hit or
// a player preview by itself never issues a browser ticket.
export const names = { netease: '网易云音乐', qq: 'QQ 音乐', kugou: '酷狗音乐' }
export const maxBytes = 160 * 1024 * 1024
const idPattern = /^[0-9]{1,16}$/
const midPattern = /^[a-zA-Z0-9]{6,32}$/
const clean = s => typeof s === 'string'
  ? s.replace(/<[^>]*>/g, '').normalize('NFKC').replace(/[\p{C}]/gu, ' ').trim().slice(0, 154) : ''
const canonical = value => clean(value).normalize('NFKD').toLowerCase().replace(/南[征徵]北[战戰]\s*nzbz/g, '南征北战')
  .replace(/[^\p{L}\p{N}]/gu, '')
const alternate = /翻唱|翻弹|伴奏|片段|铃声|预览|纯音乐版|现场版|串烧|网友改编|剪辑|试听|DJ版|变速版|加速版|减速版|慢速版|混音|节选|片花|删减版|预告版|重录版|重新录制|修复版|混剪|\b(?:cut|excerpt|sample|trailer|partial|clip|short version|sped[- ]?up|radio edit|remaster(?:ed)?|acoustic|rerecorded|re-recorded)\b|\b(?:mix(?:ed)?[0-9]*|dj|bootleg|rmx|re[- ]?mix|sped up|slowed|cover|mashup|karaoke|instrumental|live|edit|rework|demo|preview|snippet|teaser|tribute)\b/i
const namesFor = list => Array.isArray(list) ? list.map(a => clean(a?.name)).filter(Boolean) : []
const acceptable = seconds => Number.isFinite(seconds) && seconds >= 45 && seconds <= 900
const free = v => v === 0 || v === '0'
const on = v => v === true || v === 1 || v === '1'
const active = v => !!v && !free(v) && v !== 'false'
const blocked = row => [row?.code, row?.errcode, row?.error_code, row?.status]
  .some(c => [401, 403, 429, 20028].includes(Number(c)))
const validMid = id => typeof id === 'string' && id !== 'undefined' && midPattern.test(id)
const shifted = (seconds, expected) => !Number.isFinite(seconds) || Math.abs(seconds - expected) > 2
const wrongVersion = (...fields) => fields.flat().some(v => alternate.test(clean(v)))
export const identity = (source, id) => {
  if (source === 'qq' && validMid(id)) return 'https://y.qq.com/n/ryqq/songDetail/' + id
  if (!(typeof id === 'string' || Number.isSafeInteger(id)) || !idPattern.test(id) || !Number(id)) return
  if (source === 'netease') return 'https://music.163.com/song?id=' + id
  if (source === 'kugou') return 'https://www.kugou.com/song/#album_audio_id=' + id
}

export function direct(source, raw, format, size) {
  if (typeof raw !== 'string' || raw.length > 4096 || /[\s\\\p{C}]/u.test(raw) ||
      !['mp3', 'flac', 'm4a', 'ogg'].includes(format) ||
      !Number.isSafeInteger(size) || size < 32000 || size > maxBytes) return
  try {
    const u = new URL(raw)
    const path = decodeURIComponent(u.pathname)
    if (/[%\\?#\p{C}]/u.test(path) || /%(?:2f|5c)/i.test(u.pathname)) return
    for (const [k, v] of u.searchParams) {
      if (/^(?:is[_-]?)?(trial|try|preview|clip|free[_-]?part)$/i.test(k) && !/^(0|false)$/i.test(v)) return
    }
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.port || u.hash) return
    const hosts = {
      netease: /^m[0-9a-z-]+\.music\.126\.net$/,
      qq: /^[a-z0-9-]+\.stream\.qqmusic\.qq\.com$/,
      kugou: /^[a-z0-9-]+\.kugou\.com$/,
    }
    if (!Object.hasOwn(hosts, source) || !hosts[source].test(u.hostname) ||
        !u.pathname.toLowerCase().endsWith('.' + format) ||
        /(?:trial|preview|\/try|free[_-]?part|snippet|teaser|clip)/i.test(path)) return
    // Some SDKs still return http:// for CDN hosts with TLS support.
    u.protocol = 'https:'
    return { url: u.href, format, size, provider: source }
  } catch { return }
}

function song(provider, id, title, artists, duration, file) {
  const page = identity(provider, id)
  const artist = Array.isArray(artists) ? artists.map(clean).filter(Boolean).join('、') : ''
  if (!page || !title || !artist || artist.length > 300 || !acceptable(duration) || !file || alternate.test(title)) return
  return {id: provider + ':' + id, title, artist, duration, page, source: names[provider],
    license: '免登录下载', files: [file], guest: provider}
}

function credits(artists) {
  const names = artists.map(canonical).filter(Boolean)
  return names.length > 1 ? [...names, names.join('')] : names
}

function hasCredit(q, title, artists) {
  const key = canonical(q), track = canonical(title)
  return !!track && credits(artists).some(who => key === who + track || key === track + who)
}

function matches(q, title, artists, explicit = false) {
  const key = canonical(q), track = canonical(title)
  if (!key || !track || !artists.length || alternate.test(title)) return false
  // Never match a search for "Faded" to "Fade", or "我的天空" to "我的天坑".
  if (explicit) return hasCredit(q, title, artists)
  return (key === track && !/\bdj\b/i.test(artists.join(' '))) || credits(artists).includes(key) || hasCredit(q, title, artists)
}

function status(tracks, count = 0, reason = '') {
  return { tracks: tracks.filter(Boolean), count, reason: reason || (tracks.some(Boolean) ? 'ok' : count ? 'restricted' : 'empty') }
}

const trial = value => ['freeTrialInfo', 'trial', 'freePart', 'isTrial', 'isTry', 'isPreview',
  'isFreePart', 'free_part', 'is_free_part', 'trialInfo', 'preview', 'clip', 'encrypted']
  .some(key => active(value?.[key]))
// A free price does not by itself grant a download. For providers without
// a dedicated download response, require a positive download flag as well.
const permissions = value => [value?.downloadable, value?.allowDownload, value?.canDownload,
  value?.CanDownload, value?.action?.download].filter(v => v != null)
const denied = value => trial(value) || permissions(value).some(v => !on(v))
const allowed = value => !denied(value) && permissions(value).some(on)
export function neteaseFile(row, data) {
  if (!row || !data || data.code !== 200 || data.id !== row.id || denied(data) || denied(row) || !free(row.fee) ||
      !free(data.fee) || Math.abs(data.time / 1000 - row.duration) > 2 || !Number.isFinite(data.time)) return
  const file = direct('netease', data.url, data.type, data.size)
  if (!file) return
  return song('netease', row.id, row.title, row.artists, row.duration, file)
}

function ncRecord(s) {
  return { id: s?.id, restricted: denied(s) || wrongVersion(s?.alia, s?.alias), title: clean(s?.name), artists: namesFor(s?.ar ?? s?.artists),
    duration: (s?.dt ?? s?.duration) / 1000, fee: s?.fee }
}

// The SDK can reject with a transport error or with a response whose
// original verification code is nested inside an otherwise generic error.
function ncBlocked(reply) {
  const response = reply?.response
  return [reply, reply?.body, reply?.body?.data, response, response?.body,
    response?.body?.data, response?.data, response?.data?.data].some(blocked)
}
const ncFailure = error => ncBlocked(error) ? 'verification' : 'unavailable'
const ncServerError = value => [value?.status, value?.code].some(c => Number(c) >= 500 && Number(c) < 600)
const ncFailed = reply => ncServerError(reply) || ncServerError(reply?.body)

async function netease(api, query, options) {
  const response = await api.search({ ...options, keywords: query, type: 1, limit: 60 })
  const r = response?.body
  if (ncBlocked(response)) return status([], 0, 'verification')
  if (r?.code !== 200 || ncFailed(response)) return status([], 0, 'unavailable')
  const rows = Array.isArray(r.result?.songs) ? r.result.songs.filter(Boolean) : []
  const explicit = rows.some(s => hasCredit(query, s.name, namesFor(s.ar ?? s.artists)))
  const artist = rows.flatMap(row => row.ar ?? row.artists ?? []).find(a => canonical(a?.name) === canonical(query))
  const seen = new Set(), out = []
  let count = 0
  async function check(input) {
    const candidates = []
    for (const row of input.map(ncRecord)) {
      if (!Number.isSafeInteger(row.id) || seen.has(row.id) || !acceptable(row.duration) ||
          !matches(query, row.title, row.artists, explicit)) continue
      seen.add(row.id)
      count++
      if (free(row.fee) && !row.restricted) candidates.push(row)
    }
    if (!candidates.length) return
    // A single batched availability check avoids one request per unavailable
    // song. Only the separate download endpoint may supply a final URL.
    const ids = candidates.map(x => x.id).join(',')
    const probe = await api.song_url({ ...options, id: ids, br: 999000 })
    const entries = probe?.body?.data
    if (ncBlocked(probe) || entries?.some?.(blocked)) return 'verification'
    if (!Array.isArray(entries) || ncFailed(probe)) return 'unavailable'
    const available = new Set(entries.filter(d => d?.code === 200 && d.url && !denied(d))
      .map(d => d.id))
    const picks = candidates.filter(row => available.has(row.id)).slice(0, 6 - out.length)
    let unavailable = entries.some(ncServerError)
    for (let i = 0; i < picks.length; i += 2) {
      const found = await Promise.allSettled(picks.slice(i, i + 2).map(async row => {
        const result = await api.song_download_url_v1({ ...options, id: row.id, level: 'hires' })
        if (ncBlocked(result)) return 'verification'
        const body = result?.body
        if (body?.data === undefined || ncFailed(result) || ncServerError(body.data)) return 'unavailable'
        return neteaseFile(row, body.data)
      }))
      // Keep a valid sibling even when verification stops all later batches.
      // Failed probes must not be cached as a definite lack of permission.
      let verification = false
      for (const item of found) {
        const value = item.status === 'fulfilled' ? item.value : ncFailure(item.reason)
        if (value === 'verification') verification = true
        else if (value === 'unavailable') unavailable = true
        else if (value) out.push(value)
      }
      if (verification) return 'verification'
    }
    if (unavailable) return 'unavailable'
  }
  try {
    const initial = await check(rows)
    if (initial) return status(out, count, initial)
    // An artist's top results can be entirely subscriber-only. Look further
    // into that exact artist's own catalog, without changing the search term.
    if (artist && Number.isSafeInteger(artist.id) && typeof api.artist_songs === 'function') {
      for (let page = 0; page < 3 && out.length < 3; page++) {
        const pageResult = await api.artist_songs({ ...options, id: artist.id, order: 'hot',
          limit: 100, offset: page * 100 })
        const more = pageResult?.body
        if (ncBlocked(pageResult)) return status(out, count, 'verification')
        if (!Array.isArray(more?.songs) || ncFailed(pageResult)) return status(out, count, 'unavailable')
        const failure = await check(more.songs.filter(row => row?.ar?.some(a => a.id === artist.id)))
        if (failure) return status(out, count, failure)
        if (!more.more || more.songs.length < 100) break
      }
    }
  } catch (error) {
    return status(out, count, ncFailure(error))
  }
  return status(out, count)
}

const apiFailure = error => blocked(error) || blocked(error?.response) ? {body:{code:403}} : null

async function tencent(api, query) {
  const {body} = await api.search({keywords: query, type: 0, limit: 40})
  if (![0, 200].includes(body.code) || ![0, 200, undefined].includes(body.data?.code))
    return status([], 0, 'verification')
  const rows = Array.isArray(body.songs) ? body.songs.filter(Boolean) : []
  const explicit = rows.some(s => hasCredit(query, s.title || s.name, namesFor(s.singer)))
  const all = rows.filter(s => validMid(s.mid) && acceptable(s.interval) &&
    !wrongVersion(s.title, s.name, s.subtitle) &&
    matches(query, s.title || s.name, namesFor(s.singer), explicit))
  // The SDK also provides playback URLs. Require download permission before
  // requesting a file and verify the returned media against the selected tier.
  const eligible = all.filter(s => free(s.pay?.pay_down) && free(s.pay?.pay_play) &&
    !s.noCopyrightRcmd && allowed(s) && !denied(s.file) && !active(s.pay?.pay_month)).slice(0, 6)
  const done = new Map()
  for (const [type, format, sizeKey] of [['flac','flac','size_flac'],['320','mp3','size_320mp3'],['128','mp3','size_128mp3']]) {
    const pending = eligible.filter(s => !done.has(s.mid) && Number.isSafeInteger(s.file?.[sizeKey]) &&
      s.file[sizeKey] >= 32000 && s.file[sizeKey] <= maxBytes)
    if (!pending.length) continue
    const result = (await api.song_url({ id: pending.map(s => s.mid), type }).catch(apiFailure))?.body
    if (!result) return status([...done.values()], all.length, 'unavailable')
    if (![0, 200].includes(result.code) || blocked(result)) return status([...done.values()], all.length, 'verification')
    if (!Array.isArray(result.data)) return status([...done.values()], all.length, 'unavailable')
    for (const d of result.data) {
      if (blocked(d)) return status([...done.values()], all.length, 'verification')
      const s = pending.find(x => x.mid === d?.mid)
      if (!s || denied(d) || String(d.type) !== type || typeof d.purl !== 'string' || !d.purl ||
          (d.size != null && d.size !== s.file[sizeKey]) ||
          (d.interval != null && shifted(d.interval, s.interval))) continue
      const file = direct('qq', d.url, format, s.file[sizeKey])
      const track = song('qq', s.mid, clean(s.title || s.name), namesFor(s.singer), s.interval, file)
      if (track) done.set(s.mid, track)
    }
  }
  return status([...done.values()], all.length)
}

async function kugou(api, query) {
  const {body} = await api.search({keywords: query, type: 'song', pagesize: 40})
  if (blocked(body)) return status([], 0, 'verification')
  if (body.status !== 1) return status([], 0, 'unavailable')
  const rows = Array.isArray(body.data?.lists) ? body.data.lists.filter(Boolean) : []
  const explicit = rows.some(s => hasCredit(query, s.OriSongName || s.SongName, clean(s.SingerName).split('、')))
  const all = rows.filter(s => !s.OtherName && !s.Suffix && !s.Uploader && !wrongVersion(s.SongName) &&
    acceptable(s.Duration) && matches(query, s.OriSongName || s.SongName, clean(s.SingerName).split('、'), explicit))
  const out = []
  // Free playback and a listed file size alone do not imply download rights.
  const eligible = all.filter(x => free(x.PayType) && !active(x.Price) && !active(x.FailProcess) &&
    !active(x.isPrepublish) && allowed(x))
  for (const s of eligible.slice(0, 4)) {
    if (!/^[a-f0-9]{32}$/i.test(s.FileHash) || !idPattern.test(s.MixSongID)) continue
    for (const [quality, format, prefix] of [['flac','flac','SQ'],[320,'mp3','HQ'],[128,'mp3','']]) {
      const size = s[prefix + 'FileSize']
      if (!Number.isSafeInteger(size) || size < 32000 || size > maxBytes ||
          !free(s[prefix + 'PayType']) || active(s[prefix + 'Price'])) continue
      const d = (await api.song_url({ hash: s.FileHash, album_id: s.AlbumID,
        album_audio_id: s.MixSongID, quality, free_part: false }).catch(apiFailure))?.body
      if (!d) return status(out, all.length, 'unavailable')
      if (blocked(d)) return status(out, all.length, 'verification')
      if (d.status !== 1 || denied(d) || active(d.pay_type) || d.fileSize !== size ||
          shifted(d.timeLength / 1000, s.Duration) || wrongVersion(d.songName) ||
          (d.album_audio_id != null && String(d.album_audio_id) !== String(s.MixSongID)) ||
          (d.songName && canonical(d.songName) !== canonical(s.OriSongName || s.SongName))) continue
      const urls = Array.isArray(d.url) ? d.url : [d.url]
      const file = urls.map(url => direct('kugou', url, format, size)).find(Boolean)
      const track = song('kugou', s.MixSongID, clean(s.OriSongName || s.SongName),
        [clean(s.SingerName)], s.Duration, file)
      if (track) { out.push(track); break }
    }
  }
  return status(out, all.length)
}

export async function search(provider, query, adapter) {
  // Installed modules have no access to incoming cookies or request headers.
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy
  const options = {timeout: 8500, randomCNIP: false}
  if (proxy && /^https?:\/\//i.test(proxy) && !proxy.includes('pac')) options.proxy = proxy
  if (!Object.hasOwn(names, provider)) throw new Error('Unknown provider')
  if (!canonical(query)) return status([])
  try {
    if (provider === 'netease') return await netease(adapter || (await import('NeteaseCloudMusicApi')).default, query, options)
    if (provider === 'qq') return await tencent(adapter || await import('qqmusic-api-enhanced'), query)
    return await kugou(adapter || (await import('kugoumusicapi')).default, query)
  } catch (error) {
    if (provider === 'netease') return status([], 0, ncFailure(error))
    return status([], 0, blocked(error) || blocked(error?.response) ? 'verification' : 'unavailable')
  }
}
