// End-to-end checks on actual built assets. No external network or input devices.
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

await mkdir('.qa',{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
const errors=[]
function wave(duration=32){
  const rate=22050,len=rate*duration,buf=Buffer.alloc(44+len*2)
  buf.write('RIFF');buf.writeUInt32LE(36+len*2,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16)
  buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28)
  buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(len*2,40)
  for(let i=0;i<len;i++){
    const t=i/rate,p=t%.5
    buf.writeInt16LE(Math.round((t%64<16?4500:20000)*Math.exp(-p*18)*Math.sin(p*430)),44+i*2)
  }
  return buf
}
async function run(panel,small=false){
  const label=small?'mobile':panel?'desk':'public'
  const server=await preview({build:{outDir:panel?'dist-panel':'dist'},preview:{host:'127.0.0.1',port:0},logLevel:'error'})
  const context=await browser.newContext({viewport:small?{width:390,height:844}:{width:1366,height:768},isMobile:small,hasTouch:small})
  const page=await context.newPage()
  // The local gateway owns localhost and 127.0.0.1. Its HTML must be fetched
  // from the running launcher to expose the active adapters. Use a separate
  // secure loopback origin for the static site's offline navigation test.
  const host=!panel&&!small?'stage.localhost':'127.0.0.1'
  const url='http://'+host+':'+server.httpServer.address().port+'/'
  const snap=async name=>{await wait(260);await page.screenshot({path:'.qa/'+label+'-'+name+'.jpg',quality:90,timeout:30000})}
  const wait=ms=>page.waitForTimeout(ms)
  const btn=name=>page.getByRole('button',{name,exact:true})
  const click=async text=>page.getByText(text,{exact:true}).first().click()
  // Software rendering may compete with the audio worker on CI machines.
  const timeoutMs = Number(process.env.BROWSER_TIMEOUT_MS ?? 10000)
  assert.ok(Number.isSafeInteger(timeoutMs) && timeoutMs > 0, 'BROWSER_TIMEOUT_MS must be a positive integer')
  page.setDefaultTimeout(timeoutMs)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>{if(!r.url().startsWith('blob:'))console.log('Failed:',r.url(),r.failure())})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  page.on('request',r=>{if(r.method()!=='GET'||(r.url().startsWith('http')&&!r.url().startsWith(url)))errors.push('Unexpected request: '+r.url())})
  if(small)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined,configurable:true}))
  const withCamera=!panel&&!small
  if(withCamera)await page.addInitScript(()=>{
    // Keep the system clipboard intact while exercising the real share action.
    window.linkWrites=0
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.sharedLink=text;window.linkWrites++}},configurable:true})
  })
  try{
    await page.goto(url+(withCamera?'#track=tide&t=27.021&seat=3':''))
    await page.locator('.enter').waitFor()
    await wait(300);await snap('gate')
    const now=Date.now()
    await page.locator('.enter').click()
    await page.locator('body.inside').waitFor({state:'attached',timeout:Math.max(25000,timeoutMs)})
    console.log(label,'entry',Date.now()-now,'ms')
    await wait(1480);await snap('live')
    if(!panel)assert.equal(await page.locator('.mixdesk').count(),0)
    if(withCamera){
      assert.match(await page.locator('.map span').innerText(),/FOH/)
      await btn('拍照模式').click()
      await click('复制此刻链接')
      const sent=new URL(await page.evaluate(()=>window.sharedLink))
      const stamp=new URLSearchParams(sent.hash.slice(1))
      assert.equal(stamp.get('track'),'tide')
      assert.equal(stamp.get('seat'),'3')
      assert.match(stamp.get('t'),/^\d+\.\d{3}$/)
      assert.ok(+stamp.get('t')>=27.021)
      await btn('关闭').click()
    }
    await btn('打开现场曲库').click()
    // Freeze transport before searching. The end of the current song must
    // not consume the queued item between the two button clicks on slow CI.
    await btn('暂停').click()
    await btn('播放').waitFor()
    await snap('library')
    const search=page.getByLabel('搜索',{exact:true})
    await search.fill('lx')
    assert.equal(await page.locator('.song').count(),2)
    await search.fill('')
    await btn('加入队列 Halide').click()
    await btn('队列 1').waitFor()
    await btn('下一首').click()
    await page.locator('.player b',{hasText:'Halide'}).waitFor()
    await btn('收起曲库').click()
    await click('自定义')
    await snap('upload')
    const duration=panel||small?32:240
    const fixture=wave(duration)
    // Keep the end-to-end wall time, but separately measure the interval
    // experienced by the app after the browser delivers its local File.
    await page.evaluate(()=>{
      const input=document.querySelector('input[type=file][accept*="mp3"]')
      input.addEventListener('change',()=>{
        const start=performance.now()
        const observer=new MutationObserver(()=>{
          if(document.querySelector('.timeline')){
            window.fileElapsed=performance.now()-start
            observer.disconnect()
          }
        })
        observer.observe(document.body,{childList:true,subtree:true})
      },{once:true,capture:true})
    })
    const analysis=Date.now()
    await page.locator('input[type=file][accept*="mp3"]').setInputFiles({name:'Pulse.wav',mimeType:'audio/wav',buffer:fixture})
    await page.locator('.timeline').waitFor()
    console.log(label,duration+'s WAV to timeline',Date.now()-analysis,'ms')
    const fileMs=await page.evaluate(()=>Math.round(window.fileElapsed))
    assert.ok(Number.isFinite(fileMs))
    console.log(label,'change event to timeline',fileMs,'ms')
    await snap('score')
    await click('开始演出')
    await page.locator('.rail',{hasText:'Pulse'}).waitFor()
    if(withCamera){
      // Slow software renderers can run past the end of the fixture during
      // the camera tour. Test the active local track before changing seats.
      await btn('拍照模式').click()
      assert.match(await page.locator('.rail').textContent(),/Pulse/)
      const prior=await page.evaluate(()=>{
        new MutationObserver((_,observer)=>{
          if(document.querySelector('output.toast')?.textContent==='本地歌曲仅可分享照片'){
            window.localShareDenied=true
            observer.disconnect()
          }
        }).observe(document.body,{subtree:true,childList:true,characterData:true})
        return [window.linkWrites,window.sharedLink]
      })
      assert.equal(prior[0],1)
      await click('复制此刻链接')
      await page.waitForFunction(()=>window.localShareDenied)
      assert.deepEqual(await page.evaluate(()=>[window.linkWrites,window.sharedLink]),prior,'Local file must not be shared')
      await btn('关闭').click()
      console.log('Local share declined on Pulse, clipboard untouched')
    }
    await btn('设置').click()
    const settings=page.locator('.pane.pop')
    const scene=settings.getByLabel('联屏画面')
    const trim=page.getByRole('slider',{name:'灯光提前量'})
    assert.equal(await scene.locator('option').count(),34)
    assert.equal(await scene.locator('optgroup').nth(0).locator('option').count(),20)
    assert.equal(await scene.locator('optgroup').nth(1).locator('option').count(),12)
    const relay=settings.getByLabel('分块联动'),length=settings.getByLabel('单景时长')
    assert.equal(await relay.locator('option').count(),10)
    await scene.selectOption({label:'朱雀振翅'})
    await relay.selectOption({label:'三排接力'})
    await length.selectOption({label:'48 拍'})
    assert.deepEqual(await Promise.all([scene.inputValue(),relay.inputValue(),length.inputValue()]),['21','3','3'])
    await scene.selectOption({label:'经典图案'})
    await relay.waitFor({state:'detached'})
    await scene.selectOption({label:'赤金光阑'})
    await relay.selectOption({label:'跟随乐句'})
    await length.selectOption({label:'自动时长'})
    await scene.selectOption({label:'游龙逐珠'})
    assert.equal(await scene.inputValue(),'1')
    await trim.press('ArrowRight')
    assert.equal(await trim.inputValue(),'5')
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('lumen-comfort')).lightOffset),5)
    await snap('settings')
    await btn('归零').click()
    assert.equal(await trim.inputValue(),'0')
    await scene.selectOption({label:'自动选景'})
    await btn('关闭').click()
    if(small){
      await page.setViewportSize({width:844,height:390});await wait(550)
      await btn('打开现场曲库').click();await snap('landscape')
    }else if(!panel){
      await page.keyboard.press('h')
      for(const id of [1,2,3,4,5,6,7]){
        await page.keyboard.press(''+id);await wait(1600);await snap('cam'+id)
      }
      await page.keyboard.press('h')
      await btn('拍照模式').click()
      const [download]=await Promise.all([page.waitForEvent('download'),click('拍摄并保存')])
      assert.match(download.suggestedFilename(),/\.jpg$/)
      await page.evaluate(()=>navigator.serviceWorker.ready)
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
      await context.setOffline(true)
      const offline=await page.reload()
      assert.ok(offline?.ok()&&offline.fromServiceWorker(),'Offline entry must come from the static show cache')
      await page.locator('.enter').waitFor()
      await page.locator('.enter').click()
      await page.locator('body.inside').waitFor({state:'attached'})
      assert.match(await page.locator('.map span').innerText(),/FOH/)
    }else{
      await page.keyboard.press('Control+Shift+d')
      await page.getByLabel('指定 Look').selectOption('L08')
      await click('记录 A')
      await page.getByLabel('指定 Look').selectOption('L02')
      const hold=page.getByText('按住看 A',{exact:true})
      await hold.hover()
      await page.mouse.down()
      await page.locator('.mixdesk.desk-in-a').waitFor()
      await page.mouse.up()
      await page.locator('.mixdesk.desk-in-a').waitFor({state:'detached'})
      assert.equal(await page.locator('.desk-before canvas').count(),0)
      await click('卷帘')
      await page.locator('.desk-before canvas').waitFor()
      await wait(400);await snap('reveal')
      await click('退出卷帘')
      await page.locator('.desk-before canvas').waitFor({state:'detached'})
      assert.equal(await page.getByText('固化 JSON',{exact:true}).count(),0)
      const [preset]=await Promise.all([page.waitForEvent('download'),click('下载 JSON')])
      assert.equal(preset.suggestedFilename(),'L02.json')
      await click('交回引擎')
      await page.keyboard.press('Backquote')
      await btn('设置').click()
      for(const q of ['Low','Medium','Ultra','High']){
        await settings.getByLabel('画质档位').selectOption(q)
        await wait(650)
        console.log(q, await page.locator('#field').evaluate(c=>[c.width,c.height]))
      }
    }
    console.log(label,'ok')
  }catch(e){
    console.error(errors)
    await snap('failure').catch(()=>{})
    throw e
  }finally{
    await context.close()
    await new Promise(resolve=>server.httpServer.close(resolve))
  }
}
try{
  if(!process.argv[2]||process.argv[2]==='mobile')await run(false,true)
  if(!process.argv[2]||process.argv[2]==='panel')await run(true)
  if(!process.argv[2]||process.argv[2]==='public')await run(false)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
