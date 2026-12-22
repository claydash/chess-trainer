// Offline support. Code and pages: network first. Big files that rarely change: cache first.
const V='__VERSION__',C='chess-'+V;
const CORE=['/','/app.js','/style.css','/board.css','/icon.svg','/manifest.webmanifest','/fonts/archivo.woff2'];
const BIG=/\/(sf\/|puzzles\.json|pz-quick\.json|analysis\.json|fonts\/|icons\/)/;
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 const put=res=>{if(res.ok&&res.type==='basic'){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res};
 if(BIG.test(u.pathname))e.respondWith(caches.match(r).then(h=>h||fetch(r).then(put)));
 else e.respondWith(fetch(r).then(put).catch(()=>caches.match(r).then(h=>h||(r.mode==='navigate'?caches.match('/'):Response.error()))))});
