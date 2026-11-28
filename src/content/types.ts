/**
 * Content schema — THE contract every content file must follow, bundled
 * or downloaded.
 *
 * A question is one FAA A&P mechanic test item, grounded in a public-domain
 * FAA handbook (FAA-H-8083-30, FAA-H-8083-31, FAA-H-8083-32, or the
 * Airman Certification Standards). Content is AI-drafted against the
 * handbooks and spot-checked — it has NOT been reviewed by a certificated
 * A&P mechanic. A mechanic review is recommended before launch.
 *
 * Tests are data, not code. The three FAA writtens ship in the app
 * (BUILTIN_TESTS), and more tests or more questions can arrive later from
 * the content site (see src/content/remote.ts) without a store update.
 *
 * Bundled files:
 *   content/manifest.json           { version, counts: { general, airframe, powerplant, total } }
 *   content/{general,airframe,powerplant}.json   Question[]
 *   content/sample-content.json     SAMPLE questions used only when a bank is empty
 */

/** A test id: "general", "airframe", "powerplant", or one added remotely (lowercase, a-z0-9-). */
export type TestId = string;

/** Everything the app needs to show and examine a test. */
export interface TestDef {
  id: TestId;
  /** Short name shown on chips and cards, e.g. "Powerplant". */
  label: string;
  /** Questions in one mock exam. */
  examQuestions: number;
  /** Mock exam time limit in minutes. */
  examMinutes: number;
  /** Pass mark as a fraction, e.g. 0.7. */
  passMark: number;
}

/** The three FAA mechanic knowledge tests, with real exam conditions. */
export const BUILTIN_TESTS: TestDef[] = [
  { id: 'general', label: 'General', examQuestions: 60, examMinutes: 120, passMark: 0.7 },
  { id: 'airframe', label: 'Airframe', examQuestions: 100, examMinutes: 120, passMark: 0.7 },
  { id: 'powerplant', label: 'Powerplant', examQuestions: 100, examMinutes: 120, passMark: 0.7 },
];

/** First N questions of each test (in bank order) are free; the rest require Full Access. */
export const FREE_QUESTIONS_PER_TEST = 50;

/** Valid test ids: lowercase letters, digits and dashes, 2–32 chars. */
export const TEST_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,31}$/;

export interface Question {
  /** Unique ID, e.g. "GEN-MATH-001". SAMPLE questions use "SAMPLE-<TEST>-NNN". */
  id: string;
  /** Which test this question belongs to. */
  test: TestId;
  /** Human-readable ACS area name, e.g. "Mathematics". */
  area: string;
  /** ACS area code, e.g. "AM.I.A", or null when unknown. */
  areaCode: string | null;
  /** The question stem. Plain text, no markdown. */
  stem: string;
  /** EXACTLY 3 answer options, in display order. */
  options: [string, string, string];
  /** Index (0, 1, or 2) of the correct option. */
  correctIndex: 0 | 1 | 2;
  /** Why the correct answer is right. */
  explanation: string;
  /** Handbook citation, e.g. "FAA-H-8083-30, Ch. 2". Must be non-empty. */
  citation: string;
}

export interface ContentManifest {
  version: number;
  counts: Record<string, number> & { total: number };
}

/** A validation failure for one question in one file. */
export interface ContentError {
  file: string;
  questionId: string;
  message: string;
}

/** Longest text we accept in any one field; protects the UI from a broken file. */
const MAX_FIELD = 4000;

function badText(v: unknown): boolean {
  return typeof v !== 'string' || v.trim() === '' || v.length > MAX_FIELD;
}

/**
 * Validate one raw object as a Question for one of `testIds`. Returns a
 * list of problems (empty = valid). Loaders skip invalid questions instead
 * of crashing.
 */
export function validateQuestion(raw: unknown, file: string, testIds: readonly string[]): ContentError[] {
  const errors: ContentError[] = [];
  const id =
    typeof raw === 'object' && raw !== null && 'id' in raw && typeof raw.id === 'string'
      ? raw.id
      : '(unknown id)';
  const fail = (message: string) => errors.push({ file, questionId: id, message });

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    fail('question is not an object');
    return errors;
  }
  const q = raw as Record<string, unknown>;

  if (typeof q.id !== 'string' || q.id.trim() === '' || q.id.length > 80) fail('id must be a short non-empty string');
  if (typeof q.test !== 'string' || !testIds.includes(q.test)) fail(`test must be one of: ${testIds.join(', ')}`);
  if (badText(q.area)) fail('area must be a non-empty string');
  if (q.areaCode !== null && typeof q.areaCode !== 'string') fail('areaCode must be a string or null');
  if (badText(q.stem)) fail('stem must be a non-empty string');
  if (!Array.isArray(q.options) || q.options.length !== 3) {
    fail('options must be an array of exactly 3 strings');
  } else if (q.options.some((o) => badText(o))) {
    fail('every option must be a non-empty string');
  }
  if (q.correctIndex !== 0 && q.correctIndex !== 1 && q.correctIndex !== 2) fail('correctIndex must be 0, 1, or 2');
  if (badText(q.explanation)) fail('explanation must be a non-empty string');
  if (badText(q.citation)) fail('citation must be a non-empty string');
  return errors;
}

/** Validate a test definition from a downloaded manifest. Returns null when it's unusable. */
export function parseTestDef(raw: unknown): TestDef | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const t = raw as Record<string, unknown>;
  if (typeof t.id !== 'string' || !TEST_ID_PATTERN.test(t.id)) return null;
  if (typeof t.label !== 'string' || t.label.trim() === '' || t.label.length > 40) return null;
  const n = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  if (!n(t.examQuestions, 5, 500) || !n(t.examMinutes, 5, 600) || !n(t.passMark, 0.3, 1)) return null;
  return {
    id: t.id,
    label: t.label.trim(),
    examQuestions: Math.round(t.examQuestions as number),
    examMinutes: Math.round(t.examMinutes as number),
    passMark: t.passMark as number,
  };
}

/** True for the clearly-marked sample questions (never real content). */
export function isSampleQuestion(q: Question): boolean {
  return q.id.startsWith('SAMPLE-');
}
