import { type Brush, smooth, noise } from './ink.ts'
import { plates } from './plates.ts'

const {sin,cos,sqrt,min,max,abs,floor,PI}=Math
const rings=116,sides=10,step=.78,texel=512
type Point={x:number,y:number,z:number,u:number,v:number,light:number,rim:number}
const vertex=():Point=>({x:0,y:0,z:0,u:0,v:0,light:0,rim:0})
const mesh=Array.from({length:(rings+1)*(sides+1)},vertex)
const spine=Array.from({length:rings+2},()=>({x:0,y:0,z:0,width:0}))
let albedo:Uint8ClampedArray|undefined
let sheet:Brush,buffer:ImageData,depth:Float32Array
let width=0,height=0

function prepare(res:number) {
  if(!plates.scales)return false
  if(!albedo){
    const tile=document.createElement('canvas')
    tile.width=tile.height=texel
    const c=tile.getContext('2d',{willReadFrequently:true})!
    c.drawImage(plates.scales,0,0,texel,texel)
    albedo=c.getImageData(0,0,texel,texel).data
  }
  if(width!==res*128){
    width=128*res
    height=24*res
    const canvas=document.createElement('canvas')
    canvas.width=width
    canvas.height=height
    sheet=canvas.getContext('2d')!
    buffer=sheet.createImageData(width,height)
    depth=new Float32Array(width*height)
  }
  return true
}

// Orthographic rasterizer for the moving, textured tube. Barycentric depth
// resolves folds, and interpolated 3D normals give the scales grazing light.
// The lighting renderer still uses only one texture for all 166 addresses.
function triangle(a:Point,b:Point,c:Point) {
  const x0=max(0,floor(min(a.x,b.x,c.x))),x1=min(width-1,floor(max(a.x,b.x,c.x)))
  const y0=max(0,floor(min(a.y,b.y,c.y))),y1=min(height-1,floor(max(a.y,b.y,c.y)))
  if(x1<x0||y1<y0)return
  const x=b.x-a.x,y=b.y-a.y,p=c.x-a.x,q=c.y-a.y
  const area=x*q-y*p
  if(abs(area)<.004)return
  const inv=1/area,dx=q*inv,dy=-p*inv,ex=-y*inv,ey=x*inv
  const tex=albedo!,dest=buffer.data
  for(let j=y0;j<=y1;j++){
    let r=(j+.5-a.y)*dy+(x0+.5-a.x)*dx
    let s=(j+.5-a.y)*ey+(x0+.5-a.x)*ex
    for(let i=x0,k=j*width+x0;i<=x1;i++,k++,r+=dx,s+=ex){
      const w=1-r-s
      if(r<-.0001||s<-.0001||w<-.0001)continue
      const z=a.z*w+b.z*r+c.z*s
      if(z<depth[k])continue
      depth[k]=z
      const u=(a.u*w+b.u*r+c.u*s)&511,v=(a.v*w+b.v*r+c.v*s)&511
      const src=(v*texel+u)*4,offset=k*4
      const l=a.light*w+b.light*r+c.light*s
      const g=a.rim*w+b.rim*r+c.rim*s
      dest[offset]=tex[src]*l+g*249
      dest[offset+1]=tex[src+1]*l+g*188
      dest[offset+2]=tex[src+2]*l+g*112
      dest[offset+3]=255
    }
  }
}

export function body(c:Brush,rootX:number,rootY:number,scale:number,phase:number,pulse:number){
  const res=c.canvas.width>=1400?12:7
  if(!prepare(res)||rootX< -69)return
  const t=phase*PI*2
  let x=rootX,y=rootY,z=0,length=0
  // Constant-length links carry a travelling yaw/pitch wave down the back.
  for(let i=0;i<spine.length;i++){
    const a=i*step
    const u=a*.21-t*2.08
    const target=3.43*sin(u)+1.16*sin(a*.113+t*1.6)
    const dz=step*.47*sin(a*.182-1.7*t)
    const join=smooth((a-2.6)/7)
    const collar=.48+.18*cos(a*.53)
    const dy=step*(join*max(-.79,min(.79,(target-y)*.37))+(1-join)*collar)
    const dx=sqrt(step**2-dy*dy-dz*dz)
    const link=spine[i]
    link.x=x;link.y=y;link.z=z
    link.width=(2.45+.18*cos(u*1.35)+.28*(1-join))*(.52+.48*scale)*(.014+.986*smooth((91-a)/50))
    x-=dx;y+=dy;z+=dz
    if(x< -69)break
    length=min(i,rings)
  }
  if(!length)return
  for(let i=0;i<=length;i++){
    const link=spine[i],prev=spine[max(0,i-1)],next=spine[i+1]
    const dx=prev.x-next.x,dy=prev.y-next.y,dz=prev.z-next.z
    const xy=Math.hypot(dx,dy),len=Math.hypot(xy,dz)
    const ax=-dy/xy,ay=dx/xy,bx=-ay*dz/len,by=ax*dz/len,bz=xy/len
    const roll=.38*sin(i*.11-t*1.5)
    const shine=.81+.18*cos(t*3+i*.27)+.12*pulse
    for(let j=0;j<=sides;j++){
      const a=(j/sides-.5)*PI*1.27
      const h=sin(a),v=cos(a)
      const nx=ax*h+bx*v,ny=ay*h+by*v,nz=bz*v
      const p=mesh[i*(sides+1)+j]
      p.x=(64+link.x+link.width*nx)*res
      p.y=(12+link.y+link.width*ny)*res
      p.z=link.z+link.width*nz
      const light=max(0,.23*nx-.74*ny+.61*nz)
      p.light=.32+1.16*light*shine
      p.rim=(.63*max(0,-ny)**10+.12*max(0,ny)**4+.21*light**16)*shine
      p.u=texel*(i*step*.087+roll*.017)
      p.v=texel*(1.5+(a+roll)*.204)
    }
  }
  // Overlapping locks along the dorsal seam. Each tip follows a point
  // further down the bending spine, with wind shear at the loose end.
  for(let i=length-1;i>=1;i--){
    const link=spine[i]
    if(link.x>71)continue
    const n=mesh[i*(sides+1)+1],r=link.width
    const x=n.x/res-64,y=n.y/res-12
    const hairs=mesh[min(length,i+4)*(sides+1)+1]
    const tx=hairs.x/res-64-(1.22+.63*noise(i))*r,ty=hairs.y/res-12-r*(.35+.42*noise(i+3)+.23*cos(t*3+i*.26))
    const cx=x+(tx-x)*.55,cy=(y+ty)*.5-.39*r
    const brush=c.createLinearGradient(x,y+.35*r,cx,cy)
    brush.addColorStop(0,'#152832');brush.addColorStop(.32,'#3a302d')
    brush.addColorStop(.67,'#725239');brush.addColorStop(.87,'#ceaa72')
    brush.addColorStop(1,i%3===0?'#fff4da':'#946639')
    c.beginPath()
    c.moveTo(x+.73*r,y+.32*r)
    c.bezierCurveTo(x-.25*r,y-r*.91,cx,cy+.79*r,tx,ty)
    c.bezierCurveTo(cx-.41*r,cy+.87*r,x-r,y+.16*r,x-.71*r,y+1.09*r)
    c.fillStyle=brush
    c.fill()
    c.beginPath()
    c.moveTo(x+.48*r,y+.49*r)
    c.bezierCurveTo(x-.24*r,y-.53*r,cx,cy+.61*r,tx,ty)
    c.strokeStyle=i%4?'#ffe4bdaa':'#fff5d3'
    c.lineWidth=.035+.042*noise(i+14)
    c.stroke()
  }
  buffer.data.fill(0)
  depth.fill(-Infinity)
  for(let i=0;i<length;i++){
    const first=i*(sides+1)
    for(let j=first;j<first+sides;j++){
      const k=j+sides+1
      triangle(mesh[j],mesh[k],mesh[j+1])
      triangle(mesh[k],mesh[k+1],mesh[j+1])
    }
  }
  sheet.putImageData(buffer,0,0)
  // Each rigid, foreshortened paw pivots from the same world-space
  // shoulder as the corresponding vertebra. The back leg is occluded.
  const limb=(index:number,reach:number,far:boolean)=>{
    if(!plates.claw||length<index)return
    const joint=spine[index],s=joint.width*reach
    c.save()
    c.translate(joint.x,joint.y+.06*joint.width)
    c.rotate((far?.34:-.23)+.25*sin(t*2-index*.15))
    if(far)c.globalAlpha=.78
    c.drawImage(plates.claw,-s*.12,-s*.19,s,s)
    c.restore()
  }
  limb(56,3.37,true)
  c.drawImage(sheet.canvas,-64,-12,128,24)
  limb(14,3.29,false)
}
