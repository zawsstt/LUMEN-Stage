import type { State } from '../../config/runtime.ts'
import { tint } from './ink.ts'

// Side light samples the dominant reflected colour of each environment.
// A portion of the operator's Look stays in both banks through the dissolve.
const stageColors=[
  ['#022654','#11ace7','#e4ffff'],
  ['#02877c','#32c5ce','#ffde98'],
  ['#ff4a19','#ff9028','#fff6da'],
  ['#1063d8','#53cffa','#dbfaff'],
  ['#5e2ac9','#de7bfa','#ffc0af'],
  ['#e73c13','#ffac38','#ffe2a0'],
  ['#a7440c','#e0a352','#fff3bf'],
  ['#d71c66','#19dbd0','#f8dce8']
]
export function reflect(s:State,id:number,mix:number){
  if(!mix || !id || s.beamRoute || s.strikeStyle)return
  const colors=stageColors[id]
  if(!colors)return
  s.primary=tint(s.primary,colors[0],mix*.78)
  s.secondary=tint(s.secondary,colors[1],mix*.79)
  s.accent=tint(s.accent,colors[2],mix*.69)
}
