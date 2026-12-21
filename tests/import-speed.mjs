// Isolate in-app work from Playwright's binary transfer. Use a browser File
// with four minutes of PCM. The page makes no requests outside the origin.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const test=process.argv.includes('--inside')
const server=await createServer({server:{host:'127.0.0.1',port:5197,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  const root=server.resolvedUrls.local[0]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(root))errors.push(r.url())})
  if(test){
    await page.goto(root);await page.locator('.enter').click()
    await page.locator('body.inside').waitFor({state:'attached'})
    await page.getByText('自定义',{exact:true}).click()
    await page.getByRole('heading',{name:'自定义演出'}).waitFor()
  }else{
    await page.route('**/__import-measure.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
    await page.goto(root+'__import-measure.html')
  }
  const runs=await page.evaluate(async test=>{
    const ctx=test?null:new OfflineAudioContext(2,1,48000)
    const {session:s,desk}=test?await import('/src/session.svelte.ts'):{}
    const load=test?null:(await import('/src/audio/local.ts')).readLocal
    const data=[]
    for(const [rate,channels] of [[22050,1],[44100,2],[48000,2]]){
      const seconds=240,n=seconds*rate
      const bytes=new ArrayBuffer(44+n*2*channels),view=new DataView(bytes)
      const word=(off,s)=>[...s].forEach((c,j)=>view.setUint8(off+j,c.charCodeAt(0)))
      const u16=(p,v)=>view.setUint16(p,v,true),u32=(p,v)=>view.setUint32(p,v,true)
      word(0,'RIFF');u32(4,bytes.byteLength-8);word(8,'WAVEfmt ');u32(16,16)
      u16(20,1);u16(22,channels);u32(24,rate);u32(28,rate*channels*2);u16(32,channels*2)
      u16(34,16);word(36,'data');u32(40,bytes.byteLength-44)
      const samples=new Int16Array(bytes,44)
      for(let i=0;i<n;i++){
        const t=i/rate,p=t%.5
        const v=Math.round((t%64<16?4500:20000)*Math.exp(-p*18)*Math.sin(p*430))
        for(let c=0;c<channels;c++)samples[channels*i+c]=v
      }
      const song=new File([bytes],'Wave.wav',{type:'audio/wav'})
      for(const repeat of [false,true]){
        const t=performance.now(),steps={}
        let bpm,genre
        if(test){
          await s.analyze(song)
          if(!desk.upload)throw Error(desk.failed||'No analysis')
          await new Promise(ok=>requestAnimationFrame(ok))
          if(!document.querySelector('.timeline'))throw Error('Timeline did not mount')
          bpm=desk.upload?.bpm;genre=desk.upload?.genre
        }else{
          const set=await load(ctx,song,new AbortController().signal,p=>{
            const key=p===.04?'probe':p===.1?'hash':p===.2?'decode':p>=.3&&p<.4?'pcm':p>=.8&&p<1?'fft':'total'
            if(!steps[key]||key==='total')steps[key]=Math.round(performance.now()-t)
          })
          const track=set.arrange({buildThreshold:.3,dropThreshold:.5})
          bpm=track.bpm;genre=track.genre
        }
        data.push({rate,channels,seconds,repeat,ms:Math.round(performance.now()-t),bpm,genre,steps})
      }
    }
    return data
  },test)
  for(const r of runs){
    console.log(JSON.stringify(r))
    assert.equal(r.genre,'自定义')
    assert.ok(Math.abs(r.bpm-120)<.1)
  }
  assert.deepEqual(errors,[])
  await writeFile(test?'docs/import-speed.json':'.qa/import-speed.json',JSON.stringify(runs,null,2)+'\n')
}finally{await browser.close();await server.close()}
