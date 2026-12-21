import {
  BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh,
  Matrix4, Mesh, Quaternion, Vector3, type Group, type Material,
} from 'three/webgpu'

export const point = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const sides = [-1, 1]
export const TAU = Math.PI * 2
export const origin = point(0, 16, -6.5)
export function polar(angle: number, r: number, z: number) {
  return point(r * Math.sin(angle), origin.y + r * Math.cos(angle), z)
}

const up = point(0, 1, 0)
const steel = 0x5b6170
const axis = new Vector3()
const rotation = new Quaternion()
const midpoint = new Vector3()
const size = new Vector3()
const transform = new Matrix4()
const swatch = new Color()

// The frame, braces and flight cases share a unit cube.
// Keep the truss cross-section intact even where the chord turns vertically.
export class Parts {
  private transforms: number[] = []
  private colors: number[] = []
  private channels:number[]=[]
  channel=-1

  put(at: Vector3, scale: Vector3, color = steel, q?: Quaternion) {
    transform.compose(at, q ?? rotation.identity(), scale)
    transform.toArray(this.transforms, this.transforms.length)
    swatch.setHex(color).toArray(this.colors, this.colors.length)
    if(this.channel>=0)this.channels.push(this.channel)
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color = steel) {
    this.put(midpoint.set(x, y, z), size.set(w, h, d), color)
  }

  bar(a: Vector3, b: Vector3, width: number, color = steel) {
    axis.subVectors(b, a)
    const length = axis.length()
    if (length < 1e-5) return
    rotation.setFromUnitVectors(up, axis.multiplyScalar(1 / length))
    this.put(midpoint.lerpVectors(a, b, .5), size.set(width, length + width * .12, width), color, rotation)
  }

  truss(a: Vector3, b: Vector3, span: number, gauge = .075, color = steel) {
    const dir = b.clone().sub(a).normalize()
    const x = (Math.abs(dir.y) > .95 ? point(1, 0, 0) : up.clone().cross(dir).normalize()).multiplyScalar(span / 2)
    const y = dir.clone().cross(x)
    const joints = [x.clone().add(y), y.clone().sub(x), x.clone().add(y).negate(), x.clone().sub(y)]
    const steps = Math.max(1, Math.floor(a.distanceTo(b) / (span * 1.12)))
    for (let i = 0; i < 4; i++) {
      const start = a.clone().add(joints[i]), end = b.clone().add(joints[i])
      const next = a.clone().add(joints[(i + 1) % 4]), nextEnd = b.clone().add(joints[(i + 1) % 4])
      this.bar(start, end, gauge, color)
      this.bar(start, next, gauge, color)
      this.bar(end, nextEnd, gauge, color)
      for (let j = 0; j < steps; j++) {
        const t = (j + (j % 2)) / steps
        this.bar(start.clone().lerp(end, t), next.clone().lerp(nextEnd, (j + 1 - j % 2) / steps), gauge * .63, color)
      }
    }
  }

  finish(root: Group, material: Material, name: string) {
    const batch = new InstancedMesh(new BoxGeometry(), material, this.transforms.length / 16)
    batch.name = name
    batch.instanceMatrix.array.set(this.transforms)
    batch.setColorAt(0, swatch)
    batch.instanceColor!.array.set(this.colors)
    if(this.channels.length){
      if(this.channels.length!==batch.count) throw Error('Incomplete tape address map')
      batch.geometry.setAttribute('address',new InstancedBufferAttribute(new Float32Array(this.channels),1))
      this.channels=[]
    }
    root.add(batch)
    this.transforms = []
    this.colors = []
    return batch
  }
}

// A folded sheet is a set of disconnected faces. The discontinuous normals
// give the mirrored crystal separate reflections on opposite sides of a crease.
export class Sheet {
  private xyz: number[] = []
  private values: number[] = []

  triangle(a: Vector3, b: Vector3, c: Vector3, gain: number, zone = 0, facet = 0) {
    for (const p of [a, b, c]) {
      this.xyz.push(p.x, p.y, p.z)
      this.values.push(gain, zone, facet)
    }
  }

  quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, gain: number, zone = 0, facet = 0) {
    this.triangle(a, b, c, gain, zone, facet)
    this.triangle(c, d, a, gain, zone, facet)
  }

  finish(root: Group, material: Material, name: string) {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('mapping', new Float32BufferAttribute(this.values, 3))
    geo.computeVertexNormals()
    const mesh = new Mesh(geo, material)
    mesh.name = name
    root.add(mesh)
    this.xyz = []
    this.values = []
    return mesh
  }
}

export function rig() {
  return {
    metal: new Parts(),
    diodes: new Parts(),
    tape: new Parts(),
    led: new Sheet(),
    panels: new Sheet(),
    cabinets: [] as Matrix4[],
    tiles: [] as Matrix4[],
    beams: [] as Vector3[],
    spots: [] as Vector3[],
    wash: [] as Vector3[],
    blinders: [] as Vector3[],
    lasers: [] as Vector3[],
  }
}

export type Rig = ReturnType<typeof rig>
