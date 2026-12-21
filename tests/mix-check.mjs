// Recover hits from stereo audio using the upload path. The detector never
// receives the reference score. Each measured event can match at most one cue.
import {scores} from '../src/audio/catalog.ts'
import {Step} from '../src/audio/step.ts'
import {Orchestra} from '../src/audio/synth.ts'
import {appendMono,targetRate} from '../src/audio/mono.ts'
import {extract} from '../src/audio/features.ts'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const tolerance=.038
const cases=[]
function compare(reference,found){
  const deltas=[]
  let i=0,j=0
  while(i<reference.length && j<found.length){
    const dt=found[j]-reference[i]
    if(Math.abs(dt)<=tolerance){deltas.push(Math.abs(dt));i++;j++}
    else if(dt<0)j++
    else i++
  }
  deltas.sort((a,b)=>a-b)
  return {actual:reference.length,detected:found.length,matched:deltas.length,
    medianAbsMs:Math.round(deltas[deltas.length>>1]*10000)/10}
}
for(const rate of [44100,48000]){
  for(const song of scores.slice(0,4)){
    const start=song.cues.find(x=>x[1]==='drop')[0],time=start*240/song.bpm
    const length=30*rate,l=new Float32Array(length),r=l.slice()
    const synth=new Orchestra(song,rate)
    synth.render(l,r,Math.round(time*rate))
    const pcm=new Float32Array(30*targetRate)
    appendMono(pcm,0,[l,r],l.length,rate)
    const {accents}=extract(pcm,targetRate)
    const step=new Step(),reference={kick:[],snare:[],hat:[]}
    for(let j=start*16;j*15/song.bpm-time<30;j++){
      const t=j*15/song.bpm-time
      step.read(song,j)
      if(step.kick)reference.kick.push(t)
      if(step.backbeat||step.fill||step.roll)reference.snare.push(t)
      if(step.open||step.closed||step.crash)reference.hat.push(t)
    }
    const results={id:song.id,rate}
    for(const k of Object.keys(reference)){
      results[k]=compare(reference[k],accents[k].filter((v,i)=>i%2===0))
    }
    console.log(song.id,rate,...['kick','snare','hat'].map(k=>{
      const r=results[k]
      return k+' '+[r.actual,r.detected,r.matched,r.medianAbsMs+'ms'].join('/')
    }))
    cases.push(results)
  }
}
if(!process.argv.includes('--probe')){
  for(const {kick,snare} of cases){
    assert.ok(kick.matched>=kick.actual*.87 && kick.detected<=kick.actual*1.22)
    assert.ok(snare.matched>=snare.actual*.72 && snare.detected<=snare.actual*1.35)
  }
  await writeFile('docs/mix-check.json',JSON.stringify({tolerance,cases},null,2)+'\n')
}
