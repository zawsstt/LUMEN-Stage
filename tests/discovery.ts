import assert from 'node:assert/strict'
import test from 'node:test'
import { isIndex, rankAudio, searchSource, targets } from '../src/audio/discovery.ts'
import { appleRows, lrRows, mergeHits } from '../src/audio/indices.ts'
import type { CatalogHit, OnlineSong } from '../src/audio/onlineTypes.ts'
import { hasPersonal } from '../src/audio/providers.ts'
import { keyText, matchRank, normalizeQuery, relatedTerms, searchTerm } from '../src/audio/terms.ts'

const apple = {
  kind:'song', trackId:43, trackName:'  星光  ', artistName:'徐夢圓', collectionName:'Sample',
  trackTimeMillis:201600, trackViewUrl:'https://music.apple.com/tw/album/example/42?i=43&uo=4',
  previewUrl:'https://example.org/preview.m4a'
}
const lr = {
  id:8, trackName:'徐梦圆 — 星光', artistName:'徐梦圆', albumName:'Sample',
  duration:201.6, plainLyrics:'discard', syncedLyrics:'discard'
}
const song:OnlineSong = {
  id:'commons:1', source:'Wikimedia Commons', artist:'徐夢圓', title:'星光',
  license:'CC0', page:'https://commons.wikimedia.org/wiki/File:Test.flac', duration:200,
  files:[{format:'flac',url:'https://upload.wikimedia.org/wikipedia/commons/a/ab/Test.flac',size:400000}]
}
const ticket=(n:number)=>'/api/musicdl/audio/'+String(n).padStart(32,'0')
const personal:OnlineSong = {
  ...song, id:'personal:1', source:'Navidrome', page:'/api/musicdl/library',
  license:'个人曲库', files:[{...song.files[0],url:ticket(1)}]
}

test('Public aliases normalize misspellings and scripts without replacing ambiguous names',()=>{
  assert.equal(normalizeQuery('  ＣＯＯＬＰＬＡＹ\u2066  Yellow  '),'COOLPLAY Yellow')
  assert.equal(searchTerm('ＣＯＯＬＰＬＡＹ  Yellow'),'Coldplay Yellow')
  assert.equal(searchTerm('Cold Play'),'Coldplay')
  assert.equal(searchTerm('alanwalker'),'Alan Walker')
  assert.equal(searchTerm('mars'),'mars')
  assert.ok(relatedTerms('Mars').includes('Bruno Mars'))
  assert.ok(matchRank('mars','Demo','Bruno Mars')<matchRank('mars','Mars','Other'))
  assert.equal(searchTerm('nzbz'),'南征北战')
  assert.equal(searchTerm('南征北战 NZBZ'),'南征北战')
  assert.ok(relatedTerms('南征北战').includes('NZBZ'))
  assert.equal(keyText('南征北戰 NZBZ'),keyText('南征北战'))
  assert.ok(relatedTerms('徐梦圆').includes('徐夢圓'))
  assert.ok(relatedTerms('徐夢圓').includes('徐梦圆'))
  assert.equal(matchRank('徐梦圆 星光','星光','徐夢圓'),1)
  assert.equal(matchRank('星光 - 徐夢圓','星光','徐梦圆'),1)
})

test('Federated search separates downloadable sources, recording indexes and private libraries',()=>{
  for(const gateway of [false,true]){
    const all=targets('all',gateway)
    const files=targets('files',gateway)
    const index=targets('index',gateway)
    assert.ok(index.every(isIndex))
    assert.ok(files.every(s=>!isIndex(s)))
    assert.deepEqual(new Set(index),new Set(['apple','musicbrainz','lrclib']))
    assert.deepEqual(new Set(files),new Set([gateway?'musicdl':'commons','archive','audius','dogmazic']))
    assert.deepEqual(new Set(all),new Set([...files,...index]))
    assert.equal(all.length,new Set(all).size)
    assert.ok(!all.includes('personal'))
    assert.deepEqual(targets('personal',gateway),['personal'])
    assert.deepEqual(targets('device',gateway),[])
    for(const provider of all)assert.deepEqual(targets(provider,gateway),[provider])
  }
})

test('Audio ranking keeps relevant versions, prefers lossless ties and excludes false CJK matches',()=>{
  const lossy:OnlineSong={...song,id:'commons:2',files:[{
    format:'mp3',url:'https://upload.wikimedia.org/wikipedia/commons/a/ab/Test.mp3',size:200000
  }]}
  const duplicate={...song,files:[{...song.files[0],url:song.files[0].url.replace('Test','Duplicate')}]}
  const unrelated:OnlineSong={
    ...song,id:'audius:Q',title:'星星',artist:'Other',source:'Audius',page:'https://audius.co/example/title',
    files:[{format:'wav',url:'https://api.audius.co/v1/tracks/Q/download?app_name=musicdl',size:0}]
  }
  const results=[lossy,unrelated,song,duplicate]
  assert.deepEqual(rankAudio(results,'星光',false).map(v=>v.song.id),[song.id,lossy.id])
  assert.deepEqual(rankAudio(results,'星光',true).map(v=>v.song.id),[song.id])
  assert.deepEqual(rankAudio([personal],'星光',true,false),[])
  assert.equal(rankAudio([personal],'专辑标签',true,true,true)[0]?.song.id,personal.id)
  const mixed=[song,personal]
  assert.deepEqual(rankAudio(mixed,'星光',true,true,false).map(v=>v.song.id),[song.id])
  assert.deepEqual(rankAudio(mixed,'星光',true,true,true).map(v=>v.song.id),[personal.id])
  const unsafe={...personal,files:song.files}
  assert.deepEqual(rankAudio([unsafe],'星光',true,true,true),[])
})

test('Apple rows contain verified song or album links only, with no preview file',()=>{
  const invalid=[
    null,{}, {...apple,kind:'music-video'}, {...apple,trackId:0}, {...apple,artistName:''},
    ...['https://example.org/tw/song/demo/43','https://music.apple.com/tw/artist/demo/43',
      'https://music.apple.com/tw/album/demo/44?i=45','http://music.apple.com/tw/song/demo/43',
      'invalid'].map(trackViewUrl=>({...apple,trackViewUrl}))
  ]
  assert.deepEqual(appleRows(invalid),[])
  assert.deepEqual(appleRows([apple]),[{
    id:'apple:43',source:'Apple Music',artist:'徐夢圓',title:'星光',album:'Sample',duration:202,
    page:'https://music.apple.com/tw/album/example/42?i=43'
  }])
  assert.equal(appleRows([{...apple,trackViewUrl:'https://music.apple.com/tw/song/demo/43'}]).length,1)
})

test('LRCLIB retains titles and credits only, stripping duplicate artist prefixes',()=>{
  assert.deepEqual(lrRows([null,{}, {...lr,id:-1}, {...lr,trackName:lr.artistName}]),[])
  const rows=lrRows([lr,{...lr,id:9,artistName:'Guest',trackName:'Another – Demo & Co'}])
  assert.equal(rows[0].title,'星光')
  assert.equal(rows[1].title,'Another – Demo & Co')
  for(const [i,hit] of rows.entries()){
    const page=new URL(hit.page)
    assert.equal(page.origin,'https://music.apple.com')
    assert.equal(page.pathname,i?'/us/search':'/tw/search')
    assert.equal(page.searchParams.get('term'),hit.artist+' '+hit.title)
    assert.ok(!('plainLyrics' in hit||'syncedLyrics' in hit||'files' in hit))
  }
})

test('Index merging handles simplified and traditional credits while retaining live versions and covers',()=>{
  const [direct]=appleRows([apple])
  const [other]=lrRows([lr])
  const recording:CatalogHit={...other,id:'mb:1',source:'MusicBrainz',page:'https://musicbrainz.org'}
  const live={...recording,id:'mb:2',title:'星光 (Live)'}
  const cover={...other,id:'lr:9',artist:'Another'}
  const unrelated={...other,id:'lr:10',title:'星星'}
  const input=[other,live,cover,recording,direct,unrelated,{...direct,artist:'Duplicate ID'}]
  assert.deepEqual(mergeHits(input,'星光').map(r=>r.id),[direct.id,cover.id,live.id])
  assert.deepEqual(mergeHits([other,recording],'徐夢圓'),[recording])
})

test('Public lookups normalize queries, choose the storefront, cache metadata and never request previews',async t=>{
  const urls:URL[]=[]
  t.mock.method(globalThis,'fetch',async (raw:string|URL,options:RequestInit)=>{
    assert.equal(options.credentials,'omit')
    assert.equal(options.referrerPolicy,'no-referrer')
    const url=new URL(raw)
    urls.push(url)
    if(url.origin==='https://itunes.apple.com')return Response.json({results:[apple]})
    if(url.origin==='https://lrclib.net')return Response.json([lr])
    throw Error('Unexpected network destination')
  })
  const {signal}=new AbortController()
  const result=await searchSource('apple','徐梦圆 星光',signal)
  assert.deepEqual(result,{songs:[],hits:appleRows([apple])})
  await searchSource('apple','  徐梦圆   星光 ',signal)
  await searchSource('apple','coolplay Yellow',signal)
  assert.deepEqual(await searchSource('lrclib','nzbz',signal),{songs:[],hits:lrRows([lr])})
  assert.equal(urls.length,3)
  assert.equal(urls[0].searchParams.get('country'),'tw')
  assert.equal(urls[1].searchParams.get('country'),'us')
  assert.equal(urls[1].searchParams.get('term'),'Coldplay Yellow')
  assert.equal(urls[2].searchParams.get('q'),'南征北战')
  await assert.rejects(searchSource('apple','徐梦圆 星光',AbortSignal.abort()),{name:'AbortError'})
})

test('Private queries require both local markers, preserve spelling and never fall back to a public endpoint',async t=>{
  const documentDescriptor=Object.getOwnPropertyDescriptor(globalThis,'document')
  t.after(()=>{
    if(documentDescriptor)Object.defineProperty(globalThis,'document',documentDescriptor)
    else Reflect.deleteProperty(globalThis,'document')
  })
  const tags=new Map<string,string>()
  const document={querySelector:(selector:string)=>({getAttribute:()=>tags.get(selector)})}
  Object.defineProperty(globalThis,'document',{configurable:true,value:document})
  const requests:URL[]=[]
  let reject=false
  t.mock.method(globalThis,'fetch',async (raw:string)=>{
    assert.ok(raw.startsWith('/api/musicdl/search?'))
    const url=new URL(raw,'http://localhost')
    requests.push(url)
    if(reject)return new Response(null,{status:502})
    const publicRow={...song,files:[{...song.files[0],url:ticket(2)}]}
    const external={...personal,id:'personal:2',files:song.files}
    return Response.json({tracks:[personal,publicRow,external]})
  })
  const {signal}=new AbortController()
  const lookup=()=>searchSource('personal',' coolplay  NZBZ ',signal)
  tags.set('meta[name="lumen-personal"]','navidrome')
  assert.equal(hasPersonal(),false)
  await assert.rejects(lookup())
  tags.clear()
  tags.set('meta[name="lumen-musicdl"]','/api/musicdl/')
  assert.equal(hasPersonal(),false)
  await assert.rejects(lookup())
  assert.equal(requests.length,0)
  tags.set('meta[name="lumen-personal"]','navidrome')
  assert.equal(hasPersonal(),true)
  const {songs,hits}=await lookup()
  assert.deepEqual(hits,[])
  assert.deepEqual(songs.map(s=>s.id),[personal.id])
  assert.equal(songs[0].search,'coolplay NZBZ')
  assert.equal(requests[0].searchParams.get('source'),'personal')
  assert.equal(requests[0].searchParams.get('q'),'coolplay NZBZ')
  const result=await searchSource('musicdl','coolplay',signal)
  assert.deepEqual(result.songs.map(s=>s.id),[song.id])
  assert.equal(requests[1].searchParams.has('source'),false)
  assert.equal(requests[1].searchParams.get('q'),'Coldplay')
  reject=true
  await assert.rejects(lookup())
  assert.equal(requests.length,3)
  assert.equal(requests[2].searchParams.get('source'),'personal')
})

test('Short previews, field recordings and partial artist names are not full matches',()=>{
  const sample={...song,duration:36,title:'星光 sample'}
  const fragment={...song,duration:29,title:'星光'}
  assert.deepEqual(rankAudio([sample,fragment],'星光',false),[])
  assert.equal(matchRank('Mars','Marshoax','Other'),5)
  assert.equal(searchTerm('冷玩乐队 Yellow'),'Coldplay Yellow')
})
