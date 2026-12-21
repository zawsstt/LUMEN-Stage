// Compare the browser's idle frame clock to three slices of the production show.
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {writeFile,mkdir} from 'node:fs/promises'
const server=await preview({preview:{host:'127.0.0.1',port:0},logLevel:'error'})
const b=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1920,height:1080}})
const log={}
async function sample(label,duration=7500){
  log[label]=await p.evaluate(async length=>{
    const start=performance.now(),stamps=[],sizes=new Set()
    const el=document.querySelector('canvas')
    let last=start
    await new Promise(resolve=>{
      function record(){
        const now=performance.now()
        if(el)sizes.add(el.width+'x'+el.height)
        stamps.push({dt:Math.round((now-last)*10)/10,at:Math.round(now-start)})
        last=now
        if(now-start<length) requestAnimationFrame(record)
        else resolve()
      }
      requestAnimationFrame(record)
    })
    stamps.sort((a,b)=>b.dt-a.dt)
    const pct=x=>stamps[Math.floor(stamps.length*x)].dt
    return {frames:stamps.length,fps:+(1000*stamps.length/(last-start)).toFixed(2),p50:pct(.5),p95:pct(.05),worst:stamps.slice(0,4),sizes:[...sizes]}
  },duration)
  console.log(label,JSON.stringify(log[label]))
}
try{
  await p.goto('about:blank')
  await sample('idle',4500)
  await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/#track=tide&t=0')
  await p.locator('.enter').click()
  await p.locator('body.inside').waitFor({state:'attached'})
  await p.keyboard.press('3')
  await p.waitForTimeout(1900)
  await sample('intro')
  await p.getByRole('button',{name:'打开现场曲库'}).click()
  for(const [label,seconds] of [['drop',28],['fireworks',103]]){
    await p.locator('.progress input').evaluate((s,t)=>{
      s.value=t
      s.dispatchEvent(new Event('input',{bubbles:true}))
    },seconds)
    await sample(label)
  }
  await p.goto('about:blank')
  await sample('idleAfter',4500)
  await mkdir('.qa',{recursive:true})
  await writeFile('.qa/frames.json',JSON.stringify(log,null,2))
}finally{
  await b.close()
  await new Promise(r=>server.httpServer.close(r))
}
