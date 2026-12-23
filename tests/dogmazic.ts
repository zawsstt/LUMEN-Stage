import test from 'node:test'
import assert from 'node:assert/strict'
import { dogmazicFile, dogmazicPage, searchDogmazic } from '../src/audio/dogmazic.ts'

const host='https://play.dogmazic.net'
const page=(id:number)=>host+'/song.php?action=show_song&song_id='+id
const file=(id:number)=>host+'/stream.php?action=download&song_id='+id
const link=(id:number)=>'<a href="'+file(id).replace('&','&amp;')+'">Download</a>'
const by='https://creativecommons.org/licenses/by/4.0/'
const nc='http://creativecommons.org/licenses/by-nc-sa/2.0/fr/deed.fr'
const row=(id:number,terms=by,name='Name',time='2:30')=>'<tr id="song_'+id+'">'+
  '<td class="cel_song"><a href="#">'+name+'</a></td><td class="cel_artist"><a href="#">Artist</a></td>'+
  '<td class="cel_time">'+time+'</td><td class="cel_license"><a href="'+terms+'">CC</a></td>'+link(id)+'</tr>'
const detail=(id:number,terms=by,format='mp3')=>'<script type="application/ld+json">'+JSON.stringify({
  '@type':'MusicRecording',name:'Name '+id,url:page(id),byArtist:{name:'Artist'},license:terms,duration:'PT2M30S'
})+'</script><a href="'+host+'/play/type/song/oid/'+id+'/uid/-1/name/a.'+format+'">Link</a>'+link(id)
const html=(text:string)=>new Response(text,{headers:{'Content-Type':'text/html; charset=UTF-8'}})
const search=(query='test')=>searchDogmazic(query,new AbortController().signal)

test('Dogmazic accepts only the public song page and the official download action',()=>{
  assert.ok(dogmazicFile(new URL(file(123))))
  assert.ok(dogmazicPage(new URL(page(123))))
  assert.equal(dogmazicFile(new URL(page(123))),false)
  assert.equal(dogmazicPage(new URL(file(123))),false)
  for(const invalid of [file(0),file(-3),file(1)+'&key=example',file(1)+'#other',file(1).replace('download','play'),
    file(1).replace('https:','http:'),file(1).replace('.net/','.net.example/'),host+'/play/type/song/oid/1/uid/-1/name/a.mp3']){
    assert.equal(dogmazicFile(new URL(invalid)),false)
  }
})

test('Dogmazic reads only metadata and displays the exact license, including noncommercial terms',async t=>{
  const query='dance & 夜',pages:string[]=[]
  t.mock.method(globalThis,'fetch',async(raw:string,options:RequestInit)=>{
    assert.equal(options.credentials,'omit')
    assert.equal(options.referrerPolicy,'no-referrer')
    assert.equal(options.redirect,'error')
    const url=new URL(raw)
    assert.equal(url.origin,host)
    if(url.pathname==='/search.php'){
      assert.equal(url.searchParams.get('rule_1_input'),query)
      return html(row(1,nc)+row(2,by,query)+row(2)+row(3,nc.replace('nc-sa','nc-nd'))+
        row(4,'https://example.com/licenses/by/4.0/')+row(5).replace(link(5),'')+row(6,by,'Name','16:00'))
    }
    pages.push(raw)
    return html(raw===page(1)?detail(1,nc):detail(2,by,'flac'))
  })
  const songs=await search(query)
  assert.deepEqual(pages,[page(2),page(1)])
  assert.deepEqual(songs.map(s=>[s.title,s.duration,s.license,s.files[0].format,s.files[0].url]),[
    ['Name 2',150,'CC BY 4.0','flac',file(2)],
    ['Name 1',150,'CC BY-NC-SA 2.0 FR · 仅限非商业','mp3',file(1)]
  ])
})

test('Dogmazic rejects stale permissions, missing downloads, changed recordings and unknown formats',async t=>{
  const pages=[detail(1,nc),detail(2).replace(link(2),''),detail(3).replace(page(3),page(9)),detail(4,by,'zip'),'bad']
  t.mock.method(globalThis,'fetch',async(raw:string)=>{
    const id=Number(new URL(raw).searchParams.get('song_id'))
    return html(id?pages[id-1]:pages.map((_,i)=>row(i+1)).join(''))
  })
  assert.deepEqual(await search(),[])
})

test('Dogmazic caps the number and concurrency of detail requests and tolerates one missing record',async t=>{
  let count=0,busy=0,peak=0
  t.mock.method(globalThis,'fetch',async(raw:string)=>{
    const id=Number(new URL(raw).searchParams.get('song_id'))
    if(!id)return html(Array.from({length:20},(_,i)=>row(i+1)).join(''))
    count++
    peak=Math.max(peak,++busy)
    await Promise.resolve()
    busy--
    if(id===3)return new Response(null,{status:503})
    return html(detail(id))
  })
  assert.equal((await search()).length,5)
  assert.equal(count,6)
  assert.equal(peak,2)
})

test('Dogmazic rejects oversized pages and does not start cancelled or blank searches',async t=>{
  let calls=0
  t.mock.method(globalThis,'fetch',async()=>{
    calls++
    return html('x'.repeat(1024*1024+1))
  })
  await assert.rejects(searchDogmazic('dance',AbortSignal.abort()),{name:'AbortError'})
  assert.deepEqual(await search(' '),[])
  await assert.rejects(search(),/过大/)
  assert.equal(calls,1)
})
