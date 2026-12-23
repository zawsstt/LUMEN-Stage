import { type Brush, type Palette, dot, fraction, glow, noise, pin, tau, tint } from './ink.ts'
import { surface,context } from './kinetic-mesh.ts'
import { orbits } from './kinetic-orbits.ts'
import { medusae,shoal } from './kinetic-sea.ts'
import { bloom } from './kinetic-bloom.ts'

export const kineticNames=['鎏金浑仪','深海浮灯','碧海飞翼','琉璃花信'] as const
const draw=[orbits,medusae,shoal,bloom]
const {sin,cos,floor}=Math
const hues=[
  ['#020417','#170f20','#ed9a55','#e0bda0'],
  ['#110f39','#01091e','#7c53ee','#98efff'],
  ['#045565','#011638','#58f6be','#a2fffc'],
  ['#0c081e','#280d26','#f474aa','#ffe2bc']
]
const field=Float32Array.from({length:4096},(_,i)=>noise(i+503))
function turbulence(x:number,y:number){
  const ix=floor(x),iy=floor(y),a=x-ix,b=y-iy
  const u=a*a*(3-2*a),v=b*b*(3-2*b),k=(iy*64+ix)&4095
  const lo=field[k]*(1-u)+field[(k+1)&4095]*u
  const hi=field[(k+64)&4095]*(1-u)+field[(k+65)&4095]*u
  return lo*(1-v)+hi*v
}

// One small depth haze tile. Moving layers sample different parts of it.
let mist:ReturnType<typeof surface>|undefined
function veil(){
  if(mist)return mist
  const w=512,h=192
  mist=surface(w,h)
  const ctx=context(mist),map=ctx.createImageData(w,h)
  for(let j=0,n=0;j<h;j++)for(let i=0;i<w;i++,n+=4){
    const x=i/38,y=j/31
    const warp=2.5*turbulence(x*.81,y*.74),u=x+.62*warp,v=y+warp
    const k=turbulence(u,v)*.48+turbulence(2*u,2*v)*.25+turbulence(5*u,5*v)*.16+
      turbulence(13*u,13*v)*.07+turbulence(25*u,25*v)*.04
    map.data[n]=140+113*k
    map.data[n+1]=116+126*k
    map.data[n+2]=163+88*k
    map.data[n+3]=223*pin((k-.22)*1.6)**2
  }
  ctx.putImageData(map,0,0)
  return mist
}

const atmospheres:ReturnType<typeof surface>[]=[]
function atmosphere(id:number){
  if(atmospheres[id])return atmospheres[id]
  const bg=surface(768,324),c=context(bg)
  c.setTransform(5.5,0,0,5.5,384,182)
  const t=id+.35
  const [top,low,hue]=hues[id],sea=id===1||id===2
  const shade=c.createLinearGradient(0,-28,0,20)
  shade.addColorStop(0,top)
  shade.addColorStop(.56,tint(top,low,.66))
  shade.addColorStop(1,low)
  c.fillStyle=shade
  c.fillRect(-70,-34,140,60)
  c.save()
  c.globalCompositeOperation='lighter'
  glow(c,6*sin(t*.48),sea?-18:0,56,hue,sea?.31:.209,sea?.52:.24)
  if(id===2){
    const sun=-12+8*sin(t*.42)
    const shafts=c.createLinearGradient(0,-28,0,9)
    shafts.addColorStop(0,'#b4ffe22e')
    shafts.addColorStop(1,'#2299ff00')
    c.fillStyle=shafts
    for(let i=0;i<43;i++){
      const u=118*(noise(i)-.5)+3*sin(t+i)
      c.beginPath()
      c.moveTo(sun+u*.29,-28)
      const x=sun+u*.94-5
      c.lineTo(x,10)
      c.lineTo(x+.43+6.17*noise(75+i)**3,10)
      c.closePath()
      c.fill()
    }
  }
  if(id===1){
    glow(c,-26,-2,25,'#1c78de',.3,.42)
    glow(c,31,6,27,'#943bcb',.36,.45)
  }
  c.save()
  c.globalAlpha*=sea?.118:.265
  c.drawImage(veil(),-77+5*sin(.86*t+id),-34,154,60)
  c.scale(-1,1)
  c.globalAlpha*=.72
  c.drawImage(veil(),-74-8*sin(.43*t),-34,156,64)
  c.restore()
  c.restore()
  atmospheres[id]=bg
  return bg
}

function air(c:Brush,p:Palette,t:number,id:number){
  c.drawImage(atmosphere(id),-69+3*sin(.72*t+id),-32+1.76*cos(t*.89),138,58)
  const sea=id===1||id===2,dust=tint(hues[id][3],p.light,.074)
  c.save()
  const alpha=c.globalAlpha
  for(let i=0;i<142;i++){
    const z=noise(234+i)**3,a=t*(.26+z*.65)
    const x=132*fraction(noise(i)+a*.013)-66
    const y=42*fraction(noise(i+870)-(sea?.066:.014)*a)-25+.58*cos(a+124*i)
    c.globalAlpha=alpha*(.27+.48*noise(711+i))
    const r=(.03+.124*z)*(.82+.16*sin(.54*t+i))
    if(i%15)dot(c,x,y,r,dust)
    else glow(c,x,y,.64+z*1.21,dust,.73)
  }
  c.restore()
}

export function kinetic(c:Brush,p:Palette,t:number,pulse:number,variant:number):void{
  const id=variant&3
  // Advance by score time only. A slow start and finish keep the central
  // subject legible during a dissolve without stopping its motion.
  const a=tau*pin(t),phase=a-.19*sin(a)
  c.save()
  c.lineJoin=c.lineCap='round'
  air(c,p,phase,id)
  draw[id](c,phase,pin(pulse))
  c.restore()
}
