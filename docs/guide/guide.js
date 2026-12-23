'use strict'
const $=id=>document.getElementById(id)
const data=JSON.parse($('data').textContent)
const {scenes,songbook,shots,translations,forms}=data
const motion=data.motion.map(slug=>({slug}))
const hosted=/^https?:$/.test(location.protocol)
const url=hosted?new URL('../',location.href).href:'https://zawsstt.github.io/LUMEN-Stage/'
const all=scenes.filter(x=>x.type)
const featureOrder=['phoenix','dragon','rail','harbor','jelly','lance','manta','dunes','storm','cranes','city','bloom','armillary','orbit','moon','voyager','caldera','aurora','strings','peaks']
const gallery=[...featureOrder.map(slug=>all.find(s=>s.slug===slug)),...all.filter(s=>s.type==='motif')]
const query=new URLSearchParams(location.search)
const browserLanguage=navigator.language||'en'
const fallback=/^zh-(tw|hk|mo|hant)/i.test(browserLanguage)?'zh-TW':/^zh/i.test(browserLanguage)?'zh-CN':browserLanguage.split('-')[0]
const language=[query.get('lang'),fallback,'en'].find(k=>Object.hasOwn(translations,k))
const trackById=id=>songbook.find(t=>t.id===id)
const initialCue=t=>Math.max(0,t.cues.findIndex(c=>c.fire!==undefined))
let track=trackById(query.get('track'))??songbook[0],pick=initialCue(track)
let manual=false,subject=gallery[0],route=5,span=32,filter='all',timer,words
const beats=n=>words.beats.replace('{n}',n)
const shell=cue=>words.shell.replace('{name}',words.shells[cue.fire])
function option(parent,value,label){
 const o=document.createElement('option')
 o.value=String(value);o.textContent=label;parent.append(o)
}

function localize(lang){
 words=translations[lang]
 document.documentElement.lang=lang
 document.title=words.site
 $('language').value=lang
 $('stageFilm').href='https://zawsstt.github.io/LUMEN-Stage/film/?v=stage&lang='+lang
 $('patternFilm').href='https://zawsstt.github.io/LUMEN-Stage/film/?v=patterns&lang='+lang
 if(hosted){
   const here=new URL(location.href)
   here.searchParams.set('lang',lang)
   history.replaceState(null,'',here)
 }
 for(const el of document.querySelectorAll('[data-i18n]'))el.textContent=words[el.dataset.i18n]
 for(const [id,key] of Object.entries({language:'lang',stage:'hero',prev:'prev',next:'next',durations:'cycle',
      copy:'copy',fallback:'fallback',timeline:'timeline',filters:'filters'}))$(id).setAttribute('aria-label',words[key])
 document.querySelector('.tabs').setAttribute('aria-label',words.mode)
 $('copy').title=words.copy
 for(const b of $('durations').children)b.textContent=beats(b.dataset.n)
 for(const b of $('filters').children){
   const k=b.dataset.filter
   b.textContent=words[k==='motif'?'study':k]+' '+(k==='all'?gallery.length:gallery.filter(s=>s.type===k).length)
 }
 for(const s of scenes)s.name=words.sceneNames[s.id]
 for(const [n,m] of motion.entries())m.name=words.motion[n]
 for(const field of ['song','art','relay'])$(field).replaceChildren()
 for(const [i,t] of songbook.entries()){
   t.title=words.songNames[i];t.artist=words.artists[i]
   option($('song'),t.id,t.title+' · '+t.artist)
   for(const cue of t.cues){
     cue.slug=scenes[cue.id].slug
     cue.title=scenes[cue.id].name
     if(cue.fire!==undefined)cue.shell='fire-'+forms[cue.fire]
   }
 }
 for(const [type,label] of [['story',words.story],['motif',words.study]]){
   const group=document.createElement('optgroup')
   group.label=label
   for(const s of gallery.filter(s=>s.type===type))option(group,s.id,s.name)
   $('art').append(group)
 }
 for(const [i,m] of motion.entries())if(i)option($('relay'),i,m.name)
 reset()
}

const padded=i=>String(i).padStart(2,'0')
function stamp(s,digits=true){
 const x=Math.round(100*s),sec=Math.floor(x/100)
 return padded(Math.floor(sec/60))+':'+padded(sec%60)+(digits?'.'+padded(x%100):'')
}
const set=(id,val)=>{$(id).textContent=val}
const pressed=(node,val)=>node.setAttribute('aria-pressed',String(!!val))
function lead(){
 const seconds=60*span/track.bpm
 const k=Math.max(0,Math.ceil(track.first/seconds-.5))
 return +Math.min(track.duration-1,(k+.5)*seconds).toFixed(3)
}
function target(){
 const query=new URLSearchParams({track:track.id,t:manual?lead():track.cues[pick].seek,seat:'3'})
 if(manual){query.set('scene',subject.slug);query.set('relay',motion[route].slug);query.set('length',span)}
 return '#'+query
}
function updateHero(){
 clearTimeout(timer)
 $('toast').hidden=true
 const cue=track.cues[pick],n=manual?route:cue.route
 const time=manual?lead():cue.t
 const photo=manual?(subject.slug==='shutter'&&route>1?'bank-'+motion[route].slug:subject.slug):cue.shell||cue.slug
 $('image').src=shots[photo]
 $('image').alt=words.stageStill.replace('{name}',manual?subject.name:cue.shell?shell(cue):cue.title)
 set('timing',manual?subject.name:stamp(time))
 set('shotType',manual?'WALL STUDY':cue.shell?'FIREWORKS':'STAGE VIEW')
 set('sceneCap',manual?motion[route].name+' · '+beats(span):cue.title+' · '+(cue.shell?shell(cue):motion[n].name))
 set('title',manual?words.manual:track.title)
 set('kicker',manual?'CUSTOM MIX':('TRACK '+padded(songbook.indexOf(track)+1)+' / 08'))
 $('artist').textContent=manual?track.title:track.artist
 const bpm=document.createElement('b');bpm.textContent=track.bpm+' BPM';$('artist').append(bpm)
 set('part',words.parts[cue.kind]);set('linkage',motion[n].name);set('length',beats(cue.beats))
 $('facts').hidden=manual;$('controls').hidden=!manual
 if(manual) set('detail',words.tips[n])
 else if(cue.shell)set('detail',words.fireTips[cue.fire]+' '+words.fireLead)
 else set('detail',words.tips[n]+' '+(cue.t>0?words.before:words.fromStart))
 set('cta',words.enter.replace('{time}',stamp(manual?lead():cue.seek)))
 set('note',manual?words.manualNote:words.autoNote)
 $('start').href=url+target();$('desk').href=url+'desk/'+target()
 $('fallback').hidden=true
 $('song').value=track.id;$('relay').value=route;$('art').value=subject.id
 $('chart').hidden=manual;$('filters').hidden=!manual;$('legend').hidden=manual||!track.cues.some(c=>c.shell)
 set('gridTitle',manual?words.gallery:words.sequence)
 pressed($('set'),!manual);pressed($('custom'),manual)
 for(const b of $('durations').children)pressed(b,Number(b.dataset.n)===span)
 for(const b of $('filters').children)pressed(b,b.dataset.filter===filter)
}
function focusHero(){
 const r=$('stage').getBoundingClientRect()
 if(r.top<0||r.bottom>innerHeight)$('stage').scrollIntoView({block:'start',behavior:'instant'})
}
function use(i,move=false){
 if(manual)subject=scenes[i]
 else pick=i
 updateHero();markCards();if(!manual)timebar()
 if(move)focusHero()
}
function timebar(){
 const bar=$('timeline')
 bar.replaceChildren()
 const cue=track.cues[pick],end=cue.t+cue.beats*60/track.bpm
 const peak=Math.max(...track.wave,1)
 for(const [i,h] of track.wave.entries()){
   const line=document.createElement('i')
   const t=track.duration*(i+.5)/track.wave.length
   if(t>=cue.t&&t<end)line.className='lit'
   line.style.height=(12+88*h/peak)+'%'
   bar.append(line)
 }
 for(const [i,c] of track.cues.entries()){
   const button=document.createElement('button')
   const position=i?c.t:0,last=track.cues[i+1]?.t??track.duration
   button.style.left=(100*position/track.duration)+'%'
   button.style.width=(100*(last-position)/track.duration)+'%'
   button.title=stamp(c.t)+' · '+c.title
   button.setAttribute('aria-label',button.title)
   if(c.shell)button.classList.add('fire')
   pressed(button,i===pick)
   button.onclick=()=>{use(i,true);bar.querySelectorAll('button')[i].focus({preventScroll:true})}
   bar.append(button)
 }
 set('total',stamp(track.duration,false))
}
const items=()=>manual?gallery.filter(c=>filter==='all'||c.type===filter):track.cues
function markCards(){
 for(const card of $('cards').children)pressed(card,+card.dataset.id===(manual?subject.id:pick))
}
function cards(){
 const list=items(),out=$('cards')
 out.replaceChildren()
 set('amount',padded(list.length))
 for(const [i,item] of list.entries()){
   const card=document.createElement('button'),id=manual?item.id:i
   card.className='card';card.dataset.id=id
   const thumb=document.createElement('span');thumb.className='thumb'
   const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.alt='';img.src=shots[item.shell||item.slug];thumb.append(img)
   const order=document.createElement('span');order.className='order';order.textContent=manual?padded(gallery.indexOf(item)+1):stamp(item.t);thumb.append(order)
   if(item.shell){
     const spark=document.createElement('span');spark.className='spark';spark.textContent='◆ '+words.shells[item.fire];thumb.append(spark)
   }
   const caption=document.createElement('span');caption.className='caption';caption.textContent=manual?item.name:item.title
   const sub=document.createElement('small');sub.textContent=manual?(item.type==='story'?words.story:words.study):words.parts[item.kind]+' · '+beats(item.beats)
   caption.append(sub);card.append(thumb,caption);card.onclick=()=>use(id,true);out.append(card)
 }
 markCards()
}
function reset(){
 updateHero()
 if(!manual)timebar()
 cards()
}
$('language').onchange=e=>localize(e.target.value)
$('song').onchange=e=>{
 track=trackById(e.target.value)
 pick=initialCue(track)
 reset()
}
$('set').onclick=()=>{manual=false;reset()}
$('custom').onclick=()=>{manual=true;reset()}
$('art').onchange=e=>{subject=scenes[+e.target.value];if(filter!=='all'&&filter!==subject.type)filter='all';reset()}
$('relay').onchange=e=>{route=+e.target.value;updateHero()}
for(const b of $('durations').children)b.onclick=()=>{span=+b.dataset.n;updateHero()}
for(const b of $('filters').children)b.onclick=()=>{
 filter=b.dataset.filter
 if(!items().includes(subject))subject=items()[0]
 reset()
}
function move(n){
 const list=items()
 const at=manual?list.indexOf(subject):pick
 const k=(at+n+list.length)%list.length
 use(manual?list[k].id:k)
}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1)
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||['INPUT','SELECT'].includes(e.target.tagName))return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
})
$('copy').onclick=async()=>{
 const link=$('start').href
 try{
   await navigator.clipboard.writeText(link)
   if(link!==$('start').href)return
   set('toast',words.copied);$('toast').hidden=false
   clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,1800)
 }catch{
   if(link!==$('start').href)return
   const input=$('fallback');input.value=link;input.hidden=false;input.focus();input.select()
 }
}
localize(language)
