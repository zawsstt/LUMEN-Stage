import { dot, fraction, glow, noise, pin, tau, tint, type Brush, type Palette } from './ink.ts'
import { surface,context } from './kinetic-mesh.ts'
import { phoenixPose, plumage } from './phoenix-feathers.ts'
import { bust } from './phoenix-bust.ts'

const {sin,cos,abs}=Math
let dusk:ReturnType<typeof surface>|undefined,sky:ReturnType<typeof surface>|undefined
function heaven(res:number){
  if(sky?.width===128*res)return sky
  sky=surface(128*res,48*res)
  const c=context(sky)
  c.drawImage(backdrop(),0,0,128*res,48*res)
  c.globalCompositeOperation='lighter'
  c.setTransform(res,0,0,res,64*res,28*res)
  glow(c,0,-.83,15.1,'#e74b0c',.46)
  return sky
}
function backdrop(){
  if(dusk)return dusk
  dusk=surface(768,320)
  const c=context(dusk)
  c.setTransform(5.5,0,0,5.5,384,179)
  const base=c.createLinearGradient(0,-31,0,25)
  base.addColorStop(0,'#020410')
  base.addColorStop(.29,'#100519')
  base.addColorStop(.64,'#3c100f')
  base.addColorStop(.76,'#6d1a0c')
  base.addColorStop(1,'#10040d')
  c.fillStyle=base
  c.fillRect(-70,-33,140,60)
  c.globalCompositeOperation='lighter'
  glow(c,0,-1.47,55,'#ad2204',.62,.53)
  for(let i=0;i<106;i++){
    const a=i/105*tau,r=30+14*noise(85+i)
    const x=cos(a),y=sin(a),w=.27+1.23*noise(i+45)**4
    c.beginPath()
    c.moveTo(5*x,-2+5*y)
    c.lineTo(x*r,-2+y*r)
    c.lineTo(x*r-w*y,-2+y*r+w*x)
    c.fillStyle=i%3?'#ff8c2d04':'#ff8c2d0b'
    c.fill()
  }
  c.globalCompositeOperation='source-over'
  for(let i=0;i<158;i++){
    const x=144*noise(901+i)-72,y=17*noise(i+23)-3+3*sin(.13*x)
    const s=3.27+noise(887+i)*12.82
    glow(c,x,y,s,i%4?'#f2540b':'#270419',.16,.15+.19*noise(i))
  }
  return dusk
}

let rays:ReturnType<typeof surface>|undefined
function halo(){
  if(rays)return rays
  rays=surface(378,378)
  const c=context(rays)
  c.setTransform(14,0,0,14,189,189)
  const arc=c.createLinearGradient(-8,-9,9,8)
  arc.addColorStop(0,'#e07626')
  arc.addColorStop(.36,'#ffcd68')
  arc.addColorStop(.68,'#a13615')
  arc.addColorStop(1,'#ffedaa')
  c.globalCompositeOperation='lighter'
  c.strokeStyle=arc
  for(const r of [7.32,7.59,10.7,12.15]){
    c.beginPath()
    c.arc(0,0,r,0,tau)
    c.lineWidth=r===7.59?.098:.043
    c.stroke()
  }
  for(let row=0;row<2;row++){
    c.beginPath()
    for(let i=0;i<66;i++){
      if((i%3===0)!==!!row)continue
      const a=i*tau/66,x=cos(a),y=sin(a)
      const start=row?10.22:10.81,end=row?12.91:11.26
      c.moveTo(x*start,y*start)
      c.lineTo(x*end,y*end)
    }
    c.lineWidth=row?.11:.066
    c.stroke()
  }
  for(let i=0;i<22;i++)dot(c,cos(tau*i/22)*11.68,sin(tau*i/22)*11.68,.129,'#ffbd51')
  return rays
}
function aureole(c:Brush,t:number){
  c.save()
  c.translate(0,-.83)
  c.rotate(t*.13)
  c.globalCompositeOperation='lighter'
  c.drawImage(halo(),-13.5,-13.5,27,27)
  c.restore()
}

function sparks(c:Brush,t:number,pulse:number,color:string){
  c.save()
  c.globalCompositeOperation='lighter'
  const alpha=c.globalAlpha
  for(let i=0;i<158;i++){
    const s=noise(i+801),v=fraction(noise(i+351)+t*(.46+.92*s))
    const x=132*noise(i+31)-66+3*sin(t*tau+v*4.71+i)
    const y=19-47*v
    if(abs(x)<4.2&&y<7&&y> -8)continue
    const r=.039+.147*s**4
    c.globalAlpha=alpha*(.39+.21*pulse+.3*noise(782+i))*sin(v*Math.PI)
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(x+.28*sin(i+tau*t)*s,y-r*(1.57+3.91*s))
    c.lineWidth=r
    c.strokeStyle=i%4?'#ff7019':color
    c.stroke()
    if(i%10===0)glow(c,x,y,1.28,'#f67012',.82)
  }
  c.restore()
}

export function phoenix(c:Brush,p:Palette,t:number,pulse:number){
  const pose=phoenixPose(t,pin(pulse))
  c.save()
  c.lineJoin=c.lineCap='round'
  c.drawImage(heaven(c.canvas.width/128),-64,-28,128,48)
  c.save()
  c.translate(0,pose.heave)
  aureole(c,pose.a)
  c.restore()
  plumage(c,pose)
  c.save()
  c.translate(0,pose.heave)
  bust(c,pose)
  c.restore()
  sparks(c,t,pulse,tint('#ffdf88',p.light,.09))
  c.restore()
}
