// Exercise the production CanvasTexture and score in Chromium. Fixed song
// positions make the checks independent of wall-clock speed and GPU load.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const expected=['claw','head','lacquer','land','meridian','mist','passage','pearl','scales',
  'tempest','titan','vermillion','void','zenith']
const stories=['dragon','lance','moon','orbit','peaks','cranes','strings','armillary','jelly','manta',
  'bloom','aurora','storm','caldera','voyager','city','dunes','harbor','rail','phoenix']
const motifs=['shutter','scales','sails','mercury','lenses','ridges','skyline','tunnel','poles','spectrum','speedway','crystals']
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
  await page.goto(url+'#track=tide&t=11.25&seat=3&scene=phoenix&relay=braid&length=48')
  const loaded=await page.evaluate(async()=>{
    const {panorama}=await import('/src/stage/art/panorama.ts')
    const assets=await import('/src/stage/art/plates.ts')
    const {tracks}=await import('/src/audio/catalog.ts')
    const {config}=await import('/src/config/runtime.ts')
    const {Director,silent}=await import('/src/engine/director.ts')
    const {PresentationClock}=await import('/src/engine/sync.ts')
    const {Sequence}=await import('/src/stage/sequence.ts')
    const {Scene,Relay,isStory,isMotif,sceneName,sceneId,relayName,relayId}=await import('/src/engine/repertoire.ts')
    const {session,desk}=await import('/src/session.svelte.ts')
    const entries=Object.entries(Scene).filter(([,id])=>isStory(id)||isMotif(id))
    if(session.sceneOverride!==Scene.phoenix||session.routeOverride!==Relay.braid||
       session.lengthOverride!==3||session.track.id!=='tide'||session.time!==11.25||desk.position!==2)
      throw Error('Initial scene URL was not restored')
    // Exercise the production share path without touching the system clipboard.
    let shared
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:text=>{shared=text}}})
    try{
      for(const [name,id] of entries){
        const route=1+id%9
        session.sceneOverride=id
        session.routeOverride=route
        session.lengthOverride=id%3+1
        shared=undefined
        await session.share()
        const hash=new URLSearchParams(new URL(shared).hash.slice(1))
        if(hash.get('scene')!==name||sceneName(id)!==name||sceneId(hash.get('scene'))!==id||
           hash.get('relay')!==relayName(route)||relayId(hash.get('relay'))!==route||
           Number(hash.get('length'))!==16*session.lengthOverride||hash.get('track')!=='tide'||
           Number(hash.get('t'))!==11.25||hash.get('seat')!=='3')throw Error('Broken share link '+name)
      }
    }finally{delete navigator.clipboard}
    const song=tracks.find(item=>item.id==='tide')
    const director=new Director(),clock=new PresentationClock(),show=new Sequence()
    const reel=panorama(),texture=reel.image,secondary=reel.secondary
    if(!secondary?.isCanvasTexture||!texture.isCanvasTexture||texture.image===secondary.image)
      throw Error('Both buses require independent canvases')
    await assets.loadPlates()
    const plates=Object.entries(assets.plates)
    for(const [name,image] of plates){
      const source=new URL(image.currentSrc)
      if(source.origin!==location.origin||!source.pathname.endsWith('/'+name+'.webp')||
         !image.complete||!image.naturalWidth||!image.naturalHeight)throw Error('Invalid plate '+name)
    }
    const drawn=new Set(),sources=new Map(plates.map(([name,image])=>[image,name]))
    for(const api of [window.CanvasRenderingContext2D,window.OffscreenCanvasRenderingContext2D]){
      if(!api)continue
      const draw=api.prototype.drawImage
      api.prototype.drawImage=function(source,...args){
        if(sources.has(source))drawn.add(sources.get(source))
        return draw.call(this,source,...args)
      }
    }
    window.drawn=()=>[...drawn].sort()

    // The iris is centred at (0,0) in stage coordinates, 28 units down
    // the texture. Do not let animated wings conceal a frozen central panel.
    function pixels(bus=texture){
      const canvas=bus.image,ctx=canvas.getContext('2d'),d=canvas.width/128
      return ctx.getImageData(57*d,21*d,14*d,14*d).data
    }
    function ribbons(){
      const canvas=texture.image,d=canvas.width/128
      return canvas.getContext('2d').getImageData(4*d,22*d,120*d,12*d).data
    }
    function compare(before,after,iris=true){
      const span=iris?Math.sqrt(before.length/4):before.length/4
      let low=255,high=0,changed=0,total=0
      for(let y=0;y<(iris?span:1);y++)for(let x=0;x<span;x++){
        if(iris&&(x+.5-span/2)**2+(y+.5-span/2)**2>(span/2)**2)continue
        const i=4*(y*span+x)
        const luma=(54*before[i]+183*before[i+1]+19*before[i+2])>>8
        const next=(54*after[i]+183*after[i+1]+19*after[i+2])>>8
        low=Math.min(low,luma);high=Math.max(high,luma)
        if(Math.abs(luma-next)>8)changed++
        total++
      }
      return {contrast:high-low,ratio:changed/total}
    }
    const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
    const positions={moon:11.25,orbit:18.75,lance:26.25,dragon:37.5,strings:78.75,peaks:86.25,cranes:93.75}
    window.verify=([quality,width,height])=>{
      const stats=[],poses=new Map()
      let label=quality
      const check=(ok,message)=>{if(!ok)throw Error(label+' '+message)}
      function render(cursor,{cinema=0,route=0,playing=false,offset=0,reduceMotion=false,reduceFlash=false}={}){
        const t=clock.sample(cursor,song.duration,1000/60,2,offset,playing)
        const s=director.cue(config.defaults,song,t,t,silent,true)
        Object.assign(s,{quality,cinema,cinemaLength:cinema?1:0,cinemaRoute:route,reduceMotion,reduceFlash})
        director.protect(s)
        const frame={...s,...director.frame}
        show.update(frame)
        const program=show.program
        if(!playing)check(frame.cursor===cursor,'paused cursor changed')
        if(reduceMotion)check(program.phase===.5&&!program.weight&&!program.attacks,'motion remained active')
        if(reduceFlash)check(!program.weight&&!show.plate&&!s.strobePeak,'flash remained active')
        if(reduceMotion||reduceFlash)check(program.route===Relay.wall&&!program.partner,'split accents stayed active')
        reel.update(frame,program)
        for(const bus of program.second?[texture,secondary]:[texture])
          check(bus.image.width===width&&bus.image.height===height,'unexpected texture size')
        return program
      }
      function verifyPose(name,time,manual){
        const id=Scene[name],cinema=manual?id:0
        label=quality+' '+(manual?'manual ':'score ')+name
        const first=render(time,{cinema,offset:250})
        check(first.id===id&&first.mix===1&&Math.abs(first.phase-.5)<1e-6,'unexpected scene at '+time)
        const version=texture.version,still=pixels(),strip=manual?null:ribbons()
        if(manual){
          for(const [other,pose] of poses)check(!same(still,pose),'duplicate of '+other)
          poses.set(name,still)
        }
        render(time,{cinema,offset:-250})
        check(texture.version===version,'paused frame uploaded twice')
        const next=render(time+.72,{cinema,playing:true})
        check(next.id===id&&next.mix===1&&texture.version>version,'moving frame did not upload')
        const moving=texture.version,{contrast,ratio}=compare(still,pixels())
        check(contrast>40&&ratio>.001,'blank or static iris, range '+contrast+', changed fraction '+ratio)
        // Keep the original seven score checks across the full ribbon strip.
        if(strip){
          const wide=compare(strip,ribbons(),false)
          check(wide.contrast>40&&wide.ratio>.001,'blank or static ribbon strip')
        }
        clock.reset()
        render(time,{cinema})
        check(texture.version>moving&&same(still,pixels()),'seek did not reproduce the original iris')
        if(strip)check(same(strip,ribbons()),'seek changed the ribbon strip')
        if(!manual)return
        const calm={cinema:id,route:Relay.braid,playing:true,reduceMotion:true}
        render(10.1,calm)
        const held=texture.version,pose=pixels()
        render(12.4,calm)
        check(texture.version===held&&same(pose,pixels()),'reduced motion changed pose')
        render(time,{cinema,route:Relay.braid,reduceFlash:true})
        stats.push({name,ratio})
      }
      for(const [name,time] of Object.entries(positions))verifyPose(name,time,false)
      for(const [name] of entries)verifyPose(name,11.25,true)

      // A score handover carries the outgoing moon into orbit. A split
      // instead pairs a story with a different motif on the other bank.
      for(const split of [false,true]){
        const options=split?{cinema:Scene.phoenix,route:Relay.braid}:{}
        const t=split?11.25:15.18
        label=quality+(split?' split':' handover')
        const program=render(t,options)
        check(program.second&&program.partner===split,'missing second source')
        if(split)check(program.id===Scene.phoenix&&isMotif(program.second.id),'wrong partner')
        else check(program.id===Scene.orbit&&program.second.id===Scene.moon&&
          program.transition>0&&program.transition<1,'wrong outgoing picture')
        const a=pixels(),b=pixels(secondary),av=texture.version,bv=secondary.version
        check(compare(a,b).ratio>.01,'both buses show the same image')
        render(t,options)
        check(texture.version===av&&secondary.version===bv,'paused handover was uploaded twice')
        render(t+.24,options)
        check(secondary.version>bv&&compare(b,pixels(secondary)).ratio>.001,'stationary second source')
        render(t,options)
        check(same(a,pixels())&&same(b,pixels(secondary)),'handover replay changed pixels')
        const held=secondary.version
        const wall=render(11.25,{cinema:Scene.dragon,route:Relay.wall})
        check(!wall.second&&secondary.version===held,'unused second canvas still rendering')
      }
      const least=stats.reduce((a,b)=>a.ratio<b.ratio?a:b)
      return {count:stats.length,least:least.name+' '+(least.ratio*100).toFixed(2)+'%'}
    }
    const names=predicate=>entries.filter(([,id])=>predicate(id)).map(([name])=>name)
    return {names:plates.map(([name])=>name).sort(),generation:assets.generation,
      stories:names(isStory),motifs:names(isMotif)}
  })
  assert.deepEqual(loaded.names,expected)
  assert.equal(loaded.generation,expected.length)
  assert.deepEqual([...fetched].sort(),expected)
  assert.deepEqual(loaded.stories,stories)
  assert.deepEqual(loaded.motifs,motifs)
  for(const settings of [['High',1536,576],['Low',768,288],['Medium',1152,432],['Ultra',1536,576],['Ultra',768,288]]){
    if(settings[0]==='Ultra'&&settings[1]===768)await page.setViewportSize({width:390,height:844})
    const changes=await page.evaluate(options=>window.verify(options),settings)
    assert.equal(changes.count,stories.length+motifs.length)
    console.log(settings.join(' '),changes.count,'iris animations, smallest change',changes.least)
  }
  assert.deepEqual(await page.evaluate(()=>window.drawn()),expected)
  assert.deepEqual(errors,[])
  console.log('PASS 14 local WebP, 20 stories, 12 motifs, URLs, automatic cues, handovers, replay, pause and comfort settings')
}finally{
  await browser?.close()
  await server.close()
}
