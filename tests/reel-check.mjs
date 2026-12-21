// Validate the encoded handoff, including panel luminance through the first drop.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
const short=process.argv.includes('--short')
const compare=process.argv.includes('--compare')
assert.ok(!(short&&compare))
const movie=compare?'docs/LUMEN-AB.mp4':short?'.qa/reel-test/check.mp4':'docs/LUMEN-live.mp4'
const server=await createServer({server:{host:'127.0.0.1',port:5193,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true})
try{
  const p=await browser.newPage()
  await p.route('**/__video-test.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
  await p.goto(server.resolvedUrls.local[0]+'__video-test.html')
  const info=await p.evaluate(async({src,short,compare})=>{
    const clip=document.createElement('video')
    clip.preload='auto'
    const ready=new Promise((ok,err)=>{clip.onloadeddata=ok;clip.onerror=()=>err(clip.error.message)})
    clip.src=src
    clip.muted=true
    await ready
    const width=clip.videoWidth,height=clip.videoHeight
    const surface=document.createElement('canvas')
    surface.width=width;surface.height=height
    const ctx=surface.getContext('2d',{willReadFrequently:true})
    const readings=[],sample=[],before=[]
    function luma(x,y,w,h){
      const rgba=ctx.getImageData(x+w*.462,y+h*.48,w*.076,h*.14).data
      let sum=0
      for(let j=0;j<rgba.length;j+=4)sum+=rgba[j]*.21+rgba[j+1]*.72+rgba[j+2]*.07
      return Math.round(sum*4/rgba.length)
    }
    const contact=document.createElement('canvas')
    contact.width=1444;contact.height=898
    const ink=contact.getContext('2d')
    ink.fillStyle='#080c11'
    ink.fillRect(0,0,contact.width,contact.height)
    const titles=['收至圆心','螺旋起亮','流光过翼','冰蓝合屏']
    const impact=short||compare?3.75:30
    for(const i of [-10,-4,0,1,2,3,4,5,6,7,8,16,24,48]){
      const done=new Promise(resolve=>clip.onseeked=resolve)
      clip.currentTime=impact+(i+.25)/48
      await done
      ctx.drawImage(clip,0,0)
      if(compare)before.push([i,luma(0,88,960,540)])
      readings.push([i,compare?luma(960,88,960,540):luma(0,0,width,height)])
      if([-4,1,5,16].includes(i)){
        if(compare){
          sample.push(surface.toDataURL('image/jpeg',.95).split(',')[1])
          continue
        }
        const id=sample.length,x=id%2*724,y=Math.floor(id/2)*449
        ink.drawImage(surface,x,y,720,405)
        ink.font='500 17px "Microsoft YaHei", sans-serif'
        ink.fillStyle='#f2f4f4'
        ink.fillText(titles[id],x+16,y+433)
        ink.fillStyle='#a0cbd2'
        ink.font='16px Consolas, monospace'
        ink.textAlign='right'
        ink.fillText((impact+i/48).toFixed(3)+' s     /     '+(i>0?'+':'')+Math.round(i/48*1000)+' ms',x+704,y+433)
        ink.textAlign='left'
        sample.push(surface.toDataURL('image/jpeg',.95).split(',')[1])
      }
    }
    const audio=new OfflineAudioContext(2,48000,48000)
    const mix=await audio.decodeAudioData(await (await fetch(src)).arrayBuffer())
    let peak=0,rms=0
    const samples=mix.getChannelData(0)
    for(let i=0;i<samples.length;i++){
      const n=Math.abs(samples[i])
      if(n>peak)peak=n
      rms+=n*n
    }
    return {duration:clip.duration,width,height,readings,...(compare?{before}:{}),sample,contact:contact.toDataURL('image/jpeg',.94).split(',')[1],
      audio:{rate:mix.sampleRate,seconds:mix.duration,channels:mix.numberOfChannels,peak,rms:Math.sqrt(rms/samples.length)}}
  },{src:server.resolvedUrls.local[0]+movie,short,compare})
  const {sample,contact,...metadata}=info
  console.log(JSON.stringify(metadata))
  await mkdir('.qa/verified',{recursive:true})
  for(const [i,data] of sample.entries())await writeFile('.qa/verified/'+(compare?'compare-':'frame-')+i+'.jpg',Buffer.from(data,'base64'))
  assert.equal(info.width,short?960:1920)
  assert.equal(info.height,compare?636:short?540:1080)
  assert.ok(Math.abs(info.duration-(short||compare?7.5:52.5))<.1)
  assert.ok(info.audio.rms>.02 && info.audio.channels===2)
  assert.ok(Math.abs(info.audio.seconds-info.duration)<.08)
  const y=Object.fromEntries(info.readings)
  assert.ok(y[-4]>38&&y[1]>y[-4]+40,'Pull the light into the centre without a blackout')
  assert.ok(y[1]-y[5]>22&&y[1]<228,'Keep a strong, textured accent')
  for(const offset of [4,5,6,7,8,16,24,48])assert.ok(y[offset]>85,'Oculus unexpectedly dark at frame '+offset)
  if(compare){
    const old=Object.fromEntries(info.before)
    assert.ok(old[1]>225 && old[1]>y[1]+20,'Left side must contain the original hard hit')
    assert.ok(old[-4]+30<y[-4]&&old[5]+35<y[5],'Black shutter and retained image should differ visibly')
    await writeFile('docs/compare.json',JSON.stringify(metadata,null,2)+'\n')
  }else if(!short){
    await writeFile('docs/reel.json',JSON.stringify(metadata,null,2)+'\n')
    await writeFile('docs/drop.jpg',Buffer.from(contact,'base64'))
  }
}finally{await browser.close();await server.close()}
