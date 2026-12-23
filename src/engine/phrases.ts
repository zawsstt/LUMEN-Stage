// All positions are measured in musical beats within one section. The same
// rule is used for the current picture and the two sides of a possible cut.
export function pictureAt(type:string,beat:number,span:number) {
  // A section measured from two time differences may straddle 8, 16 or 24
  // on successive frames. Resolve the nominal duration before choosing a cut.
  const total=Math.round(span*1e6)/1e6
  if(beat<0||beat>=total||total<7.999)return
  let start=0,end=total
  if(type==='intro'){
    start=16
    end=Math.min(total,32)
  }else if(type==='build'){
    if(total<8)return
    const cut=Math.max(0,total-16)
    if(total>=24&&beat<cut)end=cut
    else start=cut
  }else if(type==='verse'||type==='breakdown'){
    const group=Math.floor(beat/16)
    if(group%3===2)return
    start=group*16
    end=Math.min(start+16,total)
  }else if(type==='drop'){
    // Leave the first eight beats to the main rig and the stage effects.
    const group=Math.floor(beat/32)
    start=group*32+(group%2?0:8)
    end=Math.min(start+16,total)
  }else return
  if(beat<start||beat>=end||end-start<7.999)return
  return {start,end}
}
