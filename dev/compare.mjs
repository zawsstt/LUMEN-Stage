// Produce editorial checks from two already photographed sequences. There is
// no second 3D context, compositing pass or playback dependency on the site.
import {mkdir,readFile,writeFile,stat} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const quick=process.argv.includes('--draft')
const film=process.argv.includes('--video')
const source='.qa/hard-edition/'
const active=quick?'.qa/dimmer/':'.qa/reel/'
const start=1260,frames=360,fps=48
const dir='.qa/ab/'
const name=i=>String(i+1).padStart(5,'0')+'.jpg'
const marks=[[-4,'收光'],[1,'首击'],[5,'余辉'],[46,'分组应答']]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',executablePath:process.env.BROWSER_PATH,headless:true})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const b=await page.evaluate(({marks,fps})=>{
    const layout=(width,height)=>{
      const c=document.createElement('canvas')
      c.width=width;c.height=height
      const ctx=c.getContext('2d')
      ctx.fillStyle='#0b0e12'
      ctx.fillRect(0,0,width,height)
      return ctx
    }
    function line(c,text,x,y,size,colour,weight=500,family='"Microsoft YaHei",sans-serif',align='left'){
      c.fillStyle=colour;c.textAlign=align
      c.font=weight+' '+size+'px '+family
      c.fillText(text,x,y)
    }
    function logo(c,x,y){
      c.save()
      c.translate(x+16,y+16)
      for(let j=0;j<20;j++){
        c.rotate(Math.PI/10)
        c.fillStyle='#ff7452'
        c.fillRect(-1,j%2?-7:-3,2,j%2?-11:-15)
      }
      c.restore()
      line(c,'LUMEN',x+48,y+27,31,'#f6f8fa',800,'Arial')
    }
    const white='#f4f6f7',orange='#ff795c',grey='#a4acb7'
    const print=layout(1520,2006)
    logo(print,32,31)
    line(print,'潮汐引力   /   LED 击拍对照',251,57,24,white,600)
    line(print,'FOH     128 BPM     48 FPS',1486,55,20,grey,400,'Consolas,monospace','right')
    print.fillStyle='#35393f';print.fillRect(32,87,1456,1)
    line(print,'A',32,134,24,grey,700,'Arial')
    line(print,'原版 · 硬切频闪',71,134,22,white)
    line(print,'B',768,134,24,orange,700,'Arial')
    line(print,'新版 · 融入图案',807,134,22,white)
    for(const [n,[f,caption]] of marks.entries()){
      const y=602+n*461
      line(print,caption,32,y,22,white,600)
      line(print,'00:'+(30+f/fps).toFixed(3),165,y,20,grey,400,'Consolas,monospace')
      line(print,(f>0?'+':'')+Math.round(f/fps*1000)+' ms',1486,y,20,grey,400,'Consolas,monospace','right')
    }
    const strip=layout(1920,88)
    line(strip,'A',32,57,30,grey,700,'Arial')
    line(strip,'原版 · 硬切频闪',77,56,26,white,600)
    line(strip,'B',992,57,30,orange,700,'Arial')
    line(strip,'新版 · 融入图案',1037,56,26,white,600)
    line(strip,'LUMEN    /    潮汐引力    128 BPM',1888,55,22,grey,500,'"Microsoft YaHei",sans-serif','right')
    const png=ctx=>ctx.canvas.toDataURL().split(',')[1]
    return {print:png(print),strip:png(strip)}
  },{marks,fps})
  await browser.close()
  const shots=[]
  const timer=await stat(active+name(1441))
  if(!quick)assert.ok(timer.mtimeMs>(await stat(source+'cut/'+name(1441))).mtimeMs,'The updated downbeat has not been recorded yet')
  for(const [n,[f]] of marks.entries()){
    const key=name(1440+f)
    for(const [x,file] of [[32,source+'frames/'+key],[768,active+key]]){
      const input=await sharp(file).resize(720,405).png().toBuffer()
      shots.push({input,left:x,top:156+n*461})
    }
  }
  const dest=quick?'.qa/proof.jpg':'docs/击拍对照.jpg'
  await sharp(Buffer.from(b.print,'base64')).composite(shots).jpeg({quality:95,chromaSubsampling:'4:4:4'}).toFile(dest)
  await sharp(dest).resize(874).toFile('.qa/check-proof.jpg')
  console.log('Four equal-time pairs',dest)
  if(film&&!quick){
    assert.ok((await stat(active+name(start+frames-1))).mtimeMs>timer.mtimeMs)
    await mkdir(dir,{recursive:true})
    const head=Buffer.from(b.strip,'base64')
    for(let i=0;i<frames;i++){
      const file=name(start+i),p=source+'cut/'+file,q=active+file
      const [left,right]=await Promise.all([p,q].map(f=>sharp(f).resize(960,540).raw().toBuffer()))
      const raw={width:960,height:540,channels:3}
      const meter=Buffer.from('<svg width="1920" height="8"><rect y="0" width="1920" height="8" fill="#171c21"/><rect width="'+Math.floor(1920*(i+1)/frames)+'" height="8" fill="#ff795c"/><rect x="958" width="4" height="8" fill="white"/></svg>')
      await sharp({create:{width:1920,height:636,channels:3,background:'#0b0e12'}}).composite([
        {input:head,top:0,left:0},{input:left,raw,top:88,left:0},{input:right,raw,top:88,left:960},
        {input:meter,top:628,left:0}
      ]).jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile(dir+name(i))
      if((i+1)%90===0)console.log('Compare',i+1)
    }
    const mix=await readFile(active+'mix.wav')
    // Preserve the sample clock of the captured stereo stream. Every image
    // spans a whole number of samples at the production frame rate.
    const rate=mix.readUInt32LE(24),stride=mix.readUInt16LE(32)
    assert.equal(mix.toString('ascii',36,40),'data')
    assert.equal(mix.readUInt16LE(20),1)
    assert.equal(mix.readUInt16LE(22),2)
    assert.equal(stride,4)
    assert.equal(rate,48000)
    assert.equal(rate%fps,0)
    const bytes=rate/fps*stride,cursor=start*bytes+44
    const wav=Buffer.concat([mix.subarray(0,44),mix.subarray(cursor,cursor+bytes*frames)])
    assert.equal(wav.length,44+frames*bytes)
    wav.writeUInt32LE(wav.length-8,4)
    wav.writeUInt32LE(wav.length-44,40)
    for(let i=0;i<1200;i++)for(const c of [0,2])for(const at of [44+i*4+c,wav.length-4-i*4+c]){
      wav.writeInt16LE(Math.round(wav.readInt16LE(at)*i/1200),at)
    }
    await writeFile(dir+'mix.wav',wav)
    await writeFile(dir+'timeline.json',JSON.stringify({name:'LUMEN-AB',width:1920,height:636,fps,frames,rate}))
  }
}finally{await browser.close()}
