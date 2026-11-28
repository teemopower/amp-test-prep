# A&P Test Prep — FAA Mechanic

Android-only Expo / React Native test-prep app for the FAA Airframe &
Powerplant mechanic exams (General, Airframe, Powerplant).

## Stack

- **Expo SDK 58**, React Native + TypeScript
- **React Navigation** (bottom tabs + native stack) — NOT Expo Router
- **Zustand** + `@react-native-async-storage/async-storage` for state
  (progress, mistakes, settings, flags)
- **react-native-purchases** (RevenueCat v11) for the one-time unlock
- **Offline-first**: all content is local JSON under `content/`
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
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Android-only — deliberately no iOS

The user's ScoreUp iOS app was rejected under App Store Guideline 4.3(a)
(Apple flagged a similar binary/metadata/concept to other developers'
apps). This app therefore has **no iOS target**: no `ios` config in
`app.json`, no iOS workflow in `codemagic.yaml`, no iOS references in
code, and no iOS RevenueCat key. Do not add any of these.

## Content schema (the contract content agents follow)

Defined exactly in `src/content/types.ts`:

```ts
Question {
  id: string;              // e.g. "GEN-MATH-001"; samples use "SAMPLE-<TEST>-NNN"
  test: "general" | "airframe" | "powerplant";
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
Content is AI-drafted and spot-checked, NOT reviewed by a certificated
A&P mechanic — a mechanic review is recommended before launch.

## Theme — readability-first

Warm paper background `#FAF6EF` (never harsh pure white), dark ink text
`#1A1A18`, base font ~18px, question text 19–20px, lineHeight ~1.6x,
generous spacing, minimum 48dp tap targets, one primary action per
screen. Dark mode is a warm dark `#161513` with `#EDE8DF` text, toggled
in Home / Progress and persisted in settings (`src/theme.ts`).

## State & honesty rules (`src/store.ts`)

- **Readiness** per test = % of the bank answered correctly at least
  once. It only climbs on correct answers and never decreases — it never
  flatters the user.
- **Mistakes bank / spaced repetition**: wrong → review tomorrow, then
  3 days, then 7 days on each correct re-answer, then it graduates.
- **Flagged questions**: the "Flag this question" button under every
  question stores the ID locally; flagged items are listed in the
  Mistakes tab so users can report errors after launch.

## Payments (`src/payments.ts`)

- Product `amp_full_access`, entitlement `full_access`, **$4.99 one-time**.
- Gating: the first **50 questions per test are free**; the rest require Pro.
- No RevenueCat project, Play product, or public key exists yet. The
  code guards `Purchases.configure` so the app never crashes when
  unconfigured, and the paywall reports that honestly. The Play product
  and RevenueCat dashboard wiring happen later with the user — the key
  goes in the Codemagic env group `amp-test-prep` as
  `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`.

## Mock exams

Real conditions: General 60 questions, Airframe 100, Powerplant 100,
2-hour countdown, 70% pass mark, results with pass/fail and per-area
breakdown. When the bank is smaller than the exam size, the exam uses a
shuffled subset of everything available and says so.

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
and Mock Exam requires Pro before starting. QuestionCard's lock stays as
a backstop only.
