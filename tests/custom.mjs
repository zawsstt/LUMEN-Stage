// Real local Music -> File -> Worker -> arrangement -> UI -> stage. No
// production inspection endpoints or pre-authored performance marks.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {scores} from '../src/audio/catalog.ts'
import {Orchestra} from '../src/audio/synth.ts'
import {withStage} from './stage-render.mjs'

function concert(){
  const rate=22050,frames=rate*54,pcm=new Float32Array(frames)
  new Orchestra(scores[0],rate).render(pcm,pcm.slice(),0)
  const wav=Buffer.alloc(44+2*frames)
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(rate,24);wav.writeUInt32LE(2*rate,28);wav.writeUInt16LE(2,32)
  wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(2*frames,40)
  for(let i=0;i<frames;i++)wav.writeInt16LE(Math.round(32767*Math.max(-1,Math.min(1,pcm[i]))),44+2*i)
  return {name:'潮汐引力 · 现场混音.wav',mimeType:'audio/wav',buffer:wav}
}
const gl=process.argv.includes('--gl')
const root=gl?'.qa/custom-gl':'.qa/custom'
await mkdir(root,{recursive:true})
await withStage(1280,720,async page=>{
  const errors=[],origin=new URL(page.url()).origin
  page.on('request',r=>{if(r.method()!=='GET'||r.url().startsWith('http')&&!r.url().startsWith(origin+'/'))errors.push(r.url())})
  const btn=name=>page.getByRole('button',{name,exact:true})
  await page.keyboard.press('h')
  await page.evaluate(async()=>{
    const {session:s,desk}=await import('/src/session.svelte.ts')
    const {config}=await import('/src/config/runtime.ts')
    const {viewer}=await import('/src/config/source.ts')
    Object.assign(window,{s,desk,config,viewer,decodes:0,sources:0})
    for(const [key,count] of [['decodeAudioData','decodes'],['createBufferSource','sources']]){
      const real=s.audio.ctx[key].bind(s.audio.ctx)
      s.audio.ctx[key]=(...args)=>{window[count]++;return real(...args)}
    }
  })
  const input=page.locator('input[type=file][accept*="mp3"]')
  const fixture=concert()
  const read=async()=>{
    await input.setInputFiles(fixture)
    await page.locator('.take').waitFor()
    await page.waitForFunction(()=>desk.upload&&!desk.analyzing)
  }
  const opening=async()=>{await btn('自定义').click();await page.locator('.local').waitFor()}
  const view=()=>page.evaluate(()=>JSON.parse(JSON.stringify({
    sections:desk.upload.sections,drops:desk.upload.drops,plan:desk.upload.arrangement,
    bpm:desk.upload.bpm,decodes,sources
  })))
  try{
    await opening()
    await read()
    const first=await view()
    const drop=first.drops.find(d=>d.score>0)
    assert.ok(drop&&Math.abs(drop.t-30)<.09,'Expected first drop near 30s')
    assert.ok(Math.abs(first.bpm-128)<.2)
    assert.equal(first.decodes,1)
    const staging=page.getByRole('group',{name:'舞台编排'})
    const automatic=staging.getByRole('button',{name:/^自动 · /})
    assert.equal(await automatic.getAttribute('aria-pressed'),'true')
    await staging.getByRole('button',{name:'扫灯',exact:true}).click()
    await page.evaluate(()=>window.pcm=s.audio.locals.get(desk.upload.id).buffer)
    const choose=page.getByLabel('该段 Look',{exact:true})
    await choose.selectOption('L07')
    const mark=page.getByLabel('高潮秒数 1',{exact:true})
    const pyro=page.locator('.marks input[type=checkbox]').first()
    const before=await pyro.isChecked()
    await pyro.click()
    await mark.fill('30.18');await mark.press('Enter')
    await btn('换一版').click()
    const edited=await view()
    assert.equal(await page.evaluate(()=>desk.upload.staging),'sweep')
    await automatic.click()
    assert.equal(await page.evaluate(()=>desk.upload.staging),undefined)
    assert.equal(edited.sections[0].look,'L07')
    assert.equal(edited.sections[0].pinned,true)
    assert.equal(edited.drops[0].t,30.18)
    assert.equal(edited.drops[0].fireworks,!before)
    assert.equal(edited.sections.find(x=>x.type==='drop').t,30.18)
    await btn('上一版').click()
    await page.getByLabel('选择段落',{exact:true}).selectOption('0')
    await choose.selectOption('')
    assert.equal((await view()).sections[0].look,first.sections[0].look)
    await mark.fill('30.00');await mark.press('Enter')
    await pyro.click()
    const section=await page.getByLabel('选择段落',{exact:true}).inputValue()
    assert.equal((await view()).sections[+section].type,'drop')
    await btn('从这段开始').click()
    await page.waitForFunction(()=>s.track.id===desk.upload.id&&s.audio.playing)
    assert.ok(await page.evaluate(()=>Math.abs(s.time-30)<.03))
    await opening()
    const live=await view()
    await btn('换一版').click()
    const current=await view()
    assert.equal(current.sources,live.sources)
    assert.equal(current.decodes,1)
    assert.ok(await page.evaluate(()=>s.audio.playing&&s.audio.locals.get(desk.upload.id).buffer===pcm))
    await btn('应用并返回').click()
    await page.evaluate(()=>s.toggle())
    await opening()
    const start=await view(),takes=[]
    const times=[28.12,30.021,32.41]
    for(let i=0;i<start.plan.count;i++){
      const track=await view()
      assert.equal(track.decodes,1)
      assert.deepEqual(track.drops,start.drops)
      assert.deepEqual(track.sections.map(s=>s.t),start.sections.map(s=>s.t))
      const shots=[]
      for(const [n,t] of times.entries()){
        const {jpg,...image}=await page.evaluate(async t=>{
          const capture=await window.renderShot({t,seat:2,quality:.92})
          const f=s.field,section=s.track.sections.findLast(v=>v.t<=t)
          const motif=viewer.patterns[f.stageFrame.pattern].slice(3)
          const palette=[f.stageFrame.primary,f.stageFrame.secondary,f.stageFrame.accent,f.stageFrame.reply]
          return {...capture,look:f.frame.look,motif,palette,voice:section.visual.voice,
            index:s.track.arrangement.index,peak:Math.max(...f.stage.show.pixels.slice(664).filter((_,i)=>i%4===0))}
        },t)
        const expected=track.sections.findLast(s=>s.t<=t)
        assert.equal(image.look,expected.look)
        assert.equal(image.index,track.plan.index)
        if(n===1)assert.ok(image.peak>60)
        shots.push(image)
        if(!gl||i===0)await writeFile(root+'/'+track.plan.index+'-'+n+'.jpg',Buffer.from(jpg,'base64'))
      }
      console.log('Take',track.plan.index+1,track.plan.name,shots[1].look,shots[1].motif,shots[1].peak)
      takes.push({...track.plan,shots})
      await btn('换一版').click()
    }
    assert.deepEqual((await view()).sections,start.sections)
    assert.ok(new Set(takes.map(t=>t.shots[1].move)).size>=3)
    assert.ok(new Set(takes.map(t=>t.shots[1].layout)).size>=3)
    for(let j=0;j<times.length;j++){
      const pairs=takes.map(t=>t.shots[j].look+'/'+t.shots[j].motif)
      assert.equal(new Set(pairs).size,takes.length,'Duplicate palette and hero motif')
    }
    for(let i=0;i<takes.length;i++)for(let j=0;j<times.length;j++){
      const now=takes[i].shots[j],next=takes[(i+1)%takes.length].shots[j]
      assert.notDeepEqual(now.palette,next.palette)
      assert.notEqual(now.motif,next.motif)
    }
    assert.ok(await page.evaluate(()=>s.audio.locals.get(desk.upload.id).buffer===pcm))
    await page.setViewportSize({width:390,height:844})
    await page.waitForTimeout(300)
    assert.ok(await page.evaluate(()=>document.querySelector('.local').scrollWidth<=document.querySelector('.local').clientWidth))
    await page.screenshot({path:root+'/mobile.jpg',quality:93})
    await page.setViewportSize({width:1280,height:720})
    await page.waitForTimeout(300)
    await page.screenshot({path:root+'/desk.jpg',quality:93})
    const last=await view()
    await read()
    const again=await view()
    assert.equal(again.decodes,2)
    assert.notEqual(again.plan.index,last.plan.index)
    assert.notEqual(again.sections[0].visual.motif,last.sections[0].visual.motif)
    assert.notEqual(again.sections[0].look,last.sections[0].look)
    assert.deepEqual(errors,[])
    const result={times,bpm:first.bpm,detected:drop.t,fromSection:30,decodesWhileSwitching:last.decodes,
      preservedEdits:true,keptBuffer:true,liveSourceUnchanged:true,rerolledOnImport:true,takes:takes.sort((a,b)=>a.index-b.index)}
    await writeFile(root+'/takes.json',JSON.stringify(result,null,2)+'\n')
    console.log('PASS custom variants, pinned look, markers, pyro, section, same PCM, live change, previous, mobile, re-import')
  }catch(error){
    console.error(await page.locator('body').innerText(),errors)
    await page.screenshot({path:root+'/failed.jpg',quality:84})
    throw error
  }
},{gl})
