// Run with Node 24 after npm run build:pages. All checks use the static files.
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import { config } from '../src/config/runtime.ts'
import { Director, silent } from '../src/engine/director.ts'
import { tracks } from '../src/audio/catalog.ts'
import { Program } from '../src/stage/program.ts'
import { shellPlan } from '../src/engine/fireworks.ts'
import { sceneId, relayId } from '../src/engine/repertoire.ts'

const server=await preview({configFile:false,build:{outDir:'dist-pages'},preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const base='http://127.0.0.1:'+server.httpServer.address().port+'/'
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,channel:process.env.BROWSER||'chrome',args:['--disable-gpu']})
const errors=[]
try {
 const page=await browser.newPage({viewport:{width:1366,height:950},locale:'zh-CN'})
 page.setDefaultTimeout(Number(process.env.BROWSER_TIMEOUT_MS)||60000)
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,170))})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(!r.url().startsWith(base)||r.method()!=='GET')errors.push('Unexpected request '+r.url().slice(0,160))})
 page.on('request',r=>{if(r.resourceType()==='media')errors.push('The guide should only load stills')})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>window.sent=s}}))
 await page.goto(base+'guide/?lang=zh-CN')
 await page.locator('#cards button').first().waitFor()
 await page.evaluate(()=>document.fonts.ready)
 const data=await page.evaluate(()=>JSON.parse(document.getElementById('data').textContent))
 assert.equal(Object.keys(data.shots).length,47)
 const images=await page.evaluate(async shots=>Promise.all(Object.values(shots).map(async src=>{
   const img=new Image();img.src=src;await img.decode()
   return [img.naturalWidth,img.naturalHeight]
 })),data.shots)
 for(const [w,h] of images)assert(w>=800&&Math.abs(w/h-16/9)<.01)
 await mkdir('.qa',{recursive:true})
 async function shot(name){
   await page.evaluate(async()=>{
    for(const img of document.images)img.loading='eager'
    await Promise.all([...document.images].map(img=>img.decode()))
    await new Promise(requestAnimationFrame)
   })
   await page.screenshot({path:'.qa/guide-'+name+'.jpg',quality:90,timeout:90000})
 }
 async function bounds(width,height,lang){
   await page.setViewportSize({width,height})
   const clipped=await page.evaluate(()=>{
     const off=[]
     for(const node of document.querySelectorAll('button,select,h1,.hero,header,footer,.card,.side,#image,a,.notice,.tabs,.adj,.caption,.spark')){
       const box=node.getBoundingClientRect()
       if(box.width>0&&(box.left<-.5||box.right>innerWidth+.5||node.scrollWidth>node.clientWidth+2))off.push(node.tagName+'/'+(node.id||node.className))
     }
     if(document.body.scrollWidth>innerWidth)off.push('body')
     return off
   })
   assert.deepEqual(clipped,[],lang+' '+width+'px layout: '+clipped)
 }
 const songList=await page.evaluate(()=>{
   const links=[]
   for(const option of document.getElementById('song').options){
     const menu=document.getElementById('song')
     menu.value=option.value;menu.dispatchEvent(new Event('change'))
     for(const card of document.getElementById('cards').children){
       card.click()
       links.push([option.value,document.getElementById('start').href,document.getElementById('desk').href])
     }
   }
   window.scrollTo(0,0)
   return links
 })
 let n=0,shells=0
 for(const song of data.songbook){
   const track=tracks.find(t=>t.id===song.id),d=new Director(),p=new Program()
   for(const cue of song.cues){
     const [id,start,desk]=songList[n++]
     assert.equal(id,song.id)
     assert.equal(start,base+'#track='+id+'&t='+cue.seek+'&seat=3')
     assert.equal(desk,start.replace('/#','/desk/#'))
     const t=cue.t+.01,state=d.cue(config.defaults,track,t,t,silent,true)
     d.protect(state)
     p.sample({...state,...d.frame})
     assert.equal(p.id,cue.id)
     assert.equal(p.route,cue.route)
     assert.ok(cue.seek<=cue.t&&cue.seek>=0)
     if(cue.fire!==undefined){
       assert.equal(shellPlan(d.frame,4096,false,false).form,data.forms[cue.fire])
       assert.ok(Math.abs(cue.t-cue.seek-2.5)<.002)
       shells++
     }
   }
 }
 assert.equal(n,85);assert.equal(shells,7)
 console.log('PASS',n,'show and desk links,',shells,'shells')
 await page.selectOption('#song','tide')
 await shot('wide')
 for(const lang of ['zh-CN','en','zh-TW','ja','ko']){
   await page.selectOption('#language',lang)
   assert.equal(await page.locator('html').getAttribute('lang'),lang)
   assert.equal(await page.title(),data.translations[lang].site)
   for (const [link,video] of [['stageFilm','stage'],['patternFilm','patterns']]) {
     assert.equal(await page.locator('#'+link).getAttribute('href'),
       'https://zawsstt.github.io/LUMEN-Stage/film/?v='+video+'&lang='+lang)
   }
   for(const [w,h] of [[320,568],[390,844],[844,390],[1366,950]])await bounds(w,h,lang)
   await page.locator('#custom').click()
   await page.selectOption('#art','22')
   await page.selectOption('#relay','3')
   await page.locator('[data-n="48"]').click()
   for(const [w,h] of [[1366,950],[844,390],[390,844],[320,568]])await bounds(w,h,lang)
   if(lang==='en'||lang==='zh-CN'||lang==='ko')await shot(lang)
   const selected=await page.locator('#start').getAttribute('href')
   assert(selected.endsWith('&seat=3&scene=shutter&relay=rows&length=48'))
   await page.locator('#copy').click()
   assert.equal(await page.evaluate(()=>window.sent),selected)
   await page.selectOption('#language',lang==='en'?'ko':'en')
   assert.ok(await page.locator('#toast').isHidden())
   assert.equal(await page.locator('#start').getAttribute('href'),selected)
   await page.locator('#set').click()
 }
 await page.locator('#custom').click()
 for(const [filter,count] of [['motif',12],['story',20],['all',32]]){
   await page.locator('[data-filter="'+filter+'"]').click()
   assert.equal(await page.locator('#cards .card').count(),count)
 }
 const links=await page.evaluate(()=>{
   const href=document.getElementById('start'),out=new Set()
   const choose=(name,value)=>{const menu=document.getElementById(name);menu.value=value;menu.dispatchEvent(new Event('change'))}
   for(const option of document.getElementById('art').options){
     choose('art',option.value)
     for(const item of document.getElementById('relay').options){
       choose('relay',item.value)
       for(const span of document.getElementById('durations').children){
         span.click();out.add(href.href)
       }
     }
   }
   return [...out]
 })
 assert.equal(links.length,864)
 for(const link of links){
   const q=new URLSearchParams(new URL(link).hash.slice(1))
   assert.ok(sceneId(q.get('scene'))>0&&relayId(q.get('relay'))>0)
   assert.ok(['16','32','48'].includes(q.get('length')))
 }
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:null}))
 await page.click('#copy')
 assert.equal(await page.locator('#fallback').inputValue(),await page.locator('#start').getAttribute('href'))
 assert.deepEqual(errors,[])
 console.log('PASS',links.length,'combinations, 47 local photos, 5 languages, clipboard fallback')
}finally{
 await browser.close()
 await new Promise(resolve=>server.httpServer.close(resolve))
}
