/**
 * Content loader — builds the live question bank.
 *
 * Offline-first: the three FAA writtens ship as bundled JSON and are always
 * available. A newer bank downloaded from the content site (see remote.ts)
 * can replace a test's questions or add whole new tests; it is validated
 * question by question and cached on the phone, so it also works offline.
 *
 * The live bank sits in a small Zustand store (`useContentStore`) so screens
 * re-render when a download lands. `loadContent()` returns the current bank
 * for code outside React.
 *
 * FREE GATE: the first FREE_QUESTIONS_PER_TEST questions of each test, in bank
 * order, are free. Remote banks must keep existing questions in the same
 * order and append new ones, so the free set never shifts under a user.
 */
import { create } from 'zustand';
import manifestData from '../../content/manifest.json';
import generalData from '../../content/general.json';
import airframeData from '../../content/airframe.json';
import powerplantData from '../../content/powerplant.json';
import sampleData from '../../content/sample-content.json';
import {
  BUILTIN_TESTS,
  isSampleQuestion,
  parseTestDef,
  validateQuestion,
  type ContentError,
  type ContentManifest,
  type Question,
  type TestDef,
  type TestId,
} from './types';

export interface LoadedContent {
  /** Tests in display order. */
  tests: TestDef[];
  /** All valid questions, grouped by test, each test in bank order. */
  questions: Question[];
  /** Questions per test id, plus total. */
  counts: Record<TestId, number> & { total: number };
  /** Per-test source: bundled bank, downloaded bank, or sample fallback. */
  sources: Record<TestId, 'bundled' | 'remote' | 'sample'>;
  errors: ContentError[];
  /** Content version: bundled manifest version, or the downloaded one when newer. */
  version: number;
  hasSamples: boolean;
}

/** A downloaded bank that passed validation, as cached by remote.ts. */
export interface RemoteBank {
  version: number;
  tests: TestDef[];
  /** Questions per test id. Validated on download and again in buildContent. */
  banks: Record<TestId, Question[]>;
}

export function asQuestionArray(
  raw: unknown,
  file: string,
  testIds: readonly string[],
  errors: ContentError[],
): Question[] {
  if (!Array.isArray(raw)) {
    errors.push({ file, questionId: '(file)', message: 'file root must be a JSON array' });
    return [];
  }
  const out: Question[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const problems = validateQuestion(item, file, testIds);
    if (problems.length > 0) {
      errors.push(...problems);
      continue;
    }
    const q = item as Question;
    if (seen.has(q.id)) {
      errors.push({ file, questionId: q.id, message: 'duplicate id' });
      continue;
    }
    seen.add(q.id);
    out.push(q);
  }
  return out;
}

const BUILTIN_IDS = BUILTIN_TESTS.map((t) => t.id);

/** The bundled banks, validated once. */
function bundled(): { banks: Record<TestId, Question[]>; samples: Question[]; errors: ContentError[] } {
  const errors: ContentError[] = [];
  const banks: Record<TestId, Question[]> = {
    general: asQuestionArray(generalData, 'content/general.json', BUILTIN_IDS, errors),
    airframe: asQuestionArray(airframeData, 'content/airframe.json', BUILTIN_IDS, errors),
    powerplant: asQuestionArray(powerplantData, 'content/powerplant.json', BUILTIN_IDS, errors),
  };
  const samples = asQuestionArray(sampleData, 'content/sample-content.json', BUILTIN_IDS, errors).filter(
    isSampleQuestion,
  );
  return { banks, samples, errors };
}

let bundledCache: ReturnType<typeof bundled> | null = null;

/** Build the live bank from bundled content plus an optional downloaded bank. */
export function buildContent(remote: RemoteBank | null): LoadedContent {
  bundledCache ??= bundled();
  const base = bundledCache;
  const manifest = manifestData as ContentManifest;
  const errors = [...base.errors];

  // Re-check everything from a downloaded bank: the cached copy is read back from disk.
  const remoteTests = (remote?.tests ?? []).map((t) => parseTestDef(t)).filter((t): t is TestDef => t !== null);

  // Tests: built-ins first (a remote entry may retune their exam settings), then new remote tests.
  const tests: TestDef[] = BUILTIN_TESTS.map((t) => remoteTests.find((r) => r.id === t.id) ?? t);
  for (const t of remoteTests) {
    if (!tests.some((x) => x.id === t.id)) tests.push(t);
  }
  const testIds = tests.map((t) => t.id);

  const questions: Question[] = [];
  const sources: Record<TestId, 'bundled' | 'remote' | 'sample'> = {};
  const counts = { total: 0 } as Record<TestId, number> & { total: number };
  for (const t of tests) {
    const rawRemote = remote?.banks[t.id];
    const remoteBank = rawRemote
      ? asQuestionArray(rawRemote, `remote:${t.id}`, testIds, errors).filter((q) => q.test === t.id)
      : undefined;
    const own = base.banks[t.id] ?? [];
    let bank: Question[];
    if (remoteBank && remoteBank.length >= own.length) {
      bank = remoteBank;
      sources[t.id] = 'remote';
    } else if (own.length > 0) {
      bank = own;
      sources[t.id] = 'bundled';
    } else {
      bank = base.samples.filter((q) => q.test === t.id);
      sources[t.id] = 'sample';
    }
    questions.push(...bank);
    counts[t.id] = bank.length;
    counts.total += bank.length;
  }

  // Hide tests that ended up with nothing to show.
  const liveTests = tests.filter((t) => counts[t.id] > 0);
  const version = Math.max(manifest.version, remote?.version ?? 0);
  if (errors.length > 0) console.warn(`[content] ${errors.length} invalid question(s) skipped`);
  return {
    tests: liveTests,
    questions,
    counts,
    sources,
    errors,
    version,
    hasSamples: liveTests.some((t) => sources[t.id] === 'sample'),
  };
}

interface ContentState {
  content: LoadedContent;
  setRemote: (remote: RemoteBank | null) => void;
}

export const useContentStore = create<ContentState>((set) => ({
  content: buildContent(null),
  setRemote: (remote) => set({ content: buildContent(remote) }),
}));

/** Current live bank, for code outside React. Screens should use useContent(). */
export function loadContent(): LoadedContent {
  return useContentStore.getState().content;
}

/** Live bank hook: re-renders when a downloaded update lands. */
export function useContent(): LoadedContent {
  return useContentStore((s) => s.content);
}

export function testById(content: LoadedContent, id: TestId): TestDef | undefined {
  return content.tests.find((t) => t.id === id);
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
export function questionsForArea(content: LoadedContent, test: TestId, area: string): Question[] {
  return questionsForTest(content, test).filter((q) => q.area === area);
}

/**
 * The questions a user may play in one test: everything with Full Access,
 * otherwise only the first FREE_QUESTIONS_PER_TEST in bank order. This is THE
 * paywall gate — every session and exam pool is built through it.
 */
export function playableIds(content: LoadedContent, test: TestId, isPro: boolean, freeCount: number): Set<string> {
  const bank = questionsForTest(content, test);
  return new Set((isPro ? bank : bank.slice(0, freeCount)).map((q) => q.id));
}

export function questionById(content: LoadedContent, id: string): Question | undefined {
  return content.questions.find((q) => q.id === id);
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
