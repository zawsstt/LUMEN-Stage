import { Color, Group, Mesh, MeshBasicNodeMaterial, Vector3 } from 'three/webgpu'
import { normalViewGeometry, normalWorld, positionViewDirection, uniform, vec3 } from 'three/tsl'
import { point, sides, TAU } from './rig'
import type { Kit } from './hardware'
import type { StageFrame } from './index'
import type { Sequence } from './sequence'

// The wrist follows the deck. The pole keeps each elbow outside the ribcage.
// Segment lengths are the Blender rest lengths and never stretch on a Drop.
const arm=.315, fore=.262, down=point(0,-1,0)
const axis=new Vector3(),pole=new Vector3(),dir=new Vector3()
export function solveElbow(shoulder:Vector3,wrist:Vector3,side:number,elbow:Vector3){
  axis.subVectors(wrist,shoulder)
  const span=Math.min(arm+fore-.001,Math.max(arm-fore+.001,axis.length()))
  axis.normalize()
  wrist.copy(shoulder).addScaledVector(axis,span)
  const along=(arm*arm-fore*fore+span*span)/(2*span)
  pole.set(side*.54,-.81,-.35)
  pole.addScaledVector(axis,-axis.dot(pole)).normalize()
  elbow.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,arm*arm-along*along)))
}

export function performer(root:Group,kit:Kit,show:Sequence){
  const coat=new MeshBasicNodeMaterial({vertexColors:true})
  const bounce=uniform(new Color()), sunset=uniform(0), fill=uniform(0)
  const edge=normalViewGeometry.dot(positionViewDirection).abs().oneMinus().clamp().pow(2.1)
  const key=normalWorld.dot(vec3(-.45,.58,-.63)).max(0)
  const deck=normalWorld.dot(vec3(.36,-.68,.54)).max(0)
  coat.colorNode=vec3(.57,.68,.85).mul(key.mul(.71).add(.25)).mul(fill.add(.38))
    .add(bounce.mul(edge.mul(3.6).add(key.mul(.39)).add(.19)))
    .add(vec3(.22,.55,.87).mul(deck).mul(.54))
    .add(vec3(1,.24,.052).mul(sunset).mul(edge.mul(2.8).add(deck)))
  const base=new Group()
  base.name='Headliner'
  root.add(base)
  base.position.set(.632,3,-2.16)
  const piece=(name:keyof Kit,parent:Group|Mesh=base)=>{
    const obj=new Mesh(kit[name],coat)
    obj.name=name
    parent.add(obj)
    return obj
  }
  piece('Stance')
  const torso=piece('Jacket')
  torso.position.y=.95
  const head=piece('Headphones',torso)
  head.position.set(0,.541,.013)
  const arms=sides.map(side=>{
    const sleeve=piece('Sleeve'),forearm=piece('Forearm'),hand=piece('Hand')
    hand.scale.x=side
    return {side,sleeve,forearm,hand}
  })
  const white=new Color()
  return (f:StageFrame)=>{
    const pulse=f.beat*TAU
    const sway=f.motion*Math.sin(pulse/4)*.088
    const accent=(f.kick*.038+f.note*.024)*f.motion
    const pom=f.motion*Math.sin(pulse*.5)
    const upbeat=Math.min(1,Math.max(0,f.energy-.52)*2.5)
    bounce.value.set(f.secondary).lerp(white.set(f.accent),.23)
      .multiplyScalar(.14+show.spill*f.led*.51+f.flash*.49)
    sunset.value=Math.max(0,(1-f.fire)*f.flame,(1-Math.abs(f.burst)*.62)*f.fireworks)
    fill.value=.32+f.day*1.2
    torso.rotation.set(.114+accent+pom*.016,sway*.91,sway*.47,'YXZ')
    head.rotation.set(.14+Math.sin(pulse)*f.motion*.064+.08*f.kick-upbeat*.15,
      -.19+Math.sin(pulse/12)*.28*f.motion,sway*1.05,'YXZ')
    for(const {side,sleeve,forearm,hand} of arms){
      const bar=f.sectionBeat%8
      const cue=f.section==='build'?Math.min(1,Math.max(0,f.build*2.8-1.18)):
        f.section==='drop'?Math.max(0,Math.min(1,Math.max(2.25-bar,(bar-7.25)*1.34))):0
      const lift=side<0?cue*cue*(3-2*cue)*f.motion:0
      const shoulder=sleeve.position.set(side*.221,.432,.0).applyQuaternion(torso.quaternion).add(torso.position)
      const elbow=forearm.position,wrist=hand.position
      const scratch=Math.sin(pulse*.23+side*.6)*.036*f.motion
      const slide=Math.cos(pulse*.23+side*.6)*.036*f.motion
      wrist.set(side*(.33+slide+.11*lift),1.257+lift*.67+.006*pom,.405+scratch-.246*lift)
      solveElbow(shoulder,wrist,side,elbow)
      sleeve.quaternion.setFromUnitVectors(down,dir.subVectors(elbow,shoulder).normalize())
      forearm.quaternion.setFromUnitVectors(down,dir.subVectors(wrist,elbow).normalize())
      hand.rotation.set(-1.24-lift*1.77,slide*3+side*.22,side*lift*.18,'YXZ')
    }
  }
}
