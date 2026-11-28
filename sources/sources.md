# A&P Test Prep — Source Material

All documents are public-domain works of the U.S. Federal Aviation Administration,
downloaded from faa.gov on 2026-11-27. Raw PDFs are kept in `sources/pdf/` (not
committed — see `.gitignore`); extracted plain text is in `sources/raw/` (also not
committed). `index.json` (the 40-area quota plan) is the committed, machine-readable
record derived from these sources.

## Documents

| # | Document | Edition / date | Pages | PDF size | Download URL |
|---|----------|---------------|-------|----------|--------------|
| 1 | Aviation Maintenance Technician Handbook — General (FAA-H-8083-30B) | 2023 (PDF created 2023-07-21) | 677 | 92,539,602 B (~88 MB) | https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/amtg_handbook.pdf |
| 2 | Aviation Maintenance Technician Handbook — Airframe (FAA-H-8083-31B), Vols. 1 & 2 | 2023 (PDF created 2023-07-18) | 1,052 | 111,959,636 B (~107 MB) | https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/FAA-H-8083-31B_Aviation_Maintenance_Technician_Handbook.pdf |
| 3 | Aviation Maintenance Technician Handbook — Powerplant (FAA-H-8083-32B), Vols. 1 & 2 | 2023 (PDF created 2023-05-09) | 500 | 214,668,861 B (~205 MB) | https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/amt_powerplant_handbook.pdf |
| 4 | Aviation Mechanic General, Airframe, and Powerplant Airman Certification Standards (FAA-S-ACS-1) | Dated 2021-11-01; in force as the testing standard since 2023-08-01 | 67 | 3,055,808 B (~2.9 MB) | https://www.faa.gov/sites/faa.gov/files/training_testing/testing/acs/amt_acs.pdf |

All four downloads verified: HTTP 200, `file` reports valid PDF 1.7, `pdfinfo`
title matches the document, and `pdftotext -layout` extraction produced real
handbook text (spot-checked prefaces, tables of contents, and chapter bodies —
no error pages).

## Extracted text (`sources/raw/`, via `/usr/bin/pdftotext -layout`)

| File | Source pages | Size |
|------|-------------|------|
| `general.txt` | General, all 677 pp. | 3,652,863 B |
| `airframe-vol1.txt` | Airframe PDF pp. 1–519 (front matter + Ch. 1–9) | 2,644,433 B |
| `airframe-vol2.txt` | Airframe PDF pp. 520–1,052 (Ch. 10–17) | 2,912,817 B |
| `powerplant-vol1.txt` | Powerplant PDF pp. 1–246 (front matter + Ch. 1–5) | 1,268,370 B |
| `powerplant-vol2.txt` | Powerplant PDF pp. 247–500 (Ch. 6–11) | 1,374,381 B |
| `acs.txt` | ACS, all 67 pp. | 126,149 B |

## URL problems found

- **Powerplant filename:** the Airframe-style guess
  `FAA-H-8083-32B_Aviation_Maintenance_Technician_Handbook.pdf` 404s. The real
  FAA link (from the FAA Handbooks & Manuals page) is `amt_powerplant_handbook.pdf`.
- **Airframe/Powerplant text fetch:** the FAA handbooks page links were confirmed
  live, but fetching the two big PDFs through the text-fetch tool failed with an
  empty response (files are 107 MB / 205 MB). Direct `curl` downloads succeeded
  and the content was verified as above.
- **ACS location:** the ACS PDF lives under
  `/sites/faa.gov/files/training_testing/testing/acs/amt_acs.pdf` (same directory
  as the published Companion Guide `amt_acs_companion_guide.pdf`).

## Volume split note

The 2023 "B" Airframe and Powerplant PDFs are single files containing both
volumes, with **no explicit "Volume 2" divider page**. The split follows the
A-edition volume division, which the chapter structure preserves:

- Airframe Vol. 1 = Ch. 1–9 (Aircraft Structures through Aircraft Electrical
  System); Vol. 2 = Ch. 10–17 (Aircraft Systems through Fire Protection Systems).
  Split at PDF p. 520, where Ch. 10 begins.
- Powerplant Vol. 1 = Ch. 1–5 (Aircraft Engines through Engine Starting Systems);
  Vol. 2 = Ch. 6–11 (Lubrication & Cooling through Light-Sport Aircraft Engines).
  Split at PDF p. 247, where Ch. 6 begins.

## ACS subject areas (40 total — exactly as required, no adjustment needed)

The ACS table of contents gives 12 General (I.A–I.L), 15 Airframe (II.A–II.O),
and 13 Powerplant (III.A–III.M) subjects = **40**. Quotas in `index.json` are
apportioned per test in proportion to each subject's count of ACS knowledge
elements (AM.x.y.Kn), rounded to multiples of 5 with a 15-question floor, and
sum to exactly 600 / 950 / 950 = 2,500.

## Chapter mapping notes (for question generation)

- General (30B) chapters are already sequenced to the ACS: Ch. 1 Ground Ops,
  Ch. 2 Regulations, Ch. 3 Mathematics, Ch. 4 Drawings, Ch. 5 Physics,
  Ch. 6 Weight & Balance, Ch. 7 Materials/Hardware/Processes, Ch. 8 Cleaning &
  Corrosion, Ch. 9 Fluid Lines & Fittings, Ch. 10 Inspection, Ch. 11 Hand Tools,
  Ch. 12 Electricity & Electronics, Ch. 13 Mechanic Privileges & Limitations,
  Ch. 14 Human Factors.
- Airframe (31B): Ch. 1 Structures, Ch. 2 Aerodynamics/Assembly/Rigging,
  Ch. 3 Fabric Covering, Ch. 4 Metal Structural Repair, Ch. 5 Welding,
  Ch. 6 Wood Repair, Ch. 7 Composites, Ch. 8 Painting & Finishing,
  Ch. 9 Electrical System, Ch. 10 Aircraft Systems (instruments),
  Ch. 11 Communication & Navigation, Ch. 12 Hydraulic & Pneumatic,
  Ch. 13 Landing Gear, Ch. 14 Fuel Systems, Ch. 15 Ice & Rain Protection,
  Ch. 16 Cabin Environmental Control, Ch. 17 Fire Protection.
- Powerplant (32B): Ch. 1 Aircraft Engines, Ch. 2 Fuel & Fuel Metering,
  Ch. 3 Induction & Exhaust, Ch. 4 Ignition & Electrical, Ch. 5 Starting,
  Ch. 6 Lubrication & Cooling, Ch. 7 Propellers, Ch. 8 Engine Removal &
  Replacement, Ch. 9 Fire Protection, Ch. 10 Maintenance & Operation,
  Ch. 11 Light-Sport Aircraft Engines.
- **Two ACS areas have no dedicated handbook chapter** (verified by grep):
  - II.N Rotorcraft Fundamentals — covered in Airframe Ch. 2 (133 "helicopter"
    mentions in that chapter alone). Mapped to Ch. 2.
  - II.O Water and Waste Systems — covered in Airframe Ch. 16 (cabin systems).
    Mapped to Ch. 16.
- **One cross-handbook mapping:** II.D Airframe Inspection's regulatory and
  inspection-concepts foundation lives in General Ch. 10 (+ Ch. 2 for
  records/regs), so its `handbook` is FAA-H-8083-30, not -31. Airframe-side
  inspection detail is in Airframe Ch. 1/4/7 ("inspection" appears 361× in
  Airframe Vol. 1).
- **Engine Instrument Systems (III.D)** lives in Powerplant Ch. 10 ("Engine
  Instruments" section, Fig. 10-36), not Ch. 4 — verified by grep (11 hits in
  Ch. 10, 0 in Ch. 4–9).
- Powerplant Ch. 8 (Engine Removal & Replacement) is secondary coverage for
  III.C Engine Inspection; Ch. 11 (Light-Sport Aircraft Engines) has no ACS
  knowledge area and gets no quota of its own.
- Airframe Ch. 8 (Painting & Finishing) is folded into II.B Non-Metallic
  Structures (the ACS merged the old "Aircraft Finishes" subject into it).

## Coordinator correction (2026-11-28)
- AM.II.O Water and Waste Systems: index originally mapped to FAA-H-8083-31 Ch. 16, but the substantive "Water & Waste Tank Ice Prevention" passage sits at the end of Ch. 15 (airframe-vol2.txt line ~25980; Ch. 16 begins line 26083). Index and all 15 II.O citations corrected to Ch. 15.

- AM.II.C Flight Controls: index extended to Ch. 1 + Ch. 2 — the primary/secondary control surface descriptions and the "Dual Purpose Flight Control Surfaces" passage (elevons, ruddervators) are in Ch. 1 (p. 1-25/1-26), not Ch. 2. AMA-IIC-060 was rewritten accordingly: the original stem wrongly called the aileron/elevator/rudder "dual purpose"; the handbook calls those the conventional primary surfaces and names elevons as the dual-purpose example.
