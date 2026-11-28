#!/usr/bin/env python3
"""Merge the 8 content-agent partial files into content/{general,airframe,powerplant}.json,
update content/manifest.json, and run global verification.

Run from the repo root:  python3 scripts/verify-content.py [--merge]

--merge  : (re)write the merged content files + manifest (default: verify only,
           reading the merged files if they exist, else the partials).
"""
import json, re, sys, unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARTIALS = {
    "general": ["gen-1.json", "gen-2.json"],
    "airframe": ["ama-1.json", "ama-2.json", "ama-3.json"],
    "powerplant": ["amp-1.json", "amp-2.json", "amp-3.json"],
}
# NOTE: content/partial/ama-3-ii*.json are per-area working copies of ama-3.json — DO NOT merge them.

def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).lower()
    s = re.sub(r"[^a-z0-9 .\-^]+", " ", s)  # keep -, ^, . : "-14" != "14", "10^-12" != "10^12"
    return re.sub(r"\s+", " ", s).strip()

def words(s: str):
    return set(norm(s).split())

def main():
    do_merge = "--merge" in sys.argv
    index = json.loads((ROOT / "sources" / "index.json").read_text())
    quotas = {}
    allowed_citations = {}
    for test, d in index["tests"].items():
        for a in d["areas"]:
            quotas[(test, a["code"])] = a["quota"]
            allowed_citations[(test, a["code"])] = {
                f"{a['handbook']}, {c}" for c in a["chapters"]
            }
    # Coordinator correction (verified 2026-11-28): AM.II.O Water & Waste passage
    # ("Water & Waste Tank Ice Prevention") sits in FAA-H-8083-31 Ch. 15, not Ch. 16.
    allowed_citations[("airframe", "AM.II.O")] = {"FAA-H-8083-31, Ch. 15"}

    merged = {}
    for test, files in PARTIALS.items():
        qs = []
        for f in files:
            qs.extend(json.loads((ROOT / "content" / "partial" / f).read_text()))
        # Fix II.O citations to the chapter where the passage actually lives.
        for q in qs:
            if q.get("areaCode") == "AM.II.O":
                q["citation"] = "FAA-H-8083-31, Ch. 15"
        qs.sort(key=lambda q: q["id"])
        merged[test] = qs

    if do_merge:
        for test, qs in merged.items():
            (ROOT / "content" / f"{test}.json").write_text(json.dumps(qs, indent=1) + "\n")
        manifest = {"version": 1, "counts": {
            "general": len(merged["general"]),
            "airframe": len(merged["airframe"]),
            "powerplant": len(merged["powerplant"]),
            "total": sum(len(v) for v in merged.values()),
        }}
        (ROOT / "content" / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
        print("merged + manifest written:", manifest["counts"])

    errors, warnings = [], []
    all_qs = [q for qs in merged.values() for q in qs]
    print(f"TOTAL questions: {len(all_qs)} (expect 2500)")

    # Counts per test / per area
    for test in ("general", "airframe", "powerplant"):
        print(f"  {test}: {len(merged[test])} (expect {index['totals'][test]})")
        got = Counter(q["areaCode"] for q in merged[test])
        for (t, code), quota in sorted(quotas.items()):
            if t == test:
                if got[code] != quota:
                    errors.append(f"COUNT {test} {code}: got {got[code]}, quota {quota}")
    for code in set(k[1] for k in quotas):
        pass

    # Schema + format
    id_re = re.compile(r"^(GEN|AMA|AMP)-[IV]+[A-O]-\d{3}$")
    seen_ids, seen_stems = set(), {}
    dist = Counter()
    for q in all_qs:
        qid = q.get("id", "?")
        if qid in seen_ids:
            errors.append(f"DUP ID {qid}")
        seen_ids.add(qid)
        if not id_re.match(qid or ""):
            errors.append(f"BAD ID {qid}")
        if q.get("test") not in ("general", "airframe", "powerplant"):
            errors.append(f"BAD TEST {qid}")
        opts = q.get("options")
        if not isinstance(opts, list) or len(opts) != 3 or any(not isinstance(o, str) or not o.strip() for o in opts):
            errors.append(f"BAD OPTIONS {qid}")
        elif len({norm(o) for o in opts}) != 3:
            errors.append(f"DUP OPTIONS within question {qid}")
        ci = q.get("correctIndex")
        if ci not in (0, 1, 2):
            errors.append(f"BAD correctIndex {qid}: {ci!r}")
        else:
            dist[ci] += 1
        if not (q.get("explanation") or "").strip():
            errors.append(f"EMPTY explanation {qid}")
        if not (q.get("citation") or "").strip():
            errors.append(f"EMPTY citation {qid}")
        elif (q.get("test"), q.get("areaCode")) in allowed_citations:
            if q["citation"] not in allowed_citations[(q["test"], q["areaCode"])]:
                warnings.append(f"CITATION {qid}: {q['citation']!r} not in allowed {sorted(allowed_citations[(q['test'], q['areaCode'])])}")
        n = norm(q.get("stem", ""))
        if n in seen_stems:
            errors.append(f"DUP STEM: {qid} duplicates {seen_stems[n]} :: {q.get('stem','')[:80]!r}")
        seen_stems[n] = qid

    # Near-duplicate stems (Jaccard > 0.8 on word sets, same test)
    near = []
    by_test = defaultdict(list)
    for q in all_qs:
        by_test[q["test"]].append(q)
    for test, qs in by_test.items():
        ws = [(q["id"], words(q.get("stem", ""))) for q in qs]
        for i in range(len(ws)):
            for j in range(i + 1, len(ws)):
                a, b = ws[i][1], ws[j][1]
                if not a or not b:
                    continue
                jac = len(a & b) / len(a | b)
                if jac > 0.8:
                    near.append((test, ws[i][0], ws[j][0], round(jac, 2)))
    print(f"correctIndex distribution: 0:{dist[0]} 1:{dist[1]} 2:{dist[2]}")
    print(f"unique IDs: {len(seen_ids)} / {len(all_qs)}")
    print(f"near-duplicate stem pairs (Jaccard>0.8): {len(near)}")
    for row in near[:50]:
        print("  NEAR-DUP", row)
    print(f"ERRORS: {len(errors)}")
    for e in errors[:100]:
        print("  ERR", e)
    print(f"WARNINGS: {len(warnings)}")
    for w in warnings[:50]:
        print("  WARN", w)
    return 1 if errors else 0

if __name__ == "__main__":
    raise SystemExit(main())
