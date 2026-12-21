// This page must also run on an unserved local filesystem.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {config} from '../src/config/runtime.ts'
import {parsePreset,preset} from '../src/config/domains.ts'
import {looks} from '../src/config/schema.ts'
import sharp from 'sharp'
import {moments} from '../dev/moments.mjs'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const ids=Object.keys(looks).slice(2)
  const samples=[],tiles=[]
  await page.goto(pathToFileURL('docs/Look色卡.html').href)
  const hero=page.locator('#hero')
  async function image(){
    await hero.evaluate(el=>el.decode())
    return await hero.evaluate(el=>[el.naturalWidth,el.naturalHeight,el.alt])
  }
  // Measure the actual decoded proof, after the colour-book encoder. A thin
  // white glint is fine. A white panel with no surviving motif is not.
  async function measure(id,mode,instant){
    const {mean,spread,hot,colour}=await hero.evaluate(img=>{
      const c=document.createElement('canvas')
      const ctx=c.getContext('2d')
      c.width=c.height=92
      ctx.drawImage(img,594,353,92,92,0,0,92,92)
      const a=ctx.getImageData(0,0,92,92).data
      const y=[]
      let sum=0,white=0,chroma=0
      for(let i=0;i<a.length;i+=4){
        const Y=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2]
        y.push(Y);sum+=Y
        if(Y>230)white++
        chroma+=Math.max(a[i],a[i+1],a[i+2])-Math.min(a[i],a[i+1],a[i+2])
      }
      y.sort((a,b)=>a-b)
      return {mean:Math.round(sum/y.length),spread:Math.round(y[Math.floor(.92*y.length)]-y[Math.floor(.08*y.length)]),
        hot:Math.round(100*white/y.length),colour:Math.round(chroma/y.length)}
    })
    samples.push({id,mode,instant,mean,spread,hot,colour})
    assert.ok(mean>20&&mean<240&&spread>18,id+' '+mode+' '+instant+' '+JSON.stringify(samples.at(-1)))
    if(mode==='wall'&&instant){
      const photo=await hero.evaluate(img=>img.src.split(',')[1])
      const input=await sharp(Buffer.from(photo,'base64')).resize(240,135).extract({left:0,top:38,width:240,height:72}).png().toBuffer()
      tiles.push({input,left:(instant-1)*242,top:ids.indexOf(id)*74})
    }
  }
  const shot=async key=>{
    const b=await page.screenshot({quality:93,type:'jpeg',fullPage:true})
    await sharp(b).resize({width:960,withoutEnlargement:true}).jpeg({quality:94}).toFile('.qa/lookbook-'+key+'.jpg')
    const w=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth])
    assert.ok(w[1]<=w[0],'Horizontal page overflow '+w)
  }
  assert.equal(await page.locator('#strip button').count(),ids.length)
  assert.deepEqual(await image(),[1280,720,'冰蓝螺旋 · 合屏'])
  await shot('wide')
  for(const [i,id] of ids.entries()){
    await page.locator('#strip button').nth(i).click()
    const title=await page.locator('h1').innerText()
    assert.equal(title,looks[id])
    for(const [idx,moment] of moments.entries()){
      const suffix=idx?' · '+moment.label:''
      assert.deepEqual(await image(),[1280,720,title+' · 合屏'+suffix])
      assert.equal(await page.locator('#time').textContent(),'00:'+moment.time.toFixed(3))
      await measure(id,'wall',idx)
      await page.keyboard.down('Space')
      assert.deepEqual(await image(),[1280,720,title+' · 分区'+suffix])
      assert.notEqual(await page.locator('#main').textContent(),'全景画布')
      await measure(id,'split',idx)
      await page.keyboard.up('Space')
      assert.equal((await image())[2],title+' · 合屏'+suffix)
      await page.keyboard.press('ArrowDown')
    }
    for(const mode of ['wall','split']){
      const [,peak,glow,settle]=samples.filter(s=>s.id===id&&s.mode===mode)
      assert.ok(peak.spread>=45&&peak.hot<65,id+' '+mode+' lost texture on the downbeat')
      assert.ok(peak.mean-glow.mean>=25,id+' '+mode+' lost the accent')
      assert.ok(glow.mean>55&&settle.mean>55,id+' '+mode+' unexpectedly dark after the downbeat')
    }
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
    const content=await readFile(await download.path(),'utf8')
    assert.equal(download.suggestedFilename(),id+'.json')
    assert.deepEqual(parsePreset(JSON.parse(content)),preset(config,id))
  }
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#id').textContent(),'L02')
  await page.keyboard.press('ArrowLeft')
  await page.locator('#split').click()
  const control=page.locator('#hold')
  await control.hover()
  await page.mouse.down()
  assert.equal((await image())[2],'终场 · 合屏')
  await page.mouse.move(22,22)
  await page.mouse.up()
  await page.waitForFunction(()=>document.querySelector('#split').getAttribute('aria-pressed')==='true')
  await page.setViewportSize({width:1366,height:768})
  await page.keyboard.press('ArrowUp')
  assert.equal((await image())[2],'终场 · 分区 · 回落')
  await shot('compact')
  await page.setViewportSize({width:768,height:1024})
  await page.locator('#wall').click()
  await page.locator('#moments button').nth(1).click()
  assert.equal((await image())[2],'终场 · 合屏 · 首击')
  await shot('tablet')
  await page.setViewportSize({width:390,height:844})
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowRight')
  await page.locator('#moments button').nth(2).click()
  await shot('phone')
  await page.setViewportSize({width:320,height:760})
  await shot('narrow')
  assert.deepEqual(errors,[])
  await sharp({create:{width:724,height:ids.length*74-2,channels:3,background:'#070910'}})
    .composite(tiles).jpeg({quality:96}).toFile('.qa/book-accents.jpg')
  await writeFile('docs/colour-check.json',JSON.stringify({moments,samples},null,2)+'\n')
  console.log('PASS',ids.length,'factory JSONs,',samples.length,'full-size plates, press / release, keyboard, 5 viewports, zero remote requests')
}finally{await browser.close()}
