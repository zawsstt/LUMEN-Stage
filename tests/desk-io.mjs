// Local integration of the actual bridge and transport. getUserMedia is
// replaced before loading the page. No microphone hardware or audio upload.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1',port:5198,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const root=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1280,height:800}})
  p.setDefaultTimeout(18000)
  const errors=[]
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(r.method()!=='GET'||r.url().startsWith('http')&&!r.url().startsWith(root))errors.push(r.url())})
  await p.addInitScript(()=>{
    window.counts={source:0,decode:0,arrange:0,rebuild:0,lock:0}
    Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async options=>{
      if(options.audio!==true||options.video!==false)throw Error('Unexpected capture constraints')
      const context=window.s.audio.ctx
      const tone=context.createOscillator(),gain=context.createGain()
      const input=context.createMediaStreamDestination()
      gain.gain.value=.09
      tone.frequency.value=375
      tone.connect(gain).connect(input)
      tone.start()
      window.synthetic={tone,track:input.stream.getAudioTracks()[0]}
      window.counts.source++
      return input.stream
    }})
  })
  await p.goto(root+'#track=tide&t=15&seat=3')
  await p.locator('.enter').click()
  await p.locator('body.inside').waitFor({state:'attached'})
  await p.locator('.desk-handle').waitFor()
  await p.evaluate(async()=>{
    const {session:s,desk}=await import('/src/session.svelte.ts')
    window.s=s;window.desk=desk
    const meter=(obj,key,count)=>{
      const run=obj[key].bind(obj)
      obj[key]=(...args)=>{window.counts[count]++;return run(...args)}
    }
    window.meter=meter
    meter(s.audio.ctx,'decodeAudioData','decode')
    meter(s.field,'rebuild','rebuild')
    s.field.canvas.requestPointerLock=async()=>{window.counts.lock++}
    window.previousJump=s.field.controls.jumped
    window.readMic=()=>s.audio.levels().mic
  })
  const data=async(domain,values)=>{
    await p.locator('.desk-presets input[type=file]').setInputFiles({
      name:domain+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({domain,schemaVersion:2,values}))
    })
  }
  const stats=()=>p.evaluate(()=>({...window.counts}))
  const mic=()=>p.evaluate(()=>Math.round(window.readMic()*1000)/1000)
  await p.locator('.desk-handle').hover()
  await p.waitForFunction(()=>s.field.canvas.inert)
  await p.keyboard.down('w')
  await p.keyboard.press('Space')
  await p.evaluate(()=>{
    s.field.controls.pointerLock()
    if(s.field.controls.jumped!==previousJump||s.field.controls.keys.size>0||counts.lock!==0)throw Error('Hover leaked to stage')
  })
  await p.keyboard.up('w')
  await p.keyboard.press('Control+Shift+d')
  await p.mouse.move(1060,294)
  await p.waitForFunction(()=>s.field.canvas.inert&&document.activeElement.closest('.desk-sheet'))
  await p.evaluate(()=>s.field.controls.pointerLock())
  assert.equal((await stats()).lock,0)
  assert.equal((await stats()).source,0)
  await p.evaluate(()=>s.mic())
  await p.waitForFunction(()=>desk.mic&&readMic()>.15&&s.field.frame.mic>.05)
  const baseline=await mic()
  await data('analysis',{micThreshold:.95})
  await p.waitForFunction(()=>s.state.micThreshold===.95&&readMic()===0&&s.field.frame.mic<.025)
  const belowGate=await mic()
  await data('analysis',{micThreshold:.15,micGain:2})
  await p.waitForFunction(()=>s.state.micGain===2&&readMic()>.6&&s.field.frame.mic>.4)
  const boosted=await mic()
  assert.ok(boosted>baseline+.25)
  await p.evaluate(async()=>{
    await s.mic()
    synthetic.tone.stop()
    if(synthetic.track.readyState!=='ended'||desk.mic||readMic())throw Error('Microphone did not release')
  })
  console.log('Synthetic input RMS response',baseline,belowGate,boosted)
  // Generate a short regular drum loop in the page, with no disk or network reads.
  await p.evaluate(async()=>{
    const rate=22050,n=rate*32
    const samples=new Int16Array(22+n),view=new DataView(samples.buffer)
    const word=(off,text)=>[...text].forEach((c,i)=>view.setUint8(off+i,c.charCodeAt(0)))
    const u16=(p,v)=>view.setUint16(p,v,true),u32=(p,v)=>view.setUint32(p,v,true)
    word(0,'RIFF');u32(4,36+2*n);word(8,'WAVEfmt ');u32(16,16)
    u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16);word(36,'data');u32(40,2*n)
    for(let i=0;i<n;i++){
      const t=(i/rate)%.5
      samples[22+i]=Math.round(19400*Math.exp(-18*t)*Math.sin(t*430))
    }
    await s.analyze(new File([samples.buffer],'Click.wav',{type:'audio/wav'}))
    if(!desk.upload)throw Error(desk.failed)
    const local=s.audio.locals.get(desk.upload.id)
    window.pcm=local.buffer
    meter(local,'arrange','arrange')
  })
  await data('analysis',{dropThreshold:.75,buildThreshold:.65})
  await p.waitForFunction(()=>counts.arrange===1)
  await p.getByText('冻结演出',{exact:true}).click()
  await data('analysis',{dropThreshold:.68})
  await p.waitForFunction(()=>s.state.dropThreshold===.68)
  await p.waitForTimeout(280)
  assert.equal((await stats()).arrange,1)
  await p.getByText('解冻',{exact:true}).click()
  await p.waitForFunction(()=>counts.arrange===2)
  assert.ok(await p.evaluate(()=>s.audio.locals.get(desk.upload.id).buffer===pcm))
  assert.deepEqual(await stats(),{source:1,decode:1,arrange:2,rebuild:0,lock:0})
  await data('High',{particleCap:65000,shadowSize:512,resolution:.75})
  await p.waitForFunction(()=>counts.rebuild===1&&s.state.particleCap===65000&&s.state.shadowSize===512)
  await data('Ultra',{particleCap:165000})
  await p.waitForTimeout(500)
  assert.equal((await stats()).rebuild,1,'Inactive quality changed the current pipeline')
  await p.keyboard.press('Control+Shift+d')
  await p.waitForFunction(()=>!s.field.canvas.inert)
  await p.evaluate(()=>s.field.controls.pointerLock())
  const counts=await stats()
  assert.deepEqual(counts,{source:1,decode:1,arrange:2,rebuild:1,lock:1})
  assert.deepEqual(errors,[])
  const result={syntheticMic:{baseline,belowGate,boosted,released:true},counts,errors}
  await writeFile('docs/desk-io.json',JSON.stringify(result,null,2)+'\n')
  console.log('PASS pointer isolation, synthetic mic, threshold edits, deferred analysis and tier rebuild',counts)
}finally{await browser.close();await server.close()}
