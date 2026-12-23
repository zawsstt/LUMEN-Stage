import { dot, glow, line, shape, tau, tint } from './ink.ts'
import { ramp, sides, triangle, trim, type Inks, type Point } from './motifsInk.ts'

const {sin,cos,abs,max,min}=Math

// A cam rotates the roots of the leaves. Their tips slide tangentially
// over the hot opening, with a separate bank of actuators on each wing.
export function shutter({c,a,k,night,dim,main,ice,warm,glint}:Inks){
  const steel=tint(night,warm,.63)
  for(const side of sides){
    c.save()
    c.scale(side,1)
    for(let i=9;i>=0;i--){
      const x=8+6.55*i,load=(.5+.5*cos(a*2-i*.81))**3
      const cut=1.05+(1.2+.55*k)*load
      for(const up of sides){
        c.save()
        c.translate(x,up*cut)
        c.scale(1,up)
        const g=ramp(c,-2,0,12,9,dim,steel,warm,night,steel,night,dim,warm,night)
        shape(c,g,-1,0,3.8,0,12,10,10,22,4,22,5.2,10)
        line(c,glint+'a9',.18,-1,.1,5.2,10,4,22)
        line(c,steel,.73,6.3,12,6,18)
        line(c,warm,.21,6.3,12,6,16+2*load)
        line(c,night,.54,2,.86,8.3,10.4,8.1,14)
        line(c,main,.18,2,.86,7.3,9.1)
        line(c,ice,.12,-.4,0,3.2,0)
        for(let j=0;j<3;j++)line(c,night,.29,2+j*.51,3.6+j*.8,3+j*.51,3.6+j*.8)
        c.restore()
      }
      line(c,main,.48,x,0,x+5.7,0)
      line(c,ice,.21+load*.61,x+.65,0,x+2.8+load*1.9,0)
      glow(c,x+2,0,6,main,.28+.59*load,.75)
    }
    c.restore()
  }
  const hole=2.15+.78*sin(a)+.75*k
  dot(c,0,0,15,night)
  dot(c,0,0,14.65,ramp(c,-9,-10,7,14,steel,ice,night,dim,main,night))
  dot(c,0,0,14,night)
  c.save()
  c.rotate(.22*cos(a)-.18*k)
  for(let i=0;i<12;i++){
    const r=hole+.15,theta=tau/12
    const shine=(.5+.5*sin(i*theta+a))**4
    const g=ramp(c,2,0,11,7,glint,dim,tint(night,warm,.39+.57*shine),night,steel)
    shape(c,g,r,0,7.7,3.1,10,9.1,4.05,12.88,5.1,6.9,r*cos(theta),r*sin(theta))
    line(c,night,.42,r,0,7.7,3.1,10,9.1)
    line(c,main,.27,r,0,7.65,3.15,9.1,7.6)
    line(c,ice,.1,7.5,3.4,9.45,8.4)
    dot(c,7,7.35,.56,night)
    dot(c,7,7.35,.33,tint(steel,glint,shine))
    for(let j=0;j<3;j++)line(c,warm,.12,5.8+j*.63,9,5.55+j*.63,9.6)
    c.rotate(theta)
  }
  c.restore()
  glow(c,0,0,8,main,.69)
  dot(c,0,0,hole,ramp(c,0,-hole,0,hole,ice,main,dim,night,main))
  glow(c,0,0,4.8,glint,.81+k*.16,.56)
  glow(c,0,0,23,main,.53,.026)
}

// Diamond shingles overlap from the crown down. A light sweeps across the
// bevels in staggered waves, leaving occlusion beneath each projecting edge.
export function scales({c,a,k,night,dim,main,ice,warm,glint}:Inks){
  const teal=tint(night,warm,.52)
  c.save()
  c.scale(1.42,1.41)
  for(let row=-4;row<=3;row++){
    for(let col=-4;col<=4;col++){
      const x=15*col+(row%2)*7.5
      if(abs(x)>52.6)continue
      const y=row*5.8,crest=.5+.5*cos(.15*abs(x)+.8*row-2*a)
      const s=crest**3
      const h=5.8+(.82+.91*k)*s
      const apex=x+1.36*sin(a+row*.71+.07*x)
      const bronze=tint(dim,main,.17+.78*crest)
      const shine=tint(main,glint,.15+.81*s)
      const ridge:Point=[apex,y-1.7-s]
      const left:Point=[x-7.47,y],right:Point=[x+7.47,y],point:Point=[x,y+h]
      shape(c,night,...left,x,y-6.1,...right,x,y+h+.65)
      shape(c,ramp(c,x-6,y-2,x+5,y+1,dim,main,shine,dim),...left,x,y-5.76,...right,...ridge)
      triangle(c,c.canvas.width<1000?dim:ramp(c,x-6,y,x+1,y+4,bronze,dim,bronze),left,ridge,point)
      triangle(c,ramp(c,x,y,x+6,y+4,shine,bronze,dim,night),ridge,right,point)
      line(c,shine,.21,...left,...point,...right)
      line(c,night,.22,x-4.6,y+1.05,x,y+h-1.25,x+4.6,y+1.05)
      trim(c,ice+'96',.15,ridge,point)
      shape(c,teal,apex,y-2.8,apex+1.6,y-1.42,apex,y+.12,apex-1.6,y-1.42)
      line(c,warm,.22,apex-1.32,y-1.38,apex,y-.13,apex+1.32,y-1.38)
    }
  }
  c.restore()
  c.save()
  c.rotate(.14*sin(a))
  const r=6.2+.6*k
  shape(c,night,0,-r-1,r+1,0,0,r+1,-r-1,0)
  for(let i=0;i<4;i++){
    shape(c,ramp(c,0,-r,r,0,ice,teal,night,warm),0,-r,r,0,r*.42,0,0,-r*.42)
    triangle(c,ramp(c,0,-r*.42,r*.42,0,glint,main,dim),[0,0],[0,-r*.42],[r*.42,0])
    line(c,glint,.13,0,-r,r,0)
    c.rotate(tau/4)
  }
  c.restore()
}

type Fold={x:number;y:number;z:number;p:Point}
function panel({c,night,glint}:Inks,A:Fold,B:Fold,C:Fold,color:string){
  const u=B.x-A.x,v=B.y-A.y,w=B.z-A.z
  const i=C.x-A.x,j=C.y-A.y,k=C.z-A.z
  const nx=v*k-w*j,ny=w*i-u*k,nz=u*j-v*i
  const l=abs(-nx*.31-ny*.78+nz*.53)/max(.001,Math.hypot(nx,ny,nz))
  const shade=tint(night,color,.18+.76*l)
  const edge=tint(shade,glint,.26+.64*l**6)
  triangle(c,ramp(c,...A.p,...C.p,shade,edge,shade),A.p,B.p,C.p)
  trim(c,edge,.085,A.p,C.p)
  if(c.canvas.width>=1000)trim(c,glint+'ad',.11,A.p,B.p)
}

// Two pleated surfaces. The alternating crests are displaced towards the
// camera before projection so each face has its own changing normal.
export function sails(inks:Inks){
  const {c,a,k,main,ice,warm,glint}=inks
  for(const layer of [-1,1]){
    let L:Fold|undefined,R:Fold|undefined
    for(let i=-15;i<=15;i++){
      const x=i*5.65,angle=a*layer+.134*x
      const y=4.6*sin(angle)+2.05*sin(a*2-.24*x)+layer*1.1
      const z=6*layer+4*cos(angle)
      const fold=(u:number):Fold=>{
        const radius=8.7+2.9*sin(.31*x+a)+1.47*k
        const depth=z+u*radius*sin(angle)+(i%2?5:-5)
        const f=78/(78-depth),h=y+u*radius*cos(angle)
        const side=x+u*3.2*sin(angle)
        return {x:side,y:h,z:depth,p:[side*f,h*f]}
      }
      const A=fold(-1),B=fold(1)
      if(L&&R){
        panel(inks,L,R,A,layer<0?warm:main)
        panel(inks,A,R,B,layer<0?warm:i%4?main:ice)
        trim(c,layer<0?glint:ice,.17,L.p,A.p)
        if(i%3===0)trim(c,glint,.13,A.p,R.p)
      }
      L=A;R=B
    }
  }
  glow(c,0,0,14,ice,.34,.54)
}

function droplet({c,a,night,ice,main,warm,glint}:Inks,x:number,y:number,r:number){
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  const g=c.createRadialGradient(-.28,-.42,.1,.05,.06,1.15)
  for(const [u,color] of [[0,ice],[.32,main],[.49,night],[.67,warm],[.74,glint],[.94,night],[1,ice]] as const)
    g.addColorStop(u,color)
  dot(c,0,0,1,g)
  c.beginPath()
  c.arc(0,0,1,0,tau)
  c.clip()
  c.rotate(.2*sin(a+x))
  c.beginPath()
  c.moveTo(-1.1,0)
  c.bezierCurveTo(-.55,-.84,.28,.65,1.17,-.17)
  c.bezierCurveTo(.89,.36,.29,.82,-.28,.35)
  c.quadraticCurveTo(-.9,-.11,-1.1,.14)
  c.fillStyle=ramp(c,0,-.4,0,.75,ice,night,main,ice,night)
  c.fill()
  c.beginPath()
  c.ellipse(-.42,-.55,.33,.094,-.56,0,tau)
  c.fillStyle=glint
  c.fill()
  glow(c,-.32,-.5,.75,ice,.43)
  c.restore()
}

export function mercury(inks:Inks){
  const {c,a,k,night,dim,main,warm,ice,glint}=inks
  // Neighbouring curves share endpoints. Their varying separation squeezes
  // and spreads the reflected studio strips as the wave passes underneath.
  const bands=[night,dim,main,ice,glint,main,night,dim,night,warm,glint,night,main,ice,dim,night]
  const edge=(x:number,u:number)=>u*12+3.6*sin(x*.15+a+u*1.35)+
    (1.81+.65*k)*sin(.23*x-2*a+u*2.3)+.91*cos(x*.39+a+u*4.2)
  const steps=c.canvas.width<1000?3:4
  const n=(bands.length-1)*steps
  let prior=new Float32Array(67),next=new Float32Array(67)
  for(let i=0;i<=n;i++){
    const v=2*i/n-1,layer=Math.floor(i/steps)
    for(let j=0;j<67;j++)next[j]=edge(2*j-66,v)
    if(!i){const swap=next;next=prior;prior=swap;continue}
    const tone=tint(bands[layer],bands[min(bands.length-1,layer+1)],(i%steps)/steps)
    const g=ramp(c,-66,0,66,0,tone,tint(tone,ice,.26),tone,tint(tone,night,.34),tone)
    c.beginPath()
    for(let j=0;j<67;j++)c.lineTo(2*j-66,prior[j])
    for(let j=66;j>=0;j--)c.lineTo(2*j-66,next[j])
    const swap=next;next=prior;prior=swap
    c.fillStyle=g
    c.fill()
    c.strokeStyle=g
    c.lineWidth=.11
    c.stroke()
  }
  for(let i=1;i<=14;i++){
    const x=8.71*(i-7.5)+3*sin(a+i)
    const r=.5+1.72*(.5+.5*sin(i*2.9+a))
    droplet(inks,x,(i%2?-1:1)*(7+2.75*cos(a+i)),r)
  }
  glow(c,0,1.5,10,night,.97,.66)
  droplet(inks,0,0,5.53+.37*k)
}
