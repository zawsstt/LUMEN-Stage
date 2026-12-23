import { dot, fraction, noise, pin, smooth, tau, tint, type Brush, type Palette } from './ink.ts'

const {abs,cos,sin}=Math

// Folded in local space, nose toward +X, up +Y, span along Z. The same
// indexed sheet and projection scratch space are reused for every bird.
type Point={x:number;y:number;z:number;side:number;X:number;Y:number;Z:number;u:number;v:number}
type Facet={a:Point;b:Point;d:Point;tone:number;bias:number}
type Edge={a:Point;b:Point;weight:number;dark:boolean}
type Sheet={faces:Facet[];edges:Edge[]}
const sheet=():Sheet=>({faces:[],edges:[]})
const nodes:Point[]=[], far=sheet(),tail=sheet(),keel=sheet(),near=sheet(),head=sheet()
const wingBack=sheet(),torso=sheet(),wingFront=sheet()
const point=(x:number,y:number,z:number,side=0)=>{
  const q={x,y,z,side,X:0,Y:0,Z:0,u:0,v:0}
  nodes.push(q)
  return q
}
const face=(s:Sheet,a:Point,b:Point,d:Point,tone=0,bias=0)=>s.faces.push({a,b,d,tone,bias})
const crease=(s:Sheet,a:Point,b:Point,weight=.045,dark=false)=>s.edges.push({a,b,weight,dark})

// High folds catch pearl light. Recesses show the burnished gold reverse
// of the paper, with a cinnabar fold at the crown.
const paper=0, champagne=1, foil=2, umber=3, cinnabar=4
const tones=[
  ['#bc8c56','#f9dfab','#fffef4'],['#79401e','#dba05b','#fff4ce'],
  ['#361c20','#ae5b1e','#ffd675'],['#170e18','#48221f','#a56630'],
  ['#771812','#de3318','#ff9966']
].map(([a,b,d])=>Array.from({length:64},(_,i)=>i<32?tint(a,b,i/32):tint(b,d,(i-32)/31)))
const grain=Float32Array.from({length:144},(_,i)=>noise(i+381))

function wing(s:Sheet,side:number){
  const w=(x:number,y:number,span:number)=>point(x,y,span,side)
  const root=w(1.06,.05,0), stern=w(-1.85,.12,0), saddle=w(-.23,.41,.18)
  const elbow=w(1.15,.22,2.44), wrist=w(.83,.2,3.36), tip=w(-1.54,.08,6.08)
  const ridge=w(-.52,.51,2.71), trough=w(-1.22,-.12,2.92), tuck=w(-1.37,.15,1.29)
  // The opening fan has a stepped trailing edge. Each pair of faces is
  // a mountain / valley fold, pinched to an individual gold point.
  const fan=[w(-2.97,.04,2.13),w(-3.08,.02,3.12),w(-2.95,.02,4.02),w(-2.64,.04,4.87),tip]
  // Preserve the moving silhouette but omit subpixel pleats on distant cranes.
  const simple=side<0?wingBack:wingFront
  face(simple,stern,root,ridge,paper,.15)
  face(simple,root,wrist,ridge,champagne,.1)
  face(simple,wrist,tip,ridge,paper,.21)
  face(simple,tip,fan[1],ridge,champagne)
  face(simple,fan[1],stern,ridge,foil,.05)
  crease(simple,root,wrist,.08)
  crease(simple,wrist,tip,.08)
  crease(simple,tip,ridge,.058)
  let last=stern
  for(let i=0;i<fan.length;i++){
    const end=fan[i]
    const lip=w(end.x+.26,.13,end.z-.49)
    face(s,tuck,last,end,foil,-.15)
    face(s,tuck,lip,end,i<2?foil:champagne,.16)
    if(i+1<fan.length)face(s,tuck,lip,fan[i+1],i<2?champagne:paper,-.12)
    crease(s,last,end,.033)
    last=end
  }
  face(s,stern,tuck,saddle,champagne,-.17)
  face(s,tuck,trough,saddle,foil,.16)
  face(s,trough,tip,tuck,champagne,.1)
  face(s,saddle,trough,ridge,paper,-.02)
  face(s,trough,tip,ridge,foil,.05)
  face(s,saddle,ridge,root,paper,.18)
  face(s,root,elbow,ridge,champagne,.15)
  face(s,elbow,wrist,ridge,paper,.2)
  face(s,wrist,tip,ridge,paper,.06)
  const hem=w(.6,.21,3.25)
  face(s,wrist,tip,hem,foil,.26)
  crease(s,stern,saddle,.06)
  crease(s,saddle,ridge,.036)
  crease(s,saddle,trough,.038,true)
  crease(s,ridge,tip,.057)
  crease(s,trough,tip,.034,true)
  crease(s,root,elbow,.083)
  crease(s,elbow,wrist,.08)
  crease(s,wrist,tip,.068)
}
wing(far,-1)
wing(near,1)

// Rearward fold, raised central keel and interlocked breast facets.
const end=point(-5.98,.73,.12), fold=point(-3.17,.47,.03)
const rump=point(-2.15,.43,0), bottom=point(-.32,-.97,.06), breast=point(1.5,-.04,.01)
const back=point(-.43,.95,-.1), chest=point(.53,.47,.04), hip=point(-.45,.02,.8)
const train=point(-2.31,-.26,.38), under=point(-4.55,-.05,.37)
face(tail,end,under,train,foil,.15)
face(tail,end,fold,train,paper,.12)
face(tail,fold,rump,train,champagne)
face(tail,train,hip,rump,foil)
face(tail,train,bottom,hip,champagne)
crease(tail,end,rump,.073)
crease(tail,end,train,.05)
face(keel,back,rump,hip,paper,.07)
face(keel,back,hip,chest,champagne)
face(keel,chest,hip,breast,paper,.23)
face(keel,hip,bottom,breast,champagne,.17)
face(keel,train,bottom,rump,foil)
face(keel,rump,hip,bottom,paper,-.11)
crease(keel,train,bottom,.059)
crease(keel,bottom,breast,.057)
crease(keel,back,chest,.05)

// Reverse-folded neck, a narrow folded brow and a two-plane beak.
const nape=point(2.69,1.73,-.04),neck=point(2.43,.86,.18), lower=point(1.12,-.4,.27)
const brow=point(3.42,2.28,0),jaw=point(3.45,1.61,.13),crown=point(3.96,2.08,.03)
const hinge=point(4,1.8,.13), bill=point(5.59,1.27,.1),cut=point(3.92,1.66,.11)
const ear=point(3.26,2.01,.24),eye=point(3.66,1.928,.26)
face(head,lower,chest,neck,foil,-.04)
face(head,chest,nape,neck,paper,.06)
face(head,breast,neck,nape,champagne,.18)
face(head,lower,neck,breast,paper,.1)
face(head,nape,neck,brow,paper,.21)
face(head,neck,jaw,brow,champagne,-.14)
face(head,neck,jaw,ear,umber,-.07)
face(head,ear,jaw,cut,umber,.18)
face(head,nape,ear,brow,paper,.28)
face(head,brow,jaw,crown,paper,.24)
face(head,jaw,crown,hinge,champagne)
face(head,brow,crown,ear,cinnabar,.05)
face(head,cut,hinge,bill,umber)
face(head,crown,bill,hinge,foil,.28)
crease(head,chest,nape,.068)
crease(head,nape,brow,.062)
crease(head,lower,neck,.049)
crease(head,brow,crown,.036)
crease(head,crown,bill,.055)

face(torso,end,rump,train,paper,.1)
face(torso,train,bottom,breast,champagne)
face(torso,back,train,breast,paper,.1)
face(torso,chest,lower,neck,champagne)
face(torso,chest,brow,neck,paper,.23)
face(torso,neck,cut,brow,champagne,.05)
face(torso,brow,cut,bill,foil,.15)
crease(torso,end,rump,.066)
crease(torso,chest,brow,.07)

function project(phase:number,bank:number,yaw:number,pitch:number){
  const cy=cos(yaw),sy=sin(yaw),e=.26,ce=cos(e),se=sin(e),cp=cos(pitch),sp=sin(pitch)
  // One hinge at the body, a second following at the wrist. The wrist
  // lags on reversal, so the outer points keep moving through each stroke.
  const stroke=.11+.56*sin(phase),bend=.32*sin(phase-.93),sweep=.065*cos(phase-.26)
  const ca=cos(stroke+bank),sa=sin(stroke+bank),cb=cos(stroke-bank),sb=sin(stroke-bank)
  const cc=cos(stroke+bank+bend),sc=sin(stroke+bank+bend)
  const cd=cos(stroke-bank+bend),sd=sin(stroke-bank+bend)
  for(const v of nodes){
    let {x,y,z}=v
    if(v.side){
      const left=v.side<0
      const a=left?ca:cb,b=left?sa:sb,j=left?cc:cd,k=left?sc:sd
      const upper=Math.min(z,2.74), outer=z-upper
      x+=z*sweep
      z=v.side*(.28+a*upper+j*outer-y*(outer?k:b))
      y=y*(outer?j:a)+upper*b+outer*k
    }
    const rx=cy*x-sy*z,rz=sy*x+cy*z,ry=ce*y-se*rz
    v.X=cp*rx-sp*ry
    v.Y=sp*rx+cp*ry
    v.Z=se*y+ce*rz
    const k=28/(28-v.Z)
    v.u=v.X*k
    v.v=-v.Y*k
  }
}

function paint(c:Brush,s:Sheet,detail:number,edge:string,shine:number){
  const shade=s===far||s===wingBack?.08:0
  c.lineWidth=detail===2?.052:.085
  for(const f of s.faces){
    const {a,b,d,tone}=f
    const area=abs((b.u-a.u)*(d.v-a.v)-(d.u-a.u)*(b.v-a.v))
    if(area<.012||detail===0&&area<.18)continue
    const x=b.X-a.X,y=b.Y-a.Y,z=b.Z-a.Z,dx=d.X-a.X,dy=d.Y-a.Y,dz=d.Z-a.Z
    const nx=y*dz-z*dy,ny=z*dx-x*dz,nz=x*dy-y*dx
    const inv=(nz<0?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-8)
    const diffuse=(-.42*nx+.81*ny+.41*nz)*inv
    const spec=pin((-.23*nx+.52*ny+.82*nz)*inv)
    const grade=pin(.46+.37*diffuse+spec**18*shine+f.bias-shade)
    const ramp=tones[tone],i=Math.round(grade*63)
    c.beginPath()
    c.moveTo(a.u,a.v)
    c.lineTo(b.u,b.v)
    c.lineTo(d.u,d.v)
    c.closePath()
    if(detail===2&&area>1){
      const g=c.createLinearGradient(a.u,a.v,(b.u+d.u)*.5,(b.v+d.v)*.5)
      g.addColorStop(0,ramp[Math.max(0,i-18)])
      g.addColorStop(.68,ramp[Math.min(63,i+10)])
      g.addColorStop(1,ramp[i])
      c.fillStyle=g
    }else c.fillStyle=ramp[i]
    c.fill()
    // Draw over the shared edge by half a pixel to keep paper seams opaque.
    if(detail){
      c.strokeStyle=ramp[i]
      c.stroke()
    }
    if(detail===2&&area>2){
      c.fillStyle='#fff8bf77'
      for(let k=0;k<Math.min(48,area*3);k++){
        const u=grain[k*3],v=grain[k*3+1]*(1-u),r=.015+grain[k*3+2]*.044
        c.fillRect(a.u+(b.u-a.u)*u+(d.u-a.u)*v,a.v+(b.v-a.v)*u+(d.v-a.v)*v,r,r*.65)
      }
    }
  }
  if(!detail)return
  for(const e of s.edges){
    if(detail===1&&e.weight<.05)continue
    c.beginPath()
    c.moveTo(e.a.u,e.a.v)
    c.lineTo(e.b.u,e.b.v)
    c.lineWidth=e.weight*(detail===2?1:1.58)
    c.strokeStyle=e.dark?'#663612af':edge
    c.stroke()
  }
}

function crane(c:Brush,x:number,y:number,size:number,phase:number,bank:number,yaw:number,
               pitch:number,opacity:number,edge:string,pulse:number){
  if(abs(x)>68||opacity<=0)return
  c.save()
  c.translate(x,y)
  c.scale(size,size)
  c.globalAlpha*=opacity
  project(phase,bank,yaw,pitch)
  const detail=size>.59?2:size>.34?1:0
  const shine=.25+.18*pulse
  if(detail===2){
    paint(c,far,detail,edge,shine)
    paint(c,tail,detail,edge,shine)
    paint(c,keel,detail,edge,shine)
    paint(c,head,detail,edge,shine)
    paint(c,near,detail,edge,shine)
    dot(c,eye.u,eye.v,.075,'#360e14')
    dot(c,eye.u-.018,eye.v-.019,.023,'#ffe0a5')
  }else{
    paint(c,wingBack,detail,edge,shine)
    paint(c,torso,detail,edge,shine)
    paint(c,wingFront,detail,edge,shine)
  }
  c.restore()
}

// The broken chevrons at each side are staggered in depth. Leave open
// space around the lead bird while it banks across the central aperture.
const formation=[
  [-56,1.6,.18],[-44,-3.5,.14],[-40,-2.7,.22],[-35,-2.1,.25],
  [-21,-3.5,.21],[-16,-2.5,.29],[-23,3.4,.27],[-17,2.1,.36],[-11,.64,.52],
  [11,-1.9,.45],[17,-3.2,.3],[22,-3.9,.23],[27,-3.5,.16],
  [31,2.8,.19],[36,3.31,.26],[42,3.6,.34],[50,-.45,.2],[54,-1.8,.28],[60,-2.86,.39]
].sort((a,b)=>a[2]-b[2])

export function flock(c:Brush,p:Palette,t:number,pulse:number){
  const u=t-.5,a=tau*u
  const lead=u*(44+348*u*u)
  const edge=tint('#ffdb83','#fffadd',.36+.47*pulse)
  const distant=tint('#f0c588',p.light,.13)
  const stroke=4*a+.38
  c.save()
  c.lineJoin='round'
  c.lineCap='round'
  for(let i=0;i<formation.length;i++){
    const [offset,h,size]=formation[i]
    const x=fraction((offset+lead*(.53+.72*size)+68)/136)*136-68
    const phase=stroke+2.7*i+.13*offset
    const y=h+.45*sin(.8*a+.12*offset)+.2*sin(phase)
    const alpha=(.43+.87*size)*smooth((abs(x-lead)-5.4)/4)
    crane(c,x,y,size,phase,.23+.29*sin(a+i),.26+.16*cos(i+a),.1*sin(i-a),alpha,distant,pulse)
  }
  const size=.58+.44*Math.exp(-u*u*17)
  const y=.74*sin(a*1.31)+.33*sin(stroke-.38)
  crane(c,lead,y,size,stroke,.56+.15*sin(a),.35+.24*sin(a*1.3),.12+.11*sin(a*1.5),1,edge,pulse)
  c.restore()
}
