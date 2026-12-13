/**
 * Everything the app remembers about the learner, and the rules for
 * changing it: the review schedule, XP, and the forgiving streak.
 *
 * These are plain functions with no screen or storage code, so they can be
 * tested on their own (see progress.test.ts).
 */

/** How a practice question went. Anything other than 'clean' comes back in review. */
export type Outcome = 'clean' | 'assisted' | 'guessed' | 'missed';

/** Days until an item returns, for boxes 1 to 5. */
export const BOX_DAYS = [1, 3, 7, 14, 30] as const;
export const MAX_REVIEW_SESSION = 10;
export const MAX_REST_DAYS = 2;
export const ACTIVE_DAYS_PER_REST_DAY = 5;

export const XP = { lesson: 10, cleanAnswer: 5, reviewSession: 10, retired: 5 } as const;

export interface ReviewItem {
  /** "lessonId/questionId" */
  key: string;
  box: number; // 1 to 5
  due: string; // YYYY-MM-DD
  /** How many times a version of this question has been shown outside the lesson itself. Picks the next variant. */
  seen: number;
  retired: boolean;
  /** Why it is in review. 'held' means the lesson saved this question for review on purpose. */
  reason: Exclude<Outcome, 'clean'> | 'held';
  /** When this item last changed (date and time). Combining two devices keeps the newer copy. */
  at?: string;
}

export interface Streak {
  current: number;
  best: number;
  restDays: number;
  lastActive: string | null;
  /** Active days counted toward the next rest day. */
  towardRest: number;
  totalDays: number;
}

export interface NotebookEntry {
  at: string;
  lessonId: string;
  where: string;
  note: string;
}

export interface Settings {
  /** Which explanation level opens by default. */
  defaultDepth: 'standard' | 'simpler';
  /** Light or dark colors, or "system" to follow the device. */
  theme: 'system' | 'light' | 'dark';
}

export interface Progress {
  version: 1;
  xp: number;
  lessons: Record<string, { completedOn: string; times: number }>;
  review: Record<string, ReviewItem>;
  streak: Streak;
  /** How often each misunderstanding has tripped the learner. Used later for "myth-buster" screens. */
  misconceptions: Record<string, number>;
  notebook: NotebookEntry[];
  settings: Settings;

  // The rest is bookkeeping for combining progress from two devices (see merge.ts).
  /** XP earned on each device. `xp` is always the total of these. */
  xpParts?: Record<string, number>;
  /** Every day the learner was active, oldest first. Lets the streak be worked out afresh when two devices are combined. */
  activeDays?: string[];
  /** When the notebook was last cleared. Notes older than this stay gone. */
  notebookClearedAt?: string;
}

export function emptyStreak(): Streak {
  return { current: 0, best: 0, restDays: MAX_REST_DAYS, lastActive: null, towardRest: 0, totalDays: 0 };
}

export function emptyProgress(): Progress {
  return {
    version: 1,
    xp: 0,
    lessons: {},
    review: {},
    streak: emptyStreak(),
    misconceptions: {},
    notebook: [],
    settings: { defaultDepth: 'standard', theme: 'system' },
  };
}

// ---------- Dates (plain calendar days, in the learner's own time zone) ----------

export function toDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** Whole days from `from` to `to`. Negative if `to` is earlier. */
export function dayDiff(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}

export function addDays(day: string, n: number): string {
  const date = new Date((dayNumber(day) + n) * 86_400_000);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

// ---------- Streak ----------

/** Count today as an active day. Missed days are covered by rest days where possible. */
export function recordActivity(s: Streak, day: string): Streak {
  if (s.lastActive === day) return s;

  let current: number;
  let restDays = s.restDays;

  if (s.lastActive === null) {
    current = 1;
  } else {
    const missed = dayDiff(s.lastActive, day) - 1;
    if (missed <= 0) {
      current = s.current + 1;
    } else if (missed <= restDays) {
      restDays -= missed; // rest days spent automatically; the streak carries on
      current = s.current + 1;
    } else {
      current = 1; // a fresh start; best streak and total days are untouched
    }
  }

  let towardRest = s.towardRest + 1;
  if (towardRest >= ACTIVE_DAYS_PER_REST_DAY) {
    towardRest = 0;
    restDays = Math.min(MAX_REST_DAYS, restDays + 1);
  }

  return { current, best: Math.max(s.best, current), restDays, lastActive: day, towardRest, totalDays: s.totalDays + 1 };
}

export interface StreakView {
  /** The streak as it stands today (0 if it has lapsed). */
  current: number;
  doneToday: boolean;
  /** Rest days still unspent, after covering any days already missed. */
  restDaysLeft: number;
  /** Days currently being covered by rest days. */
  resting: number;
}

/** What to show for the streak today, without changing anything. */
export function viewStreak(s: Streak, day: string): StreakView {
  if (s.lastActive === null) return { current: 0, doneToday: false, restDaysLeft: s.restDays, resting: 0 };
  const missed = Math.max(0, dayDiff(s.lastActive, day) - 1);
  if (missed > s.restDays) return { current: 0, doneToday: false, restDaysLeft: s.restDays, resting: 0 };
  return { current: s.current, doneToday: s.lastActive === day, restDaysLeft: s.restDays - missed, resting: missed };
}

// ---------- Review ----------

export function reviewKey(lessonId: string, questionId: string): string {
  return `${lessonId}/${questionId}`;
}

/** Items due today or earlier, oldest first, capped so a backlog never becomes a wall. */
export function dueItems(p: Progress, day: string, cap = MAX_REVIEW_SESSION): ReviewItem[] {
  return Object.values(p.review)
    .filter((item) => !item.retired && dayDiff(item.due, day) >= 0)
    .sort((a, b) => dayDiff(b.due, a.due) || a.key.localeCompare(b.key))
    .slice(0, cap);
}

export function countDue(p: Progress, day: string): number {
  return Object.values(p.review).filter((item) => !item.retired && dayDiff(item.due, day) >= 0).length;
}

export interface QuestionResult {
  questionId: string;
  outcome: Outcome;
  /** Tag of the misunderstanding behind a wrong answer, if the lesson named one. */
  misconception?: string;
  /** Whether a variant was already shown as a "second look" in the lesson. */
  secondLook: boolean;
}

/** Finish a lesson: schedule reviews, add XP, count the day. Returns the new progress and the XP earned. */
export function completeLesson(
  p: Progress,
  lessonId: string,
  results: QuestionResult[],
  day: string,
  /** Questions the lesson held back for review, with how many variants each has. */
  held: { questionId: string; variantCount: number }[] = [],
): { progress: Progress; earned: number } {
  const review = { ...p.review };
  const misconceptions = { ...p.misconceptions };
  let earned = XP.lesson;

  for (const h of held) {
    const key = reviewKey(lessonId, h.questionId);
    // Only the first time through; repeating a lesson does not reset a question already in review.
    // `seen` starts past the variants so the original wording is shown first.
    if (!review[key]) review[key] = { key, box: 1, due: addDays(day, BOX_DAYS[0]), seen: h.variantCount, retired: false, reason: 'held' };
  }

  for (const r of results) {
    if (r.misconception) misconceptions[r.misconception] = (misconceptions[r.misconception] ?? 0) + 1;
    if (r.outcome === 'clean') {
      earned += XP.cleanAnswer;
      continue;
    }
    const key = reviewKey(lessonId, r.questionId);
    review[key] = { key, box: 1, due: addDays(day, BOX_DAYS[0]), seen: r.secondLook ? 1 : 0, retired: false, reason: r.outcome };
  }

  const previous = p.lessons[lessonId];
  return {
    earned,
    progress: {
      ...p,
      xp: p.xp + earned,
      review,
      misconceptions,
      lessons: { ...p.lessons, [lessonId]: { completedOn: day, times: (previous?.times ?? 0) + 1 } },
      streak: recordActivity(p.streak, day),
    },
  };
}

/** Record one review answer: right moves the item up a box, wrong sends it back to box 1. */
export function answerReview(p: Progress, key: string, correct: boolean, day: string, misconception?: string): Progress {
  const item = p.review[key];
  if (!item) return p;

  let next: ReviewItem;
  let xp = p.xp;
  if (!correct) {
    next = { ...item, box: 1, due: addDays(day, BOX_DAYS[0]), seen: item.seen + 1 };
  } else if (item.box >= BOX_DAYS.length) {
    next = { ...item, retired: true, seen: item.seen + 1 };
    xp += XP.retired;
  } else {
    const box = item.box + 1;
    next = { ...item, box, due: addDays(day, BOX_DAYS[box - 1]), seen: item.seen + 1 };
  }

  const misconceptions = { ...p.misconceptions };
  if (!correct && misconception) misconceptions[misconception] = (misconceptions[misconception] ?? 0) + 1;

  return { ...p, xp, misconceptions, review: { ...p.review, [key]: next } };
}

/** Finish a review session: XP and an active day. */
export function completeReviewSession(p: Progress, day: string): Progress {
  return { ...p, xp: p.xp + XP.reviewSession, streak: recordActivity(p.streak, day) };
}

/** Which version of a question to show: variants first, then the original, round and round. */
export function pickVariant<T>(original: T, variants: T[], seen: number): T {
  const pool = [...variants, original];
  return pool[seen % pool.length];
}
