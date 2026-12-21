// Check the actual automatic capture and download path in both renderers.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {preview} from 'vite'
import {chromium} from 'playwright-core'
import sharp from 'sharp'

const server=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const url='http://127.0.0.1:'+server.httpServer.address().port+'/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
  for(const gl of [false,true]){
    const p=await browser.newPage({viewport:{width:1280,height:720}})
    const exact=name=>p.getByRole('button',{name,exact:true})
    const issues=[],photos=[]
    try{
    p.on('pageerror',e=>issues.push(e.message))
    p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,200))})
    p.on('request',r=>{if(/\/photo-.*\.js/.test(r.url()))photos.push(r.url())})
    await p.addInitScript(gl=>{
      if(gl)Object.defineProperty(navigator,'gpu',{value:undefined})
      const real=HTMLCanvasElement.prototype.toBlob
      window.jpegCalls=0
      HTMLCanvasElement.prototype.toBlob=function(callback,mime,...args){
        if(mime==='image/jpeg')window.jpegCalls++
        return real.call(this,callback,mime,...args)
      }
    },gl)
    await p.goto(url+'#track=tide&t=104&seat=3')
    await p.locator('.enter').click()
    await p.locator('body.inside').waitFor({state:'attached'})
    await p.locator('.toast',{hasText:'已捕捉高潮画面'}).waitFor({timeout:12000})
    assert.equal(await p.evaluate(()=>window.jpegCalls),0)
    assert.equal(photos.length,0)
    await exact('打开现场曲库').click()
    await exact('暂停').click()
    await exact('下一首').click()
    await p.locator('.player b',{hasText:'Halide'}).waitFor()
    await exact('收起曲库').click()
    await exact('拍照模式').click()
    const thumb=p.locator('canvas[aria-label="高光"]')
    await thumb.waitFor()
    await p.waitForFunction(()=>{
      const el=document.querySelector('canvas[aria-label="高光"]')
      const pixels=el.getContext('2d').getImageData(0,0,el.width,el.height).data
      return pixels.some((v,i)=>i%4!==3&&v>145)
    })
    assert.equal(await p.evaluate(()=>window.jpegCalls),0)
    const save=p.getByText('保存上一张高光',{exact:true})
    async function download(){
      const [file]=await Promise.all([p.waitForEvent('download'),save.click()])
      assert.equal(file.suggestedFilename(),'LUMEN-tide.jpg')
      return readFile(await file.path())
    }
    const a=await download(),b=await download()
    assert.ok(a.equals(b),'Saving again must not stack filters or captions')
    assert.equal(await p.evaluate(()=>window.jpegCalls),2)
    const image=sharp(a)
    const {width,height}=await image.metadata()
    const {channels}=await image.stats()
    assert.ok(channels[0].stdev>15&&channels[2].stdev>15)
    assert.deepEqual(issues,[])
    await writeFile('.qa/kept-'+(gl?'gl':'gpu')+'.jpg',a)
    console.log('PASS',gl?'WebGL 2':'default',width,height,'zero automatic JPEGs, same image after song change and two saves')
    }catch(error){
      console.error(gl?'WebGL 2':'default',p.url(),issues,await p.locator('body').innerText(),await p.evaluate(()=>window.jpegCalls))
      await p.screenshot({path:'.qa/highlight-failed.png'})
      throw error
    }finally{await p.close()}
  }
}finally{await browser.close();await new Promise(ok=>server.httpServer.close(ok))}
