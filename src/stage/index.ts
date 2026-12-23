import { reflect } from './art/palette.ts'
import { Group, type Scene, type Camera } from 'three/webgpu'
import { buildCrown,mapScreens } from './crown'
import type { Selection } from './program.ts'
import { Sequence } from './sequence'
import { pools } from './pools'
import { deck } from './deck'
import { booth } from './booth'
import { optics } from './optics'
import { fixtures } from './fixtures'
import { hardware,type Kit } from './hardware'
import { rig } from './rig'
import type { State } from '../config/runtime'
import type { Frame } from '../engine/director'

export type StageFrame=State & Frame & {selection?:Selection}

export function createStage(scene: Scene,kit:Kit) {
  const root = new Group()
  root.name = 'Lotus'
  scene.add(root)
  const show=new Sequence()
  const pool=pools()
  const lighting = optics(show)
  const { materials } = lighting
  const parts = rig()
  buildCrown(parts)
  deck(parts)
  const dj = booth(root,parts,materials.metal,kit,show)
  const devices=hardware(root,parts,kit,materials.hardware,materials.grille)
  const lights = fixtures(root, parts, lighting.noise,show,pool,devices)
  parts.metal.finish(root, materials.metal, 'Aluminium')
  mapScreens(parts.led.finish(root, materials.led, 'Mapped LED').geometry)
  parts.panels.finish(root, materials.panels, 'Frame')
  parts.tape.finish(root, materials.tape, 'Outline')
  parts.diodes.finish(root, materials.diodes, 'Work lights')
  return {
    show,pool,
    update(f: StageFrame,camera:Camera) {
      show.update(f)
      const art=show.program
      reflect(f,art.id,art.focus,art.partner?0:art.second?.id,art.transition)
      lighting.update(f)
      lights(f,camera)
      dj(f)
    },
  }
}
