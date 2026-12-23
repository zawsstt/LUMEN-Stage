// 28 bars of Tide in two excerpts. Picture and sound share sample times.
// Render offline for inspection even on machines below the real-time target.
import {withStage} from './stage-render.mjs'
import {cameraAt} from '../dev/cameras.ts'
import {writeFile,mkdir,stat,readFile,readdir,rename} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const smoke=process.argv.includes('--short')
const levelsOnly=process.argv.includes('--levels')
const out=smoke?'.qa/reel-test':'.qa/reel'
const width=smoke?960:1920,height=width*9/16
const fps=48,rate=48000
const shots=smoke?[[26.25,2],[30,2]]:[[0,20],[97.5,8]]
const bar=240/128
const plan=[]
for(const [t,n] of shots){
  for(let i=0;i<Math.round(n*bar*fps);i++)plan.push(t+i/fps)
}
await mkdir(out,{recursive:true})
const path=i=>out+'/'+String(i+1).padStart(5,'0')+'.jpg'
const name=smoke?'check':'LUMEN-live'
const manifest=out+'/timeline.json'
const recording={width,height,fps,rate,shots,frames:plan.length,name}
async function revision(){
  const hash=createHash('sha256').update(JSON.stringify(recording))
  const sources=(await readdir('src',{recursive:true})).filter(file=>/\.(ts|svelte|json)$/.test(file))
  for(const file of ['tests/reel.mjs','tests/stage-render.mjs','dev/cameras.ts','package-lock.json',
    'public/rig.glb',...sources.sort().map(file=>'src/'+file)]){
    hash.update(file).update(await readFile(file))
  }
  return hash.digest('hex')
}

async function soundtrack(page){
  const data=await page.evaluate(async({plan,fps,rate})=>{
    const {followLevels}=await import('/src/engine/sync.ts')
    const {Orchestra}=await import('/src/audio/synth.ts')
    const {scores}=await import('/src/audio/catalog.ts')
    const {Venue}=await import('/src/audio/venue.ts')
    const {session}=await import('/src/session.svelte.ts')
    const song=scores.find(s=>s.id==='tide')
    const orchestrator=new Orchestra(song,rate)
    const step=rate/fps,n=plan.length*step
    const ctx=new OfflineAudioContext(2,n,rate)
    const venue=new Venue(ctx)
    venue.configure(.88,false)
    const source=ctx.createBufferSource()
    const buffer=source.buffer=ctx.createBuffer(2,n,rate)
    const l=buffer.getChannelData(0),r=buffer.getChannelData(1)
    const size=Math.round(plan.at(-1)*rate)+step
    const srcL=new Float32Array(size),srcR=new Float32Array(size)
    // Pre-roll the entire concert so delay tails survive the editorial cut.
    orchestrator.render(srcL,srcR,0)
    for(const [i,t] of plan.entries()){
      const off=Math.round(t*rate)
      const gainIn=i>0&&t-plan[i-1]>.1
      const gainOut=i!==plan.length-1&&plan[i+1]-t>.1
      for(let k=0;k<step;k++){
        const f=i*step+k
        const vol=Math.min(1,(n-f)/(rate*.44),gainIn?k/step:1,gainOut?(step-k)/step:1)
        l[f]=srcL[off+k]*vol;r[f]=srcR[off+k]*vol
      }
    }
    source.connect(venue.input)
    source.start()
    await Promise.race([new Promise(done=>{
      const tick=()=>venue.impulse.has('co2')?done():setTimeout(tick,10)
      tick()
    }),new Promise(done=>setTimeout(done,1600))])
    const levels=[{low:0,mid:0,high:0,mic:0}]
    const hz=rate/venue.meter.fftSize
    let suspended=ctx.suspend(1/fps)
    const done=ctx.startRendering()
    for(let i=1;i<plan.length;i++){
      await suspended
      const t=plan[i],previous=levels.at(-1)
      venue.meter.getByteFrequencyData(session.audio.bins)
      const bands=Object.entries({low:[25,220],mid:[220,1900],high:[1900,10500]})
      const measured=Object.fromEntries(bands.map(([key,[a,b]])=>[key,session.audio.band(a,b,hz)]))
      const next={...previous}
      followLevels(next,{...measured,mic:0},1/fps)
      levels.push(next)
      if(t===105)venue.effect('firework',73)
      if(t===30||t===105){venue.effect('cheer',4);venue.effect('co2',55)}
      if((t>=30&&t<33.75||t>=105&&t<108.75)&&t%1.875===0)venue.effect('flame',53)
      if(i+1<plan.length)suspended=ctx.suspend((i+1)/fps)
      await ctx.resume()
    }
    const rendered=await done
    const left=rendered.getChannelData(0),right=rendered.getChannelData(1)
    const samples=new Int16Array(n*2)
    for(let i=0;i<n;i++){
      samples[i*2]=Math.round(left[i]*32767)
      samples[i*2+1]=Math.round(right[i]*32767)
    }
    const raw=new Uint8Array(samples.buffer)
    let binary=''
    for(let i=0;i<raw.length;i+=16384)binary+=String.fromCharCode(...raw.subarray(i,i+16384))
    return {levels,pcm:btoa(binary)}
  },{plan,fps,rate})
  const pcm=Buffer.from(data.pcm,'base64'),hdr=Buffer.alloc(44)
  hdr.write('RIFF',0);hdr.writeUInt32LE(36+pcm.length,4);hdr.write('WAVEfmt ',8);hdr.writeUInt32LE(16,16)
  hdr.writeUInt16LE(1,20);hdr.writeUInt16LE(2,22);hdr.writeUInt32LE(rate,24)
  hdr.writeUInt32LE(rate*4,28);hdr.writeUInt16LE(4,32);hdr.writeUInt16LE(16,34)
  hdr.write('data',36);hdr.writeUInt32LE(pcm.length,40)
  assert.equal(pcm.length,plan.length*4*rate/fps)
  assert.ok(data.levels.some(s=>s.low>.2))
  await writeFile(out+'/levels.json',JSON.stringify(data.levels))
  if(!levelsOnly)await writeFile(out+'/mix.wav',Buffer.concat([hdr,pcm]))
  console.log('Mix',plan.length/fps,'seconds',createHash('sha256').update(pcm).digest('hex').slice(0,8))
  return data.levels
}

if(levelsOnly){
  // Recover meter values for an existing review movie, without writing to
  // its audio master, image sequence or distribution file.
  const {createServer}=await import('vite')
  const {chromium}=await import('playwright-core')
  const server=await createServer({server:{host:'127.0.0.1',port:5199,hmr:false},logLevel:'error'})
  await server.listen()
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true})
  try{
    const page=await browser.newPage()
    await page.route('**/__meter.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
    await page.goto(server.resolvedUrls.local[0]+'__meter.html')
    await soundtrack(page)
  }finally{await browser.close();await server.close()}
} else await withStage(width,height,async page=>{
  // A prior export can have all 2,520 frame names even where a new capture
  // stopped halfway. Only reuse frames written in the same recording pass.
  const signature=await revision()
  const prior=await readFile(manifest,'utf8').then(JSON.parse).catch(()=>null)
  const resume=process.argv.includes('--resume')&&prior?.signature===signature&&Number.isFinite(prior?.started)
  let levels,started
  if(resume){
    started=prior.started
    levels=JSON.parse(await readFile(out+'/levels.json','utf8'))
    assert.equal(levels.length,plan.length)
    assert.equal((await stat(out+'/mix.wav')).size,44+4*rate*plan.length/fps)
  }else{
    started=Date.now()
    await writeFile(manifest,JSON.stringify({...recording,started},null,2))
    levels=await soundtrack(page)
    await writeFile(manifest,JSON.stringify({...recording,started,signature},null,2))
  }
  const start=Date.now()
  let prev,rendered=0
  for(const [i,t] of plan.entries()){
    if(resume){
      const file=await stat(path(i)).catch(()=>null)
      if(file?.size>10000&&file.mtimeMs>=started)continue
    }
    const seat=cameraAt(t)
    const shot=await page.evaluate(args=>window.renderShot(args),{
      t,seat:seat===prev?undefined:seat,quality:.96,levels:levels[i]
    })
    prev=seat
    const image=Buffer.from(shot.jpg,'base64')
    assert.ok(image.length>10000)
    await writeFile(path(i)+'.part',image)
    await rename(path(i)+'.part',path(i))
    rendered++
    if(i%90===0||i+1===plan.length)
      console.log(i+1,'/',plan.length,Math.round(t*1000)+'ms',seat,Math.round((Date.now()-start)/rendered)+'ms/frame')
  }
  console.log('Wrote',rendered,'frames of',plan.length)
},{tier:'Ultra'})
