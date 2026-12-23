// The address is attached to the physical face, not inferred from its position
// on screen. Stage right / left here follow the audience's view from FOH.
export const CORE=0, RIM=24, PETAL=48, INNER=78, WING=94, CHANNELS=166
export const slots=[-7,-5,-3,-1,1,3,5,7]
export const petalAddress=(slot:number,inner:boolean,half:number)=>
  (inner?INNER+2*slots.indexOf(slot):PETAL+2*(slot+7))+(half===1?1:0)
export const wingAddress=(side:number,row:number,lane:number)=>WING+(side>0?36:0)+row*12+lane

export const panels=Array.from({length:CHANNELS},(_,id)=>{
  const wing=id>=WING, petal=id>=PETAL&&!wing, inner=petal && id>=INNER
  const slot=wing?(id-WING)%12:petal?(inner?slots[(id-INNER)>>1]:((id-PETAL)>>1)-7):id%24
  const side=wing?(id-WING<36?-1:1):petal?(Math.sign(slot)||((id&1)?1:-1)):(slot<12?1:-1)
  const row=wing?Math.floor((id-WING)%36/12):0
  const half=id&1
  const lane=wing?slot:petal?Math.abs(slot):Math.min(slot,23-slot)
  return {id,slot,side,row,half,lane,inner,wing,petal}
})

// Each pair of main heads shares its X distance from the centre, in order from
// the crown out to the tip of a wing. These are wiring, not screen coordinates.
export const towers=Array.from({length:48},(_,i)=>({
  side:i<12 || (i>=24 && i<36)?-1:1,
  pair:i<24?(i<12?11-i:i-12):12+(i-24)%12,
  crown:i<24,
  // Sky truss over the crown, then the twelve unfolded ribbon cells.
  canvasX:i<24?25.5*Math.sin((i-11.5)*Math.PI/34):
    (i<36?-1:1)*(15+45*((i-24)%12+.5)/12)
}))
export const spotAddress=(side:number,row:number,lane:number)=>24+(side>0?36:0)+12*row+lane
export const floorHeads=[spotAddress(-1,2,8),spotAddress(-1,2,3),spotAddress(1,2,3),spotAddress(1,2,8)]
export const CELL_DARK=0, PANORAMA=1, IRIS=2, FACETS=3, CHEVRON=4, METER=5, OFF=6,
  SLITS=7, TUNNEL=8, ECLIPSE=9
