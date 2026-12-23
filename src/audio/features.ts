import type { Analysis, Candidate } from './arrange.ts'
import type { Accents } from './types.ts'
import { stabilizeGrid } from './phase.ts'

const rate = 22050, size = 2048, hop = 512, fps = rate / hop
const clamp = (n:number) => Math.max(0,Math.min(1,n))

function resample(samples:Float32Array, sourceRate:number) {
  if (sourceRate === rate) return samples
  const ratio = sourceRate / rate
  const out = new Float32Array(Math.round(samples.length / ratio))
  for (let i=0;i<out.length;i++) {
    const p = i*ratio
    const j = Math.floor(p)
    const next = samples[j+1] ?? samples[j]
    out[i] = samples[j] + (p-j)*(next - samples[j])
  }
  return out
}

// Two real Hann-windowed frames share one complex transform. The real and
// imaginary parts are separated with the conjugate of the mirrored bin.
// This preserves the time resolution and the phase of the original grid.
function spectrogram(pcm:Float32Array, progress:(p:number)=>void) {
  const reverse = new Uint16Array(size)
  const window = new Float32Array(size)
  const cos = new Float64Array(size/2), sin = new Float64Array(size/2)
  for (let i=0;i<size;i++) {
    reverse[i] = (reverse[i>>1] >> 1) | ((i & 1) << 10)
    window[i] = .5 - .5*Math.cos(2*Math.PI*i/size)
    if (i < size/2) {
      cos[i] = Math.cos(-2*Math.PI*i/size)
      sin[i] = Math.sin(-2*Math.PI*i/size)
    }
  }
  const count = Math.ceil(pcm.length/hop)
  const rms = new Float32Array(count), bass = new Float32Array(count)
  const flux = new Float32Array(count), color = new Float32Array(count)
  const lows=new Float32Array(count), mids=new Float32Array(count), highs=new Float32Array(count)
  const body=new Float32Array(count),treble=new Float32Array(count),breadth=new Float32Array(count)
  const slope=new Float32Array(count)
  const old = new Float32Array(size/2)
  const re = new Float64Array(size), im = new Float64Array(size)
  for (let pair=0;pair<count;pair+=2) {
    const start = pair*hop - size/2
    let a2=0,b2=0
    for (let i=0;i<size;i++) {
      const a=pcm[start+i]??0,b=pcm[start+i+hop]??0
      const index=reverse[i],w=window[i]
      re[index]=a*w
      im[index]=b*w
      if (i>=size/2 && i<size/2+hop){a2+=a*a;b2+=b*b}
    }
    rms[pair]=Math.sqrt(a2/hop)
    if(pair+1<count)rms[pair+1]=Math.sqrt(b2/hop)
    for (let n=2;n<=size;n*=2) {
      const half=n>>1, stride=size/n
      for (let a=0;a<size;a+=n) {
        for (let j=0,t=0;j<half;j++,t+=stride) {
          const u = a+j, v = u+half
          const x = re[v]*cos[t] - im[v]*sin[t]
          const y = im[v]*cos[t] + re[v]*sin[t]
          re[v] = re[u]-x; im[v] = im[u]-y
          re[u] += x; im[u] += y
        }
      }
    }
    measure(pair,1)
    if(pair+1<count)measure(pair+1,-1)
    if (!(pair%256)) progress(pair/count*.75)
  }
  function measure(frame:number,sign:number){
    let weight=0, centroid=0, onset=0, low=0, stamps=0, midsRise=0, air=0
    let low2=0,body2=0,treble2=0,strongest=0,lowAir=0
    for (let j=2;j<size/2;j++) {
      // The second channel is rotated by i. Its magnitude is unchanged.
      const x=re[j]+sign*re[size-j], y=im[j]-sign*im[size-j]
      const mag2 = (x*x+y*y)*.25
      if (j<=23) low+=mag2
      const mag = Math.sqrt(mag2)
      const delta = Math.max(0,mag-old[j])
      // Energy flux keeps many tiny high harmonics of a single low attack
      // from outvoting the fundamental. Keep the original grid flux below.
      if (j<=18){ stamps+=delta*delta;low2+=mag2 }
      else if (j<=290){midsRise+=delta*delta;body2+=mag2;strongest=Math.max(strongest,mag2)}
      else {
        air+=delta*delta;treble2+=mag2
        if(j<=492)lowAir+=delta*delta
      }
      onset += j <= 23 ? 2*delta : delta
      centroid+=mag*j; weight+=mag
      old[j] = mag
    }
    bass[frame] = Math.sqrt(low)/size
    flux[frame] = onset
    color[frame] = centroid / Math.max(.001,weight)
    lows[frame]=Math.sqrt(stamps);mids[frame]=Math.sqrt(midsRise);highs[frame]=Math.sqrt(air)
    const all=Math.max(1e-10,low2+body2+treble2)
    body[frame]=body2/all;treble[frame]=treble2/all
    slope[frame]=lowAir/Math.max(1e-10,air)
    breadth[frame]=body2/Math.max(1e-10,strongest)
  }
  return {rms,bass,flux,color,lows,mids,highs,body,treble,breadth,slope}
}

function normalized(a:Float32Array, quantile=.985, floor=0, limit=true) {
  const sorted = a.slice().sort()
  const scale = Math.max(floor,sorted[Math.floor(sorted.length*quantile)] || sorted.at(-1) || 1)
  for (let i=0;i<a.length;i++) a[i] = limit?clamp(a[i]/scale):a[i]/scale
  return a
}

function attackTime(pcm:Float32Array,i:number,high=false,early=256){
  // Localize the sharpest energy rise at 32-sample resolution.
  let pos=i*hop, best=-Infinity, previous=0
  for (let j=i*hop-early-32;j<i*hop+672;j+=32) {
    let sum=0
    for (let n=0;n<32;n++){
      const v=pcm[j+n]||0
      sum+=high?(v-(pcm[j+n-1]||0))**2:v*v
    }
    const rms=Math.sqrt(sum)
    const rise=(rms-previous)/(.015+rms)**.5
    if (j>=0 && j>=i*hop-early && rise>best) { best=rise; pos=j }
    previous=rms
  }
  return pos/rate
}

// Extract per-band attacks, not a metronome. The local noise floor and the
// absolute floor both matter: a sustained sine must not create a hi-hat part.
function transients(pcm:Float32Array, spec:ReturnType<typeof spectrogram>, peak:number):Accents {
  const {lows,mids,highs,bass,rms,color,body,treble,breadth,slope}=spec
  const out:Accents={kick:[],snare:[],hat:[],note:[]}
  if(peak<.0001)return out
  // Keep peaks intact while picking a local maximum. Clipping here can turn
  // a sharp hit into a plateau and move the cue one FFT hop too early.
  normalized(lows,.985,peak*35,false)
  normalized(mids,.985,peak*26,false)
  normalized(highs,.985,peak*24,false)
  const rising=(x:Float32Array,i:number,threshold:number)=>{
    const v=x[i]
    if(v<threshold || v<=(x[i-1]||0) || v<(x[i+1]||0))return false
    const before=((x[i-2]||0)+(x[i-3]||0)+(x[i-4]||0)) / 3
    const floor=Math.min(before,x[i-1]||0)
    return v>(x===highs?floor*1.21+.012:floor*1.34+.027)
  }
  const add=(sequence:number[],t:number,v:number,gap:number)=>{
    if (!sequence.length || t-sequence[sequence.length-2]>=gap) sequence.push(t,clamp(v))
  }
  for(let i=0;i<rms.length;i++){
    if(Math.max(rms[i],rms[i+1]||0)<.024)continue
    const centre=Math.min(i+1,body.length-1)
    // The bass line often answers the kick one eighth later. Use the local
    // low-band crest for contrast, without rounding timestamps to a beat.
    let kick=false
    if(rising(lows,i,.21) && (bass[i+1]||bass[i])>.15){
      let crest=0
      for(let k=Math.max(0,i-39);k<Math.min(lows.length,i+40);k++)crest=Math.max(crest,lows[k])
      kick=lows[i]>=Math.min(.61,crest*.68)
    }
    const rim=rising(mids,i,.32) && body[centre]>.029
    // A very sharp tonal attack also leaks into adjacent high bins. Allow a
    // low energy threshold only when the rise extends well above 5.3 kHz.
    const hat=rising(highs,i,.066) && Math.max(treble[centre],treble[i])>(slope[i]<.57?.00034:.003)
    if(!kick&&!rim&&!hat)continue
    const t=attackTime(pcm,i,false,kick?704:256)
    if(t>=pcm.length/rate)continue
    if(kick)add(out.kick,t,lows[i],.09)
    if(hat){
      const airTime=attackTime(pcm,i,true)
      // A broadband backbeat has substantial lower treble as well as air.
      // A closed hat usually concentrates its energy above this band.
      const wide=Math.max(breadth[i],breadth[centre])>3.6
      // Soft high-frequency events need a broader spectrum. This rejects
      // melodic harmonics leaking into the attack of an open hat.
      const snare=highs[i]>.27 && wide && body[i]>.018 && slope[i]>(highs[i]>.62?.164:.216)
      if(airTime<pcm.length/rate){
        if(snare)add(out.snare,airTime,highs[i],.082)
        else add(out.hat,airTime,highs[i],.058)
      }
    }
    if(rim)add(out.note,t,Math.round(12*color[i]),.095)
  }
  return out
}

interface Pulse { t:number; w:number }
function beatGrid(flux:Float32Array,bass:Float32Array,pcm:Float32Array) {
  const pulses:Pulse[] = []
  const novelty = new Float32Array(flux.length)
  for (let i=0;i<flux.length;i++) {
    const lowDelta = Math.max(0,(bass[i+1]||0)-(bass[i-2]||0))
    novelty[i] = flux[i]+lowDelta*1.12
  }
  for (let i=0;i<novelty.length;i++) {
    const w = novelty[i]
    if (w < .16 || w < (novelty[i-1]||0) || w <= (novelty[i+1]||0) || w < (novelty[i-2]||0) || w < (novelty[i+2]||0)) continue
    pulses.push({t:attackTime(pcm,i),w:w*w})
  }
  if (pulses.length<4) return {bpm:120,offset:pulses[0]?.t ?? 0}
  // Coarse tempogram: autocorrelation at 1, 2 and 4 beat lags. Phase folding
  // refines the strongest tempi without accumulating hop-sized timing drift.
  const corr = new Float32Array(155)
  for (let lag=13;lag<corr.length;lag++) {
    let sum=0
    for (let i=lag;i<novelty.length;i++) sum+=novelty[i]*novelty[i-lag]
    corr[lag]=sum
  }
  const correlation = (n:number) => {
    const index = Math.floor(n)
    return corr[index] + (corr[index+1]-corr[index])*(n-index)
  }
  const hist = new Float64Array(128)
  let bestBpm = 120, highest = -Infinity, phase = 0
  const score = (bpm:number) => {
    const period = 60/bpm
    const frames = period * fps
    const periodic = correlation(frames) + .7*correlation(frames*2) + .43*correlation(frames*4)
    hist.fill(0)
    for (const p of pulses) {
      const bin = Math.round(p.t/period*128)&127
      hist[bin] += p.w
    }
    let peak=0, bin=0
    for (let i=0;i<128;i++) {
      const w = hist[i] + .91*(hist[(i+1)&127]+hist[(i+127)&127])
        + .74*(hist[(i+2)&127]+hist[(i+126)&127]) + .5*(hist[(i+3)&127]+hist[(i+125)&127])
        + .25*(hist[(i+4)&127]+hist[(i+124)&127])
      if (w>peak) { peak=w; bin=i }
    }
    const val = peak*Math.sqrt(period) * Math.sqrt(periodic+.01) * (1-.055*Math.abs(bpm-125)/55)
    if (val>highest) {highest=val; bestBpm=bpm; phase=bin/128}
  }
  for (let tempo=70;tempo<=180;tempo+=.25) score(tempo)
  const center=bestBpm
  for (let d=-24;d<=24;d++) {
    const bpm=center+d/100
    if (bpm>=70 && bpm<=180) score(bpm)
  }
  // Half-time drum patterns often put the loudest transient on the offbeat.
  // Promote the octave only when the intermediate subdivisions also carry
  // onsets, so a plain slow four-on-the-floor pulse keeps its tempo.
  if (bestBpm <= 90) {
    const doubled = bestBpm*2
    let on=0, middle=0, syncopated=0
    for (const p of pulses) {
      const position=p.t*bestBpm/60-phase
      const d=Math.abs(position-Math.round(position))
      if (d<.06) on+=p.w
      if (d>.44) middle+=p.w
      if (Math.abs(d-.25)<.05) syncopated+=p.w
    }
    if (middle > .4*on || syncopated > .46*on) bestBpm=doubled
    if (bestBpm===doubled) phase=(phase*2)%1
  }
  const period=60/bestBpm
  // Resolve the two eighth-note phases by looking at the kick on either side
  // of the onset, and how often each phase introduces a new low-frequency bed.
  let a=0,b=0
  for (const p of pulses) {
    const position=p.t/period-phase
    const d=Math.abs(position-Math.round(position))
    const i=Math.round(p.t*fps)
    const w=(bass[i+2]||0)*(1+Math.max(0,(bass[i+2]||0)-(bass[i-1]||0)))
    if (d<.07) a+=w
    if (d>.43) b+=w
  }
  const lead=pulses[0].t/period-phase
  const pickup=Math.abs(lead-Math.round(lead))>.43
  if (b > 1.14*a || (b>.55*a && pickup)) phase=(phase+.5)%1
  const votes=[0,0,0,0]
  let total=0, shift=0
  for (const p of pulses) {
    const beat=p.t/period-phase
    const residual=beat-Math.round(beat)
    if (Math.abs(residual)>.08) continue
    const i = Math.round(p.t*fps)
    const weight=p.w*(.3+(bass[i+2]||0))
    const attack=Math.max(0,(bass[i+2]||0)-(bass[i-1]||0))
    votes[(Math.round(beat)+4)%4]+=attack
    total+=weight; shift+=weight*residual
  }
  let offset = (phase + shift/Math.max(.001,total))*period
  if (offset > period-.036) {
    offset-=period
    votes.unshift(votes.pop()!)
  }
  if (offset < -.036) {
    offset+=period
    votes.push(votes.shift()!)
  }
  const first = votes.indexOf(Math.max(...votes))
  if (votes[first] > Math.max(.01,votes[0]*1.4)) offset+=first*period
  return {bpm: bestBpm,offset: Math.max(0,offset)}
}

function integrate(a:Float32Array) {
  const sums=new Float64Array(a.length+1)
  for (let i=0;i<a.length;i++) sums[i+1]=sums[i]+a[i]
  return (from:number,to:number) => {
    const first=Math.min(a.length,Math.max(0,Math.round(from*fps)))
    const last=Math.min(a.length,Math.max(0,Math.round(to*fps)))
    return (sums[last]-sums[first])/Math.max(1,last-first)
  }
}

export function extract(samples:Float32Array, sourceRate:number, progress:(p:number)=>void = ()=>{}):Analysis {
  const pcm=resample(samples,sourceRate)
  const spec=spectrogram(pcm,progress)
  const {rms,bass,flux,color}=spec
  const duration=samples.length/sourceRate
  const peak=rms.reduce((a,b)=>Math.max(a,b),0)
  // Keep spectral leakage from a voice or a high sustained note below the
  // bass detector's floor, even if that file contains no true low frequencies.
  normalized(rms);normalized(bass,.985,peak*.14);normalized(flux);normalized(color)
  const grid=beatGrid(flux,bass,pcm)
  const accents=transients(pcm,spec,peak)
  const {bpm,offset}=stabilizeGrid(grid,accents.kick,duration)
  const beat=60/bpm
  progress(.91)
  const energy=integrate(rms), low=integrate(bass), density=integrate(flux), centroid=integrate(color)
  const beatEnergy:number[]=[]
  const beatBass:number[]=[],beatAir:number[]=[]
  const bars:number[]=[]
  let loudest:number|null=null, maxEnergy=.001
  for (let i=0;offset+i*beat<duration;i++) {
    const t=offset+i*beat
    beatEnergy.push(energy(t,t+beat))
    beatBass.push(low(t,t+beat))
    beatAir.push(centroid(t,t+beat))
    const avg=energy(t,t+4*beat)
    bars.push(avg)
    if (avg>maxEnergy && peak>.0001 && t>=4*beat && t<duration-4*beat) {
      maxEnergy=avg
      loudest=t
    }
  }
  const sorted=[...bars].sort((a,b)=>a-b)
  if (sorted[Math.floor(sorted.length*.5)] > maxEnergy*.92) loudest=null
  const proposals: Candidate[]=[]
  for (let i=8;i<bars.length-3;i++) {
    const t=offset+i*beat
    const before=t-4*beat, after=t+4*beat, start=t-32*beat
    const prior=low(before,t), next=low(t,after)
    const rise=clamp((next-prior)/Math.max(next,.07))
    if (rise < .32 || next < .105 || bars[i] < maxEnergy*.53 || energy(start,before)<.046) continue
    const rank=sorted.findLastIndex(v=>v<=bars[i])/Math.max(1,sorted.length-1)
    const rush=clamp((density(t-8*beat,t)-density(start,t-8*beat)) * 6)
    const air=clamp((centroid(t-8*beat,t)-centroid(start,t-8*beat)) * 3)
    const pull=clamp((low(start,before)-prior)/Math.max(next,.04))
    const lift=clamp((bars[i]-energy(before,t))/Math.max(.1,bars[i]))
    // A change in volume alone cannot establish a build. Reinstated bass,
    // accelerating attacks and a rising centroid provide independent evidence.
    const confidence=clamp(.04+.46*pull+.41*rush+.39*air+.25*lift)
    if (rank >= .5 && rise*confidence*rank>.16) proposals.push({t,rise,rank,confidence})
  }
  const strength = (c:Candidate) => c.rise*c.confidence*c.rank
  const candidates:Candidate[]=[]
  proposals.sort((a,b)=>strength(b)-strength(a))
  for (const c of proposals) {
    if (candidates.every(other=>Math.abs(c.t-other.t)>=31.5*beat)) candidates.push(c)
  }
  candidates.sort((a,b)=>a.t-b.t)
  const columns=Math.min(1024,rms.length)
  const waveform=Array.from({length:columns},(_,i)=>{
    const from=Math.floor(i*rms.length/columns),to=Math.ceil((i+1)*rms.length/columns)
    let value=0
    for (let j=from;j<to;j++) value=Math.max(value,rms[j])
    return .5*value+.5*energy(from/fps,to/fps)
  })
  return {bpm,offset,duration,waveform,candidates,loudest,beatEnergy,accents,bass:beatBass,air:beatAir}
}
