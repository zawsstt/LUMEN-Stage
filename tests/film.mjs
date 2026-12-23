// Run after build:pages with node tests/film.mjs [directory containing film/].
// The two extra recordings are not bundled. Test each when provided locally.
import assert from 'node:assert/strict'
import {existsSync, mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {preview} from 'vite'

const outDir=resolve(process.argv[2]||'dist-pages')
const films=[
  {id:'trailer',src:'LUMEN-Mobile.mp4',poster:'launch.jpg',duration:60},
  {id:'study',src:'LUMEN-LED-Master.mp4',poster:'dragon-led.jpg',duration:52.5}
]
const order=['shutter','mercury','tunnel','spectrum','sails','ridges','skyline','poles','scales','lenses','speedway','crystals']
const optional=[
  {id:'patterns',src:'LUMEN-LED-Patterns.mp4',poster:'../guide/assets/shutter.webp',duration:90},
  {id:'stage',src:'LUMEN-LED-Choreography.mp4',poster:'../guide/assets/fire-crown.webp',duration:41.25},
  {id:'stage',src:'LUMEN-LED-Choreography-720p.mp4',poster:'../guide/assets/fire-crown.webp',duration:41.25,mobile:true}
]
for(const film of optional){
  if(process.env.LUMEN_TEST_RECORDINGS==='1'||existsSync(resolve(outDir,'film',film.src)))films.push(film)
}
for(const file of ['index.html',...films.flatMap(f=>[f.src,f.poster])]){
  assert.ok(existsSync(resolve(outDir,'film',file)),'Missing film/'+file+' in '+outDir)
}
const server=await preview({configFile:false,build:{outDir},preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const origin='http://127.0.0.1:'+server.httpServer.address().port
const base=origin+'/film/'
const executablePath=process.env.BROWSER_PATH||(!process.env.BROWSER&&existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
let browser
try{
  browser=await chromium.launch({executablePath,channel:executablePath?undefined:process.env.BROWSER||'chrome',
    args:['--disable-webgl','--disable-background-networking']})
  for(const {id,src,poster,duration,mobile} of films){
    const wall=id==='study',stage=id==='stage',patterns=id==='patterns'
    const points=stage?[0,3.75,11.25,18.75,22.5,28.125]:Array.from({length:patterns?12:wall?7:0},(_,i)=>i*7.5)
    const offset=stage?28.125:patterns?75:wall?15:0
    // Start with a cold cache per film so an accidental second preload is visible.
    const page=await browser.newPage({reducedMotion:'reduce',locale:'en-US',serviceWorkers:'block',
      viewport:mobile?{width:390,height:844}:{width:1366,height:900}})
    page.setDefaultTimeout(Number(process.env.BROWSER_TIMEOUT_MS||15000))
    const requests=new Set(),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{
      if(new URL(r.url()).pathname.endsWith('.mp4'))requests.add(r.url())
    })
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    await page.goto(base+(points.length?'?v='+(wall?'led':id)+'&t='+offset+'&lang=zh-CN':''))
    await page.waitForFunction(t=>{
      const v=document.querySelector('video')
      return v.error||v.readyState>=1&&!v.seeking&&Math.abs(v.currentTime-t)<.1
    },offset)
    const video=page.locator('video')
    const metadata=await video.evaluate(v=>[v.error?.message||null,v.currentSrc,v.poster,v.duration,v.paused])
    assert.deepEqual(metadata,[null,base+src,new URL(poster,base).href,duration,true])
    assert.equal(await page.locator('.films [aria-current="page"]').getAttribute('id'),id)
    assert.equal(await page.locator('#language').inputValue(),points.length?'zh-CN':'en')
    assert.deepEqual(await page.locator('#download').evaluate(a=>[a.href,a.download]),[base+src,src])
    assert.equal(await page.locator('#chapters button').count(),points.length)
    if(stage){
      const other='LUMEN-LED-Choreography'+(mobile?'':'-720p')+'.mp4'
      assert.deepEqual(await page.locator('#other').evaluate(a=>[a.href,a.download]),[base+other,other])
    }
    await page.click('#start')
    await page.waitForFunction(t=>{
      const v=document.querySelector('video')
      return !v.paused&&!v.muted&&v.volume>0&&v.currentTime>t+.25&&
        v.webkitAudioDecodedByteCount>0&&v.getVideoPlaybackQuality().totalVideoFrames>0
    },offset)
    if(points.length){
      const cues=wall?[33.75,22.5,7.5,15,82.5,90,75]:points.map(t=>t+(stage?93.75:30))
      for(const [i,cue] of cues.entries()){
        await page.locator('#chapters button').nth(i).click()
        await page.waitForFunction(([i,t])=>{
          const v=document.querySelector('video')
          return !v.paused&&!v.seeking&&v.currentTime>=t&&v.currentTime<t+2&&
            document.querySelectorAll('#chapters button')[i].matches('[aria-current="time"]')
        },[i,points[i]])
        assert.equal(new URL(page.url()).searchParams.get('t'), String(points[i]))
        const hash='#track=tide&t='+cue+'&seat=3'+(patterns?'&scene='+order[i]+'&relay=wall&length=16':'')
        assert.deepEqual(await page.locator('nav a').evaluateAll(links=>links.map(a=>a.href)),
          [origin+'/'+hash,origin+'/desk/'+hash])
      }
    }
    await video.evaluate(v=>v.pause())
    if(process.env.LUMEN_TEST_SNAPSHOTS==='1'){
      mkdirSync('.qa',{recursive:true})
      await page.screenshot({path:'.qa/film-'+src.replace('.mp4','.jpg'),quality:90,timeout:90000})
    }
    await page.setViewportSize({width:320,height:680})
    const labels=new Set()
    for(const lang of ['en','zh-CN','zh-TW','ja','ko']){
      await page.selectOption('#language',lang)
      const layout=await page.evaluate(()=>({
        lang:document.documentElement.lang,overflow:document.documentElement.scrollWidth-innerWidth,
        links:[...document.querySelectorAll('.films a')].map(a=>new URL(a.href).searchParams.get('lang')),
        label:document.querySelector('#download').textContent
      }))
      assert.equal(layout.lang,lang)
      assert.equal(new URL(page.url()).searchParams.get('lang'),lang)
      assert.equal(layout.overflow,0,src+' overflows in '+lang)
      assert.deepEqual(layout.links,[lang,lang,lang,lang])
      assert.equal(await page.locator('#guide').evaluate(a=>new URL(a.href).searchParams.get('lang')),lang)
      labels.add(layout.label)
    }
    assert.equal(labels.size,5)
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#download')])
    assert.deepEqual([download.url(),download.suggestedFilename()],[base+src,src])
    await download.cancel()
    assert.deepEqual([...requests],[base+src])
    assert.deepEqual(errors,[])
    await page.close()
    console.log('PASS',src,duration+'s, audio/video playback, download, 5 locales at 320px,',points.length,'chapters')
  }
}finally{
  await browser?.close()
  await server.close()
}
