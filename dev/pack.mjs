import { brotliCompressSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { loadEnv } from 'vite'
const root = process.argv[2] || 'dist'
const release = loadEnv('production',process.cwd()).VITE_DEBUG_PANEL !== 'true' && root==='dist'
const list = fs.readdirSync(root, {recursive:true}).filter(name => fs.statSync(path.join(root,name)).isFile() && !/\.br$|^sw\.js$/.test(name))
const hash = createHash('sha256')
let total = 0
for(const file of list) {
  const p = path.join(root,file)
  const data = fs.readFileSync(p)
  if (release && /\.(js|css|html)$/.test(p) && /lil-gui|__presets|调校面板|模拟 Drop|\[重建\]|VITE_DEBUG_PANEL|look-drafts|src\/debug|手动覆盖|forcedLook|syncError|\.frozen|\.reanalyze|退出卷帘/.test(data.toString())) {
    throw Error('正式版含调试代码 ' + file)
  }
  hash.update(file).update(data)
  const compressed = /\.(js|css|html|json|svg|wasm|md|glb)$/.test(file) ? brotliCompressSync(data) : data
  if(compressed!==data) fs.writeFileSync(p+'.br', compressed)
  total += compressed.byteLength
}
const version = hash.digest('hex').slice(0,14)
const pattern = /\/local-|analysis\.worker|photo-|\.(wasm|md)$/
const urls = list.map(f=>'./'+f.replaceAll('\\','/')).filter(f=> !pattern.test(f))
const sw = `const name = 'lumen-${version}', files = ${JSON.stringify(urls)};
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('lumen-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request, u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin||!r.url.startsWith(self.registration.scope)) return;
 const key=r.mode==='navigate'?'./index.html':r;
 e.respondWith(caches.open(name).then(async c=>{
   // Immutable local files do not vary by request Origin. A module preload
   // and an ordinary cache.addAll fetch may send different Origin headers.
   const hit=await c.match(key,{ignoreVary:true});
   if(hit) return hit;
   const res=await fetch(r);
   if(res.ok && u.pathname.includes('/assets/')) await c.put(key,res.clone());
   return res;
 }));
});`
if(release)fs.writeFileSync(path.join(root,'sw.js'),sw)
console.log('Brotli + static including lazy chunks & SW:', total+(release?Buffer.byteLength(sw):0), 'bytes')
