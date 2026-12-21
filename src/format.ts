import { tracks, type Track } from './audio'
export const stamp=(s:number)=>[Math.floor(s/60),Math.floor(s)%60].map(n=>n.toString().padStart(2,'0')).join(':')
export function cover(t:Track){
  const i=tracks.findIndex(v=>v.id===t.id)
  return i<0?'./lotus.svg':'./cover-'+i+'.avif'
}
export const names:Record<string,string>={intro:'开场',build:'蓄势',verse:'主歌',breakdown:'间奏',drop:'Drop',outro:'尾声'}
