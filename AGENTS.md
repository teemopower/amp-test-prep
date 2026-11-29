# A&P Test Prep — FAA Mechanic

Expo / React Native test-prep app (Android + iPhone) for the FAA Airframe &
Powerplant mechanic exams (General, Airframe, Powerplant).

## Stack

- **Expo SDK 58**, React Native + TypeScript
- **React Navigation** (bottom tabs + native stack) — NOT Expo Router
- **Zustand** + `@react-native-async-storage/async-storage` for state
  (progress, mistakes, settings, flags)
- **react-native-purchases** (RevenueCat v11) for the one-time unlock
- **Offline-first**: bundled JSON under `content/`, plus optional
  downloaded content (see "Remote content" below)
- Fonts: Literata (reading) + Manrope (UI) via per-weight
  `@expo-google-fonts/*/<weight>` imports (the package index bundles
  every weight, ~4 MB — don't import from it)
- Builds run on **Codemagic** (`codemagic.yaml`, manual trigger only).
  Do NOT use EAS: the free-plan build quota is exhausted until Dec 1,
  2026. Do NOT create `android/` or `ios/` directories by hand — Expo
  prebuild generates them on Codemagic (Continuous Native Generation).

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are
likely renamed, moved, or removed. Before writing any code that touches
an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of
   all Expo docs with corrections to common LLM misconceptions. Follow its
   links to the specific page you need; never answer from memory.

## Commands

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
                            # (if api.expo.dev is unreachable: npm install <pkg>@<version from node_modules/expo/bundledNativeModules.json>)
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Platforms: Android and iOS (iPhone only)

iOS was added on Nov 28, 2026 at the owner's request. Notes:

- The user's earlier ScoreUp (SAT prep) iOS app was rejected under App Store
  Guideline 4.3(a). This app's code was compared file by file against
  ScoreUp and the owner's other apps (max 0.33 similarity, excluding Expo's
  stock index.ts / eslint.config.js). Never copy code from other apps in.
- iPhone only (`ios.supportsTablet: false`).
- The review code (TORQUE-26) is Android only: `REVIEW_CODE_ENABLED` in
  `src/payments.ts` is false on iOS, the paywall hides the code field, and
  `setPro` ignores `codeUnlocked` on iOS. App Store rule 3.1.1: paid
  content unlocks only through In-App Purchase.
- The paywall shows the store's localized price (`fullAccessPrice()`),
  Restore, and Terms / Privacy links.
- RevenueCat keys: `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` and
  `EXPO_PUBLIC_REVENUECAT_IOS_KEY` (Codemagic group `amp-test-prep`).
- Build: Codemagic workflow `ios-app-store` (uploads to App Store Connect,
  never submits for review).

## Content schema (the contract content agents follow)

Defined exactly in `src/content/types.ts`:

```ts
Question {
  id: string;              // e.g. "GEN-MATH-001"; samples use "SAMPLE-<TEST>-NNN"
  test: string;            // a test id: built-in general/airframe/powerplant, or a remote test
  area: string;            // ACS area name, e.g. "Mathematics"
  areaCode: string | null; // e.g. "AM.I.A", or null when unknown
  stem: string;
  options: [string, string, string]; // exactly 3
  correctIndex: 0 | 1 | 2;
  explanation: string;     // non-empty
  citation: string;        // e.g. "FAA-H-8083-30, Ch. 2" — non-empty
}
```

Files: `content/manifest.json` (`{ version, counts: { general, airframe,
powerplant, total } }`), `content/{general,airframe,powerplant}.json`
(arrays of Question), `content/sample-content.json` (2 clearly-marked
SAMPLE questions per test — used only while a real bank file is empty;
real content replaces samples automatically, per test).

The loader (`src/content/loader.ts`) validates every question (3 options,
correctIndex in range, explanation + citation non-empty) and skips +
reports invalid ones instead of crashing. Keep `content/manifest.json`
counts in sync with the real banks — the loader warns on mismatch.
Target bank: ~2,500 questions across the three tests and 40 ACS areas,
grounded in the public-domain FAA handbooks (FAA-H-8083-30/-31/-32).
Content is drafted against the handbooks and spot-checked, NOT reviewed by a
certificated A&P mechanic — a mechanic review is still recommended.

## Remote content — new questions and tests without a store update

`src/content/remote.ts`. The app downloads DATA only (never code) from
`https://teemopower.github.io/amp-test-prep/content/`:
`manifest.json` = `{ schema: 1, version, tests: [{ id, label,
examQuestions, examMinutes, passMark, file }] }` plus one `Question[]`
file per test. Rules for publishers:

- Bump `version` (must be greater than the bundled `content/manifest.json`
  version) on every change; older/equal manifests are ignored.
- Keep existing questions in order and APPEND new ones — the free tier is
  the first 50 in bank order, so reordering would change what's free.
- A remote bank replaces a bundled one only if it has at least as many
  valid questions. Invalid questions are skipped (validated on download
  and again on every launch from the cache).
- New test ids must match `^[a-z0-9][a-z0-9-]{1,31}$`; max 12 tests,
  8 MB per file. A new test gets Study areas and a mock exam automatically.
- Build the files with `node scripts/build-remote-content.mjs <out-dir> [--tests tests.json]`
  (validates, refuses reorders, bumps the version), then copy them to
  `amp-test-prep/content/` (repo root) in the teemopower.github.io repo.
- The download is cached on device (expo-file-system) and loads offline.
  Users can also tap Progress → "Check for new questions". Skipped on web.

## Design — readability-first (`src/theme.ts`, `src/components/ui.tsx`)

Warm paper `#F7F3EA`, ink `#17171A`, one accent (indigo `#2F45D3`),
success green / danger red only for answer states. Question text in
Literata 21px × user text scale (S/M/L/XL), lineHeight 1.6; UI in
Manrope. 48dp minimum tap targets, one primary action per screen,
focus mode (no tab bar) while answering. Dark mode: warm `#161513`,
text `#EDE8DF`, accent `#9AA8FF`. Design boards live in a design
canvas (owner has the link).

## Navigation

Four tabs: Today · Study · Exam · Progress. Stack screens: Session
(focus-mode practice for an area / review / Quick 10 / id list),
ExamRun, Results, Paywall (modal), About, Flagged. Session queues are
built in `src/sessions.ts` — all gating happens there via `playableIds`.

## State & honesty rules (`src/store.ts`)

- **Readiness** per test = % of the bank answered correctly at least
  once. It only climbs on correct answers and never decreases — it never
  flatters the user.
- **Mistakes bank / spaced repetition**: wrong → review tomorrow, then
  3 days, then 7 days on each correct re-answer, then it graduates.
- **Flagged questions**: the flag icon in the session/exam header stores
  the ID locally; Progress → Flagged lists them with "Report a problem"
  (mailto with question id + content version) and "Practice these".
- **Streak / daily goal / exam date** live in settings + `dailyLog`
  (local dates). Today shows streak, goal and days-to-exam.

## Payments (`src/payments.ts`)

- Product `amp_full_access`, entitlement `full_access`, **$4.99 one-time**.
- Gating: the first **50 questions per test are free**; the rest require Pro.
- RevenueCat project 41a935bc: Play app (live) and App Store app. Keys in the
  Codemagic env group `amp-test-prep`: `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`,
  `EXPO_PUBLIC_REVENUECAT_IOS_KEY`. Without a key for the platform the app
  never crashes; the paywall says purchases aren't available.
- App Store: product `amp_full_access` (non-consumable), app 6840505528.
  Listing, review notes and screenshots: `app-store/`.

## Mock exams

Settings come from each test's definition (General 60 / Airframe 100 /
Powerplant 100, 120 min, 70%). The exam is persisted in
`examInProgress` with a wall-clock `endsAt`, so it survives the app being
killed and the clock keeps running; an exam whose time ran out is graded
when reopened. Results: pass/fail, per-area breakdown (weakest first),
"Review the N I missed". Requires Full Access.

## Building with Codemagic

See the header comments in `codemagic.yaml` for the one-time setup
(Codemagic app + Android keystore `amp-test-prep-release-keystore` +
env group `amp-test-prep`). Nothing in this repo submits to Google Play;
the AAB is downloaded and submitted by a human with the user's go-ahead.

Release keystore (created Nov 28, 2026): `~/workspace/keystores/amp-test-prep-release.keystore`
(mode 600), alias `amp-test-prep`, RSA 2048, valid until Apr 15, 2054,
SHA256 `29:DB:69:2B:03:0C:51:7E:9C:54:0B:C5:82:DD:7C:3E:A8:F0:0A:FF:B6:5C:7F:00:D8:24:23:78:8E:41:71:C0`.
Password is in mode-600 file ~/workspace/keystores/amp-test-prep-release.keystore.password (never in chat or memory).

## Local AAB build (fallback — BLOCKED in this VM, Nov 28, 2026)

`scripts/local-aab-build.sh` builds a signed AAB locally (SDK install via
curl, `expo prebuild`, Gradle 9.4.1, apksigner) and `scripts/maven-proxy.py`
is a local caching Maven proxy for it. It does NOT currently complete in
this VM: the sandbox denies direct TCP from Java processes ("other_tcp"
permission: Deny) — Java's HttpURLConnection gets "Invalid Http response"
even to localhost, the JDK can't tunnel through the egress proxy, and
Gradle's daemon/client IPC needed `-Djava.net.preferIPv4Stack=true`.
The script works around everything except the Java-TCP denial: the local
Maven proxy (Python, port 18080) is reachable from curl/Python but not
from Gradle/Java. Two ways forward: (1) flip the `other_tcp` permission
to Ask in Muse settings and re-run the script, or (2) use Codemagic
(the primary route — see above). Do not spend more turns retrying the
local Gradle build in this VM without one of those changes.

## Paywall-gating lesson (Nov 28, 2026)

Free = first 50 questions per test bank (`FREE_QUESTIONS_PER_TEST`). The
gate must be enforced where the pool is built, not only in QuestionCard:
Practice shuffled the whole bank and served locked questions as "Question
1", and Mock Exam rendered options directly with no lock check at all
(paywall bypass). Fixed: Practice restricts the pool to playable questions
and Mock Exam requires Pro before starting. Since the Nov 27 redesign,
every session pool is built in `src/sessions.ts` through `playableIds`
(per question's own test for mixed lists) — keep it that way.
