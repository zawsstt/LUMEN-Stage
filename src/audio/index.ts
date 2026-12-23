import { config } from '../config/runtime.ts'
import { scores } from './catalog.ts'
import { Venue } from './venue.ts'
import workletUrl from './live.worklet.ts?worker&url'
import type { AudioSettings, Score, SoundEffect, Track } from './types.ts'
import type { LocalSet } from './local.ts'

export { tracks, matchTrack } from './catalog.ts'
export type { Track, Section, Drop, AudioSettings } from './types.ts'

interface Source {
  gain: GainNode
  stop: (when: number) => void
}
const bound = (n: number) => Math.min(1, Math.max(0, n))

export class AudioEngine {
  playing = false
  private ctx?: AudioContext
  private venue?: Venue
  private source?: Source
  private prepared?: Promise<void>
  private compat?: typeof import('./synth.ts').Orchestra
  private current?: Track
  private start = 0
  private cursor = 0
  private generation = 0
  private options: AudioSettings = { ...config.defaults }
  readonly locals = new Map<string,LocalSet>()
  private analysis?: AbortController
  private micRequest = 0
  private mic?: { stream: MediaStream, input: MediaStreamAudioSourceNode, meter: AnalyserNode }
  private bins = new Uint8Array(1024)
  private samples = new Float32Array(1024)
  private energy = {low: 0, mid: 0, high: 0, mic: 0}

  async unlock() {
    const ctx = this.ctx ??= new AudioContext({latencyHint: 'interactive'})
    // resume() must run synchronously in the user gesture, before any imports.
    const resume = ctx.state !== 'running' ? ctx.resume() : undefined
    if (!this.venue) {
      this.venue = new Venue(ctx)
      this.venue.configure(this.options.volume, this.options.spatial)
      this.prepared = this.loadProcessor(ctx)
      window.addEventListener('pagehide', () => { void this.setMic(false) })
    }
    await Promise.all([resume, this.prepared])
  }

  private async loadProcessor(ctx: AudioContext) {
    if (ctx.audioWorklet) {
      try {
        await ctx.audioWorklet.addModule(workletUrl)
        return
      } catch {
        // Some embedded browsers expose an AudioWorklet but block module URLs.
      }
    }
    this.compat = (await import('./synth.ts')).Orchestra
  }

  /** The audible clock is already latency-compensated by getOutputTimestamp.
   * Only its fallback subtracts outputLatency. The fixed 6ms lookahead belongs
   * to the compressor. syncError is a clock estimate, not an acoustic reading. */
  private audibleTime() {
    const ctx = this.ctx!
    const estimated = ctx.currentTime - (ctx.outputLatency || 0) - (ctx.baseLatency || 0)
    const stamp = ctx.getOutputTimestamp?.()
    let audible = estimated
    if (stamp?.contextTime && stamp.performanceTime) {
      const elapsed = Math.max(0, performance.now() - stamp.performanceTime)
      if (elapsed < 150) audible = Math.min(ctx.currentTime, stamp.contextTime + elapsed/1000)
    }
    return audible - .006
  }


  time() {
    if (this.playing && this.current)
      this.cursor = Math.max(this.cursor, Math.min(this.current.duration, this.audibleTime() - this.start))
    return this.cursor
  }

  async play(track: Track, startSeconds = 0) {
    const token = ++this.generation
    await this.unlock()
    if (token !== this.generation) return
    this.startTrack(track, startSeconds)
  }

  private startTrack(track: Track, seconds: number) {
    const ctx = this.ctx!, venue = this.venue!
    const file = this.locals.get(track.id)
    const score = scores.find(s => s.id === track.id)
    if (!file && !score) throw new Error('请重新选择本地歌曲')
    const now = ctx.currentTime
    const fade = this.playing && this.current?.id !== track.id ? .12 : .024
    this.retire(fade)
    const gain = ctx.createGain()
    gain.connect(venue.input)
    const when = now + Math.min(fade, .045)
    gain.gain.setValueAtTime(0,now)
    gain.gain.setValueAtTime(0,when)
    gain.gain.linearRampToValueAtTime(1,when + fade)
    this.cursor = Math.min(track.duration,Math.max(0,seconds))
    this.start = when - this.cursor
    this.current = track
    if (file) {
      const node = ctx.createBufferSource()
      node.buffer = file.buffer
      node.connect(gain)
      node.start(when, this.cursor)
      this.source = { gain, stop: end => node.stop(end) }
    } else if (this.compat) {
      this.source = this.scheduleBuffers(ctx,score!,gain,when)
    } else {
      const node = new AudioWorkletNode(ctx,'live-set',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]})
      node.port.postMessage({score, at: this.start})
      node.connect(gain)
      this.source = { gain, stop: stop => node.port.postMessage({stop}) }
    }
    this.playing = true
  }

  private scheduleBuffers(ctx: AudioContext, score: Score, gain: GainNode, at: number): Source {
    const synth = new this.compat!(score,ctx.sampleRate)
    const origin = this.start
    const count = Math.round(ctx.sampleRate*.4)
    let frame = Math.round(this.cursor * ctx.sampleRate)
    const refill = () => {
      if (at < ctx.currentTime) {
        at = ctx.currentTime + .015
        frame = Math.round((at-origin)*ctx.sampleRate)
      }
      while (at < ctx.currentTime + 1.6 && at < origin + score.bars*240/score.bpm) {
        const node = ctx.createBufferSource()
        const buffer = ctx.createBuffer(2,count,ctx.sampleRate)
        synth.render(buffer.getChannelData(0),buffer.getChannelData(1),frame)
        node.buffer = buffer
        node.connect(gain)
        node.start(at)
        frame += count
        at = origin + frame/ctx.sampleRate
      }
    }
    refill()
    const timer = window.setInterval(refill, 300)
    return {gain, stop: () => window.clearInterval(timer)}
  }

  private retire(fade: number) {
    if (!this.source) return
    const {gain,stop} = this.source
    const now = this.ctx!.currentTime
    const value = gain.gain.value
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(value,now)
    gain.gain.linearRampToValueAtTime(0,now+fade)
    stop(now+fade)
    window.setTimeout(() => gain.disconnect(), Math.ceil(fade*1000)+200)
    this.source = undefined
    this.venue!.clearEffects()
  }

  pause() {
    this.generation++
    this.time()
    this.retire(.019)
    this.playing = false
  }

  seek(seconds: number) {
    if (!this.current) return
    this.cursor = Math.max(0,Math.min(this.current.duration,seconds))
    if (this.playing) this.startTrack(this.current,this.cursor)
  }

  updateSettings(s: AudioSettings) {
    const o = this.options
    if (o.volume !== s.volume || o.spatial !== s.spatial)
      this.venue?.configure(s.volume,s.spatial)
    o.volume = s.volume
    o.spatial = s.spatial
    o.dropThreshold = s.dropThreshold
    o.buildThreshold = s.buildThreshold
    o.micGain = s.micGain
    o.micThreshold = s.micThreshold
  }

  setListener(x: number,y: number,z: number,yaw: number) {
    this.venue?.setListener(x,y,z,yaw)
  }
  effect(type: SoundEffect, distance: number) { this.venue?.effect(type, distance) }

  async setMic(on: boolean) {
    const token = ++this.micRequest
    if (this.mic) {
      this.mic.stream.getTracks().forEach(t => t.stop())
      this.mic.input.disconnect()
      this.mic = undefined
    }
    if (!on) return
    await this.unlock()
    const stream = await navigator.mediaDevices.getUserMedia({audio:true,video:false})
    try {
      if (token !== this.micRequest) throw new Error('已取消麦克风授权')
      const input = this.ctx!.createMediaStreamSource(stream)
      const meter = this.ctx!.createAnalyser()
      meter.fftSize = 1024
      input.connect(meter) // Deliberately no connection to the speaker bus.
      this.mic = {stream,input,meter}
    } catch (err) {
      stream.getTracks().forEach(t => t.stop())
      throw err
    }
  }

  levels() {
    const energy = this.energy
    energy.low = energy.mid = energy.high = energy.mic = 0
    if (this.venue && this.playing) {
      this.venue.meter.getByteFrequencyData(this.bins)
      const hz = this.ctx!.sampleRate / this.venue.meter.fftSize
      energy.low = this.band(25,220,hz)
      energy.mid = this.band(220,1900,hz)
      energy.high = this.band(1900,10500,hz)
    }
    if (this.mic) {
      this.mic.meter.getFloatTimeDomainData(this.samples)
      let rms = 0
      for (let i = 0; i < this.samples.length; i++) rms += this.samples[i] ** 2
      const level = Math.sqrt(rms / this.samples.length) * this.options.micGain * 6
      const floor = this.options.micThreshold
      energy.mic = bound((level - floor)/Math.max(.001,1-floor))
    }
    return energy
  }
  private band(lo: number, hi: number, hz: number) {
    const a = Math.ceil(lo/hz), b = Math.min(this.bins.length, Math.ceil(hi/hz))
    let total = 0
    for (let i = a; i < b; i++) total += this.bins[i] ** 2
    return Math.sqrt(total / (b-a)) / 255
  }

  cancelAnalysis() { this.analysis?.abort() }

  async prepareOnline(file:File, signal:AbortSignal, credit:{title:string, artist:string, expectedDuration?:number}, progress:(p:number)=>void) {
    const [, {readLocal}] = await Promise.all([this.unlock(),import('./local.ts')])
    return readLocal(this.ctx!,file,signal,progress,credit)
  }

  async analyze(file: File, progress?: (value: number) => void) {
    this.analysis?.abort()
    const request = this.analysis = new AbortController()
    const [, {readLocal}] = await Promise.all([this.unlock(),import('./local.ts')])
    const set = await readLocal(this.ctx!,file,request.signal,progress)
    request.signal.throwIfAborted()
    // Only the currently playing and newly previewed buffers may coexist.
    for (const id of this.locals.keys()) if (id !== this.current?.id) this.locals.delete(id)
    this.locals.set(set.id,set)
    return set.arrange(this.options)
  }

}
