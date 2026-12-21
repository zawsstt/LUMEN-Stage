import { panels, CHANNELS } from '../stage/channels.ts'
import { names,shape,size,renderPlot } from './plot.ts'
import { schema } from '../config/schema.ts'
import type { Studio } from './studio.ts'
import { button, element, row, options } from './dom.ts'

const {w,h}=size

// This editor only consumes the renderer's public output buffers. Its geometry
// is a schematic; every pick addresses exactly the LED ID stored in the mesh.
export function patchEditor(studio:Studio,selectDomain:(id:string)=>void) {
  const spec=schema.routing
  const show=studio.host.sequence
  const node=element('details','desk-address')
  node.dataset.key='routing'
  node.open=true
  const heading=element('summary','',spec.label)
  const meter=element('span')
  heading.append(meter)
  const chart=element('canvas')
  chart.width=w*2;chart.height=h*2
  chart.tabIndex=0
  chart.setAttribute('aria-label','分片画布，方向键选屏，回车应用画笔')
  const ctx=chart.getContext('2d')!
  ctx.scale(2,2)
  const paths=panels.map(shape)
  const status=element('div','desk-stage-read')
  status.title='摇头灯计数包含调光输出超过 1% 的灯头'
  const caption=element('div','desk-stage-caption','拖画屏块 · 白边击拍 · 金色余辉 · 圆点灯位')
  let cursor=-1, stroke='', gesture='', undo='', undoLook='', previous='', active=false, raf=0
  const base=()=>String(studio.base('routing'))
  const choose=options<string>([['-1','查看灯位'],...spec.labels.map((v,i):[string,string]=>[String(i),i?'画笔 · '+v:'恢复跟随'])],()=>{
    chart.style.cursor=choose.value==='-1'?'crosshair':'cell'
  })
  choose.setAttribute('aria-label','分片画笔')
  function write(value:string) {
    studio.edit('routing',value)
    selectDomain(studio.look)
  }
  function start(){
    stroke=base()
    gesture=studio.look
    previous=''
  }
  function apply(){
    if(cursor<0 || choose.value==='-1' || studio.look!==gesture)return
    const current=base()
    if(current[cursor]===choose.value)return
    if(!previous) {
      undo=stroke
      undoLook=gesture
    }
    previous=current.slice(0,cursor)+choose.value+current.slice(cursor+1)
    write(previous)
  }
  let lastX=0,lastY=0
  function locate(e:PointerEvent,draw=false){
    const rect=chart.getBoundingClientRect()
    const x=(e.clientX-rect.left)*chart.width/rect.width
    const y=(e.clientY-rect.top)*chart.height/rect.height
    // Fast strokes can cross several addresses between pointer events,
    // particularly while rendering an expensive frame. Resample the path.
    const dx=x-lastX,dy=y-lastY
    const steps=draw?Math.max(1,Math.min(256,Math.ceil(Math.hypot(dx,dy)/4))):1
    for(let i=1;i<=steps;i++){
      const u=lastX+dx*i/steps,v=lastY+dy*i/steps
      cursor=paths.findIndex(path=>ctx.isPointInPath(path,u,v))
      if(draw)apply()
    }
    lastX=x;lastY=y
  }
  chart.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return
    chart.setPointerCapture(e.pointerId)
    locate(e);start();apply()
  }
  chart.onpointermove=e=>{
    if(!e.isPrimary)return
    const paint=chart.hasPointerCapture(e.pointerId) && choose.value!=='-1'
    if(paint)for(const event of e.getCoalescedEvents?.()??[])locate(event,true)
    locate(e,paint)
  }
  chart.onpointerup=e=>{if(e.isPrimary&&chart.hasPointerCapture(e.pointerId))locate(e,true)}
  chart.onpointerleave=()=>{cursor=-1}
  chart.onkeydown=e=>{
    if(e.key.startsWith('Arrow')){
      const delta=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1
      cursor=cursor===-1?0:(cursor+CHANNELS+delta)%CHANNELS
    }else if(e.key==='Enter'||e.code==='Space'){start();apply()}
    else return
    e.preventDefault()
  }
  const revert=button('撤销',()=>{
    if(undo && studio.look===undoLook){write(undo);undo=''}
  },'撤销上一笔')
  const clear=button('清空',()=>{
    undo=base()
    undoLook=studio.look
    write(spec.default)
  },'让全部分片跟随编排')
  const zoom=button('放大',()=>{
    const wide=node.classList.toggle('wide')
    zoom.textContent=wide?'缩小':'放大'
    node.scrollIntoView({block:'nearest'})
  },'切换画布大小')
  node.append(heading,chart,status,row(choose,revert,clear,zoom),caption)
  function draw(){
    if(!active)return
    raf=requestAnimationFrame(draw)
    if(!show)return
    const values=base(), data=show.pixels
    const {lit,flash,heads,flow}=renderPlot(ctx,paths,show,values,cursor)
    const text=cursor<0?'亮屏 '+lit+'　击拍 '+flash+'　余辉 '+flow+'　摇头灯 '+heads:
      names[cursor]+'　'+(data[cursor*4+2]?spec.labels[data[cursor*4+2]]:'已关')+'　'+(values[cursor]==='0'?'随编排':'已指定 '+spec.labels[Number(values[cursor])])
    if(text!==status.textContent)status.textContent=text
    const program=schema.screenRoute.labels[show.layout]+'　'+schema.beamRoute.labels[show.move]
    if(meter.textContent!==program)meter.textContent=program
    revert.disabled=!undo||studio.look!==undoLook
    clear.disabled=values===spec.default
  }
  const observer=new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting
    cancelAnimationFrame(raf)
    if(active)draw()
  })
  observer.observe(chart)
  return {node,destroy(){active=false;cancelAnimationFrame(raf);observer.disconnect()}}
}
