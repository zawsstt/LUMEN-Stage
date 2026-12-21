import {
  BufferGeometry, DynamicDrawUsage, Euler, InstancedMesh, Matrix4, Mesh,
  MeshBasicNodeMaterial, Quaternion, Vector3, type Group, type Camera,
} from 'three/webgpu'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { Rig } from './rig'
import type { StageFrame } from './index'

const models=['Optic','OpticLow','Yoke','YokeLow','Array','ArrayLow','RearTile','Twin',
  'Stance','Jacket','Headphones','Sleeve','Forearm','Hand'] as const
export type Kit = Record<typeof models[number],BufferGeometry>

export async function loadHardware():Promise<Kit> {
  const {scene}=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'rig.glb')
  const bits={} as Kit
  for(const name of models){
    const mesh=scene.getObjectByName(name) as Mesh
    if(!mesh?.geometry?.getAttribute('color'))throw new Error('Incomplete touring model: '+name)
    bits[name]=mesh.geometry
  }
  return bits
}

const vertical=new Vector3(0,1,0)
const one=new Vector3(1,1,1)
const yaw=new Quaternion(),aim=new Quaternion(),euler=new Euler()
const matrix=new Matrix4(),size=new Vector3(),at=new Vector3()

// Rigid parts share materials and only the matrices of moving heads change.
// Even when a lamp is closed the physical barrel continues to track its target.
export function hardware(root:Group,rig:Rig,kit:Kit,metal:MeshBasicNodeMaterial,grille:MeshBasicNodeMaterial){
  function batch(name:keyof Kit,n:number,m=metal,moving=false){
    const model=new InstancedMesh(kit[name],m,n)
    model.name='Rig / '+name
    if(moving){
      model.instanceMatrix.setUsage(DynamicDrawUsage)
      model.frustumCulled=false
    }
    model.count=0
    root.add(model)
    return model
  }
  const boxes=batch('Array',rig.cabinets.length,grille)
  const boxesLow=batch('ArrayLow',rig.cabinets.length,grille)
  for(const transform of rig.cabinets){
    boxes.setMatrixAt(boxes.count++,transform)
    boxesLow.setMatrixAt(boxesLow.count++,transform)
  }
  const twin=batch('Twin',rig.blinders.length)
  for(const p of rig.blinders)twin.setMatrixAt(twin.count++,matrix.makeTranslation(p.x,p.y,p.z))
  const tiles=batch('RearTile',rig.tiles.length)
  for(const transform of rig.tiles)tiles.setMatrixAt(tiles.count++,transform)
  const count=rig.beams.length+rig.spots.length
  const optics=batch('Optic',count,metal,true)
  const yokes=batch('Yoke',count,metal,true)
  const distant=batch('OpticLow',count,metal,true)
  const mounts=batch('YokeLow',count,metal,true)
  const movable=[optics,yokes,distant,mounts]
  const eye=new Vector3()
  let distance=0
  return {
    begin(f:StageFrame,camera:Camera) {
      eye.copy(camera.position)
      distance=(f.quality==='Ultra'?42:f.quality==='High'?28:f.quality==='Medium'?15:8)**2
      boxes.visible=eye.z<32
      boxesLow.visible=!boxes.visible
      tiles.visible=eye.z< -5.6
      for(const model of movable)model.count=0
    },
    point(p:Vector3,dx:number,dy:number,dz:number,inverted=false,scale=1) {
      const close=eye.distanceToSquared(p)<distance
      const head=close?optics:distant, base=close?yokes:mounts
      const pan=Math.atan2(dx,dz), pitch=-Math.atan2(dy,Math.hypot(dx,dz))
      size.setScalar(scale)
      if(inverted)yaw.setFromEuler(euler.set(0,pan,Math.PI,'YXZ'))
      else yaw.setFromAxisAngle(vertical,pan)
      aim.setFromEuler(euler.set(pitch,pan,inverted?Math.PI:0,'YXZ'))
      base.setMatrixAt(base.count++,matrix.compose(p,yaw,size))
      head.setMatrixAt(head.count++,matrix.compose(p,aim,size))
      // Lens front in Blender is 272mm from the tilt axle.
      return at.set(0,0,.277*scale).applyQuaternion(aim).add(p)
    },
    end(){
      for(const model of movable){
        model.visible=model.count>0
        if(model.visible)model.instanceMatrix.needsUpdate=true
      }
    }
  }
}
export type Hardware=ReturnType<typeof hardware>
