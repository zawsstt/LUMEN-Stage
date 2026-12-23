import type { State } from '../../config/runtime.ts'
import { tint } from './ink.ts'

// Reflected key, fill and highlights. Indices mirror the saved scene numbers.
const stageColors=[
  ['#022654','#11ace7','#e4ffff'],
  ['#02877c','#32c5ce','#ffde98'],['#ff4a19','#ff9028','#fff6da'],
  ['#1063d8','#53cffa','#dbfaff'],['#5e2ac9','#de7bfa','#ffc0af'],
  ['#e73c13','#ffac38','#ffe2a0'],['#a7440c','#e0a352','#fff3bf'],
  ['#d71c66','#19dbd0','#f8dce8'],[],
  ['#6f3761','#ffc67d','#fff2b9'],['#6333bd','#5adbf8','#ffcbf7'],
  ['#036487','#20ccb9','#90ecff'],['#b2257b','#f984b7','#ffe2bc'],
  ['#2264ba','#10d9b9','#caf5ff'],['#29378a','#827dea','#ebe6ff'],
  ['#a6230a','#ff711b','#ffcc6b'],['#124296','#b782ff','#dbf3ff'],
  ['#055671','#52c3da','#ffd6a6'],['#8c2534','#ff9843','#fff1b8'],
  ['#066978','#d26a32','#ffe59a'],['#1769a8','#ef8452','#e2f7ff'],
  ['#ba0d11','#ffa62b','#ffeda0'],
  ['#923a18','#ff8b44','#96d8ff'],['#ab642b','#e8a75d','#8ee8d2'],
  ['#117c7a','#24caba','#ffb398'],['#174abd','#578dff','#ffaccc'],
  ['#123eb1','#4a97ff','#ffc996'],['#078678','#31dfc5','#ff93af'],
  ['#af3e22','#fb853c','#aee7ff'],['#5433a9','#9364ff','#87fff5'],
  ['#a92062','#ff4573','#72cfff'],['#1f54ad','#56acff','#ff9d66'],
  ['#af195f','#ff4d88','#ffbf52'],['#025e6d','#20cfab','#f98ddf'],
]
export function reflect(s:State,id:number,mix:number,old=0,phase=1){
  if(!mix||!id||s.beamRoute||s.strikeStyle)return
  const colors=stageColors[id],prior=stageColors[old]
  if(!colors?.length)return
  const t=phase*phase*(3-2*phase)
  const tone=(i:number)=>old&&prior?.length?tint(prior[i],colors[i],t):colors[i]
  s.primary=tint(s.primary,tone(0),mix*.81)
  s.secondary=tint(s.secondary,tone(1),mix*.84)
  s.accent=tint(s.accent,tone(2),mix*.73)
}
