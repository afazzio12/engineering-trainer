import { describe, expect, it } from 'vitest';
import {
  addDays,
  answerReview,
  completeLesson,
  countDue,
  dayDiff,
  dueItems,
  emptyProgress,
  pickVariant,
  recordActivity,
  viewStreak,
  type Streak,
} from './progress';

describe('dates', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29'); // leap year
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('counts days between dates', () => {
    expect(dayDiff('2026-12-13', '2026-12-13')).toBe(0);
    expect(dayDiff('2026-12-13', '2026-12-20')).toBe(7);
    expect(dayDiff('2026-12-20', '2026-12-13')).toBe(-7);
  });
});

describe('forgiving streak', () => {
  const start: Streak = emptyProgress().streak;

  it('counts consecutive days', () => {
    let s = recordActivity(start, '2026-12-01');
    s = recordActivity(s, '2026-12-02');
    s = recordActivity(s, '2026-12-03');
    expect(s.current).toBe(3);
    expect(s.totalDays).toBe(3);
  });

  it('counts a day only once', () => {
    let s = recordActivity(start, '2026-12-01');
    s = recordActivity(s, '2026-12-01');
    expect(s.current).toBe(1);
    expect(s.totalDays).toBe(1);
  });

  it('spends a rest day on a missed day and carries on', () => {
    let s = recordActivity(start, '2026-12-01');
    s = recordActivity(s, '2026-12-03'); // missed the 2nd
    expect(s.current).toBe(2);
    expect(s.restDays).toBe(1);
  });

  it('covers two missed days, but not three', () => {
    let s = recordActivity(start, '2026-12-01');
    const twoMissed = recordActivity(s, '2026-12-04');
    expect(twoMissed.current).toBe(2);
    expect(twoMissed.restDays).toBe(0);

    s = recordActivity(start, '2026-12-01');
    const threeMissed = recordActivity(s, '2026-12-05');
    expect(threeMissed.current).toBe(1);
  });

  it('keeps best streak and total days after a lapse', () => {
    let s = start;
    for (const d of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']) s = recordActivity(s, d);
    s = recordActivity(s, '2026-12-20');
    expect(s.current).toBe(1);
    expect(s.best).toBe(4);
    expect(s.totalDays).toBe(5);
  });

  it('earns a rest day back after five active days, up to two', () => {
    let s = recordActivity(start, '2026-12-01');
    s = recordActivity(s, '2026-12-03'); // one rest day spent → 1 left
    for (const d of ['2026-12-04', '2026-12-05', '2026-12-06']) s = recordActivity(s, d);
    expect(s.restDays).toBe(2); // fifth active day earned one back
    for (const d of ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']) s = recordActivity(s, d);
    expect(s.restDays).toBe(2); // never more than two
  });

  it('shows the streak as alive while rest days cover the gap, and lapsed after', () => {
    const s = recordActivity(recordActivity(start, '2026-12-01'), '2026-12-02');
    expect(viewStreak(s, '2026-12-02')).toMatchObject({ current: 2, doneToday: true, resting: 0 });
    expect(viewStreak(s, '2026-12-03')).toMatchObject({ current: 2, doneToday: false, resting: 0 });
    expect(viewStreak(s, '2026-12-05')).toMatchObject({ current: 2, resting: 2, restDaysLeft: 0 });
    expect(viewStreak(s, '2026-12-06').current).toBe(0);
  });
});

describe('review schedule', () => {
  const day = '2026-12-13';

  it('schedules missed, assisted and guessed questions for tomorrow, and not clean ones', () => {
    const { progress, earned } = completeLesson(
      emptyProgress(),
      '1.2.2',
      [
        { questionId: 'q1', outcome: 'clean', secondLook: false },
        { questionId: 'q2', outcome: 'missed', misconception: 'consumption', secondLook: true },
        { questionId: 'q3', outcome: 'guessed', secondLook: true },
      ],
      day,
    );
    expect(Object.keys(progress.review).sort()).toEqual(['1.2.2/q2', '1.2.2/q3']);
    expect(progress.review['1.2.2/q2']).toMatchObject({ box: 1, due: '2026-12-14', seen: 1, reason: 'missed' });
    expect(progress.misconceptions.consumption).toBe(1);
    expect(earned).toBe(15); // 10 for the lesson + 5 for one clean answer
    expect(progress.streak.current).toBe(1);
    expect(countDue(progress, day)).toBe(0);
    expect(countDue(progress, '2026-12-14')).toBe(2);
  });

  it('moves an item up through the boxes: 1, 3, 7, 14, 30 days, then retires it', () => {
    let p = completeLesson(emptyProgress(), '1.2.2', [{ questionId: 'q1', outcome: 'missed', secondLook: false }], day).progress;
    const key = '1.2.2/q1';
    let today = p.review[key].due;
    const gaps: number[] = [dayDiff(day, today)];
    for (let i = 0; i < 4; i++) {
      p = answerReview(p, key, true, today);
      gaps.push(dayDiff(today, p.review[key].due));
      today = p.review[key].due;
    }
    expect(gaps).toEqual([1, 3, 7, 14, 30]);
    p = answerReview(p, key, true, today);
    expect(p.review[key].retired).toBe(true);
    expect(countDue(p, addDays(today, 100))).toBe(0);
  });

  it('sends an item back to box 1 on a wrong answer', () => {
    let p = completeLesson(emptyProgress(), '1.2.2', [{ questionId: 'q1', outcome: 'missed', secondLook: false }], day).progress;
    const key = '1.2.2/q1';
    p = answerReview(p, key, true, '2026-12-14');
    expect(p.review[key].box).toBe(2);
    p = answerReview(p, key, false, '2026-12-17');
    expect(p.review[key]).toMatchObject({ box: 1, due: '2026-12-18' });
  });

  it('caps a session at ten, oldest first', () => {
    let p = emptyProgress();
    for (let i = 0; i < 14; i++) {
      p = completeLesson(p, `1.1.${i}`, [{ questionId: 'q1', outcome: 'missed', secondLook: false }], addDays(day, i)).progress;
    }
    const due = dueItems(p, addDays(day, 30));
    expect(due).toHaveLength(10);
    expect(due[0].key).toBe('1.1.0/q1');
  });

  it('rotates through variants and then the original', () => {
    expect(pickVariant('original', ['v1', 'v2'], 0)).toBe('v1');
    expect(pickVariant('original', ['v1', 'v2'], 1)).toBe('v2');
    expect(pickVariant('original', ['v1', 'v2'], 2)).toBe('original');
    expect(pickVariant('original', ['v1', 'v2'], 3)).toBe('v1');
  });
});
