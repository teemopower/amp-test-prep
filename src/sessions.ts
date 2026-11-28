/**
 * Practice sessions — which questions a session serves, in what order.
 *
 * Every pool is built through playableIds(), the single paywall gate: free
 * users only ever receive the first FREE_QUESTIONS_PER_TEST questions of a
 * test (bank order). Screens never filter on their own.
 */
import {
  areasForTest,
  playableIds,
  questionById,
  questionsForArea,
  questionsForTest,
  shuffle,
  type LoadedContent,
} from './content/loader';
import { FREE_QUESTIONS_PER_TEST, type Question, type TestId } from './content/types';
import { dueMistakes, type MistakeEntry, type QuestionProgress } from './store';

export type SessionSpec =
  | { kind: 'area'; test: TestId; area: string }
  | { kind: 'review'; test?: TestId }
  | { kind: 'allMistakes'; test?: TestId }
  | { kind: 'quick'; test: TestId }
  | { kind: 'ids'; test: TestId; ids: string[]; title: string };

export interface BuiltSession {
  title: string;
  questions: Question[];
  /** Questions that exist for this session but sit behind Full Access. */
  lockedCount: number;
}

const QUICK_SIZE = 10;

function answeredRight(progress: Record<string, QuestionProgress>, id: string): boolean {
  return (progress[id]?.correct ?? 0) > 0;
}

export function buildSession(
  spec: SessionSpec,
  content: LoadedContent,
  progress: Record<string, QuestionProgress>,
  mistakes: Record<string, MistakeEntry>,
  isPro: boolean,
): BuiltSession {
  if (spec.kind === 'area') {
    const all = questionsForArea(content, spec.test, spec.area);
    const allowed = playableIds(content, spec.test, isPro, FREE_QUESTIONS_PER_TEST);
    const playable = all.filter((q) => allowed.has(q.id));
    // Pick up where you left off: questions not yet answered right come first, in bank order.
    const ordered = [...playable.filter((q) => !answeredRight(progress, q.id)), ...playable.filter((q) => answeredRight(progress, q.id))];
    return { title: spec.area, questions: ordered, lockedCount: all.length - playable.length };
  }

  if (spec.kind === 'review') {
    const due = dueMistakes(mistakes)
      .map((id) => questionById(content, id))
      .filter((q): q is Question => !!q && (!spec.test || q.test === spec.test));
    const questions = due.filter((q) => playableIds(content, q.test, isPro, FREE_QUESTIONS_PER_TEST).has(q.id));
    return { title: 'Review mistakes', questions, lockedCount: due.length - questions.length };
  }

  if (spec.kind === 'allMistakes') {
    // Everything on the review list, due or not (for cramming). Due ones first.
    const dueSet = new Set(dueMistakes(mistakes));
    const all = Object.keys(mistakes)
      .map((id) => questionById(content, id))
      .filter((q): q is Question => !!q && (!spec.test || q.test === spec.test));
    const playable = all.filter((q) => playableIds(content, q.test, isPro, FREE_QUESTIONS_PER_TEST).has(q.id));
    const ordered = [...playable.filter((q) => dueSet.has(q.id)), ...shuffle(playable.filter((q) => !dueSet.has(q.id)))];
    return { title: 'All mistakes', questions: ordered, lockedCount: all.length - playable.length };
  }

  if (spec.kind === 'quick') {
    const allowed = playableIds(content, spec.test, isPro, FREE_QUESTIONS_PER_TEST);
    const pool = questionsForTest(content, spec.test).filter((q) => allowed.has(q.id));
    // Weakest areas first: lowest share answered right, then prefer questions not yet right.
    const areaScore = new Map<string, number>();
    for (const area of areasForTest(content, spec.test)) {
      const qs = pool.filter((q) => q.area === area);
      if (qs.length === 0) continue;
      areaScore.set(area, qs.filter((q) => answeredRight(progress, q.id)).length / qs.length);
    }
    const ranked = shuffle(pool).sort((a, b) => {
      const ra = answeredRight(progress, a.id) ? 1 : 0;
      const rb = answeredRight(progress, b.id) ? 1 : 0;
      if (ra !== rb) return ra - rb;
      return (areaScore.get(a.area) ?? 0) - (areaScore.get(b.area) ?? 0);
    });
    return { title: 'Quick 10', questions: ranked.slice(0, QUICK_SIZE), lockedCount: 0 };
  }

  // Gate each question by its own test: a flagged list can span tests.
  const allowedByTest = new Map<string, Set<string>>();
  const allowed = (q: Question) => {
    let set = allowedByTest.get(q.test);
    if (!set) {
      set = playableIds(content, q.test, isPro, FREE_QUESTIONS_PER_TEST);
      allowedByTest.set(q.test, set);
    }
    return set.has(q.id);
  };
  const questions = spec.ids
    .map((id) => questionById(content, id))
    .filter((q): q is Question => !!q && allowed(q));
  return { title: spec.title, questions, lockedCount: spec.ids.length - questions.length };
}
