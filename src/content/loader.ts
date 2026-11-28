/**
 * Content loader — reads the local JSON question banks.
 *
 * Offline-first: all content is bundled local JSON, no network.
 *
 *   content/general.json, content/airframe.json, content/powerplant.json
 *     — the real banks. They start EMPTY ([]) and are filled in by the
 *     content agents. When a real bank is empty, the loader falls back to
 *     that test's SAMPLE questions from content/sample-content.json so the
 *     app runs and every screen can be exercised now. Real content replaces
 *     samples automatically: as soon as a bank file has valid questions,
 *     the samples for that test stop loading.
 *
 * Every question is validated (see types.ts). Invalid questions are
 * skipped and reported — a bad row in a content file must never crash
 * the app. `loadContent()` returns the questions plus counts and any
 * errors, so the UI (and the coordinator) can see exactly what loaded.
 *
 * Manifest check: content/manifest.json declares the expected counts.
 * The loader warns (console.warn) when the manifest disagrees with what
 * actually loaded — content agents must keep the manifest in sync.
 */

// Metro bundles JSON with static require() — the files must exist at
// build time. `require` with a variable path is NOT supported, hence
// one explicit require per file.
import manifestData from '../../content/manifest.json';
import generalData from '../../content/general.json';
import airframeData from '../../content/airframe.json';
import powerplantData from '../../content/powerplant.json';
import sampleData from '../../content/sample-content.json';
import {
  isSampleQuestion,
  validateQuestion,
  TEST_IDS,
  type ContentError,
  type ContentManifest,
  type Question,
  type TestId,
} from './types';

export interface LoadedContent {
  /** All valid questions, real + sample fallback, in bank order. */
  questions: Question[];
  /** Questions per test (what actually loaded). */
  counts: Record<TestId, number> & { total: number };
  /** Per-test source: 'real' when the bank file supplied questions, 'sample' otherwise. */
  sources: Record<TestId, 'real' | 'sample'>;
  /** Validation failures (invalid questions were skipped). */
  errors: ContentError[];
  /** The manifest as declared in content/manifest.json. */
  manifest: ContentManifest;
  /** True when any test is still running on sample content. */
  hasSamples: boolean;
}

function asQuestionArray(raw: unknown, file: string, errors: ContentError[]): Question[] {
  if (!Array.isArray(raw)) {
    errors.push({ file, questionId: '(file)', message: 'file root must be a JSON array' });
    return [];
  }
  const out: Question[] = [];
  for (const item of raw) {
    const problems = validateQuestion(item, file);
    if (problems.length > 0) {
      errors.push(...problems);
      continue;
    }
    out.push(item as Question);
  }
  return out;
}

function manifestCounts(manifest: ContentManifest): Record<TestId, number> & { total: number } {
  return {
    general: manifest.counts.general,
    airframe: manifest.counts.airframe,
    powerplant: manifest.counts.powerplant,
    total: manifest.counts.total,
  };
}

let cachedContent: LoadedContent | null = null;

/** Load and validate all banks. Pure and synchronous — safe to call at startup. */
export function loadContent(): LoadedContent {
  if (cachedContent) return cachedContent;
  const errors: ContentError[] = [];
  const manifest = manifestData as ContentManifest;

  const realByTest: Record<TestId, Question[]> = {
    general: asQuestionArray(generalData, 'content/general.json', errors),
    airframe: asQuestionArray(airframeData, 'content/airframe.json', errors),
    powerplant: asQuestionArray(powerplantData, 'content/powerplant.json', errors),
  };
  const samples = asQuestionArray(sampleData, 'content/sample-content.json', errors).filter(
    isSampleQuestion,
  );

  const questions: Question[] = [];
  const sources: Record<TestId, 'real' | 'sample'> = {
    general: 'real',
    airframe: 'real',
    powerplant: 'real',
  };
  for (const test of TEST_IDS) {
    if (realByTest[test].length > 0) {
      questions.push(...realByTest[test]);
    } else {
      sources[test] = 'sample';
      questions.push(...samples.filter((q) => q.test === test));
    }
  }

  const counts: Record<TestId, number> & { total: number } = {
    general: questions.filter((q) => q.test === 'general').length,
    airframe: questions.filter((q) => q.test === 'airframe').length,
    powerplant: questions.filter((q) => q.test === 'powerplant').length,
    total: questions.length,
  };

  // The manifest describes the REAL banks, not the sample fallback, so
  // only compare when a test actually has real content.
  const expected = manifestCounts(manifest);
  for (const test of TEST_IDS) {
    if (sources[test] === 'real' && expected[test] !== counts[test]) {
      console.warn(
        `[content] manifest mismatch for ${test}: manifest says ${expected[test]}, ` +
          `loaded ${counts[test]}. Update content/manifest.json.`,
      );
    }
  }
  if (errors.length > 0) {
    console.warn(`[content] ${errors.length} invalid question(s) skipped:`, errors);
  }

  const loaded: LoadedContent = {
    questions,
    counts,
    sources,
    errors,
    manifest,
    hasSamples: TEST_IDS.some((t) => sources[t] === 'sample'),
  };
  cachedContent = loaded;
  return loaded;
}

/** Questions for one test, in bank order (the order that defines the free-50 gate). */
export function questionsForTest(content: LoadedContent, test: TestId): Question[] {
  return content.questions.filter((q) => q.test === test);
}

/** Distinct ACS areas within one test, in first-appearance order. */
export function areasForTest(content: LoadedContent, test: TestId): string[] {
  const seen = new Set<string>();
  const areas: string[] = [];
  for (const q of questionsForTest(content, test)) {
    if (!seen.has(q.area)) {
      seen.add(q.area);
      areas.push(q.area);
    }
  }
  return areas;
}

/** Questions for one test + area, in bank order. */
export function questionsForArea(
  content: LoadedContent,
  test: TestId,
  area: string,
): Question[] {
  return questionsForTest(content, test).filter((q) => q.area === area);
}

/** Fisher–Yates shuffle (returns a new array; the bank is never mutated). */
export function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
