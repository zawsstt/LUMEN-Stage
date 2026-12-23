import type { Picture } from '../program.ts'
import { dot,glow,line,shape,smooth,tau,tint,type Brush,type Palette } from './ink.ts'

const {abs,cos,sin,exp}=Math
const pearl='#fff6da'
const voices=['note','snare','kick'] as const

// A moving score on the three continuous ribbons. A bead arrives at the
// centre at the time of the measured attack. A seek can reconstruct both
// approaching and departing notes straight from the same sorted lists.
export function notes(times:number[],cursor:number,period:number,visit:(x:number,strength:number)=>void){
  if(!period)return
  const first=cursor-4.25*period
  let a=0,b=times.length>>1
  while(a<b){
    const mid=(a+b)>>>1
    if(times[mid*2]<first)a=mid+1
    else b=mid
  }
  for(let i=2*a;i<times.length;i+=2){
    const x=(cursor-times[i])*15/period
    if(x< -64)break
    visit(x,times[i+1])
  }
}

function star(c:Brush,x:number,y:number,r:number,col:string){
  shape(c,col,x-r*1.52,y,x-r*.28,y-r*.25,x,y-r,x+r*.28,y-r*.25,
    x+r*1.52,y,x+r*.28,y+r*.25,x,y+r,x-r*.28,y+r*.25)
}

export function strings(c:Brush,p:Palette,t:number,pulse:number,show:Picture){
  const time=tau*t
  const colors=[tint(p.main,'#ff9182',.71),tint(p.light,pearl,.84),'#68e6ec']
  // A resonator in the centre, with long filaments converging on the eye.
  glow(c,0,0,19,p.main,.37)
  for(let n=0;n<24;n++){
    const a=tau*n/24+time*.5
    const r=15+7*sin(a*4-time)
    const x=cos(a),y=sin(a)
    line(c,colors[n%3]+'94',.09,8*x,8*y,r*x,r*y)
    star(c,r*x,r*y,.32,colors[n%3])
  }
  for(let lane=0;lane<3;lane++){
    const col=colors[lane], voice=voices[lane]
    const path=(x:number,wire=0)=>{
      const fork=smooth(abs(x)/16)
      const y=4.5*(lane-1)*fork
      const wave=sin(.29*x-time*4+lane*1.8+wire*.22)
      return y+wave*(.33+fork*.74)*smooth(abs(x)/4)+wire*.18*fork
    }
    for(let wire=-3;wire<=3;wire++){
      c.beginPath()
      for(let i=-128;i<=128;i++)c.lineTo(i*.5,path(i*.5,wire))
      c.lineWidth=wire===0?.17:.073
      c.strokeStyle=wire===0?col:col+'86'
      c.stroke()
    }
    if(show.attacks)notes(show.attacks[voice],show.cursor,show.period,(x,v)=>{
      const y=path(x)
      const strength=voice==='note'?.62:Math.min(1,v)
      const r=(.26+.47*strength)*(1+exp(-abs(x)*.19))
      glow(c,x,y,r*4.2,col,.64,.68)
      line(c,col,.14,x-r*2.9,path(x-r*2.9),x,y)
      star(c,x,y,r,pearl)
      dot(c,x,y,.19,pearl)
    })
  }
  // Lissajous figures retain their topology between coincident drum hits.
  for(let k=0;k<6;k++){
    const h=time*2+k*tau/6
    c.beginPath()
    for(let i=0;i<=176;i++){
      const u=tau*i/176, a=h+u*2, r=4.91+cos(3*u+time)*1.38+pulse*.28
      c.lineTo(r*cos(a),r*sin(a))
    }
    c.lineWidth=k%2?.078:.17
    c.strokeStyle=colors[k%3]+(k%2?'97':'ee')
    c.stroke()
  }
  glow(c,0,0,3.9+pulse*1.72,'#ffc76d',.86)
  star(c,0,0,1.9+.49*pulse,pearl)
}
