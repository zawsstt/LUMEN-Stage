// Bake the lit screen faces straight from the Three material for the Blender
// rehearsal. Neither the packed atlas nor this tool is loaded on the website.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:5194,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true,args:['--enable-unsafe-swiftshader']})
const grid={width:544,height:202,cols:15,rows:24,pad:2,gain:8,fps:48,start:26.25}
const folder='.qa/led/'
const errors=[]
try{
  await mkdir(folder,{recursive:true})
  const page=await browser.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  await page.route('**/__bake.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>LED</title><body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'__bake.html')
  const info=await page.evaluate(async grid=>{
    const {rig}=await import('/src/stage/rig.ts')
    const {buildCrown,mapScreens}=await import('/src/stage/crown.ts')
    const {optics}=await import('/src/stage/optics.ts')
    const {Sequence}=await import('/src/stage/sequence.ts')
    const {Director,silent}=await import('/src/engine/director.ts')
    const {config}=await import('/src/config/runtime.ts')
    const {tracks}=await import('/src/audio/catalog.ts')
    const T=await import('/art/atlas-renderer.mjs')
    const track=tracks.find(t=>t.id==='tide'),director=new Director(),seq=new Sequence()
    const {width,height,pad,start,fps,gain}=grid
    const scene=new T.Scene(),root=new T.Group()
    scene.add(root)
    const parts=rig(),display=optics(seq)
    buildCrown(parts)
    const led=display.materials.led
    // Linear headroom for reconversion to HDR emission in Blender.
    led.colorNode=led.colorNode.mul(1/gain)
    led.outputNode=null
    const screens=parts.led.finish(root,led,'Panorama')
    mapScreens(screens.geometry)
    const b=pad*120/(width-2*pad)
    const cam=new T.OrthographicCamera(-60-b,60+b,44+b,-b,.1,160)
    cam.position.z=50
    const renderer=new T.WebGPURenderer({antialias:true,alpha:false})
    await renderer.init()
    renderer.setSize(width,height)
    window.bake=i=>{
      const t=start+i/fps
      const state=director.cue(config.defaults,track,t,t,silent,true)
      director.protect(state)
      const f={...state,...director.frame}
      seq.update(f)
      display.update(f)
      renderer.render(scene,cam)
      return renderer.domElement.toDataURL('image/png').split(',')[1]
    }
    return [renderer.backend.constructor.name,track.id]
  },grid)
  console.log('Orthographic screen bus',info)
  const tiles=[]
  const n=grid.cols*grid.rows
  for(let i=0;i<n;i++){
    const png=await page.evaluate(async i=>{
      await new Promise(requestAnimationFrame)
      return window.bake(i)
    },i)
    const tile=Buffer.from(png,'base64')
    assert.ok(tile.length>1300,'Empty tile '+(i+1))
    if([0,90,166,181,185,197,270,359].includes(i))
      await sharp(tile).jpeg({quality:97}).toFile(folder+(i+1)+'.jpg')
    tiles.push({input:tile,left:i%grid.cols*grid.width,top:Math.floor(i/grid.cols)*grid.height})
    if((i+1)%90===0)console.log('Screen atlas',i+1,'/',n)
  }
  assert.deepEqual(errors,[])
  const infoOut=await sharp({create:{width:grid.width*grid.cols,height:grid.height*grid.rows,
    channels:3,background:'#000'}}).composite(tiles).jpeg({quality:97,chromaSubsampling:'4:4:4'}).toFile(folder+'panel.jpg')
  await writeFile(folder+'grid.json',JSON.stringify(grid,null,2)+'\n')
  console.log(infoOut.width,infoOut.height,infoOut.size)
}finally{await browser.close();await server.close()}
