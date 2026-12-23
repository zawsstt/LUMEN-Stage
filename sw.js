const scope = new URL(self.registration.scope);
const prefix = 'lumen:' + scope.pathname + ':';
const name = prefix + '22466a7dd49f4d', files = ["./LICENSE.txt","./cover-0.avif","./cover-1.avif","./cover-2.avif","./cover-3.avif","./cover-4.avif","./cover-5.avif","./cover-6.avif","./cover-7.avif","./index.html","./lotus.svg","./lumen.svg","./rig.glb","./standby.avif","./assets/APEv2Parser-CqbIsz1w.js","./assets/AbstractID3v1Parser-CL-NUHC0.js","./assets/AiffParser-CgFdebDe.js","./assets/Allocation-CYPCDM9W.js","./assets/AmrParser-DWtRadYu.js","./assets/AsfParser-CFkpMqKt.js","./assets/BasicParser-CAfBBx-0.js","./assets/CafParser-Djj9wioF.js","./assets/DsdiffParser-BjVnNFeq.js","./assets/DsfParser-DsyNR93e.js","./assets/EmbeddedID3v2-7UMjshNW.js","./assets/FlacParser-DVOwXbQp.js","./assets/FlacStream-DGxlqK9i.js","./assets/FrameParser-D0K-t56X.js","./assets/ID3v1Parser-C-rszQ7t.js","./assets/ID3v2Parser-D4VgVEBG.js","./assets/MP4Parser-BVyQsJCO.js","./assets/MatroskaParser-BpelNmTs.js","./assets/MediaFileType-ClyQaVV2.js","./assets/MpegParser-CirXT-s4.js","./assets/MusepackParser-ab3a8r7O.js","./assets/OggParser-BMGnUzLB.js","./assets/TokenizerView-CAyDFXDB.js","./assets/Util-Bd3JB5sJ.js","./assets/VorbisTag-DX3hZx6v.js","./assets/WavPackParser-vBJV2kqW.js","./assets/WaveParser-Bz1q6IwY.js","./assets/barlow-condensed-latin-500-normal-BgYH2mbd.woff2","./assets/core-CnUTYbUw.js","./assets/core-H-pENyWz.js","./assets/device-DyglYAaL.js","./assets/download-Bi9K4LYM.js","./assets/effects.worker-NBVpuYoz.js","./assets/field-DWCgVmGO.js","./assets/id3v2-DmHQwe0L.js","./assets/index-BpmqtsaR.js","./assets/index-C22SVb_r.css","./assets/live.worklet-B4BlFH1C.js","./assets/synth-CEYTzhpJ.js","./assets/validate-C9wAhgUy.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request, u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/musicdl/')||!r.url.startsWith(self.registration.scope)) return;
 // The player, MP4 range requests and license documents are separate resources.
 const home=u.pathname===scope.pathname || u.pathname===scope.pathname+'index.html';
 if(home&&['localhost','127.0.0.1'].includes(u.hostname)) return;
 if((r.mode==='navigate' && !home) || r.headers.has('range') || u.pathname.startsWith(scope.pathname+'film/')) return;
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