import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
const report=JSON.parse(await readFile('docs/custom-shows.json','utf8'))
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true})
try{
 const page=await browser.newPage({viewport:{width:1420,height:944}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.goto(pathToFileURL('docs/同曲换版.html').href)
 const plates=page.locator('main button')
 assert.equal(await plates.count(),12)
 for(const i of [0,2,1]){
   await page.locator('nav button').nth(i).click()
   const pixels=await page.locator('main img').evaluateAll(async imgs=>{
     await Promise.all(imgs.map(img=>img.decode()))
     return imgs.map(el=>[el.naturalWidth,el.naturalHeight])
   })
   assert.ok(pixels.every(([w,h])=>w===1280&&h===720))
   for(const [j,choice] of report.takes.entries())assert.ok((await plates.nth(j).innerText()).includes(choice.shots[i].motif))
 }
 await page.screenshot({path:'.qa/custom-grid.jpg',quality:92,fullPage:true})
 await plates.first().click()
 await page.keyboard.press('ArrowLeft')
 assert.match(await page.locator('dialog .num').innerText(),/^12$/)
 await page.keyboard.press('ArrowDown')
 assert.match(await page.locator('dialog .time').innerText(),/32.410/)
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('dialog').isVisible(),false)
 for(const [width,height] of [[390,844],[320,650],[844,390],[1366,768]]){
   await page.setViewportSize({width,height})
   await plates.nth(3).click()
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   assert.ok(await page.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth))
   await page.locator('#next').click()
   await page.locator('#close').click()
 }
 assert.deepEqual(errors,[])
 console.log('PASS offline 36 images, 12 takes, 4 viewport sizes, keyboard controls')
}finally{await browser.close()}
