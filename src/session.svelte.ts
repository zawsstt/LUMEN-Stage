import { AudioEngine, tracks } from './audio'
import type { Track } from './audio'
import { config, type Quality } from './config/runtime'
import type { Field } from './engine/field'
import { clamp } from './engine/director'
import { sceneId,sceneName,relayId,relayName } from './engine/repertoire'
import { seats } from './engine/positions'
import type { Photograph } from './photo'
import type { OnlineSong } from './audio/onlineTypes'

type Transfer = {song:OnlineSong; stage:string; format:string; progress:number; received:number}
type Credit = {id:string; song:OnlineSong; format:string; original:File}

const params = new URLSearchParams(location.hash.slice(1))
const entryScene=sceneId(params.get('scene'))
const entryRoute=relayId(params.get('relay'))
const entryLength=['','16','32','48'].indexOf(params.get('length')??'')
const initial = tracks.find(t=>t.id===params.get('track')) ?? tracks[0]
const start = clamp(Number(params.get('t'))||0,0,initial.duration-.1)
const seat = Number(params.get('seat'))-1
const entrySeat = Number.isInteger(seat)&&seats[seat] ? seat : 1
const quality = matchMedia('(pointer:coarse)').matches ? (navigator.hardwareConcurrency<=4?'Low':'Medium') : config.defaults.quality
export const desk=$state({
  ready:false, entering:false, entered:false, error:'', drawer:false, dialog:'', tab:'歌曲', full:false,
  title:initial.title, track:initial, playing:false, pending:'', t:start, look:'L00', section:'intro',
  position:entrySeat, x:0,z:71,yaw:0, toast:'', mic:false, gyro:false, beat:0, visible:true,
  upload:null as Track|null, analyzing:0, failed:'', highlight:null as Photograph|null, holding:false,
  volume:config.defaults.volume, reduceFlash:config.defaults.reduceFlash, reduceMotion:config.defaults.reduceMotion,
  lightOffset:config.defaults.lightOffset, scene:entryScene, relay:entryRoute, length:Math.max(0,entryLength),
  quality:quality as Quality, muted:false, queue:[] as (Track|OnlineSong)[],
  transfer:null as Transfer|null, credit:null as Credit|null, onlineError:'', photoFilter:'原色',
})
let toastTimer=0
export function say(message:string,ms=2400){
  desk.toast=message; clearTimeout(toastTimer); toastTimer=window.setTimeout(()=>desk.toast='',ms)
}

export class Session {
  state={...config.defaults,...config.tiers[quality],quality:quality as Quality}
  audio = new AudioEngine()
  field!:Field
  track=initial
  time=start
  private wasReady!:()=>void
  private ready=new Promise<void>(resolve=>this.wasReady=resolve)
  private at=0
  private nextTrack:Track|null=null
  private changing=false
  private request=0
  private pausedAt=start
  sceneOverride:number=entryScene
  routeOverride=entryRoute
  lengthOverride=Math.max(0,entryLength)
  private revision=0
  private onlineJob?:AbortController
  constructor(){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) this.state.reduceMotion=true
    try {
      const pref=JSON.parse(localStorage.getItem('lumen-comfort')||'{}')
      if(Number.isFinite(pref.lightOffset)) this.state.lightOffset=clamp(Math.round(pref.lightOffset/5)*5,-250,250)
      if(typeof pref.reduceMotion==='boolean') this.state.reduceMotion=pref.reduceMotion
      if(typeof pref.reduceFlash==='boolean') this.state.reduceFlash=pref.reduceFlash
    } catch {}
    desk.lightOffset=this.state.lightOffset
    desk.reduceMotion=this.state.reduceMotion; desk.reduceFlash=this.state.reduceFlash
  }
  attach(field:Field){ this.field=field }
  readyFrame(){ if(!desk.ready){ desk.ready=true; this.wasReady() } }
  async enter(){
    if(desk.entering)return
    desk.entering=true
    try {
      await Promise.all([this.audio.unlock(),this.ready])
      this.audio.updateSettings(this.state)
      await this.play(initial,start)
      desk.entered=true
      document.body.classList.add('inside')
      if(params.get('library')==='online'){
        desk.tab='在线'
        desk.drawer=true
      }else if(params.get('library')==='custom'){
        desk.dialog='local'
      }else say(matchMedia('(pointer:coarse)').matches?'左侧摇杆移动 · 右侧滑动环顾':'W A S D 移动　·　拖动环顾　·　空格跟拍',4700)
    } catch(e) { console.error(e); say('音频启动失败，请重试或检查浏览器的声音设置') }
    finally { desk.entering=false }
  }
  private async play(track:Track,t=0){
    const token=++this.request
    this.changing=true
    try{
      await this.audio.play(track,t)
      if(token!==this.request)return
      this.field?.presentation?.reset()
      this.track=track; this.time=this.pausedAt=t
      desk.track=track; desk.t=t; desk.title=track.title
      this.nextTrack=null; desk.pending=''
      desk.playing=true
    }finally{this.changing=false}
  }
  async choose(track:Track, immediate=false,startAt=0){
    if(this.changing)return
    this.cancelOnline()
    if(desk.playing&&!immediate&&this.nextTrack?.id!==track.id){
      this.at=this.time+Math.min(480/this.track.bpm,this.track.duration-this.time)
      this.nextTrack=track; desk.pending=track.title
      say('下一首　'+track.title+'　·　再选一次立即切换')
    }else {
      try{ await this.play(track,startAt) } catch(e){ console.error(e); say('无法播放该曲目'); this.nextTrack=null; desk.pending='' }
    }
  }
  next(){
    const q=desk.queue.shift()
    if(q && 'files' in q){void this.loadOnline(q);return}
    const next=q?tracks.find(t=>t.id===q.id):tracks[(tracks.indexOf(this.track)+1)%tracks.length]
    void this.choose(next??tracks[0],true)
  }
  saveOriginal(){
    const credit=desk.credit
    if(!credit||credit.id!==this.track.id)return
    const url=URL.createObjectURL(credit.original)
    try{
      const link=document.createElement('a')
      link.href=url
      const title=(credit.song.artist+' - '+credit.song.title)
        .replace(/[\\/:*?"<>|\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').trim()
      link.download=Array.from(title).slice(0,70).join('')+'.'+credit.format.toLowerCase()
      link.click()
    }finally{window.setTimeout(()=>URL.revokeObjectURL(url),30000)}
  }
  cancelOnline(){
    this.onlineJob?.abort()
    this.onlineJob=undefined
    desk.transfer=null
    desk.onlineError=''
  }
  async loadOnline(song:OnlineSong,resolve?:(signal:AbortSignal)=>Promise<OnlineSong>){
    if(this.changing)return
    this.cancelOnline()
    this.audio.cancelAnalysis()
    ++this.revision
    desk.analyzing=0
    this.nextTrack=null
    desk.pending=''
    desk.onlineError=''
    const job=this.onlineJob=new AbortController()
    const signal=job.signal
    desk.transfer={song,stage:'连接音源',format:'',progress:0,received:0}
    try{
      // Unlock on the click, before the first network round trip. Keep the old
      // audio node alive until the new buffer and its lighting cues are ready.
      const [, {downloadSong}]=await Promise.all([this.audio.unlock(),import('./audio/download')])
      signal.throwIfAborted()
      if(resolve){
        desk.transfer!.stage='核对艺人、版本和时长'
        song=await resolve(signal)
        signal.throwIfAborted()
      }
      let lastError:unknown
      const available=[song,...song.alternates??[]]
      for(const candidate of available){
        for(const file of candidate.files){
          signal.throwIfAborted()
          song=candidate
          desk.transfer!.song=song
          const status=desk.transfer!
          const format=file.format.toUpperCase()
          Object.assign(status,{format,stage:file.local?'读取文件':'正在下载',progress:0,received:0})
          let prepared,input:File
          try{
            input=await downloadSong(song,file,signal,(size,total)=>{
              status.received=size
              status.progress=total?Math.min(.99,size/total):0
            })
            signal.throwIfAborted()
            status.stage='正在解码'
            status.progress=0
            this.audio.updateSettings(this.state)
            prepared=await this.audio.prepareOnline(input,signal,{
              title:song.title,artist:song.artist,expectedDuration:song.guest?song.duration:undefined
            },p=>{
              status.stage=p<.2?'正在解码':'分析节拍与灯光'
              status.progress=p
            })
          }catch(error){
            signal.throwIfAborted()
            lastError=error
            continue
          }
          signal.throwIfAborted()
          const next=prepared.arrange(this.state)
          const old=this.audio.locals.get(next.id)
          this.audio.locals.set(next.id,prepared)
          try{await this.play(next)}
          catch(error){
            if(old)this.audio.locals.set(next.id,old)
            else this.audio.locals.delete(next.id)
            throw error
          }
          for(const id of this.audio.locals.keys()) if(id!==next.id)this.audio.locals.delete(id)
          desk.upload=next
          desk.failed=''
          desk.credit={id:next.id,song,format,original:input}
          if(!desk.drawer)say('正在播放　'+next.title+' · '+format)
          return
        }
      }
      throw lastError||new Error('未找到可播放的版本')
    }catch(error){
      if(signal.aborted)return
      desk.onlineError=error instanceof Error?error.message:'在线歌曲加载失败'
      say(desk.onlineError,4200)
    }finally{
      if(this.onlineJob===job){
        this.onlineJob=undefined
        desk.transfer=null
      }
    }
  }
  toggle(){
    if(this.changing)return
    this.cancelOnline()
    if(this.audio.playing) {this.pausedAt=this.audio.time();this.audio.pause();desk.playing=false}
    else void this.play(this.track,this.pausedAt)
  }
  seek(t:number){
    if(this.changing)return
    this.field?.presentation?.reset()
    this.time=this.pausedAt=clamp(t,0,this.track.duration-.02)
    this.nextTrack=null;desk.pending=''
    this.audio.seek(this.time);desk.t=this.time
  }
  tick(){
    if(this.audio.playing)this.time=this.audio.time()
    const left=this.at-this.time, beat=60/this.track.bpm
    const fade=this.nextTrack?clamp((left-beat)/(7*beat)):1
    if(this.audio.playing&&!this.changing) {
      if(this.nextTrack && left<=.02)void this.choose(this.nextTrack,true)
      else if(this.time>=this.track.duration-.015){
        if(this.onlineJob){
          this.pausedAt=this.time
          this.audio.pause()
          desk.playing=false
        }else this.next()
      }
    }
    return fade
  }
  settings(){
    const s=this.state
    desk.quality=s.quality;desk.volume=s.volume;desk.lightOffset=s.lightOffset
    desk.reduceFlash=s.reduceFlash; desk.reduceMotion=s.reduceMotion
    desk.playing=this.audio.playing
    if(desk.entered)desk.t=this.time
  }
  quality(level:Quality){
    Object.assign(this.state,config.tiers[level],{quality:level})
    desk.quality=level
    this.field.rebuild()
  }
  comfort(key:'reduceFlash'|'reduceMotion'){
    desk[key]=this.state[key]=!this.state[key]
    this.saveComfort()
  }
  offset(value:number){
    if(!Number.isFinite(value))return
    desk.lightOffset=this.state.lightOffset=clamp(Math.round(value/5)*5,-250,250)
    this.saveComfort()
  }
  private saveComfort(){
    const {reduceFlash,reduceMotion,lightOffset}=desk
    try{localStorage.setItem('lumen-comfort',JSON.stringify({reduceFlash,reduceMotion,lightOffset}))}catch{}
  }
  async mic(){
    try { await this.audio.setMic(!desk.mic); desk.mic=!desk.mic }
    catch {say('无法访问麦克风，请检查浏览器权限')}
  }
  async analyze(file:File){
    this.cancelOnline()
    const token=++this.revision
    desk.analyzing=.01;desk.failed=''; desk.upload=null
    try{
      this.audio.updateSettings(this.state)
      const track = await this.audio.analyze(file, (p:number)=>{if(token===this.revision)desk.analyzing=Math.max(p,.01)})
      if(token===this.revision)desk.upload=track
    }catch(e){if(token===this.revision)desk.failed=e instanceof Error?e.message:'未能解码音频'}
    finally{if(token===this.revision)desk.analyzing=0}
  }
  rearrange(shift=0){
    const edited=desk.upload
    if(!edited)return
    const set=this.audio.locals.get(edited.id)
    if(!set)return
    const next=set.arrange(this.state,edited,shift)
    desk.upload=next
    // A new lighting pass on the song already playing leaves the audio
    // source, cursor, and queued track untouched.
    if(this.track.id===next.id)desk.track=this.track=next
  }
  launch(at?:number){
    if(!desk.upload)return
    const next=$state.snapshot(desk.upload)
    if(at===undefined&&this.track.id===next.id&&this.audio.playing){
      desk.track=this.track=next
    }else void this.choose(next,true,at??0)
    desk.dialog='';desk.drawer=false
  }
  async photo(auto=false){
    // Queue the exact cue frame before yielding. Keep one unencoded canvas
    // in memory. A firework never forces a JPEG readback or loads the encoder.
    const {id,title,artist}=this.track
    const time=this.time,look=this.field.frame.look,filter=desk.photoFilter
    const image=await this.field.capture()
    desk.highlight={image,id,title,artist,time,look,filter}
    if(auto)say('已捕捉高潮画面　·　可在拍照模式中保存')
    else await this.save()
  }
  async save(){
    const shot=desk.highlight
    if(!shot)return
    try {
      const {exposePhoto}=await import('./photo')
      const url=await exposePhoto(shot)
      const a=document.createElement('a')
      a.href=url;a.download='LUMEN-'+shot.id+'.jpg';a.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),15000)
    } catch {say('照片生成失败，请重试')}
  }
  async share(){
    if(!tracks.includes(this.track)){ say('本地歌曲仅可分享照片'); return }
    const url=new URL(location.href)
    const share=new URLSearchParams({artist:this.track.artist,track:this.track.id,
      t:this.time.toFixed(3),seat:String(desk.position+1)})
    const name=sceneName(this.sceneOverride)
    if(this.sceneOverride&&name)share.set('scene',name)
    const relay=relayName(this.routeOverride)
    if(this.routeOverride&&relay)share.set('relay',relay)
    if(this.lengthOverride&&this.sceneOverride)share.set('length',String(16*this.lengthOverride))
    url.hash=share.toString()
    try{await navigator.clipboard.writeText(url.href);say('已复制此刻的演出链接')}
    catch {location.hash=url.hash; say('已将演出时刻写入地址栏')}
  }
}
export const session=new Session()
