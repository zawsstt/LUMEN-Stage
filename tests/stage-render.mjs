// Capture the real stage renderer at exact musical instants. The live show
// keeps its normal audio clock. Only the test page supplies an offline cursor.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

export async function withStage(width,height,callback,{gl=false,track='tide',tier='High'}={}){
  const server=await createServer({server:{host:'127.0.0.1',port:5191,hmr:false,watch:null},logLevel:'error'})
  await server.listen()
  const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
  const errors=[]
  try{
    const page=await browser.newPage({viewport:{width,height}})
    page.setDefaultTimeout(Number(process.env.BROWSER_TIMEOUT_MS)||90000)
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
    page.on('pageerror',e=>errors.push(e.message))
    if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined,configurable:true}))
    await page.goto(server.resolvedUrls.local[0]+'#track='+track)
    await page.locator('.enter').click()
    await page.locator('body.inside').waitFor({state:'attached'})
    await page.keyboard.press('h')
    const backend=await page.evaluate(async tier=>{
      const {session:s}=await import('/src/session.svelte.ts')
      s.toggle()
      const field=s.field
      field.controls.go(2,true)
      s.quality(tier)
      s.state.resolution=1
      field.rebuild()
      field.advance=()=>{}
      field.levels.low=.24;field.levels.mid=.18;field.levels.high=.08
      const frame=field.render.bind(field)
      field.render=()=>{}
      let lastFrame=field.renderer.info.frame
      window.renderShot=async({t,levels,seat,params,look,quality=.94})=>{
        // A Three PassNode updates at most once per renderer frame. Two
        // Playwright calls can land in the same rAF even at different beats.
        // Wait for a fresh render tick without advancing the musical cursor.
        while(field.renderer.info.frame===lastFrame)await new Promise(requestAnimationFrame)
        lastFrame=field.renderer.info.frame
        if(seat!==undefined)field.controls.go(seat,true)
        s.time=field.clock=t
        if(levels)Object.assign(field.levels,levels)
        const before=field.submit
        field.submit=function(state){
          if(look){field.frame.look=look;state.exposure=s.state.exposure;field.director.light(state,field.levels)}
          if(params)Object.assign(state,params)
          before.call(field,state)
        }
        // Read this submission synchronously. No per-frame 2D canvas or
        // retain-all GPU buffers are needed for an offline film.
        try{frame(performance.now())}finally{field.submit=before}
        const image=field.canvas
        const show=field.stage.show
        const count=a=>a.filter(x=>x>.01).length
        return {jpg:image.toDataURL('image/jpeg',quality).split(',')[1],
          layout:show.layout,move:show.move,beams:count(show.beams),spots:count(show.spots),lasers:count(show.lasers)}
      }
      return field.renderer.backend.constructor.name
    },tier)
    console.log('Stage',backend,width,height)
    if(gl)assert.equal(backend,'WebGLBackend')
    await callback(page)
    assert.deepEqual(errors,[])
  }finally{await browser.close();await server.close()}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const gl=process.argv.includes('--gl')
  const dir=gl?'.qa/cue-gl':'.qa/cue'
  await mkdir(dir,{recursive:true})
  const times=[.035,.53,1.43,2.15,3.2,4.02,4.68,6.36,7.56,8.13,12.54,13.6,15.04,18.9,24.1,26.8,28.61,29.2,29.72,30.035,30.11,30.36,30.96,31.925,32.1,33.8,36.1,38.56,60.5,63.9,76,94.02,106.1]
  await withStage(1024,576,async p=>{
    for (const [i,t] of times.entries()){
      const {jpg,...stats}=await p.evaluate(a=>window.renderShot(a),{t})
      await writeFile(dir+'/'+i+'.jpg',Buffer.from(jpg,'base64'))
      if(i%5===0)console.log(i,t,stats)
    }
    const pics=[]
    for(const [i,seat] of [0,1,2,3,4,5,6].entries()){
      const {jpg}=await p.evaluate(a=>window.renderShot(a),{t:8.03,seat})
      await writeFile(dir+'/seat'+i+'.jpg',Buffer.from(jpg,'base64'))
    }
    // Contact prints for timing review, always made from the raw canvas frames.
    const {readFile}=await import('node:fs/promises')
    for(let first=0;first<times.length;first+=12){
      pics.length=0
      for(let n=first;n<first+12&&n<times.length;n++)
        pics.push({t:times[n],data:(await readFile(dir+'/'+n+'.jpg')).toString('base64')})
      const layout=await p.evaluate(async pics=>{
        const canvas=document.createElement('canvas')
        canvas.width=1200;canvas.height=4*249
        const ctx=canvas.getContext('2d')
        ctx.fillStyle='#04080e';ctx.fillRect(0,0,1200,996)
        for(const [i,p] of pics.entries()){
          const img=new Image()
          img.src='data:image/jpeg;base64,'+p.data
          await img.decode()
          const x=(i%3)*400,y=Math.floor(i/3)*249
          ctx.drawImage(img,x,y,400,225)
          ctx.fillStyle='#eff';ctx.font='13px monospace';ctx.fillText(p.t+'s',x+7,y+242)
        }
        return canvas.toDataURL('image/jpeg',.93).split(',')[1]
      },pics)
      await writeFile(dir+'/sheet'+first+'.jpg',Buffer.from(layout,'base64'))
    }
  },{gl})
}
