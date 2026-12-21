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
  private last=0
  clock=0
  private resolution=new Resolution()
  private delta=0
  private previous={burst:100,fire:100,steam:100,drop:100}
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
    document.addEventListener('visibilitychange',()=>{this.last=0;this.resolution.reset()})
  }
  rebuild(){
    const s=this.session.state
    this.ratio=s.resolution;this.quality=s.quality
    this.resolution.reset(true)
    this.last=0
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
    const s=this.director.cue(session.state,session.track,session.time,this.clock,this.levels,desk.entered,fade)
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
    const gain=1-Math.exp(-this.delta*8)
    for(const k of Object.keys(samples) as (keyof typeof samples)[])this.levels[k]+=(samples[k]-this.levels[k])*gain
  }
  submit(s:State){
    const f=this.frame, { audio }=this.session
    this.director.protect(s)
    this.controls.update(s,f,this.delta)
    this.stage.update(Object.assign(this.stageFrame,s,f),this.camera)
    s.led*=this.stage.show.spill
    this.site.update(s,f,this.camera)
    this.audience(s,f,this.camera,this.controls.jumped)
    this.fx.update(s,f,this.camera)
    const p=this.camera.position
    audio.updateSettings(s);audio.setListener(p.x,p.y,p.z,this.camera.rotation.y)
    if(desk.entered&&audio.playing){
      const dist=p.length(), prev=this.previous
      if(f.burst>=0 && f.burst<1 && (prev.burst<0||prev.burst>f.burst))audio.effect('firework',Math.hypot(dist,46))
      if(f.drop<.5&&prev.drop>f.drop)audio.effect('cheer',4)
      if(f.fire<.5&&prev.fire>f.fire)audio.effect('flame',dist)
      if(f.steam<.5&&prev.steam>f.steam)audio.effect('co2',dist)
      if(f.burst>=.78&&prev.burst<.78&&!f.single)void this.session.photo(true)
      prev.burst=f.burst;prev.drop=f.drop;prev.fire=f.fire;prev.steam=f.steam
    }
    this.output.render(s,f)
  }
}
