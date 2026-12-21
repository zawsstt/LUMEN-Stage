import { Color, Vector4, type Node } from 'three/webgpu'
import { uniform, vec3 } from 'three/tsl'

// Ground spots are four projected ellipses. Both axes, the crowd highlights
// and the visible shafts use the exact same world-space targets and shutters.
export function pools() {
  const lamps=Array.from({length:4},()=>({
    footprint:uniform(new Vector4(0,0,1,1)),
    color:uniform(new Color(0)),direction:uniform(new Vector4(0,1,0,0))
  }))
  return {
    set(i:number,x:number,z:number,r:number,dx:number,dy:number,dz:number,color:Color,gain:number) {
      const a=lamps[i], len=Math.hypot(dx,dz)||1
      a.footprint.value.set(x,z,1/r,Math.max(.25,Math.abs(dy)/Math.hypot(dx,dy,dz))/r)
      a.direction.value.set(dx/len,dz/len,dx/dy,dz/dy)
      a.color.value.copy(color).multiplyScalar(gain)
    },
    light(point:Node<'vec2'>,height=0) {
      let sum:Node<'vec3'>=vec3(0)
      for(const lamp of lamps) {
        const p=lamp.footprint, d=lamp.direction
        const local=point.sub(p.xy).sub(d.zw.mul(height))
        const v=local.dot(d.xy).mul(p.w)
        const u=local.x.mul(d.y).sub(local.y.mul(d.x)).mul(p.z)
        const d2=u.mul(u).add(v.mul(v))
        const beam=d2.smoothstep(.15,1.04).oneMinus().add(d2.smoothstep(.02,.34).oneMinus().mul(.63))
        sum=sum.add(beam.mul(lamp.color))
      }
      return sum
    },
  }
}
export type Pools=ReturnType<typeof pools>
