import { dot, fraction, glow, line, shape, smooth, tau, tint } from './ink.ts'
import { ramp, sides, triangle, trim, type Inks, type Point } from './motifsInk.ts'

const {sin,cos,abs,min}=Math

// Hanging and standing towers share a single vanishing point. Each roof
// slides towards the opposite bank as the travelling wave reaches it.
export function city({c,a,k,night,dim,main,ice,warm,glint}:Inks){
  glow(c,0,0,72,warm,.5,.2)
  for(const side of sides){
    for(const up of sides){
      c.save()
      c.scale(side,up)
      for(let i=0;i<10;i++){
        const x=6+i*6.13
        const phase=a*2-i*.85+up*1.68
        const arrive=(.5+.5*cos(phase))**2
        const y=2.2+6*(1-arrive)-1.38*k*arrive
        const d=min(3.06,x*.36),w=3.86
        const f=1-d/x
        const roof=tint(main,glint,.12+.65*arrive)
        const steel=tint(dim,main,.42)
        shape(c,ramp(c,x-d,0,x,0,night,steel,dim),x-d,f*y,x,y,x,29,x-d,29)
        shape(c,ramp(c,x,y,x-d,y+2,roof,dim,main),x-d,f*y,x-d+f*w,f*y,x+w,y,x,y)
        shape(c,ramp(c,x,y,x,24,steel,dim,night,dim),x,y,x+w,y,x+w,29,x,29)
        line(c,roof,.15,x-d,f*y,x,y,x+w,y)
        line(c,glint,.13,x+w,y,x+w,y+3+6*arrive)
        for(let j=0;j<4;j++){
          const v=y+1.57+j*1.24
          line(c,night,.51,x+.65,v,x+3.36,v)
          line(c,j===0?roof:main+'ad',.18,x+.66,v,x+1.2+arrive*2.03,v)
          line(c,warm+'a4',.16,x-d,f*v,x-.44,v)
        }
        const beam=i%3?main:warm
        line(c,beam,.35,x+.8,y+7.44,x+.8,y+11.55+arrive*8)
        line(c,roof,.17,x+1.53,y+7.44,x+1.53,y+9+arrive*8)
      }
      c.restore()
    }
  }
  const gate=2.26+.64*k+.55*sin(a)
  for(const side of sides){
    c.save()
    c.scale(side,1)
    shape(c,ramp(c,gate,0,7,0,glint,main,night,dim),gate,-5,7,-12,7,12,gate,5)
    line(c,ice,.21,7,-12,gate,-5,gate,5,7,12)
    c.restore()
  }
  c.fillStyle=ramp(c,-gate,0,gate,0,warm,night,warm,glint,main)
  c.fillRect(-gate,-5,2*gate,10)
  glow(c,0,0,6,warm,.65,2.88)
  glow(c,0,0,36,glint,.57,.054)
}

// Build consecutive sections of a twisting heptagonal bore. Spacing grows
// exponentially towards the viewer, with grazing reflections on the walls.
export function tunnel({c,a,k,night,dim,main,ice,warm,glint}:Inks){
  const count=7,steps=c.canvas.width<1000?10:13
  let prev:Point[]=[]
  for(let i=0;i<=steps;i++){
    const z=i/steps,depth=3.12*23**z
    const theta=z*1.62+.44*sin(a-z*4)+.12*k
    const ring:Point[]=[]
    for(let j=0;j<count;j++){
      const u=j*tau/count+theta
      ring.push([1.46*depth*cos(u)+.87*sin(a),depth*sin(u)+.54*cos(a)])
    }
    if(i){
      const load=(.5+.5*sin(17.55*z-a*2))**3
      for(let j=0;j<count;j++){
        const m=(j+1)%count
        const x=prev[j],y=prev[m],u=ring[j],v=ring[m]
        const key=(.5+.5*sin(theta+j*tau/count+a))**2
        const base=tint(night,j%3?main:warm,.18+.49*key+.22*load)
        const bevel=tint(base,ice,.23+.45*load)
        const g=ramp(c,...x,...v,dim,base,night)
        triangle(c,g,x,y,v)
        triangle(c,ramp(c,...x,...u,night,base,bevel),x,u,v)
        trim(c,bevel,.14+.28*z,x,u)
        trim(c,night,.19+.88*z,u,v)
        if((j+i)%3!==1)trim(c,j%2?warm:main,.08+z*(.22+.18*k),u,v)
        const edge:Point=[.75*x[0]+.25*u[0],.75*x[1]+.25*u[1]]
        trim(c,tint(base,glint,.13+.68*load),.12+.45*load*z,x,edge)
      }
    }
    prev=ring
  }
  glow(c,.87*sin(a),.54*cos(a),7,main,.68)
  glow(c,.87*sin(a),.54*cos(a),2.96,warm,.89)
}

// Illuminated lane dividers are spaced uniformly along the road in world
// space. Perspective makes their speed and width increase near the audience.
export function speedway({c,a,k,night,dim,main,ice,warm,glint}:Inks){
  const gold=tint(warm,glint,.4),cyber='#2659c7'
  c.fillStyle=ramp(c,0,-28,0,3,night,dim,main,warm)
  c.fillRect(-64,-28,128,32)
  glow(c,0,-3,25,warm,.73)
  const sun=6.16+.49*k
  c.save()
  c.beginPath()
  c.arc(0,-2.8,sun,0,tau)
  c.clip()
  c.fillStyle=ramp(c,0,-9,0,3,glint,gold,main)
  c.fillRect(-7,-10,14,14)
  c.fillStyle=dim
  for(let j=0;j<7;j++)c.fillRect(-7,-3.2+j*.95,14,.08+.06*j)
  c.restore()
  for(const side of sides){
    c.save()
    c.scale(side,1)
    for(let j=0;j<3;j++){
      let y=2
      for(let i=1;i<=14;i++){
        const x=i*5.2
        const h=1.8-min(1,x/19)*((7-1.55*j)*(1+.75*sin(2.8*i-3*j+side*.31))+.71*cos(a+i))
        const g=ramp(c,0,h,0,2,j===0?main:cyber,dim,night)
        shape(c,g,x-5.2,y,x,h,x,2,x-5.2,2)
        triangle(c,night+'8b',[x,h],[x,2],[x-3.44,2])
        line(c,j===2?warm:ice+'86',.13,x-5.2,y,x,h)
        y=h
      }
    }
    c.restore()
  }
  c.fillStyle=ramp(c,0,2,0,20,dim,night,'#101535')
  c.fillRect(-64,2,128,18)
  glow(c,0,2,51,main,.62,.082)
  for(const side of sides){
    c.save()
    c.scale(side,1)
    for(let i=1;i<11;i++){
      const x=i*10.6
      line(c,i%4?cyber:main,i%4?.13:.54,0,2,x,21)
    }
    for(let j=0;j<16;j++){
      const life=(j+fraction(3*a/tau))/16
      c.save()
      c.globalAlpha*=smooth(life*32)*smooth((1-life)*22)
      const s=.024+1.17*life**3
      const x=61*s,y=2+17*s
      line(c,main+'ac',.13,0,y,64,y)
      shape(c,ramp(c,0,y-2*s,0,y+2*s,warm,main,dim),x*.54,y,x*.91,y-2.2*s,x,y-1.65*s,x*.57,y+1.27*s)
      line(c,gold,.08+s*.24,x*.54,y,x*.91,y-2.2*s)
      const height=s*(15.5+3*k)
      shape(c,night,x-2.65*s,y,x-2.14*s,y-height,x,y-height*1.27,x,y)
      line(c,ice,.1+s*.3,x-2.65*s,y,x-2.14*s,y-height,x,y-height*1.27)
      line(c,main,.12+s*.56,x,y+.72,x,y+height*.44)
      glow(c,x,y-height*1.27,4.2*s,warm,.55)
      c.restore()
    }
    c.restore()
  }
}

type Vertex={x:number;y:number;z:number;p:Point}
function jewel({c,night,main,warm,ice,glint}:Inks,x:number,y:number,size:number,turn:number,lean:number){
  const yaw=sin(turn),pitch=.28*cos(turn),r=cos(turn)
  const h=cos(lean),v=sin(lean),s=sin(pitch),b=cos(pitch)
  function vertex(X:number,Y:number,Z:number):Vertex{
    const u=X*r-Z*yaw,w=X*yaw+Z*r
    const height=Y*b-w*s,z=Y*s+w*b
    const f=size*6/(6-z)
    const px=u*h-height*v,py=u*v+height*h
    return {x:px,y:py,z,p:[x+px*f,y+py*f]}
  }
  function face(A:Vertex,B:Vertex,C:Vertex,rose:boolean){
    const u=B.x-A.x,v=B.y-A.y,w=B.z-A.z
    const i=C.x-A.x,j=C.y-A.y,k=C.z-A.z
    const nx=v*k-w*j,ny=w*i-u*k,nz=u*j-v*i
    // Projected winding accounts for the perspective at the silhouette.
    if((B.p[0]-A.p[0])*(C.p[1]-A.p[1])<=(B.p[1]-A.p[1])*(C.p[0]-A.p[0]))return
    const n=Math.hypot(nx,ny,nz)
    const light=.5+.5*(-.68*nx-.52*ny+.51*nz)/n
    const material=rose?warm:main
    const body=tint(night,material,.18+.82*light**2)
    const peak=tint(body,rose?glint:ice,.3+.68*light**8)
    triangle(c,ramp(c,...A.p,...C.p,peak,body,night,body,peak),A.p,B.p,C.p)
    trim(c,peak,.12,A.p,B.p)
    trim(c,ice+'88',.08,A.p,C.p)
  }
  const top=vertex(0,-1,0),base=vertex(0,1,0)
  const row=(j:number,dy:number)=>{
    const theta=(j+dy)*tau/7
    return vertex(.57*sin(theta),dy,.57*cos(theta))
  }
  let A=row(0,-.23),C=row(0,.18)
  for(let i=1;i<=7;i++){
    const B=row(i,-.23),D=row(i,.18)
    face(top,B,A,false)
    face(A,B,C,true)
    face(C,B,D,false)
    face(base,C,D,true)
    A=B;C=D
  }
}

export function crystals(inks:Inks){
  const {c,a,k,main,warm,ice}=inks
  for(let i=-4;i<=4;i++){
    const phase=a-abs(i)*.86
    const x=i*15.45,y=i?2.6*sin(phase):0
    const size=(i?i%2?7.3:11.4:9.8)+1.1*cos(phase)+k*.88
    const tilt=(i>0?1:-1)*.38*sin(phase+.8)
    glow(c,x,y,size*1.18,i%2?warm:main,.49,1.87)
    glow(c,x,y,size*.38,ice,.43,4.35)
    jewel(inks,x,y,size,phase,tilt)
    for(const up of sides){
      const tx=x+up*(size+1.55)*sin(tilt),ty=y-up*(size+1.55)*cos(tilt)
      dot(c,tx,ty,.32,ice)
      line(c,main,.1,tx,ty,tx+sin(tilt)*up*8,ty-up*8)
    }
  }
}
