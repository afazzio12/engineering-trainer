/**
 * The rules for combining progress from two devices.
 *
 * Progress lives on each device separately. Say you finish a lesson on your
 * phone, and answer some review questions on your Mac. Neither copy is "the
 * right one": each has something the other lacks. When you send one device's
 * progress to the other, `merge` builds one copy with everything from both. It
 * gives the same answer whichever device does the combining, and combining the
 * same file twice changes nothing.
 *
 *   XP               added up per device, so nothing is lost or counted twice
 *   Lessons          done on either device counts as done
 *   Review questions the copy that changed most recently wins, question by question
 *   Streak           worked out afresh from every day you were active on either device
 *   Notebook         notes from both devices
 *   Settings         NOT combined: dark mode and explanation level stay per device
 *
 * These are plain functions with no screen or storage code, so they can be
 * tested on their own (see merge.test.ts).
 */
import { emptyStreak, recordActivity, type NotebookEntry, type Progress, type ReviewItem, type Streak } from './progress';

const sum = (parts: Record<string, number>) => Object.values(parts).reduce((a, b) => a + b, 0);

/** XP per device. Progress saved before this bookkeeping existed has one lump, which is kept under a fixed name. */
function xpPartsOf(p: Progress): Record<string, number> {
  if (p.xpParts) return p.xpParts;
  return p.xp > 0 ? { earlier: p.xp } : {};
}

// ---------- Marking changes as they happen ----------

/**
 * Call this on every change the learner makes. It notes the details `merge`
 * needs later: which device earned the XP, and when each review item changed.
 */
export function stamp(previous: Progress, next: Progress, device: string, now: string): Progress {
  let out = next;

  // XP: put whatever was just earned on this device's own counter. XP from before this bookkeeping
  // existed has no counter yet, so it all lands on this device's: two devices used separately add up.
  const parts = { ...(next.xpParts ?? {}) };
  const gained = next.xp - sum(parts);
  if (gained > 0) parts[device] = (parts[device] ?? 0) + gained;
  if (gained < 0) {
    // The total went down, which only a hand-edited file could cause. Start the count again.
    for (const key of Object.keys(parts)) delete parts[key];
    if (next.xp > 0) parts[device] = next.xp;
  }
  if (gained !== 0 || !next.xpParts) out = { ...out, xpParts: parts };

  // Review items: note the time on each one that just changed.
  let review: Record<string, ReviewItem> | undefined;
  for (const [key, item] of Object.entries(next.review)) {
    if (previous.review[key] === item) continue;
    review ??= { ...next.review };
    review[key] = { ...item, at: now };
  }
  if (review) out = { ...out, review };

  // Notebook: remember when it was cleared, so another device doesn't bring the old notes back.
  if (previous.notebook.length > 0 && next.notebook.length === 0) out = { ...out, notebookClearedAt: now };

  // Streak: keep the list of active days up to date.
  const days = next.activeDays ?? knownDays(next.streak);
  const today = next.streak.lastActive;
  if (days && today && !days.includes(today)) out = { ...out, activeDays: [...days, today].sort() };
  else if (days && !next.activeDays) out = { ...out, activeDays: days };

  return out;
}

/** For progress saved before active days were listed: the list, if it can be known for certain. */
function knownDays(s: Streak): string[] | undefined {
  if (s.totalDays === 0) return [];
  if (s.totalDays === 1 && s.lastActive) return [s.lastActive];
  return undefined; // several days, but no record of which
}

/** Work the streak out from scratch, as if one device had been used on all of these days. */
export function streakFromDays(days: string[]): Streak {
  return [...new Set(days)].sort().reduce(recordActivity, emptyStreak());
}

// ---------- Combining two copies ----------

function maxRecord(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = { ...a };
  for (const [key, value] of Object.entries(b)) out[key] = Math.max(out[key] ?? 0, value);
  return out;
}

const later = (a: string | undefined | null, b: string | undefined | null) => ((a ?? '') >= (b ?? '') ? a : b);

/** The newer of two copies of one review item. */
function newerItem(a: ReviewItem, b: ReviewItem): ReviewItem {
  const rank = (i: ReviewItem) => [i.at ?? '', String(i.seen).padStart(6, '0'), i.retired ? '1' : '0', String(i.box), i.due, i.reason].join('|');
  return rank(a) >= rank(b) ? a : b;
}

/** Used only when a copy has no list of active days (saved by an early version of the app). */
function mergeStreak(a: Streak, b: Streak): Streak {
  const dayA = a.lastActive ?? '';
  const dayB = b.lastActive ?? '';
  // Same last active day: both saw the same day, so take the higher of each number.
  const core =
    dayA === dayB
      ? { ...a, current: Math.max(a.current, b.current), restDays: Math.max(a.restDays, b.restDays), towardRest: Math.max(a.towardRest, b.towardRest) }
      : dayA > dayB
        ? a
        : b;
  // Without the list of days, a day that only the "older" copy saw cannot be added in.
  return { ...core, best: Math.max(a.best, b.best), totalDays: Math.max(a.totalDays, b.totalDays) };
}

const noteId = (n: NotebookEntry) => [n.at, n.lessonId, n.where, n.note].join('\u0000');

/**
 * Combine this device's progress with another copy.
 * Settings are always kept from `local`: they belong to the device, not the learner.
 */
export function merge(local: Progress, other: Progress): Progress {
  const xpParts = maxRecord(xpPartsOf(local), xpPartsOf(other));

  const lessons = { ...local.lessons };
  for (const [id, theirs] of Object.entries(other.lessons)) {
    const mine = lessons[id];
    lessons[id] = mine ? { completedOn: later(mine.completedOn, theirs.completedOn) as string, times: Math.max(mine.times, theirs.times) } : theirs;
  }

  const review = { ...local.review };
  for (const [key, theirs] of Object.entries(other.review)) review[key] = review[key] ? newerItem(review[key], theirs) : theirs;

  const activeDays = local.activeDays && other.activeDays ? [...new Set([...local.activeDays, ...other.activeDays])].sort() : undefined;

  const notebookClearedAt = later(local.notebookClearedAt, other.notebookClearedAt) ?? undefined;
  const notes = new Map<string, NotebookEntry>();
  for (const note of [...local.notebook, ...other.notebook]) {
    if (notebookClearedAt && note.at <= notebookClearedAt) continue;
    notes.set(noteId(note), note);
  }
  const notebook = [...notes.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, note]) => note);

  return {
    version: 1,
    xp: sum(xpParts),
    lessons,
    review,
    streak: activeDays ? streakFromDays(activeDays) : mergeStreak(local.streak, other.streak),
    misconceptions: maxRecord(local.misconceptions, other.misconceptions),
    notebook,
    settings: local.settings,
    xpParts,
    ...(activeDays ? { activeDays } : {}),
    ...(notebookClearedAt ? { notebookClearedAt } : {}),
  };
}

// ---------- Comparing ----------

/** Text form with keys in a fixed order, so two equal copies always produce the same text. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** Do two copies hold the same progress? Settings are ignored, because they are not combined. */
export function sameData(a: Progress, b: Progress): boolean {
  const strip = (p: Progress) => canonical({ ...p, settings: null });
  return strip(a) === strip(b);
}
