/**
 * App state — Zustand + AsyncStorage (persisted).
 *
 * READINESS — deliberately honest: readiness(test) is the percentage of the
 * bank answered correctly AT LEAST ONCE. It only climbs on correct answers
 * and never decreases.
 *
 * SPACED REPETITION — a wrong answer puts the question in the mistakes bank,
 * due tomorrow. Each correct re-answer advances the interval 1 → 3 → 7 days,
 * then the question graduates.
 *
 * STREAK / DAILY GOAL — answers are counted per local calendar day.
 *
 * MOCK EXAM RESUME — an exam in progress is saved after every change, so it
 * survives the app closing. Its clock is wall-clock (endsAt), like the real test.
 */
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { TextScale, ThemeMode } from './theme';
import type { TestId } from './content/types';

export interface QuestionProgress {
  seen: number;
  correct: number;
  incorrect: number;
  lastAnsweredAt: string | null;
}

export interface MistakeEntry {
  intervalDays: number;
  /** Local date (YYYY-MM-DD) of the next due review. */
  nextReview: string;
  streak: number;
}

export const REVIEW_INTERVALS = [1, 3, 7] as const;
export const DAILY_GOAL_CHOICES = [10, 20, 30, 50] as const;

export interface Settings {
  theme: ThemeMode;
  textScale: TextScale;
  /** Test shown on Today and pre-selected in Study / Exam. */
  selectedTest: TestId;
  /** Planned test date (YYYY-MM-DD) or null. */
  examDate: string | null;
  dailyGoal: number;
}

export interface LastSession {
  test: TestId;
  area: string;
}

export interface ExamInProgress {
  test: TestId;
  ids: string[];
  answers: Record<string, number>;
  flagged: string[];
  index: number;
  /** Epoch ms when time runs out. */
  endsAt: number;
  startedAt: number;
}

interface AppState {
  progress: Record<string, QuestionProgress>;
  mistakes: Record<string, MistakeEntry>;
  flaggedIds: string[];
  settings: Settings;
  /** Answers per local day, for streak and daily goal. */
  dailyLog: Record<string, number>;
  lastSession: LastSession | null;
  examInProgress: ExamInProgress | null;
  /** Mirrors the RevenueCat entitlement (see payments.ts); RevenueCat stays the source of truth. */
  isPro: boolean;
  /** Full Access unlocked with the review code (Android only: Play reviewers can't make purchases). */
  codeUnlocked: boolean;

  recordAnswer: (questionId: string, correct: boolean) => void;
  toggleFlag: (questionId: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setLastSession: (s: LastSession) => void;
  setExam: (exam: ExamInProgress | null) => void;
  patchExam: (patch: Partial<ExamInProgress>) => void;
  setPro: (isPro: boolean) => void;
  unlockWithCode: () => void;
  resetProgress: () => void;
}

/** Local calendar date, YYYY-MM-DD. */
export function localDate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  textScale: 1,
  selectedTest: 'general',
  examDate: null,
  dailyGoal: 20,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      progress: {},
      mistakes: {},
      flaggedIds: [],
      settings: DEFAULT_SETTINGS,
      dailyLog: {},
      lastSession: null,
      examInProgress: null,
      isPro: false,
      codeUnlocked: false,

      recordAnswer: (questionId, correct) => {
        const now = new Date();
        const prev = get().progress[questionId] ?? { seen: 0, correct: 0, incorrect: 0, lastAnsweredAt: null };
        const next: QuestionProgress = {
          seen: prev.seen + 1,
          correct: prev.correct + (correct ? 1 : 0),
          incorrect: prev.incorrect + (correct ? 0 : 1),
          lastAnsweredAt: now.toISOString(),
        };

        const mistakes = { ...get().mistakes };
        if (!correct) {
          mistakes[questionId] = {
            intervalDays: REVIEW_INTERVALS[0],
            nextReview: localDate(addDays(now, REVIEW_INTERVALS[0])),
            streak: 0,
          };
        } else if (mistakes[questionId] && mistakes[questionId].nextReview <= localDate(now)) {
          // Only a review on or after its due date moves it along; an early right answer
          // (e.g. cramming with "Practice all mistakes") leaves the schedule as it was.
          const entry = mistakes[questionId];
          const nextStreak = entry.streak + 1;
          if (nextStreak >= REVIEW_INTERVALS.length) {
            delete mistakes[questionId];
          } else {
            const interval = REVIEW_INTERVALS[nextStreak];
            mistakes[questionId] = {
              intervalDays: interval,
              nextReview: localDate(addDays(now, interval)),
              streak: nextStreak,
            };
          }
        }

        const today = localDate(now);
        const dailyLog = { ...get().dailyLog, [today]: (get().dailyLog[today] ?? 0) + 1 };
        set({ progress: { ...get().progress, [questionId]: next }, mistakes, dailyLog });
      },

      toggleFlag: (questionId) => {
        const flagged = get().flaggedIds;
        set({
          flaggedIds: flagged.includes(questionId)
            ? flagged.filter((id) => id !== questionId)
            : [...flagged, questionId],
        });
      },

      updateSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),
      setLastSession: (s) => set({ lastSession: s }),
      setExam: (exam) => set({ examInProgress: exam }),
      patchExam: (patch) => {
        const exam = get().examInProgress;
        if (exam) set({ examInProgress: { ...exam, ...patch } });
      },
      // A store refresh must not take away a code unlock.
      setPro: (isPro) => set({ isPro: isPro || (Platform.OS === 'android' && get().codeUnlocked) }),
      unlockWithCode: () => {
        if (Platform.OS !== 'android') return; // App Store: purchases only
        set({ codeUnlocked: true, isPro: true });
      },
      resetProgress: () => set({ progress: {}, mistakes: {}, dailyLog: {}, lastSession: null }),
    }),
    {
      name: 'amp-test-prep-store-v1',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        progress: state.progress,
        mistakes: state.mistakes,
        flaggedIds: state.flaggedIds,
        settings: state.settings,
        dailyLog: state.dailyLog,
        lastSession: state.lastSession,
        examInProgress: state.examInProgress,
        isPro: state.isPro,
        codeUnlocked: state.codeUnlocked,
      }),
      // v1 stored settings as { theme, timedMode }: keep the theme, fill the new fields.
      migrate: (persisted) => persisted as AppState,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        return {
          ...current,
          ...p,
          settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) },
          dailyLog: p.dailyLog ?? {},
        };
      },
    },
  ),
);

/** Mistakes due for review today (or overdue), oldest first. */
export function dueMistakes(mistakes: Record<string, MistakeEntry>, today: Date = new Date()): string[] {
  const todayStr = localDate(today);
  return Object.entries(mistakes)
    .filter(([, entry]) => entry.nextReview <= todayStr)
    .sort((a, b) => a[1].nextReview.localeCompare(b[1].nextReview))
    .map(([id]) => id);
}

/** % of the given questions answered correctly at least once. Never decreases. */
export function readinessForTest(progress: Record<string, QuestionProgress>, questionIds: string[]): number {
  if (questionIds.length === 0) return 0;
  const correctCount = questionIds.filter((id) => (progress[id]?.correct ?? 0) > 0).length;
  return Math.round((correctCount / questionIds.length) * 100);
}

export function correctOnceCount(progress: Record<string, QuestionProgress>, questionIds: string[]): number {
  return questionIds.filter((id) => (progress[id]?.correct ?? 0) > 0).length;
}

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

/** Consecutive days with at least one answer, ending today (or yesterday if nothing yet today). */
export function streakDays(dailyLog: Record<string, number>, today: Date = new Date()): number {
  let day = new Date(today);
  if (!dailyLog[localDate(day)]) day = addDays(day, -1);
  let n = 0;
  while ((dailyLog[localDate(day)] ?? 0) > 0) {
    n += 1;
    day = addDays(day, -1);
  }
  return n;
}

/** Whole days from today until the exam date (0 = today), or null when unset or past. */
export function daysUntil(examDate: string | null, today: Date = new Date()): number | null {
  if (!examDate) return null;
  const [y, m, d] = examDate.split('-').map(Number);
  if (!y || !m || !d) return null;
  const target = new Date(y, m - 1, d);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((target.getTime() - start.getTime()) / 86_400_000);
  return days >= 0 ? days : null;
}
