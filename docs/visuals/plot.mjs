// From the project root, run node art/plot.mjs and then node docs/visuals/plot.mjs.
// Geometry comes from the stage builder, including the independent LED rim strips.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { CORE, RIM, PETAL, INNER, WING, CHANNELS } from '../../src/stage/channels.ts'

const data = JSON.parse(readFileSync(new URL('../../.qa/plot.json', import.meta.url), 'utf8'))
const { position, mapping } = data.mapping
const { fixtures } = data
const zones = [
  ['Core', CORE, '#FFCF83'], ['Rim', RIM, '#FFF3D3'], ['Outer petals', PETAL, '#84C4FF'],
  ['Inner petals', INNER, '#CEAAFF'], ['Wings', WING, '#55EDD9']
]
const lamps = [
  ['beams', 'Beam', '#7CE9DC'], ['spots', 'Spot', '#87BFFF'],
  ['lasers', 'Laser', '#FFBC74'], ['wash', 'Wash', '#EEAFFF'], ['blinders', 'Blinder', '#FBF3C5']
]
const groups = Array.from({ length: CHANNELS }, () => new Map())
assert.equal(position.length, mapping.length)
assert.equal(position.length % 9, 0)
for (let i = 0; i < position.length; i += 9) {
  const address = mapping[i + 2]
  const edges = groups[address]
  const points = [i, i + 3, i + 6].map(k => position.slice(k, k + 3).join(','))
  for (let j = 0; j < 3; ++j) {
    const a = points[j], b = points[(j + 1) % 3]
    const key = [a, b].sort().join('|')
    if (edges.has(key)) edges.delete(key)
    else edges.set(key, [a, b])
  }
}
// Internal triangle edges have cancelled. A channel may have several boundaries.
const outlines = groups.map(edges => {
  assert.ok(edges.size)
  const loops = []
  while (edges.size) {
    const [key, [a, b]] = edges.entries().next().value
    edges.delete(key)
    const loop = [a, b]
    let p = b
    while (p !== a) {
      const found = [...edges].find(([, edge]) => edge.includes(p))
      assert.ok(found, 'Open mesh boundary')
      const [k, [u, v]] = found
      edges.delete(k)
      p = u === p ? v : u
      if (p !== a) loop.push(p)
    }
    loops.push(loop.map(point => point.split(',').map(Number)))
  }
  return loops
})

const pad = x => String(x).padStart(3, '0')
const xPos = x => 768 + 11 * x
const fmt = v => Math.round(100 * v) / 100
const light = '#F0FBFF', muted = '#92B8D0', key = '#82F1DB'
const rect = (x,y,w,h,c) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
const text = (x,y,str,size=20,col=muted,anchor='start',weight=500) =>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+col+'">'+str+'</text>'
const line = (x,y,u,v,col='#25455C') => '<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="'+col+'"/>'
function draw(plan) {
  const top = 114, bottom = top + 11 * (plan ? 30 : 44)
  const yPos = ([,y,z]) => plan ? top + 11 * (25 + z) : bottom - 11 * y
  const title = plan ? 'Fixture plan' : 'LED elevation'
  const total = plan ? Object.values(fixtures).reduce((a, b) => a + b.length, 0) : groups.length
  const foot = bottom + 70
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="'+(foot+106)+'" viewBox="0 0 1536 '+(foot+106)+'" font-family="system-ui, sans-serif">',
    '<title>LUMEN · '+title+'</title>',
    rect(0,0,1536,foot+106,'#071524'),
    text(66,67,'LUMEN',36,light,'start',800), text(242,67,title,32,key,'start',500),
    text(1470,65,total+(plan?' fixtures   /   XZ':' channels   /   XY'),26,light,'end',600),
    rect(108,top,1320,bottom-top,'#0A1F33')
  ]
  for (let x=-60;x<=60;x+=2) {
    const u=xPos(x)
    svg.push(line(u,top,u,bottom,x%10?'#12304A':'#23506B'))
    if (!(x%20)) svg.push(text(u,bottom+32,x+(x===60?' m':''),19,muted,'middle'))
  }
  const min=plan?-25:0,max=plan?5:44
  for (let t=min;t<=max;t+=plan?1:2) {
    const v=yPos([0,t,t])
    svg.push(line(108,v,1428,v,t%(plan?5:10)?'#12304A':'#23506B'))
    if (!(t%(plan?5:10))) svg.push(text(87,v+6,String(t),18,muted,'end'))
  }
  const order=[...groups.keys()].sort((a,b)=>Number(b>=WING)-Number(a>=WING))
  for (const id of order) {
    const [zone,,color] = zones.findLast(([,start]) => id>=start)
    const d = outlines[id].map(loop => 'M'+loop.map(p=>fmt(xPos(p[0]))+','+fmt(yPos(p))).join('L')+'Z').join('')
    const edge=plan?'#5791AE':color
    const opacity=plan?0.09:id>=RIM && id<PETAL?0.98:id%2?0.44:0.28
    svg.push('<path id="LED-'+pad(id+1)+'" data-address="'+id+'" d="'+d+'" fill="'+edge+'" fill-opacity="'+opacity+'" stroke="'+edge+'" stroke-width="'+(plan?0.9:1.7)+'"><title>'+zone+' · '+pad(id)+'</title></path>')
  }
  if (plan) {
    for (const [type,,col] of lamps) {
      for (const p of fixtures[type]) {
        const x = fmt(xPos(p[0])), y = fmt(yPos(p))
        svg.push('<g transform="translate('+x+' '+y+')" fill="'+col+'" stroke="#071524" stroke-width="1.4">')
        if (type==='lasers') svg.push('<path d="M0 -9L8 6H-8Z"/>')
        else if (type==='wash') svg.push('<path d="M0 -7L7 0L0 7L-7 0Z"/>')
        else if (type==='blinders') svg.push('<rect x="-4" y="-4" width="8" height="8"/>')
        else svg.push('<circle r="'+(type==='beams'?6:4.3)+'"/>')
        svg.push('</g>')
      }
    }
    svg.push(text(768,bottom-14,'FOH   /   +Z',20,light,'middle',600))
  } else {
    for (const side of [-1,1]) {
      const x=xPos(side*44)
      svg.push(text(x,208,side<0?'LEFT WING':'RIGHT WING',23,key,'middle',700))
      const ids=data.panels.filter(p=>p.wing && p.side===side).map(p=>p.id)
      svg.push(text(x,242,pad(Math.min(...ids))+' – '+pad(Math.max(...ids)),24,light,'middle'))
      svg.push(line(x,264,x,326,key))
    }
  }
  svg.push(line(66,foot-12,1470,foot-12))
  for (const [i,[type,desc,col]] of (plan?lamps:zones).entries()) {
    const x=72+288*i, mid=foot+28
    svg.push(rect(x,mid-17,6,53,col))
    svg.push(text(x+20,mid,plan?desc:type,23,col,'start',600))
    const note = plan ? String(fixtures[type].length) : pad(desc)+' – '+pad((zones[i+1]?.[1]??groups.length)-1)
    svg.push(text(x+20,mid+36,note,25,light))
  }
  svg.push('</svg>')
  writeFileSync(new URL(plan?'fixtures.svg':'channels.svg',import.meta.url),svg.join('\n')+'\n')
}
draw(false)
draw(true)
