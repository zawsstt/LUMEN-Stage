import { line, shape, type Brush, type Paint } from './ink.ts'

export type Inks={
  c:Brush
  /** Phase in radians and the local strength of the strike. */
  a:number
  k:number
  night:string
  dim:string
  main:string
  ice:string
  warm:string
  glint:string
}
export type Point=[number,number]
export const sides=[-1,1] as const

export function ramp(c:Brush,x:number,y:number,u:number,v:number,...colors:string[]){
  const g=c.createLinearGradient(x,y,u,v)
  for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i])
  return g
}
export function triangle(c:Brush,paint:Paint,A:Point,B:Point,C:Point){
  shape(c,paint,...A,...B,...C)
}
export function trim(c:Brush,paint:Paint,width:number,A:Point,B:Point){
  line(c,paint,width,...A,...B)
}
