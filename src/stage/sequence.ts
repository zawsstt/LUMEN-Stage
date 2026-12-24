import { Program, Scene, projectileX } from './program.ts'
import { Banks } from './relay.ts'
import { isMotif,Relay } from '../engine/repertoire.ts'
import type { StageFrame } from './index.ts'
import { CHANNELS, RIM, PETAL, OFF, PANORAMA, IRIS, FACETS, CHEVRON, METER,
  SLITS, TUNNEL, ECLIPSE, floorHeads, towers, panels, wingAddress } from './channels.ts'

const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const ramp=(x:number)=>{const a=clamp(x);return a*a*(3-2*a)}
const block=(distance:number,width:number)=>ramp(1.12-distance/width)
const circular=(x:number,n:number)=>Math.min(Math.abs(x)%n,n-Math.abs(x)%n)
const ping=(x:number,n:number)=>n-Math.abs((x%(n*2))-n)
const {abs,max,min,floor,round,sin,PI}=Math

export const Layout={canvas:1,mixed:2,duet:3,ripple:4,solo:5,off:6,patch:7} as const
export const Move={fan:1,chase:2,alternate:3,relay:4,floor:5,off:6} as const
export const Flash={solid:1,crystal:2,lines:3,negative:4} as const
const L=Layout, M=Move

// Each look starts with a family of related surfaces. The hero stays in
// place across changes of dimmers. A patch or a regional input takes priority.
// Oculus, petal, outer ribbons, inner ribbon, preferred highlight.
export const films=[
  [IRIS,FACETS,CHEVRON,CHEVRON,Flash.lines],
  [ECLIPSE,FACETS,CHEVRON,CHEVRON,Flash.lines],
  [IRIS,FACETS,CHEVRON,SLITS,Flash.crystal],
  [TUNNEL,SLITS,SLITS,METER,Flash.lines],
  [ECLIPSE,FACETS,SLITS,CHEVRON,Flash.lines],
  [TUNNEL,SLITS,CHEVRON,METER,Flash.lines],
  [IRIS,SLITS,CHEVRON,SLITS,Flash.lines],
  [ECLIPSE,FACETS,CHEVRON,FACETS,Flash.crystal],
  [TUNNEL,FACETS,SLITS,CHEVRON,Flash.lines],
  [TUNNEL,SLITS,CHEVRON,METER,Flash.crystal],
  [IRIS,FACETS,FACETS,CHEVRON,Flash.crystal],
  [ECLIPSE,FACETS,CHEVRON,FACETS,Flash.crystal],
  [IRIS,FACETS,CHEVRON,SLITS,Flash.crystal],
]

// Each scene has a screen bus and a different set of shutter groups. Durations
// are musical, so a tempo change does not change the length of the phrase.
const solo=[L.solo,M.floor], opening=[L.mixed,M.chase], reply=[L.duet,M.relay],
  orbit=[L.ripple,M.chase], spread=[L.canvas,M.fan], split=[L.mixed,M.alternate],
  pools=[L.duet,M.floor], iris=[L.solo,M.off], waves=[L.ripple,M.relay]
const intro=[opening,reply,solo,orbit,pools,split,waves,spread]
const verses=[reply,split,pools,orbit,opening,waves,split,spread]
const peak=[spread,split,waves,pools,orbit,reply,opening,spread]
const slow=[iris,solo,pools,solo,opening,reply,solo,orbit]
const gestures={spread,opening,reply,orbit,split,pools,solo,waves,
  rake:[L.canvas,M.chase],alternate:[L.canvas,M.alternate],
  petals:[L.mixed,M.fan],stagger:[L.ripple,M.alternate]}
function score(f:StageFrame,bar:number):readonly number[]{
  const k=round(f.pattern)
  if(k===0)return iris
  if(f.steady || f.motion<1)return f.section==='breakdown'?solo:f.section==='drop'?spread:opening
  const cue=f.barCues?.[bar]
  if(cue)return gestures[cue.gesture]
  if(f.section==='intro')return intro[bar%8]
  if(f.section==='build'){
    const progress=bar*4/max(1,f.sectionBeat+f.remaining)
    return progress>.82?orbit:progress>.52?waves:progress>.26?split:reply
  }
  if(f.section==='breakdown')return slow[bar%8]
  if(f.section==='outro')return f.progress>.7?iris:f.progress>.4?solo:waves
  if(f.section==='drop'){
    if(bar%8===0)return spread
    return peak[(bar+(k===12?2:k===8?3:k===9?1:0))%8]
  }
  return verses[(bar+k)%8]
}

// A short, frame-rate independent attack. Only the optional hard style
// closes the video bus around it. All light originates at the physical LEDs.
export function shutter(age:number,width:number) {
  if(age<0 || age>=width)return 0
  return 1-ramp((age/width-.61)/.39)
}

export class Sequence {
  readonly program=new Program()
  readonly banks=new Banks()
  private alternate=new Program()
  // Row 0 = radiance, trim, content selector, reply mix.
  // Row 1 = hit, local phase, meter amplitude, gate after a hit.
  // Row 2 = outgoing program, outgoing weight, travelling glint, panorama echo.
  // On the cinema bus the glint component carries the source B fader.
  // The panel plot and Blender bake share the first two rows as before.
  texture=new Uint8Array(CHANNELS*12)
  pixels=this.texture.subarray(0,CHANNELS*8)
  private blend=this.texture.subarray(CHANNELS*8)
  private previous=new Uint8Array(CHANNELS*8)
  beams=new Float32Array(48)
  // Independent of the dimmers. A head can travel to the next mark in the dark.
  readonly beamPose={mix:0,swing:0,cross:0}
  spots=new Float32Array(96)
  wash=new Float32Array(64)
  blinders=new Float32Array(40)
  lasers=new Float32Array(16)
  floor=new Float32Array(4)
  layout=0; move=0; bus=0; accent=0; spill=0; trim=0; meter=0
  left=0;right=0;center=0
  plate=0;strikePosition=0
  clock=0;chase=0;pair=0;hand=0;order=0
  private calm=false
  private roll=false
  private strike=0
  private echo=0
  private cut=0
  private returnCut=false
  private select=0
  private hitGroup=0
  private switchSide=1
  private phrase=0
  private beat=0
  private sweep=0
  trailPhase=1
  private elapsed=100
  private handover=0

  update(f:StageFrame){
    this.program.sample(f)
    if(f.selection)this.program.select(f,this.alternate)
    this.banks.update(f,this.program)
    const beat=f.sectionBeat+1e-7, bar=floor(beat/4)
    const part=score(f,bar)
    const build=f.section==='build',drop=f.section==='drop'
    const calm=this.calm=f.steady || f.motion<1
    this.layout=round(f.screenRoute)||part[0]
    this.move=round(f.beamRoute)||part[1]
    this.phrase=bar
    this.beat=beat
    const hard=f.strikeStyle===1 && !f.steady
    const pause=!hard || calm || build || bar%4!==3?1:ramp((4-beat%4-.11)/.39)
    this.bus=(f.blackout>=1||hard&&f.gather>0?0:pause)*(f.section==='outro'?clamp(f.remaining/3):1)
    this.clock=f.beat*f.speed*(f.steady?.25:1)
    const rate=f.chaseRate*(calm?.25:1)
    const roll=this.roll=build && !calm
    // This is the same spacing as the snare roll in the score.
    const units=roll?(f.build<.46?1:f.build<.8?2:4):drop?2:1
    const pos=(beat*units)*rate
    const step=calm?pos:floor(pos)
    const release=1-ramp((pos%1)/max(.15,f.gateLength))
    const response=max(f.note*.78,f.kick,f.snare,f.hat*.46,f.mic)
    this.meter=clamp(.16+f.mid*.63+f.low*.48+response*.48)
    this.chase=calm?.65:clamp(release*.22+response*.89)
    const leader=calm?undefined:f.barCues?.[bar]?.voice
    const melody=leader?leader==='note'&&f.noteIndex>=0:
      !calm && f.section==='intro' && beat<16 && f.noteIndex>=0
    const rolling=leader?leader==='snare'&&f.snareIndex>=0:roll&&f.snareIndex>=0&&f.snareAge<.6
    const kicking=leader==='kick'&&f.hitIndex>=0
    const event=rolling?f.snareIndex:melody?f.noteIndex:kicking?f.hitIndex:-1
    const stepIndex=event<0?step:floor(event*rate)
    this.order=stepIndex
    const sideClock=leader&&event>=0?stepIndex:beat*rate
    this.hand=calm?1:(floor(sideClock)%2?1:-1)
    this.switchSide=calm?1:(floor(sideClock*.5)%2?1:-1)
    this.pair=ping(stepIndex*(roll?3:2)+bar*3,23)
    this.sweep=calm?5.5+5.5*sin(pos):ping(stepIndex*2+bar,11)
    this.accent=calm?0:clamp(max(f.snare*.8,f.hat*.45,f.note*.46,f.kick,f.mic))
    this.strobes(f)
    // Re-evaluate the outgoing address data from musical time. No previous
    // rendered frame, frame-rate-dependent easing or second scene pass.
    this.handover=0
    if(!hard&&!f.screenRoute&&this.bus&&beat>.001&&f.pattern>=2&&!calm){
      const down=beat%4
      const stepAge=rolling?f.snareAge/f.spb:melody?f.noteAge/f.spb:kicking?f.kickAge/f.spb:pos%1/(units*rate)
      const gate=down<min(.39,.78/(units*rate)) && bar>0
      const age=gate?down:stepAge
      const duration=gate?min(.39,.78/(units*rate)):min(.21,.55/(units*rate))
      if(age<duration && beat-age>.001){
        // Scene changes dissolve across a fraction of a beat. Inside the
        // phrase the incoming side takes the lead on the attack itself.
        this.handover=(1-ramp(age/duration))*(gate?1:.41)
        const prevTime=beat-age-.0001
        const prevTick=event>=0?floor(max(0,event-1)*rate):floor(prevTime*units*rate)
        this.display(f,prevTime,prevTick)
      }
    }
    this.display(f)
    this.lighting(f)
    this.balance(f)
    // Scene spill is derived from the lit area. Empty shutters do not charge
    // the crowd, the fog or the metal of neighbouring inactive panels.
    let bulbs=0
    for (const x of this.beams)bulbs+=x
    for (const x of this.floor)bulbs+=x*1.5
    this.spill=clamp((this.center*.48+(this.left+this.right)*.26+bulbs*.021)*1.44)
  }

  private strobes(f:StageFrame) {
    this.strike=this.echo=this.cut=this.select=0
    this.elapsed=100
    this.plate=this.strikePosition=0
    this.returnCut=false
    if(f.steady||!this.bus||!f.strobePeak||f.pattern<1||!f.led||f.strobeMode===1)return
    const peak=f.section==='drop', roll=f.section==='build'
    const claps=f.section==='verse'||(f.section==='intro' && f.sectionBeat>=16)
    const melody=f.section==='intro'&&f.sectionBeat<16
    const local=f.barCues?.[this.phrase]
    const mode=round(f.strobeMode)||(local?
      (peak&&f.drop<f.spb?2:local.voice==='kick'?2:local.voice==='snare'?3:local.voice==='note'?5:0):
      (roll||claps?3:peak?(this.phrase%4===1||f.pattern===5?4:2):melody?5:0))
    if(!mode)return
    const snare=mode===3
    const age=mode===5?f.noteAge:snare?f.snareAge:min(f.drop,f.kickAge)
    const until=mode===5?100:snare?f.nextSnare:f.nextKick
    const width=min(f.strobeWidth*.001,f.spb*(mode===5?.15:snare&&f.build>.8?.19:.32))
    const index=mode===5?f.noteIndex:snare?f.snareIndex:f.hitIndex
    this.hitGroup=(max(0,index)+this.phrase)%4
    this.elapsed=age
    this.select=mode
    this.strike=shutter(age,width)
    if(mode===4){
      // The echo has its own closed shutter either side of the return hit.
      const reply=age-f.spb*.5
      this.echo=shutter(reply,width*.78)
      this.returnCut=f.strikeStyle===1 && reply>=-.054 && reply<width*.78+.064
      if(reply>=0)this.elapsed=reply
    }
    if(f.strikeStyle===1)this.cut=age<width+.066?1:until<min(.058,f.spb*.116)?-1:0
    if(this.cut<0)this.hitGroup=(this.hitGroup+1)%4
    // One broad hit on the Drop, then alternating panels, never an unbroken
    // wall of white. Faster drum rolls are confined to individual lanes.
    if(peak && f.drop<width+.066 && mode!==5)this.select=6
    if(this.strike||this.echo){
      // A clean opening chord, then crystal cuts, striated replies and an
      // occasional photographic negative. Seeking restores exactly the same plate.
      const family=films[round(f.pattern)]??films[2]
      this.plate=round(f.strobePlate) || (f.strikeStyle===0?
        (this.echo?Flash.negative:this.select===6||mode===5?Flash.solid:family[4]):
        this.select===6||mode===5?Flash.solid:this.echo?Flash.negative:
        snare?(this.hitGroup%2?Flash.lines:Flash.solid):
        this.hitGroup===2?Flash.lines:this.hitGroup===3?Flash.solid:Flash.crystal)
      const pos=this.echo?(age-f.spb*.5)/(width*.78):age/width
      this.strikePosition=this.hitGroup*.237+clamp(pos)*.43
    }
  }

  private display(f:StageFrame,beat=this.beat,tick=this.order){
    const prior=beat!==this.beat,bar=floor(beat/4)
    const map=prior?score(f,bar)[0]:this.layout
    const stage=prior?this.previous:this.pixels,step=floor(tick)
    const hard=f.strikeStyle===1,film=films[round(f.pattern)]??films[2]
    const blend=prior?0:this.handover
    const calm=this.calm, slow=f.section==='breakdown', peak=f.section==='drop'
    const hit=f.kick, note=f.note, snap=f.snare
    const pulse=this.chase
    const previousVoice=f.barCues?.[bar]?.voice
    const sideClock=previousVoice&&previousVoice!=='rest'?tick:beat*f.chaseRate
    const hand=prior?(floor(sideClock)%2?1:-1):this.hand
    const switchSide=prior?(floor(sideClock*.5)%2?1:-1):this.switchSide
    const sweep=prior?ping(tick*2+bar,11):this.sweep
    const pan=map===L.canvas, solo=map===L.solo, duel=map===L.duet, travel=map===L.ripple
    const extent=pan && (!peak||beat%32<2.5||f.screenRoute===L.canvas)
    const featured=(abs(f.pitch)+max(0,f.noteIndex))%7
    const key=calm?3.6+2.9*sin(tick*.9):this.roll?ping(step,7):featured
    const head=calm?this.clock*2:(step*2+bar*3)%24
    const centerMark=calm?0:sin(beat*PI)
    const rowActive=calm?1:(step+bar)%3
    const palette=(bar%4===2 || f.pattern===11 || f.pattern===6)
    const dark=map===L.off || f.led===0
    const part=(bar+round(f.pattern))%4
    const eclipse=slow || solo || (peak&&part===0)
    const tail=f.strobeTail*f.spb
    const age=tail>0?this.elapsed/tail:100
    if(!prior)this.trailPhase=clamp(age)
    const travelGlow=hard||prior||!this.select||age>1?0:1-ramp(age)
    const pull=hard?0:f.gather
    const filmMix=this.program.focus,motif=isMotif(this.program.id),amount=this.program.accent
    const regional=this.banks.energy
    const pressure=this.banks.impact
    const accentMix=.5+.5*sin(this.clock*.39)
    let left=0,right=0,center=0,edge=0
    for(const p of panels){
      const {id,slot,lane,side,half,inner,wing,petal,row}=p
      const idx=id*4, j=CHANNELS*4+idx
      const rim=id>=RIM&&id<PETAL
      const sameSide=side===hand
      const active=side===switchSide
      const phase=wing?lane+row*2:petal?lane*2+half:Number(slot)
      const distance=wing?abs(lane-sweep):petal?abs(lane-key):circular(slot-head,24)
      const falloff=block(distance,calm?3.8:2.7)
      let gain=0, trim=0, color=0, feed=0, control=0
      const meter=.08+.59*this.meter+.21*sin(phase*1.27-this.clock*1.7)+.15*f.high
      if(wing){
        control=side<0?f.leftMedia:f.rightMedia
        const onRow=row===rowActive, cell=(lane+row+step)%4
        const ribbon=block(abs(lane-ping(sweep+row-1,11)),calm?4.6:2.65)
        if(pan)gain=extent?1:.19+(.48+.46*hit)*Number((lane+row+step)%2===0)
        else if(duel)gain=active?(.64+.36*pulse)*Number(onRow||cell<2):(.64*snap+.4*f.hat)*Number(cell===0)
        else if(travel)gain=ribbon*(onRow?1.26:.66)*(.52+pulse)
        else if(!solo)gain=calm?ribbon*.54:(onRow?.48+.54*pulse:0)*Number(cell!==1)
          + (sameSide && cell===1?.73*max(f.hat,snap,note):0)
        trim=(gain*.63+ribbon*.28*Number(!solo && active))*(.72+f.high*.48)
        color=pan?0:(active && duel?.9:row===rowActive && !calm?.63*max(snap,f.hat):0)
        feed=pan?PANORAMA:travel?(part===0?SLITS:CHEVRON):
          duel?(active?(side>0?TUNNEL:METER):CHEVRON):row===1?METER:part<2?SLITS:CHEVRON
      }else if(petal){
        control=f.petalMedia
        const h=(lane+step+half)%2===0
        const innerOn=(step+lane)%3!==2
        if(pan)gain=extent?1:h?.24+.78*hit:.63
        else if(travel)gain=falloff*(.56+pulse*.75)*(h?1.16:.74)
        else if(duel)gain=active?(h?.96:.23)*(.67+pulse*.49):Number(inner)*(.33+.61*snap)
        else if(!solo){
          const alternate=abs(lane-(7-key))
          gain=falloff*(.74+.61*note+.46*hit)+block(alternate,1.55)*snap
          if(inner)gain=max(gain*.64,Number(innerOn)*(.39+.43*pulse))
          if(!h && !calm)gain*=.53
        }
        trim=solo?.0:gain*.65+Number(sameSide && h)*(.12+.22*pulse)
        color=pan?0:duel?(active?.12:.9):inner&&palette?.86:falloff*snap*.75
        feed=pan?PANORAMA:inner&&duel?IRIS:part===1||this.roll&&f.build>.72?SLITS:FACETS
      }else{
        control=f.coreMedia
        const turn=circular(slot-head,12)
        const arc=block(turn,calm?5.2:3.2)
        if(rim){
          gain=pan?1:solo?.21+.99*arc:travel?1.15*arc:.32+.77*arc
          if(f.pattern===0)gain=.61+.21*sin(f.time*1.57)
          trim=gain
        }else{
          if(pan)gain=extent?1:.63+hit*.61
          else if(solo)gain=.55+.3*arc+note*.36
          else if(duel)gain=active?.78+.32*arc:.12*snap
          else if(travel)gain=arc*(.85+pulse*.31)
          else gain=calm?.63+.25*arc:.15+.62*arc+hit*.32+note*.21
          if(slow)gain*=.65
        }
        color=pan?0:duel?Number(active)*.6:palette?arc*.55:0
        feed=pan?PANORAMA:eclipse?ECLIPSE:(part===1||this.roll&&part===0)?TUNNEL:IRIS
      }
      if(!hard && !pan){
        // One dominant image and two related supporting motifs. Accents
        // move in short pairs, leaving the hue of the rest of the rig alone.
        feed=wing?film[row===1?3:2]:petal?film[1]:solo||slow?ECLIPSE:film[0]
        if(wing)color=duel&&active?.42+.32*accentMix:
          row===rowActive?.16*max(snap,f.hat):0
        else if(petal)color=inner?(.055+.25*accentMix)*(.56+.44*falloff):.08*falloff*snap
        else color=rim?.12*accentMix:0
      }
      if(control && (!pan || control===OFF))feed=round(control)
      const patch=f.routing.charCodeAt(id)-48
      const painted=!!patch && f.screenRoute!==L.canvas
      if(painted){
        feed=patch
        gain=max(gain,.82+pulse*.29)
        trim=max(trim,.55)
      }
      if(!hard){
        // Even while individual sectors chase the iris, preserve a readable
        // image underneath. The surrounding screens still have real off cues.
        if(id<RIM)gain=max(gain,.265+.125*note+.16*hit+.16*pull)
        const close=wing?ramp(pull*1.55):petal?ramp((pull-.18)*1.39):0
        gain*=1-close
        trim*=1-close
      }
      if(control===OFF || feed===OFF || dark || !this.bus || (f.screenRoute===L.solo&&(petal||wing)) ||
        (solo&&!patch&&(petal||wing)) || (map===L.patch&&!patch) || (f.pattern===0&&!rim)){
        gain=trim=feed=0
      }else if(f.pattern===1 && !rim){
        gain=0
        trim*=1.64
      }
      const level=wing?f.wingLevel:petal?f.petalLevel:f.coreLevel
      gain*=level*this.bus
      trim*=level*f.trimLevel*this.bus
      if(rim)gain*=f.trimLevel
      if(!pan && !rim && !calm)gain*=.86+.14*centerMark*(active?1:-1)
      if(prior){
        stage[idx]=round(255*clamp(gain/2))
        stage[idx+1]=round(255*clamp(trim/2))
        stage[idx+2]=feed
        stage[idx+3]=round(255*clamp(color))
        continue
      }
      const before=this.previous,aux=this.blend
      let from=feed,share=0
      if(blend && !painted && control!==OFF && !dark){
        const old=before[idx+2],last=before[idx]/127.5
        gain+=blend*(last-gain)
        trim+=blend*(before[idx+1]/127.5-trim)
        if(!feed && old)feed=old
        if(old){
          from=old
          share=gain>0?clamp(last*blend/gain):blend
          color+=share*(before[idx+3]/255-color)
        }
      }
      aux[idx]=from;aux[idx+1]=round(255*share)
      aux[idx+3]=hard||control||painted||pan||rim||solo?0:wing?76:petal?55:23
      const group=wing?(row+lane+(side>0?2:0))%4:petal?(lane+half+(side>0?2:0))%4:floor(slot/3)%4
      const stripe=(group+4-this.hitGroup)%4
      const detail=this.select===3 && f.build>=.8
      // The opening has no kick. Follow the melody across one row, one pair
      // of petals and two antipodal radial segments instead of inventing one.
      const point=wing?(lane===round(sweep)&&row===rowActive):
        petal?(lane===key&&half===step%2):circular(slot-head,12)<.5
      const selected=this.select===6 || (this.select===5?point:this.select===2?stripe===0||stripe===2:
        stripe===0 && (!detail || (phase+this.hitGroup)%3===0))
      const pass=this.select===4&&stripe===2
      const enabled=feed!==0 && f.pattern>=2 && this.bus>0
      // Pair adjacent petals across the centre and reply with entire arcs.
      // The opening chord travels across the entire wall, later accents are
      // confined to bright banks. No speckle of disconnected white tiles.
      const bank=floor(lane/(petal?2:3))
      const offset=(bank+4-this.hitGroup)%4
      const pick=this.select===6 || (this.select===5?point:
        this.select===2?offset%2===0:this.select===3 && detail?
        (wing?lane===round(sweep)&&row===rowActive:petal?lane===key:point):offset===0)
      const echo=this.select===4&&offset===2
      // A continuous picture must remain legible as the underlying chase
      // changes. Preserve the region masters, LED dimmer and physical trim.
      if(filmMix){
        const band=regional[id],support=wing?1:petal?.67:rim?.56:.14
        const contrast=motif?.83:.49
        const gate=1+support*(band*(contrast+.27+.18*pressure)-amount*contrast)
        const close=1-pull*(wing?.63:petal?.36:0)
        const radiance=(wing?.94:petal?.97:rim?.52:1.04)*level*this.bus*(rim?f.trimLevel:1)
        gain+=(radiance*gate*close-gain)*filmMix
        const edge=.19+band*(.26+.21*pressure)
        trim+=(edge*level*this.bus*f.trimLevel*close-trim)*filmMix
        color+=(band*.24-color)*filmMix
        if(!feed||filmMix===1)feed=PANORAMA
      }
      const signal=hard?(selected?this.strike:pass?this.echo:0):(pick?this.strike:echo?this.echo:0)
      const visible=hard?1:ramp((gain-.04)/.36)
      const flash=enabled?signal*visible:0
      const cut=enabled ? selected?abs(this.cut):Number(pass&&this.returnCut) : 0
      const span=wing?.5+.5*lane/11:petal?inner?.27:.41:rim?.21:.085
      const trail=travelGlow*block(abs(span-age),.38)
      aux[idx+2]=enabled&&(!detail||pick)?round(255*clamp(trail*visible*(pick||echo?1:.44))):0
      if(this.program.second)aux[idx+2]=round(255*this.banks.sourceB[id])
      // All values are quantized at the output. A zero channel stays zero all
      // the way to the LED material and the corresponding tape/fixture lenses.
      stage[idx]=round(255*clamp(gain/2))
      stage[idx+1]=round(255*clamp(trim/2))
      stage[idx+2]=feed
      stage[idx+3]=round(255*clamp(color))
      stage[j]=round(255*clamp(flash*level*this.bus*(rim?f.trimLevel:1)))
      // The default thin annulus carries a continuous outline. Assigning
      // media to it exposes the actual image, sampled at the screen edge.
      stage[j+1]=rim && !painted && (!control || pan)?255:round(255*((phase%12)/12))
      stage[j+2]=round(255*clamp(meter))
      stage[j+3]=cut*255
      const glint=this.program.second?0:aux[idx+2]*.5
      const power=(gain*(1-cut)+(stage[j]+glint)/255*min(f.strobePeak,hard?4:1.2)*(1-filmMix))*Number(feed!==0)
      if(!wing && !petal)center+=power
      else if(side<0)left+=power
      else right+=power
      edge+=trim*(1-cut)
    }
    if(prior)return
    this.left=left/59; this.right=right/59; this.center=center/48
    this.trim=edge/CHANNELS
  }

  private balance(f:StageFrame){
    const pose=this.beamPose
    pose.mix=pose.swing=pose.cross=0
    // One visual lead per phrase. Paired towers frame the principal picture
    // while moving heads reset in the dark. Respect the operator's own patch.
    if(f.beamRoute||f.strikeStyle||!this.bus||!f.pattern)return
    const mix=this.program.focus, b=f.sectionBeat
    const rest=f.section==='breakdown'||f.section==='outro'
    const accent=f.section==='drop'&&b%32<1.25
    const quieter=rest?.6:f.section==='build'?.75:1
    const bank=floor(b/8)%2
    const layers=this.move===M.floor||this.move===M.relay
    const source=this.move===M.fan||this.move===M.chase
    const side=this.program.direction
    const art=this.program,linkGate=ramp((mix-.68)/.32),linked=art.accent*linkGate
    // In a measured, unbroken panorama the instrument owns the towers.
    // A picture fading up must not reassign them between two actual notes.
    // Keep the previous bar's release until the next voice really attacks.
    const solo=!!(art.id&&art.route===Relay.wall&&!this.calm&&!f.cinema&&f.attacks&&
      f.barCues?.[this.phrase]&&f.section!=='build'&&f.section!=='drop')
    const house=solo?0:1-ramp(mix/.68)
    let upper=-1,lower=-1,sustain=0
    if(solo){
      for(let n=this.phrase;n>=Math.max(0,this.phrase-1);n--){
        const voice=f.barCues?.[n]?.voice
        if(!voice||voice==='rest')continue
        const kick=voice==='kick',snare=voice==='snare'
        const age=(kick?f.kickAge:snare?f.snareAge:f.noteAge)/f.spb
        if(age>1.7||age>b-n*4+.0001)continue
        const strike=kick?f.hitIndex:snare?f.snareIndex:f.noteIndex
        const step=floor(strike*f.chaseRate)
        upper=2+(step*3+(kick?0:snare?2:4))%9
        lower=23-(step*2+(kick?0:snare?4:1))%7
        const pulse=kick?f.kick:snare?f.snare:f.note
        sustain=(.24+.27*pulse)*(1-ramp(age/1.7))
        break
      }
    }
    const pressure=this.banks.impact
    const prior=art.partner?undefined:art.second
    const beamAt=(i:number,id:number,phase:number)=>{
      const {pair,crown,canvasX}=towers[i]
      if(id===Scene.lance)return block(abs(canvasX-projectileX(phase)),crown?5.2:7.3)*.34
      // Give each subject a resting silhouette. A low horizon needs side
      // lights, a celestial subject gets a pair high above the iris.
      const high=id===Scene.armillary||id===Scene.orbit||id===Scene.voyager
      const wide=id===Scene.phoenix||id===Scene.aurora||id===Scene.rail
      const pairA=high?3:wide?18:21,pairB=high?20:wide?23:22
      return Number(pair===pairA||pair===pairB)*(.17+art.weight*.065)
    }
    const addressLight=(index:number)=>{
      if(!linked)return 0
      const value=this.banks.energy[index]
      // Unlit banks hold a little image detail. Do not send that floor
      // to the lamps. Only the part above this knee opens a shutter.
      return value*linkGate*ramp((value/art.accent-.28)/.43)
    }
    for(let i=0;i<this.beams.length;i++){
      const {pair,crown,side:wing}=towers[i]
      const keep=accent?pair%2===0:source?crown===(bank===0)||pair%3===0:pair%2===0
      const base=this.beams[i]*Number(keep)*quieter*(layers?.73:.91)
      let focus=solo?Number(pair===upper||pair===lower)*sustain:beamAt(i,art.id,art.phase)
      if(prior&&!solo){
        const before=beamAt(i,prior.id,prior.phase)
        focus=before+(focus-before)*ramp(art.transition)
      }
      // Only the fixtures over a lit bank can join the response. One pair
      // in three stays open for the duration of a note, the rest stay parked.
      const address=crown?(wing>0?pair:23-pair):wingAddress(wing,(bank+pair)%3,pair%12)
      const signal=addressLight(address)
      const selected=crown?pair%4===bank:pair%3===2-bank
      const follow=selected?signal*(.32+pressure*.64)*(crown?.67:1):0
      const edge=(focus*(1-linked*.56)+follow)*this.bus*f.beam*(.87+.13*side*wing*sin(PI*art.phase*2))
      this.beams[i]=base*house+edge*(solo?1:mix)
    }
    for(let i=0;i<this.spots.length;i++){
      const ring=i<24, lane=i%12
      const open=ring?lane%2===bank:floor((i-24)%36/12)===(bank?0:2)
      this.spots[i]*=Number(open)*(source?.46:.76)*house*quieter
      if(linked){
        const row=floor((i-24)%36/12)
        const address=ring?i:wingAddress(i<60?-1:1,row,lane)
        const enabled=ring?lane%6===bank:row===bank&&lane%4===1+bank
        if(enabled)this.spots[i]+=addressLight(address)*mix*this.bus*f.beam*pressure*(ring?.23:.42)
      }
    }
    for(let i=0;i<this.floor.length;i++){
      const partner=i===bank||i===3-bank
      const value=partner&&linked?linked*ramp((pressure-.32)/.68)*mix*this.bus*f.beam*f.spotLevel*.33:0
      this.floor[i]=this.spots[floorHeads[i]]=this.floor[i]*house*(layers?.9:.55)+value
    }
    for(let i=0;i<this.lasers.length;i++)
      this.lasers[i]*=house*Number(!rest&&!accent&&(f.section==='build'||floor(b/4)%4===2))
    for(let i=0;i<this.wash.length;i++)this.wash[i]*=(.68-.54*mix)*quieter
    for(let i=0;i<this.blinders.length;i++)this.blinders[i]*=(1-mix)*(accent?.71:.29)
    if(f.drive>=.35&&f.barCues&&f.speed>0&&!this.calm&&!f.pinned&&
        !f.cinema&&!f.cinemaRoute&&!f.cinemaLength&&!f.selection&&!f.screenRoute&&!rest){
      if(art.id&&mix)this.overhead(f)
      else if(f.drive>=.7&&f.surge>0&&f.take?.id===0&&f.pattern>=2&&f.led&&f.beam&&
        !f.coreMedia&&!f.petalMedia&&!f.leftMedia&&!f.rightMedia&&!/[1-9]/.test(f.routing))
        this.answer(f)
    }
  }

  // Between pictures, pass the returning kick out along the existing axes.
  // Hold the first fan, move a pair at a time, then release the house chase.
  private answer(f:StageFrame){
    const u=clamp(f.surge),fade=ramp(u/.47),fan=ramp((u-.64)/.22)
    const front=(1-u)*4.3
    for(let i=0;i<this.beams.length;i++){
      const {pair,crown}=towers[i]
      const wing=!crown&&pair%3===1
      const trace=wing?block(abs((pair-13)/3-front),1.45):0
      const level=wing?.16+.5*trace+.32*fan:crown&&pair===2?.46*u:0
      this.beams[i]+=fade*(level*f.beam*this.bus-this.beams[i])
    }
    for(let i=0;i<this.lasers.length;i++)this.lasers[i]*=1-.82*fade
  }

  // A fast arrangement keeps a full picture, but gives the air above it to
  // four mirrored pairs on the wings and one pair on the arch. Use the song
  // clock for the axes, measured attacks for the shutters. Neither depends
  // on frame history or the instant a new picture came to the foreground.
  private overhead(f:StageFrame){
    const pose=this.beamPose,drop=f.section==='drop'
    const drive=ramp((f.drive-.35)/.38)
    const phase=f.beat*(f.spb>.55?2:1)*f.chaseRate*PI/8
    pose.swing=sin(phase)
    pose.cross=.5-.5*Math.cos(phase)
    const strength=drive*ramp(this.program.focus/.76)
    const arrival=clamp(f.surge)
    const phrasing=drop?1:this.roll?.65+.18*f.build:f.section==='verse'?.48:.24
    const lead=pose.mix=strength*(drop||this.roll?1:phrasing)

    // Hold the body of an attack across the fast transients in a drum roll.
    // A long gap cannot renew it, even inside a nominal Drop.
    const release=min(.51,1.46*f.spb)*clamp(.65+f.gateLength*.52)
    const tail=(events:number[]|undefined,index:number,age:number)=>{
      if(!events||index<0||age>=release)return 0
      const amplitude=events[2*index+1]??0
      return ramp((amplitude-.22)/.58)*(1-ramp(age/release))
    }
    const bass=max(f.kick,tail(f.attacks?.kick,f.hitIndex,f.kickAge))
    const snare=max(f.snare,tail(f.attacks?.snare,f.snareIndex,f.snareAge))
    const body=max(arrival,max(bass,snare*.44)*phrasing)
    const punch=max(arrival,f.kick,f.snare*.54)
    // Keep the firework silhouettes clear. The paired side lights stay low.
    const span=min(f.burstDuration,2.3)
    const shell=f.fireworks&&span>0?ramp((f.burst+.22)/.22)*(1-ramp(f.burst/span)):0
    const power=this.bus*f.beam*strength*body
    for(let i=0;i<this.beams.length;i++){
      const {pair,crown,side}=towers[i]
      const lane=pair%12
      let level=0
      if(crown&&pair===2)level=(.33+.2*punch)*(1-.74*shell)
      if(!crown&&lane%3===1){
        const bank=this.banks.energy[wingAddress(side,2,lane)]
        const wave=.5+.5*sin(phase*2-lane*PI/6)
        level=(.32+.19*wave+.2*punch+.14*bank+.11*arrival)*(1-.23*shell)
      }
      this.beams[i]=this.beams[i]*(1-lead)+level*power
    }
    for(let i=0;i<this.spots.length;i++)this.spots[i]*=1-.72*lead
    for(let i=0;i<this.floor.length;i++){
      const outer=i===0||i===3
      const gate=outer?power*f.spotLevel*(.12+.29*max(snare,arrival)):0
      this.floor[i]=this.spots[floorHeads[i]]=this.floor[i]*(1-lead)+gate
    }
    // A single mirrored laser pair answers a return. In the next phrase
    // the arch can reply, leaving the rest of the sky to the moving heads.
    const laser=this.bus*f.laser*ramp((drive-.41)/.59)*ramp((this.program.focus-.68)/.27)*(1-shell)
    const wing=arrival*.58*ramp((arrival-.12)/.14)
    const crown=drop?bass*.36*ramp((abs(pose.swing)-.77)/.23)*(1-ramp(arrival/.12)):0
    for(let i=0;i<this.lasers.length;i++){
      const value=i===9||i===13?wing:i===2||i===5?crown:0
      this.lasers[i]=this.lasers[i]*(1-lead)+value*laser
    }
  }

  private lighting(f:StageFrame){
    const mode=this.move, calm=this.calm, beat=this.beat, pulse=this.chase
    const drop=f.section==='drop', slow=f.section==='breakdown'
    const quiet=f.section==='intro'&&beat<16
    const leader=f.barCues?.[this.phrase]?.voice
    const attack=leader==='kick'?f.kick:leader==='snare'?f.snare:f.note
    const power=mode===M.off || f.pattern===0 ? 0 : this.bus
    const step=floor(this.order), anthemic=drop && beat%32<2
    const rate=calm?.28:1
    const wave=ping(this.order*(this.roll?2:1)+this.phrase,11)
    const direction=this.hand
    const pair=this.pair
    const drum=max(f.snare,f.kick), shot=max(this.strike,this.echo)
    const tail=1-ramp((beat%1)/f.gateLength)
    const stress=clamp(.57+pulse*.6+f.build*.27)
    let n=0
    for(const head of towers){
      const {side,pair:index,crown}=head
      const lane=index%12
      const point=block(abs(index-pair),calm?3.7:quiet?.85:1.58)
      const match=block(abs(lane-wave),calm?3.6:1.27)
      const bridge=block(abs(lane-this.sweep),quiet?1.22:1.62)
      let gate=0
      if(mode===M.fan) {
        // Eight banks open on the chorus chord. Alternate banks fall away
        // immediately, leaving space for the next snare answer.
        const spokes=(index+floor(beat*rate))%3
        gate=calm?Number(index%3===0)*.6:
          spokes===0?.69+tail*.56:spokes===1&&anthemic?.26+tail*.52:0
        gate*=.7+.47*drum
      }else if(mode===M.chase){
        gate=point*1.12+(crown ? match*(quiet?0:.88):bridge*.98)
        if(quiet)gate*=attack*1.4
        if(this.roll)gate*=.25+1.03*max(f.snare,f.hat)
      }else if(mode===M.alternate){
        const hit=(lane+step+(crown?0:1))%4
        gate=hit===0?.46+.63*stress:hit===2 && !crown?max(f.snare,f.hat):0
      }else if(mode===M.relay){
        if(this.switchSide===side)gate=bridge*1.1+Number(!quiet&&lane%6===step%6)*pulse
        else if(!crown)gate=match*(f.snare+.42*f.hat)
      }
      if(f.pattern===1)gate*=.64
      this.beams[n++]=gate*power*f.beam*stress
    }

    for(let i=0;i<this.spots.length;i++){
      let gate=0
      if(i<24){
        const d=circular(i-step*2,12)
        if(mode===M.relay||mode===M.chase)
          gate=block(d,quiet?.8:1.47)*(.35+pulse*.76)
        if(mode===M.fan && !calm)gate=Number((i+step)%4===0)*max(drum,.34*tail)
        if(mode===M.alternate)gate=Number((i+step)%6===0)*(.42+f.snare)
      }else{
        const lane=(i-24)%12,side=i<60?-1:1,row=floor((i-24)%36/12)
        const link=this.pixels[4*wingAddress(side,row,lane)]/127.5
        if(mode===M.chase||mode===M.relay||mode===M.alternate){
          gate=link*Number((lane+row+step)%(quiet?6:3)===0)*(.36+.64*max(f.hat,pulse))
        }else if(mode===M.fan){
          gate=Number((lane+step)%4===row && row===step%3)*(.65+drum*.34)
        }
      }
      this.spots[i]=gate*power*f.beam
    }
    // Four pool spots share the same shutter as the moving head, shaft and
    // projected ellipse. A cyan downbeat can answer the two outer warm heads.
    const pool=mode===M.floor
    for(let i=0;i<4;i++){
      const outer=i===0||i===3
      const side=i<2?-1:1
      let value=0
      if(pool){
        const pairOpen=(floor(beat/2)%2===0)===outer
        const backlight=Number(pairOpen)*(.22+.59*tail)
        const downbeat=outer?max(f.snare,f.hat):max(f.kick,f.note)
        value=calm?.48:backlight+.92*downbeat
        if(slow)value*=.66
      }else if(mode===M.relay)value=(direction===side?1:.0)*max(f.snare,f.note)*.88
      else if(mode===M.alternate)value=Number(outer===!!(step%2))*max(f.kick,f.hat)*.83
      else if(mode===M.fan && drop)value=outer?max(f.snare,shot):max(f.kick,shot)
      this.floor[i]=this.spots[floorHeads[i]]=value*power*f.beam*f.spotLevel
    }

    for(let i=0;i<this.wash.length;i++){
      const lane=i<16?i%8:(i-16)%12
      const gate=i<16?block(circular(lane-step,8),2.25)*(.26+.61*f.low):
        block(abs(lane-this.sweep),2.6)*(.31+.52*f.mid)
      this.wash[i]=power*f.beam*(pool?0:slow?.12:1)*gate
    }
    for(let i=0;i<this.blinders.length;i++){
      const lane=abs(i-19.5)
      const gate=anthemic&&beat%32<.4?Number(i%2===0):block(abs(lane-((step*3)%19)),3.3)
      this.blinders[i]=gate*power*f.flash
    }
    for(let i=0;i<this.lasers.length;i++){
      const lane=i<8?min(i,7-i):(i-8)%4
      const canopy=f.pattern===6||f.pattern===9
      const split=i<8?0:1
      const select=(lane+step+split)%4
      const present=canopy ? (select===0 || (f.build>.48 && select===2)) :
        drop && this.phrase%2===0 && select===0 && split===0 && !calm
      const answer=calm?.51:canopy?(split?max(f.snare,f.note)*.94:max(.37*tail,f.kick,f.hat)) : max(f.kick,f.snare)
      this.lasers[i]=(present && !pool && !slow ? power*f.laser*stress*answer : 0)
    }
  }
}
