#!/usr/bin/env python3
"""Self-verify content/partial/amp-3.json per AMP-3 task checks (a)-(f)."""
import json, re, sys
from collections import Counter

P = "/home/hatch/workspace/apps/amp-test-prep/content/partial/amp-3.json"
QUOTA = {"AM.III.C": 65, "AM.III.K": 65, "AM.III.G": 55,
         "AM.III.E": 40, "AM.III.L": 30, "AM.III.M": 75}
AREA_NAME = {"AM.III.C": "Engine Inspection",
             "AM.III.K": "Turbine Engine Air Systems",
             "AM.III.G": "Engine Lubrication Systems",
             "AM.III.E": "Engine Fire Protection Systems",
             "AM.III.L": "Engine Exhaust and Reverser Systems",
             "AM.III.M": "Propellers"}
CIT_CH = {"AM.III.C": {"Ch. 10", "Ch. 8"}, "AM.III.K": {"Ch. 1", "Ch. 3"},
          "AM.III.G": {"Ch. 6"}, "AM.III.E": {"Ch. 9"},
          "AM.III.L": {"Ch. 3"}, "AM.III.M": {"Ch. 7"}}
ID_RE = re.compile(r"^AMP-[A-Z]{3,5}-\d{3}$")

qs = json.load(open(P))
errors, warns = [], []
print(f"total: {len(qs)} (expected 330)")

# (a) counts per area
counts = Counter(q["areaCode"] for q in qs)
for code, want in QUOTA.items():
    got = counts.get(code, 0)
    status = "OK" if got == want else "FAIL"
    print(f"(a) {code}: {got}/{want} {status}")
    if got != want:
        errors.append(f"count {code}: {got} != {want}")

# (b) schema
for q in qs:
    pre = q.get("id", "?")
    if q.get("test") != "powerplant":
        errors.append(f"{pre}: test != powerplant")
    if q.get("area") != AREA_NAME.get(q.get("areaCode")):
        errors.append(f"{pre}: area name mismatch {q.get('area')!r}")
    if not isinstance(q.get("options"), list) or len(q["options"]) != 3:
        errors.append(f"{pre}: options != 3")
    elif any(not isinstance(o, str) or not o.strip() for o in q["options"]):
        errors.append(f"{pre}: empty option")
    if q.get("correctIndex") not in (0, 1, 2):
        errors.append(f"{pre}: bad correctIndex")
    if not isinstance(q.get("explanation"), str) or len(q["explanation"].strip()) < 20:
        errors.append(f"{pre}: explanation missing/short")
    if not isinstance(q.get("citation"), str) or not q["citation"].startswith("FAA-H-8083-32, Ch. "):
        errors.append(f"{pre}: bad citation {q.get('citation')!r}")
    else:
        ch = "Ch. " + q["citation"].split("Ch. ")[1]
        if ch not in CIT_CH.get(q.get("areaCode"), set()):
            errors.append(f"{pre}: citation chapter {ch} not allowed for {q.get('areaCode')}")
    # near-duplicate options within a question
    if len({o.strip().lower() for o in q.get("options", [])}) != 3:
        errors.append(f"{pre}: duplicate options")

# (c) duplicate stems / stem+options
stems = Counter(q["stem"].strip().lower() for q in qs)
dups = [s for s, c in stems.items() if c > 1]
print(f"(c) duplicate stems: {len(dups)}")
for s in dups:
    errors.append(f"duplicate stem: {s[:80]}")
sets = Counter(tuple(sorted(o.strip().lower() for o in q["options"])) for q in qs)
print(f"(c) duplicate option-sets: {sum(1 for c in sets.values() if c > 1)}")

# (d) correctIndex distribution
print("(d) correctIndex distribution per area:")
for code in sorted(QUOTA):
    c = Counter(q["correctIndex"] for q in qs if q["areaCode"] == code)
    print(f"    {code}: {dict(sorted(c.items()))}")
tot = Counter(q["correctIndex"] for q in qs)
print(f"    TOTAL: {dict(sorted(tot.items()))} -> {tot[0]/len(qs):.1%} / {tot[1]/len(qs):.1%} / {tot[2]/len(qs):.1%}")

# (e) ids unique + pattern + sequential per area
ids = [q["id"] for q in qs]
print(f"(e) unique ids: {len(set(ids))} of {len(ids)}")
bad = [i for i in ids if not ID_RE.match(i)]
print(f"(e) ids failing AMP-XXXX-NNN pattern: {len(bad)} {bad[:5]}")
for code in sorted(QUOTA):
    got = sorted(int(q["id"].rsplit("-", 1)[1]) for q in qs if q["areaCode"] == code)
    want = list(range(1, QUOTA[code] + 1))
    if got != want:
        errors.append(f"{code}: ids not sequential 1..{QUOTA[code]}: {got[:5]}...{got[-3:]}")
    else:
        print(f"(e) {code}: ids sequential 001..{QUOTA[code]:03d} OK")

# extra: option text not equal to stem; explanation length
short_exp = [q["id"] for q in qs if len(q["explanation"].split()) < 15]
print(f"extra: explanations <15 words: {len(short_exp)} {short_exp[:5]}")

print()
if errors:
    print(f"ERRORS ({len(errors)}):")
    for e in errors[:30]:
        print(" -", e)
    sys.exit(1)
print("ALL CHECKS PASSED")
