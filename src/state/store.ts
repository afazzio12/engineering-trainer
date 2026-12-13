/**
 * Holds the learner's progress while the app is open, and saves it to the
 * browser's built-in database (IndexedDB) so it survives closing the app.
 * Nothing here ever leaves the device. To move progress to another device,
 * the learner sends a file themselves (see Settings).
 */
import Dexie from 'dexie';
import { z } from 'zod';
import { create } from 'zustand';
import { merge, stamp } from './merge';
import { addDays, emptyProgress, toDay, type Progress } from './progress';

const db = new Dexie('engineering-trainer');
db.version(1).stores({ kv: 'key' });

/** A random name for this device, so combining can tell which device earned what. Not personal, and never shown. */
let memoryDeviceId: string | undefined;
export function deviceId(): string {
  const fresh = () => `d-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  try {
    const saved = localStorage.getItem('trainer-device');
    if (saved) return saved;
    const made = fresh();
    localStorage.setItem('trainer-device', made);
    return made;
  } catch {
    // No local storage (some private-browsing modes, and the tests): keep one for as long as the app is open.
    return (memoryDeviceId ??= fresh());
  }
}

/** After progress is erased or replaced, XP is counted under a fresh name, so old and new counts never get mixed up. */
function renewDeviceId(): void {
  memoryDeviceId = undefined;
  try {
    localStorage.removeItem('trainer-device');
  } catch {
    // nothing saved, nothing to remove
  }
}

const now = () => new Date().toISOString();

interface Store {
  ready: boolean;
  /** False if the browser refused storage (for example some private-browsing modes). Progress then lasts only until the tab closes. */
  saving: boolean;
  progress: Progress;
  /** A testing aid: pretend today is this many days later. Not saved. */
  dayOffset: number;
  /** Change progress. Every change the learner makes goes through here or `replace`. */
  update: (change: (p: Progress) => Progress) => void;
  replace: (p: Progress) => void;
  /** Throw away this device's progress and use this instead (erase, or replace from a file). */
  startOver: (p: Progress) => void;
  /** Add in progress sent from another device, keeping everything from both. */
  combineWith: (other: Progress) => void;
  skipDays: (n: number) => void;
}

export const useStore = create<Store>((set) => ({
  ready: false,
  saving: true,
  progress: emptyProgress(),
  dayOffset: 0,
  update: (change) => set((s) => ({ progress: stamp(s.progress, change(s.progress), deviceId(), now()) })),
  replace: (progress) => set((s) => ({ progress: stamp(s.progress, progress, deviceId(), now()) })),
  startOver: (progress) => {
    renewDeviceId();
    set({ progress: stamp(progress, progress, deviceId(), now()) });
  },
  combineWith: (other) => set((s) => ({ progress: merge(s.progress, other) })),
  skipDays: (n) => set((s) => ({ dayOffset: n === 0 ? 0 : s.dayOffset + n })),
}));

/** Today's date, as the app sees it. */
export function today(): string {
  return addDays(toDay(new Date()), useStore.getState().dayOffset);
}

// ---------- Backup files ----------

const reviewItemSchema = z.object({
  key: z.string(),
  at: z.string().optional(),
  box: z.number().int().min(1).max(5),
  due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  seen: z.number().int().min(0),
  retired: z.boolean(),
  reason: z.enum(['assisted', 'guessed', 'missed', 'held']),
});

const progressSchema = z.object({
  version: z.literal(1),
  xp: z.number().min(0),
  lessons: z.record(z.string(), z.object({ completedOn: z.string(), times: z.number().int().min(1) })),
  review: z.record(z.string(), reviewItemSchema),
  streak: z.object({
    current: z.number().int().min(0),
    best: z.number().int().min(0),
    restDays: z.number().int().min(0).max(2),
    lastActive: z.string().nullable(),
    towardRest: z.number().int().min(0),
    totalDays: z.number().int().min(0),
  }),
  misconceptions: z.record(z.string(), z.number()),
  notebook: z.array(z.object({ at: z.string(), lessonId: z.string(), where: z.string(), note: z.string() })),
  // `theme` was added after the first version, so progress saved before then is read as "system".
  settings: z.object({ defaultDepth: z.enum(['standard', 'simpler']), theme: z.enum(['system', 'light', 'dark']).default('system') }),
  // Bookkeeping for combining devices, added later, so older saves and backups do not have it.
  xpParts: z.record(z.string(), z.number().min(0)).optional(),
  activeDays: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  notebookClearedAt: z.string().optional(),
});

/** Read a backup file's text. Throws a plain-language error if it is not a valid backup. */
export function parseBackup(text: string): Progress {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That is not a progress file from this app.');
  }
  const result = progressSchema.safeParse(data);
  if (!result.success) throw new Error('That is not a progress file from this app, or it is damaged.');
  return result.data;
}

export function backupText(): string {
  return JSON.stringify(useStore.getState().progress, null, 2);
}

// ---------- Loading and saving ----------

export async function initStore(): Promise<void> {
  try {
    const row = (await db.table('kv').get('progress')) as { key: string; value: unknown } | undefined;
    const saved = row ? progressSchema.safeParse(row.value) : undefined;
    // Stamping here gives progress saved by an earlier version the bookkeeping it lacks.
    if (saved?.success) useStore.setState({ progress: stamp(saved.data, saved.data, deviceId(), now()) });
  } catch {
    useStore.setState({ saving: false });
  }
  useStore.setState({ ready: true });

  useStore.subscribe((state, previous) => {
    if (state.progress === previous.progress || !state.saving) return;
    db.table('kv')
      .put({ key: 'progress', value: state.progress })
      .catch(() => useStore.setState({ saving: false }));
  });
}
