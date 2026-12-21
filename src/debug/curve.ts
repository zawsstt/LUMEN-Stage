import { element } from './dom.ts'

/** Periodic envelope. The rightmost handle is also the first point of the next day. */
export function curveEditor(
  label: string, min: number, max: number, step: number,
  read: () => number[], write: (points: number[]) => void
) {
  const node = element('div', 'desk-curve')
  const header = element('div', 'desk-row', label)
  const value = element('output')
  header.append(value)
  const graph = element('canvas')
  graph.width = 640
  graph.height = 148
  const context = graph.getContext('2d')!
  node.append(header, graph)
  const {width, height} = graph
  const left = 19, top = 12, w = width - 2*left, h = height - 48
  let index = -1
  function draw() {
    const points = read()
    const c = context
    c.clearRect(0, 0, width, height)
    c.fillStyle = '#75908e'
    c.font = '18px monospace'
    c.textAlign = 'center'
    for (let i = 0; i <= 4; i++) {
      c.fillRect(left, top + h*i/4, w, 1)
      c.fillRect(left + w*i/4, top, 1, h)
      c.fillText(String(i*6).padStart(2,'0'), left + w*i/4, height - 8)
    }
    c.fillStyle = c.strokeStyle = '#acffe8'
    c.lineWidth = 3
    c.beginPath()
    for (let i = 0; i <= points.length; i++) {
      const x = left + i*w/points.length
      const y = top + h * (max - points[i % points.length]) / (max-min)
      c.lineTo(x, y)
      c.fillRect(x-5, y-5, 10, 10)
    }
    c.stroke()
    value.textContent = index < 0 ? '拖动节点' :
      Math.floor(24 * index/points.length) + 'h · ' + points[index].toFixed(2)
  }
  function edit(e: PointerEvent) {
    if (!graph.hasPointerCapture(e.pointerId)) return
    const points = read().slice()
    const rect = graph.getBoundingClientRect()
    if (index < 0) {
      const x = ((e.clientX - rect.left) / rect.width * width - left)/w
      index = Math.round(Math.max(0, Math.min(1,x)) * points.length) % points.length
    }
    const y = ((e.clientY - rect.top)/rect.height * height - top)/h
    const v = max - y*(max-min)
    points[index] = Number(Math.max(min, Math.min(max, step*Math.round(v / step))).toFixed(5))
    write(points)
    draw()
  }
  graph.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return
    graph.setPointerCapture(e.pointerId)
    edit(e)
  }
  graph.onpointermove = edit
  graph.onlostpointercapture = () => { index = -1 }
  draw()
  return { node, draw }
}
