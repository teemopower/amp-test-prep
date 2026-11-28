#!/usr/bin/env python3
"""Self-verify content/partial/gen-1.json against quotas and schema rules."""
import json, re
from collections import Counter

QUOTAS = {"AM.I.A": 130, "AM.I.H": 45, "AM.I.J": 45,
          "AM.I.B": 15, "AM.I.C": 35, "AM.I.D": 20}
AREA_NAMES = {
    "AM.I.A": "Fundamentals of Electricity and Electronics",
    "AM.I.H": "Mathematics",
    "AM.I.J": "Physics for Aviation",
    "AM.I.B": "Aircraft Drawings",
    "AM.I.C": "Weight and Balance",
    "AM.I.D": "Fluid Lines and Fittings",
}
CH = {"AM.I.A": "12", "AM.I.H": "3", "AM.I.J": "5",
      "AM.I.B": "4", "AM.I.C": "6", "AM.I.D": "9"}

d = json.load(open("content/partial/gen-1.json"))
print("TOTAL:", len(d), "expected:", sum(QUOTAS.values()))

# (a) counts per area
counts = Counter(q["areaCode"] for q in d)
print("\n(a) counts vs quota:")
ok_a = True
for code, q in QUOTAS.items():
    got = counts.get(code, 0)
    flag = "OK" if got == q else "MISMATCH"
    if got != q:
        ok_a = False
    print(f"  {code}: {got}/{q} {flag}")

# (b) schema checks
bad = []
for q in d:
    if len(q.get("options", [])) != 3:
        bad.append((q["id"], "options != 3"))
    if q.get("correctIndex") not in (0, 1, 2):
        bad.append((q["id"], "correctIndex out of range"))
    if not q.get("explanation", "").strip():
        bad.append((q["id"], "empty explanation"))
    if not q.get("citation", "").strip():
        bad.append((q["id"], "empty citation"))
    if q.get("test") != "general":
        bad.append((q["id"], "test != general"))
    if q.get("area") != AREA_NAMES.get(q.get("areaCode")):
        bad.append((q["id"], f"area name mismatch: {q.get('area')!r}"))
    exp = f"FAA-H-8083-30, Ch. {CH.get(q.get('areaCode'))}"
    if q.get("citation") != exp:
        bad.append((q["id"], f"citation mismatch: {q.get('citation')!r} != {exp!r}"))
    if not q.get("stem", "").strip():
        bad.append((q["id"], "empty stem"))
print("\n(b) schema violations:", len(bad))
for b in bad[:20]:
    print("  ", b)

# (c) duplicates
stems = Counter(q["stem"].strip().lower() for q in d)
dup_stems = [s for s, c in stems.items() if c > 1]
sets = Counter(tuple([q["stem"].strip().lower()] + [o.strip().lower() for o in q["options"]]) for q in d)
dup_sets = [s for s, c in sets.items() if c > 1]
print("\n(c) duplicate stems:", len(dup_stems), dup_stems[:5])
print("    duplicate (stem+options) sets:", len(dup_sets))

# (d) correctIndex distribution overall and per area
dist = Counter(q["correctIndex"] for q in d)
print("\n(d) correctIndex distribution overall:", dict(sorted(dist.items())))
for code in sorted(QUOTAS):
    sub = [q for q in d if q["areaCode"] == code]
    print(f"    {code}: {dict(sorted(Counter(q['correctIndex'] for q in sub).items()))}")

# (e) id checks
pat = re.compile(r"^GEN-[A-Z]{2}-\d{3}$")
bad_ids = [q["id"] for q in d if not pat.match(q["id"])]
ids = Counter(q["id"] for q in d)
dup_ids = [i for i, c in ids.items() if c > 1]
print("\n(e) ids not matching GEN-XX-NNN:", bad_ids)
print("    duplicate ids:", dup_ids)
# sequential per area
for code in sorted(QUOTAS):
    sub = sorted(q["id"] for q in d if q["areaCode"] == code)
    prefix = "GEN-" + code.replace("AM.", "").replace(".", "") + "-"
    nums = sorted(int(i[len(prefix):]) for i in sub)
    expected = list(range(1, len(sub) + 1))
    print(f"    {code}: n={len(sub)} sequential 1..{len(sub)}: {nums == expected} (prefix {prefix})")

print("\nSUMMARY: (a) counts ok:", ok_a, "| (b) violations:", len(bad),
      "| (c) dup stems:", len(dup_stems), "dup sets:", len(dup_sets),
      "| (e) bad ids:", len(bad_ids), "dup ids:", len(dup_ids))
