"""Read and answer doubts from the private data repository.
  python tools/doubts.py status [days]        everything done in the app in the last days (default 7)
  python tools/doubts.py list                 open doubts
  python tools/doubts.py answer <id> <file>   save an answer; it appears in the app after a sync
  python tools/doubts.py add <file.json>      save solved doubts from the chat: [{"about","text","answer"}, ...]
Expects the private repository cloned next to this one, as ../study-data"""
import json, subprocess, sys, time
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
D = Path(__file__).resolve().parent.parent.parent / "study-data"
OUT = D / "data" / "claude.json"
def git(*a): subprocess.run(["git", "-C", str(D), *a], check=True)
def read():
    allr = {}
    for f in (D / "data").glob("*.json"):
        try: d = json.loads(f.read_text(encoding="utf-8"))
        except ValueError: print("skipped unreadable file:", f.name); continue
        for k, r in d.items():
            if k not in allr or r["at"] > allr[k]["at"]: allr[k] = r
    return allr
def status(allr, days):
    since = (time.time() - days * 86400) * 1000
    when = lambda r: time.strftime("%d %b %H:%M", time.localtime(r["at"] / 1000))
    rows = sorted((r for r in allr.values() if r["at"] >= since and not r.get("deleted")), key=lambda r: r["at"])
    print(f"Changes in the last {days} days: {len(rows)}")
    for r in rows:
        t = r["type"]
        if t == "log": print(f"{when(r)}  studied {r['min']} min, {r['kind']}, day {r['day']}, item {r.get('item')}")
        elif t == "proof": print(f"{when(r)}  explained {r['item']} ({r['title']}):\n    {r['text']}")
        elif t == "done": print(f"{when(r)}  {'closed' if r['done'] else 'reopened'} {r['id'][5:]}")
        elif t == "test": print(f"{when(r)}  test {r['week']}: {r['result']}. {r.get('note','')}")
        elif t == "doubt": print(f"{when(r)}  doubt [{r['level']}, {'open' if r.get('open') else 'solved'}, {'answered' if 'ans:'+r['id'] in allr else 'not answered'}] {r.get('about','')}\n    {r['text']}\n    {r['id']}")
    for f in sorted((D / "data").glob("*.json")):
        t = subprocess.run(["git", "-C", str(D), "log", "-1", "--format=%cr", "--", f"data/{f.name}"], capture_output=True, text=True).stdout.strip()
        print(f"last upload from {f.stem}: {t}")
def main(a):
    if not D.exists(): sys.exit(f"Not found: {D}. Clone the private data repository there first.")
    git("pull", "--quiet", "--rebase")
    allr = read()
    if a[:1] == ["status"]: status(allr, int(a[1]) if len(a) > 1 else 7)
    elif a[:1] == ["list"]:
        for r in sorted((r for r in allr.values() if r["type"] == "doubt" and r.get("open") and not r.get("deleted")), key=lambda r: r["made"]):
            print(f"{r['id']} [{r['level']}] {r.get('about','')}\n  {r['text']}\n  answered: {'yes' if 'ans:'+r['id'] in allr else 'no'}")
    elif a[:1] == ["answer"] and len(a) == 3:
        if allr.get(a[1], {}).get("type") != "doubt": sys.exit("No doubt with that id.")
        k = "ans:" + a[1]; now = max(int(time.time() * 1000), allr.get(k, {}).get("at", 0) + 1)
        mine = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
        mine[k] = {"id": k, "type": "answer", "text": Path(a[2]).read_text(encoding="utf-8").strip(), "at": now, "made": now}
        OUT.write_text(json.dumps(mine, ensure_ascii=False, indent=1), encoding="utf-8")
        git("add", "data/claude.json"); git("commit", "-qm", "answer a doubt"); git("push", "-q"); print("answered", a[1])
    elif a[:1] == ["add"] and len(a) == 2:
        new = json.loads(Path(a[1]).read_text(encoding="utf-8")); now = int(time.time() * 1000)
        mine = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
        have = {r["text"] for r in allr.values() if r["type"] == "doubt" and not r.get("deleted")}
        n = 0
        for d in new:
            if d["text"] in have: print("already there:", d["text"]); continue
            n += 1; i = f"doubt:chat-{now}-{n}"
            mine[i] = {"id": i, "type": "doubt", "text": d["text"], "about": d["about"], "level": "later", "open": False, "at": now + n, "made": now + n}
            mine["ans:" + i] = {"id": "ans:" + i, "type": "answer", "text": d["answer"], "at": now + n, "made": now + n}
        if n:
            OUT.write_text(json.dumps(mine, ensure_ascii=False, indent=1), encoding="utf-8")
            git("add", "data/claude.json"); git("commit", "-qm", "save chat doubts"); git("push", "-q")
        print("added", n)
    else: sys.exit(__doc__)
main(sys.argv[1:])
