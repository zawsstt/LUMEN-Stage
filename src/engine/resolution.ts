// Only change pixel count after a sustained change in the frame budget.
// The meter stays unfiltered so that a stall is always visible to the operator.
export class Resolution {
  scale=1
  ms=0
  private total=0
  private count=0
  private peak=0
  private active=false
  private debt=0
  private headroom=0
  private settling=false

  reset(full=false){
    if(full)this.scale=1
    this.total=this.count=this.peak=this.debt=this.headroom=0
    this.settling=false
  }

  sample(elapsed:number,active:boolean,budget:number){
    if(active!==this.active){
      this.active=active
      this.reset()
      return false
    }
    if(!(elapsed>0))return false
    this.total+=elapsed
    this.count++
    this.peak=Math.max(this.peak,elapsed)
    if(this.total<660)return false
    this.ms=this.total/this.count
    // Ignore one outlier in a sufficiently populated measurement window.
    // Keep every interval on very slow devices.
    const cost=this.count>=8?(this.total-this.peak)/(this.count-1):this.ms
    this.total=this.count=this.peak=0
    if(!active||this.settling){this.settling=false;return false}

    const load=cost/budget
    const prev=this.scale
    this.debt=load>1.1?this.debt+1:0
    // On a 60 Hz panel there may be no sub-16 ms frames. Allow a small
    // upward probe after several seconds of consistently on-time frames.
    this.headroom=load<=1.015?this.headroom+(load<.85?3:1):0
    if(this.debt>=2||load>1.5)this.scale=Math.max(.5,prev-(load>1.35?.125:.0625))
    else if(this.headroom>=15)this.scale=Math.min(1,prev+.0625)
    if(this.scale===prev)return false
    this.debt=this.headroom=0
    this.settling=true
    return true
  }
}
