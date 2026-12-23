import test from 'node:test'
import assert from 'node:assert/strict'
import { indexDevice } from '../src/audio/device.ts'

// Minimal synthetic headers exercise the metadata parser. No fixture requires
// a decoder, a microphone, a server, or any part of a commercial recording.
function wave(name:string,bits=16,seconds=1,tags:Record<string,string>={},codec=1){
  const rate=8000,bytes=bits/8
  function chunk(key:string,data:Buffer){
    const header=Buffer.alloc(8)
    header.write(key)
    header.writeUInt32LE(data.length,4)
    return Buffer.concat([header,data,Buffer.alloc(data.length%2)])
  }
  const fmt=Buffer.alloc(16)
  fmt.writeUInt16LE(codec,0)
  fmt.writeUInt16LE(1,2)
  fmt.writeUInt32LE(rate,4)
  fmt.writeUInt32LE(rate*bytes,8)
  fmt.writeUInt16LE(bytes,12)
  fmt.writeUInt16LE(bits,14)
  const info=Buffer.concat([Buffer.from('INFO'),...Object.entries(tags).map(([key,value])=>chunk(key,Buffer.from(value+'\0')))])
  const data=Buffer.concat([Buffer.from('WAVE'),chunk('fmt ',fmt),chunk('LIST',info),chunk('data',Buffer.alloc(rate*bytes*seconds))])
  return new File([chunk('RIFF',data)],name,{type:'audio/wav'})
}
function flac(name:string,bits=16,rate=44100,seconds=1){
  const audio=Buffer.alloc(120)
  audio.write('fLaC')
  audio[4]=128
  audio[7]=34
  audio.writeUInt16BE(4096,8)
  audio.writeUInt16BE(4096,10)
  audio.writeBigUInt64BE(BigInt(rate)<<44n|BigInt(bits-1)<<36n|BigInt(rate*seconds),18)
  return new File([audio],name,{type:'audio/flac'})
}
function mp3(name:string){
  const audio=Buffer.alloc(417*40)
  for(let p=0;p<audio.length;p+=417)audio.set([255,251,144,100],p)
  return new File([audio],name,{type:'audio/mpeg'})
}
const read=(files:File[])=>indexDevice(files,new AbortController().signal,()=>{})

test('device tags win over filenames and file references stay local and transient',async t=>{
  const file=wave('private/artist - filename.wav',16,1,{IART:'乐队',INAM:'夜行',IPRD:'第一张专辑'})
  let outbound=0
  t.mock.method(globalThis,'fetch',()=>{outbound++;throw new Error('Offline')})
  const [song]=await read([file])
  assert.equal(song.artist,'乐队')
  assert.equal(song.title,'夜行')
  assert.equal(song.source,'本机音乐')
  assert.equal(song.license,'本机文件')
  assert.equal(song.duration,1)
  assert.equal(song.page,'')
  assert.match(song.id,/^device:/)
  assert.match(song.files[0].url,/^device:/)
  assert.equal(song.files[0].local,file)
  assert.equal(JSON.stringify(song).includes('private'),false)
  const [repeat]=await read([file])
  assert.notEqual(repeat.id,song.id)
  assert.notEqual(repeat.files[0].url,song.files[0].url)
  assert.equal(outbound,0)
})

test('device filename fallback groups variants in quality order without losing the original files',async()=>{
  const files=[mp3('乐队 - 夜行.mp3'),wave('乐队 — 夜行.WAV',24),flac('乐队 - 夜行.flac'),flac('乐队 - 夜行.FLAC',24,48000)]
  const songs=await read(files)
  assert.equal(songs.length,1)
  const [song]=songs
  assert.equal(song.artist,'乐队')
  assert.equal(song.title,'夜行')
  assert.deepEqual(song.files.map(f=>[f.format,f.bits,f.rate]),[
    ['flac',24,48000],['wav',24,8000],['flac',16,44100],['mp3',undefined,44100]
  ])
  assert.equal(song.files[0].local,files[3])
  assert.equal(new Set(song.files.map(f=>f.url)).size,4)
})

test('device grouping keeps different artists, punctuation, versions, albums and durations separate',async()=>{
  const songs=await read([wave('A - Song.wav'),flac('A - Song!.flac'),flac('A - Song (Live).flac'),
    flac('B - Song.flac'),flac('A - Song.flac',16,44100,5),wave('C - Song.wav',16,1,{IPRD:'First'}),
    wave('C - Song.wav',16,1,{IPRD:'Second'}),wave('unknown.wav')])
  assert.equal(songs.length,8)
  assert.equal(songs[7].artist,'未知艺人')
  assert.equal(songs[7].title,'unknown')
})

test('device indexing counts rejected files and skips corrupt, renamed, unsupported or excessive inputs',async()=>{
  const huge=flac('huge.flac')
  Object.defineProperty(huge,'size',{value:160*1024*1024+1})
  const files=[new File([],'empty.mp3'),new File(['invalid'],'bad.flac'),mp3('misleading.wav'),wave('compressed.wav',16,1,{},85),
    wave('test.txt'),huge,flac('long.flac',16,44100,901),flac('allowed.flac',16,44100,900)]
  const progress:number[]=[]
  const songs=await indexDevice(files,new AbortController().signal,(done,total)=>{assert.equal(total,files.length);progress.push(done)})
  assert.deepEqual(progress,files.map((_,i)=>i+1))
  assert.deepEqual(songs.map(s=>s.title),['allowed'])
})

test('device cancellation stops progress and never returns a stale partial library',async()=>{
  const files=Array.from({length:12},(_,i)=>wave(i+'.wav'))
  const controller=new AbortController()
  let calls=0
  await assert.rejects(indexDevice(files,controller.signal,()=>{calls++;controller.abort()}),{name:'AbortError'})
  await assert.rejects(indexDevice(files,controller.signal,()=>{calls++}),{name:'AbortError'})
  await new Promise(resolve=>setTimeout(resolve,5))
  assert.equal(calls,1)
  assert.deepEqual(await read([]),[])
})
