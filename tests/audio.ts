import assert from 'node:assert/strict'
import test from 'node:test'
import { arrange, retainEdits, type Analysis } from '../src/audio/arrange.ts'
import { scores, tracks, matchTrack } from '../src/audio/catalog.ts'
import { extract } from '../src/audio/features.ts'
import { Orchestra } from '../src/audio/synth.ts'
import { appendMono, targetRate } from '../src/audio/mono.ts'
import { config } from '../src/config/runtime.ts'

test('each playable set has a bounded, beat-aligned show and searchable artist aliases', () => {
  assert.equal(new Set(tracks.map(t=>t.artist)).size,4)
  assert.equal(new Set(tracks.map(t=>t.id)).size,8)
  for (const track of tracks) {
    assert.ok(Buffer.byteLength(JSON.stringify(track)) < 15*1024)
    assert.equal(track.sections[0].t,0)
    assert.equal(track.waveform.length,384)
    for (const [i,s] of track.sections.entries()) {
      assert.ok(i===0 || s.t>track.sections[i-1].t)
      assert.ok(s.t<track.duration)
      assert.ok(Object.hasOwn(config.looks,s.look))
      assert.ok(Math.abs(s.t*track.bpm/240-Math.round(s.t*track.bpm/240))<1e-8)
    }
    assert.deepEqual(track.sections.filter(s=>s.type==='drop').map(s=>s.t),track.drops.map(d=>d.t))
  }
  for (const query of ['澜序','lx','LAN XU','lanxy','cxyl','引力','Tidal','Melodic House'])
    assert.ok(matchTrack(tracks[0],query)>0)
  assert.equal(matchTrack(tracks[0],'无此艺人'),0)
})

test('synthesis is independent of block boundaries and produces real stereo energy', () => {
  const a = new Orchestra(scores[0],22050)
  const b = new Orchestra(scores[0],22050)
  const l=new Float32Array(40000),r=l.slice(),x=l.slice(),y=l.slice()
  a.render(l,r,0)
  for (let f=0;f<l.length;f+=128) b.render(x.subarray(f,f+128),y.subarray(f,f+128),f)
  assert.deepEqual(l,x)
  assert.deepEqual(r,y)
  assert.notDeepEqual(l,r)
  assert.ok(l.every(Number.isFinite))
  assert.ok(l.reduce((sum,v)=>sum+v*v,0)/l.length > .001)
})

test('analysis recovers the pulse and sub-frame start of a resampled click track', () => {
  const rate = 44100
  for (const bpm of [75,108,128,165]) {
    const pcm = new Float32Array(rate*14)
    for (let i=0;;i++) {
      const start=Math.round(rate*(.137+i*60/bpm))
      if (start>=pcm.length) break
      for (let n=0;n<rate*.12 && start+n<pcm.length;n++)
        pcm[start+n]=(i%4===0?.86:.56)*Math.sin(n/rate*Math.PI*184)*Math.exp(-42*n/rate)
    }
    const result=extract(pcm,rate)
    assert.ok(Math.abs(result.bpm-bpm)<.15)
    assert.ok(Math.abs(result.offset-.137)<.015)
    assert.ok(arrange(result,config.defaults).drops.every(d=>!d.fireworks))
  }
})

test('a whole-hop shift swaps the two FFT lanes without moving an onset or leaking a second event',()=>{
  const hop=512,rate=targetRate,a=new Float32Array(521*hop)
  const b=new Float32Array(a.length+hop)
  for(let k=1;k<=20;k++){
    const hz=k%3===0?88:k%3===1?1590:6610
    const at=hop*(10+23*k)+54
    for(let i=0;i<2400;i++)a[at+i]=.68*Math.sin(i*2*Math.PI*hz/rate)*Math.exp(-42*i/rate)
  }
  b.set(a,hop)
  const left=extract(a,rate).accents!,right=extract(b,rate).accents!
  for(const k of ['kick','snare','note','hat'] as const){
    assert.equal(left[k].length,right[k].length)
    for(let i=0;i<left[k].length;i+=2)
      assert.ok(Math.abs((right[k][i]-left[k][i])*rate-hop)<.001)
  }
  assert.equal(left.hat.length+left.note.length+left.kick.length,40)
  assert.equal(left.snare.length,0)
})

test('worker downmix preserves both channels and sample phase across whole-second packets',()=>{
  for(const rate of [22050,44100,48000,96000]){
    const n=rate*3+1051
    const channels=[Float32Array.from({length:n},(_,i)=>Math.sin(i*.011)),
      Float32Array.from({length:n},(_,i)=>Math.sin(i*.113)*.37)]
    const whole=new Float32Array(Math.round(n*targetRate/rate)),pieces=whole.slice()
    appendMono(whole,0,channels,n,rate)
    let written=0
    for(let j=0;j<n;j+=rate){
      const chunk=channels.map(c=>c.subarray(j,j+rate))
      written+=appendMono(pieces,written,chunk,chunk[0].length,rate)
    }
    assert.equal(written,whole.length)
    assert.ok(whole.every((x,i)=>Math.abs(x-pieces[i])<1e-6))
  }
})

test('analysis locates the headline drop without reading its score', () => {
  const sampleRate = 22050
  const synth = new Orchestra(scores[0],sampleRate)
  const mono=new Float32Array(42*sampleRate)
  synth.render(mono,new Float32Array(mono.length),0)
  const analysis=extract(mono,sampleRate)
  assert.ok(Math.abs(analysis.bpm-128)<.1)
  const show=arrange(analysis,config.defaults)
  assert.equal(show.drops.length,1)
  assert.ok(Math.abs(show.drops[0].t-30)<.015)
  const drop=show.sections.findIndex(s=>s.type==='drop')
  assert.equal(show.sections[drop-1].type,'build')
  assert.equal(show.sections[drop].t,show.drops[0].t)
})

test('threshold edits use cached features, preserve edits, and respect the one/two burst budget', () => {
  const features:Analysis = {
    bpm:120, duration:220, offset:0, beatEnergy:[], waveform:[], loudest:98,
    candidates:[32,96,144].map(t=>({t,confidence:.91,rank:.95,rise:.96})),
  }
  const show=arrange(features,config.defaults)
  assert.deepEqual(show.drops.map(d=>d.fireworks),[false,false,true])
  const long=arrange({...features,duration:350},config.defaults)
  assert.equal(long.drops.filter(d=>d.fireworks).length,2)
  const strict=arrange(features,{dropThreshold:1,buildThreshold:1})
  assert.deepEqual(strict.drops,[{t:98,score:0,fireworks:false}])
  const baseline={...tracks[0],...show}, edited=structuredClone(baseline)
  edited.drops[0].t=34
  edited.sections[0].look='L09'
  const revised=retainEdits(structuredClone(baseline),baseline,edited)
  assert.equal(revised.drops[0].t,34)
  assert.equal(revised.sections[0].look,'L09')
  assert.equal(baseline.drops[0].t,32)
})

test('short and silent input produce no pyro and a valid intro', () => {
  for (const seconds of [.01,12]) {
    const features=extract(new Float32Array(Math.ceil(seconds*22050)),22050)
    const show=arrange(features,config.defaults)
    assert.deepEqual(show.drops,[])
    assert.equal(show.sections[0].type,'intro')
    assert.ok(show.waveform.every(v=>v===0))
  }
})
