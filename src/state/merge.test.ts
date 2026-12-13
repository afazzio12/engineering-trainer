import { describe, expect, it } from 'vitest';
import { answerReview, completeLesson, completeReviewSession, emptyProgress, recordActivity, type Progress } from './progress';
import { merge, sameData, stamp, streakFromDays } from './merge';

/** A pretend device: applies a change and stamps it, the way the real store does. */
function device(name: string) {
  let tick = 0;
  return {
    name,
    /** Each call is one second later than the last, starting at the given minute. */
    change(p: Progress, change: (p: Progress) => Progress, minute = 0): Progress {
      tick += 1;
      const now = `2026-12-13T10:${String(minute).padStart(2, '0')}:${String(tick).padStart(2, '0')}.000Z`;
      return stamp(p, change(p), name, now);
    },
  };
}

const lesson = (p: Progress, id: string, day: string, outcomes: ('clean' | 'missed')[] = ['clean', 'clean', 'clean']) =>
  completeLesson(
    p,
    id,
    outcomes.map((outcome, i) => ({ questionId: `q${i}`, outcome, secondLook: false })),
    day,
  ).progress;

describe('stamp', () => {
  it('counts XP on the device that earned it', () => {
    const phone = device('phone');
    const p = phone.change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13'));
    expect(p.xp).toBe(25);
    expect(p.xpParts).toEqual({ phone: 25 });
  });

  it('puts XP from before this bookkeeping existed on this device', () => {
    const old = { ...emptyProgress(), xp: 40 };
    expect(stamp(old, old, 'mac', 'now').xpParts).toEqual({ mac: 40 });
  });

  it('notes the time on review items that changed, and only those', () => {
    const phone = device('phone');
    let p = phone.change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13', ['missed', 'missed', 'clean']));
    const first = p.review['1.1.1/q0'].at;
    expect(first).toBeTruthy();
    p = phone.change(p, (p) => answerReview(p, '1.1.1/q1', true, '2026-12-14'));
    expect(p.review['1.1.1/q0'].at).toBe(first);
    expect(p.review['1.1.1/q1'].at! > first!).toBe(true);
  });

  it('leaves progress alone when nothing relevant changed', () => {
    const phone = device('phone');
    const p = phone.change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13'));
    const themed = phone.change(p, (p) => ({ ...p, settings: { ...p.settings, theme: 'dark' } }));
    expect(themed.xpParts).toBe(p.xpParts);
    expect(themed.review).toBe(p.review);
  });
});

describe('merge', () => {
  it('gives back the same progress when both copies are the same', () => {
    const p = device('phone').change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13', ['missed', 'clean', 'clean']));
    expect(sameData(merge(p, p), p)).toBe(true);
  });

  it('brings a new device up to date', () => {
    const p = device('phone').change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13', ['missed', 'clean', 'clean']));
    const fresh = stamp(emptyProgress(), emptyProgress(), 'mac', 'now');
    const merged = merge(fresh, p);
    expect(sameData(merged, p)).toBe(true);
    expect(merged.xp).toBe(20);
  });

  it('adds up XP earned separately on two devices, without counting any twice', () => {
    const phone = device('phone');
    const mac = device('mac');
    const base = phone.change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13')); // 25, synced to both
    const onPhone = phone.change(base, (p) => lesson(p, '1.1.2', '2026-12-14')); // +25
    const onMac = mac.change(base, (p) => completeReviewSession(p, '2026-12-14')); // +10
    const merged = merge(onPhone, onMac);
    expect(merged.xp).toBe(60);
    expect(merged.xpParts).toEqual({ phone: 50, mac: 10 });
    // Merging again, in either order, changes nothing.
    expect(merge(merged, onMac).xp).toBe(60);
    expect(merge(onMac, merged).xp).toBe(60);
  });

  it('adds up two devices that were each used before this bookkeeping existed', () => {
    const phone = stamp({ ...emptyProgress(), xp: 40 }, { ...emptyProgress(), xp: 40 }, 'phone', 'now');
    const mac = stamp({ ...emptyProgress(), xp: 30 }, { ...emptyProgress(), xp: 30 }, 'mac', 'now');
    expect(merge(phone, mac).xp).toBe(70);
  });

  it('counts a lesson done on either device as done', () => {
    const base = emptyProgress();
    const a = device('phone').change(base, (p) => lesson(p, '1.1.1', '2026-12-13'));
    const b = device('mac').change(base, (p) => lesson(p, '1.1.2', '2026-12-14'));
    expect(Object.keys(merge(a, b).lessons).sort()).toEqual(['1.1.1', '1.1.2']);
  });

  it('keeps the newer copy of each review question', () => {
    const phone = device('phone');
    const mac = device('mac');
    const base = phone.change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13', ['missed', 'missed', 'clean']), 0);
    // Phone answers q0 correctly; later, the Mac gets q1 right.
    const onPhone = phone.change(base, (p) => answerReview(p, '1.1.1/q0', true, '2026-12-14'), 5);
    const onMac = mac.change(base, (p) => answerReview(p, '1.1.1/q1', true, '2026-12-14'), 9);
    const merged = merge(onPhone, onMac);
    expect(merged.review['1.1.1/q0'].box).toBe(2);
    expect(merged.review['1.1.1/q1'].box).toBe(2);
  });

  it('lets a later miss undo earlier progress on a question, even though its counters go down', () => {
    const phone = device('phone');
    const mac = device('mac');
    let base = phone.change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13', ['missed', 'clean', 'clean']), 0);
    base = phone.change(base, (p) => answerReview(p, '1.1.1/q0', true, '2026-12-14'), 1);
    base = phone.change(base, (p) => answerReview(p, '1.1.1/q0', true, '2026-12-17'), 2); // box 3, seen 2
    // On the Mac, the lesson is repeated and the question missed again: back to box 1, seen 0.
    const onMac = mac.change(base, (p) => lesson(p, '1.1.1', '2026-12-18', ['missed', 'clean', 'clean']), 30);
    expect(merge(base, onMac).review['1.1.1/q0']).toMatchObject({ box: 1, seen: 0 });
    expect(merge(onMac, base).review['1.1.1/q0']).toMatchObject({ box: 1, seen: 0 });
  });

  it('works the streak out from every day either device was used', () => {
    const phone = device('phone');
    const mac = device('mac');
    // Phone: Monday and Tuesday. Mac: Wednesday only. Neither knows about the other.
    let onPhone = phone.change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-07'));
    onPhone = phone.change(onPhone, (p) => completeReviewSession(p, '2026-12-08'));
    const onMac = mac.change(emptyProgress(), (p) => lesson(p, '1.1.2', '2026-12-09'));
    expect(onPhone.streak.current).toBe(2);
    expect(onMac.streak.current).toBe(1);
    for (const merged of [merge(onPhone, onMac), merge(onMac, onPhone)]) {
      expect(merged.activeDays).toEqual(['2026-12-07', '2026-12-08', '2026-12-09']);
      expect(merged.streak).toMatchObject({ current: 3, best: 3, totalDays: 3, lastActive: '2026-12-09' });
    }
  });

  it('does not count a day twice when both devices were used on it', () => {
    const base = device('phone').change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-07'));
    const onPhone = device('phone').change(base, (p) => completeReviewSession(p, '2026-12-08'));
    const onMac = device('mac').change(base, (p) => lesson(p, '1.1.2', '2026-12-08'));
    expect(merge(onPhone, onMac).streak).toMatchObject({ current: 2, totalDays: 2 });
  });

  it('gives the same streak as a single device used on the same days', () => {
    const days = ['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-11', '2026-12-20'];
    let single = emptyProgress().streak;
    for (const day of days) single = recordActivity(single, day);
    expect(streakFromDays([...days].reverse())).toEqual(single);
    // And splitting those days across two devices, then combining, gives the same again.
    let a = emptyProgress();
    let b = emptyProgress();
    days.forEach((day, i) => {
      if (i % 2 === 0) a = device('phone').change(a, (p) => completeReviewSession(p, day));
      else b = device('mac').change(b, (p) => completeReviewSession(p, day));
    });
    expect(merge(a, b).streak).toEqual(single);
  });

  it('falls back to the most recently active copy when an old save has no list of days', () => {
    const a = { ...emptyProgress(), streak: { current: 3, best: 9, restDays: 1, lastActive: '2026-12-10', towardRest: 3, totalDays: 20 } };
    const b = { ...emptyProgress(), streak: { current: 1, best: 4, restDays: 2, lastActive: '2026-12-13', towardRest: 1, totalDays: 18 } };
    for (const merged of [merge(a, b), merge(b, a)]) {
      expect(merged.streak).toEqual({ current: 1, best: 9, restDays: 2, lastActive: '2026-12-13', towardRest: 1, totalDays: 20 });
    }
  });

  it('keeps notes from both devices, once each, oldest first', () => {
    const note = (at: string, text: string) => ({ at, lessonId: '1.1.1', where: 'Explanation', note: text });
    const a = { ...emptyProgress(), notebook: [note('2026-12-13T10:00:00.000Z', 'shared'), note('2026-12-13T12:00:00.000Z', 'phone')] };
    const b = { ...emptyProgress(), notebook: [note('2026-12-13T10:00:00.000Z', 'shared'), note('2026-12-13T11:00:00.000Z', 'mac')] };
    expect(merge(a, b).notebook.map((n) => n.note)).toEqual(['shared', 'mac', 'phone']);
  });

  it('does not bring cleared notes back from another device', () => {
    const phone = device('phone');
    const note = (at: string, text: string) => ({ at, lessonId: '1.1.1', where: 'Explanation', note: text });
    const withNotes = { ...emptyProgress(), notebook: [note('2026-12-13T09:00:00.000Z', 'old')] };
    const cleared = phone.change(withNotes, (p) => ({ ...p, notebook: [] }));
    const otherDevice = { ...withNotes, notebook: [...withNotes.notebook, note('2026-12-13T23:00:00.000Z', 'written after the clear')] };
    expect(merge(cleared, otherDevice).notebook.map((n) => n.note)).toEqual(['written after the clear']);
    expect(merge(otherDevice, cleared).notebook.map((n) => n.note)).toEqual(['written after the clear']);
  });

  it('keeps each device\'s own settings', () => {
    const a = { ...emptyProgress(), settings: { defaultDepth: 'standard' as const, theme: 'dark' as const } };
    const b = { ...emptyProgress(), settings: { defaultDepth: 'simpler' as const, theme: 'light' as const } };
    expect(merge(a, b).settings).toEqual(a.settings);
    expect(merge(b, a).settings).toEqual(b.settings);
    expect(sameData(a, b)).toBe(true);
  });

  it('brings progress back onto a device that was erased, when asked to combine', () => {
    const full = device('mac').change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13', ['missed', 'clean', 'clean']));
    const erased = stamp(emptyProgress(), emptyProgress(), 'phone-2', 'now');
    const merged = merge(erased, full);
    expect(merged.xp).toBe(20);
    expect(merged.lessons).toHaveProperty('1.1.1');
  });

  it('counts XP earned after an erase on top of what the other device already knew about this one', () => {
    // The Mac's copy already includes 25 XP that the phone earned before the phone was erased.
    const before = device('phone').change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13'));
    const mac = device('mac').change(before, (p) => completeReviewSession(p, '2026-12-13')); // phone 25 + mac 10
    // After the erase the phone counts under a new name, and earns 25 more.
    const erased = stamp(emptyProgress(), emptyProgress(), 'phone-2', 'now');
    const after = device('phone-2').change(erased, (p) => lesson(p, '1.1.2', '2026-12-14'));
    expect(merge(after, mac).xp).toBe(60);
  });

  it('reaches the same result on three devices whatever order they are combined in', () => {
    const phone = device('phone');
    const mac = device('mac');
    const pad = device('ipad');
    const base = phone.change(emptyProgress(), (p) => lesson(p, '1.1.1', '2026-12-13', ['missed', 'missed', 'clean']), 0);
    const a = phone.change(base, (p) => answerReview(p, '1.1.1/q0', true, '2026-12-14'), 10);
    const b = mac.change(base, (p) => lesson(p, '1.1.2', '2026-12-14', ['clean', 'missed', 'clean']), 20);
    const c = pad.change(base, (p) => completeReviewSession(answerReview(p, '1.1.1/q1', false, '2026-12-15', 'used-up'), '2026-12-15'), 30);
    const orders = [
      merge(merge(a, b), c),
      merge(a, merge(b, c)),
      merge(merge(c, a), b),
      merge(b, merge(c, a)),
      merge(merge(b, a), merge(c, b)),
    ];
    for (const result of orders) expect(sameData(result, orders[0])).toBe(true);
    expect(orders[0].xp).toBe(15 + 0 + 20 + 10);
    expect(orders[0].misconceptions).toEqual({ 'used-up': 1 });
  });
});
