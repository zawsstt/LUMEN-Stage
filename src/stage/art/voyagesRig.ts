import { type Brush, type Paint } from './ink.ts'

export type V={x:number;y:number;z:number}
export type Rig=(x:number,y:number,z:number)=>V
export const point=(x:number,y:number,z:number):V=>({x,y,z})
export const sides=[-1,1] as const

// Pan with the lead vehicle as it crosses the 13.6 m centre screen. The
// wings get a closer view, while a small drift keeps the centre shot alive.
export function tracking(t:number){
  const d=t*2-1
  const x=3*d+54*d**3+34*d**5
  return {x,wing:x*x/(x*x+144)}
}

// Positive Z faces the viewer. Vehicle and hull meshes are modelled in
// their own local X (forward), Y (down) and Z (starboard) coordinates.
export function rig(x:number,y:number,size:number,yaw:number,pitch:number,roll:number):Rig{
  const h=Math.sin(yaw),u=Math.cos(yaw),v=Math.cos(pitch),k=Math.sin(pitch)
  const r=Math.cos(roll),s=Math.sin(roll)
  return (X,Y,Z)=>{
    const x1=u*X-h*Z,z1=h*X+u*Z
    const y1=v*Y+k*z1,z=v*z1-k*Y
    const f=70*size/(70-size*z)
    return point(x+f*(r*x1-s*y1),y+f*(s*x1+r*y1),size*z)
  }
}

export function ramp(c:Brush,A:V,B:V,...colors:string[]){
  const g=c.createLinearGradient(A.x,A.y,B.x,B.y)
  for(let j=0;j<colors.length;j++)g.addColorStop(j/(colors.length-1),colors[j])
  return g
}
export function stroke(c:Brush,paint:Paint,width:number,...vertices:V[]){
  c.beginPath()
  for(const p of vertices)c.lineTo(p.x,p.y)
  c.strokeStyle=paint
  c.lineWidth=width
  c.stroke()
}
export function face(c:Brush,paint:Paint,...vertices:V[]){
  c.beginPath()
  for(const p of vertices)c.lineTo(p.x,p.y)
  c.closePath()
  c.fillStyle=paint
  c.fill()
}
export function visible(A:V,B:V,C:V,D:V){
  return (C.x-A.x)*(D.y-B.y)>(C.y-A.y)*(D.x-B.x)
}

// Sweep a bevelled cross-section through the stations of a coach, car or
// ship. Opposite faces share a material. The diagonals give the winding of
// a mildly twisted quad after projection, including points on the nose.
export type Station=[x:number,top:number,bottom:number,half:number]
export function shell(c:Brush,project:Rig,profile:Station[],paint:Paint[]){
  let prev:V[]=[]
  for(const [x,t,b,w] of profile){
    const h=b-t
    const row=[project(x,t,-w*.61),project(x,t,w*.61),project(x,t+.15*h,w),
      project(x,t+.62*h,w),project(x,t+.83*h,w*.9),project(x,b,w*.57),
      project(x,b,-w*.57),project(x,t+.83*h,-w*.9),project(x,t+.62*h,-w),project(x,t+.15*h,-w)]
    if(prev.length){
      for(let i=0;i<row.length;i++){
        const j=(i+1)%row.length
        if(visible(prev[i],row[i],row[j],prev[j])){
          face(c,paint[Math.min(i,10-i)],prev[i],row[i],row[j],prev[j])
          c.lineWidth=.055
          c.strokeStyle=c.fillStyle
          c.stroke()
        }
      }
    }else if(visible(row[0],row[2],row[5],row[8]))face(c,paint[4],...row)
    prev=row
  }
  if(!visible(prev[0],prev[2],prev[5],prev[8]))face(c,paint[3],...prev)
}
