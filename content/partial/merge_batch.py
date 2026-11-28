#!/usr/bin/env python3
"""Merge a batch JSON file into content/partial/gen-1.json (array of questions)."""
import json, sys, os
BASE = os.path.expanduser("~/workspace/apps/amp-test-prep/content/partial/gen-1.json")
batch = sys.argv[1]
with open(batch) as f:
    new = json.load(f)
if os.path.exists(BASE):
    with open(BASE) as f:
        cur = json.load(f)
else:
    cur = []
ids = {q["id"] for q in cur}
for q in new:
    assert q["id"] not in ids, f"duplicate id {q['id']}"
    ids.add(q["id"])
cur.extend(new)
with open(BASE, "w") as f:
    json.dump(cur, f, indent=2)
print(f"merged {len(new)} -> total {len(cur)}")
