// Exercise the release build at the FOH camera for five continuous minutes.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir,writeFile } from 'node:fs/promises'
const server=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
const integrated=process.argv.includes('--integrated')
const sample=process.argv.includes('--sample')
const viewport=integrated?{width:1920,height:1080}:{width:2560,height:1440}
const quality=integrated?'High':'Ultra'
const page=await browser.newPage({viewport})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
try{
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/#track=tide&t=101')
  await page.locator('.enter').click()
  await page.locator('body.inside').waitFor({state:'attached'})
  await page.keyboard.press('3')
  await page.getByRole('button',{name:'设置',exact:true}).click()
  await page.locator('.pop select').selectOption(quality)
  await page.getByRole('button',{name:'关闭',exact:true}).click()
  await page.getByRole('button',{name:'打开现场曲库'}).click()
  await page.keyboard.press('h')
  await page.waitForTimeout(1200)
  const metrics=await page.evaluate(async duration=>{
    const canvas=document.querySelector('#field')
    let last=performance.now(), start=last, baseline=last, intervals=[], sizes=new Set()
    let count=0,seekAt=0,resized=0,previousSize=''
    const slow=[],minutes=[],buckets=Array.from({length:5},()=>[])
    const residency={},tasks=[]
    let pixels=0,changes=0
    const observer=typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes.includes('longtask')
      ?new PerformanceObserver(list=>{for(const e of list.getEntries())tasks.push([e.startTime,e.duration])}):null
    observer?.observe({type:'longtask'})
    function repeat(){
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'h',code:'KeyH'}))
      requestAnimationFrame(()=>{
        const slider=document.querySelector('.progress input')
        if(slider){
          slider.value='102'
          slider.dispatchEvent(new Event('input',{bubbles:true}))
          seekAt=performance.now()
          count++
        }
        window.dispatchEvent(new KeyboardEvent('keydown',{key:'h',code:'KeyH'}))
      })
    }
    function sample(){
      const now=performance.now()
      const dt=now-last,elapsed=now-start
      intervals.push(dt);last=now
      const size=canvas.width+'x'+canvas.height
      sizes.add(size)
      if(size!==previousSize){if(previousSize)changes++;resized=now;previousSize=size}
      residency[size]=(residency[size]||0)+dt
      pixels+=dt*canvas.width*canvas.height
      buckets[Math.min(4,Math.floor(elapsed/60000))].push(dt)
      if(dt>50)slow.push({ms:+dt.toFixed(2),at:+(elapsed/1000).toFixed(3),loop:count,size,
        sinceSeekMs:seekAt?Math.round(now-seekAt):null,sinceResizeMs:Math.round(now-resized)})
      if(now-baseline>=11600){baseline=now;repeat()}
      if(now-start<duration)requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
    await new Promise(ok=>setTimeout(ok,duration+300))
    observer?.disconnect()
    for(const k of Object.keys(residency))residency[k]=+(residency[k]/1000).toFixed(2)
    intervals.sort((a,b)=>a-b)
    const pct=q=>Number(intervals[Math.floor(intervals.length*q)]?.toFixed(2))
    for(const [i,values] of buckets.entries()){
      if(!values.length)continue
      values.sort((a,b)=>a-b)
      minutes.push({minute:i+1,frames:values.length,fps:+(1000*values.length/values.reduce((a,b)=>a+b,0)).toFixed(2),
        p95:+values[Math.floor(values.length*.95)].toFixed(2),above50:values.filter(n=>n>50).length})
    }
    return {loops:count,frames:intervals.length,seconds:(last-start)/1000,avg:intervals.length*1000/(last-start),
      ms:{p50:pct(.5),p95:pct(.95),p99:pct(.99),max:intervals.at(-1)},above50:slow.length,resolutions:[...sizes],
      minutes,changes,residency,averagePixels:Math.round(pixels/(last-start)),
      longTasks:observer?tasks.length:null,nearResize:slow.filter(r=>r.sinceResizeMs<150).length,
      nearPhoto:slow.filter(r=>r.sinceSeekMs>=3780&&r.sinceSeekMs<=4200).length,
      longest:slow.sort((a,b)=>b.ms-a.ms).slice(0,12)}
  },sample?94000:300000)
  const device=await page.evaluate(async()=>{
    const adapter=await navigator.gpu?.requestAdapter()
    return { vendor:adapter?.info.vendor, architecture:adapter?.info.architecture }
  })
  const result={viewport,quality,device,metrics,errors}
  console.log(JSON.stringify(result))
  await mkdir('.qa',{recursive:true})
  await writeFile('.qa/soak-'+quality+(sample?'-sample':'')+'.json',JSON.stringify(result,null,2))
  if(errors.length||!metrics.loops)process.exitCode=1
}finally{await browser.close();await new Promise(ok=>server.httpServer.close(ok))}
