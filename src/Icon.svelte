<script lang="ts">
  let { name, size=20 }:{name:string;size?:number}=$props()
  const paths:Record<string,string>={
    shuffle:'M3 6h3c4.5 0 7 12 11 12h4m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 3-3h4m-3-3 3 3-3 3',
    previous:'M20 7H5l4-4M5 7l4 4m-4 7h10a5 5 0 0 0 5-5V7',
    full:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5', exit:'M3 8h5V3m13 5h-5V3M3 16h5v5m13-5h-5v5',
    headphones:'M3 16v-4a9 9 0 0 1 18 0v4M3 14a1 1 0 0 1 1-1h3v8H5a2 2 0 0 1-2-2ZM21 14a1 1 0 0 0-1-1h-3v8h2a2 2 0 0 0 2-2Z',
    arrow:'M2 12h19m-7-7 7 7-7 7',volume:'M11 4 5 9H2v6h3l6 5ZM15 8q4 4 0 8m3-11q7 7 0 14',
    mute:'M11 4 5 9H2v6h3l6 5ZM16 9l6 6m0-6-6 6',
    alert:'M12 3 1.7 21h20.6L12 3Zm0 6v5m0 3v.2',close:'M5 5l14 14m0-14L5 19',
    camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    tune:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M9 4v4m6 2v4m-5 2v4',
    track:'M9 18V5l12-2v13M9 9l12-2M9 18a3.5 2.6 0 1 1-7 0 3.5 2.6 0 1 1 7 0Zm12-2a3.5 2.6 0 1 1-7 0 3.5 2.6 0 1 1 7 0Z',
    download:'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
    file:'M12 16V3M6 9l6-6 6 6M3 14v6h18v-6',pin:'M12 22Q4.1 14 4.1 10A7.9 7.9 0 0 1 20 10Q20 14 12 22ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0Zm-2 5 6 6',plus:'M4 12h16m-8-8v16',
    check:'m4 13 5 5L20 6',play:'M6 3 21 12 6 21Z',pause:'M6 4H9V20H6ZM15 4h3v16h-3Z',
    next:'M4 5l11 7-11 7Zm14 0h1v14h-1Z',back:'M21 12H3m7-7-7 7 7 7',
    right:'m9 5 7 7-7 7', up:'m5 15 7-7 7 7', down:'m5 9 7 7 7-7',jump:'M12 20V5m-7 7 7-7 7 7',
    mic:'M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Z',
    list:'M7 6h14M7 12h11M7 18h9M3 6h.1M3 12h.1M3 18h.1',
    eye:'M2 12Q12 -2 22 12Q12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    link:'M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3m2-4 3-3a4 4 0 0 0-6-6l-3 3',
    shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM9 12l2 2 5-5',
    help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.1'
  }
</script>
<svg width={size} height={size} viewBox="0 0 24 24" fill={['play','pause','next'].includes(name)?'currentColor':'none'} stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
