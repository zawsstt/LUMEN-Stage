import { sify, tify } from 'chinese-conv'
export const simplified = (text:string) => sify(text)
export const traditional = (text:string) => tify(text)

// Keep the text in the search box intact. Only the public search uses aliases.
export const normalizeQuery = (s:string) => s.normalize('NFKC')
  .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ')
  .trim().replace(/\s+/g,' ').slice(0,100)
export function searchTerm(raw:string) {
  return normalizeQuery(raw)
    .replace(/\b(?:coolplay|cold play)\b/gi,'Coldplay')
    .replace(/\balanwalker\b/gi,'Alan Walker')
    .replace(/\bbrunomars\b/gi,'Bruno Mars')
    .replace(/冷玩(?:乐队|樂隊)?/g,'Coldplay')
    .replace(/南[征徵]北[战戰]\s*NZBZ/gi,'南征北战')
    .replace(/\bnzbz\b/gi,'南征北战')
}
export function relatedTerms(q:string) {
  const options=new Set<string>()
  if(/^mars$/i.test(q))options.add('Bruno Mars')
  if(q.includes('南征北战'))options.add(q.replace('南征北战','NZBZ'))
  if(q.includes('冷玩'))options.add(q.replace(/冷玩(?:乐队)?/,'Coldplay'))
  options.add(simplified(q))
  options.add(traditional(q).replaceAll('傑','杰'))
  options.delete(q)
  return [...options].filter(Boolean)
}
export const folded=(s:string)=>simplified(s).normalize('NFKD').toLowerCase()
  .replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
  .replace(/南征北战\s*nzbz/g,'南征北战')
export const keyText=(s:string)=>folded(s).replaceAll(' ','')
export function matchRank(term:string,title:string,artist:string){
  const q=folded(term), a=folded(artist), t=folded(title)
  const key=q.replaceAll(' ',''), name=t.replaceAll(' ',''), who=a.replaceAll(' ','')
  if(!key)return 9
  if(q==='mars'&&a==='bruno mars')return 0
  if(who===key||name===key||who+name===key||name+who===key)return 1
  if(key.length<=4&&/^[a-z]+$/.test(key)&&!q.includes(' ')){
    return (a+' '+t).split(' ').includes(key)?2:5
  }
  if(who.includes(key)||name.includes(key))return 2
  const tokens=q.split(' ')
  if(tokens.every(w=>a.includes(w)||t.includes(w)))return 3
  return 5
}
