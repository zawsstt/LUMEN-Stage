import { type Brush, glow, noise, pin, smooth, tau } from './ink.ts'
import { surface, context } from './kinetic-mesh.ts'

const {sin,cos,sqrt,abs,min,max,floor}=Math
const lengths=[11,12,13]
type Joint={x:number;y:number;z:number;xx:number;xy:number;xz:number;yx:number;yy:number;yz:number}
export type V={x:number;y:number;z:number;u:number;v:number;light:number}
export const vertex=():V=>({x:0,y:0,z:0,u:0,v:0,light:0})
const grid=Array.from({length:5*24},vertex)

export function phoenixPose(t:number,pulse:number){
  const a=(pin(t)-.5)*tau
  const lift=sin(2.23*a)*.77+.23*sin(3.71*a)
  const fold=.68*sin(.61*a)**2+.32*sin(1.43*a)**2
  const heave=.47*lift+.17*sin(1.21*a)
  const ease=smooth(abs(a)*1.74)
  const bones:Joint[]=[]
  // Apply the roll at the shoulder so the projected feathers can be
  // composited on the pixel grid without another resampling pass.
  const angle=.014*sin(1.28*a),cr=cos(angle),sr=sin(angle)
  let x=1.26*cr-3.28*sr,y=1.26*sr+3.28*cr,z=-1.69
  for(let i=0;i<3;i++){
    const wave=sin(2.23*a-.43*i)
    const flap=angle+ease*(.16*lift+.058*wave+.024*pulse*lift)
    const sweep=(.23+.195*i)*fold
    const pitch=.12+.19*sin(a*1.53+.37*i)
    const ca=cos(flap),sa=sin(flap),cb=cos(sweep),sb=sin(sweep),cp=cos(pitch),sp=sin(pitch)
    const xx=ca*cb,xy=sa*cb,xz=-sb
    const yx=ca*sb*sp-sa*cp,yy=sa*sb*sp+ca*cp,yz=cb*sp
    bones.push({x,y,z,xx,xy,xz,yx,yy,yz})
    x+=xx*lengths[i]
    y+=xy*lengths[i]
    z+=xz*lengths[i]
  }
  return {bones,a,heave,lift,fold,pulse}
}
type Pose=ReturnType<typeof phoenixPose>

// Three engraved enamel finishes and a burnished gold leading edge.
// X follows the shaft, Y crosses the two vanes. A split down the rachis
// and curved parallel barbs are stored in the albedo, not drawn per frame.
const inks=[
  [0x240811,0x630b0d,0xc51d0d,0xff5515,0xffba47],
  [0x100b16,0x30101a,0x6c0e0f,0xca240c,0xff8126],
  [0x160710,0x471522,0x99220c,0xe05216,0xffb747],
  [0x36100b,0x884310,0xe59a2a,0xffde76,0xfffedb]
]
const tw=128,th=32,layerSize=tw*th*4
let enamel:Uint32Array|undefined
function texture(){
  if(enamel)return
  // Quantize the highlights once in the canvas's native RGBA byte order.
  const colors=new Uint8ClampedArray(layerSize*32*4)
  enamel=new Uint32Array(colors.buffer)
  for(let layer=0,k=0;layer<inks.length;layer++){
    for(let j=0;j<th;j++)for(let i=0;i<tw;i++,k+=4){
      const u=i/(tw-1),v=2*j/(th-1)-1,d=abs(v)
      const barb=tau*(u*29-3.7*d+1.6*d*d+.32*sin(u*7+v))
      const pattern=.048*sin(barb)+.026*sin(barb*2.63)+.046*(noise(j*tw+i)-.5)
      const edge=d>.935||i>122||(d>.866&&layer===2)
      const ridge=d<.047
      const palette=inks[edge||ridge?3:layer]
      const f=edge?.69+.21*sin(12*u+v)+pattern:ridge?.54+.18*cos(8*u):
        .21+.26*u+.24*sin(d*2.9)+.14*v+pattern-.108*cos(u*8)
      const s=pin(f)*4,index=min(3,floor(s)),w=s-index
      const a=palette[index],b=palette[index+1]
      const r=(a>>16)*(1-w)+(b>>16)*w
      const g=((a>>8)&255)*(1-w)+((b>>8)&255)*w
      const b0=(a&255)*(1-w)+(b&255)*w
      for(let m=0;m<32;m++){
        const l=.18+m*.045,off=k+m*layerSize*4
        const shine=max(0,l-.92)*(edge||ridge?253:layer===3?141:67)
        colors[off]=r*l+shine
        colors[off+1]=g*l+shine*.9
        colors[off+2]=b0*l+shine*.65
        colors[off+3]=255
      }
    }
  }
}

let canvas:ReturnType<typeof surface>,ctx:Brush,image:ImageData,depth:Float32Array
let badge:ReturnType<typeof surface>,face:Brush
let density=0,width=0,height=0,rgba:Uint32Array,top=0,bottom=0
function prepare(res:number){
  if(res!==density){
    density=res
    width=64*res
    height=48*res
    canvas=surface(width,height)
    ctx=context(canvas)
    badge=surface(14*res,32*res)
    face=context(badge)
    image=ctx.createImageData(width,height)
    depth=new Float32Array(width*height)
    rgba=new Uint32Array(image.data.buffer)
    texture()
  }
  top=height
  bottom=0
  depth.fill(-1000)
  rgba.fill(0)
}

let plate:ImageData
function triangle(a:V,b:V,d:V,offset:number){
  if(a.y>b.y){const swap=a;a=b;b=swap}
  if(b.y>d.y){const swap=b;b=d;d=swap}
  if(a.y>b.y){const swap=a;a=b;b=swap}
  const x=b.x-a.x,y=b.y-a.y,m=d.x-a.x,n=d.y-a.y,det=x*n-y*m
  if(abs(det)<.001)return
  const dx=n/det,dy=-m/det,ex=-y/det,ey=x/det
  const y0=max(0,Math.ceil(a.y-.50001)),y1=min(height-1,floor(d.y-.49999))
  const ad=m/n,ab=y?x/y:0,bd=n!==y?(m-x)/(n-y):0
  const src=enamel!,du=(b.u-a.u)*dx+(d.u-a.u)*ex,dv=(b.v-a.v)*dx+(d.v-a.v)*ex
  const dl=(b.light-a.light)*dx+(d.light-a.light)*ex,dz=(b.z-a.z)*dx+(d.z-a.z)*ex
  for(let j=y0;j<=y1;j++){
    const h=j+.5-a.y,l=a.x+h*ad,r=h<y?a.x+h*ab:b.x+(h-y)*bd
    const x0=max(0,Math.ceil(min(l,r)-.50001)),x1=min(width-1,floor(max(l,r)-.49999))
    const u=(x0+.5-a.x)*dx+h*dy,v=(x0+.5-a.x)*ex+h*ey,w=1-u-v
    let tx=w*a.u+u*b.u+v*d.u+.5,ty=w*a.v+u*b.v+v*d.v+.5
    let z=a.z*w+b.z*u+d.z*v,light=w*a.light+u*b.light+v*d.light+.5
    if(offset<0){
      // Bilinear filtering preserves the fine gold mask and alpha fringe
      // as the sculpted head turns through a fraction of a screen pixel.
      const input=plate.data,out=image.data,stride=plate.width*4
      for(let i=x0,k=j*width+x0;i<=x1;i++,k++,tx+=du,ty+=dv,z+=dz,light+=dl){
        if(z<depth[k])continue
        const ix=tx|0,iy=ty|0,src0=iy*stride+ix*4,src1=src0+stride
        const f=tx-ix,g=ty-iy,dst=k*4
        for(let q=0;q<4;q++){
          const p0=input[src0+q]*(1-f)+input[src0+4+q]*f,p1=input[src1+q]*(1-f)+input[src1+4+q]*f
          out[dst+q]=(p0*(1-g)+p1*g)*(q===3?1:light-.5)
        }
        depth[k]=z
      }
      continue
    }
    for(let i=x0,k=j*width+x0;i<=x1;i++,k++,tx+=du,ty+=dv,z+=dz,light+=dl){
      if(z<depth[k])continue
      depth[k]=z
      rgba[k]=src[offset+(ty|0)*tw+(tx|0)+(light|0)*layerSize]
    }
  }
}

function blade(pose:Pose,sx:number,sy:number,tx:number,ty:number,bow:number,radius:number,
               tier:number,finish:number,seed:number){
  const {bones,a,lift,fold,pulse}=pose
  const bone=sx<11?0:sx<23?1:2,m=bones[bone]
  const start=sx-(bone===0?0:bone===1?11:23)
  const ox=m.x+start*m.xx+sy*m.yx,oy=m.y+start*m.xy+sy*m.yy,oz=m.z+start*m.xz+sy*m.yz
  const sway=.17*sin(3.13*a-.089*sx+seed*.61)
  const dx=(tx-sx)*(1-.1*fold),dy=ty-sy+lift*radius*.43
  const len=sqrt(dx*dx+dy*dy),nx=-dy/len,ny=dx/len
  const count=density<=6?(tier<1?12:tier<2?9:6):(tier<1?16:tier<2?11:8)
  const gleam=.48*sin(a*1.63-.15*sx+seed*.334)
  const twist=.42*cos(seed*2.6)+.21*lift+.19*fold
  for(let i=0;i<=count;i++){
    const u=i/count,fan=sin(u*Math.PI)
    const bend=bow*fan+sway*radius*u*u
    const x=dx*u+nx*bend,y=dy*u+ny*bend
    const z=1.79*tier+.47*sin(seed*.4)+.47*fan+.33*radius*gleam*u
    const span=radius*fan**.63*(1.09-.27*u)
    const roll=twist+.31*sin(u*3.95+seed*.71)
    const cp=cos(roll),sp=sin(roll)
    const sideLight=.23*cos(u*6.3+.29*seed-.87*a)+gleam*.31
    for(let j=0;j<5;j++){
      const v=.5*j-1,k=span*v*cp
      const vx=x+nx*k,vy=y+ny*k
      const h=span*(.22*(1-v*v)+v*sp)
      const depth=oz+vx*m.xz+vy*m.yz+z+h
      const factor=density*146/(146-depth)
      const p=grid[i*5+j]
      p.x=(ox+vx*m.xx+vy*m.yx)*factor
      p.y=(28+pose.heave)*density+(oy+vx*m.xy+vy*m.yy)*factor
      top=min(top,p.y)
      bottom=max(bottom,p.y)
      p.z=depth
      p.u=(tw-1)*u
      p.v=(th-1)*j*.25
      // A transverse roll turns the bevel towards or away from the sun.
      const n=sp-.45*v
      const spec=pin(1-2.37*(n+sideLight)**2),fourth=(spec*spec)**2
      const energy=.35+.27*u+.167*ny-.064*fold+sideLight*.49+
        fourth*fourth*(.33+.094*pulse)+.117*abs(v)
      p.light=31*pin((energy-.18)/1.395)
    }
  }
  const offset=finish*tw*th
  for(let i=0;i<count;i++)for(let j=0;j<4;j++){
    const k=i*5+j
    triangle(grid[k],grid[k+1],grid[k+5],offset)
    triangle(grid[k+5],grid[k+1],grid[k+6],offset)
  }
  return grid[count*5+2]
}

// Reuse the cleared left strip of the same buffer for the relief mesh.
export function relief(c:Brush,source:ImageData,grid:V[],cols:number,active:number[]){
  const w=14*density,h=32*density
  plate=source
  for(let i=0;i<h*width;i+=width){
    depth.fill(-1000,i,i+w+1)
    rgba.fill(0,i,i+w+1)
  }
  for(const p of grid){
    p.x=density*(p.x+7)
    p.y=density*(p.y+10)
  }
  for(const k of active){
    triangle(grid[k],grid[k+1],grid[k+cols+1],-1)
    triangle(grid[k+cols+1],grid[k+1],grid[k+cols+2],-1)
  }
  face.putImageData(image,0,0,0,0,w,h)
  c.drawImage(badge,-7,-10,14,32)
}

const tips=Array.from({length:13},()=>({x:0,y:0}))
function fire(c:Brush,pose:Pose,side:number){
  c.globalCompositeOperation='lighter'
  for(let i=0;i<tips.length;i++){
    const {x,y}=tips[i],a=pose.a*2.43+side*.28+i*1.19
    const gleam=pin(.48+.51*sin(a))**4
    if(gleam>.045)glow(c,x,y,1.04+.92*gleam,'#ff8427',gleam*(.61+.26*pose.pulse))
    if(i%2===0){
      const heat=c.createLinearGradient(x,y,x+8,y-.7)
      heat.addColorStop(0,'#ffbd5aba')
      heat.addColorStop(1,'#ff5e0000')
      c.strokeStyle=heat
      c.lineWidth=.052
      c.beginPath()
      c.moveTo(x,y)
      c.bezierCurveTo(x+2,y+.34*sin(a),x+6,y-1.2*cos(a),x+11,y-3+sin(a))
      c.stroke()
    }
  }
}
const crest=(x:number)=>.85-9.48*sin(Math.PI*(x-.6)/49)-.86*sin(x*.35)
export function plumage(c:Brush,pose:Pose){
  prepare(c.canvas.width>=1400?12:c.canvas.width>=1000?9:6)
  // Draw front to back so the depth buffer rejects hidden texels first.
  // Swept filoplumes rise above the wrist and fold back into the mantle.
  for(let i=0;i<6;i++){
    const x=3.1+i*4.22,y=crest(x)-1.62
    blade(pose,x,y,x+10.72+i*.76,crest(x+6)-1.3+i*.38,-.96,.76+.33*sin(i),3.64,i%2?3:0,126+i)
  }
  // Graduated rows of coverts overlap the quill sockets and leading edge.
  for(let tier=3;tier>=1;tier--){
    const n=15+tier
    for(let i=0;i<n;i++){
      const f=i/(n-1),x=.62+(30.6-2*tier)*f
      const h=crest(x)-.62*tier
      const dx=(9.31-.86*tier+10.3*f)*(1.24-.27*tier)
      const dy=(10.56-2.36*tier)*(1.23-.46*f)+.61*sin(6.3*f)
      const finish=tier===3?(i%3===1?3:2):tier===2?(i%5===0?3:1):i%4===1?2:0
      blade(pose,x,h,x+dx,h+dy,1.92-.61*tier,2.45-.38*tier,tier,finish,38+tier*17+i)
    }
  }
  // Secondaries attach to the forearm and close the gap at the shoulder.
  for(let i=0;i<11;i++){
    const f=i/10,x=.81+21.3*f
    blade(pose,x,crest(x)+.8,5.6+26.4*f,7.64+2.7*sin(f*2.21),
      1.43-3.21*f,2.23+.68*f,.38,i%4===1?1:0,20+i)
  }
  // Fan of long primaries on the hand. The tips flex with the wrist.
  for(let i=0;i<13;i++){
    const f=i/12,x=22.24+12.1*f
    const tip=blade(pose,x,crest(x)+1.9,30.7+31.07*sin(1.47*f),
      10.3-19.93*f-5.94*f**6,3.3*f-2.2*(1-f),3.41-.78*f,0,i===12?3:i%3===1?1:0,i)
    tips[i].x=tip.x/density
    tips[i].y=tip.y/density-28
  }
  // Crop the upload to this wing stroke. Clear a guard row on both
  // sides to avoid sampling a previous pose during display scaling.
  const first=max(0,floor(top)-2),last=min(height,Math.ceil(bottom)+2)
  ctx.putImageData(image,0,0,0,first,width,last-first)
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    c.drawImage(canvas,0,first,width,last-first,0,first/density-28,64,(last-first)/density)
    fire(c,pose,side)
    c.restore()
  }
}
