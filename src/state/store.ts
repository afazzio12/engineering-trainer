/**
 * Holds the learner's progress while the app is open, and saves it to the
 * browser's built-in database (IndexedDB) so it survives closing the app.
 * Nothing here ever leaves the device.
 */
import Dexie from 'dexie';
import { z } from 'zod';
import { create } from 'zustand';
import { addDays, emptyProgress, toDay, type Progress } from './progress';

const db = new Dexie('engineering-trainer');
db.version(1).stores({ kv: 'key' });

interface Store {
  ready: boolean;
  /** False if the browser refused storage (for example some private-browsing modes). Progress then lasts only until the tab closes. */
  saving: boolean;
  progress: Progress;
  /** A testing aid: pretend today is this many days later. Not saved. */
  dayOffset: number;
  update: (change: (p: Progress) => Progress) => void;
  replace: (p: Progress) => void;
  skipDays: (n: number) => void;
}

export const useStore = create<Store>((set) => ({
  ready: false,
  saving: true,
  progress: emptyProgress(),
  dayOffset: 0,
  update: (change) => set((s) => ({ progress: change(s.progress) })),
  replace: (progress) => set({ progress }),
  skipDays: (n) => set((s) => ({ dayOffset: n === 0 ? 0 : s.dayOffset + n })),
}));

/** Today's date, as the app sees it. */
export function today(): string {
  return addDays(toDay(new Date()), useStore.getState().dayOffset);
}

// ---------- Backup files ----------

const reviewItemSchema = z.object({
  key: z.string(),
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
});

/** Read a backup file's text. Throws a plain-language error if it is not a valid backup. */
export function parseBackup(text: string): Progress {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file is not a backup from this app (it is not valid JSON).');
  }
  const result = progressSchema.safeParse(data);
  if (!result.success) throw new Error('That file is not a backup from this app, or it is damaged.');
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
    if (saved?.success) useStore.setState({ progress: saved.data });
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
