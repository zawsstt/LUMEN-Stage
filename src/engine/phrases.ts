import { musicalBeat } from '../audio/phase.ts'
import type { Section,Track } from '../audio/types.ts'
import { config, type State } from '../config/runtime.ts'
import { Scene as S,Relay,isMotif } from './repertoire.ts'
import { bassReturns,quietRelease,stagingDrive,stagingFor,surgeAt } from './drive.ts'

export type ImageCue={id:number;direction:number;route:number;seed:number;span:number;cycle?:number}
export type Take=ImageCue&{
  start:number;before?:ImageCue;after?:ImageCue;prevSection?:number;nextSection?:number
  adaptive?:boolean;punctuation?:number
}

const album=['tide','halide','amber','prism','drift','nine','halo','ignition']
const calm=[S.moon,S.aurora,S.peaks,S.jelly,S.cranes,S.harbor,S.bloom,S.manta,S.armillary,S.rail,S.dunes,S.strings]
const lift=[S.orbit,S.rail,S.city,S.storm,S.voyager,S.lance,S.dunes,S.armillary,S.cranes,S.strings,S.caldera,S.dragon]
const crest=[S.dragon,S.city,S.manta,S.phoenix,S.storm,S.voyager,S.lance,S.caldera,S.rail,S.orbit,S.dunes,S.bloom]
const stories=[...new Set([...calm,...lift,...crest])]
const mod=(x:number,n:number)=>((x%n)+n)%n
function seedFor(track:Track){
  const key=[track.id,track.title,track.artist,track.bpm,track.arrangement?.index??0].join('|')
  let h=2166136261
  for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619)
  return (h^(h>>>16))>>>0
}

// The first disc retains the chapter marks from the original seven-shot film.
// Later bars, all other scores and imports use the long-form arrangement.
const premiere:Record<number,number[]>={
  0:[0,S.moon],32:[S.orbit,S.lance],160:[S.strings,S.peaks],192:[S.cranes,S.voyager]
}
function sectionSpan(track:Track,i:number) {
  const a=track.sections[i].t,b=track.sections[i+1]?.t??track.duration
  const spb=60/track.bpm
  const boundary=(t:number)=>{
    const v=musicalBeat((t-track.offset)/spb,track.rhythm)
    return track.rhythm&&Math.abs(v-Math.round(v))<.04?Math.round(v):v
  }
  const span=boundary(b)-(a===0&&!track.rhythm?0:boundary(a))
  return Math.max(0,Math.round(span*1e6)/1e6)
}
const travel=[Relay.ripple,Relay.rows,Relay.shuttle,Relay.iris,Relay.converge,Relay.braid,Relay.answer,Relay.echo]
// Match the strongest section's local construction to a large-scale study.
// Ripple becomes flowing metal, faceted panels split light through a prism.
const materials=[S.idle,S.idle,S.poles,S.lenses,S.mercury,S.speedway,S.ridges,
  S.shutter,S.scales,S.spectrum,S.tunnel,S.spectrum,S.crystals]
const pickDir=(id:number,seed:number)=>id===S.strings||id===S.lance||!(seed%2)?1:-1

// Imports arrive one by one. Reserve their principal patterns when a score
// first opens, never on a render tick. A seek, replay or marker edit keeps
// the assignment. Only numeric fingerprints and choices live in this tab.
class ImportPatterns {
  private history=new Map<number,number[]>()
  private available=new Set<number>()
  private recent:number[]=[]
  open(seed:number){
    const saved=this.history.get(seed)??[]
    this.history.delete(seed)
    this.history.set(seed,saved)
    if(this.history.size>128)this.history.delete(this.history.keys().next().value!)
    let index=0
    return (suggestion:number,used:number[])=>{
      const slot=index++
      if(saved[slot]!==undefined)return saved[slot]
      if(!this.available.size)
        for(let i:number=S.shutter;i<=S.crystals;i++)this.available.add(i)
      const rest=[...this.available]
      const fresh=rest.filter(id=>!used.includes(id))
      const pool=fresh.length?fresh:rest
      const spaced=pool.filter(id=>!this.recent.includes(id))
      const options=spaced.length?spaced:pool
      const id=options.includes(suggestion)?suggestion:options[(seed+slot*5)%options.length]
      this.available.delete(id)
      this.recent.push(id)
      if(this.recent.length>3)this.recent.shift()
      return saved[slot]=id
    }
  }
}

// Cues in this list are independent of the playback head. Skipping ahead,
// scrubbing backwards and rendering offline pick exactly the same two images.
export function arrange(track:Track,imports?:ImportPatterns) {
  const slot=album.indexOf(track.id),seed=seedFor(track)
  const drive=stagingDrive(track)
  const mode=track.id.startsWith('local-')&&track.accents?stagingFor(drive):undefined
  const spb=60/track.bpm
  const reserve=track.id.startsWith('local-')?(imports??new ImportPatterns()).open(seed):undefined
  const peak=mode==='sweep'?track.sections.reduce((best,s,i)=>
    s.type==='drop'&&(best<0||s.e>track.sections[best].e)?i:best,-1):-1
  const crestLook=track.sections[peak]?.visual?.motif??track.sections[peak]?.look
  const signature=materials[config.looks[crestLook??'']?.pattern??0]||S.spectrum
  const key=slot===0?0:seed%65521
  const base=slot<0?seed:slot*7
  const cuts:Take[][]=[]
  const used:number[]=[],blocks:number[]=[]
  let order=0,drop=0,moving=0,classic=0,studies=0
  function select(pool:number[],choice:number,preferred=0){
    if(preferred&&!used.includes(preferred))return preferred
    for(const set of [pool,stories]){
      for(let j=0;j<set.length;j++){
        const candidate=set[mod(choice+j*5,set.length)]
        if(!used.includes(candidate))return candidate
      }
      for(const id of set)if(!used.includes(id))return id
    }
    // Long mixes: move the least recently seen member of the right family
    // back into rotation once the full twenty pictures have all played.
    return pool.reduce((a,b)=>used.indexOf(a)<used.indexOf(b)?a:b)
  }
  function remember(list:number[],id:number){
    const index=list.indexOf(id)
    if(index>=0)list.splice(index,1)
    list.push(id)
  }
  for(const [i,s] of track.sections.entries()){
    const total=sectionSpan(track,i),startBeat=Math.round(s.t*track.bpm/60)
    const row:Take[]=[],isDrop=s.type==='drop'
    cuts.push(row)
    let t=0
    const chapter=slot===0&&total===32?premiere[startBeat]:undefined
    function add(id:number,span:number,route=1){
      if(span<=0)return
      const variation=(seed+order*277+drop*31)>>>0
      const current:Take={id,start:t,span,route,seed:variation,direction:pickDir(id,variation)}
      if(mode)current.adaptive=true
      if(mode&&isMotif(id))current.cycle=track.bpm<108?4:8
      classic=id?0:classic+span
      if(!isMotif(id))moving=0
      if(id)remember(isMotif(id)?blocks:used,id)
      row.push(current)
      t+=span
      order++
    }
    function hero(length:number,pool:number[],index:number,route=1,preferred=0){
      const note=s.visual?.bars[Math.floor(t/4)]?.voice??s.visual?.voice
      const wantsStrings=note==='note'&&s.type==='verse'&&t===0
      const offset=note==='note'?2:note==='snare'?4:0
      add(select(pool,index+offset,preferred||(wantsStrings?S.strings:0)),length,route)
    }
    if(mode){
      const next=track.sections[i+1],pickup=next?.type==='drop'
      const last=cuts[i-1]?.at(-1)
      const scenic=mode==='scenic'||mode==='mixed'&&!isDrop&&!pickup&&s.type!=='build'&&
        (s.type!=='intro'||s.e>.4)
      function motion(span:number,carry=false){
        if(span<=0)return
        if(carry&&last&&isMotif(last.id)){
          add(last.id,span,last.route)
          moving+=span
          return
        }
        // Suggest different materials per song. Save its signature for a
        // sustained crest, independently of any manual fireworks switch.
        const n=studies++,draw=Math.imul(seed^(n+1)*7919,0x9e3779b1)>>>0
        const featured=peak>=0&&(i===peak||i+1===peak)&&!blocks.includes(signature)
        const other=S.shutter+((draw>>>12)%(peak>=0?11:12))
        const id=featured?signature:peak>=0&&other>=signature?other+1:other
        add(reserve!(id,blocks),span,travel[(base+n*5)%8])
        moving=span
      }
      function house(span:number){
        if(span<=0)return
        add(S.idle,span)
      }
      if(s.type==='outro')house(total)
      else if(scenic){
        // A pop verse is a single readable shot. Give each subject time
        // to develop, even if the detector found a double-time grid.
        const target=Math.max(24,Math.round(18/spb/8)*8)
        const pool=isDrop?crest:s.type==='build'?lift:calm
        while(total-t>1e-6){
          const left=total-t
          if(left*spb<4)house(left)
          else hero(left<target*1.55?left:target,pool,base+i*3+row.length*7,
            isDrop?travel[(base+drop)%8]:Relay.wall)
        }
      }else if(isDrop){
        // The artwork is already running on the pickup. Follow short
        // consecutive drops with one continuous subject and moving banks.
        const long=total*spb>27
        const first=long?Math.floor(total/12)*4:total
        motion(first,true)
        if(long){
          house(Math.floor((total-t)/8)*4)
          motion(total-t)
        }
      }else if(pickup){
        const upcoming=sectionSpan(track,i+1)
        if(moving&&total*spb<7.5&&(moving+total+upcoming)*spb<28){
          motion(total,true)
        }else{
          // Leave the classic per-panel bus in charge of the build. Light
          // the prism before the downbeat so its first hit is fully visible.
          const pre=spb>.5?2:4
          if((total-pre)*spb>2.5)house(total-pre)
          motion(total-t)
        }
      }else if(s.e>.5&&total*spb>=6&&s.type!=='breakdown'){
        // Continuous dance tracks may have no marked drops at all. Settle
        // on a geometry for a whole phrase, interleaved with live chases.
        const phrase=Math.max(8,Math.round(10/spb/4)*4)
        while(total-t>1e-6){
          const left=total-t
          if(left*spb<13){
            if(classic*spb>=6&&left*spb>=6)motion(left)
            else house(left)
            break
          }
          house(Math.min(phrase,Math.floor(left/8)*4))
          motion((total-t-phrase)*spb<6?total-t:phrase)
        }
      }else house(total)
      if(isDrop)drop++
    }else if(chapter){
      for(const id of chapter)add(id,16)
    }else if(isDrop){
      // A small number of contrasting structures keeps the first downbeat
      // from being the same cut on every song. Sub-beats belong to the banks.
      const n=slot<0?base+drop:(slot===7?13:slot*2)+drop
      let part=0
      while(total-t>.000001){
        const left=total-t,span=left>80?64:left
        const shape=(n+part*3)%4,route=travel[(n+part*3)%8]
        let id=S.shutter+mod(n*5+part*7,12)
        if(reserve)id=reserve(id,blocks)
        else if(blocks.includes(id))id=Array.from({length:12},(_,k)=>k+S.shutter).find(x=>!blocks.includes(x))??blocks[0]
        const first=slot===0&&startBeat===64&&part===0&&span===64
        if(span<=19)add(id,span,route)
        else{
          const hit=span<28?4:span<40?8:shape===3?16:shape===1?12:8
          const main=span-hit
          const lead=main<40?main:first?16:Math.floor(main/8)*4
          const late=shape===1||shape===2
          if(!late)add(id,hit,route)
          hero(lead,crest,n+part*3,late?route:Relay.wall,first?S.dragon:0)
          if(late)add(id,hit,travel[(n+3+part)%8])
          if(main>lead)hero(main-lead,crest,n+5+part*3,travel[(n+5+part)%8],first?S.jelly:0)
        }
        part++
      }
      drop++
    }else if(total<7.999||s.type==='outro'){
      add(0,total)
    }else{
      const climb=s.type==='build'
      const fast=track.bpm>=138||s.e>.79
      const target=track.bpm>=155?40:track.bpm<106?24:32
      // Quantize interior joins to four beats. A short tail extends the
      // current shot instead of introducing a two-beat flash of a new scene.
      while(total-t>.000001){
        const left=total-t
        const span=left<target+16?left:Math.min(target,Math.floor(left/8)*4)
        const live=fast&&s.type==='verse'||climb&&fast
        const route=live?travel[(order+base)%8]:Relay.wall
        hero(span,climb?lift:calm,base+i*3+row.length*7,route)
      }
    }
  }
  if(mode==='sweep'||mode==='mixed'){
    // Finish the outgoing movement over the palette swap. The same motor
    // crosses the bar line, then dissolves into the next local pattern.
    for(let i=1;i<cuts.length;i++){
      const prev=cuts[i-1].at(-1),first=cuts[i][0]
      if(!prev?.cycle||first?.id!==S.idle||!live(track.sections[i-1],config.defaults)||
        !live(track.sections[i],config.defaults)||!quietRelease(track,i))continue
      const span=Math.min(2,first.span*.34)
      if(span<1||prev.span<3)continue
      cuts[i].unshift({...prev,start:0,span})
      first.start+=span
      first.span-=span
    }
  }
  tiePhrases(track,cuts,!!mode)
  const rings=peak>=0&&cuts[peak][0]?.id===S.spectrum?peak:-1
  return {key,cuts,drive,rings,returns:drive>=.35?bassReturns(track):[]}
}

// A rapid build/drop/build sequence should not force a succession of
// one-second establishing shots. Tie short sections to the same picture,
// giving each of their downbeats its own bank and optional second source.
function tiePhrases(track:Track,cuts:Take[][],adaptive:boolean){
  type Cell={section:number;take:Take}
  type Group={cells:Cell[];main:Take;span:number;canTie:boolean}
  const groups:Group[]=[]
  for(const [section,row] of cuts.entries())for(const take of row){
    const s=track.sections[section],last=groups.at(-1)
    const canTie=(s.type!=='outro'||adaptive&&!!take.cycle)&&live(s,config.defaults)
    const cell={section,take}
    const short=take.span<7.999
    const link=adaptive?take.id===last?.main.id:
      last&&((short&&last.main.id&&last.span<40)||last.span<7.999)
    if(canTie&&last?.canTie&&link){
      if(last.span<7.999&&(!short||!last.main.id))last.main=take
      last.cells.push(cell)
      last.span+=take.span
    }else groups.push({cells:[cell],main:take,span:take.span,canTie})
  }
  const image=(group?:Group):ImageCue|undefined=>{
    if(!group?.main.id)return
    const {id,seed,direction,route,cycle}=group.main
    return {id,seed,direction,route,cycle,span:group.span}
  }
  for(const [i,group] of groups.entries()){
    const before=image(groups[i-1]),after=image(groups[i+1]),main=group.main
    let offset=0
    for(const {section,take} of group.cells){
      const span=take.span
      if(take!==main){
        if(isMotif(take.id)&&!adaptive)take.punctuation=take.id
        take.id=main.id
        take.direction=main.direction
        take.seed=main.seed
      }
      take.start-=offset
      take.span=group.span
      offset+=span
      if(before){
        take.before=before
        take.prevSection=groups[i-1].cells.at(-1)!.section
      }
      if(after){
        take.after=after
        take.nextSection=groups[i+1].cells[0].section
      }
    }
  }
}

function live(s:Section,base:State){
  if(s.pinned)return false
  const look=config.looks[s.look]
  const motif=s.visual?.look===s.look?config.looks[s.visual.motif]:undefined
  return (motif?.pattern??look?.pattern??base.pattern)>=2
}

// Section locks and desk Looks are checked at the playhead. Editing a lock
// never re-deals the remainder of the deck or changes unrelated landmarks.
export class ScreenScore {
  private imports=new ImportPatterns()
  private track?:Track
  private run?:ReturnType<typeof arrange>
  private timing:Section[]=[]
  private marks:{t:number;active:boolean}[]=[]
  private tempo=0
  private duration=0
  private offset=0
  private version=-1
  private rhythm?:number[]
  private accents?:Track['accents']
  private staging?:Track['staging']
  read(track:Track,i:number,beat:number,base:State,t=0){
    const sections=track.sections
    if(!this.run||track!==this.track||this.tempo!==track.bpm||this.duration!==track.duration||
        this.offset!==track.offset||this.rhythm!==track.rhythm||this.version!==(track.arrangement?.index??-1)||
        this.accents!==track.accents||this.staging!==track.staging||
        this.marks.length!==track.drops.length||track.drops.some((d,i)=>
          this.marks[i].t!==d.t||this.marks[i].active!==(d.score>0))||
        this.timing.length!==sections.length||sections.some((s,j)=>{
          const old=this.timing[j]
          return s.t!==old.t||s.type!==old.type||s.e!==old.e||s.visual!==old.visual||s.pinned!==old.pinned||s.look!==old.look
        })){
      this.track=track
      this.tempo=track.bpm
      this.duration=track.duration
      this.offset=track.offset
      this.rhythm=track.rhythm
      this.accents=track.accents
      this.staging=track.staging
      this.version=track.arrangement?.index??-1
      this.marks=track.drops.map(d=>({t:d.t,active:d.score>0}))
      this.timing=sections.map(s=>({...s}))
      this.run=arrange(track,this.imports)
    }
    const row=this.run.cuts[i],take=row?.findLast(cue=>cue.start<=beat+1e-7)
    const from=!!take?.before&&live(sections[take.prevSection!],base)
    const into=!!take?.after&&live(sections[take.nextSection!],base)
    return {take,from,into,key:this.run.key,drive:this.run.drive,rings:this.run.rings,
      surge:surgeAt(this.run.returns,t,track.bpm)}
  }
}
