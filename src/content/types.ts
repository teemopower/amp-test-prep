/**
 * Content schema — THE contract every content agent must follow.
 *
 * A question is one FAA A&P mechanic test item, grounded in a public-domain
 * FAA handbook (FAA-H-8083-30, FAA-H-8083-31, FAA-H-8083-32, or the
 * Airman Certification Standards). Content is AI-drafted against the
 * handbooks and spot-checked — it has NOT been reviewed by a certificated
 * A&P mechanic. A mechanic review is recommended before launch.
 *
 * Files:
 *   content/manifest.json            { version, counts: { general, airframe, powerplant, total } }
 *   content/general.json            Question[] for the General test
 *   content/airframe.json           Question[] for the Airframe test
 *   content/powerplant.json         Question[] for the Powerplant test
 *   content/sample-content.json     SAMPLE questions used only when a real
 *                                     bank file is empty (see loader.ts)
 *
 * Target bank size: ~2,500 questions total across the three tests,
 * spread over the 40 ACS areas.
 */

/** One of the three FAA mechanic tests. */
export type TestId = 'general' | 'airframe' | 'powerplant';

export const TEST_IDS: TestId[] = ['general', 'airframe', 'powerplant'];

export const TEST_LABELS: Record<TestId, string> = {
  general: 'General',
  airframe: 'Airframe',
  powerplant: 'Powerplant',
};

/** Real FAA mock-exam conditions per test. */
export const MOCK_EXAM_CONFIG: Record<TestId, { questions: number; minutes: number }> = {
  general: { questions: 60, minutes: 120 },
  airframe: { questions: 100, minutes: 120 },
  powerplant: { questions: 100, minutes: 120 },
};

/** Pass mark for mock exams (70%). */
export const MOCK_EXAM_PASS_MARK = 0.7;

/** First N questions per test are free; the rest require Pro. */
export const FREE_QUESTIONS_PER_TEST = 50;

export interface Question {
  /** Unique ID, e.g. "GEN-MATH-001". SAMPLE questions use "SAMPLE-<TEST>-NNN". */
  id: string;
  /** Which FAA test this question belongs to. */
  test: TestId;
  /** Human-readable ACS area name, e.g. "Mathematics". */
  area: string;
  /**
   * ACS area code, e.g. "AM.I.A", or null when the area has no ACS code.
   * Keep null (not "") when unknown.
   */
  areaCode: string | null;
  /** The question stem. Plain text, no markdown. */
  stem: string;
  /**
   * EXACTLY 3 answer options, in display order. The correct answer's
   * position is given by correctIndex — do NOT always put the correct
   * answer first; distribute correct positions roughly evenly.
   */
  options: [string, string, string];
  /** Index (0, 1, or 2) of the correct option in `options`. */
  correctIndex: 0 | 1 | 2;
  /** Why the correct answer is right (and, where useful, why the others are wrong). */
  explanation: string;
  /** Handbook citation, e.g. "FAA-H-8083-30, Ch. 2". Must be non-empty. */
  citation: string;
}

export interface ContentManifest {
  version: number;
  counts: {
    general: number;
    airframe: number;
    powerplant: number;
    total: number;
  };
}

/** A validation failure for one question in one file. */
export interface ContentError {
  file: string;
  questionId: string;
  message: string;
}

/**
 * Validate one raw object as a Question. Returns a list of problems
 * (empty = valid). The loader rejects invalid questions instead of
 * crashing the app.
 */
export function validateQuestion(raw: unknown, file: string): ContentError[] {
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

  if (typeof q.id !== 'string' || q.id.trim() === '') fail('id must be a non-empty string');
  if (q.test !== 'general' && q.test !== 'airframe' && q.test !== 'powerplant') {
    fail('test must be "general", "airframe", or "powerplant"');
  }
  if (typeof q.area !== 'string' || q.area.trim() === '') fail('area must be a non-empty string');
  if (q.areaCode !== null && typeof q.areaCode !== 'string') {
    fail('areaCode must be a string or null');
  }
  if (typeof q.stem !== 'string' || q.stem.trim() === '') fail('stem must be a non-empty string');
  if (!Array.isArray(q.options) || q.options.length !== 3) {
    fail('options must be an array of exactly 3 strings');
  } else if (q.options.some((o) => typeof o !== 'string' || o.trim() === '')) {
    fail('every option must be a non-empty string');
  }
  if (q.correctIndex !== 0 && q.correctIndex !== 1 && q.correctIndex !== 2) {
    fail('correctIndex must be 0, 1, or 2');
  }
  if (typeof q.explanation !== 'string' || q.explanation.trim() === '') {
    fail('explanation must be a non-empty string');
  }
  if (typeof q.citation !== 'string' || q.citation.trim() === '') {
    fail('citation must be a non-empty string');
  }
  return errors;
}

/** True for the clearly-marked sample questions (never real content). */
export function isSampleQuestion(q: Question): boolean {
  return q.id.startsWith('SAMPLE-');
}
