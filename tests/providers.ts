import test from 'node:test'
import assert from 'node:assert/strict'
import { audiusSongs, commonsSongs, fileAllowed, lookup, maxAudioBytes, selectFiles } from '../src/audio/providers.ts'
import { downloadFile, verifyAudio } from '../src/audio/download.ts'
import type { OnlineFile, OnlineSong } from '../src/audio/onlineTypes.ts'

const original = {
  id: 'abC91', title: 'Test Pulse', user: {name:'Example Artist'}, duration:120, permalink:'/artist/test-pulse',
  access:{download:true}, is_available:true, is_downloadable:true, is_download_gated:false,
  download_conditions:null, is_unlisted:false, is_original_available:true, orig_filename:'Pulse.FLAC'
}
const download = 'https://api.audius.co/v1/tracks/abC91/download?app_name=musicdl'
const upload = 'https://upload.wikimedia.org/wikipedia/commons/2/21/'
const local = '/api/musicdl/audio/abc_123-def_456'
const info = {
  url:upload+'Pulse.oga?download=1', descriptionurl:'https://commons.wikimedia.org/wiki/File:Pulse.oga',
  mime:'application/ogg', duration:121, size:4800000,
  extmetadata:{LicenseShortName:{value:'CC BY-SA 4.0'}, Artist:{value:'<a>Example &amp; Co</a>'}}
}
const wiki=(n:number, file:Partial<typeof info>={})=>({
  pageid:n, title:'File:Pulse '+n+'.oga',imageinfo:[{...info,...file}]
})
const wav:OnlineFile={url:upload+'Pulse.wav',format:'wav',size:48}
const song=(files:OnlineFile[]):OnlineSong=>({
  id:'test',title:'<i>Test</i>',artist:'Artist',source:'Wikimedia Commons',license:'CC0 1.0',
  page:info.descriptionurl,duration:120,files
})

test('Audius requires explicit original download permission and excludes gated or unlisted tracks',()=>{
  const denied:Partial<Parameters<typeof audiusSongs>[0][number]>[]=[
    {access:undefined},{access:{download:false}},{is_available:false},{is_unlisted:true},
    {is_downloadable:false},{is_download_gated:true},{download_conditions:{follow:true}},
    {is_original_available:false},{id:'a/b'},{orig_filename:'sample.mp4'},{permalink:'https://example.org'}
  ]
  for(const fields of denied)assert.deepEqual(audiusSongs([{...original,...fields}]),[],JSON.stringify(fields))
  const [track]=audiusSongs([original])
  assert.equal(track.artist,'Example Artist')
  assert.equal(track.page,'https://audius.co/artist/test-pulse')
  assert.equal(track.files[0].format,'flac')
  assert.equal(track.files[0].url,download)
})

test('Commons accepts supported open licenses, full audio, and safe author text',()=>{
  const [track]=commonsSongs([wiki(1)])
  assert.equal(track.title,'Pulse 1')
  assert.equal(track.artist,'Example & Co')
  assert.equal(track.license,'CC BY-SA 4.0')
  assert.equal(track.files[0].url,upload+'Pulse.oga')
  assert.equal(track.files[0].format,'ogg')
  const choices=['Public domain','CC0 1.0','CC BY 4.0','CC BY-NC 4.0','Unknown','']
  const rows=choices.map((value,i)=>wiki(i,{extmetadata:{...info.extmetadata,LicenseShortName:{value}}}))
  assert.deepEqual(commonsSongs(rows).map(s=>s.license),choices.slice(0,3))
  assert.deepEqual(commonsSongs([
    wiki(1,{duration:4}),wiki(2,{mime:'video/webm'}),wiki(3,{url:upload+'Pulse.zip'}),
    wiki(4,{url:'https://example.org/track.flac'}),
    wiki(5,{extmetadata:{...info.extmetadata,Artist:{value:''}}})
  ]),[])
})

test('Commons search preserves the search ranking, passes query text as data and fetches no audio',async t=>{
  const query='Test & Co + 海', paths:string[]=[]
  t.mock.method(globalThis,'fetch',async (url:URL|string,options:RequestInit)=>{
    const u=new URL(url)
    assert.equal(u.origin,'https://commons.wikimedia.org')
    assert.equal(options.credentials,'omit')
    assert.equal(options.referrerPolicy,'no-referrer')
    paths.push(u.pathname)
    if(paths.length===1){
      assert.equal(u.searchParams.get('q'),query+' filetype:audio')
      return Response.json({pages:[{id:9},{id:5}]})
    }
    assert.equal(u.searchParams.get('pageids'),'9|5')
    assert.equal(u.searchParams.has('generator'),false)
    return Response.json({query:{pages:[wiki(5),wiki(9,{url:upload+'Other.ogg'})]}})
  })
  const found=await lookup('commons',query,new AbortController().signal)
  assert.deepEqual(found.map(r=>r.id),['commons:9','commons:5'])
  assert.deepEqual(paths,['/w/rest.php/v1/search/page','/w/api.php'])
})

test('Direct downloads accept only provider file routes, with opaque gateway handles restricted to local mode',()=>{
  for(const url of [wav.url,download,'https://archive.org/download/community/One.flac'])assert.ok(fileAllowed(url))
  assert.equal(fileAllowed(local),false)
  assert.equal(fileAllowed(local,true),true)
  for(const url of [
    upload+'example.html',upload+'a%2fb.wav',local+'?id=1',local+'/song','/api/musicdl/audio/abc','//example.org/file.wav','data:audio/wav,1',
    'https://example.org/test.wav',wav.url.replace('https:','http:'),wav.url.replace('org','org.example'),
    wav.url.replace('https://','https://person@'),wav.url.replace('org/','org:8080/'),wav.url+'#track',
    wav.url+'?extra=1',wav.url.replace('/commons/','/thumb/'),download.replace('/download','/stream'),
    download.replace('abC91','A/B'),download+'&extra=1'
  ])assert.equal(fileAllowed(url,true),false,url)
})

test('Candidates prioritize bit depth, sample rate and FLAC, filter by limits, and deduplicate songs',()=>{
  const mp3:OnlineFile={url:upload+'Pulse.mp3',format:'mp3',size:1024}
  const hi={...wav,bits:24,rate:96000}
  const flac:OnlineFile={...hi,url:upload+'Pulse.flac',format:'flac'}
  const low={...flac,url:upload+'Low.flac',bits:16,rate:192000}
  const medium={...flac,url:upload+'Medium.flac',rate:44100}
  const mixed=song([mp3,low,medium,hi,flac])
  const results=selectFiles([mixed,mixed],false)
  assert.equal(results.length,1)
  assert.equal(results[0].title,'Test')
  assert.deepEqual(results[0].files,[flac,hi,medium,low,mp3])
  assert.deepEqual(selectFiles([mixed],true)[0].files,[flac,hi,medium,low])
  assert.deepEqual(selectFiles([
    song([mp3]),song([{...flac,size:maxAudioBytes+1}]),song([{...flac,size:-1}]),
    {...mixed,license:''},{...mixed,duration:901},{...mixed,duration:NaN},
    {...mixed,page:'https://example.org'},{...mixed,page:'https://commons.wikimedia.org/other'}
  ],true),[])
})

// Minimal PCM fixture with two samples. Codec 85 is MP3 wrapped in WAV.
function wave(codec=1){
  const bytes=new ArrayBuffer(48), data=new DataView(bytes)
  const tag=(at:number,s:string)=>new Uint8Array(bytes,at,s.length).set(new TextEncoder().encode(s))
  tag(0,'RIFF');data.setUint32(4,40,true);tag(8,'WAVEfmt ');data.setUint32(16,16,true)
  data.setUint16(20,codec,true);data.setUint16(22,1,true);data.setUint32(24,22050,true)
  data.setUint32(28,44100,true);data.setUint16(32,2,true);data.setUint16(34,16,true)
  tag(36,'data');data.setUint32(40,4,true)
  return bytes
}

function audioResponse(body:BodyInit, init:ResponseInit={},url=wav.url) {
  const r=new Response(body,init)
  Object.defineProperty(r,'url',{value:url})
  return r
}

test('Lossless detection rejects renamed MP3, compressed WAV and HTML error pages',async ()=>{
  assert.equal(await verifyAudio(new Blob([wave()]),'wav'),true)
  assert.equal(await verifyAudio(new Blob([wave(85)]),'wav'),false)
  assert.equal(await verifyAudio(new Blob([wave().slice(0,22)]),'wav'),false)
  assert.equal(await verifyAudio(new Blob(['ID3 audio'],{type:'audio/flac'}),'flac'),false)
  assert.equal(await verifyAudio(new Blob(['<html>login</html>']),'wav'),false)
  assert.equal(await verifyAudio(new Blob(['RIFF']),'wav'),false)
})

test('Downloading streams the original file with byte progress and no credentials',async t=>{
  const bytes=wave(), progress:number[][]=[]
  t.mock.method(globalThis,'fetch',async (url:string,options:RequestInit)=>{
    assert.equal(url,wav.url)
    assert.equal(options.credentials,'omit')
    assert.equal(options.referrerPolicy,'no-referrer')
    return audioResponse(bytes,{headers:{'Content-Length':'48'}})
  })
  const file=await downloadFile(wav,new AbortController().signal,(n,total)=>progress.push([n,total]))
  assert.deepEqual(await file.arrayBuffer(),bytes)
  assert.deepEqual(progress.at(-1),[48,48])
})

test('Partial, oversized, truncated, insecure and mislabeled downloads never reach decoding',async t=>{
  const responses=[
    audioResponse(wave(),{status:206}),audioResponse(wave(),{headers:{'Content-Length':String(maxAudioBytes+1)}}),
    audioResponse(wave().slice(0,40)),audioResponse(wave(),{},'http://example.org/audio.wav'),
    audioResponse(wave(85)),audioResponse('ID3 fake FLAC')
  ]
  t.mock.method(globalThis,'fetch',async ()=>responses.shift())
  const play=(f:OnlineFile)=>downloadFile(f,new AbortController().signal,()=>{})
  await assert.rejects(play({...wav,size:maxAudioBytes+1}))
  await assert.rejects(play({...wav,url:'https://example.org/song.wav'}))
  assert.equal(responses.length,6)
  for(let i=0;i<5;i++)await assert.rejects(play(wav))
  await assert.rejects(play({url:download,size:0,format:'flac'}))
  assert.equal(responses.length,0)
})

test('Cancellation stops active searches and downloads, and pre-cancelled files make no request',async t=>{
  let calls=0
  t.mock.method(globalThis,'fetch',(_url:string,options:RequestInit)=>{
    calls++
    return new Promise<Response>((_,reject)=>{
      const signal=options.signal!
      signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
    })
  })
  const controller=new AbortController()
  const search=lookup('audius','test',controller.signal)
  const audio=downloadFile(wav,controller.signal,()=>{})
  controller.abort()
  await Promise.all([search,audio,downloadFile(wav,controller.signal,()=>{})].map(p=>assert.rejects(p,{name:'AbortError'})))
  assert.equal(calls,2)
})
