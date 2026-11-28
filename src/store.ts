/**
 * App state — Zustand + AsyncStorage (persisted).
 *
 * Per-question progress (seen / correct / incorrect), a mistakes bank
 * with simple spaced repetition, per-test readiness, settings (theme,
 * timed mode), purchase state, and flagged question IDs.
 *
 * READINESS — deliberately honest: readiness(test) is the percentage of
 * the bank the user has answered correctly AT LEAST ONCE. It only climbs
 * on correct answers and never decreases — a wrong answer simply doesn't
 * move it. It never flatters: 100% means every question in the bank has
 * been answered correctly at least once.
 *
 * SPACED REPETITION — a wrong answer puts the question in the mistakes
 * bank with next review tomorrow. Each correct re-answer advances the
 * interval: 1 day → 3 days → 7 days (then it stays at 7 days and the
 * question leaves the due queue until it comes due again).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemeMode } from './theme';

export interface QuestionProgress {
  seen: number;
  correct: number;
  incorrect: number;
  lastAnsweredAt: string | null;
}

export interface MistakeEntry {
  /** Days until the next review after the last correct re-answer. */
  intervalDays: number;
  /** ISO date string of the next due review. */
  nextReview: string;
  /** Consecutive correct re-answers. */
  streak: number;
}

/** Spaced-repetition intervals in days: wrong → 1, then 3, then 7. */
export const REVIEW_INTERVALS = [1, 3, 7] as const;

export interface Settings {
  theme: ThemeMode;
  timedMode: boolean;
}

interface AppState {
  /** Progress keyed by question ID. */
  progress: Record<string, QuestionProgress>;
  /** Mistakes bank keyed by question ID. */
  mistakes: Record<string, MistakeEntry>;
  /** Question IDs the user flagged for review (see QuestionCard). */
  flaggedIds: string[];
  settings: Settings;
  /** True once the user owns the full-access entitlement. Stubbed false until payments are wired. */
  isPro: boolean;

  recordAnswer: (questionId: string, correct: boolean) => void;
  toggleFlag: (questionId: string) => void;
  setTheme: (theme: ThemeMode) => void;
  setTimedMode: (timed: boolean) => void;
  setPro: (isPro: boolean) => void;
  resetProgress: () => void;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      progress: {},
      mistakes: {},
      flaggedIds: [],
      settings: { theme: 'light', timedMode: false },
      isPro: false,

      recordAnswer: (questionId, correct) => {
        const now = new Date();
        const prev = get().progress[questionId] ?? {
          seen: 0,
          correct: 0,
          incorrect: 0,
          lastAnsweredAt: null,
        };
        const next: QuestionProgress = {
          seen: prev.seen + 1,
          correct: prev.correct + (correct ? 1 : 0),
          incorrect: prev.incorrect + (correct ? 0 : 1),
          lastAnsweredAt: now.toISOString(),
        };

        const mistakes = { ...get().mistakes };
        if (!correct) {
          // Wrong: (re)enter the mistakes bank, due tomorrow, streak reset.
          mistakes[questionId] = {
            intervalDays: REVIEW_INTERVALS[0],
            nextReview: isoDate(addDays(now, REVIEW_INTERVALS[0])),
            streak: 0,
          };
        } else if (mistakes[questionId]) {
          // Correct re-answer: advance the interval, or graduate the question.
          const entry = mistakes[questionId];
          const nextStreak = entry.streak + 1;
          if (nextStreak >= REVIEW_INTERVALS.length) {
            delete mistakes[questionId];
          } else {
            const interval = REVIEW_INTERVALS[nextStreak];
            mistakes[questionId] = {
              intervalDays: interval,
              nextReview: isoDate(addDays(now, interval)),
              streak: nextStreak,
            };
          }
        }

        set({ progress: { ...get().progress, [questionId]: next }, mistakes });
      },

      toggleFlag: (questionId) => {
        const flagged = get().flaggedIds;
        set({
          flaggedIds: flagged.includes(questionId)
            ? flagged.filter((id) => id !== questionId)
            : [...flagged, questionId],
        });
      },

      setTheme: (theme) => set({ settings: { ...get().settings, theme } }),
      setTimedMode: (timed) => set({ settings: { ...get().settings, timedMode: timed } }),
      setPro: (isPro) => set({ isPro }),
      resetProgress: () => set({ progress: {}, mistakes: {} }),
    }),
    {
      name: 'amp-test-prep-store-v1',
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist data — actions are functions and must not be stored.
      partialize: (state) => ({
        progress: state.progress,
        mistakes: state.mistakes,
        flaggedIds: state.flaggedIds,
        settings: state.settings,
        isPro: state.isPro,
      }),
    },
  ),
);

/** Mistakes due for review today (or overdue), oldest first. */
export function dueMistakes(
  mistakes: Record<string, MistakeEntry>,
  today: Date = new Date(),
): string[] {
  const todayStr = isoDate(today);
  return Object.entries(mistakes)
    .filter(([, entry]) => entry.nextReview <= todayStr)
    .sort((a, b) => a[1].nextReview.localeCompare(b[1].nextReview))
    .map(([id]) => id);
}

/**
 * Readiness for one test: % of the bank answered correctly at least once.
 * Only climbs on correct answers; never decreases; never flatters.
 */
export function readinessForTest(
  progress: Record<string, QuestionProgress>,
  questionIds: string[],
): number {
  if (questionIds.length === 0) return 0;
  const correctCount = questionIds.filter((id) => (progress[id]?.correct ?? 0) > 0).length;
  return Math.round((correctCount / questionIds.length) * 100);
}

/** Per-area accuracy: { answered, correct } for the given question IDs. */
export function accuracyForQuestions(
  progress: Record<string, QuestionProgress>,
  questionIds: string[],
): { answered: number; correct: number; accuracy: number | null } {
  let answered = 0;
  let correct = 0;
  for (const id of questionIds) {
    const p = progress[id];
    if (p && p.seen > 0) {
      answered += p.seen;
      correct += p.correct;
    }
  }
  return { answered, correct, accuracy: answered > 0 ? correct / answered : null };
}
