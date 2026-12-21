export const seats = [
  ['前排护栏', -3,1.7,9, 0,12,-6],
  ['中场人群', 0,1.7,55, 0,15,-6],
  ['FOH 调音塔', 0,7.7,59, 0,20,-6],
  ['VIP 高台', -54,5.7,46, 0,15,-4],
  ['DJ 台', .12,5.01,-3.82, .28,3.96,26],
  ['后台', 6,1.7,-37, 0,12,-12],
  ['无人机航拍', 62,56,127, 0,10,30],
] as const
export const typing = (el:EventTarget|null)=>el instanceof HTMLElement && !!el.closest('input,textarea,select,[contenteditable=true]')
