import { dot,fraction,glow,line,noise,pin,shape,smooth,tau,tint,type Brush,type Palette } from './ink.ts'
import { plates } from './plates.ts'
import { spacecraft } from './elementsShip.ts'

const {cos,sin,hypot,PI}=Math
type V=[number,number,number]
// Two staggered belts and their poles give the shell a closed shared hull.
const hull:V[]=[[0,-1,0]]
const facets:V[]=[]
for(let i=0;i<10;i++){
  const a=(i+(i<5?0:.5))*tau/5
  hull.push([.894*cos(a),i<5?-.447:.447,.894*sin(a)])
}
hull.push([0,1,0])
for(let i=1;i<=5;i++){
  const n=i%5+1
  facets.push([0,i,n],[i,i+5,n],[n,i+5,n+5],[11,n+5,i+5])
}

function spin(angle:number,tilt:number){
  const a=cos(angle),b=sin(angle),d=cos(tilt),e=sin(tilt)
  return ([x,y,z]:V):V=>{
    const u=z*a-x*b
    return [x*a+z*b,y*d-u*e,y*e+u*d]
  }
}

// Texture only the larger facets. Map a small patch of mineral grain from
// the plates into the triangle just drawn, so it turns with that surface.
function grain(c:Brush,a:number[],b:number[],d:number[],hot:boolean,id:number){
  const atlas=hot?plates.zenith:plates.tempest
  if(!atlas?.naturalWidth)return
  const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-a[0],v=d[1]-a[1]
  if(Math.abs(x*v-y*u)<.35)return
  c.save();c.clip()
  c.transform(x,y,u,v,a[0],a[1])
  c.globalAlpha=hot?.62:.48
  const tx=(hot?8:69)+56*noise(id+35),ty=(hot?325:198)+47*noise(id+25)
  c.drawImage(atlas,tx,ty,106,93,0,0,1,1)
  c.restore()
}

// Irregular rock fragments in both environments. The key light comes from
// the spiral galaxy for cold rocks and the open vent for molten fragments.
function rock(c:Brush,x:number,y:number,r:number,time:number,hot:boolean){
  const rotate=spin(time,time*.58)
  const points=hull.map((v,j)=>{
    const [u,w,z]=rotate(v)
    const k=(.63+.5*noise(j+39))*r/(1-.18*z)
    return [x+u*k,y+w*k*.86,z]
  })
  for(const [i,j,k] of facets){
    const a=points[i],b=points[j],d=points[k]
    if(a[2]+b[2]+d[2]<-.24)continue
    const h=(a[0]+b[0]+d[0])/3-x,v=(a[1]+b[1]+d[1])/3-y
    const light=pin(.14+(hot?v*.7-Math.sign(x)*h*.54:-v*.63-h*.6)/r)
    const ink=hot?tint('#130e17','#f24c17',light**2):tint('#0a0d1b','#c0cdda',light**1.5)
    shape(c,ink,a[0],a[1],b[0],b[1],d[0],d[1])
    if(r>1.4)grain(c,a,b,d,hot,i+j+k)
    if(light>.66)line(c,hot?'#ff9d42':'#e4efffa8',.048*r,a[0],a[1],d[0],d[1])
  }
}

function plasma(c:Brush,t:number,pulse:number,opening:number){
  const a=t*tau,r=2.8+opening*.53+.19*pulse
  c.save()
  c.globalCompositeOperation='lighter'
  glow(c,0,0,13,'#f54b09',.44+.17*opening)
  glow(c,0,0,5.5,'#ff9007',.77)
  const color=c.createRadialGradient(-.4,-.5,.4,0,0,r)
  color.addColorStop(0,'#fffbc1')
  color.addColorStop(.58,'#ffbb35')
  color.addColorStop(1,'#f95107')
  const edge:number[]=[]
  for(let j=0;j<70;j++){
    const u=tau*j/70,d=r*(1+.08*sin(u*6-a)+.048*sin(13*u+4*a)+.027*cos(17*u-3*a))
    edge.push(d*cos(u),d*sin(u))
  }
  c.globalCompositeOperation='source-over'
  shape(c,color,...edge)
  c.restore()
  // Curled filaments rise along the limb. Parts facing away pass behind
  // the incandescent interior rather than drawing another luminous ring.
  for(let i=0;i<48;i++){
    const angle=i*2.399+a*.77
    const h=sin(i*77+a*2),k=.7+.28*h
    const x=r*cos(angle)*k,y=r*sin(angle)*k
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo(x*1.69-y*.23,y*1.8+x*.36,x*.84-y*.31,y*.84+x*.31)
    c.strokeStyle=i%3?'#ff861692':'#fff399dd'
    c.lineWidth=.032+.13*noise(i+16)
    c.stroke()
  }
}

function shell(c:Brush,t:number,pulse:number){
  const a=t*tau,opening=smooth((t-.11)/.37)*(1-smooth((t-.63)/.32))
  const rotate=spin(a*.33,.31+.21*sin(a+.11))
  const nodes=hull.map(rotate)
  const faces=facets.map(([i,j,k],n)=>{
    const A=nodes[i],B=nodes[j],D=nodes[k]
    const x=(A[0]+B[0]+D[0])/3,y=(A[1]+B[1]+D[1])/3,z=(A[2]+B[2]+D[2])/3
    const radius=hypot(x,y)
    const drift=opening*(2.3+3.6*noise(n+21))/(.16+radius)
    const sx=x*drift-y*opening,sy=y*drift+x*opening
    const angle=opening*(noise(n+11)-.5)*2.6
    const f=5.42/(1-z*.21)
    const points=[A,B,D].map(([u,v,w])=>{
      const k=5.42/(1-w*.21)
      const dx=u*k-x*f,dy=v*k-y*f
      return [x*f+sx+(dx*cos(angle)-dy*sin(angle))*.96,y*f+sy+(dy*cos(angle)+dx*sin(angle))*.96]
    })
    return {points,x:x*f+sx,y:y*f+sy,z,n}
  }).sort((a,b)=>a.z-b.z)
  let core=false
  for(const {points,x,y,z,n} of faces){
    if(z>=0&&!core){plasma(c,t,pulse,opening);core=true}
    const cool=tint('#0a0914','#5e3840',.06+.64*noise(n+4))
    const side=tint('#581022','#ff7213',pin(.4+.46*cos(a+n)))
    const [u,v,w]=points
    for(let i=0;i<3;i++){
      const l=points[i],r=points[(i+1)%3]
      const ink=i===1?side:i===2?'#932111':'#3b1219'
      shape(c,ink,l[0],l[1],r[0],r[1],r[0]*.83,r[1]*.83,l[0]*.83,l[1]*.83)
      line(c,'#ffaf42',.084,l[0]*.83,l[1]*.83,r[0]*.83,r[1]*.83)
    }
    const shade=c.createLinearGradient(u[0],u[1],w[0],w[1])
    shade.addColorStop(0,'#25131d')
    shade.addColorStop(.27,cool)
    shade.addColorStop(.34,'#080711')
    shade.addColorStop(1,'#291419')
    shape(c,shade,u[0],u[1],v[0],v[1],w[0],w[1])
    grain(c,u,v,w,true,n)
    shape(c,'#77759643',u[0],u[1],v[0],v[1],x,y)
    line(c,'#ff6c1c',.095,u[0],u[1],v[0],v[1],w[0],w[1])
    line(c,'#ffef9bab',.053,u[0],u[1],v[0],v[1])
    const px=.65*x+.35*u[0],py=.65*y+.35*u[1]
    line(c,'#d95324c7',.065,u[0],u[1],px,py,x*.85+.15*w[0],y*.85+.15*w[1],x*.53+.47*v[0],y*.53+.47*v[1])
  }
}

export function forge(c:Brush,_p:Palette,t:number,pulse:number){
  const a=t*tau
  c.save()
  c.globalCompositeOperation='lighter'
  for(const side of [-1,1]){
    const x=side<0?-30.2:36.3
    glow(c,x,2.2,11,'#f54903',.33+.12*sin(a+side),1.39)
    for(let i=0;i<70;i++){
      const u=fraction(noise(i+28)+t*(2.3+1.24*noise(i+8)))
      const X=x+4*(noise(i+71)-.5)-u*side
      const y=-8+16*u*u
      c.globalAlpha=.51*sin(PI*u)
      line(c,'#ffcb5e',.046+.083*noise(i+2),X,y,X-.14*side,y+1.58*u)
    }
    c.globalAlpha=1
  }
  c.restore()
  for(let i=0;i<29;i++){
    const u=fraction(noise(i+91)+t*.86),s=i%2?1:-1
    const x=s*(5+48*noise(i+11)+6*u)
    const y=22-u*(1-u)*(70+76*noise(i+89))
    const r=.22+1.82*noise(i+58)**2
    rock(c,x,y,r,i+a*.53,true)
  }
  shell(c,t,pulse)
  c.save()
  c.globalCompositeOperation='lighter'
  for(let i=0;i<114;i++){
    const u=fraction(t*1.9+noise(i+46)),x=(noise(i+76)-.5)*(26+35*u),y=14-39*u+5*u*u
    c.globalAlpha=sin(PI*u)*.8
    line(c,'#ffb143',.03+noise(i+108)*.09,x,y,x-.023*x,y+.13+.45*noise(i+31))
  }
  c.restore()
}

export function relay(c:Brush,p:Palette,t:number,pulse:number){
  const a=t*tau
  c.save()
  c.globalCompositeOperation='lighter'
  glow(c,-29.1,-7.9,23,'#ffc3ae',.21+.075*sin(a),.31)
  glow(c,42,-2.1,11,'#3f9cff',.14+.07*pulse,.42)
  for(let i=0;i<96;i++){
    const x=fraction(noise(i+93)-t*.05)*128-64
    const y=-27+43*noise(i+339)
    c.globalAlpha=.35+.25*sin(i+a)
    dot(c,x,y,.036+noise(i+27)*.073,'#d3e3ff')
  }
  c.restore()
  for(let i=0;i<26;i++){
    const x=fraction(noise(i+121)-t*(.19+noise(i+113)*.29))*148-74
    const y=5*sin(x*.079-.7)+15*(noise(i+91)-.5)
    const r=.29+1.31*noise(i+53)**2
    rock(c,x,y,r,a*.35+i,false)
  }
  spacecraft(c,p,t,pulse)
  for(const side of [-1,1]){
    const u=t-.5
    const x=side*37-u*62
    const y=side*(1.8+u*16)
    rock(c,x,y,side>0?4:3.14,a*.42+side,false)
  }
}
