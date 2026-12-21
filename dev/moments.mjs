// Every Look uses the same musical times. Cue evaluation, exposure, seat and
// levels stay fixed between the two screen routings within each moment.
export const moments=[
  {label:'常态',suffix:'',time:13.82},
  {label:'首击',suffix:'-peak',time:30+1/48},
  {label:'余辉',suffix:'-trail',time:30+5/48},
  {label:'回落',suffix:'-settle',time:30+17/48}
]
