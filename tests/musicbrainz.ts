import test from 'node:test'
import assert from 'node:assert/strict'
import { musicBrainzRows, recordingQuery, searchMusicBrainz } from '../src/audio/musicbrainz.ts'

const recording={
  id:'12345678-a1b2-4cde-8f90-123456789abc',
  'artist-credit':[{name:'Alice',joinphrase:' & '},{artist:{name:'Bob'}}],
  title:'A song',length:203120,
  releases:[{title:'Demo'},{status:'Official',title:'My Album'}],
  isrcs:['bad value','USABC2300123']
}

test('MusicBrainz searches both title and credited artists, including script and name variants',()=>{
  for(const name of ['Coldplay','alan walker','mars','南征北战','徐梦圆']){
    const q=recordingQuery(name)
    assert.ok(q.includes('"'+name+'"'))
    assert.match(q,/artist:/)
    assert.match(q,/recording:/)
  }
  assert.match(recordingQuery('南征北战'),/南征北戰/)
  assert.match(recordingQuery('徐夢圓'),/徐梦圆/)
  assert.match(recordingQuery('林俊杰 江南'),/林俊傑/)
  assert.match(recordingQuery('周杰伦晴天'),/周杰倫.* AND recording:"晴天"/)
  for(const term of ['Coldplay Yellow','Yellow - Coldplay','周杰伦 晴天']){
    const q=recordingQuery(term)
    assert.match(q,/ AND recording:/)
    assert.match(q,/artist:/)
  }
  assert.equal(recordingQuery('*:*"~&'), '')
  const syntax=recordingQuery('a" OR *:* &isrc:unknown')
  assert.doesNotMatch(syntax,/\*|&|isrc:|""/)
})

test('MusicBrainz rows provide catalog links only, filtering videos, invalid IDs and duplicate recordings',()=>{
  const other='01234567-4321-4123-9527-123456789abc'
  const hits=musicBrainzRows([
    null,{},'wrong',{...recording,video:true},{...recording,id:recording.id+'/a'},
    {...recording,'artist-credit':[]},recording,recording,{...recording,id:other},
    {...recording,id:other,isrcs:[],title:'A song (live)',length:null,releases:[]}
  ])
  assert.equal(hits.length,2)
  assert.deepEqual(hits[0],{
    title:'A song',artist:'Alice & Bob',duration:203.12,album:'My Album',isrc:'USABC2300123',
    id:'mb:'+recording.id,source:'MusicBrainz',page:'https://musicbrainz.org/recording/'+recording.id
  })
  assert.equal(hits[1].duration,0)
  assert.equal(hits[1].title,'A song (live)')
  assert.equal('files' in hits[1],false)
})

test('MusicBrainz uses a credential-free read, caches success in memory, and stops cancelled lookups',async t=>{
  let requests=0
  t.mock.method(globalThis,'fetch',async (url:string,opts:RequestInit)=>{
    requests++
    const u=new URL(url)
    assert.equal(u.origin,'https://musicbrainz.org')
    assert.equal(u.pathname,'/ws/2/recording/')
    assert.equal(u.searchParams.get('query'),recordingQuery('Coldplay'))
    assert.equal(opts.credentials,'omit')
    assert.equal(opts.referrerPolicy,'no-referrer')
    assert.equal(opts.redirect,'error')
    return Response.json({recordings:[recording]})
  })
  const {signal}=new AbortController()
  const first=await searchMusicBrainz('Coldplay',signal)
  assert.equal(first.length,1)
  first[0].title='edited elsewhere'
  assert.equal((await searchMusicBrainz('Coldplay',signal))[0].title,recording.title)
  const controller=new AbortController()
  const pending=searchMusicBrainz('another',controller.signal)
  controller.abort()
  await assert.rejects(pending,{name:'AbortError'})
  await assert.rejects(searchMusicBrainz('Coldplay',controller.signal),{name:'AbortError'})
  assert.deepEqual(await searchMusicBrainz('***',signal),[])
  assert.equal(requests,1)
})

test('MusicBrainz reports provider failures without mistaking them for empty matches, respecting Retry-After',async t=>{
  let clock=Date.now()+10000
  t.mock.method(Date,'now',()=>clock)
  const responses=[
    new Response('x',{headers:{'Content-Length':String(2**22)}}),
    Response.json({recordings:'bad'}),
    new Response('',{status:503,headers:{'Retry-After':'60'}})
  ]
  let calls=0
  t.mock.method(globalThis,'fetch',async()=>responses[calls++])
  const lookup=()=>searchMusicBrainz('busy',new AbortController().signal)
  await assert.rejects(lookup())
  clock+=1500
  await assert.rejects(lookup())
  clock+=1500
  await assert.rejects(lookup())
  clock+=30000
  await assert.rejects(lookup())
  assert.equal(calls,3)
})
