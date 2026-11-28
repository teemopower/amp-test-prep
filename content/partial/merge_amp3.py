#!/usr/bin/env python3
"""Merge AMP-3 batch files into content/partial/amp-3.json, balancing
correctIndex distribution within each area by permuting options (seeded)."""
import json, os, random, glob

BASE = os.path.expanduser("~/workspace/apps/amp-test-prep/content/partial")
OUT = os.path.join(BASE, "amp-3.json")
files = sorted(glob.glob(os.path.join(BASE, "batches", "amp-3-*.json")))
qs = []
for f in files:
    with open(f) as fh:
        qs.extend(json.load(fh))

# Balance correctIndex per area: assign target positions round-robin per area.
rng = random.Random(20261127)
by_area = {}
for q in qs:
    by_area.setdefault(q["areaCode"], []).append(q)
for code, items in by_area.items():
    n = len(items)
    targets = [0, 1, 2] * (n // 3) + [0, 1, 2][: n % 3]
    rng.shuffle(targets)
    for q, t in zip(items, targets):
        if q["correctIndex"] != t:
            # move the correct option to position t
            opts = list(q["options"])
            correct = opts.pop(q["correctIndex"])
            opts.insert(t, correct)
            q["options"] = opts
            q["correctIndex"] = t

with open(OUT, "w") as fh:
    json.dump(qs, fh, indent=2)
print(f"merged {len(qs)} questions from {len(files)} files -> {OUT}")
for code, items in sorted(by_area.items()):
    from collections import Counter
    print(code, len(items), dict(Counter(q["correctIndex"] for q in items)))
