"""Read and answer doubts from the private data repository.
  python tools/doubts.py list                 open doubts
  python tools/doubts.py answer <id> <file>   save an answer; it appears in the app after a sync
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
def main(a):
    if not D.exists(): sys.exit(f"Not found: {D}. Clone the private data repository there first.")
    git("pull", "--quiet", "--rebase")
    allr = read()
    if a[:1] == ["list"]:
        for r in sorted((r for r in allr.values() if r["type"] == "doubt" and r.get("open") and not r.get("deleted")), key=lambda r: r["made"]):
            print(f"{r['id']} [{r['level']}] {r.get('about','')}\n  {r['text']}\n  answered: {'yes' if 'ans:'+r['id'] in allr else 'no'}")
    elif a[:1] == ["answer"] and len(a) == 3:
        if allr.get(a[1], {}).get("type") != "doubt": sys.exit("No doubt with that id.")
        k = "ans:" + a[1]; now = max(int(time.time() * 1000), allr.get(k, {}).get("at", 0) + 1)
        mine = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
        mine[k] = {"id": k, "type": "answer", "text": Path(a[2]).read_text(encoding="utf-8").strip(), "at": now, "made": now}
        OUT.write_text(json.dumps(mine, ensure_ascii=False, indent=1), encoding="utf-8")
        git("add", "data/claude.json"); git("commit", "-qm", "answer a doubt"); git("push", "-q"); print("answered", a[1])
    else: sys.exit(__doc__)
main(sys.argv[1:])
