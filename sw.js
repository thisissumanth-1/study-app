// Made by tools/build.py. Do not edit.
const V='study-a9bf7e7100',FILES=["index.html", "app.css", "plan.js", "lessons.js", "core.js", "app.js", "manifest.webmanifest", "icons/192.png", "icons/512.png", "icons/mask.png"];
// All files are fetched before the new version is used, so a broken download keeps the old one.
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('study-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
