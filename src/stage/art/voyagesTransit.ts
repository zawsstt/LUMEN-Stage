import { dot, fraction, glow, line, noise, tau, tint, type Brush, type Palette } from './ink.ts'
import { face, point, ramp, rig, shell, sides, stroke, tracking, type Rig, type Station, type V } from './voyagesRig.ts'

const {sin,cos,abs,hypot}=Math
const dark='#031322',steel='#416483',ice='#c8faff',cream='#fff4d9',amber='#ffa12e',cyan='#35dfff'

function streak(c:Brush,tail:V,head:V,hue:string,width:number){
  stroke(c,ramp(c,tail,head,hue+'00',hue+'83',hue,cream),width,tail,head)
  glow(c,head.x,head.y,3.6,hue,.71,.48)
}

// A pair of track endpoints fixes both the centre and the attitude of a
// rigid vehicle. The air train's couplings share an endpoint on every bend.
const camera=(x:number,y:number,z:number)=>{
  const depth=.985*z-.173*y
  const f=86/(86-depth)
  return point(x*f,(.985*y+.173*z)*f,depth)
}
function rail(u:number){
  const z=11*sin(.051*u)+2*cos(.088*u)
  return point(u,2+3.5*sin(.072*u)-1.38*sin(.046*u)-.176*z,z)
}
function coachRig(A:V,B:V):Rig{
  const x=B.x-A.x,y=B.y-A.y,z=B.z-A.z
  const r=hypot(x,z),l=hypot(r,y)
  const ox=(A.x+B.x)/2,oy=(A.y+B.y)/2,oz=(A.z+B.z)/2
  return (u,v,w)=>camera(ox+x*u/16-v*x*y/(r*l)-w*z/r,oy+y*u/16+v*r/l,oz+z*u/16-v*z*y/(r*l)+w*x/r)
}

const coach:Station[]=[[-7.65,-3.6,1.18,2],[-7.2,-3.89,1.23,2.55],[7.18,-3.89,1.23,2.55],[7.65,-3.56,1.18,2]]
const express:Station[]=[[-7.65,-3.6,1.18,2],[-7.2,-3.89,1.23,2.55],[-1.9,-3.89,1.23,2.55],
  [.6,-3.54,1.23,2.49],[3.18,-2.01,1.19,2.18],[6.1,-1.27,1.04,1.52],[7.76,-.66,.57,.55],[8,-.24,.21,.15]]

function carriage(c:Brush,q:Rig,cab:boolean,last:boolean,a:number,k:number){
  const gold='#e88b42',blue='#064067'
  const enamel=ramp(c,q(-7,-3,2),q(7,0,2),steel,'#dceafa',cream,'#bbd0e3',cream)
  const roof=ramp(c,q(-6,-4,-1),q(3,-4,2),cream,'#fb9b68',cream)
  if(!cab){
    shell(c,q,[[7.32,-3.24,1,1.94],[8.68,-3.24,1,1.94]],[steel,dark,dark,dark,dark,dark])
    for(let i=0;i<3;i++)stroke(c,steel,.12,q(7.88+i*.19,-3.23,2),q(7.88+i*.19,.89,2))
  }
  shell(c,q,cab?express:coach,[roof,cream,enamel,blue,gold,dark])
  const end=cab?.42:7.11
  for(const side of sides){
    stroke(c,side<0?gold:steel,.14,q(-7.14,-3.92,side*1.39),q(cab?-1.87:7.1,-3.92,side*1.39))
    for(let i=0;i<(cab?3:6);i++){
      const x=-6.31+i*2
      stroke(c,steel+'a6',.09,q(x,-3.92,.28*side),q(x,-3.92,1.38*side))
    }
  }
  face(c,ramp(c,q(-7,-3,2.6),q(0,-1,2.6),blue,dark,steel,blue),
    q(-7.18,-3.03,2.56),q(end,-3.03,2.56),q(end,-1.16,2.56),q(-7.18,-1.16,2.56))
  for(let i=0;i<(cab?4:8);i++){
    const x=-6.87+i*1.73
    const g=ramp(c,q(x,-2.89,2.59),q(x+.6,-1.34,2.59),cream,i%3?amber:'#ff7054','#813c2e')
    face(c,g,q(x,-2.86,2.59),q(x+1.41,-2.86,2.59),q(x+1.41,-1.32,2.59),q(x,-1.32,2.59))
    stroke(c,'#413432',.13,q(x+.93,-2.87,2.62),q(x+.93,-1.32,2.62))
    stroke(c,ice+'bb',.11,q(x,-2.75,2.62),q(x+1.34,-2.75,2.62))
  }
  stroke(c,gold,.15,q(-7.1,-.79,2.59),q(end,-.79,2.59))
  stroke(c,cyan,.14,q(-7.1,.48,2.32),q(end,.48,2.32))
  for(const x of [-5,3.4]){
    const g=ramp(c,q(x,1.2,1.9),q(x,1.84,1.9),blue,dark,cyan)
    face(c,g,q(x-1.83,1,1.9),q(x+1.83,1,1.9),q(x+1.21,1.84,1.9),q(x-1.21,1.84,1.9))
    const p=q(x,1.68,1.8)
    glow(c,p.x,p.y,3.6,cyan,.42+.14*k,.35)
  }
  if(cab){
    const visor=ramp(c,q(-.52,-3.69,-1),q(2.61,-1.25,1.8),steel,dark,'#174668',dark)
    face(c,visor,q(.05,-3.5,-1.32),q(2.71,-2.17,-1.7),q(2.9,-1.73,1.82),q(.09,-2.99,2.51))
    face(c,visor,q(.09,-2.99,2.51),q(2.9,-1.73,1.82),q(2.04,-1.21,2.3),q(.09,-1.15,2.56))
    stroke(c,ice,.11,q(.36,-3.46,-1.21),q(.51,-2.8,2.21),q(2.58,-1.79,1.85))
    face(c,ramp(c,q(3,-1.91,1.3),q(7,-.68,1),cream,'#ffa369',cream),
      q(3.03,-1.89,1.56),q(3.17,-1.99,-.67),q(6.65,-.97,-.45),q(7.21,-.71,.68))
    stroke(c,blue,.12,q(.37,-3.54,-1.33),q(2.79,-1.99,-1.41),q(6.62,-1.02,-.72))
    stroke(c,blue,.14,q(3.11,-1.76,1.89),q(5.7,-1.18,1.49),q(7.48,-.68,.62))
    for(let i=0;i<3;i++)stroke(c,blue,.12,q(3.23+i*.35,-1.26,2.18),q(3.07+i*.35,-.87,2.19))
    stroke(c,gold,.19,q(.28,-.79,2.46),q(5.2,-.61,1.82),q(7.4,-.23,.78))
    stroke(c,cyan,.17,q(.28,.48,2.28),q(6.71,.23,1.19))
    for(const side of sides){
      const lamp=q(6.54,-.61,side*1.41)
      stroke(c,cream,.26,q(5.21,-.92,side*1.71),lamp,q(7.35,-.59,side*.72))
      glow(c,lamp.x,lamp.y,3.9,cream,.74,.63)
      glow(c,lamp.x,lamp.y,10,amber,.27+.11*k,.12)
    }
  }else{
    const door=ramp(c,q(5.55,0,2.6),q(7,0,2.6),blue,steel,dark)
    face(c,door,q(5.55,-2.96,2.63),q(6.92,-2.96,2.63),q(6.92,.54,2.42),q(5.55,.54,2.42))
    stroke(c,cream,.38,q(6.28,-2.63,2.68),q(6.28,-1.6,2.68))
    stroke(c,gold,.18,q(-6.3,-3.85,.3),q(-5,-4.82,.3),q(-3,-3.89,.3))
  }
  const reflection=-3.2+2.8*cos(a)
  const w=q(reflection,-2.65,2.57)
  glow(c,w.x,w.y,3.7,cream,.38,.76)
  if(last)for(const i of [0,1]){
    const light=q(-7.5,-1.3+i*1.03,2.1)
    streak(c,point(light.x-29,light.y-3,0),light,i?cyan:amber,.22)
  }
}

export function train(c:Brush,p:Palette,t:number,pulse:number){
  const a=t*tau,d=2*t-1,u=52*d+83*d**3
  const glass=tint(p.light,'#abd8ff',.86)
  const at=(x:number,y:number)=>{
    const q=rail(x)
    return camera(q.x,q.y+y,q.z)
  }
  for(const [h,width,color] of [[2.06,.81,dark],[2.41,.18,amber],[1.79,.17,glass]] as const){
    c.beginPath()
    for(let j=-86;j<=86;j+=2){
      const v=at(j,h)
      c.lineTo(v.x,v.y)
    }
    c.lineWidth=width
    c.strokeStyle=color
    c.stroke()
  }
  for(let i=-14;i<=14;i++){
    const x=i*5.6
    const m=at(x,2.45)
    stroke(c,steel,.29,at(x-.68,2.23),at(x,3.05),at(x+.68,2.23))
    dot(c,m.x,m.y,.16,cream)
  }
  for(let i=4;i>=0;i--){
    const x=u-i*16
    if(abs(x)>88)continue
    carriage(c,coachRig(rail(x-8),rail(x+8)),i===0,i===4,a+i,pulse)
  }
  // The last bogie leaves a fading ion trail on the same spatial spline.
  for(const lift of [1.27,1.57]){
    const end=u-72
    const g=ramp(c,at(end-29,lift),at(end,lift),glass+'00',cyan+'92',cream)
    c.beginPath()
    for(let x=end-29;x<=end;x++){
      const h=at(x,lift)
      c.lineTo(h.x,h.y)
    }
    c.strokeStyle=g
    c.lineWidth=.24
    c.stroke()
  }
  // Banks of foreground vapour pass between the viewer and the track.
  for(let i=0;i<23;i++){
    const x=154*fraction(noise(i+34)-t*.27)-77
    const h=5.1+7*noise(i+18)+.94*sin(a+i)
    glow(c,x,h,7+9*noise(i+115),i%4?glass:'#ffb895',.13+.33*noise(i+5),.23+.2*noise(i+10))
  }
}

const chassis:Station[]=[[-8,-.91,.55,1.76],[-6.61,-1.29,1.35,3.42],[-2,-1.1,1.53,3.12],
  [3.9,-.96,1.47,3.24],[6.28,-.91,1.15,3.01],[8.85,.08,.56,1.61]]
const canopy:Station[]=[[-6,-1.09,-.8,1.71],[-3.6,-2.64,-.94,1.99],[-.71,-2.83,-.8,1.99],
  [1.23,-2.27,-.68,1.93],[4.2,-.94,-.71,2.1]]

function racer(c:Brush,x:number,y:number,size:number,turn:number,roll:number,color:string,a:number,k:number){
  if(abs(x)>91)return
  const q=rig(x,y,size,turn,.25,roll)
  const lacquer=ramp(c,q(-8,-1,1),q(7,1,1),dark,color,cream,color,steel,ice)
  const sill=ramp(c,q(0,-1,3),q(0,1.51,3),color,dark,steel,dark)
  for(const side of sides){
    const tail=q(-7.97,.29,side*2)
    const u=q(-33,.38,side*2)
    streak(c,u,tail,color,.4*size)
    streak(c,q(-26,.81,side*2),q(-7.6,.8,side*2),cyan,.14*size)
    const z=fraction(a/tau*3+side*.21)
    const spark=-8-23*z
    stroke(c,cream,.18*size*(1-z),q(spark,.3,side*2),q(spark-2.5,.31,side*2))
  }
  glow(c,x,y+2.7*size,12*size,color,.68,.16)
  shell(c,q,chassis,[lacquer,ice,sill,dark,color,dark])
  const glass=ramp(c,q(-1,-3,-1),q(1,-1,2),ice,steel,dark,'#0d314c',cyan)
  shell(c,q,canopy,[lacquer,steel,glass,dark,glass,dark])
  face(c,glass,q(.32,-2.59,-1.45),q(3.97,-.93,-1.75),q(3.97,-.89,2.03),q(.32,-2.39,1.91))
  stroke(c,ice,.15*size,q(-5.13,-1.54,1.9),q(-2.9,-2.66,1.88),q(.11,-2.69,1.76),q(3.98,-.93,2.1))
  stroke(c,color,.27*size,q(-3.15,-2.52,2),q(-2.15,-.84,2.23))
  stroke(c,color,.21*size,q(-6.34,.96,3.1),q(-2,.6,3.22),q(1.08,.84,3.18),q(6.04,.37,3.12))
  face(c,dark,q(8.64,.08,-1.68),q(8.74,.12,1.68),q(7.73,.48,2.08),q(8.32,.59,-1.64))
  for(const side of sides){
    face(c,ramp(c,q(4,-1.03,0),q(8,-.35,2),dark,steel,dark),
      q(4.29,-1.12,side*.42),q(5.64,-.88,side*1.65),q(7.75,-.36,side*1.17),q(6.93,-.68,side*.69))
    stroke(c,color,.12*size,q(4.31,-1.11,side*.71),q(7.68,-.42,side*1.23))
    for(let j=0;j<3;j++)stroke(c,dark,.14*size,q(1.88+j*.4,-.78,3.18),q(1.57+j*.4,.32,3.19))
    stroke(c,steel,.28*size,q(-6.6,-.9,side*2.35),q(-7.2,-2,side*2.4))
    const lamp=q(7.27,-.38,side*2.38)
    stroke(c,cream,.34*size,q(5.64,-.83,side*3),lamp,q(8.25,-.19,side*1.49))
    glow(c,lamp.x,lamp.y,2.49*size,cream,.72)
    glow(c,lamp.x+2*size,lamp.y,8*size,cyan,.49,.14)
  }
  face(c,lacquer,q(-8.16,-2.21,-3.63),q(-7,-1.93,-3.61),q(-7,-1.93,3.61),q(-8.16,-2.21,3.63))
  stroke(c,color,.15*size,q(-8.16,-2.21,-3.63),q(-8.16,-2.21,3.63))
  for(const side of sides){
    const hub=side*4.96
    const pointOn=(phase:number,r:number)=>q(hub+r*cos(phase),.71+r*sin(phase),3.38)
    for(let i=0;i<14;i++){
      const h=i*tau/14+a
      face(c,dark,q(hub,.71,3.38),pointOn(h,1.55),pointOn(h+tau/14,1.55))
      stroke(c,i%3?color:ice,.18*size,pointOn(h,1.22),pointOn(h+.38,1.22))
      if(i%2)stroke(c,steel,.2*size,pointOn(h,.24),pointOn(h+.38,1))
    }
    const hubLight=q(hub,.71,3.55)
    dot(c,hubLight.x,hubLight.y,.48*size,cyan)
    glow(c,hubLight.x,hubLight.y,2.4*size,color,.48+.27*k)
  }
}

export function nightRide(c:Brush,p:Palette,t:number,pulse:number){
  const a=t*tau,d=2*t-1,lead=tracking(t)
  const aqua=tint(p.light,cyan,.84)
  glow(c,lead.x,0,14,dark,.84,.52)
  for(const i of [-1,1,0]){
    const railY=(x:number)=>1.47+i*4.56+1.47*sin(x*.084+i*.91)
    const light=i<0?'#ff9942':i?'#ff5167':aqua
    for(const side of sides){
      c.beginPath()
      for(let j=-66;j<=66;j+=2)c.lineTo(j,railY(j)+side*.32)
      c.strokeStyle=side<0?light+'b0':'#00121db9'
      c.lineWidth=side<0?.19:.41
      c.stroke()
    }
    for(let j=0;j<18;j++){
      const x=134*fraction(j/18-1.5*t)-67
      line(c,light+'bd',.15,x,railY(x),x+1.53,railY(x+1.53))
    }
    const x=i?18*d+72*d**3+i*(-26+7*cos(a)):lead.x
    const s=i<0?.53:i?.58:.67+.59*lead.wing
    const y=railY(x)-s*1.81+.23*sin(a*3+i)
    const turn=.39+.21*cos(x*.085)+.13*sin(a*2)
    const roll=.13*cos(x*.084+i*.91)-.21*turn
    racer(c,x,y,s,turn,roll,light,a*4,pulse)
    glow(c,x,y+5.1*s,9.6*s,light,.27,.29)
    for(let j=0;j<14;j++){
      const u=fraction(noise(42+j)+t*6)
      const px=x-s*(7+u*12)
      const py=y+s*(.38+1.38*sin(j*3.74)+u*sin(j))
      line(c,j%3?light+'85':cream+'b4',.081,px,py,px-s*(.44+noise(95+j)),py-.12)
    }
  }
  for(let i=0;i<116;i++){
    const x=138*noise(i+12)-69
    const y=48*fraction(noise(i+178)+t*(3+i%3))-28
    line(c,i%5?'#c8faff38':'#a3ffff72',.064,x,y,x-.16,y+.6+noise(i+56))
  }
}
