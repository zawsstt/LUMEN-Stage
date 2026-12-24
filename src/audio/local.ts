import { arrange, Edits, retainEdits } from './arrange.ts'
import { variationCount } from './lights.ts'
import type { Analysis } from './arrange.ts'
import type { AudioSettings, Track } from './types.ts'

export interface LocalSet {
  id: string
  buffer: AudioBuffer
  arrange: (settings: AudioSettings, edited?: Track, shift?: number) => Track
}

// Vary the first suggestion on a fresh selection, including a cached file.
// A replay, an analysis threshold edit or a seek never consumes this counter.
let lastId='',lastTake=0
function firstTake(id:string){
  const draw=crypto.getRandomValues(new Uint32Array(1))[0]
  // Start in the three closest musical families, with either choreography.
  const preferred=draw%3+(draw&4?variationCount/2:0)
  lastTake=lastId===id?(lastTake+1)%variationCount:preferred
  lastId=id
  return lastTake
}

// Only numeric features are persisted. Neither PCM, the file name nor the
// user's edits are sent off device or written to the service worker cache.
async function cache(key:string, data?: Analysis): Promise<Analysis | undefined> {
  try {
    const db = await new Promise<IDBDatabase>((ok,fail) => {
      const req = indexedDB.open('lumen-audio',1)
      req.onupgradeneeded = () => req.result.createObjectStore('features')
      req.onsuccess = () => ok(req.result)
      req.onerror = () => fail(req.error)
      req.onblocked = () => fail()
    })
    try {
      return await new Promise<Analysis|undefined>((ok,fail) => {
        const store = db.transaction('features',data ? 'readwrite' : 'readonly').objectStore('features')
        const req = data ? store.put(data,key) : store.get(key)
        req.onsuccess = () => ok(data ? undefined : req.result)
        req.onerror = () => fail(req.error)
      })
    } finally {
      db.close()
    }
  } catch { return undefined }
}

async function fingerprint(bytes:ArrayBuffer) {
  if (!globalThis.crypto?.subtle) return ''
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  return 'features-v9-' + [...hash].map(v=>v.toString(16).padStart(2,'0')).join('')
}

function durationProbe(file:File) {
  return new Promise<number>(resolve => {
    const tag = document.createElement('audio')
    const url = URL.createObjectURL(file)
    const timer = window.setTimeout(() => finish(0),1500)
    function finish(length:number) {
      clearTimeout(timer)
      tag.onloadedmetadata = tag.onerror = null
      tag.removeAttribute('src')
      URL.revokeObjectURL(url)
      resolve(Number.isFinite(length) ? length : 0)
    }
    tag.preload = 'metadata'
    tag.onloadedmetadata = () => finish(tag.duration)
    tag.onerror = () => finish(0)
    tag.src = url
  })
}

function workerAnalysis(buffer:AudioBuffer, signal:AbortSignal, progress?: (v:number)=>void) {
  return new Promise<Analysis>((resolve,reject) => {
    const worker = new Worker(new URL('./analysis.worker.ts',import.meta.url), {type:'module'})
    function close() {
      signal.removeEventListener('abort',abort)
      worker.terminate()
    }
    function abort() { close(); reject(signal.reason) }
    signal.addEventListener('abort',abort,{once:true})
    worker.onerror = () => { close(); reject(new Error('分析器启动失败，请重试')) }
    const rate=buffer.sampleRate
    let start=0
    function send(channels:Float32Array<ArrayBuffer>[]) {
      try {
        const frames=Math.min(channels[0].length,buffer.length-start)
        for (let c=0;c<channels.length;c++) buffer.copyFromChannel(channels[c],c,start)
        start+=frames
        worker.postMessage({channels,frames,rate,duration:buffer.duration,last:start>=buffer.length},
          channels.map(c=>c.buffer))
        progress?.(.2+.1*start/buffer.length)
      } catch (err) {close(); reject(err)}
    }
    worker.onmessage = ({data}) => {
      if (data.channels) return send(data.channels)
      if (typeof data.progress === 'number') {
        progress?.(.3+.67*data.progress)
        return
      }
      close()
      if (data.error) reject(new Error('未能完成节奏分析'))
      else resolve(data.result)
    }
    // Recycle a single packet of up to 6 MiB. Keeping whole seconds preserves
    // the resampling phase while reducing round trips to the rendering thread.
    const seconds=Math.max(1,Math.floor(6*1024*1024/(rate*4*buffer.numberOfChannels)))
    const chunk=Math.min(rate*seconds,buffer.length)
    send(Array.from({length:buffer.numberOfChannels},()=>new Float32Array(chunk)))
  })
}

export async function readLocal(ctx:AudioContext,file:File,signal:AbortSignal,progress?: (v:number)=>void, credit?:{title:string, artist:string, expectedDuration?:number}):Promise<LocalSet> {
  signal.throwIfAborted()
  if (!/\.(mp3|m4a|aac|flac|wav|ogg|opus)$/i.test(file.name))
    throw new Error('请选择 MP3、M4A、AAC、FLAC、WAV、OGG 或 Opus 音频。受保护的文件无法解码。')
  if (file.size === 0) throw new Error('此文件为空，请重新选择歌曲')
  const limit = '请使用 15 分钟以内的歌曲'
  if (await durationProbe(file) > 900) throw new Error(limit)
  progress?.(.04)
  signal.throwIfAborted()
  const bytes = await file.arrayBuffer()
  const key = await fingerprint(bytes)
  signal.throwIfAborted()
  const loaded = key ? cache(key) : Promise.resolve(undefined)
  progress?.(.1)
  let buffer: AudioBuffer
  try { buffer = await ctx.decodeAudioData(bytes) }
  catch { throw new Error('浏览器无法解码此文件，请改用未受保护的 MP3 或 WAV') }
  if (buffer.duration > 900) throw new Error(limit)
  if (credit?.expectedDuration && Math.abs(buffer.duration-credit.expectedDuration)>2)
    throw new Error('音频与曲目时长不符，已跳过试听或不完整版本')
  progress?.(.2)
  let features = await loaded
  signal.throwIfAborted()
  let fallback=false
  if (!features) {
    try {
      features = await workerAnalysis(buffer,signal,progress)
      if (key) void cache(key,features)
    } catch {
      signal.throwIfAborted()
      // Keep decoded audio playable in contexts that disallow workers. This
      // show is driven only by the real-time meter, with all pyro disabled.
      fallback=true
      const channel=buffer.getChannelData(0)
      const waveform=Array.from({length:384},(_,i)=>Math.abs(channel[Math.floor(i*channel.length/384)]))
      features={bpm:120,offset:0,duration:buffer.duration,waveform,candidates:[],loudest:null,beatEnergy:[]}
    }
  }
  progress?.(1)
  const id = (credit?'local-net-':'local-') + (key.slice(-18) || Math.round(performance.now()*1000))
  const title = credit?.title || file.name.replace(/\.[^.]*$/,'')
  let baseline: Track
  const edits=new Edits()
  let take=firstTake(id)
  return {
    buffer,id,
    arrange(settings,edited,shift=0) {
      take=((edited?.arrangement?.index??take)+shift+variationCount)%variationCount
      if(id===lastId)lastTake=take
      const track:Track = {id,title,artist:credit?.artist || '本地音乐',genre:fallback?'基础联动':'自定义',...arrange(features,settings,take)}
      if(edited?.staging)track.staging=edited.staging
      const old = baseline
      baseline = {...track, drops:track.drops.map(d=>({...d})), sections:track.sections.map(s=>({...s}))}
      return old && edited ? retainEdits(track,old,edited,edits) : track
    },
  }
}
