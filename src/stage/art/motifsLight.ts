import { dot, fraction, glow, line, shape, tau, tint } from './ink.ts'
import { ramp, sides, triangle, type Inks, type Point } from './motifsInk.ts'

const {sin,cos,abs,PI}=Math

// Cylindrical lenses bend a continuous beam. The second edge is a faint
// displaced reflection in the back face of each piece of glass.
export function lenses({c,a,k,night,dim,main,ice,warm,glint}:Inks){
  const beam=ramp(c,-63,0,63,0,warm,main,ice,warm,ice,main,warm)
  glow(c,0,0,66,main,.46,.26)
  line(c,beam,1.42,-64,0,64,0)
  for(let i=-9;i<=9;i++){
    const x=7.4*i,wave=a-.67*i,tilt=.25*sin(wave)
    const r=3.4+.58*cos(wave),focus=sin(wave)*3.7
    const h=14.7+5.6*cos(i*1.47-a)+k*1.81
    const hot=(.5+.5*cos(i*.81+a*2))**3
    c.save()
    c.translate(x,0)
    c.rotate(tilt)
    c.beginPath()
    c.moveTo(-r,-h)
    c.bezierCurveTo(r*.82,-h*1.3,r*1.28,-h*.6,r,0)
    c.bezierCurveTo(r,h*.68,r*.75,h*1.14,-r,h)
    c.bezierCurveTo(-r*.57,h*.4,-r*.19,-h*.48,-r,-h)
    c.closePath()
    c.fillStyle=ramp(c,-r,0,r,0,night,dim,main+'a5',night+'c9',dim,main,ice)
    c.fill()
    c.lineWidth=.13
    c.strokeStyle=ice+'c8'
    c.stroke()
    c.clip()
    const g=ramp(c,-r,0,r,0,main,ice,night,glint,warm,ice)
    for(const up of sides){
      c.beginPath()
      c.moveTo(-r,.8*up)
      c.bezierCurveTo(-.5*r,focus,r*.61,focus+up*(7+2*hot),r+.5,-focus)
      c.quadraticCurveTo(.4*r,focus+up*2,-r,.46*up)
      c.fillStyle=g
      c.fill()
      line(c,glint+'66',.18,r*.6,up*h*.88,r*.84,up*h*.31,r*.78,up*.61)
    }
    glow(c,.33,focus,6,tint(ice,warm,hot),.46+.32*hot,1.5)
    c.restore()
  }
}

export function ridges({c,a,k,night,dim,main,ice,warm,glint}:Inks){
  // The leading shock forks into two crests on either side of the stage.
  // Draw the far rows first so nearby ridges naturally occlude them.
  const N=c.canvas.width<1000?20:29
  const columns=84
  for(let j=0;j<=N;j++){
    const z=j/N,front=z**1.65,y=-10+front*31
    const height=3+8.7*sin(PI*z)**2
    const q=.5+.5*sin(2*a-7*z)
    const edge=tint(main,warm,.5+.5*cos(z*tau*1.5-a))
    const g=ramp(c,0,y-height,0,y+5,edge,dim,night)
    const l=ramp(c,-64,0,64,0,edge,glint,edge,ice,edge,glint,edge)
    let top=y,tx=0
    c.beginPath()
    for(let i=0;i<=columns;i++){
      const x=(i/columns-.5)*132
      const v=x/(.63+.61*z)
      const phase=.16*abs(v)+z*5.8-a*2
      const h=.32+.19*sin(phase*1.5+a)+.46*cos(phase)**6+.16*cos(.36*v+z*9+a)
      const crest=y-height*h*(.94+.19*k)+1.6*sin(.11*x+z*4+a)
      if(crest<top){tx=x;top=crest}
      c.lineTo(x,crest)
    }
    c.lineWidth=.14+.19*q+.13*front
    c.strokeStyle=l
    c.stroke()
    c.lineTo(66,22)
    c.lineTo(-66,22)
    c.fillStyle=g
    c.fill()
    if(j%4===2){
      dot(c,tx,top,.26,ice)
      glow(c,tx,top,5,edge,.55,.64)
    }
  }
}

// Field lines are cubic arcs between magnetic poles. Bright packets follow
// the same cubic at phased intervals, travelling in opposite directions.
export function poles({c,a,k,night,main,ice,warm,glint}:Inks){
  for(const side of sides){
    c.save()
    c.scale(side,1)
    const x0=3.75+.59*cos(a)-.5*k,x1=47+3.6*cos(a)
    const color=side<0?main:warm
    const g=ramp(c,x0,0,x1,0,ice,color,color+'42',color,glint)
    for(const up of sides){
      const silk=ramp(c,x0,0,x1,0,color+'69',color+'1d',color+'33',color+'84')
      for(let i=0;i<20;i++){
        const d=(i+1)/20
        const h=up*(2.6+17.8*d+.67*sin(a+i*.25))
        const x=x0-8*d,b=x1+24*d
        const y=h*(.52+.34*cos(a*2+d*3)+.23*k)
        c.beginPath()
        c.moveTo(x0,0)
        c.bezierCurveTo(x,h,b,y,x1,0)
        c.lineWidth=i%4?.12:.34
        c.strokeStyle=g
        c.stroke()
        if(i%6===0){
          c.bezierCurveTo(b,y*1.48,x,h*1.21,x0,0)
          c.fillStyle=silk
          c.fill()
        }
        if(i%2===0){
          const t=fraction(side*up*a/tau+i*.183),s=1-t
          const px=x0*s**3+3*x*s*s*t+3*b*s*t*t+x1*t**3,py=3*s*t*(s*h+t*y)
          dot(c,px,py,.14+.19*sin(PI*t),glint)
          if(i%4===0)glow(c,px,py,2.5,color,.54)
        }
      }
    }
    for(const x of [x0,x1]){
      glow(c,x,0,17,color,.89)
      dot(c,x,0,2.46,ramp(c,x-2,-2,x+2,2,night,color,ice,color,night))
      glow(c,x,0,6,glint,.79,.36)
    }
    const lens=ramp(c,0,0,x0,0,glint,color,ice)
    shape(c,lens,0,-.65-k*.23,x0,-1.45,x0,1.45,0,.65+k*.23)
    glow(c,0,0,6,glint,.66,.47)
    c.restore()
  }
}

const wavelengths=['#f23268','#ff6337','#ffbf4b','#a9ef74','#15d8b2','#149dff','#5e59fa','#b14eff']

// A moving flint prism divides one slotted incoming beam into eight bands.
// Silhouetted fins pick up the corresponding spectral colours on the exit side.
export function spectrum({c,a,k,night,dim,main,ice,warm,glint}:Inks){
  const tilt=.17*sin(a),drift=4.1*cos(a)
  const prism=(theta:number,r:number):Point=>[r*sin(theta+tilt),-r*cos(theta+tilt)]
  const A=prism(0,7.05),B=prism(tau/3,7.05),C=prism(-tau/3,7.05)
  const margin=3.4+.6*k
  for(let i=0;i<12;i++){
    const x=-69+5.5*i
    const h=14+6*cos(i*.72-a)
    shape(c,ramp(c,x,0,x+7,0,dim,main,night),x,-h,x+3,-h-2,x+9,h,x+6,h+2)
    line(c,ice+'b9',.13,x+3,-h-2,x+9,h)
  }
  glow(c,-24,0,40,main,.64,.25)
  const incoming=ramp(c,-64,0,0,0,main+'45',ice,glint)
  for(const up of sides){
    shape(c,incoming,-66,drift,-66,drift+up*margin,-1,up*.69,-1,0)
    line(c,ice,.12,-66,drift+up*(margin+1.2),-1,up*.89)
  }
  for(let i=0;i<wavelengths.length;i++){
    const color=tint(wavelengths[i],i<4?warm:main,.15)
    const y=(i-4)*(4.15+.49*k)-drift
    const beam=ramp(c,0,0,62,y,glint,color,color+'be',color+'5b')
    shape(c,beam,1,.24*(i-4),66,y,66,y+3.75,1,.24*(i-3))
    line(c,color,.18,2,0,66,y)
  }
  for(let i=0;i<10;i++){
    const x=11+5.86*i
    const shift=2*cos(i*.7-a)
    shape(c,ramp(c,x,0,x+5,0,night+'a6',ice+'34',night+'00'),x-3+shift,19,x+3+shift,-21,
      x+6+shift,-21,x+shift,19)
  }
  const origin:Point=[0,.47]
  triangle(c,ramp(c,...A,...B,ice,main,night,warm),A,B,origin)
  triangle(c,ramp(c,...B,...C,main,night,dim,glint),B,C,origin)
  triangle(c,ramp(c,...C,...A,night,main,dim,ice),C,A,origin)
  line(c,ice,.32,...A,...B,...C,...A)
  line(c,glint+'a1',.13,A[0]+.15,A[1]+1.45,B[0]-.99,B[1]-.75,C[0]+.93,C[1]-.55)
  line(c,glint,.23,-3.71,0,...origin,3.54,-.28)
  glow(c,0,.34,5,glint,.69)
  glow(c,0,.34,15,ice,.35,.24)
}
