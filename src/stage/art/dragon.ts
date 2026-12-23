import { dot, fraction, glow, line, noise, smooth, tau, type Brush, type Palette } from './ink.ts'
import { plates } from './plates.ts'
import { body } from './spine.ts'

const {sin,cos,abs,exp}=Math
const gold='#ffc271', ivory='#fff8da'

// The eye is the anchor of the head joint. The pearl pursues a separate
// arc, so the neck leads the turn before the motion reaches the long tail.
export function dragon(c:Brush,_p:Palette,t:number,pulse:number){
  const time=t*tau, a=t-.5, x=a*(57+376*a*a)-.74
  const approach=smooth(1-abs(x)/26)
  const y=-.89+1.66*sin(time*2)+.35*sin(time*4)
  const scale=.83+.24*approach
  const angle=.117*cos(time*2.2+.36)-.086
  const px=x+12.8+.8*sin(time*3.1),py=-1.18*cos(time*2.15)+1.5*sin(time*3)
  const ca=cos(angle),sa=sin(angle)
  // Rendezvous at the neck socket, under the swept-back mane.
  const rx=x+(-12.97*ca-2.34*sa)*scale
  const ry=y+(-12.97*sa+2.34*ca)*scale
  const sun=c.createRadialGradient(px-.73,py-.72,.08,px,py,2.14)
  sun.addColorStop(0,'#ffffff')
  sun.addColorStop(.37,'#ffeba0')
  sun.addColorStop(.82,'#e68309')
  sun.addColorStop(1,'#fff6cc')
  // Small luminous particles advance toward the moving pearl on nested
  // helices, making the destination legible even on the opposite bank.
  c.save()
  c.globalCompositeOperation='lighter'
  for(let h=0;h<6;h++){
    const b=h*.52+time*2, height=1.88+.28*h
    c.beginPath()
    for(let i=0;i<125;i++){
      const d=i*.82, wave=sin(b+.19*d)+sin(.1*d-time*2)*.58
      c.lineTo(px+d,py+height*wave*smooth(d/15))
    }
    c.lineWidth=h%2?.05:.107
    c.strokeStyle=h%2?'#ffd27e88':'#a8713458'
    c.stroke()
  }
  for(let k=0;k<181;k++){
    const v=fraction(noise(k+32)-t*1.13)
    const d=v*106,z=cos(.28*d+time*2+k)
    const b=py+smooth(d/15)*(sin(.143*d-time*2)*2+z*3+5*(noise(k)-.5))
    dot(c,px+d,b,.024+.087*noise(k*11),k%5?'#ffa9399a':ivory)
  }
  glow(c,px,py,12,gold,.41+.11*pulse,.85)
  c.restore()
  if(plates.pearl){
    c.save()
    const size=9.46+.24*pulse
    c.translate(px,py)
    c.rotate(time*.38)
    c.drawImage(plates.pearl,-.5*size,-.5*size,size,size)
    c.restore()
  }else dot(c,px,py,1.88+.16*pulse,sun)
  body(c,rx,ry,scale,t,pulse)
  // The isolated lacquer-and-jade head is attached rigidly. The spine and
  // windswept filaments move independently, without deforming the artwork.
  if(plates.head){
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(scale,scale)
    c.drawImage(plates.head,-18.64,-9.13,26,26*2/3)
    c.globalCompositeOperation='lighter'
    glow(c,0,0,1.25,'#ff8e14',.23+pulse*.18)
    c.restore()
  }
  for(let i=0;i<55;i++){
    const d=81*fraction(noise(i+36)+.56*t)
    const v=y+(noise(i+101)-.5)*10+sin(.19*d-time*2)*2
    line(c,i%2?'#e5eacd99':'#ffd890af',.038+.045*noise(i),x-d,v,x-d+.06+.45*noise(i+13),v-.07)
  }
  glow(c,x-21,4.9,10,'#589db3',.23*exp(-abs(x)/67),.38)
}
