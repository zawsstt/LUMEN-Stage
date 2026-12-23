import { glow, pin, type Brush } from './ink.ts'
import { surface,context } from './kinetic-mesh.ts'
import { type phoenixPose, vertex, relief } from './phoenix-feathers.ts'
import { plates } from './plates.ts'

const {sin,cos,exp}=Math
const cols=26,rows=48
const grid=Array.from({length:(cols+1)*(rows+1)},vertex)
const active:number[]=[]
const shape=new Float32Array(grid.length)
let map:ImageData|undefined,original:HTMLImageElement|undefined
type Pose=ReturnType<typeof phoenixPose>

// Rounded keel, raised brow, hooked beak and crown. The material is
// registered to the central 512 pixels of the transparent 1024 x 1536 plate.
function height(x:number,y:number){
  return .29+1.94*exp(-x*x*.18-((y-6.55)**2)*.19)+
    1.72*exp(-x*x*1.14-((y-8.42)**2)*.57)+
    1.88*exp(-x*x*.19-((y-13.5)**2)*.076)+
    .91*exp(-x*x*.43-((y-3.3)**2)*.18)
}

function prepare(image:HTMLImageElement){
  if(original===image)return
  const tile=surface(180,540),c=context(tile)
  c.imageSmoothingQuality='high'
  c.drawImage(image,256,0,512,1536,0,0,180,540)
  map=c.getImageData(0,0,180,540)
  original=image
  // Ignore fully transparent facets, with a one-texel guard for filtering.
  active.length=0
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x0=Math.floor(i*(map.width-1)/cols),x1=Math.ceil((i+1)*(map.width-1)/cols)
    const y0=Math.floor(j*(map.height-1)/rows),y1=Math.ceil((j+1)*(map.height-1)/rows)
    let visible=false
    for(let y=y0;y<=y1&&!visible;y++)for(let x=x0;x<=x1;x++){
      if(map.data[4*(y*map.width+x)+3]){visible=true;break}
    }
    if(visible)active.push(j*(cols+1)+i)
  }
  for(let j=0,k=0;j<=rows;j++)for(let i=0;i<=cols;i++,k++){
    const u=i/cols,v=j/rows
    const p=grid[k]
    p.u=u*(map.width-1)-.5
    p.v=v*(map.height-1)-.5
    shape[k]=height(10.36*(u-.5),v*28.74)
  }
}

export function bust(c:Brush,pose:Pose){
  const {a,pulse}=pose
  const image=plates.vermillion
  if(!image?.naturalWidth){
    // Keep a glowing solar disc between the wings while the plate decodes.
    const sun=c.createRadialGradient(-1,-1.7,0,0,0,4.48)
    sun.addColorStop(0,'#fffcd2')
    sun.addColorStop(.65,'#ff931c')
    sun.addColorStop(1,'#c82d0c00')
    c.fillStyle=sun
    c.fillRect(-5,-5,10,10)
    return
  }
  prepare(image)
  const yaw=.153*sin(1.07*a),tilt=.048*cos(1.65*a),cy=cos(yaw),sy=sin(yaw),ct=cos(tilt),st=sin(tilt)
  for(let j=0,k=0;j<=rows;j++){
    const v=j/rows,tail=pin((v-.58)*2.38)
    const y=28.74*v-8.18-1.48*tail*tail
    for(let i=0;i<=cols;i++,k++){
      const p=grid[k],x=10.36*(i/cols-.5)
      const local=shape[k],z=cy*local-sy*x
      p.z=ct*z+st*y
      const scale=58/(58-p.z)
      p.x=(cy*x+sy*local+.79*tail*tail*sin(a*2.1-4.66*v))*scale
      p.y=(ct*y-st*z)*scale
      const nx=(shape[i?k-1:k]-shape[i<cols?k+1:k])*1.26
      const ny=(shape[j?k-cols-1:k]-shape[j<rows?k+cols+1:k])*.84
      const spec=pin(1-.62*(nx+.4+sy)**2-.74*(ny+.46-st)**2)
      p.light=1.13+.092*nx-.13*ny+spec**6*(.42+.13*pulse)
    }
  }
  relief(c,map!,grid,cols,active)
  c.save()
  c.globalCompositeOperation='lighter'
  for(const [x,y,r] of [[0,5.52,.65],[-1,7.42,.42],[1,7.42,.42],[0,14.27,.46]]){
    const h=height(x,y),z=cy*h-sy*x,k=58/(58-z)
    glow(c,(cy*x+sy*h)*k,(ct*(y-8.18)-st*z)*k,r,'#ff960b',.49+.33*pulse)
  }
  c.restore()
}
