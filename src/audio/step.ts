import type { Score, SectionType } from './types.ts'

// One source for the sixteenth-note decisions in the worklet and the stage.
// The worklet keeps one mutable Step. Playback never allocates per-note objects.
export class Step {
  section: SectionType='intro'
  energy=0
  progress=0
  silent=false
  crash=false
  sparse=false
  kick=false
  backbeat=false
  fill=false
  roll=false
  closed=0
  open=false
  bass=false
  hook=-1
  pulse=1

  read(song:Score, step:number) {
    const bar = Math.floor(step / 16), tick = step % 16, sixteenth = tick % 4
    let i=0
    while(song.cues[i+1] && bar>=song.cues[i+1][0]) i++
    const [start,type,,energy]=song.cues[i]
    const end=song.cues[i+1]?.[0] ?? song.bars
    const progress=(step / 16 - start) / (end - start)
    const soft=song.voice==='silk', acid=song.voice==='acid'
    const build=type==='build', drop=type==='drop'
    const sparse=type==='breakdown'||(type==='intro' && bar<4)||(type==='outro' && progress>.5)
    const silent=build && end*16-step<=4
    const kit=!silent && !sparse && (!build || progress<.7)
    this.section=type
    this.energy=energy
    this.progress=progress
    this.sparse=sparse
    this.silent=silent
    this.crash=!silent && tick===0 && start===bar
    this.kick=kit && (soft ? tick===0 || tick===6 || tick===11 || (bar%2===1 && tick===14) : sixteenth===0)
    this.backbeat=kit && (soft ? tick===8 : tick%8===4)
    this.open=kit && sixteenth===2
    this.closed=kit && sixteenth%2 && (drop||acid||tick===15) ? 1 : sparse && step%8===2 ? 2 : 0
    this.fill=kit && bar%8===7 && tick>=12 && tick!==14
    this.roll=!silent && build && step%(progress<.46?4:progress<.8?2:1)===0
    this.bass=!silent && (!build || progress<.55) &&
      (sparse ? tick===0 : soft ? tick===0||tick===6||tick===11 : sixteenth===2)
    this.pulse=acid || (build && progress>.7) ? 1 : sparse ? 4 : 2
    this.hook=silent || step%this.pulse ? -1 : song.hook[Math.floor(step/this.pulse)%song.hook.length]
    return this
  }
}
