"""Bundle the lessons and stamp a new offline version. Run after any change:  python tools/build.py"""
import hashlib, json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
L = {}
for f in sorted((R / "lessons").glob("*.html")):
    s = f.read_text(encoding="utf-8")
    m = re.match(r"<!-- (.+?) \| (.+?) -->\s*", s)
    if not m: sys.exit(f"{f.name}: first line must be <!-- title | time -->")
    L[f.stem] = {"title": m[1], "time": m[2], "html": s[m.end():]}
(R / "lessons.js").write_text("window.LESSONS=" + json.dumps(L, ensure_ascii=False, indent=0) + ";\n", encoding="utf-8", newline="\n")
FILES = ["index.html", "app.css", "plan.js", "lessons.js", "core.js", "app.js", "manifest.webmanifest", "icons/192.png", "icons/512.png", "icons/mask.png"]
h = hashlib.sha256()
for f in FILES: h.update(f.encode() + (R / f).read_bytes())
SW = """// Made by tools/build.py. Do not edit.
const V='study-%s',FILES=%s;
// All files are fetched before the new version is used, so a broken download keeps the old one.
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('study-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
"""
(R / "sw.js").write_text(SW % (h.hexdigest()[:10], json.dumps(FILES)), encoding="utf-8", newline="\n")
print("built", h.hexdigest()[:10], "lessons:", ", ".join(L))
