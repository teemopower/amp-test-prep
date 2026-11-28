# App verification — web smoke test (Playwright, headless Chromium)

- **Date:** 2026-11-28
- **Build verified:** `npx expo export --platform web` (after fixes), served locally, driven with Playwright + system Chromium.
- **Static checks:** `npx tsc --noEmit` → 0 errors. `npx expo lint` → 0 errors. `npx expo export --platform web` → success (dist 3.8 MB).

## Results — all 6 tabs render, 0 JS errors, 0 failed requests

| Tab / flow | Observed |
|---|---|
| Home | "A&P Test Prep", General 600 questions in bank, Airframe 950, Powerplant 950; Readiness 0%; "Free: first 50 questions · 550/900 locked behind Pro"; "Unlock Full Access — $29.99"; dark-mode toggle. Real counts, no sample fallback. |
| Study | Test chips (General/Airframe/Powerplant); per-area rows with real counts (e.g. Fundamentals of Electricity and Electronics 130, Aircraft Drawings 15, Weight and Balance 35, Fluid Lines and Fittings 20, Aircraft Materials/Hardware/Processes 45). |
| Practice (after fix) | "Question 1 of 50" — real free question (e.g. GEN-IA-031, GEN-IA-029). Answering shows instant "✓/✗ Correct/Incorrect", explanation + handbook citation (e.g. "FAA-H-8083-30, Ch. 12"), "Flag this question" button. "Next question" advances (Q2 renders). |
| Mock Exam (after fix) | Free user tapping "Start mock exam" gets the gate card: "Mock exams need the full bank (60 questions), but free accounts get the first 50 questions per test. Unlock Full Access to take real mock exams." + "See Full Access — $29.99" button. No exam starts. |
| Mistakes | Empty states: "Due for review (0)", "All missed (0)", "Flagged (0)" with the spaced-repetition explainer (tomorrow → 3 days → 7 days) and the flag affordance note. |
| Progress | "0 questions answered · 0 correct"; "Readiness only climbs when you answer a question correctly — it never flatters." Per-test/per-area readiness gauges ("General — 0% ready", areas "not attempted"). |

## Bugs found by the smoke test and fixed (2026-11-28)

1. **Practice served locked questions first (UX bug).** `PracticeScreen.start()` shuffled the whole test bank (600) while `QuestionCard` locks any question with `indexInTest >= 50` for free users — so a free user tapping "Start practice" usually got a "Pro question" gate card as Question 1 of 600 (observed: question 200). **Fix:** the practice pool is now restricted to the first 50 bank questions per test for free users (`playable()` in PracticeScreen); setup counts show the playable count ("50 questions (free)"), areas with no free questions are marked "Pro only", and starting one shows an inline notice + paywall button instead of a dead session.
2. **Mock Exam bypassed the paywall entirely.** `MockExamScreen` rendered options directly with no lock check, so a free user could take a full 60/100-question exam on the whole bank and even bank readiness from it. **Fix:** mock exams now require Pro — a free user gets the gate card above (an exam needs 60/100 questions; only 50 are free, so a real mock exam is inherently a Pro feature).
3. `QuestionCard`'s per-question lock remains as a backstop (Study browsing, Mistakes review).

## Offline behavior
Content is bundled local JSON via static `require()` in `src/content/loader.ts` — the smoke run made zero network requests beyond the bundle itself (no failed requests). Study works with no signal by construction; not re-tested on a device.
