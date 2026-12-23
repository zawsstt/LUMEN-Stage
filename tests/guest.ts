// Vendor modules are optional. All SDK calls and all HTTP requests use local fixtures.
import test from 'node:test'
import assert from 'node:assert/strict'
import { direct, identity, maxBytes, neteaseFile, search } from '../gateway/guest/providers.mjs'
import { guestMatches, guestNames, guestRows, guestTerm, lookupGuest, resolveRecording,
  sameRecording, type Guest } from '../src/audio/guest.ts'
import type { OnlineFile, OnlineSong } from '../src/audio/onlineTypes.ts'

const signal=new AbortController().signal
const title='星光', artist='樂團'
const sourceUrls={
  netease:'https://m8.music.126.net/audio/test.flac',
  qq:'https://test.stream.qqmusic.qq.com/audio/test.flac',
  kugou:'https://test.kugou.com/audio/test.flac'
}
const size=6_000_000
const body=(body:unknown)=>Promise.resolve({body})
const ticket=(n:number)=>'/api/musicdl/audio/'+String(n).padStart(32,'0')
function row(guest:Guest,n:number,format:OnlineFile['format']='flac'):OnlineSong {
  const id=guest==='qq'?'TestMid'+n:String(n)
  return {id:guest+':'+id,source:guestNames[guest],guest,title,artist,duration:200,
    page:identity(guest,id)!,license:'免登录下载',files:[{format,size,url:ticket(n)}]}
}

test('Guest links bind IDs, provider, HTTPS media host, format and bounded full-file length',()=>{
  assert.equal(identity('netease',21),'https://music.163.com/song?id=21')
  assert.equal(identity('qq',undefined),undefined)
  assert.equal(identity('kugou','123?other'),undefined)
  for(const [source,url] of Object.entries(sourceUrls)){
    assert.equal(direct(source,url.replace('https:','http:'),'flac',size)?.url,url)
    for(const bad of [
      url+'#part',url.replace('/audio','/preview'),url.replace('test.flac','%74rial.flac'),
      url.replace('/audio','/free_part'),url.replace('/audio','/a%2fb'),url+'?free_part=1',
      url.replace('/audio','/snippet'),url.replace('/audio','/a%5Cb'),url.replace('/audio',':8888/audio'),
      url.replace('/audio','.example.org/audio'),'https://example.org/test.flac'
    ])assert.equal(direct(source,bad,'flac',size),undefined)
    for(const length of [0,31999,NaN,maxBytes+1])assert.equal(direct(source,url,'flac',length),undefined)
    assert.equal(direct(source,url,'mp3',size),undefined)
  }
  assert.equal(direct('qq',sourceUrls.netease,'flac',size),undefined)
})

const track={id:61,title,artists:[artist],duration:200,fee:0}
const audio={id:61,code:200,time:200000,fee:0,url:sourceUrls.netease,type:'flac',size}
test('NetEase requires a separate full download for the exact ID, duration and free tier',()=>{
  assert.equal(neteaseFile(track,audio)?.id,'netease:61')
  for(const change of [{id:62},{code:403},{fee:1},{time:197999},{time:NaN},{time:undefined},
    {isPreview:true},{freeTrialInfo:{}},{free_part:1},{clip:true},{downloadable:false},{encrypted:true}]){
    assert.equal(neteaseFile(track,{...audio,...change}),undefined)
  }
  for(const change of [{fee:1},{fee:undefined},{title:'星光（剪辑版）'},{title:'星光 (Radio Edit)'}]){
    assert.equal(neteaseFile({...track,...change},audio),undefined)
  }
})

test('NetEase disambiguates artist and title, skipping lookalikes, alternate takes and previews',async()=>{
  const base={id:61,name:title,ar:[{name:artist},{name:'Guest'}],dt:200000,fee:0}
  const songs=[base,{...base,id:62,name:'星空'},{...base,id:63,ar:[{name:'Other'}]},
    {...base,id:64,fee:1},{...base,id:65,alia:['Instrumental']},{...base,id:66,name:'星光 (Remix)'},
    {...base,id:67},{...base,id:68,dt:30000}]
  const probes:string[]=[], downloads:number[]=[]
  const result=await search('netease',artist+' '+title,{
    search:()=>body({code:200,result:{songs}}),
    song_url:({id}:{id:string})=>{probes.push(id);return body({data:[audio,{...audio,id:67,trial:1}]})},
    song_download_url_v1:({id}:{id:number})=>{downloads.push(id);return body({data:audio})}
  })
  assert.deepEqual(probes,['61,67'])
  assert.deepEqual(downloads,[61])
  assert.equal(result.tracks.length,1)
  assert.equal(result.tracks[0].artist,artist+'、Guest')
})

test('QQ verifies permission and tier, and only falls back to a matching complete file',async()=>{
  const base={title,mid:'TestMid1',interval:200,singer:[{name:artist}],downloadable:true,
    pay:{pay_down:0,pay_play:0},file:{size_flac:size,size_320mp3:size/2,size_128mp3:size/4}}
  const songs=[base,{...base,mid:'TestMid2',pay:{pay_down:1,pay_play:0}},
    {...base,mid:'TestMid3',name:'星光 (Live)'},{...base,mid:'TestMid4',pay:undefined},
    {...base,mid:'TestMid5',downloadable:undefined}]
  const requests:unknown[]=[]
  const result=await search('qq',title,{
    search:()=>body({code:0,songs}),
    song_url:({id,type}:{id:string[];type:string})=>{
      requests.push([id,type])
      const media={mid:base.mid,type,url:sourceUrls.qq,purl:'audio/test.flac'}
      const data=type==='flac'?[{...media,mid:'TestMid9'},{...media,isTrial:1},{...media,size:1}]:
        [{...media,url:sourceUrls.qq.replace('.flac','.mp3'),purl:'audio/test.mp3'}]
      return body({code:0,data})
    }
  })
  assert.deepEqual(requests,[[[base.mid],'flac'],[[base.mid],'320']])
  assert.equal(result.tracks.length,1)
  assert.equal(result.tracks[0].files[0].format,'mp3')
})

test('KuGou requires download permission and original size, time and recording ID',async()=>{
  const base={OriSongName:title,SongName:title,Duration:200,SingerName:artist,PayType:0,
    MixSongID:92,FileSize:size,FileHash:'a'.repeat(32),CanDownload:true}
  const data={url:[sourceUrls.kugou.replace('.flac','.mp3')],status:1,fileSize:size,timeLength:200000,album_audio_id:92}
  for(const change of [{},{fileSize:size-1},{timeLength:30000},{isFreePart:1},{album_audio_id:93},{pay_type:1}]){
    const requested:number[]=[]
    const result=await search('kugou',title,{
      search:()=>body({status:1,data:{lists:[base,{...base,MixSongID:93,CanDownload:false},
        {...base,MixSongID:94,SongName:'星光（伴奏）'},{...base,MixSongID:95,PayType:2}]}}),
      song_url:({album_audio_id}:{album_audio_id:number})=>{requested.push(album_audio_id);return body({...data,...change})}
    })
    assert.deepEqual(requested,[92])
    assert.equal(result.tracks.length,Object.keys(change).length?0:1)
  }
})

test('Guest adapters stop on verification, preserve empty results and report failures',async()=>{
  for(const [source,reply,empty] of [
    ['netease',{code:403},{code:200,result:{songs:[]}}],
    ['qq',{code:429},{code:0,songs:[]}],
    ['kugou',{status:0,errcode:20028},{status:1,data:{lists:[]}}]
  ] as const){
    assert.equal((await search(source,title,{search:()=>body(reply)})).reason,'verification')
    assert.equal((await search(source,title,{search:()=>body(empty)})).reason,'empty')
    assert.equal((await search(source,title,{search:()=>Promise.reject(new Error('offline'))})).reason,'unavailable')
  }
})

test('Guest metadata binds the platform page and ticket, and rejects previews and local files',()=>{
  const base=row('netease',1),file=base.files[0]
  const bad:OnlineSong[]=[{...base,page:base.page+'0'},row('qq',2),{...base,title:'星光（试听）'},
    {...base,duration:901},{...base,duration:30},{...base,source:'Other'}]
  for(const invalid of [{url:sourceUrls.netease},{url:ticket(1)+'?other'},{size:maxBytes+1},
    {size:5},{local:new File([],'test')},{rate:-1}])bad.push({...base,files:[{...file,...invalid}]})
  for(const candidate of bad)assert.deepEqual(guestRows([candidate],'netease',title),[])
  assert.equal(guestRows([base],'netease',title)[0].search,title)
})

test('Recording identity checks artist sets, simplified text, alternate versions and duration',()=>{
  const base={title,artist:'樂團、Guest',duration:200}
  assert.ok(sameRecording(base,{...base,artist:'Guest & 乐团',duration:202}))
  for(const change of [{duration:203},{duration:0},{duration:NaN},{title:'星空'},{artist:'Other'},
    {artist:'樂團'},{title:'星光 (Live)'},{title:'星光（翻唱）'}])assert.ok(!sameRecording(base,{...base,...change}))
  assert.ok(!sameRecording({...base,title:'星光 (Preview)'},{...base,title:'星光 (Preview)'}))
})

test('Within one recording all lossless sources precede lossy fallbacks, regardless of ranking order',()=>{
  const first=row('netease',1,'mp3'),other=row('qq',2),different={...row('kugou',3),artist:'Other'}
  first.files.push({...other.files[0],url:ticket(4),bits:16})
  other.files[0].bits=24
  const songs=[first,different,other]
  const available=guestMatches(songs,artist+' '+title,false)
  const primary=available[0]
  assert.equal(available.length,2)
  assert.equal(primary.id,other.id)
  assert.deepEqual([primary,...primary.alternates??[]].flatMap(t=>t.files.map(f=>f.url)),[ticket(2),ticket(4),ticket(1)])
  assert.equal(guestMatches(songs,artist+' '+title,true)[0].alternates?.length,1)
  assert.equal(first.alternates,undefined)
  assert.equal(first.files.length,2)
})

test('Catalog resolution tolerates offline sources, never substitutes a different song, and honors cancellation',async t=>{
  const before=Object.getOwnPropertyDescriptor(globalThis,'document')
  t.after(()=>{
    if(before)Object.defineProperty(globalThis,'document',before)
    else Reflect.deleteProperty(globalThis,'document')
  })
  let enabled=false
  const document={querySelector:()=>enabled?{getAttribute:()=> 'v1'}:null}
  Object.defineProperty(globalThis,'document',{configurable:true,value:document})
  const requests:string[]=[]
  const hit={title,artist,id:'catalog:1',page:'https://example.org',source:'catalog',duration:200}
  t.mock.method(globalThis,'fetch',async (url:string)=>{
    assert.ok(url.startsWith('/api/musicdl/guest?'))
    const source=new URL(url,'http://localhost').searchParams.get('provider')!
    requests.push(source)
    if(source==='qq')throw new TypeError('offline')
    if(source==='kugou')return Response.json({reason:'verification',tracks:[]})
    return Response.json({reason:'ok',tracks:[row('netease',1,'mp3'),{...row('netease',2),title:'星海'}]})
  })
  await assert.rejects(lookupGuest('qq',title,signal))
  enabled=true
  await assert.rejects(resolveRecording(hit,false,AbortSignal.abort()),{name:'AbortError'})
  assert.equal(requests.length,0)
  assert.equal((await resolveRecording(hit,false,signal)).id,'netease:1')
  assert.deepEqual(requests,['netease','qq','kugou'])
  await assert.rejects(resolveRecording(hit,true,signal),/无损/)
  assert.equal((await lookupGuest('kugou',title,signal)).reason,'verification')
  assert.equal(guestTerm('coolplay'),'Coldplay')
})
