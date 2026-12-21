import {
  CanvasTexture, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh,
  MeshBasicNodeMaterial, PlaneGeometry,
} from 'three/webgpu'
import { mix, texture, uniform, uv, vec3 } from 'three/tsl'
import { sides, type Rig } from './rig'
import { performer } from './performer'
import type { Kit } from './hardware'
import { Layout, type Sequence } from './sequence'
import type { StageFrame } from './index'

export function consoleDeck(root: Group, rig: Rig, metalMaterial: MeshBasicNodeMaterial) {
  const {metal, diodes} = rig
  metal.box(0, 2.6, -2.75, 12, .8, 3.95, 0x33343b)
  metal.box(0, 3.53, -1.29, 12, 1.06, .87, 0x151820)
  metal.box(0, 4.03, -1.29, 12.12, .1, .94, 0x363744)
  const wheels = new InstancedMesh(new CylinderGeometry(1, 1, 1, 32), metalMaterial, 16)
  const matrix = new Matrix4()
  const color = new Color()
  let m = 0
  for (const sign of sides) {
    // Stage monitors, recessed grilles, status LEDs and top handles.
    for (let j = 0; j < 2; j++) {
      const x = sign * 2.3, y = 4.27 + j * .41
      metal.box(x, y, -1.39, .78, .39, .62, 0x282b35)
      metal.box(x, y, -1.71, .733, .34, .04, 0x0f1216)
      metal.box(x + sign * .398, y, -1.4, .036, .115, .28, 0x090a10)
      metal.box(x + sign * .39, y + .074, -1.4, .046, .03, .26, 0x616679)
      diodes.box(x, y - .11, -1.74, .04, .013, .01, 0x6bffb8)
    }
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * .36 + .28
    metal.box(x, 4.13, -1.45, .35, .112, .56, 0x30323b)
    metal.box(x, 4.186, -1.45, .346, .011, .55, 0x565867)
    if (i) {
      for (const [r, y, h, tint] of [
        [.117, 4.205, .032, 0x17191c], [.113, 4.224, .019, 0xdddded],
        [.102, 4.238, .012, 0x424453], [.048, 4.246, .006, 0x818894],
      ]) {
        wheels.setMatrixAt(m, matrix.makeScale(r, h, r).setPosition(x, y, -1.536))
        wheels.setColorAt(m++, color.setHex(tint))
      }
      metal.box(x, 4.212, -1.276, .252, .049, .158, 0x11161f)
      for (let b = 0; b < 28; b++) {
        diodes.box(x - .108 + b * .008, 4.238, -1.277, .006, .003, .014 + Math.abs(Math.sin(i * 23 + b * 13)) * .07,
          b % 5 === 0 ? 0xff9a30 : 0x39baea)
      }
      for (let b = 0; b < 8; b++) {
        diodes.box(x - .118 + b * .034, 4.195, -1.701, .026, .008, .018, b > 4 ? 0x69dfee : 0xff6735)
        metal.box(x - .149, 4.205, -1.4 - b * .036, .023, .038, .024, 0x18191c)
      }
    } else {
      for (let col = 0; col < 7; col++) {
        const cx = x + (col - 3) * .047
        for (let b = 0; b < 9; b++) {
          const z = -1.23 - b * .038
          metal.box(cx, 4.21, z, .021, .046, .021, 0x111620)
          diodes.box(cx, 4.234, z, .006, .002, .012, b % 3 ? 0x779fbd : 0xf9c577)
        }
        metal.box(cx, 4.193, -1.635, .007, .005, .123, 0x0a0c13)
        metal.box(cx, 4.208, -1.644 + Math.sin(col) * .033, .037, .015, .023, 0xadb3bf)
      }
    }
  }
  wheels.name = 'Jog wheels'
  root.add(wheels)
}

function fascia(root: Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const label = new CanvasTexture(canvas)
  const material = new MeshBasicNodeMaterial()
  const tone = uniform(new Color()), power = uniform(0), phase = uniform(0)
  const wave = uv().x.sub(.5).abs().mul(74).sub(phase).sin().mul(.5).add(.5)
  const graphic = tone.mul(wave.pow(4).mul(.96).add(.17)).mul(power)
  material.colorNode = mix(graphic, vec3(2.1).mul(power), texture(label).a)
  const panel = new Mesh(new PlaneGeometry(11.96, 1.52), material)
  panel.position.set(0, 3.26, -.818)
  root.add(panel)
  let last = ''
  return (f: StageFrame) => {
    if (last !== f.artist) {
      last = f.artist
      ctx.clearRect(0, 0, 1024, 128)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '900 96px Arial, sans-serif'
      ctx.letterSpacing = '7px'
      ctx.fillStyle = 'white'
      ctx.fillText(last.toUpperCase(), 512, 68, 824)
      label.needsUpdate = true
    }
    phase.value = f.beat * f.speed
    power.value = f.screenRoute===Layout.off ? 0 : f.pattern === 0 ? f.led * 6 : f.led * .89
    tone.value.set(f.secondary)
  }
}


export function booth(root: Group, rig: Rig, metalMaterial: MeshBasicNodeMaterial,kit:Kit,show:Sequence) {
  consoleDeck(root, rig, metalMaterial)
  const cast = performer(root,kit,show)
  const display = fascia(root)
  return (f: StageFrame) => { cast(f); display(f) }
}
