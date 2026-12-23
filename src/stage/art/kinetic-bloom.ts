import { type Brush,dot,glow,noise,pin,tau } from './ink.ts'
import { begin,finish,gleam,patch,ramp,zoom,surface,context } from './kinetic-mesh.ts'

const {sin,cos,abs}=Math
const rose=[0x320c33,0x952054,0xe74f7b,0xffb2aa,0xfff5dc]
const ivory=[0x50134a,0xb94474,0xfc9978,0xffd492,0xffffef]
const amethyst=[0x200e36,0x671450,0xce387e,0xf893ae,0xffcec0]

function lotus(c:Brush,t:number,pulse:number){
  const tilt=.76+.17*cos(t+.56),ct=cos(tilt),st=sin(tilt)
  const turn=t*.49,high=c.canvas.width>=1024
  begin(c,7.86)
  // The outer whorl unfolds first, then two counter-rotating layers lift.
  for(let layer=0;layer<3;layer++){
    const count=10-layer
    const spread=.5-.5*cos(t-.34*layer)
    const radius=(6.31-1.49*layer)*(.61+.39*spread)
    const rise=(1-spread)*(3.69-.68*layer)+1.1+layer*.59
    for(let i=0;i<count;i++){
      const a=i*tau/count+turn*(1-.66*layer)+.47*layer
      const ca=cos(a),sa=sin(a),length=radius*(.98+.04*cos(5*a+t))
      patch(high?10:8,high?11:8,(p,u,v)=>{
        const q=2*u-1
        const shoulder=sin(Math.PI*v)**.71
        const width=(2.01-.32*layer)*shoulder
        const x=.21+length*v-.54*shoulder*q*q,y=width*q
        const radial=x*ca-y*sa,depth=x*sa+y*ca
        const h=rise*v+.57*layer+.59*shoulder*(q*q-1)+.17*sin(4*Math.PI*v+.73*i)*v
        p.x=radial
        p.y=depth*ct-h*st+1.06
        p.z=depth*st+h*ct
      },(p,u,v,nx,ny,nz)=>{
        const q=2*u-1
        const soft=pin(.74*nz-.47*ny-.46*nx)
        const striation=.076*cos(36*u+1.45*v+t)+.04*sin(8*v-7*u)
        const shade=.035+.52*soft+.155*v+.039*p.z+striation
        ramp(p,layer===2?ivory:layer===1?rose:amethyst,shade)
        const fresnel=.68*(1-nz)**3
        const reflection=.46*pin(.84*nz-.46*ny+.25*nx)**19
        gleam(p,reflection+fresnel,125,210,255)
        const rim=abs(q)**12
        gleam(p,.48*rim+.134*(1-abs(q))**8+.38*v**10,243,193,116)
        p.a=212+43*pin(rim+fresnel+v)
      })
    }
  }
  finish(c)
  const cy=1.06-2.96*st
  c.save()
  c.globalCompositeOperation='lighter'
  glow(c,0,cy,2.51,'#ff9f22',.4+.056*pulse)
  for(let i=0;i<32;i++){
    const a=i*tau/32+t*.45,r=.56+.94*noise(i+43)
    const x=r*cos(a),y=cy+ct*r*sin(a)-.46*sin(2*t+i)
    c.beginPath()
    c.moveTo(0,cy+.49)
    c.quadraticCurveTo(x*.96,cy+.48,x,y)
    c.lineWidth=.046
    c.strokeStyle='#ffab386c'
    c.stroke()
    dot(c,x,y,.051+.094*noise(i),'#ffe18a')
  }
  c.restore()
}

// Stained-glass cells and a fine gilt leading on a single swallowtail
// wing. Both sides share the same material; their hinge angles differ.
const wings:ReturnType<typeof surface>[]=[]
function glass(id:number){
  if(wings[id])return wings[id]
  const tile=surface(96,136)
  const c=context(tile)
  c.setTransform(42,0,0,42,2,68)
  const g=c.createLinearGradient(.04,0,2,-.75)
  g.addColorStop(0,'#5e223f')
  g.addColorStop(.23,id?'#a24c98':'#c3455f')
  g.addColorStop(.64,id?'#79b5d6':'#f6a457')
  g.addColorStop(.84,id?'#cff3ff':'#ffec9e')
  g.addColorStop(1,'#6f2859')
  c.fillStyle=g
  c.strokeStyle='#fcd99a'
  c.lineWidth=.047
  c.beginPath()
  c.moveTo(0,.03)
  c.bezierCurveTo(.58,-.89,1.56,-1.53,2.07,-1.57)
  c.bezierCurveTo(2.08,-.65,1.57,-.09,.85,.16)
  c.bezierCurveTo(1.45,.15,1.38,.72,1.04,.89)
  c.lineTo(1.09,1.51)
  c.lineTo(.73,1.04)
  c.bezierCurveTo(.31,1.27,.19,.65,0,.03)
  c.fill()
  c.stroke()
  c.clip()
  for(let j=0;j<8;j++){
    c.beginPath()
    c.moveTo(0,.08)
    c.quadraticCurveTo(.79,-.24-.128*j,2.26,.66-j*.37)
    c.strokeStyle='#4b1a39bc'
    c.lineWidth=.037
    c.stroke()
  }
  c.beginPath()
  c.moveTo(1.73,-1.39)
  c.quadraticCurveTo(1.64,-.39,.47,.14)
  c.lineTo(1.05,1.23)
  c.stroke()
  for(let i=0;i<8;i++){
    c.beginPath()
    c.arc(1.19+.19*cos(.47*i)+.45*cos(.17*i),-.2-i*.15,.051,0,tau)
    c.fillStyle='#ffefc7'
    c.fill()
  }
  wings[id]=tile
  return tile
}

function butterfly(c:Brush,x:number,y:number,s:number,t:number,id:number){
  const flap=.83*sin(t*4.63)+.17*cos(t*9.26)
  const bank=.58*sin(.83*t)
  c.save()
  c.translate(x,y)
  c.scale(s,s)
  c.rotate(.64*sin(1.61*t))
  for(let i=-1;i<=1;i+=2){
    const side=bank>0?i:-i
    const a=flap+side*bank
    const k=zoom(2.17*sin(a))
    c.save()
    c.transform(side*cos(a)*k,-.32*sin(a)*k,.07*sin(t),.93,0,0)
    c.drawImage(glass(id),0,-1.62,2.29,3.24)
    c.restore()
  }
  c.fillStyle='#ffca77'
  c.beginPath()
  c.ellipse(0,.02,.102,.59,0,0,tau)
  c.fill()
  c.restore()
}

export function bloom(c:Brush,t:number,pulse:number){
  // Circles of confusion in depth behind the opening flower.
  for(let i=0;i<61;i++){
    const x=noise(321+i)*126-63+1.4*sin(t+i)
    const y=23*(noise(31+i)-.5)+.83*sin(.79*t+i)
    const r=.36+1.56*noise(137+i)**4
    dot(c,x,y,r,i%3?'#ffbf641b':'#eb568831')
    if(i%3===0)glow(c,x,y,2.41*r,'#ff5982',.28)
  }
  for(let i=0;i<26;i++){
    const a=t*(.57+noise(384+i)*.27)+i*1.77
    const x=62*sin(a),y=4.24*cos(2.1*a)+3.7*(noise(i+213)-.5)
    const z=.5+.5*cos(a),s=.27+.88*z
    if(abs(x)<8)continue
    c.save()
    c.globalAlpha*=pin((abs(x)-8)/3)*(.57+.41*z)
    butterfly(c,x,y,s,t+i*3.1,i%3===0?1:0)
    c.restore()
  }
  glow(c,0,-.41,10.27,'#c6386d',.68)
  c.save()
  c.rotate(.115*sin(t))
  lotus(c,t,pulse)
  c.restore()
}
