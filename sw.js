const scope = new URL(self.registration.scope);
const prefix = 'lumen:' + scope.pathname + ':';
const name = prefix + '8085836f40e59b', files = ["./cover-0.avif","./cover-1.avif","./cover-2.avif","./cover-3.avif","./cover-4.avif","./cover-5.avif","./cover-6.avif","./cover-7.avif","./index.html","./lotus.svg","./lumen.svg","./rig.glb","./standby.avif","./assets/APEv2Parser-CqbIsz1w.js","./assets/AbstractID3v1Parser-CL-NUHC0.js","./assets/AiffParser-B2Xq6NSA.js","./assets/Allocation-CYPCDM9W.js","./assets/AmrParser-DWtRadYu.js","./assets/AsfParser-BOxWjEKi.js","./assets/BasicParser-CAfBBx-0.js","./assets/CafParser-Djj9wioF.js","./assets/DsdiffParser-CQ8d8g0i.js","./assets/DsfParser-CQJN5lsy.js","./assets/EmbeddedID3v2-Cutrn_7T.js","./assets/FlacParser-DVOwXbQp.js","./assets/FlacStream-DGxlqK9i.js","./assets/FrameParser-BI1ooMTB.js","./assets/ID3v1Parser-C-rszQ7t.js","./assets/ID3v2Parser-Cv0cly9E.js","./assets/MP4Parser-Hma2UfxE.js","./assets/MatroskaParser-DHTKk_2l.js","./assets/MediaFileType-ClyQaVV2.js","./assets/MpegParser-CirXT-s4.js","./assets/MusepackParser-ab3a8r7O.js","./assets/OggParser-DcXcMNaf.js","./assets/TokenizerView-CAyDFXDB.js","./assets/Util-Bd3JB5sJ.js","./assets/VorbisTag-DX3hZx6v.js","./assets/WavPackParser-vBJV2kqW.js","./assets/WaveParser-CfQ5CQN7.js","./assets/analysis.worker-CX0PrIn3.js","./assets/barlow-condensed-latin-500-normal-BgYH2mbd.woff2","./assets/claw-CkiwkjQh.webp","./assets/core-BPhClVXf.js","./assets/core-CnUTYbUw.js","./assets/device-Hx_2K0dO.js","./assets/download-CkGcEwEt.js","./assets/effects.worker-NBVpuYoz.js","./assets/field-DglTpOv_.js","./assets/head-B1Tm2voO.webp","./assets/id3v2-DmHQwe0L.js","./assets/index-CzLyEetP.js","./assets/index-D-wvfM_G.css","./assets/lacquer-BUt-AiuT.webp","./assets/land-CkUV9anR.webp","./assets/live.worklet-B4BlFH1C.js","./assets/local-BbRVHLfC.js","./assets/mist-BrtXomfl.webp","./assets/pearl-DRhMJDqU.webp","./assets/photo-CUz0xFnj.js","./assets/scales-CzUlE2wp.webp","./assets/synth-Cd7_U94w.js","./assets/titan-CseKlJ9v.webp","./assets/validate-C9wAhgUy.js","./assets/void-_q3U_yQu.webp"];
const shell = new Set(files.map(file=>new URL(file,scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request, u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range')) return;
 // Match only exact build URLs. Never intercept /api/musicdl/, /api/guest/,
 // user files, arbitrary query strings or other apps under the same origin.
 const home=u.pathname===scope.pathname || u.pathname===scope.pathname+'index.html';
 if(home&&['localhost','127.0.0.1'].includes(u.hostname)) return;
 if(r.mode==='navigate'?!home:!shell.has(r.url)) return;
 const key=r.mode==='navigate'?'./index.html':r;
 e.respondWith(caches.open(name).then(async c=>{
   // Immutable local files do not vary by request Origin. A module preload
   // and an ordinary cache.addAll fetch may send different Origin headers.
   const hit=await c.match(key,{ignoreVary:true});
   if(hit) return hit;
   const res=await fetch(r);
   if(res.ok && u.pathname.startsWith(scope.pathname+'assets/')) await c.put(key,res.clone());
   return res;
 }));
});