import type { Analysis } from './arrange.ts'
import type { Accents, BarCue, Gesture, Section, Voice } from './types.ts'

// Each group describes a colour relationship, not a fixed sequence. Look IDs
// refer back to the editable sRGB palettes and HDR levels in the project.
const families = [
  {name:'靛蓝与翡翠', base:[2,6,9], accents:[4,9,12], sound:'air'},
  {name:'琥珀与朱红', base:[7,8,11], accents:[5,7,8], sound:'bass'},
  {name:'紫晶与玫红', base:[10,11,12], accents:[2,11,12], sound:'melody'},
  {name:'冷银与深蓝', base:[3,4,2], accents:[3,5,6], sound:'drums'},
  {name:'青绿与金色', base:[9,6,7], accents:[4,7,9], sound:'bass'},
  {name:'蓝紫与桃红', base:[11,2,10], accents:[6,10,11], sound:'melody'},
] as const
export const variationCount=families.length*2
const id=(n:number)=>'L'+String(n).padStart(2,'0')
const clamp=(n:number)=>Math.max(0,Math.min(1,n))

// One song, one family order. The take chooses a reproducible pass through
// it. No calls to a random source during playback, scrubbing or A/B.
function signature(f:Analysis){
  let seed=Math.round(f.bpm*100+f.duration*1000)
  const add=(v:number)=>{seed=Math.imul(seed^Math.round(v*4096),16777619)}
  for(const value of f.waveform)add(value)
  if(f.accents)for(const key of ['kick','snare','hat','note'] as const)
    for(const value of f.accents[key])add(value)
  return seed
}
function dice(seed:number){
  return ()=>{
    seed=(seed+0x6d2b79f5)|0
    let x=Math.imul(seed^(seed>>>15),seed|1)
    x^=x+Math.imul(x^(x>>>7),x|61)
    return ((x^(x>>>14))>>>0)/4294967296
  }
}

function density(events:number[]|undefined,start:number,end:number,notes=false){
  if(!events?.length)return 0
  let lo=0,hi=events.length/2
  while(lo<hi){
    const m=(lo+hi)>>>1
    if(events[m*2]<start)lo=m+1
    else hi=m
  }
  let strength=0
  for(let i=lo*2;i<events.length&&events[i]<end;i+=2)
    strength+=notes?1:.4+.6*events[i+1]
  return strength
}
// Short kick transients can drive the dance floor while carrying very little
// average energy. Keep these phrases out of the ambient breakdown cue list.
export function phraseEnergy(f:Analysis,start:number,end:number){
  const a=analyse(f,start,end)
  const groove=clamp(a.kick)*.55+clamp(a.snare)*.16+clamp(a.hat)*.09
  return Math.max(.21,a.energy,groove+a.energy*.2)
}
function analyse(f:Analysis,start:number,end:number){
  const spb=60/f.bpm
  const length=Math.max(1,(end-start)/spb)
  const first=Math.max(0,Math.round((start-f.offset)/spb))
  const last=Math.max(first+1,Math.round((end-f.offset)/spb))
  const mean=(a?:number[])=>{
    if(!a)return 0
    let sum=0
    const n=Math.min(a.length,last)
    for(let i=first;i<n;i++)sum+=a[i]
    return sum/Math.max(1,n-first)
  }
  const hits=(k:keyof Accents)=>density(f.accents?.[k],start,end,k==='note')/length
  const kick=hits('kick'),snare=hits('snare'),hat=hits('hat'),note=hits('note')
  const energy=mean(f.beatEnergy)
  return {kick,snare,note,hat,energy,
    bass:clamp(kick*.72+mean(f.bass)*.65),
    air:clamp(mean(f.air)*.62+hat*.31),
    drums:clamp(snare*1.04+hat*.24+(f.bpm-98)/220),
    melody:clamp(note*.62+(1-clamp(kick))*.24)}
}
type Profile=ReturnType<typeof analyse>
function leader(a:Profile,type:Section['type']):Voice{
  // A missing backbeat must not turn off all accents on a four-on-the-floor track.
  const bass=a.kick*(type==='drop'?1.8:1)
  const snare=a.snare*(type==='build'?2.15:1.25)
  const notes=a.note*(type==='breakdown'||type==='intro'?.94:.48)
  if(!bass&&!snare&&!notes)return 'rest'
  if(snare>Math.max(bass,notes))return 'snare'
  return notes>bass?'note':'kick'
}
const gestures:Record<Voice,Gesture[]>={
  kick:['split','orbit','spread','opening'],snare:['reply','split','waves','orbit'],
  note:['pools','waves','opening','reply'],rest:['solo','pools','opening'],
}
const openings:Record<Voice,Gesture[]>={
  kick:['spread','alternate','petals','rake','stagger','split'],
  snare:['alternate','rake','stagger','spread','reply','petals'],
  note:['rake','petals','spread','orbit','alternate','waves'],
  rest:['petals','spread','rake','alternate','split','orbit'],
}
const forms={
  kick:[8,9,5,3,12],snare:[3,11,5,9,4],note:[2,10,12,6,11],rest:[4,6,10,7,2],
}

// Deal a ring of related choices. Compare across takes AND down the song
// so a short repeating clip gets the same variety as a complete arrangement.
function deal(pool:readonly number[],row:number[],column:number,previous?:number[],reprise?:number[],colours?:number[]){
  const left=row[column-1],wrap=column===variationCount-1?row[0]:undefined
  let best=-Infinity,result=pool[0]
  for(const n of pool){
    if(n===left||n===wrap||n===previous?.[column])continue
    let score=Number(n!==reprise?.[column])*2+Number(n!==row[column-2])*3
    for(let j=0;j<column;j++){
      if(row[j]!==n)continue
      score-=1
      if(colours&&colours[j]===colours[column])score-=32
    }
    if(score>best){result=n;best=score}
  }
  row.push(result)
}
function rotate(list:readonly number[],random:()=>number){
  const start=Math.floor(random()*list.length)
  return [...list.slice(start),...list.slice(0,start)]
}

// Run only when compiling a local set. The result is small plain data on the
// section. The renderer reads its current bar directly from the audio clock.
export function composeLights(f:Analysis,sections:Section[],take:number){
  const index=((take%variationCount)+variationCount)%variationCount
  const seed=signature(f),spb=60/f.bpm,order=dice(seed)
  const song=analyse(f,0,f.duration)
  const choices=families.map(family=>({family,weight:song[family.sound]+order()*.52}))
    .sort((a,b)=>b.weight-a.weight)
  const {family}=choices[index%choices.length]
  const second=index>=families.length
  const recent=new Map<string,number[]>()
  let drops=0
  let previous:number[]|undefined,previousMotif:number[]|undefined,lastMove:Gesture|undefined
  for(let i=0;i<sections.length;i++){
    const section=sections[i],type=section.type
    const start=section.t,end=sections[i+1]?.t??f.duration
    const phraseSeed=seed^Math.imul(Math.round(start*1000),49157)
    const random=dice(phraseSeed^Math.imul(index+1,0x9e3779b1))
    const pick=<T>(pool:readonly T[])=>pool[Math.floor(random()*pool.length)]
    const a=analyse(f,start,end)
    const voice=leader(a,type)
    const peak=type==='drop',rising=type==='build',quiet=type==='breakdown'||type==='outro'
    const hot=peak||rising||a.energy>.7&&a.bass>.42
    const formsForVoice=forms[voice]
    const shapes=quiet?[4,6,10,11,2,7,12]:peak?[...formsForVoice,12,9,5,7,8,3,11]:[...formsForVoice,7,6,4,2]
    const colours:number[]=[],motifs:number[]=[]
    const cards=dice(phraseSeed)
    for(let col=0;col<variationCount;col++){
      const family=choices[col%choices.length].family
      const order=rotate(hot?family.accents:family.base,cards)
      // The remaining related shades are available if the phrase above and
      // the versions to either side have already used the preferred three.
      const related=hot?family.base:family.accents
      deal([...order,...related],colours,col,previous,recent.get(type))
      deal(rotate(shapes,cards),motifs,col,previousMotif,recent.get(type+'-motif'),colours)
    }
    section.look=id(colours[index])
    const bars:BarCue[]=[]
    const count=Math.max(1,Math.ceil((end-start)/(4*spb)-1e-6))
    for(let b=0;b<count;b++){
      const time=start+4*spb*b
      const pulse=analyse(f,time,Math.min(end,time+4*spb))
      const lead=leader(pulse,type)
      const pool=gestures[lead].slice()
      if(pulse.hat>.7)pool.push('orbit','waves')
      if(pulse.bass>.52)pool.push('split','opening')
      if(pulse.energy<.25||quiet)pool.push('solo','pools','pools')
      if(peak||rising)pool.push('waves','orbit')
      if(rising)pool.push('reply')
      if(second)pool.push('reply','waves')
      const candidates=pool.filter(move=>move!==lastMove&&
        (!(quiet||rising)||move!=='spread')&&(!(rising||peak)||move!=='solo'))
      // The downbeat is always legible. A build first trades sides, then
      // gathers at the centre. It does not use up the panorama before a drop.
      let gesture=pick(candidates)
      if(peak&&b%8===0){
        const openingsForVoice=openings[lead]
        gesture=openingsForVoice[(index+drops+b/8)%openingsForVoice.length]
      }
      else if(rising&&b===count-1)gesture=second?'waves':'orbit'
      else if(quiet&&b===0)gesture=second?'pools':'solo'
      else if(type==='outro'&&b===count-1)gesture='solo'
      // Repeat the first bar's blocking for its answer while following
      // every measured attack. A new voice, build or drop can take the lead.
      if(b%2===1 && !peak && !rising && type!=='outro' && bars[b-1].voice===lead)
        gesture=bars[b-1].gesture
      bars.push({gesture,voice:lead})
      lastMove=gesture
    }
    section.visual={look:section.look,motif:id(motifs[index]),bars,voice}
    if(peak)drops++
    recent.set(type,colours);recent.set(type+'-motif',motifs)
    previous=colours;previousMotif=motifs
  }
  return {index,count:variationCount,name:family.name}
}
