import { type Brush, pin } from './ink.ts'

// A local depth buffer for a single subject. The full 128-unit wall stays
// on Canvas2D, including all glows, water, particles and distant silhouettes.
type Surface=OffscreenCanvas|HTMLCanvasElement
export function surface(w:number,h:number):Surface{
  if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w,h)
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  return canvas
}
// Offscreen and DOM contexts share the drawing primitives used here.
export const context=(canvas:Surface)=>canvas.getContext('2d',{willReadFrequently:true}) as Brush
export type Vertex={x:number;y:number;z:number;px:number;py:number;r:number;g:number;b:number;a:number}
type Place=(p:Vertex,u:number,v:number,i:number,j:number)=>void
type Shade=(p:Vertex,u:number,v:number,nx:number,ny:number,nz:number)=>void
const {min,max,floor,sqrt}=Math
const pool:Vertex[]=[]
const side=256
let canvas:Surface,ctx:Brush,buffer:ImageData,zBuffer:Float32Array
let half=0,res=0,edge=0,span=0

export function begin(c:Brush,radius:number,density=c.canvas.width/128){
  if(!canvas){
    canvas=surface(side,side)
    ctx=context(canvas)
    buffer=ctx.createImageData(side,side)
    zBuffer=new Float32Array(side*side)
  }
  span=radius
  half=min(side/2,max(16,Math.round(1.16*density*radius)))
  res=half/span
  edge=2*half
  buffer.data.fill(0,0,edge*side*4)
  zBuffer.fill(-1e5,0,edge*side)
}
export function finish(c:Brush){
  // A rotated, minified draw may sample beyond the current source rectangle.
  ctx.clearRect(0,0,side,side)
  ctx.putImageData(buffer,0,0,0,0,edge,edge)
  c.drawImage(canvas,0,0,edge,edge,-span,-span,span*2,span*2)
}
export const zoom=(z:number)=>32/(32-z)

function triangle(a:Vertex,b:Vertex,d:Vertex){
  const x=b.px-a.px,y=b.py-a.py,p=d.px-a.px,q=d.py-a.py
  const area=x*q-y*p
  if(area>-.001&&area<.001)return
  const x0=max(0,floor(min(a.px,b.px,d.px))),x1=min(edge-1,floor(max(a.px,b.px,d.px)))
  const y0=max(0,floor(min(a.py,b.py,d.py))),y1=min(edge-1,floor(max(a.py,b.py,d.py)))
  const dx=q/area,dy=-p/area,ex=-y/area,ey=x/area,data=buffer.data
  for(let j=y0;j<=y1;j++){
    let u=(x0+.5-a.px)*dx+(j+.5-a.py)*dy,v=(x0+.5-a.px)*ex+(j+.5-a.py)*ey
    for(let i=x0,k=j*side+i;i<=x1;i++,k++,u+=dx,v+=ex){
      const w=1-u-v
      if(w<-.00001||u<-.00001||v<-.00001)continue
      const z=w*a.z+u*b.z+v*d.z
      if(z<zBuffer[k])continue
      zBuffer[k]=z
      const n=k*4
      data[n]=w*a.r+u*b.r+v*d.r
      data[n+1]=w*a.g+u*b.g+v*d.g
      data[n+2]=w*a.b+u*b.b+v*d.b
      data[n+3]=w*a.a+u*b.a+v*d.a
    }
  }
}

// Signed two-sided normals follow the deformed surface, so the reflected
// light moves across an object even while the camera holds the same framing.
export function patch(cols:number,rows:number,place:Place,shade:Shade,wrap=false){
  const stride=cols+1,count=stride*(rows+1)
  while(pool.length<count)pool.push({x:0,y:0,z:0,px:0,py:0,r:0,g:0,b:0,a:255})
  for(let j=0,k=0;j<=rows;j++)for(let i=0;i<=cols;i++,k++){
    const p=pool[k]
    place(p,i/cols,j/rows,i,j)
    const f=zoom(p.z)*res
    p.px=half+p.x*f
    p.py=half+p.y*f
  }
  for(let j=0,k=0;j<=rows;j++)for(let i=0;i<=cols;i++,k++){
    const p=pool[k],l=pool[i?k-1:wrap?k+cols-1:k],r=pool[i<cols?k+1:wrap?k-cols+1:k]
    const b=pool[j?k-stride:k],d=pool[j<rows?k+stride:k]
    const x=r.x-l.x,y=r.y-l.y,z=r.z-l.z,dx=d.x-b.x,dy=d.y-b.y,dz=d.z-b.z
    const nx=y*dz-z*dy,ny=z*dx-x*dz,nz=x*dy-y*dx
    const f=(nz<0?-1:1)/sqrt(nx*nx+ny*ny+nz*nz+1e-12)
    p.a=255
    shade(p,i/cols,j/rows,nx*f,ny*f,nz*f)
    if(i&&j){
      triangle(pool[k-stride-1],pool[k-stride],p)
      triangle(pool[k-stride-1],pool[k-1],p)
    }
  }
}

// Interpolate packed RGB stops once at each vertex before rasterization.
export function ramp(p:Vertex,stops:number[],light:number){
  const v=pin(light)*(stops.length-1),i=min(floor(v),stops.length-2),d=v-i
  const a=stops[i],b=stops[i+1]
  p.r=(a>>16)*(1-d)+(b>>16)*d
  p.g=((a>>8)&255)*(1-d)+((b>>8)&255)*d
  p.b=(a&255)*(1-d)+(b&255)*d
}
export function gleam(p:Vertex,k:number,r=255,g=255,b=255){
  p.r+=r*k
  p.g+=g*k
  p.b+=b*k
}
