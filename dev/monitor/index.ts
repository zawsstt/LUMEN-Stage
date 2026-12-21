import {Director} from '../../src/engine/director.ts'
import {config} from '../../src/config/runtime.ts'
import {looks,schema} from '../../src/config/schema.ts'
import {Sequence} from '../../src/stage/sequence.ts'
import {CHANNELS,panels} from '../../src/stage/channels.ts'
import {tracks} from '../../src/audio/catalog.ts'
import {renderPlot,shape,names} from '../../src/debug/plot.ts'
import {cameraAt} from '../cameras.ts'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const video=document.querySelector('video')!
const replay=get<HTMLAnchorElement>('live')
function setReplay(){
  const t=musicTime(Math.max(0,current))
  const intro=Math.max(0,t-2)
  replay.href='http://127.0.0.1:4173/#track=tide&t='+intro.toFixed(3)+'&seat='+(cameraAt(t)+1)
}
replay.onclick=()=>{video.pause();setReplay()}
replay.onpointerdown=replay.onfocus=setReplay
const play=get('play')
const slider=get<HTMLInputElement>('positionSlider')
const speed=get<HTMLSelectElement>('speed')
const volume=get<HTMLInputElement>('volume')
const sheet=get<HTMLCanvasElement>('diagram')
const pen=sheet.getContext('2d')!
pen.scale(2,2)
const paths=panels.map(shape)
const data=Uint8Array.from(atob(get('frames').textContent!.trim()),v=>v.charCodeAt(0))
const song=tracks.find(t=>t.id==='tide')!
const director=new Director(),show=new Sequence()
const frames=data.length/4,fps=48,limit=frames-1
const musicTime=(i:number)=>i/fps+(i>=37.5*fps?60:0)
const stamp=(t:number,full=true)=>{
  const ms=Math.round(t*1000)
  const mins=String(Math.floor(ms/60000)).padStart(2,'0')
  const seconds=String(Math.floor(ms/1000)%60).padStart(2,'0')
  return mins+':'+seconds+(full?'.'+String(ms%1000).padStart(3,'0'):'')
}
const cueList:[number,string][]=[
  [0,'开场'],[7.56,'四点落光'],[26.25,'鼓点追逐'],[30-1/fps,'收至圆心'],
  [30.021,'螺旋起亮'],[30.104,'流光过翼'],[30.35,'冰蓝合屏'],[45.88,'烟花齐射']
]
const keys=cueList.map(([t,label])=>{
  const b=document.createElement('button')
  b.type='button'
  b.append(label)
  const time=document.createElement('code')
  time.textContent=stamp(Math.round(t*fps)/fps,t>=29&&t<31)
  b.append(time)
  b.title='定位至 '+stamp(t)
  b.onclick=()=>{video.pause();goto(Math.round(t*fps))}
  get('chapters').append(b)
  return b
})
for(let i=0;i<20;i++){
  const mark=document.createElementNS('http://www.w3.org/2000/svg','path')
  mark.setAttribute('d','M0 -'+(i%2===0?7:4)+' V-17')
  mark.setAttribute('transform','rotate('+i*18+')')
  get('sun').append(mark)
}
const wave=get<HTMLCanvasElement>('wave')
const draw=wave.getContext('2d')!
wave.width=frames*2
const height=wave.height
for(let i=0;i<frames;i++){
  const h=3+Math.pow(data[4*i+3]/255,.83)*.91*height
  draw.fillStyle=i<37.5*fps?'#777d86':'#928980'
  draw.fillRect(i*2,(height-h)/2,1.42,h)
}
for(const [t] of cueList){
  draw.fillStyle='rgba(255,119,85,.86)'
  draw.fillRect(Math.round(t*fps)*2,0,3,19)
}
for(let t=0;t<51;t+=5){
  const label=document.createElement('span')
  label.textContent=stamp(t,false)
  label.style.left=(t*fps/frames)*100+'%'
  if(t%10===5)label.className='minor'
  get('marks').append(label)
}
let cursor=-1,current=-1,chapter=-1,requested=-1,remainder=0
const clip=(f:number)=>Math.min(limit,Math.max(0,Math.round(f)))
function refresh(i:number,force=false){
  const frame=clip(i)
  if(frame===current&&!force)return
  current=frame
  const time=musicTime(frame),a=frame*4
  const master=director.cue(config.defaults,song,time,time,
    {low:data[a]/255,mid:data[a+1]/255,high:data[a+2]/255,mic:0},true)
  director.protect(master)
  const state={...master,...director.frame}
  show.update(state)
  const {lit,flash,heads,flow}=renderPlot(pen,paths,show,state.routing,cursor)
  const id=cursor*4,src=show.pixels[id+2],hit=show.pixels[id+4*CHANNELS]
  get('hover').textContent=cursor<0?'移动到分片上查看输入':names[cursor]+'　'+(src?schema.routing.labels[src]:'已关')+
    (hit?'　击拍':show.texture[id+8*CHANNELS+2]>10?'　余辉':'')
  get('screenCount').textContent=String(lit)
  get('impulse').textContent=String(flash)
  get('litHeads').textContent=String(heads)
  get('screenRoute').textContent=schema.screenRoute.labels[show.layout]
  get('beamRoute').textContent=schema.beamRoute.labels[show.move]
  get('flashRoute').textContent=flash?(show.plate===1?'纹理提亮':schema.strobePlate.labels[show.plate]):
    flow?'余辉 · '+flow+' 路':'—'
  get('timecode').textContent=String(state.bar).padStart(2,'0')+' . '+(Math.floor((state.beat+1e-7)%4)+1)+'　128 BPM'
  get('look').textContent=state.look+'　'+looks[state.look as keyof typeof looks]
  get('position').textContent=stamp(frame/fps)
  get('original').textContent=stamp(time)
  get('frame').textContent=String(frame+1).padStart(4,'0')+' / '+frames
  if(slider.valueAsNumber!==frame)slider.value=String(frame)
  get('needle').style.left='calc('+100*(frame/limit)+'% - 1px)'
  const selected=cueList.findLastIndex(([t])=>Math.round(t*fps)<=frame)
  if(chapter!==selected){
    chapter=selected
    keys.forEach((k,i)=>k.setAttribute('aria-current',String(i===selected)))
  }
}
function goto(f:number){
  const frame=requested=clip(f)
  remainder=f>=0&&f<=limit?f-frame:0
  refresh(frame)
  video.currentTime=(frame+.3)/fps
}
function step(n:number){
  video.pause()
  goto((requested>=0?requested:current)+n+(Math.abs(n)>1?remainder:0))
}
function toggle(){
  if(!video.paused){video.pause();return}
  if(current>=limit)goto(0)
  void video.play().catch(()=>{get('missing').hidden=false})
}
function mute(){
  video.muted=!video.muted
  if(!video.muted&&!volume.valueAsNumber)video.volume=volume.valueAsNumber=.56
}
function icon(){
  const muted=video.muted||!video.volume
  document.querySelector('#waves')!.setAttribute('d',muted?'M16 9L22 15M22 9L16 15':'M16 9Q19 12 16 15 M19 6Q25 12 19 18')
  get('mute').setAttribute('aria-label',muted?'恢复声音':'静音')
  get('mute').title=muted?'恢复声音':'静音'
}
play.onclick=video.onclick=toggle
get('back').onclick=()=>step(-1)
get('next').onclick=()=>step(1)
get('mute').onclick=mute
get('full').onclick=()=>{
  const media=video as HTMLVideoElement&{webkitEnterFullscreen?:()=>void}
  if(document.fullscreenElement)void document.exitFullscreen()
  else if(video.requestFullscreen)void video.requestFullscreen()
  else media.webkitEnterFullscreen?.()
}
video.volume=volume.valueAsNumber
video.onvolumechange=icon
video.onplay=()=>{play.dataset.playing='true';remainder=0}
video.onpause=()=>{play.dataset.playing='false';setReplay()}
video.onseeked=()=>{
  refresh(requested>=0?requested:Math.floor(video.currentTime*fps))
  requested=-1
  setReplay()
}
video.onerror=()=>{get('missing').hidden=false}
if(video.error)get('missing').hidden=false
speed.onchange=()=>{video.playbackRate=Number(speed.value)}
volume.oninput=()=>{video.muted=false;video.volume=volume.valueAsNumber}
slider.max=String(limit)
slider.oninput=()=>{video.pause();goto(slider.valueAsNumber)}
sheet.onpointermove=event=>{
  const rect=sheet.getBoundingClientRect()
  const u=(event.clientX-rect.left)*sheet.width/rect.width,v=(event.clientY-rect.top)*sheet.height/rect.height
  const next=paths.findIndex(path=>pen.isPointInPath(path,u,v))
  if(next!==cursor){cursor=next;refresh(current,true)}
}
sheet.onpointerleave=()=>{cursor=-1;refresh(current,true)}
window.onkeydown=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||(e.target instanceof HTMLSelectElement)
      ||e.target===volume)return
  if(e.code==='Space'){
    if(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
    if(!e.repeat)toggle()
  }else if(e.code==='ArrowRight'||e.code==='ArrowLeft')
    step((e.code==='ArrowRight'?1:-1)*(e.shiftKey?60*fps/song.bpm:1))
  else return
  e.preventDefault()
}
refresh(0)
setReplay()
if(typeof video.requestVideoFrameCallback==='function'){
  const onFrame:VideoFrameRequestCallback=(_,meta)=>{
    if(!video.paused&&!video.seeking)refresh(Math.round(meta.mediaTime*fps))
    video.requestVideoFrameCallback(onFrame)
  }
  video.requestVideoFrameCallback(onFrame)
}else{
  const tick=()=>{if(!video.paused&&!video.seeking)refresh(Math.floor(video.currentTime*fps));requestAnimationFrame(tick)}
  requestAnimationFrame(tick)
}
