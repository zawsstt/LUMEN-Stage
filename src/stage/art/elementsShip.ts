import { dot,glow,line,pin,shape,smooth,tau,tint,type Brush,type Palette } from './ink.ts'
const {sin,cos}=Math
type Point=[number,number,number]
type Surface={depth:number;draw:()=>void}

// Instrument bus, pressure vessel and articulated solar arrays all turn
// through the same perspective transform. Sort their faces in camera depth.
export function spacecraft(c:Brush,p:Palette,t:number,pulse:number){
  const u=t*2-1,a=t*tau
  const yaw=.41+.33*sin(a-.66),pitch=.24+.28*sin(a*1.4),roll=-.37+.36*u
  const panels:Surface[]=[]
  function project(x:number,y:number,z:number):Point{
    const X=x*cos(yaw)-z*sin(yaw),w=z*cos(yaw)+x*sin(yaw)
    const Y=y*cos(pitch)-w*sin(pitch),Z=y*sin(pitch)+w*cos(pitch)
    const k=23/(23-Z)
    return [(X*cos(roll)-Y*sin(roll))*k,(Y*cos(roll)+X*sin(roll))*k,Z]
  }
  function face(ink:string,edge:string,width:number,...pts:Point[]){
    const xy:number[]=[]
    let z=0
    for(const [x,y,d] of pts){xy.push(x,y);z+=d}
    panels.push({depth:z/pts.length,draw:()=>{
      if(ink)shape(c,ink,...xy)
      if(edge)line(c,edge,width,...xy,...(ink?[xy[0],xy[1]]:[]))
    }})
  }
  const beam=(ink:string,width:number,...pts:Point[])=>face('',ink,width,...pts)
  const cell=(x:number,r:number,i:number):Point=>project(x,r*cos(i*tau/12),r*sin(i*tau/12))
  function tube(x:number,X:number,r:number,R:number,paint:string){
    for(let i=0;i<12;i++){
      const rad=(i+.5)*tau/12
      const light=pin(.43-.51*cos(rad-pitch)+.31*sin(rad-yaw))
      const color=tint('#101424',paint,light)
      face(color,'#202333ae',.021,cell(x,r,i),cell(X,R,i),cell(X,R,i+1),cell(x,r,i+1))
    }
  }
  c.save()
  c.translate(39*u**3+11*u,3.5*sin(a)+.54*u)
  const scale=.66+.42*sin(t*Math.PI)
  c.scale(scale,scale)
  // Ion exhaust is clipped naturally by the nozzle and hull in front.
  const nozzle=project(-4.35,0,0),jet=project(-14,0,0)
  c.save()
  c.globalCompositeOperation='lighter'
  const flame=c.createLinearGradient(nozzle[0],nozzle[1],jet[0],jet[1])
  flame.addColorStop(0,'#ecffff');flame.addColorStop(.18,'#33dfffcd')
  flame.addColorStop(.5,'#2078fa55');flame.addColorStop(1,'#2037ff00')
  for(const r of [.16,.47,.81]){
    const tip=project(-4.15,r,0),end=project(-4.15,-r,0)
    shape(c,flame,tip[0],tip[1],jet[0],jet[1],end[0],end[1])
  }
  glow(c,nozzle[0],nozzle[1],3.2,'#119fff',.58+.17*pulse)
  c.restore()
  const silver='#ece4c9',bone='#fefeff',bronze='#dda64b'
  tube(-4.5,-3.48,.82,.48,'#627382')
  tube(-3.48,-2.8,.76,1.04,bronze)
  tube(-2.8,-1.3,1.07,1.07,silver)
  tube(-1.3,-.7,1.08,.92,'#66718b')
  tube(-.7,1.54,.93,.93,bone)
  tube(1.54,2.1,.94,.72,bronze)
  tube(2.1,2.42,.7,.7,'#44576f')
  tube(2.42,3.17,.81,.52,silver)
  tube(3.17,3.6,.53,.18,'#6ab8e0')
  for(const x of [-2.64,-2.28,-1.38,-.37,.45,1.41]){
    const r=x< -1?1.11:.967
    tube(x,x+.071,r,r,'#463f48')
  }
  for(const side of [-1,1]){
    const angle=side*(.18+.29*sin(a*.59+.2))
    const spread=.52+.48*smooth(t*4)
    for(const bank of [-1,1]){
      const axis=bank*1.48-.36
      const point=(x:number,y:number,h=0)=>project(axis+x*cos(angle),side*(.79+y*spread),x*sin(angle)+h)
      const strut=point(0,0)
      beam('#343749',.29,strut,point(0,5))
      beam('#fbe5bb',.085,strut,point(0,5))
      for(const d of [-1,1])beam('#c6c9c5',.068,strut,point(d*1.08,1.17))
      // Individual photovoltaic bays rotate around their own hinges.
      for(let i=0;i<3;i++){
        const y=.9+i*1.61,w=1.08
        const gold=side*bank>0
        const ink=gold?tint('#692c1d','#eead46',.29+.24*cos(a+i*.63)):tint('#13244a','#366ac3',.42+.3*sin(a+i))
        face(ink,gold?'#ffc26f':'#a2cdff',.061,point(-w,y),point(w,y),point(w,y+1.52),point(-w,y+1.52))
        for(let j=1;j<5;j++){
          const x=w*(.4*j-1)
          beam('#decba4a3',.026,point(x,y,.055),point(x,y+1.52,.055))
        }
        for(let j=1;j<4;j++){
          const v=y+.38*j
          beam('#dfebffaa',.023,point(-w,v,.055),point(w,v,.055))
        }
      }
    }
  }
  // Short-range parabolic antenna and a three-strut feed in front.
  const dish=(i:number)=>project(3.98,.94*cos(tau*i/16),.94*sin(tau*i/16))
  const apex=project(4.55,0,0)
  for(let i=0;i<16;i++){
    const ink=tint('#424966','#fff8de',.57+.38*cos(i*tau/16+.8))
    face(ink,'#c0c6d2',.036,dish(i),dish(i+1),project(3.48,0,0))
    if(i%5===1)beam('#ffda93',.044,dish(i),apex)
  }
  beam('#f6dfc9',.083,project(3.48,0,0),apex)
  for(const side of [-1,1]){
    beam('#b4d8ff',.052,project(-3.2,side*.58,.41),project(-4.83,side*1.93,.42))
    beam('#e8ac6d',.061,project(-3.74,side*1.1,.41),project(-4.12,side*1.95,.42))
  }
  panels.sort((a,b)=>a.depth-b.depth)
  for(const item of panels)item.draw()
  c.globalCompositeOperation='lighter'
  for(const x of [-2.48,-2.03,-1.72,.82,1.17]){
    const [X,Y]=project(x,.09,x<0?1.09:.98)
    dot(c,X,Y,.088,'#d0fcff')
    glow(c,X,Y,.52,'#00a7f4',.61)
  }
  glow(c,apex[0],apex[1],1.42,tint('#44caff',p.light,.11),.71+.2*pulse)
  dot(c,apex[0],apex[1],.13,'#fffddd')
  c.restore()
}
