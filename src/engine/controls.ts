import { Vector3, PerspectiveCamera, MathUtils } from 'three/webgpu'
import type { State } from '../config/runtime'
import { desk, say, type Session } from '../session.svelte'
import { clamp, type Frame } from './director'

import { seats,typing } from './positions'
const ease=(from:number,to:number)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))
export class Controls {
  private keys=new Set<string>()
  private moving=false
  private at=new Vector3()
  private yaw=0
  private pitch=0
  private target:Vector3|null=null
  private toYaw=0
  private toPitch=0
  private ground=new Vector3()
  private drag:{x:number;y:number;id:number;travel:number}|null=null
  private jumpAt=-1
  private hold=false
  private gyroStart=0
  private lastStep=0
  private active=false
  stick=[0,0]
  get player(){return this.at}
  get isBlocked(){return this.el.inert}
  constructor(public camera:PerspectiveCamera, private el:HTMLCanvasElement, private session:Session){
    this.go(desk.position,true)
    el.addEventListener('pointerdown',e=>{
      if(!this.enabled()||e.button!==0)return
      this.drag={x:e.clientX,y:e.clientY,id:e.pointerId,travel:0}
      if(!document.pointerLockElement)el.setPointerCapture(e.pointerId)
    })
    window.addEventListener('pointermove',e=>{
      if(!this.enabled())return
      const d=this.drag
      if(document.pointerLockElement===el) this.look(e.movementX,e.movementY)
      else if(d && d.id===e.pointerId){
        const dx=e.clientX-d.x,dy=e.clientY-d.y
        d.travel+=Math.hypot(dx,dy)
        if(d.travel>3)this.look(dx,dy)
        d.x=e.clientX;d.y=e.clientY
      }
    })
    el.addEventListener('pointerup',e=>{
      if(this.enabled()&&this.drag && this.drag.travel<5&&!document.pointerLockElement){
        const ray=new Vector3(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5)
          .unproject(camera).sub(camera.position).normalize()
        if(ray.y<-.035) {
          this.ground.copy(this.at).addScaledVector(ray,Math.min(60,-camera.position.y/ray.y))
          this.moving=true
        }
      }
      this.drag=null
    })
    window.addEventListener('keydown',e=>{
      if(!this.enabled()||e.repeat||typing(e.target)||e.ctrlKey||e.metaKey||e.altKey)return
      if(e.code==='Space' && !(e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))){
        e.preventDefault();this.jump(true)
      }else if(/^Digit[1-7]$/.test(e.code))this.go(Number(e.key)-1)
      else this.keys.add(e.code)
    })
    window.addEventListener('keyup',e=>{
      this.keys.delete(e.code)
      if(e.code==='Space')this.jump(false)
    })
    window.addEventListener('blur',()=>this.clear())
    window.addEventListener('deviceorientation',e=>{
      if(!desk.gyro||!this.enabled()||e.alpha==null||e.beta==null)return
      if(!this.gyroStart)this.gyroStart=e.alpha-this.yaw*180/Math.PI
      this.yaw=MathUtils.degToRad(e.alpha-this.gyroStart)
      this.pitch=clamp(MathUtils.degToRad(e.beta-72),-1.35,1.35)
    })
  }
  private enabled(){return !this.isBlocked && desk.entered && !desk.dialog && !typing(document.activeElement)}
  clear(){
    if(document.pointerLockElement===this.el)document.exitPointerLock()
    this.drag=null;this.keys.clear();this.moving=false;this.stick=[0,0];this.jump(false)
  }
  pointerLock(){
    if(this.isBlocked||!this.el.requestPointerLock)return
    this.el.requestPointerLock()?.catch(()=>say('浏览器未允许锁定视角'))
  }
  async gyro(){
    try{
      const sensor=DeviceOrientationEvent as typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>}
      if(!desk.gyro&&sensor.requestPermission&&await sensor.requestPermission()!=='granted')throw Error()
      desk.gyro=!desk.gyro; this.gyroStart=0
    }catch{say('无法启用陀螺仪')}
  }
  private look(x:number,y:number){
    this.target=null
    const rate=this.session.state.sensitivity*.003
    this.yaw-=x*rate; this.pitch=clamp(this.pitch-y*rate,-1.45,1.45)
  }
  go(i:number,init=false){
    if(this.isBlocked || !seats[i])return
    this.clear()
    const [,x,y,z,tx,ty,tz]=seats[i]
    this.target=new Vector3(x,y,z)
    this.toYaw=ease(this.yaw,Math.atan2(x-tx,z-tz))
    this.toPitch=Math.atan2(ty-y,Math.hypot(tx-x,tz-z))
    if(init||this.session.state.reduceMotion){
      this.at.copy(this.target);this.yaw=this.toYaw;this.pitch=this.toPitch;this.target=null
    }
    desk.position=i
  }
  jump(pressed:boolean){
    if(!pressed){this.hold=desk.holding=false;return}
    if(!this.enabled() || this.hold)return
    const f=this.session.field.frame
    this.jumpAt=f.time; this.hold=true
    if(Math.abs(f.beat-Math.round(f.beat))<.14)say('踩中节拍',640)
  }
  get jumped(){return this.jumpAt}
  update(s:State,f:Frame,dt:number){
    const enabled=this.enabled(), key=(code:string)=>this.keys.has(code)?1:0
    const pad=enabled?navigator.getGamepads?.()[0]:null
    const axis=(i:number)=>pad&&Math.abs(pad.axes[i])>.12?pad.axes[i]:0
    if(axis(2)||axis(3))this.look(axis(2)*dt*600,axis(3)*dt*600)
    if(pad?.buttons[0]?.pressed)this.jump(true)
    else if(this.active)this.jump(false)
    this.active=!!pad?.buttons[0]?.pressed
    let side=key('KeyD')-key('KeyA')+this.stick[0]+axis(0), forward=key('KeyW')-key('KeyS')-this.stick[1]-axis(1)
    if(side||forward)this.moving=false
    if(this.moving){
      side=this.ground.x-this.at.x;forward=this.at.z-this.ground.z
      if(Math.hypot(side,forward)<.25)this.moving=false
    }
    const moving=enabled&&(side||forward)
    const a=this.at
    if(moving){
      this.target=null
      const speed=dt*s.walkSpeed*(key('ShiftLeft')?2:1)*(a.z>6&&a.z<46?.62:1)/Math.max(1,Math.hypot(side,forward))
      const rot=this.moving?0:this.yaw
      const x=clamp(a.x+(side*Math.cos(rot)-forward*Math.sin(rot))*speed,-74.6,74.6)
      const z=clamp(a.z-(forward*Math.cos(rot)+side*Math.sin(rot))*speed,-46,199)
      const onStage=desk.position===4 && Math.abs(x)<5 && z>=-5.4 && z<=-1.4
      const inside=(x:number,z:number)=>Math.abs(x)<61 && z>-26 && z<7
      if(onStage||!inside(x,z)) {a.x=x;a.z=z}
      else if(!inside(x,a.z))a.x=x
      else if(!inside(a.x,z))a.z=z
      else this.moving=false
      const height=desk.position===6 ? seats[6][2] : onStage?seats[4][2] : Math.abs(a.x)<5 && Math.abs(a.z-62)<5 ?7.7:Math.abs(a.x+54)<8&&Math.abs(a.z-48)<6?5.7:1.7
      a.y=MathUtils.damp(a.y,height,8,dt)
      if(f.time-this.lastStep>.45&&height<5){
        this.lastStep=f.time;this.session.audio.effect('step',1)
      }
    }
    if(this.target){
      const gain=1-Math.exp(-dt*6.6)
      a.lerp(this.target,gain);this.yaw+=(this.toYaw-this.yaw)*gain;this.pitch+=(this.toPitch-this.pitch)*gain
      if(a.distanceTo(this.target)<.03){a.copy(this.target);this.target=null}
    }
    const jump=f.time-this.jumpAt
    desk.holding=this.hold&&jump>.38
    const bob=s.shake*((moving?.045:0)*Math.sin(f.time*11)+.008*f.low)
    this.camera.position.copy(a)
    this.camera.position.y+=bob+(jump>=0 && jump<.58?Math.sin(jump/.58*Math.PI)*.56*f.motion:0)
    this.camera.rotation.set(this.pitch+s.shake*f.kick*.0012,this.yaw,0,'YXZ')
    const fov=clamp(s.fov+(desk.position===0?20:desk.position===2?4:desk.position===6?-6:0)+Math.max(0,1.35-this.camera.aspect)*33,27,110)
    if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix()}
    desk.x=a.x; desk.z=a.z; desk.yaw=this.yaw
  }
}
