import { horizon } from './horizon.ts'
import { lanterns } from './lanterns.ts'
import { dot,fraction,glow,line,noise,shape,smooth,tau,type Brush,type Palette } from './ink.ts'
import { plates } from './plates.ts'
import { Scene } from '../program.ts'
import { bolt } from './bolt.ts'
import { flock } from './flock.ts'

const {sin,cos,abs,sqrt}=Math
const gold='#ffce75',ivory='#fff7d9'

// Panoramic backing plates stay registered to the physical stage. Separate
// foreground objects orbit, fall and cross occlusion planes in score time.
export function backdrop(c:Brush,id:number){
  const {dragon,lance,moon,orbit,peaks,cranes}=Scene
  const image=id===dragon?plates.mist:id===lance?plates.titan:
    id===cranes?plates.lacquer:id===moon||id===peaks?plates.land:plates.void
  if(!image)return false
  const atlas=image===plates.land||image===plates.void
  const slice=atlas?image.naturalHeight/2:image.naturalHeight
  const offset=atlas&&id!==moon&&id!==orbit?slice:0
  // Register the mechanical iris and the accretion disk with the centre
  // line at y = 0. Fill the 28 units above it without letterboxing.
  const anchor=id===lance?23.7:id===moon?26.5:id===orbit?22.8:id===peaks?25.4:id===cranes?25.2:25.8
  const h=48*28/anchor,w=image.naturalWidth*h/slice
  c.save()
  c.fillStyle='#030715'
  c.fillRect(-64,-28,128,48)
  c.globalAlpha=id===moon?.76:id===cranes?.69:id===peaks?.84:id===Scene.strings?.56:
    id===lance?.78:id===dragon?.87:.83
  c.drawImage(image,0,offset+1,image.naturalWidth,slice-2,-w/2,-28,w,h)
  c.restore()
  return true
}

export function lance(c:Brush,p:Palette,t:number,pulse:number){
  const u=t*16
  c.save()
  c.globalCompositeOperation='lighter'
  const heat=smooth(u/4)*(1-smooth((u-12)/4))
  for(let i=0;i<3;i++){
    c.beginPath()
    const start=u*.57+tau*i/3
    c.arc(0,0,12.86,start,start+1.19)
    c.strokeStyle='#ff7219'
    c.lineWidth=.08+heat*.06
    c.stroke()
    glow(c,12.86*cos(start+1.19),12.86*sin(start+1.19),2,'#f97f1e',.3+.55*heat)
  }
  c.restore()
  bolt(c,p,t,pulse)
}

// Ballistic sea spray rising from the two breaking crests. The source
// follows the swell and droplets in front have a greater parallax shift.
export function moon(c:Brush,_p:Palette,t:number,pulse:number){
  const time=t*tau
  // A soft penumbra crosses the face, then reveals the full moon over
  // the reflection. Both the near water and the rim keep their own light.
  const shadow=-7.5-37*smooth((t-.07)/.54),sy=-11.3+3*sin(time*.77)
  c.save()
  c.beginPath()
  c.arc(.81,-9.54,18.45,0,tau)
  c.clip()
  const shade=c.createRadialGradient(shadow,sy,11.6,shadow,sy,21.6)
  shade.addColorStop(0,'#010924f3')
  shade.addColorStop(.60,'#021239df')
  shade.addColorStop(.86,'#163886a1')
  shade.addColorStop(1,'#2761b100')
  c.fillStyle=shade
  c.fillRect(-19,-28,39,31)
  c.restore()
  c.save()
  c.globalCompositeOperation='lighter'
  for(const side of [-1,1]){
    for(let i=0;i<198;i++){
      const life=fraction(t*(3+noise(i))+.46*side+noise(i+74))
      const z=1/(1.24-.66*noise(356+i))
      const x=side*(23+31*noise(i+21)+6*sin(time*2+side)-life*6*z)
      const y=5-10*noise(i+44)-life*(10+16*noise(i+18))+19*life*life
      c.globalAlpha=.22+.7*sin(life*Math.PI)
      line(c,i%4?'#abdffe':ivory,.028+.093*z*noise(i+92),x,y,x+side*.18*z,y+z*(.38-.79*life))
    }
  }
  c.globalAlpha=1
  for(let i=0;i<66;i++){
    const v=fraction(noise(133+i)+t*.91)
    const z=v*v
    const x=(noise(911+i)-.5)*(7+z*43)+sin(time*2+i)
    const y=2+16*z
    const k=(.4+z)*(.5+.5*sin(time*4+i))**2
    line(c,'#eaeeffbd',.1+.16*k,x,y,x+2*k,y+.08)
  }
  glow(c,0,3,26,'#74dfff',.09+.085*pulse,.17)
  c.restore()
}

// Bodies nearer the event horizon orbit faster. Occlude the rear half
// of the disc and let the foreground fragments pass across it.
export function orbit(c:Brush,_p:Palette,t:number,pulse:number){
  horizon(c,t,pulse)
  // Thin filaments falling in from the disk. Projection foreshortens
  // the far arcs, masking them inside the photon ring.
  c.save()
  c.globalCompositeOperation='lighter'
  for(let i=0;i<16;i++){
    const life=fraction(t*(1.25+.5*noise(i+18))+noise(i+26))
    const r=12.9+2.5*(1-life)+7.4*(1-life)**3
    const a=3.18*life**2+1.7*life+tau*noise(i+31)
    const hue=i%3===0?'#ff9d52':i%2?'#fff8de':'#cc94ff'
    c.globalAlpha=sin(Math.PI*life)*(.36+.16*pulse)
    c.beginPath()
    for(let j=0;j<=24;j++){
      const d=j*.037, radius=r+(1.9-life)*d
      const th=a-d
      c.lineTo(radius*cos(th),.37+radius*sin(th)*(.96+.034*cos(a+d)))
    }
    c.lineWidth=.045+.09*noise(i+7)
    c.strokeStyle=hue
    c.stroke()
    glow(c,r*cos(a),.37+r*sin(a)*(.96+.034*cos(a)),2.6,hue,.67)
  }
  c.restore()
  for(let i=0;i<115;i++){
    const r=13+49*noise(i+3)
    const theta=t*tau*1.28*(24/r)**1.5+tau*noise(i+82)
    const z=r*sin(theta),k=103/(133-z)
    const x=r*cos(theta)*k
    const y=(sin(i*1.77)*4+z*(.1+.29*noise(i+7)))*k+.32
    if(z<0 && x*x+y*y<164)continue
    const d=(.051+1.25*noise(i+712)**6)*k
    const a=theta*1.89
    if(d<.35){
      line(c,i%5?'#fcdebbda':'#c6beffbd',d,x,y,x+sqrt(d)*sin(theta)*2.6,y-.51*d*cos(theta))
    }else{
      c.save()
      c.translate(x,y)
      c.rotate(a)
      c.scale(d,d)
      shape(c,'#140e22',-.99,-.19,-.26,-.94,.51,-.86,1,.18,.49,.81,-.82,.71)
      shape(c,'#ae674f',-.99,-.19,-.26,-.94,.51,-.86,.06,-.39)
      shape(c,'#54447a',.51,-.86,1,.18,.49,.81,.06,-.39)
      line(c,gold,.112,-.99,-.19,-.26,-.94,.51,-.86)
      c.restore()
    }
  }
  glow(c,0,.1,43,'#ffbd84',.17+.17*pulse,.037)
}

function leaf(c:Brush,i:number,t:number,red:boolean){
  const life=fraction(noise(i)+t*(.57+noise(i+48)*.65))
  const angle=life*tau*2+i*1.63
  const z=cos(angle*.55)
  const y=-18+life*35+sin(angle)*1.1
  const x=-70+140*noise(277+i)+11*life+sin(angle+i)*1.9
  const w=(.053+.46*noise(i+145)**4)*(1.27+z*.6)
  const dx=w*cos(angle),dy=w*sin(angle)
  const k=.43*cos(angle*1.83)
  shape(c,red&&i%6===0?'#c73916':i%3?gold:ivory,x-dx,y-dy,x-dy*k,y+dx*k,x+dx,y+dy*k,x+dy*k,y-dx*k)
}
export function peaks(c:Brush,_p:Palette,t:number,pulse:number){
  for(let i=0;i<132;i++)leaf(c,i,t,false)
  // A gliding flight caught in silhouette between the ridgelines.
  for(let i=0;i<15;i++){
    const u=t*tau
    const span=(.44+.68*noise(i+7))
    const x=t*111-48-i*1.5,y=-3+(i%2?1:-1)*i*.26+1.9*sin(u+i*.14)
    const w=span*(.17+.68*sin(u*6+i*.72))
    c.beginPath();c.moveTo(x-span,y-w)
    c.quadraticCurveTo(x-.16,y-w*.77,x,y)
    c.quadraticCurveTo(x+.3,y-w*.76,x+span,y-w*.85)
    c.lineWidth=.18*span;c.strokeStyle='#231421';c.stroke()
  }
  glow(c,0,-9,14,'#ffb154',.11+.12*pulse)
  lanterns(c,_p,t,pulse)
}
export function cranes(c:Brush,p:Palette,t:number,pulse:number){
  for(let i=0;i<86;i++)leaf(c,i,t,true)
  flock(c,p,t,pulse)
}
