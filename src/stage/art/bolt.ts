// Front of the shuttle is the origin. Geometry, wake and gate crossings use
// score time, so a seek reproduces the same pose and ejecta.
import { projectileX } from '../program.ts'
import { fraction, glow, line, noise, pin, smooth, tau, tint, type Brush, type Palette } from './ink.ts'

const { sin, cos, abs, max, min }=Math
const white='#fffce5', hot='#ff6819', blue='#287bff'
const alloy=0, brass=1, carbon=2, rim=3, amber=4, ice=5
type Vertex={x:number;y:number;z:number;u:number;v:number;depth:number}
type Face={a:Vertex;b:Vertex;c:Vertex;d:Vertex;nx:number;ny:number;nz:number;material:number;order:number}
type Section=[x:number,radius:number,halfWidth:number,sweep:number]
const verts:Vertex[]=[],faces:Face[]=[],visible:Face[]=[]
function vertex(x:number,r:number,a:number) {
  const p={x,y:r*sin(a),z:r*cos(a),u:0,v:0,depth:0}
  verts.push(p)
  return p
}
function quad(a:Vertex,b:Vertex,c:Vertex,d:Vertex,material:number) {
  // Diagonals give a usable average normal on the twisted bevels.
  const u=c.x-a.x,v=c.y-a.y,w=c.z-a.z, i=d.x-b.x,j=d.y-b.y,k=d.z-b.z
  const x=v*k-w*j,y=w*i-u*k,z=u*j-v*i
  const l=Math.hypot(x,y,z)
  if(l>1e-6)faces.push({a,b,c,d,nx:x/l,ny:y/l,nz:z/l,material,order:0})
}

// The root, two chamfers, and a ridge per blade. Vary the sweep along
// its length to expose the hot core between the overlapping titanium scales.
function blades(n:number,offset:number,material:number,profile:Section[]){
  for(let j=0;j<n;j++){
    const centre=offset+tau*j/n
    let last:Vertex[]=[]
    for(const [x,r,w,twist] of profile){
      const points=[-1,-.78,0,.78,1].map((k,i)=>
        vertex(x,r*(i===0||i===4?.9:i===2?1:.976),centre+twist+k*w))
      for(let i=0;i<4&&last.length;i++){
        const m=i===0?rim:i===3?carbon:material
        quad(last[i],points[i],points[i+1],last[i+1],m)
      }
      last=points
    }
  }
}
function band(n:number,material:number,profile:[number,number][],offset=0){
  let previous:Vertex[]=[]
  for(const [x,r] of profile){
    const row=Array.from({length:n},(_,i)=>vertex(x,r,offset+tau*i/n))
    if(previous.length)for(let i=0;i<n;i++){
      const j=(i+1)%n
      quad(previous[i],row[i],row[j],previous[j],material)
    }
    previous=row
  }
}
// Rear stator and annular induction coil.
blades(8,.16,brass,[[-19.6,2.26,.31,0],[-18,2.57,.34,-.1],[-16.7,2.38,.33,-.13]])
band(20,alloy,[[-16.92,2.36],[-16.65,2.66],[-16.24,2.66],[-16.04,2.32]])
band(20,amber,[[-16.09,2.3],[-15.58,2.3]])
band(20,carbon,[[-15.59,2.36],[-15.22,2.64],[-14.63,2.64]])
band(20,rim,[[-14.63,2.64],[-14.48,2.3]])
// Long tapered flying buttresses with a recessed spine.
blades(7,.19,alloy,[[-14.7,2.25,.38,0],[-13.8,2.8,.37,.08],[-10.3,2.85,.33,.27],[-8.17,2.49,.19,.5],[-7.58,2.24,.02,.56]])
band(20,brass,[[-7.68,2.22],[-7.42,2.56],[-6.89,2.56],[-6.56,2.16]])
band(20,ice,[[-6.54,2.17],[-6.31,2.17]])
// The long ogive ends at x = 0, exactly on the tower light chase.
blades(9,-.2,brass,[[-6.35,2.28,.337,.2],[-5.51,2.37,.34,.16],[-3.6,1.91,.32,0],[-1.58,.98,.31,-.12],[0,0,0,0]])

// A narrow overhead strip, cool rim and warm bounce reflected in the metal.
// Cache the reflection ramp to avoid allocating a CSS string for each face.
const ramps=[alloy,brass,carbon,rim].map(m=>Array.from({length:256},(_,i)=>{
  const k=i/255
  const stops=m===brass?['#28120e','#a04b14','#ffb34d','#fff3c6','#ffffff']:
    m===carbon?['#02050c','#101925','#23354f','#496582','#91dfff']:
    m===rim?['#573f34','#be9865','#fff1b2','#fcffff','#ffffff']:
    ['#051125','#284675','#80a4c2','#ebf9ff','#ffffff']
  const index=min(3,Math.floor(k*4))
  return tint(stops[index],stops[index+1],k*4-index)
}))
function reflection(c:Brush,f:Face,value:number,drive:number) {
  if(f.material===ice)return '#bbf6ff'
  if(f.material===amber)return drive>.68?'#fff9a5':'#ff9c1a'
  const ramp=ramps[f.material], light=min(255,Math.floor(value*255))
  if(f.b.x-f.a.x<1.2||f.material===carbon)return ramp[light]
  // Reflections of the accelerator's narrow banks of strip lights.
  const g=c.createLinearGradient(f.a.u,f.a.v,f.b.u,f.b.v)
  g.addColorStop(0,ramp[Math.floor(.7*light)])
  g.addColorStop(.16,ramp[light])
  g.addColorStop(.46,ramp[Math.floor(.88*light)])
  g.addColorStop(.64,ramp[min(255,light+26)])
  g.addColorStop(.71,ramp[light])
  g.addColorStop(1,ramp[Math.floor(.63*light)])
  return g
}
function inlay(c:Brush,{a,b,d}:Face) {
  // Machine slots use coordinates on the individual rotating face.
  c.save()
  c.transform(b.u-a.u,b.v-a.v,d.u-a.u,d.v-a.v,a.u,a.v)
  c.fillStyle='#030a19d9'
  c.fillRect(.08,.22,.64,.41)
  c.fillRect(.76,.22,.06,.41)
  c.fillRect(.85,.22,.04,.41)
  c.fillStyle='#9bdeff'
  c.fillRect(.12,.37,.27,.11)
  c.fillStyle='#ff9423'
  c.fillRect(.61,.32,.07,.21)
  c.fillStyle='#f4ffff73'
  c.fillRect(.08,.63,.64,.074)
  c.restore()
}
function metal(c:Brush,roll:number,angle:number,drive:number) {
  const a=sin(roll),b=cos(roll),s=sin(angle),h=cos(angle)
  const focal=55
  // Camera looks obliquely down the shaft. A point passing over the near
  // meridian expands and shifts left, then disappears behind the hub.
  for(const p of verts){
    const z=p.y*a+p.z*b
    p.depth=p.x*s+z*h
    const f=focal/(focal-p.depth)
    p.u=(p.x*h-z*s)*f
    p.v=(p.y*b-p.z*a)*f
  }
  // Seamless machined underbody, seen only through the vents.
  const g=c.createLinearGradient(0,-2.1,0,2.1)
  for(const [k,v] of [[0,'#2f73af'],[.1,'#05111f'],[.24,'#a8410e'],[.31,'#ffb341'],[.38,'#75310d'],
    [.48,'#ff6011'],[.54,'#ffffc8'],[.64,'#ff6b13'],[.76,'#431808'],[.85,'#0e1626'],[1,'#58ceff']] as const)g.addColorStop(k,v)
  c.beginPath()
  c.moveTo(-18.71,-1.91)
  c.lineTo(-5.9,-2.03)
  c.lineTo(0,0)
  c.lineTo(-5.9,2.03)
  c.lineTo(-18.71,1.91)
  c.closePath()
  c.fillStyle=g
  c.fill()
  visible.length=0
  for(const face of faces){
    const {a,b,c,d}=face
    if((c.u-a.u)*(d.v-b.v)<=(c.v-a.v)*(d.u-b.u))continue
    face.order=a.depth+b.depth+c.depth+d.depth
    visible.push(face)
  }
  visible.sort((x,y)=>x.order-y.order)
  c.lineJoin='round'
  c.lineWidth=.044
  for(const f of visible){
    const y=f.ny*b-f.nz*a, z=f.ny*a+f.nz*b
    const nx=f.nx*h-z*s, nz=f.nx*s+z*h
    const key=max(0,-y*.52+nz*.83+nx*.2)
    const edge=max(0,y*.81+nz*.53+nx*.25)
    const sky=max(0,-y*.98+nz*.19)
    const value=.065+.16*max(0,nz)+.26*max(0,-y)+.18*max(0,nx)+
      .73*key**34+.56*edge**35+.34*sky**14
    c.fillStyle=c.strokeStyle=reflection(c,f,value,drive)
    c.beginPath()
    c.moveTo(f.a.u,f.a.v)
    c.lineTo(f.b.u,f.b.v)
    c.lineTo(f.c.u,f.c.v)
    c.lineTo(f.d.u,f.d.v)
    c.closePath()
    c.fill()
    c.stroke()
    if(f.material===alloy&&f.b.x-f.a.x>3)inlay(c,f)
  }
}

const motes=Array.from({length:58},(_,i)=>({
  phase:noise(27+i), side:i%2?1:-1, speed:.56+.56*noise(i+114), scatter:.25+.75*noise(i+75),
  weight:noise(i+323), drift:noise(i+165)*tau
}))
function wake(c:Brush,t:number,drive:number,thrust:number,tone:string){
  const tail=-18.15, length=8+29*thrust
  const alpha=c.globalAlpha*drive
  c.save()
  c.globalCompositeOperation='lighter'
  glow(c,tail,0,11,tone,.52*drive,.34)
  glow(c,tail-length*.35,0,length*.73,hot,.42*drive,.14)
  const jet=c.createLinearGradient(tail-length,0,tail,0)
  jet.addColorStop(0,hot+'00')
  jet.addColorStop(.54,hot+'47')
  jet.addColorStop(.79,'#ff8336a8')
  jet.addColorStop(.94,'#ffdda9')
  jet.addColorStop(1,white)
  for(let i=0;i<5;i++){
    const a=t*tau*4+.4*i
    const peak=tail-length*(1-i*.118)
    const r=1.9-.27*i
    c.beginPath()
    c.moveTo(tail,-r)
    c.bezierCurveTo(tail-length*.21,-r*.46,peak+length*.18,.54*sin(a),peak,.19*sin(2*a))
    c.bezierCurveTo(peak+length*.2,.49*cos(a),tail-length*.22,r*.54,tail,r)
    c.fillStyle=jet
    c.globalAlpha=alpha*(i?.34:.76)
    c.fill()
  }
  for(const [i,m] of motes.entries()){
    const age=fraction(m.phase+t*10*m.speed)
    const x=tail-age*length*m.speed
    const y=m.side*(1+1.17*m.weight+age*5*m.scatter)+.23*sin(age*7+m.drift)
    c.globalAlpha=alpha*(1-age)**2
    line(c,i%6?i%3?hot:white:tone,.045+.092*m.weight,x,y,x-1-4*m.weight*thrust,y+.15*m.side)
  }
  c.restore()
}

// Inverse of the dimmers' cubic smoothstep. Shock expansion continues in
// elapsed beats even at the last aperture, when the shuttle has stopped.
const gates=Array.from({length:19},(_,i)=>{
  const x=(i-9)*6
  return {x,time:.5+.5*Math.sin(Math.asin(x/54)/3)}
})
function impacts(c:Brush,t:number,drive:number,tone:string){
  const alpha=c.globalAlpha
  c.save()
  c.globalCompositeOperation='lighter'
  for(const {x,time} of gates){
    const center=x===0, big=center||abs(x)===54
    const age=(t-time)*16
    const life=big?2.32:.73
    if(age<0||age>=life)continue
    const u=age/life, energy=(1-u)**2*(big?1:.57)*drive
    const radius=(big?2.5:1.6)+(big?15:6)*u**.75
    glow(c,x,0,big?11:5,hot,energy*.49,1.23)
    c.globalAlpha=alpha*energy
    c.beginPath()
    c.ellipse(x+2*u,0,radius*(center?.68:.27),radius,0,0,tau)
    c.lineWidth=.06+.18*energy
    c.strokeStyle=center?'#ffb557':tone
    c.stroke()
    const count=big?54:13
    for(let i=0;i<count;i++){
      const m=motes[i]
      const a=m.drift+time*17
      const speed=m.speed*(big?16:8)
      const dx=speed*(cos(a)*.96+.43),dy=speed*sin(a)
      const px=x+u*dx,py=sin(a)*1.17+dy*u+u*u*2
      const trail=min(u,.055+.093*m.weight)
      c.globalAlpha=min(1,energy*(.46+.68*m.scatter))*alpha
      line(c,i%5?i%2?'#ff9133':white:tone,.06+.12*m.weight,px-dx*trail,py-dy*trail,px,py)
    }
    c.globalAlpha=alpha
  }
  c.restore()
}

export function bolt(c:Brush,p:Palette,t:number,pulse:number){
  const x=projectileX(t)
  const thrust=smooth((t-.2)/.16)*(1-smooth((t-.67)/.13))
  const drive=(.36+.52*thrust+.12*pin(pulse))
  const fade=smooth(t*8)*(1-smooth((t-.8)/.18))
  if(fade<=0)return
  const cool=tint(p.light,blue,.79)
  const hit=(1-smooth(abs(x)/6))*thrust
  c.save()
  c.globalAlpha*=fade
  impacts(c,t,drive,cool)
  c.translate(x,0)
  wake(c,t,drive,thrust,cool)
  glow(c,-8,0,15,cool,.39*drive,.42)
  const roll=tau*(t*1.42+x*.012)-.16
  metal(c,roll,.18+.03*sin(t*tau),drive)
  c.globalCompositeOperation='lighter'
  glow(c,-18.78,0,4.36,hot,.83*drive,.8)
  glow(c,-18.98,0,2.46,white,.87*drive,.77)
  glow(c,-15.9,0,2.85,hot,.45*drive,1.12)
  glow(c,-6.6,0,2,cool,.34*drive,1.5)
  glow(c,0,0,5.5+1.9*hit,hot,.68*drive,.78)
  glow(c,0,0,2.15,white,.89*drive,.55)
  line(c,'#ffefbb',.095,-.5,0,1.9+.9*hit,0)
  c.restore()
}
