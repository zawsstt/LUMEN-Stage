// Score windows, display refreshes and observed submissions are different things.
// A missed hit is a programmed pulse for which no submitted frame was bright.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {tracks} from '../src/audio/catalog.ts'
import {Director,silent} from '../src/engine/director.ts'
import {config} from '../src/config/runtime.ts'
import {CHANNELS} from '../src/stage/channels.ts'
import {Sequence} from '../src/stage/sequence.ts'

const track=tracks.find(t=>t.id==='tide')
const base=CHANNELS*4,threshold=63,win=[[26.25,37.5],[101.25,112.5]]
function exposures(start,end){
  const result=[],director=new Director(),show=new Sequence()
  let active
  for(let tick=Math.round(start*1000);tick<Math.round(end*1000);tick++){
    const t=tick/1000
    const state=director.cue(config.defaults,track,t,t,silent,true)
    director.protect(state)
    show.update({...state,...director.frame})
    let n=0
    for(let j=base;j<show.pixels.length;j+=4)if(show.pixels[j]>threshold)n++
    if(!n){active=undefined;continue}
    if(!active){
      active={at:tick,last:tick,max:n,plate:show.plate}
      result.push(active)
    }
    active.max=Math.max(active.max,n)
    active.last=tick
  }
  return result
}
const programmed=win.flatMap(range=>exposures(...range))
const totals=programmed.length
assert.deepEqual(programmed.filter(x=>x.max===CHANNELS).map(x=>x.at),[30000,105000])
const simulation=[]
for(const hz of [15,20,24,30,48,60,90,120]){
  // Test 100 evenly spaced start phases for a perfectly periodic display.
  const interval=1000/hz
  let misses=0,worst=0
  for(let i=0;i<100;i++){
    const lead=interval*i/100
    const out=programmed.filter(x=>Math.ceil((x.at-lead)/interval)*interval+lead>=x.last+1)
    misses+=out.length;worst=Math.max(worst,out.length)
  }
  simulation.push({hz,minimumPerRun:totals-worst,hitPercent:+(100-misses/totals).toFixed(2)})
  if(hz>=24)assert.equal(worst,0)
}
const model={win,threshold,totals,simulation,programmed}
console.log('Programmed',totals,simulation)
if(process.argv.includes('--model')){
  await writeFile('docs/shutter-clock.json',JSON.stringify(model,null,2)+'\n')
  process.exit(0)
}

const server=await createServer({server:{host:'127.0.0.1',port:5196,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
const errors=[]
const viewport={width:1920,height:1080}
try{
  const tab=await browser.newPage({viewport})
  tab.on('pageerror',e=>errors.push(e.message))
  tab.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))})
  await tab.goto(server.resolvedUrls.local[0]+'#track=tide&t=23')
  await tab.locator('.enter').click()
  await tab.locator('body.inside').waitFor({state:'attached'})
  await tab.keyboard.press('h')
  const info=await tab.evaluate(async({win,base,threshold})=>{
    const {session:s}=await import('/src/session.svelte.ts')
    const field=s.field
    field.controls.go(2,true)
    const real=field.render.bind(field),samples=[],sizes=new Set()
    let segment=0
    const begin=performance.now()
    await new Promise((resolve,reject)=>{
      const fail=setTimeout(()=>reject(Error('Playback did not reach the end of both test intervals')),55000)
      field.render=now=>{
        real(now)
        const [a,b]=win[segment],t=s.time
        if(t>=a && t<b){
          const pixels=field.stage.show.pixels
          let bright=0
          for(let j=base;j<pixels.length;j+=4)if(pixels[j]>threshold)bright++
          samples.push([Math.round(t*1000),bright,Math.round(performance.now()-begin)])
          sizes.add(field.canvas.width+'x'+field.canvas.height)
        }
        if(t>=b){
          if(++segment<win.length)s.seek(win[segment][0]-1)
          else {field.render=real;clearTimeout(fail);resolve()}
        }
      }
    })
    const adapter=await navigator.gpu?.requestAdapter()
    return {samples,sizes:[...sizes],backend:field.renderer.backend.constructor.name,
      quality:s.state.quality,device:[adapter?.info.vendor,adapter?.info.architecture]}
  },{win,base,threshold})
  assert.deepEqual(errors,[])
  const {samples,...meta}=info
  const delays=[],missed=[]
  for(const x of programmed){
    const sample=samples.find(([ms,n])=>ms>=x.at-1&&ms<=x.last+1&&n>0)
    if(sample)delays.push(Math.max(0,sample[0]-x.at))
    else missed.push(x.at)
  }
  delays.sort((a,b)=>a-b)
  const actual={...meta,viewport,frames:samples.length,
    meanFps:+(samples.length/22.5).toFixed(2),hits:delays.length,missed,
    medianFirstFrameMs:delays[delays.length>>1]??null,
    drops:programmed.filter(e=>e.max===CHANNELS).map(x=>({
      at:x.at,shutter:samples.filter(([ms])=>ms>=x.at&&ms<x.at+150).map(([t,n])=>[t-x.at,n])
    }))}
  console.log('Browser',JSON.stringify(actual))
  await writeFile('docs/shutter-clock.json',JSON.stringify({...model,actual},null,2)+'\n')
}finally{await browser.close();await server.close()}
