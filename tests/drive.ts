import test from 'node:test'
import assert from 'node:assert/strict'
import type { Track } from '../src/audio/types.ts'
import { tracks } from '../src/audio/catalog.ts'
import { trackDrive } from '../src/engine/drive.ts'

// Detector fixtures only. Pairs store seconds and normalized salience.
function events(gaps:number[],strength=1){
  const values:number[]=[]
  for(let t=0,i=0;t<64-1e-6;t+=gaps[i++%gaps.length])values.push(t,strength)
  return values
}
function song(kick:number[],bpm:number,e:number):Track{
  return {id:'local-test',title:'',artist:'',genre:'',bpm,duration:64,offset:0,
    waveform:[],drops:[],sections:[{t:0,type:'verse',e,look:'L01'}],
    accents:{kick,snare:events([.49],.77),hat:events([.35],.36),note:[]}}
}

test('dense returns retain their drive on a half-time grid',()=>{
  const bursts=song(events([.17,.17,.17,.17,.17,3.15]),90.04,.66)
  const even=song(events([2/3]),90.04,.66)
  const fast=song(events([.36]),168,.67)
  assert.equal(bursts.accents!.kick.length,even.accents!.kick.length)
  assert.ok(trackDrive(bursts)>.75)
  assert.ok(trackDrive(bursts)>trackDrive(even)+.25)
  assert.ok(trackDrive(fast)>.8)
  assert.ok(trackDrive({...fast,bpm:84})>.7)
})

test('an uneven pop backbeat keeps room for scenery and rhythmic interludes',()=>{
  const mix=song(events([.71,.80,.42,1.14]),116,.56)
  const score=trackDrive(mix)
  assert.ok(score>.35&&score<.65)
  const snapshot=structuredClone(mix)
  assert.equal(score,trackDrive({...mix,id:'different',title:'techno',artist:'fast',genre:'Techno',
    arrangement:{index:7,name:'alternate',count:12}}))
  assert.deepEqual(mix,snapshot)
})

test('double tempo, soft bass notes and one fill cannot force dance lighting',()=>{
  const sparse=song(events([1.5]),178,.42)
  const soft=song(events([.33],.375),178,.45)
  const fill=song(events([.15]).slice(0,24),180,.76)
  for(const t of [sparse,soft,fill,song([],180,.9),{...sparse,accents:undefined}]){
    assert.ok(trackDrive(t)<.35)
  }
})

test('authored genre cues need energetic sections and confirmed drops',()=>{
  const club=tracks.find(t=>t.genre==='Peak Time Techno')!
  const quiet=tracks.find(t=>t.genre==='Chillwave')!
  const hybrid=tracks.find(t=>t.genre==='Future Bass')!
  assert.ok(trackDrive(club)>.7)
  assert.ok(trackDrive(quiet)<.35)
  assert.ok(trackDrive(hybrid)>.35&&trackDrive(hybrid)<.7)
  assert.ok(trackDrive({...club,drops:[]})<.35)
  assert.ok(trackDrive({...club,sections:club.sections.map(s=>({...s,e:.25}))})<.35)
})

test('empty, clipped and malformed attack records remain bounded',()=>{
  const raw=song([0,1,.1,.9,.1,1,NaN,.9,4,NaN,90,1,91],179,.8)
  assert.ok(trackDrive(raw)<.1)
  for(const duration of [NaN,0,.03,9,64,900]){
    const drive=trackDrive({...raw,duration})
    assert.ok(drive>=0&&drive<=1)
  }
})
