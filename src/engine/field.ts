import { PresentationClock, followLevels } from './sync'
import { cueSounds, type Audition } from './cueSound'
import { focusEffects } from '../stage/program'
import * as T from 'three/webgpu'
import { createStage, type StageFrame } from '../stage'
import { loadHardware } from '../stage/hardware'
import { desk, type Session } from '../session.svelte'
import type { State } from '../config/runtime'
import { Controls } from './controls'
import { Director, silent } from './director'
import { world,turbulence } from './world'
import { crowd } from './crowd'
import { effects } from './effects'
import { lens } from './lens'
import { Resolution } from './resolution'

export class Field {
  readonly scene=new T.Scene()
  private camera=new T.PerspectiveCamera(55,innerWidth/innerHeight,.06,520)
  private renderer:T.WebGPURenderer
  private site!:ReturnType<typeof world>
  private noise=turbulence()
  private audience!:ReturnType<typeof crowd>
  stage!:ReturnType<typeof createStage>
  private stageFrame={} as StageFrame
  private fx!:ReturnType<typeof effects>
  private output!:ReturnType<typeof lens>
  readonly presentation=new PresentationClock()
  private last=0
  clock=0
  private resolution=new Resolution()
  private delta=0
  private captureUntil=-1
  private snapshots:((img:HTMLCanvasElement)=>void)[]=[]
  readonly levels={...silent}
  private ratio=1
  private quality=''
  private lastStep=0
  get ms(){return this.resolution.ms}
  director=new Director()
  frame=this.director.frame
  controls:Controls
  constructor(public canvas:HTMLCanvasElement,private session:Session){
    const preferGPU=['High','Ultra'].includes(session.state.quality)
    this.renderer=new T.WebGPURenderer({canvas,antialias:false,alpha:false,
      powerPreference:preferGPU?'high-performance':undefined})
    this.controls=new Controls(this.camera,canvas,session)
  }
  async init(){
    const [kit]=await Promise.all([loadHardware(),this.renderer.init()])
    this.renderer.toneMapping=T.AgXToneMapping
    this.renderer.shadowMap.enabled=true
    this.stage=createStage(this.scene,kit)
    this.site=world(this.scene,this.noise,this.stage.pool)
    this.audience=crowd(this.scene,this.stage.pool)
    this.rebuild()
    window.addEventListener('resize',this.resize)
    document.addEventListener('visibilitychange',()=>{this.last=0;this.presentation.reset();this.resolution.reset()})
  }
  rebuild(){
    const s=this.session.state
    this.ratio=s.resolution;this.quality=s.quality
    this.resolution.reset(true)
    this.last=0
    this.presentation.reset()
    this.fx?.dispose()
    this.fx=effects(this.scene,this.renderer,this.noise,s.particleCap,s.volumetric)
    this.output?.dispose()
    this.output=lens(this.renderer,this.scene,this.camera,this.noise,s)
    this.site.shadow(s.shadowSize)
    this.resize()
  }
  private resize=()=>{
    this.camera.aspect=innerWidth/innerHeight
    this.camera.updateProjectionMatrix()
    const cap=this.quality==='Ultra'?2:1.45
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,cap)*this.ratio*this.resolution.scale)
    this.renderer.setSize(innerWidth,innerHeight,false)
  }
  capture(){return new Promise<HTMLCanvasElement>(resolve=>this.snapshots.push(resolve))}
  start(){
    const loop=(now:number)=>{
      try{
        // Keep the show moving behind the analysis modal while allowing its
        // worker messages to reach the main thread even on an overloaded GPU.
        const gap=!desk.entered?90:desk.dialog==='local'&&desk.analyzing?66:this.quality==='Low'?31:0
        if (document.visibilityState!=='hidden' &&
          (!this.last||now-this.last>=gap||this.snapshots.length))this.render(now)
      }catch(e){
        console.error(e);desk.error='渲染中断，请刷新后重试。'
        return
      }
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  }
  private render(now:number){
    const session=this.session
    const elapsed=this.last?now-this.last:0
    this.delta=Math.min(.1,elapsed?elapsed/1000:1/60)
    this.last=now
    const active=desk.entered&&session.audio.playing&&!desk.analyzing
    if(this.resolution.sample(elapsed,active,this.quality==='Low'?34:16.67))this.resize()
    const fade=session.tick()
    this.advance()
    const playing=desk.entered&&session.audio.playing
    const visual=this.presentation.sample(session.time,session.track.duration,elapsed,performance.now()-now,
      session.state.lightOffset,playing)
    const s=this.director.cue(session.state,session.track,visual,playing?visual:this.clock,this.levels,desk.entered,fade)
    if(session.sceneOverride&&!s.cinema)s.cinema=session.sceneOverride
    if(session.routeOverride&&!s.cinemaRoute)s.cinemaRoute=session.routeOverride
    if(session.lengthOverride&&!s.cinemaLength)s.cinemaLength=session.lengthOverride
    this.submit(s)
    if(this.snapshots.length){
      const copy=document.createElement('canvas')
      copy.width=this.canvas.width;copy.height=this.canvas.height
      copy.getContext('2d')!.drawImage(this.canvas,0,0)
      for(const resolve of this.snapshots.splice(0)) resolve(copy)
    }
    if(!desk.ready)session.readyFrame()
    if(now-this.lastStep>80){
      this.lastStep=now;session.settings()
      desk.section=this.frame.section;desk.look=this.frame.look;desk.beat=this.frame.beat
    }
  }
  advance(){
    const {audio,time}=this.session
    this.clock=audio.playing?time:this.clock+this.delta
    const samples=audio.levels()
    followLevels(this.levels,samples,this.delta)
  }
  selectPicture(){
    const current=this.stageFrame
    if(!this.session.audio.playing||!Number.isFinite(current.cursor))return
    const {cinema,cinemaRoute,cinemaLength,cursor:at}=current
    current.selection={cinema,cinemaRoute,cinemaLength,at}
  }
  submit(s:State,audition?:Audition){
    const f=this.frame, { audio }=this.session
    this.director.protect(s)
    this.controls.update(s,f,this.delta)
    const edit=this.stageFrame.selection
    if(edit&&(this.presentation.previousCursor<0||!audio.playing||f.cursor<edit.at||f.cursor-edit.at>=.84))
      this.stageFrame.selection=undefined
    this.stage.update(Object.assign(this.stageFrame,s,f),this.camera)
    const focus=this.stage.show.program.rigFocus
    if(this.stage.show.program.focus){
      s.primary=this.stageFrame.primary
      s.secondary=this.stageFrame.secondary
      s.accent=this.stageFrame.accent
    }
    s.led*=this.stage.show.spill*(1-focus*.34)
    focusEffects(s,focus,audition)
    this.site.update(s,f,this.camera)
    this.audience(s,f,this.camera,this.controls.jumped)
    this.fx.update(s,f,this.camera,focus,audition?.flame||audition?.co2?1:this.stage.show.program.route)
    const p=this.camera.position
    audio.updateSettings(s);audio.setListener(p.x,p.y,p.z,this.camera.rotation.y)
    if(desk.entered&&audio.playing){
      const {track,time}=this.session, dist=p.length()
      const previous=this.presentation.previousCursor
      const cues=cueSounds(track,previous,time,audition?.triggers)
      if(previous<0||time<previous)this.captureUntil=-1
      if(cues.firework&&s.fireworks>0){
        audio.effect('firework',Math.hypot(dist,46))
        this.captureUntil=time+2
      }
      if(cues.cheer)audio.effect('cheer',4)
      if(cues.flame&&s.flame>0)audio.effect('flame',dist)
      if(cues.co2&&s.co2>0)audio.effect('co2',dist)
      // Photograph the displayed shell once, even if calibration changes.
      if(time<=this.captureUntil&&f.burst>=.78&&f.burst<2&&!f.single){
        this.captureUntil=-1
        void this.session.photo(true)
      }
    }
    this.output.render(s,f)
  }
}
