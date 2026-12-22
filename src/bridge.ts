// This adapter and its single post-cue hook exist only in the optional chunk.
import { install } from './debug/index'
import { config } from './config/runtime'
import { desk, say, type Session } from './session.svelte'
import type { Field } from './engine/field'
import type { Sprite } from 'three/webgpu'

export function connect(field:Field, session:Session) {
  const submit=field.submit.bind(field), update=field.controls.update, advance=field.advance
  const {audio}=session
  let frozen=false, resume=false, blocked=false, locked=false, deferred=false
  let forced:string|null=null, drift=0, exposure=1, previous=0, track=session.track
  const events = new Map<string,number>()
  const age=(k:string)=>field.frame.time-(events.get(k)??-100)
  const transport={
    loadOnline:session.loadOnline,toggle:session.toggle,seek:session.seek,next:session.next,choose:session.choose,
    launch:session.launch,enter:session.enter,rearrange:session.rearrange,
  }
  const disabled=async()=>{say('请先退出卷帘或解冻演出')}
  function reanalyze(){
    if(frozen){deferred=true;return}
    deferred=false
    session.rearrange()
  }
  function input(){
    field.canvas.inert=blocked||locked
    if(field.canvas.inert)field.controls.clear()
  }
  install({
    config,state:session.state,canvas:field.canvas,sequence:field.stage.show,
    read:()=>({
      fps:field.ms?1000/field.ms:0,ms:field.ms,
      particles:field.scene.children.reduce((n,obj)=>n+((obj as Sprite).isSprite?(obj as Sprite).count:0),0),
      time:session.time,
      drift,bar:field.frame.bar,section:field.frame.section,look:field.frame.look,frozen,exposure,
    }),
    nudge(amount,unit){
      if(!frozen||locked||!desk.entered)return
      const dt=unit==='beat'?amount*60/session.track.bpm:amount
      transport.seek.call(session,session.time+dt)
      field.clock=session.time
    },
    override(fn) {
      field.submit = s=>{
        const f=field.frame
        if(previous>f.time||session.track!==track)events.clear()
        previous=f.time;track=session.track
        const drop=age('drop'), salvo=Math.min(drop,age('salvo')), single=age('single')
        const simulate=drop<480/track.bpm
        if(simulate){
          f.section='drop';f.energy=1;f.blackout=f.gather=0;f.build=0;f.drop=drop
          f.sectionBeat=drop/f.spb;f.progress=f.sectionBeat/8;f.remaining=8-f.sectionBeat
          f.kick=Math.max(f.kick,Math.exp(-6*(f.sectionBeat%1)))
          f.kickAge=drop%f.spb;f.nextKick=f.spb-f.kickAge;f.hitIndex=Math.floor(f.sectionBeat)
        }
        if(forced||simulate){
          f.look=forced??'L12'
          s.exposure=session.state.exposure
          field.director.light(s,field.levels)
        }
        if(Math.min(salvo,single)<8){f.burst=Math.min(salvo,single);f.single=single<salvo}
        f.paper=Math.min(f.paper,salvo)
        f.fire=Math.min(f.fire,age('flame'),drop)
        f.steam=Math.min(f.steam,age('co2'),drop)
        fn(s)
        // Exercise the selected LED shutter without scheduling fireworks,
        // launching an audio effect, or skipping the final output protection.
        const test=age('shutter')
        if(test>=0&&test<f.spb*.5+.23){
          if(!s.strobeMode)s.strobeMode=2
          f.kickAge=f.snareAge=f.noteAge=test
          f.nextKick=f.nextSnare=100
        }
        submit(s)
        exposure=s.exposure
        // Submission-time estimate. Physical scan-out depends on the display.
        drift=audio.playing?Math.abs(audio.time()-session.time)*1000:0
      }
    },
    trigger:cue=>{
      if(cue==='shutter'){
        if(frozen && age(cue)===0)events.delete(cue)
        else events.set(cue,field.frame.time)
        return
      }
      events.set(cue,field.frame.time-(frozen?.54:0))
      if(cue==='single')events.delete('salvo')
      if(cue==='salvo'||cue==='drop')events.delete('single')
    },
    clearCues:()=>events.clear(),
    look:id=>{forced=id},
    freeze(on){
      if(on===frozen)return
      frozen=on
      if(on){
        session.cancelOnline()
        resume=audio.playing
        if(resume)audio.pause()
        field.advance=()=>{}
        Object.assign(session,Object.fromEntries(Object.keys(transport).map(k=>[k,disabled])))
      }else{
        Object.assign(session,transport)
        field.advance=advance
        if(deferred)reanalyze()
        if(resume)void audio.play(session.track,session.time)
      }
    },
    lockCamera(on){locked=on;field.controls.update=on?()=>{}:update;input()},
    blockInput(on){blocked=on;input()},
    rebuild:()=>field.rebuild(),reanalyze,capture:()=>field.capture(),
  })
}
