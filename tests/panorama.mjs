// Exercise the production CanvasTexture and score in Chromium. Fixed song
// positions make the checks independent of wall-clock speed and GPU load.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const expected=['claw','head','lacquer','land','mist','pearl','scales','titan','void']
const server=await createServer({server:{host:'127.0.0.1',port:0,watch:null,hmr:false},logLevel:'error'})
let browser
try{
  await server.listen()
  const root=server.resolvedUrls.local[0]
  const executablePath=process.env.BROWSER_PATH||(!process.env.BROWSER&&existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
  browser=await chromium.launch({executablePath,channel:executablePath?undefined:process.env.BROWSER||'chrome',
    args:['--disable-background-networking','--disable-accelerated-2d-canvas']})
  const page=await browser.newPage({viewport:{width:1536,height:864}})
  const errors=[],fetched=new Set()
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',response=>{
    const match=new URL(response.url()).pathname.match(/\/plates\/(\w+)\.webp$/)
    if(!match)return
    if(response.ok()&&response.headers()['content-type']?.startsWith('image/webp'))fetched.add(match[1])
    else errors.push(response.url()+' '+response.status())
  })
  // A blank same-origin host keeps this test independent of the concert's
  // enter button, audio hardware, service worker and full 3D scene.
  const url=root+'__panorama.html'
  await page.route('**/*',route=>{
    const target=route.request().url()
    if(target===url)return route.fulfill({contentType:'text/html',body:'<!doctype html><link rel="icon" href="data:,">'})
    if(target.startsWith(root))return route.continue()
    errors.push('Unexpected remote resource: '+target)
    return route.abort()
  })
  await page.goto(url)
  const loaded=await page.evaluate(async()=>{
    const {panorama}=await import('/src/stage/art/panorama.ts')
    const assets=await import('/src/stage/art/plates.ts')
    const {tracks}=await import('/src/audio/catalog.ts')
    const {config}=await import('/src/config/runtime.ts')
    const {Director,silent}=await import('/src/engine/director.ts')
    const {PresentationClock}=await import('/src/engine/sync.ts')
    const {Sequence}=await import('/src/stage/sequence.ts')
    const {Scene}=await import('/src/stage/program.ts')
    const song=tracks.find(item=>item.id==='tide')
    const director=new Director(),clock=new PresentationClock(),show=new Sequence()
    const reel=panorama(),texture=reel.image,canvas=texture.image,ctx=canvas.getContext('2d')
    await assets.loadPlates()
    const plates=Object.entries(assets.plates)
    for(const [name,image] of plates){
      const source=new URL(image.currentSrc)
      if(source.origin!==location.origin||!source.pathname.endsWith('/'+name+'.webp')||
         !image.complete||!image.naturalWidth||!image.naturalHeight)throw Error('Invalid plate '+name)
    }
    const drawn=new Set(),draw=CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
      if(source instanceof HTMLImageElement)drawn.add(plates.find(([,item])=>item===source)?.[0])
      return draw.call(this,source,...args)
    }
    window.drawn=()=>[...drawn].sort()
    // Read only the central strip that crosses the LED ribbons and iris.
    function pixels(){
      const width=canvas.width
      return ctx.getImageData(width/32,11*width/64,15*width/16,3*width/32).data
    }
    const positions={moon:11.25,orbit:18.75,lance:26.25,dragon:37.5,strings:78.75,peaks:86.25,cranes:93.75}
    window.verify=([quality,width,height])=>{
      const stats=[]
      for(const [name,time] of Object.entries(positions)){
        const check=(ok,message)=>{if(!ok)throw Error(quality+' '+name+' '+message)}
        function render(cursor,{playing=false,offset=0,manual=false,reduceMotion=false,reduceFlash=false}={}){
          const t=clock.sample(cursor,song.duration,1000/60,2,offset,playing)
          const s=director.cue(config.defaults,song,t,t,silent,true)
          if(manual)s.cinema=Scene[name]
          Object.assign(s,{quality,reduceMotion,reduceFlash})
          director.protect(s)
          const frame={...s,...director.frame}
          show.update(frame)
          const program=show.program
          check(program.id===Scene[name]&&program.mix===1,'unexpected scene at '+t)
          reel.update(frame,program)
          check(canvas.width===width&&canvas.height===height,'unexpected texture size')
          if(!playing)check(frame.cursor===cursor,'paused cursor changed')
          if(reduceMotion)check(program.phase===.5&&!program.weight&&!program.attacks,'motion remained active')
          if(reduceFlash)check(!program.weight&&!show.plate&&!s.strobePeak,'flash remained active')
          return texture.version
        }
        const version=render(time,{offset:250}),still=pixels()
        check(render(time,{offset:-250})===version,'paused frame uploaded twice')
        const next=render(time+.72,{playing:true})
        check(next>version,'moving frame did not upload')
        const moving=pixels()
        let low=255,high=0,changed=0
        for(let i=0;i<still.length;i+=4){
          const y=(54*still[i]+183*still[i+1]+19*still[i+2])>>8
          const other=(54*moving[i]+183*moving[i+1]+19*moving[i+2])>>8
          low=Math.min(low,y)
          high=Math.max(high,y)
          if(Math.abs(y-other)>8)changed++
        }
        // Compare two poses in the fully visible part of the same phrase.
        // The background stays fixed, so movement must come from the artwork.
        const ratio=4*changed/still.length
        check(high-low>40&&ratio>.001,'blank or static picture, changed fraction '+ratio)
        clock.reset()
        check(render(time)>next,'seek did not redraw')
        check(pixels().every((v,i)=>v===still[i]),'same cue did not reproduce its pixels')
        const calm={manual:true,playing:true,reduceMotion:true}
        const held=render(10.1,calm)
        check(render(12.4,calm)===held,'reduced motion uploaded a new pose')
        render(11.25,{manual:true,reduceFlash:true})
        stats.push(name+' '+(ratio*100).toFixed(2)+'%')
      }
      return stats
    }
    return {names:plates.map(([name])=>name).sort(),generation:assets.generation}
  })
  assert.deepEqual(loaded.names,expected)
  assert.equal(loaded.generation,expected.length)
  assert.deepEqual([...fetched].sort(),expected)
  for(const settings of [['High',1536,576],['Low',768,288],['Medium',1152,432],['Ultra',768,288]]){
    if(settings[0]==='Ultra')await page.setViewportSize({width:390,height:844})
    const changes=await page.evaluate(options=>window.verify(options),settings)
    console.log(settings.join(' '),'changed pixels',changes.join(', '))
  }
  assert.deepEqual(await page.evaluate(()=>window.drawn()),expected)
  assert.deepEqual(errors,[])
  console.log('PASS local WebP, automatic and manual cues, replay, pause and comfort settings')
}finally{
  await browser?.close()
  await server.close()
}
