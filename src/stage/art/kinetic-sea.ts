import { type Brush,dot,glow,noise,pin,tau } from './ink.ts'
import { surface,context,begin,finish,gleam,patch,ramp,zoom } from './kinetic-mesh.ts'

const {sin,cos,abs,sqrt}=Math
const nacre=[0x171442,0x493796,0x6674c1,0x87dffb,0xe9feff]
const sunset=[0x360c46,0x992d78,0xeb7198,0xffcb9a,0xffffdb]

// The bell contracts first. Momentum carries a wave down the arms and
// the long fishing tentacles trail about one contraction behind it.
function threads(c:Brush,t:number,r:number,tilt:number,near:boolean,hero:boolean){
  const count=hero?23:6
  const g=c.createLinearGradient(0,-2,0,9)
  g.addColorStop(0,near?'#ebf7ffbb':'#c8b8ff8a')
  g.addColorStop(.51,near?'#9fe7ffa6':'#745aec72')
  g.addColorStop(1,'#2884ff00')
  c.strokeStyle=g
  for(let i=0;i<count;i++){
    const a=i*tau/count+.36*sin(.19*t),z=sin(a)
    if((z>0)!==near)continue
    const x0=(r-.15)*cos(a),len=6.1+6.2*noise(453+i)
    const n=hero?28:9
    c.beginPath()
    for(let j=0;j<=n;j++){
      const u=j/n,w=t-5.1*u
      const x=x0*(1-.43*u)+u*(.94*cos(w*.86)+.48*sin(8*u+a-.7*t))+
        .2*sin(11*u+a-t)*sin(u*3.14)
      const y=-.92+u*len+z*r*tilt
      const k=zoom(z*r*(1-u))
      c.lineTo(x*k,y*k)
    }
    c.lineWidth=hero?.031+.042*noise(i):.13
    c.stroke()
  }
}

function bell(c:Brush,s:number,t:number,pulse:number,warm:boolean){
  const hero=s>.8,high=hero&&c.canvas.width>=1024
  const tilt=.22+.083*sin(.77*t)
  const breath=sin(t)+.18*sin(2*t+.3)
  const r=3.92+.51*breath,h=3.64-.35*breath,light=warm?'#fa679b':'#4ec5ff'
  glow(c,0,-2,7.3,light,.31+.06*pulse,.86)
  threads(c,t,r,tilt,false,hero)
  // Four ruffled oral arms, twisting around a common axis. Each side of a
  // fold receives its own moving reflection; no two silhouettes coincide.
  begin(c,7.47,hero?undefined:6.5)
  const arms=hero?6:3
  for(let i=0;i<arms;i++){
    const a=i*tau/arms+.21*t
    const len=6.32+1.58*noise(i+124)
    patch(hero?4:2,high?37:hero?28:14,(p,u,v)=>{
      const k=t-4.3*v,w=a+.83*sin(v*4.61-.58*t),q=v*24+1.24*i-t
      const radius=.98+.39*cos(q)+.42*sin(v*9.3+i)+.41*v
      const d=(u-.5)*(1.02+.35*sin(q))*(1-v**3)
      p.x=radius*cos(w)+.67*v*cos(k)+d*cos(2*w+q*.21)
      p.y=-1.63+len*v+.35*d*sin(q)
      p.z=radius*sin(w)+d*sin(2*w+q*.21)
    },(p,u,v,nx,ny,nz)=>{
      ramp(p,i%3===0?sunset:nacre,.3+.24*(-ny+nx)+.08*p.z+.26*(1-nz))
      gleam(p,.36*(2*u-1)**4,202,237,255)
      p.a=(198+32*sin(12*v+i))*(1-v**4)
    })
  }
  finish(c)
  // The luminous subumbrella is visible through the translucent outer bell.
  glow(c,0,-1.3,3.2,warm?'#ff8b55':'#e677ff',.66,.7)
  begin(c,5.97,hero?undefined:6.5)
  patch(high?96:hero?72:36,high?21:hero?15:8,(p,u,v)=>{
    const a=u*tau,angle=v*(1.7+.045*breath)
    const ridge=cos(12*a),skirt=sin(angle)
    const radius=r*skirt*(1+(.026*ridge+.012*cos(24*a))*skirt)
    const x=cos(a)*radius,y=-1.31-h*cos(angle)+(.19*ridge+.063*cos(24*a))*v**3
    const z=sin(a)*radius
    p.x=x
    p.y=y+tilt*z
    p.z=z-tilt*y
  },(p,u,v,nx,ny,nz)=>{
    const a=tau*u,canal=(.5+.5*cos(12*a))**5
    const shimmer=.087*sin(26*v-t*1.5+sin(5*a))
    ramp(p,warm?sunset:nacre,.24+.28*(-.4*nx-.73*ny+.28*nz)+shimmer+.18*v)
    const rim=.65*(1-nz)**2+.68*v**15
    gleam(p,.36*canal+rim+pin(.72*nz-.6*ny-.32*nx)**14*.83,172,247,255)
    gleam(p,.43*pin(sin(3.5*v-.96))**3*(1-canal),239,113,129)
    p.a=144+95*pin(rim+canal+.32*(1-v))
  },true)
  finish(c)
  if(hero){
    c.save()
    c.globalCompositeOperation='lighter'
    for(let i=0;i<73;i++){
      const a=Math.PI*i/72,z=r*sin(a),k=zoom(z)
      const x=r*.968*cos(a)*k,y=(-.83+.18*cos(12*a)+tilt*z)*k
      dot(c,x,y,.043+.053*noise(260+i),'#b7eeff')
      if(i%6===0)glow(c,x,y,.56,light,.76)
    }
    glow(c,-.29,-2.27,1.92,'#f5a788',.45+.095*pulse,.78)
    c.restore()
  }
  threads(c,t,r,tilt,true,hero)
}

const colony=[
  [-58,2,.48],[-51,-5,.27],[-46,4,.15],[-42,2.33,.22],[-36,-.7,.62],[-27,3,.24],
  [-24,-4,.29],[-18,-2,.48],[-13,4,.2],[-9,-4,.15],[10,3,.21],[14,-3,.28],
  [19,2,.58],[24,-6,.15],[29,-4,.27],[34,2,.36],[42,-1,.61],[48,3,.2],[52,-3,.16],[58,3,.41]
].sort((a,b)=>a[2]-b[2])

// Three shoals share the same phase of a swimming stroke. Render each
// distant bell only once at its actual screen resolution.
const bells:ReturnType<typeof surface>[]=[]
export function medusae(c:Brush,t:number,pulse:number){
  for(let j=0;j<3;j++){
    const tile=bells[j]??=surface(112,136)
    const ctx=context(tile)
    ctx.setTransform(8,0,0,8,56,56)
    ctx.clearRect(-7,-7,14,17)
    bell(ctx,.61,t*(2.44+.34*j)+2.17*j,pulse,j===1)
  }
  for(let i=0;i<colony.length;i++){
    const [x,y,s]=colony[i]
    const a=t*(1.68+s*1.9)+i*3.36
    c.save()
    c.translate(x+1.37*sin(t+i),y+(Math.PI-t)*(1.12+s)+.3*cos(a))
    c.rotate(.26*sin(t+.82*i))
    c.scale(s,s)
    c.globalAlpha*=.48+.68*s
    c.drawImage(bells[i%5===1?1:i%2?0:2],-7,-7,14,17)
    c.restore()
  }
  const a=t*3.08+.36
  c.save()
  c.translate(.87*sin(t+.4),.52+.61*cos(a-.38)+.5*(Math.PI-t))
  c.rotate(.18*sin(.93*t)-.084)
  bell(c,1,a,pulse,false)
  c.restore()
}

// Manta in dorsal view. The wave propagates outwards from the shoulders,
// curling the trailing edge after the leading edge has reversed direction.
const velvet=[0x020b22,0x092143,0x145376,0x2ab2b7,0xb2fff4]
const white=[0x224766,0x368790,0x83d6d1,0xcefff4,0xfbffeb]
function manta(c:Brush,t:number,s:number,pulse:number){
  const wave=3.13*t+.38,bank=.37*sin(t+.78),tilt=.54+.26*sin(t*1.21+.5)
  const ca=cos(bank),sa=sin(bank),ct=cos(tilt),st=sin(tilt)
  const pose=(p:{x:number;y:number;z:number},x:number,y:number,z:number)=>{
    const depth=z*ca-x*sa
    p.x=x*ca+z*sa
    p.y=y*ct+depth*st
    p.z=depth*ct-y*st
  }
  const high=s>.8&&c.canvas.width>=1024
  begin(c,8.44,c.canvas.width*s/128)
  // Whip tail, swimming out of phase with the front fins.
  patch(2,19,(p,u,v)=>{
    const x=.225*(u-.5)*(1-.77*v)+.84*v*sin(t*2.41-5.24*v)
    pose(p,x,2.31+6.83*v,-v*1.7+.036*sin(Math.PI*u))
  },(p,u)=>ramp(p,velvet,.21+.62*u))
  patch(high?66:s>.8?50:22,high?26:s>.8?20:9,(p,u,v)=>{
    const side=2*u-1,d=abs(side),q=d*d
    const beat=wave-1.76*d-.88*v*(1-q)
    const w=sin(beat),a=1.07*v
    const x=side*(6.49-1.08*q*w*w)
    const front=-2.53+.28*cos(12*d)*Math.exp(-6*d)+3.46*d**1.32
    const back=front+(6.28-1.62*d)*(1-d**.67)+.37*sin(5.86*d)*d
    const y=front+(back-front)*v+.48*q*cos(beat)
    const muscle=.97*Math.exp(-18*q)*sin(Math.PI*(v*.82+.16))
    const z=muscle+.46*sin(Math.PI*v)*(1-d)+3.64*q*w-.36*a*a*(1-d)*sin(beat-.81)
    pose(p,x,y,z)
  },(p,u,v,nx,ny,nz)=>{
    const d=abs(2*u-1)
    const shoulder=pin(1-abs(d-.23-.21*sin(v*4.1))/.105)*pin(1.82-v*3.34)
    const ivory=pin(1-v*11)+.89*shoulder
    const light=pin(-.47*nx-.57*ny+.61*nz)
    const ripples=.045*cos(36*d-4.8*v+1.68*t)+.032*sin(53*v+9*d)
    ramp(p,velvet,.113+.44*light+ripples+.18*(1-nz))
    gleam(p,ivory*.71+(1-nz)**3*.6+pin(.78*nz-.24*nx-.52*ny)**14*.51,152,236,238)
    // Paired rows of pale spots along the outer margins.
    const dots=sin(47*d+.78*v)**8*sin(41*v+d)**8
    if(v>.51||d>.45)gleam(p,dots*(.58+.12*pulse),178,255,218)
    if(v>.994||d>.994)gleam(p,.36,141,224,250)
  })
  for(const side of [-1,1]){
    // Rolled cephalic fins on either side of the open mouth.
    patch(s>.8?7:3,s>.8?10:4,(p,u,v)=>{
      const a=(u-.5)*3.13
      const x=side*(.97+.48*sin(Math.PI*.86*v)+(.36-.27*v)*sin(a))
      const y=-1.67-2.31*v
      const z=.46+.37*cos(a)-.47*v+.22*sin(v*5-t)
      pose(p,x,y,z)
    },(p,u,v,nx,ny,nz)=>ramp(p,u<.28?white:velvet,.26+.49*nz-.17*ny))
    patch(s>.8?12:6,s>.8?4:2,(p,u,v)=>{
      const a=u*tau
      pose(p,side*(1.22+.21*cos(a)*v),-1.78+.27*sin(a)*v,.87+.15*sqrt(1-v*v))
    },(p,u,v)=>ramp(p,white,v>.6?.83:.015))
  }
  finish(c)
}

const school=[
  [-53,-3,.32],[-42,2,.48],[-24,-2,.63],[-15,1,.27],
  [16,3.3,.37],[23,-3,.23],[34,.81,.64],[48,-2,.41],[57,2.6,.24]
]

function silver(c:Brush,t:number,front:boolean){
  const count=front?37:112
  // Thin, darting shoals fold back on themselves at different depths.
  for(let k=0;k<3;k++){
    c.beginPath()
    for(let i=k;i<count;i+=3){
      const q=noise(342+i)*tau+t*(.67+.1*noise(735+i))+(front?1.93:0)
      const x=63*sin(q),gaze=cos(q)
      const mid=front?4.55:-.7
      const y=mid+3.2*sin(3*q+t*.54)+1.49*sin(13*q)+2.3*(noise(771+i)-.5)
      if(front&&abs(x)<6.9)continue
      const r=(front?.86:.46)*(.6+noise(i+8)*.75)
      const dx=r*gaze,dy=r*.43*sin(q*2.42+i)
      const tailX=x-dx*1.18,tailY=y-dy*1.18+.07*sin(12*t+i)
      c.moveTo(x+dx,y+dy)
      c.quadraticCurveTo(x+.18*dy,y-.24*dx,x-dx*.75,y-dy*.75)
      c.lineTo(tailX,tailY-.24*r)
      c.lineTo(tailX,tailY+.24*r)
      c.lineTo(x-dx*.75,y-dy*.75)
      c.quadraticCurveTo(x-.18*dy,y+.24*dx,x+dx,y+dy)
    }
    c.fillStyle=k===2?'#ffdf90':k===1?'#92f4f0':'#edf9ff'
    c.fill()
  }
}

export function shoal(c:Brush,t:number,pulse:number){
  c.save()
  c.globalAlpha*=.67
  silver(c,t,false)
  c.restore()
  for(let i=0;i<school.length;i++){
    const [x,y,s]=school[i],a=t+.79*i
    c.save()
    c.translate(x+4.76*sin(a),y+2.72*cos(1.32*a))
    c.rotate(.95+.47*sin(a))
    c.scale(s,s)
    c.globalAlpha*=.54+s*.63
    manta(c,a,s,pulse)
    c.restore()
  }
  c.save()
  c.translate(.45*sin(t),.38*cos(t*1.38))
  c.rotate(.57+.55*sin(t*1.08))
  glow(c,0,0,8.52,'#2699ac',.4)
  manta(c,t,1,pulse)
  c.restore()
  silver(c,t,true)
}
