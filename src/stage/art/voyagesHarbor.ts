import { dot, fraction, glow, line, noise, tau, tint, type Brush, type Palette } from './ink.ts'
import { face, ramp, rig, shell, sides, stroke, tracking, type Rig, type Station, type V } from './voyagesRig.ts'

const {sin,cos,PI,abs}=Math
const ember='#ff6827',silk='#eb3014',amber='#ffb23f',cream='#fff3c4',wood='#391421',ink='#0b1120'

const hull:Station[]=[[-11,-4.03,-3.28,.83],[-8.3,-2.71,-.44,2.01],[-5,-2.28,.08,2.53],
  [3.8,-2.21,.1,2.63],[7.9,-2.51,-.67,2.27],[11.7,-3.83,-3.33,.28]]

function lantern(c:Brush,P:V,r:number,k:number){
  c.beginPath()
  c.ellipse(P.x,P.y,r*.81,r,0,0,tau)
  c.fillStyle=ember
  c.fill()
  dot(c,P.x,P.y,r*.67,cream)
  line(c,amber,r*.19,P.x,P.y+r,P.x,P.y+r*1.71)
  glow(c,P.x,P.y,r*(4.4+k),amber,.71)
}

// A junk sail is held open by curved horizontal battens. The silhouette
// bellies downwind and each strip of fabric bows between the two battens.
function sail(c:Brush,q:Rig,x:number,h:number,w:number,size:number,a:number,detail:boolean,reflection:boolean){
  const rows=detail?8:5,columns=detail?5:2
  const m=-3.02
  const broad=h>12
  const wind=.63+.25*sin(a)
  function cloth(v:number,u:number){
    const tail=.4+.34*sin(PI*v*.81)
    const span=w*(tail+.24+.12*v)
    const X=x-w*tail+u*span
    const Y=m-h*((1-v)*(1.04-.31*u)+.084*(1-u))+.25*sin(u*PI)
    const Z=(X-x)*.17+sin(PI*u)*wind*w*.29+.13*sin(PI*v*rows)
    return q(X,Y,Z)
  }
  if(!reflection){
    stroke(c,wood,.22*size,q(x,-1.5,0),q(x,m-h*1.09,0))
    stroke(c,amber,.09*size,q(x+.11,-1.5,.06),q(x+.11,m-h*1.09,.06))
    stroke(c,cream+'9f',.097*size,q(x,m-h*1.07,0),q(x-7,-2.35,1))
    const high=q(x,m-h*1.05,0)
    face(c,silk,high,q(x-2.66, m-h*1.07+.43*sin(a),0),q(x-4.29,m-h*1.03+.77*cos(a),0),q(x,m-h*1.05+.61,0))
    dot(c,high.x,high.y,.24*size,amber)
  }
  let prev:V[]=[]
  for(let i=0;i<=rows;i++){
    const row=Array.from({length:columns+1},(_,j)=>cloth(i/rows,j/columns))
    if(i){
      const paint=reflection?'#d34b1e':size<.35?ramp(c,row[0],row[columns],'#762c1f',amber,cream,'#964122'):ramp(c,row[0],row[columns],
        broad?'#87152a':'#a43a1d',broad?silk:ember,'#ff943c',silk,'#7b1423')
      for(let j=0;j<columns;j++){
        face(c,paint,prev[j],prev[j+1],row[j+1],row[j])
        if(detail){
          const bias=.45+.36*sin(a+j*.92+i*.2)
          face(c,ramp(c,prev[j],row[j],'#3c021262',tint('#2b0819','#ffca4c',bias)+'39','#6000175e'),
            prev[j],prev[j+1],row[j+1],row[j])
        }
      }
      if(!reflection){
        stroke(c,amber,.13*size,prev[0],row[0])
        stroke(c,wood,.14*size,prev[columns],row[columns])
      }
    }
    if(!reflection){
      stroke(c,wood,.2*size,...row)
      stroke(c,amber,.073*size,...row)
    }
    prev=row
  }
}

function boat(c:Brush,x:number,y:number,size:number,a:number,k:number,hero:boolean){
  if(abs(x)>64+16*size)return
  const q=rig(x,y,size,.44+.14*sin(a),.081,.029*cos(a*2))
  const reflected:Rig=(u,v,w)=>{
    const p=q(u,v,w)
    p.y=y+.63*(y-p.y)+.17*sin(a*3+v)
    return p
  }
  c.save()
  c.globalAlpha*=.093
  sail(c,reflected,.73,14.58,9.56,size,a,false,true)
  if(hero)sail(c,reflected,-6.28,8.82,5.38,size,a+.32,false,true)
  c.restore()
  glow(c,x,y+.2,14.6*size,ink,.95,.18)
  // Break the reversed sails into bright fragments where each ripple
  // catches the lanterns, with smaller warm returns towards the horizon.
  const rows=hero?31:17
  for(let j=0;j<rows;j++){
    const u=j/rows,h=y+size*(.48+9.14*u)
    const dx=.38*sin(a*3+j*1.43)+.82*cos(j*1.17-a)
    const w=(1-u*.91)*(5.1+3*noise(j+46))
    const left=x+size*(dx-w),right=x+size*(dx+w*.7)
    const shine=c.createLinearGradient(left,h,right,h)
    shine.addColorStop(0,'#ff9a4400')
    shine.addColorStop(.24,u<.34?'#ffce6cae':'#e76a3f48')
    shine.addColorStop(.52,j%4?'#d9461c87':'#ff90498a')
    shine.addColorStop(1,'#fb4c2200')
    line(c,shine,size*(.17+.24*noise(30+j)),left,h,right,h)
  }
  for(let i=0;i<(hero?42:16);i++){
    const d=fraction(noise(i+3)+a/tau)
    const u=x+(noise(i+69)-.5)*size*19+size*cos(i+a)*.87
    const h=y+.33+d*size*10
    const w=size*(.15+1.71*noise(i+222))
    line(c,i%3?'#071c29bd':'#ffc665b8',size*(.092+.21*d),u-w,h,u+w,h)
  }
  // Rigging and the after cabin tuck behind the bow sail.
  if(hero)sail(c,q,-6.32,8.86,5.12,size,a+.6,false,false)
  if(size>=.35)sail(c,q,7.05,8.16,4.75,size,a+.24,false,false)
  sail(c,q,.73,hero?14.58:12.41,hero?9.56:8.31,size,a,hero,false)
  stroke(c,cream+'b3',.107*size,q(.73,hero?-18.61:-16.03,0),q(11.48,-3.49,0))
  stroke(c,wood,.16*size,q(7,-2.28,0),q(13.17,-4.06,0))
  const light=ramp(c,q(-5,-4.5,1.75),q(0,-2.56,1.75),ember,cream,amber,ember)
  shell(c,q,[[-7.99,-4.66,-2.54,1.34],[-6.28,-5.04,-2.17,1.72],[-1.5,-4.82,-2.09,1.62]],
    [ink,wood,light,wood,wood,ink])
  for(let i=0;i<5;i++)stroke(c,wood,.14*size,q(-7.16+i*1.16,-4.71,1.77),q(-7.16+i*1.16,-2.37,1.77))
  for(const side of sides){
    face(c,ink,q(-8.68,-5.56,side*1.88),q(-5.21,-5.71,0),q(-1.11,-5.49,side*1.93),q(-2,-4.74,side*1.82),q(-7.34,-4.88,side*1.89))
    stroke(c,amber,.115*size,q(-8.68,-5.56,side*1.88),q(-7.34,-4.88,side*1.89),q(-2,-4.74,side*1.82),q(-1.11,-5.49,side*1.93))
  }
  const deck=ramp(c,q(-10,-3,0),q(10,-3,0),wood,'#a85225',wood,'#854327',wood)
  const keel=ramp(c,q(0,-2.3,2),q(0,.33,2),wood,'#8d3a1e',ink)
  shell(c,q,hull,[deck,amber,keel,wood,ink,ink])
  for(const v of [.11,.55]){
    stroke(c,v<.2?cream:'#d3853b',size*.108,...hull.map(([x,t,b,z])=>q(x,t+v*(b-t),z)))
  }
  for(let i=0;i<9;i++){
    const u=-8+i*2
    const h=-2.44-.0049*u*u
    stroke(c,wood,.12*size,q(u,h,2.23),q(u,h-1,2.23))
    if(i%2===0)lantern(c,q(u,h-.73,2.37),.52*size,k)
  }
  stroke(c,amber,.09*size,q(-8,-3.79,2.23),q(0,-3.47,2.23),q(8,-3.79,2.23))
  for(let i=0;i<4;i++){
    const front=q(6-i*.58,0,1.87),rear=q(-11-i*2.19,.06+i*.41,2.84)
    stroke(c,ramp(c,rear,front,'#35ccb900','#84eddbbc','#cefcea71'),(.1+.06*sin(a+i))*size,
      rear,q(-3-i,0,i*.75+2.6),front)
  }
}

export function harbor(c:Brush,p:Palette,t:number,pulse:number){
  const a=t*tau,d=t*2-1,lead=tracking(t)
  const gold=tint(p.warm,amber,.91)
  for(let i=0;i<16;i++){
    const u=fraction(noise(i+58)+.63*t)
    const h=-4-24*u
    c.save()
    c.globalAlpha*=.42*sin(PI*u)
    lantern(c,{x:122*noise(i+89)-61+5*sin(a+i),y:h,z:0},.13+.42*noise(i+57),pulse)
    c.restore()
  }
  for(const side of sides){
    boat(c,side*47+22*d,4.74,.32,a+side,pulse,false)
    boat(c,side*26+34*d,5.47,.42,a+side*2,pulse,false)
  }
  for(let i=0;i<75;i++){
    const u=124*noise(i+103)-62,h=5+15*noise(i+68)+.21*sin(i+a*3)
    const d=.26+1.17*(.5+.5*cos(a*3+i*.8))
    line(c,gold+'7a',.083,u,h,u+d,h)
  }
  boat(c,lead.x-.35,4.28+.14*cos(a*2)+3.15*lead.wing,.488+.43*lead.wing,a*2,pulse,true)
}
