# Handoff: A&P Test Prep — FAA Mechanic (Android)

Date: Nov 27, 2026. Owner: Jim Ilwoo Kim (jimmykim925@gmail.com, 425-380-9697).
Reason for handoff: owner says the current UI "looks bad, dated" — redesign the UI, then finish the Play Store submission.

## TL;DR
Android-only FAA mechanic test-prep app. Built, content-verified, AAB exists. Play Store setup is half done. Redesign the UI first, re-take screenshots, then finish Play submission. Repo: https://github.com/teemopower/amp-test-prep (branch master). Clone it — everything below is in the repo except the signing-keystore password (see Signing).

## What the app is
- Title: "A&P Test Prep — FAA Mechanic". Package `com.adaptationapps.amprep`. **Android only — no iOS target, ever** (ScoreUp iOS was rejected under App Store Guideline 4.3(a)).
- 2,500 original practice questions: General 600 / Airframe 950 / Powerplant 950, all 40 ACS areas, grounded only in public-domain FAA handbooks (FAA-H-8083-30B General, -31B Airframe, -32B Powerplant, + ACS FAA-S-ACS-1). Each question: stem, exactly 3 options, 1 correct, explanation, handbook citation. Content in `content/*.json`, counts in `content/manifest.json`. Verified: exact count, dedup, 100-question spot-check 97/100 (3 wrong answers fixed — see `content/verification/spot-check-100.md`). **Content is AI-drafted + spot-checked, NOT reviewed by a certificated A&P mechanic** — the listing says so honestly, and a mechanic review is recommended before launch.
- Features: Study by area, Practice, Mock Exam (General 60 / Airframe 100 / Powerplant 100 questions, 2-hour limit, 70% pass, per-area results), Mistakes with spaced repetition (review in 1 day, then 3, then 7), Progress readiness gauges (only climb on correct answers), flag-a-question, dark mode, offline-first, no accounts, no ads.
- Monetization: free download; first 50 questions per test free; one-time Full Access unlock **$4.99 (LAUNCH price)**. Decision Nov 27: $4.99 makes it the cheapest complete 3-test option on Android, to buy early reviews; plan is to raise to $9.99/$14.99 later once reviews exist. Play product id `amp_full_access`, RevenueCat entitlement `full_access`. The price is hardcoded in the UI (`src/payments.ts`, `FULL_ACCESS_PRICE`) and must match the Play product + RevenueCat price.

## UI redesign brief (the reason for this handoff)
- Owner's verdict on the current UI: bad, dated. Screenshots of the CURRENT UI are in `play-store/screenshot-*.png` — use them as the "before" reference.
- Keep the readability-first requirement: someone stares at this for hours. Current tokens: warm paper `#FAF6EF`, ink `#1A1A18`, base ~18px, question text 19–20px, line height ~1.6, 48dp tap targets, one primary action per screen. Dark mode: warm dark `#161513` with `#EDE8DF` text.
- Goal: a modern (2026) look that keeps long-session readability. After the redesign, re-take the 6 screenshots at 1080x1920 and re-render the feature graphic (1024x500).

## Stack & commands
- Expo SDK 58, React Native + TypeScript, React Navigation bottom tabs (**NOT** Expo Router), Zustand + AsyncStorage, react-native-purchases (RevenueCat v11). Offline-first local JSON.
- Commands: `npx tsc --noEmit`, `npx expo lint`, `npx expo export --platform web` (smoke test). Always run lint + typecheck before declaring any task done.
- Builds: **Codemagic only** (workflow `android-production-aab` in `codemagic.yaml`, manual trigger). EAS free-plan quota is exhausted until Dec 1, 2026 — do not use EAS. Local Gradle builds do NOT work in the Muse VM (sandbox denies Java TCP) — do not waste time on it; use Codemagic.
- Read `AGENTS.md` in the repo root first — house rules (Expo versioned docs, Android-only, content schema, paywall-gating lesson: enforce the free-50 gate where the question pool is built, not only in QuestionCard).

## Current state (Nov 27, 2026, ~21:15 PT)
- Repo: master, latest commit `5d944b8` ("Launch price: Full Access $4.99 one-time"). Two commits total (`90fada6` initial + `5d944b8` price change).
- AAB: Codemagic build #3 (commit `5d944b8`), app-release.aab 54.50 MB, package verified, BILLING permission present. Download: https://api.codemagic.io/artifacts/9663e6ce-136c-4826-8eb0-a013bad131ad/6f7b6d6b-124d-4c1e-99a3-db3b2ebf1b14/app-release.aab (Codemagic artifact URLs return FORBIDDEN via curl — download only through a signed-in browser). Build page: https://codemagic.io/app/6b0a55f7eafdd48a22245b7e/build/6b0a5e1d9491bc1049729e6c. Build #2 was the $29.99 AAB — superseded.
- Privacy/terms/support pages LIVE (verified HTTP 200): https://teemopower.github.io/amp-test-prep/privacy/ , /terms/ , /support/ — directory form, in the teemopower.github.io repo under `docs/amp-test-prep/`. Never use the `.html` form.
- Play listing: **COPY APPROVED by owner Nov 27 ~21:14.** Title, short description ("2,500 FAA mechanic questions. All 3 writtens. One $4.99 unlock."), full description — see `play-store/listing-draft.md`. The screenshots in `play-store/` are STALE after the UI redesign — retake them. Feature graphic `play-store/feature-graphic.png` (1024x500), icon `play-store/icon-1024.png` (1024x1024, copy of `assets/icon.png`).
- Play Console: **NOT STARTED.** App record not created, no declarations, no in-app product, no release. Owner approved "start the Play setup" then said STOP before anything was done in Play Console. **Do NOT submit for review without the owner's explicit go-ahead at that moment** (standing rule).
- RevenueCat: **NOT wired.** No project/product/key yet. When ready: create project, entitlement `full_access`, add Play product `amp_full_access` ($4.99), put the public Android key in Codemagic variable group `amp-test-prep` as `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`, then rebuild on Codemagic (paywall reports "payments unconfigured" until then).
- AI Apps Sheet: backup CSV updated (on Muse's VM, not in repo). Google Sheet row NOT added (Google Sheets not connected in Muse). Sheet: https://docs.google.com/spreadsheets/d/1W_eBqjD2LoSICYi0QlIPJxxRA6CkSh0X10zVCG6GtKk/edit , Muse tab. Add row: A&P Test Prep | Android (Google Play) | 2026-11-27 | <status> | FAA mechanic test prep — 2,500 original questions across General, Airframe and Powerplant, all 40 ACS areas; free sample 50/test; offline, no account. | <Play link when live> | Free; Full Access $4.99 one-time.

## Signing
- Release keystore already uploaded to Codemagic as `amp-test-prep-release-keystore` (alias `amp-test-prep`, RSA 2048, valid to Apr 15, 2054, SHA256 `29:DB:69:2B:03:0C:51:7E:9C:54:0B:C5:82:DD:7C:3E:A8:F0:0A:FF:B6:5C:7F:00:D8:24:23:78:8E:41:71:C0`). Codemagic builds already use it — no password needed for normal builds.
- Keystore file backup + password live on Muse's VM at `~/workspace/keystores/amp-test-prep-release.keystore` and `~/workspace/keystores/amp-test-prep-release.keystore.password` (both mode 600). Ask the owner to get them from Muse if a re-upload is ever needed. Do NOT commit the keystore or password to git (they're gitignored).

## Accounts Claude will need (all the owner's)
- GitHub: teemopower (repo teemopower/amp-test-prep; Pages repo teemopower.github.io).
- Codemagic: GitHub SSO as teemopower (app amp-test-prep already added; GitHub App already has repo access).
- Google Play Console: dev account 'Adaptation Apps' (jimmykim925@gmail.com).
- RevenueCat: jimmykim925@gmail.com (create the project when wiring payments).

## Competitor prices (checked Nov 27, 2026 — pricing context)
- ASA Prepware: $149.95 desktop bundle / $49.95 per test; Android per-test apps $4.99 each ($14.97 total; General 75K installs, Airframe 63K, Powerplant 60K).
- Dauntless GroundSchool: $159.99 PC bundle; $69.99–$99.99 per iOS/Mac app; Android ~$74.99/test.
- King $179 kit; Gleim $179.95 set. Hangar Prep $49 once (5 tests). C3RT $59 lifetime (Apple only). PrepAMT $26.99/mo. Rivetry $29.99 one-time Android (most direct rival). A&P Exam Prep Aviation $9.99 full access.
- Market: ~11,103 new mechanic certificates in 2025 (+23%); a retake costs $175 + 30-day wait.

## Known issues / watch-outs
- Two paywall bugs were found by smoke test and fixed (Practice served locked questions first; Mock Exam bypassed the paywall). Don't regress them — the gate is enforced at pool build + Mock Exam requires Pro.
- The `dist/` web export went stale once (showed $29.99 after the price change) — re-run `expo export` before screenshotting.
- Play screenshots must be 1080x1920 (phone). Feature graphic 1024x500. Icon 1024x1024.
- Do not submit any AAB to Play without the owner's go-ahead. Do not buy anything. Do not use EAS.

## Owner
Jim Ilwoo Kim. Terse, decides fast. "No" is final. Ask before building/making anything new; ask before submitting anything to any store.
