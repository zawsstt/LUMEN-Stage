import assert from 'node:assert/strict'
import test from 'node:test'
import { archiveFile, searchArchive } from '../src/audio/archive.ts'

const licenseurl='https://creativecommons.org/licenses/by/4.0/'
const doc=(identifier:string)=>({identifier,title:identifier,creator:'Example',licenseurl})
const track=(title:string)=>({name:title+'.flac',format:'Flac',size:'6400000',length:'145.40',source:'original'})
const info=(id:string)=>({metadata:{...doc(id),mediatype:'audio'},files:[track('One')]})
const response=(body:unknown)=>new Response(JSON.stringify(body),{headers:{'Content-Type':'application/json'}})

test('Archive file allowlist only accepts canonical HTTPS download paths',()=>{
  for(const url of [
    'https://archive.org/download/sunjuice/Sun%20Juice%201.2.flac',
    'https://archive.org/download/ABC-2025_v1/disc%201/%E6%AD%8C.WAV'
  ])assert.equal(archiveFile(new URL(url)),true)
  for(const url of [
    'http://archive.org/download/foo/file.flac',
    'https://archive.org.example/download/foo/file.flac',
    'https://example@archive.org/download/foo/file.flac',
    'https://archive.org:444/download/foo/file.flac',
    'https://archive.org/metadata/foo/file.flac',
    'https://archive.org/download/foo/file.flac?x=1',
    'https://archive.org/download/foo/file.flac#data',
    'https://archive.org/download/foo/%2fother.flac',
    'https://archive.org/download/foo/%252e%252e%252fother.flac',
    'https://archive.org/download/foo/%5cother.flac',
    'https://archive.org/download/foo/%00other.flac',
    'https://archive.org/download//track.flac',
    'https://archive.org/download/foo/%E0%A4%A.flac',
    'https://archive.org/download/foo/file.flac.exe',
    'blob:https://archive.org/download/foo/file.flac'
  ])assert.equal(archiveFile(new URL(url)),false,url)
})

test('Archive search groups encodings, prefers verified lossless files and does not download audio',async t=>{
  const calls:string[]=[]
  t.mock.method(globalThis,'fetch', async (raw:string,options:RequestInit)=>{
    const url=new URL(raw)
    assert.equal(url.origin,'https://archive.org')
    assert.equal(options.credentials,'omit')
    assert.equal(options.referrerPolicy,'no-referrer')
    calls.push(url.pathname)
    if(url.pathname==='/advancedsearch.php'){
      assert.ok(url.searchParams.get('q')!.includes('title:"Sun Juice"'))
      return response({response:{docs:[doc('sunjuice')]}})
    }
    const original={...track('Sun Juice 1.2'),name:'Sun Juice 1.2.wav',format:'WAVE',artist:'Pablo Perez',length:'02:48.57'}
    return response({...info('sunjuice'),files:[
      track('Other'), original,
      {...original,name:'Sun Juice 1.2.mp3',format:'VBR MP3'},
      {...original,name:'Sun Juice 1.2.flac',original:original.name,format:'24bit Flac',source:'derivative',sample_rate:'96000'},
      {...original,name:'Sun Juice 1.2.ogg',original:original.name,format:'Ogg Vorbis',source:'derivative',length:10}
    ]})
  })
  const songs=await searchArchive('Sun Juice',new AbortController().signal)
  assert.deepEqual(calls,['/advancedsearch.php','/metadata/sunjuice'])
  assert.equal(songs.length,2)
  const first=songs[0]
  assert.equal(first.id,'ia:sunjuice:Sun Juice 1.2')
  assert.equal(first.title,'Sun Juice 1.2')
  assert.equal(first.artist,'Pablo Perez')
  assert.equal(first.license,'CC BY 4.0')
  assert.equal(first.duration,168.57)
  assert.equal(first.page,'https://archive.org/details/sunjuice')
  assert.deepEqual(first.files.map(f=>f.format),['flac','wav','mp3'])
  assert.equal(first.files[0].bits,24)
  assert.equal(first.files[0].rate,96000)
  assert.ok(first.files.every(f=>archiveFile(new URL(f.url))))
})

test('Archive search rejects inconsistent rights, hidden items and forged lossless derivatives',async t=>{
  const invalid='https://creativecommons.org/licenses/by-nc-nd/4.0/'
  const calls:string[]=[]
  t.mock.method(globalThis,'fetch',async (raw:string)=>{
    const url=new URL(raw)
    if(url.pathname==='/advancedsearch.php'){
      assert.ok(!url.searchParams.get('q')!.includes('OR *:*'))
      return response({response:{docs:[
        {...doc('unlicensed'),licenseurl:invalid},doc('../unsafe'),doc('blocked'),doc('relabelled'),doc('wrongid'),doc('badfiles')
      ]}})
    }
    const id=url.pathname.split('/').pop()!
    calls.push(id)
    const item=info(id)
    if(id==='blocked')return response({...item,metadata:{...item.metadata,'access-restricted-item':'true'}})
    if(id==='relabelled')return response({...item,metadata:{...item.metadata,licenseurl:invalid}})
    if(id==='wrongid')return response(info('someone-else'))
    return response({...item,files:[
      {...track('secret'),private:'true'}, {...track('badlicense'),licenseurl:invalid},
      {...track('empty'),size:0}, {...track('big'),size:160*1024*1024+1},
      {...track('unknown'),length:null}, {...track('long'),length:'901'},
      track('../out'),track('evil?hidden'),{...track('unused'),source:'derivative',original:'missing.flac'},
      {...track('low'),name:'low.mp3',format:'VBR MP3',size:'0'},
      {...track('low'),source:'derivative',original:'low.mp3'}
    ]})
  })
  assert.deepEqual(await searchArchive('test" OR *:*',new AbortController().signal),[])
  assert.deepEqual(calls.sort(),['badfiles','blocked','relabelled','wrongid'])
})

test('Archive search limits fan-out and preserves good albums when one fails',async t=>{
  let count=0, active=0, peak=0
  t.mock.method(globalThis,'fetch',async (raw:string)=>{
    const path=new URL(raw).pathname
    if(path==='/advancedsearch.php')return response({response:{docs:Array.from({length:10},(_,i)=>doc('test'+i))}})
    count++
    peak=Math.max(peak,++active)
    await new Promise(resolve=>setTimeout(resolve,8))
    active--
    const id=path.split('/').pop()!
    if(id==='test0')return new Response(null,{status:502})
    return response({...info(id),files:Array.from({length:10},(_,i)=>track('Track '+i))})
  })
  const songs=await searchArchive('Track',new AbortController().signal)
  assert.equal(count,4)
  assert.equal(peak,2)
  assert.equal(songs.length,16)
})

test('Archive search propagates cancellation and handles blank terms locally',async t=>{
  const controller=new AbortController()
  let calls=0
  t.mock.method(globalThis,'fetch',async ()=>{
    calls++
    controller.abort()
    return response({response:{docs:[doc('album')]}})
  })
  assert.deepEqual(await searchArchive('  ',controller.signal),[])
  assert.equal(calls,0)
  await assert.rejects(searchArchive('techno',controller.signal),{name:'AbortError'})
  assert.equal(calls,1)
})

test('Archive includes MP3-only releases and identifies noncommercial terms without enabling derivative-only licenses',async t=>{
  const url='http://creativecommons.org/licenses/by-nc-sa/2.5/'
  const single={...doc('original'),licenseurl:url,title:'Paper Plane'}
  t.mock.method(globalThis,'fetch',async (raw:string)=>{
    const src=new URL(raw)
    if(src.pathname==='/advancedsearch.php'){
      const q=src.searchParams.get('q')!
      assert.ok(!q.includes('format:'))
      assert.ok(q.includes('creator:"Example" AND title:"Plane"'))
      return response({response:{docs:[single]}})
    }
    return response({metadata:{...single,mediatype:'audio'},files:[
      {...track('01'),name:'01.mp3',format:'VBR MP3'},
      {...track('01'),name:'01.flac',source:'derivative',original:'01.mp3'}
    ]})
  })
  const songs=await searchArchive('Example Plane',new AbortController().signal)
  assert.equal(songs.length,1)
  assert.match(songs[0].license,/BY-NC-SA 2.5 · 仅限非商业/)
  assert.deepEqual(songs[0].files.map(f=>f.format),['mp3'])
})
