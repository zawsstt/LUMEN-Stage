const scope = new URL(self.registration.scope);
const prefix = 'lumen:' + scope.pathname + ':';
const name = prefix + '2359ba4da7ea09', files = ["./LICENSE.txt","./cover-0.avif","./cover-1.avif","./cover-2.avif","./cover-3.avif","./cover-4.avif","./cover-5.avif","./cover-6.avif","./cover-7.avif","./index.html","./lotus.svg","./lumen.svg","./rig.glb","./standby.avif","./assets/barlow-condensed-latin-500-normal-BgYH2mbd.woff2","./assets/effects.worker-NBVpuYoz.js","./assets/field-DkdBTDOS.js","./assets/index-BYlyuMEH.js","./assets/index-DUuMLWCd.css","./assets/live.worklet-B4BlFH1C.js","./assets/synth-YPpqkhJ6.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request, u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||!r.url.startsWith(self.registration.scope)) return;
 // The player, MP4 range requests and license documents are separate resources.
 const home=u.pathname===scope.pathname || u.pathname===scope.pathname+'index.html';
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