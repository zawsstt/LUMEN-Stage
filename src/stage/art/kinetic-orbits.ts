import { type Brush, dot, glow, noise, pin, tau } from './ink.ts'
import { begin, finish, gleam, patch, ramp } from './kinetic-mesh.ts'

const {sin,cos,sqrt}=Math
const gold=[0x180c0f,0x5b2a16,0xb67938,0xf4c674,0xfff5c9]
const blue=[0x031023,0x0a2d49,0x178690,0x8fe9cb,0xf2ffff]
const star=[0x941c09,0xf0570e,0xffad32,0xffe377,0xfffccd]
const bevel=[[-1,-.64],[-1,.6],[-.78,1],[-.5,1],[-.43,.69],[.43,.69],[.5,1],[.78,1],[1,.6],[1,-.64],[.8,-1],[-.8,-1],[-1,-.64]]

function sun(t:number,pulse:number,high:boolean){
  patch(high?56:38,high?16:10,(p,u,v)=>{
    const r=2.22*v
    p.x=r*cos(tau*u)
    p.y=r*sin(tau*u)
    p.z=2.22*sqrt(1-v*v)
  },(p,u,v)=>{
    const a=p.x+.68*sin(t+.93*p.y),b=p.y+sin(1.8*p.x-t*.7)
    const swirl=sin(4*a+3*b+t)+.45*cos(7*b-1.5*t)+.32*cos(8*a-4*b+t)
    ramp(p,star,.47+.177*swirl+.12*sin(10*v-t)-.14*v+.09*pulse)
    gleam(p,v**10*.94+.05,255,226,104)
  },true)
}

// Tilt the orbital plane, then rotate the pole about the line of sight.
// A stepped cross-section gives the brass rims and inlaid strip real depth.
function ring(radius:number,yaw:number,tilt:number,spin:number,index:number,high:boolean){
  const ca=cos(yaw),sa=sin(yaw),ct=cos(tilt),st=sin(tilt),width=.206+index*.047
  const n=high?56+index*12:36+index*8
  patch(n,bevel.length-1,(p,u,v,i,j)=>{
    const a=u*tau+spin,r=radius+width*bevel[j][0],h=width*.6*bevel[j][1]
    const x=r*cos(a),y=ct*r*sin(a)-st*h
    p.x=x*ca-y*sa
    p.y=x*sa+y*ca
    p.z=st*r*sin(a)+ct*h
  },(p,u,v,nx,ny,nz)=>{
    const incidence=-nx*.44-ny*.86+nz*.23
    const enamel=v>.3&&v<.45
    const groove=cos(u*tau*n/4)
    const light=.4+.27*incidence+.11*sin(11*u*tau+spin)+.125*p.z/radius
    ramp(p,enamel&&index%2?blue:gold,light+(enamel?.34*groove:0))
    const spec=pin(.85*nz-.42*ny-.29*nx)**18
    gleam(p,.47*spec+.3*(1-nz)**3+.18*pin(-ny)**8,255,222,152)
  },true)
  // Four pinned bearings revolve with the graduated hoop.
  for(let i=0;i<4;i++){
    const a=spin+tau*(i+.5)/4
    const localX=radius*cos(a),localY=ct*radius*sin(a)
    const x=localX*ca-localY*sa,y=localX*sa+localY*ca,z=st*radius*sin(a)
    const size=width*1.43
    patch(high?12:8,high?4:3,(p,u,v)=>{
      p.x=x+size*v*cos(u*tau)
      p.y=y+size*v*sin(u*tau)
      p.z=z+size*sqrt(1-v*v)
    },(p,u,v,nx,ny,nz)=>{
      ramp(p,v>.8||index%2===0?gold:blue,.46+.42*(.49*nz-.34*nx-.77*ny))
      gleam(p,pin(.82*nz-.38*nx-.42*ny)**12)
    },true)
  }
}

function planet(c:Brush,x:number,y:number,r:number,cold:boolean,spin:number){
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  if(x<0)c.scale(-1,1)
  glow(c,-.57,-.19,1.93,cold?'#57efff':'#ffbd5f',.38)
  const g=c.createRadialGradient(-.74,-.46,0,-.75,-.38,1.66)
  g.addColorStop(0,cold?'#eeffff':'#ffefb9')
  g.addColorStop(.28,cold?'#56adbd':'#c67c4f')
  g.addColorStop(.68,cold?'#17385c':'#401e1c')
  g.addColorStop(.89,'#080917')
  g.addColorStop(1,'#38536a')
  c.beginPath()
  c.arc(0,0,1,0,tau)
  c.fillStyle=g
  c.fill()
  if(r<.9){
    c.restore()
    return
  }
  c.clip()
  c.rotate(.26+.3*cos(spin))
  for(let i=0;i<16;i++){
    const h=1.09-i*.13+.065*sin(spin+.23*i)
    c.beginPath()
    c.moveTo(-1.1,h)
    c.quadraticCurveTo(-.1,h-.4*(1-h*h),1.1,h+.04)
    c.lineWidth=.031+.087*noise(60+i)
    c.strokeStyle=i%3?'#13081b42':'#ffdf9c24'
    c.stroke()
  }
  c.beginPath()
  c.arc(0,0,.973,2.45,4.96)
  c.lineWidth=.051
  c.strokeStyle=cold?'#bbeeff':'#ffd586'
  c.stroke()
  c.restore()
}

function ecliptic(c:Brush,t:number){
  for(let j=0;j<4;j++){
    const r=21+j*14,h=4.16+.8*j,slope=.119*sin(j*1.68+t*.54)
    c.save()
    c.rotate(slope)
    // The far orbit fades into the star field beneath the near planets.
    for(let side=-1;side<=1;side+=2){
      c.beginPath()
      for(let i=0;i<=90;i++){
        const a=Math.PI*i/90
        c.lineTo(r*cos(a),side*h*sin(a))
      }
      c.strokeStyle=side<0?'#b77f4679':'#f8c87cba'
      c.lineWidth=side<0?.044:.075
      c.stroke()
    }
    for(let i=0;i<38;i++){
      const a=t*(.5-j*.11)+i*tau/38
      const x=r*cos(a),y=h*sin(a),q=.46+.39*sin(a)
      dot(c,x,y,.044+.14*q,i%6?'#f3c075':'#ffefcc')
    }
    c.restore()
  }
  // The horizon lanes carry companion bodies at different depths. Keep
  // the brass tracks behind each moving planet and its small satellite.
  for(let i=0;i<4;i++){
    const r=21+i*14,h=4.16+.8*i,slope=.119*sin(i*1.68+t*.54)
    c.save()
    c.rotate(slope)
    for(let side=-1;side<=1;side+=2){
      const a=t*(1.12-i*.17)+i*1.63+side
      const theta=(side<0?Math.PI:0)+.84*sin(a)
      const x=r*cos(theta),y=h*sin(theta)
      const size=(i===2?3.32:i===3?1.28:1.65)*(1+.26*sin(theta))
      const near=sin(2*a)>0
      const drawMoon=()=>planet(c,x+1.6*size*cos(2*a),y+1.21*size*sin(2*a+.5),.41,true,a)
      if(!near)drawMoon()
      planet(c,x,y,size,(i%2===1)===(side>0),a)
      if(near)drawMoon()
    }
    c.restore()
  }
}

export function orbits(c:Brush,t:number,pulse:number){
  ecliptic(c,t)
  glow(c,0,0,10.1,'#060512',1)
  glow(c,0,0,8.2,'#f06822',.48)
  c.save()
  const size=.95-.052*cos(t)
  c.scale(size,size)
  begin(c,7.2)
  const high=c.canvas.width>=1024
  sun(t,pulse,high)
  ring(6.15,t*.39,.37+.26*sin(t),-.43*t,3,high)
  ring(5.07,t*.57+1.6,1.04+.48*cos(t*1.34),t*.87,2,high)
  ring(4.17,-.55*t+.87,1.3+.62*sin(t*1.31),t*.58,1,high)
  ring(3.16,-t*.38-.61,.79+.58*cos(t*1.12),-t*.81,0,high)
  finish(c)
  c.globalCompositeOperation='lighter'
  glow(c,-.09,.1,4.8,'#ff7a14',.34+.12*pulse)
  for(let i=0;i<8;i++){
    const a=t*.87+i*tau/8,r=2.08+.18*sin(2*a)
    glow(c,r*cos(a),r*sin(a),.94,'#ff8e28',.54)
  }
  c.restore()
}
