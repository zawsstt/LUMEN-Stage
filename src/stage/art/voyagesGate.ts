import { dot, fraction, glow, line, noise, tau, tint, type Brush, type Palette } from './ink.ts'
import { face, ramp, rig, sides, stroke, visible, type Rig } from './voyagesRig.ts'

const {sin,cos,PI}=Math
const basalt='#110f20',bronze='#864123',gold='#ffb445',white='#fff0b8'

// Each voussoir has an inner wall, an outer wall, a gilded bevel and a
// recessed tablet. Occlusion changes as the arch turns towards the sun.
function arch(c:Brush,q:Rig,a:number,k:number,size:number){
  const ring=(theta:number,r:number,d:number)=>q(r*cos(theta),r*sin(theta),d)
  const N=16,step=tau/N
  const stones=Array.from({length:N},(_,i)=>{
    const angle=step*i+a
    return {angle,z:ring(angle,9,0).z,i}
  }).sort((x,y)=>x.z-y.z)
  for(const {angle,i} of stones){
    const open=.13*sin(3*a+step*i*4)+.37*k
    const A=angle-step*.476,B=angle+step*.476
    // Thin the stone ring without moving its outside edge. The painted sun
    // is just over four metres wide on either side of the centre line.
    const v=(t:number,r:number,d:number)=>ring(t,r+.296*(11.63-r)+open,d)
    const strip=(p:number,d:number,r:number,z:number,ink:string)=>{
      face(c,ink,v(A,p,d),v(B,p,d),v(B,r,z),v(A,r,z))
    }
    const bright=(.5+.5*cos(angle+2.07))**3
    const glint=tint(bronze,white,.2+.8*bright)
    const metal=ramp(c,v(A,7.4,1),v(B,11.7,1),bronze,basalt,'#382037',basalt,bronze)
    strip(7.44,-1.53,7.44,1.17,bronze)
    strip(11.63,-1.53,11.63,1.17,basalt)
    for(const edge of [A,B])face(c,'#352232',v(edge,7.44,-1.53),v(edge,11.63,-1.53),v(edge,11.63,1.17),v(edge,7.44,1.17))
    strip(7.44,1.17,7.87,1.54,white)
    face(c,metal,v(A,7.87,1.54),v(B,7.87,1.54),v(B,11.18,1.54),v(A,11.18,1.54))
    strip(11.18,1.54,11.63,1.17,glint)
    for(const r of [8.22,10.85])stroke(c,glint,.14*size,v(A,r,1.58),v(B,r,1.58))
    const omega=angle+.09,alpha=angle-.09
    face(c,glint,v(angle,8.29,1.57),v(alpha,9.66,1.57),v(angle,10.64,1.57),v(omega,9.66,1.57))
    face(c,basalt,v(angle,8.73,1.58),v(alpha+.025,9.64,1.58),v(angle,10.2,1.58),v(omega-.025,9.64,1.58))
    if(i%4===0){
      const p=v(angle,9.6,1.63)
      dot(c,p.x,p.y,.35*size,white)
      glow(c,p.x,p.y,3.3*size,gold,.73)
    }
  }
}

function obelisk(c:Brush,x:number,y:number,size:number,phase:number){
  const q=rig(x,y,size,.48+.68*sin(phase),.12,.21*cos(phase))
  // Layered cornices and a narrow recessed doorway catch different sides
  // of the sunset as the slabs tilt. The suspended keystone turns with it.
  const ledges=[[-6.2,1.56],[-5.6,2.1],[-5.11,2.02],[-4.58,1.51],[3.8,1.83],[4.4,2.18],[5.2,1.85]]
  const courses=ledges.map(([h,r])=>[q(-r,h,-r*.7),q(-r,h,r*.7),q(r,h,r*.7),q(r,h,-r*.7)])
  for(let i=0;i<courses.length-1;i++){
    const row=courses[i],next=courses[i+1]
    for(let j=0;j<4;j++){
      const A=row[j],B=row[(j+1)%4],C=next[(j+1)%4],D=next[j]
      if(!visible(A,B,C,D))continue
      const material=i===1||i===4?ramp(c,A,B,bronze,gold,bronze):ramp(c,A,B,'#502c2a',basalt,'#351929')
      face(c,material,A,B,C,D)
      stroke(c,bronze,.11*size,A,B,C)
      if(i===2||i===5)stroke(c,gold,.13*size,A,B)
    }
  }
  for(const edge of sides){
    stroke(c,gold,.1*size,q(edge*1.16,-4.36,1.11),q(edge*1.45,3.65,1.31))
    stroke(c,bronze,.24*size,q(edge*.79,-4.14,1.12),q(edge*.89,3.4,1.34))
    stroke(c,gold,.16*size,q(0,-2.88,1.21),q(edge*.54,-1.2,1.23),q(0,.13,1.25),q(0,2.11,1.29))
  }
  const top=q(0,-9.14,0),bottom=q(0,-6.64,0)
  for(const side of sides)face(c,side<0?bronze:gold,top,q(side*.83,-7.75,0),bottom,q(0,-7.75,.69))
  glow(c,top.x,top.y+1.4*size,3.22*size,gold,.51)
}

export function gate(c:Brush,p:Palette,t:number,pulse:number){
  const a=t*tau,focus=sin(t*PI)**2
  // Pull back at the zenith so both lips of the arch frame the sun
  // inside the circular LED, clear of the physical gap before the petals.
  const size=.511+.31*(1-focus)**2+.007*pulse
  const y=-.4-.31*cos(a)
  const q=rig(.1,y,size,.18+.72*sin(a),.13+.08*sin(a*2),.06*sin(a))
  const sun=tint(p.warm,gold,.87)
  for(const side of sides){
    for(let i=0;i<4;i++){
      const wave=a*2-i*.97
      const x=side*(15.8+i*11.66+4.07*sin(a+i*.6))
      const h=2.6-6.1*focus+3.54*sin(wave)+i*.77
      const s=.59+.13*i+.13*cos(wave)+.11*pulse
      glow(c,x,9.5,8,basalt,.69,.15)
      obelisk(c,x,h,s,wave+side*.94)
      glow(c,x,h+5.85*s,4.1,sun,.49,.27)
    }
  }
  glow(c,0,12.34*size,14*size,basalt,.71,.108)
  glow(c,0,y,16*size,sun,.11)
  const halo=c.createRadialGradient(0,y,2*size,0,y,9.45*size)
  halo.addColorStop(0,'#ffdd8000')
  halo.addColorStop(.65,'#ff7a220e')
  halo.addColorStop(.92,'#ffeaaa6e')
  halo.addColorStop(1,'#77211100')
  dot(c,0,y,9.45*size,halo)
  // Particles moving through the aperture have increasing angular speed
  // and projected length as they pass the front of the gate.
  for(let i=0;i<86;i++){
    const angle=i*2.39996+a
    const u=fraction(noise(i+89)+t*(1+i%3))
    const radius=(1.31+19*u*u)*size
    const x=radius*cos(angle),h=radius*sin(angle)
    line(c,i%4?'#ffdb7ec8':'#ff904fa8',.07+.12*u,x,h+y,x*(1+.11*u),h*(1+.11*u)+y)
  }
  arch(c,q,a,pulse,size)
  glow(c,0,y,9*size,white,.08+.1*focus)
  glow(c,0,y,27+14*focus,white,.12+.21*focus,.016+.006*pulse)
  for(let i=0;i<118;i++){
    const u=fraction(noise(i+57)+t*(i%2?1:2))
    const x=147*u-73.5
    const h=3.7+14*noise(i+639)+1.46*sin(a+i*4+u*9)
    const d=.19+noise(i+59)**3*1.7
    line(c,i%4?'#ffb4666a':'#ffeeaaae',.055+.082*d,x,h,x-d,h+.11)
  }
}
