// Song seconds and zero-based seat index. Both the offline camera operator
// and the interactive replay links read the same cuts, including the encore.
const shots: [number,number][] = [
  [0,2],[3.75,1],[5.625,2],[7.5,6],[9.375,2],[13.125,1],[15,2],
  [18.75,3],[20.625,2],[24.375,4],[26.25,2],[33.75,0],[35.625,6],
  [37.5,2],[99.375,4],[101.25,2],[107.8125,1],[108.75,6],[110.625,2]
]

export function cameraAt(t:number){
  for(let i=shots.length-1;i>=0;i--)if(t>=shots[i][0])return shots[i][1]
  return shots[0][1]
}
