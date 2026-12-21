import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const b=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true})
const issues=[]
try{
  const p=await b.newPage({viewport:{width:1440,height:900}})
  p.on('pageerror',e=>issues.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith('file:'))issues.push(r.url())})
  await p.goto(pathToFileURL('docs/逐帧看灯.html').href)
  await p.waitForFunction(()=>document.querySelector('video').readyState>=2)
  const ready=()=>p.waitForFunction(()=>!document.querySelector('video').seeking)
  const cue=async name=>{
    await p.locator('nav button').filter({hasText:name}).click()
    await ready()
    const state=await p.evaluate(()=>{
      const video=document.querySelector('video')
      return {time:video.currentTime,paused:video.paused,
        ...Object.fromEntries(['screenCount','litHeads','impulse','position','original','flashRoute'].map(id=>[id,document.getElementById(id).textContent]))}
    })
    // file:// siblings have opaque origins. Read the composited screenshot
    // in the harness, keeping the viewer itself fully usable offline.
    const photo=await p.locator('video').screenshot()
    const signal=await sharp(photo).resize(80,45).extract({left:38,top:22,width:4,height:4}).greyscale().raw().toBuffer()
    state.signal=signal.reduce((a,b)=>a+b,0)/signal.length
    assert.ok(state.paused)
    console.log(name,state.position,state.screenCount,state.impulse,state.litHeads,state.signal)
    return state
  }
  const held=await cue('收至圆心')
  assert.equal(held.position,'00:29.979')
  assert.ok(held.signal>35&&held.screenCount==='38'&&held.litHeads==='0')
  const hit=await cue('螺旋起亮')
  assert.ok(hit.signal>held.signal+45&&hit.impulse==='166'&&hit.litHeads==='48')
  assert.equal(hit.flashRoute,'纹理提亮')
  assert.equal(await p.locator('#live').getAttribute('href'),'http://127.0.0.1:4173/#track=tide&t=28.021&seat=3')
  await p.click('#next');await ready()
  assert.equal(await p.locator('#position').innerText(),'00:30.042')
  await p.click('#back');await ready()
  assert.equal(await p.locator('#position').innerText(),hit.position)
  const glow=await cue('流光过翼')
  assert.ok(glow.signal>90&&glow.signal<hit.signal-15&&glow.screenCount==='166'&&+glow.litHeads>0)
  assert.match(glow.flashRoute,/余辉/)
  const wall=await cue('合屏')
  assert.ok(wall.screenCount==='166'&&wall.impulse==='0'&&wall.signal>90)
  await p.locator('#speed').selectOption('.25')
  await p.click('#play')
  await p.waitForFunction(t=>document.querySelector('video').currentTime>t+.08,wall.time)
  await p.click('#play')
  const fire=await cue('烟花齐射')
  assert.ok(fire.original.startsWith('01:45.'))
  assert.match(await p.locator('#live').getAttribute('href'),/t=103\.\d+&seat=3$/)
  await cue('四点落光')
  assert.match(await p.locator('#live').getAttribute('href'),/seat=7$/)
  for(const [id,width,height] of [['wide',1440,900],['compact',1366,768],['phone',390,844]]){
    await p.setViewportSize({width,height})
    await cue('合屏')
    const bounds=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight])
    console.log(id,bounds)
    await p.screenshot({path:'.qa/review-'+id+'.jpg',quality:92,fullPage:true})
    assert.ok(bounds[0]<=width)
  }
  assert.deepEqual(issues,[])
}finally{await b.close()}
