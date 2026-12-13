import { describe, expect, it } from 'vitest';
import { completeLesson, emptyProgress } from './progress';
import { resolveTheme } from '../ui/theme';
import { backupText, parseBackup, useStore } from './store';

describe('backup files', () => {
  it('saves progress and reads it back unchanged', () => {
    const progress = completeLesson(
      emptyProgress(),
      '1.2.2',
      [
        { questionId: 'motor', outcome: 'missed', misconception: 'current-partly-used-up', secondLook: true },
        { questionId: 'flat-battery', outcome: 'clean', secondLook: false },
      ],
      '2026-01-05',
      [{ questionId: 'battery-ends', variantCount: 1 }],
    ).progress;
    useStore.setState({ progress });

    const restored = parseBackup(backupText());
    expect(restored).toEqual(progress);
    expect(Object.keys(restored.review).sort()).toEqual(['1.2.2/battery-ends', '1.2.2/motor']);
    expect(restored.review['1.2.2/battery-ends'].reason).toBe('held');
  });

  it('refuses files that are not backups, with a plain message', () => {
    expect(() => parseBackup('hello')).toThrow(/not a progress file/);
    expect(() => parseBackup('{"xp": "lots"}')).toThrow(/not a progress file/);
  });
});

describe('light and dark mode', () => {
  it('reads progress saved before the theme setting existed as "match device"', () => {
    const old = JSON.parse(JSON.stringify(emptyProgress())) as { settings: Record<string, unknown> };
    delete old.settings.theme;
    expect(parseBackup(JSON.stringify(old)).settings.theme).toBe('system');
  });

  it('keeps a saved choice', () => {
    const saved = { ...emptyProgress(), settings: { defaultDepth: 'standard', theme: 'dark' } };
    expect(parseBackup(JSON.stringify(saved)).settings.theme).toBe('dark');
  });

  it('works out which look a choice means on this device', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});

describe('moving progress between devices', () => {
  const finish = (lessonId: string, day: string) =>
    useStore.getState().update((p) => completeLesson(p, lessonId, [{ questionId: 'q', outcome: 'missed', secondLook: false }], day).progress);

  it('combines a file from another device with what is here, through a real save and read', () => {
    // "The Mac": one lesson, saved to a file.
    useStore.getState().startOver(emptyProgress());
    finish('1.1.1', '2026-12-12');
    const fileFromMac = backupText();

    // "The phone": a different lesson on the next day.
    useStore.getState().startOver(emptyProgress());
    finish('1.1.2', '2026-12-13');
    expect(useStore.getState().progress.xp).toBe(10);

    useStore.getState().combineWith(parseBackup(fileFromMac));
    const combined = useStore.getState().progress;
    expect(combined.xp).toBe(20);
    expect(Object.keys(combined.lessons).sort()).toEqual(['1.1.1', '1.1.2']);
    expect(Object.keys(combined.review).sort()).toEqual(['1.1.1/q', '1.1.2/q']);
    expect(combined.streak).toMatchObject({ current: 2, totalDays: 2 });

    // Bringing the same file in again changes nothing.
    useStore.getState().combineWith(parseBackup(fileFromMac));
    expect(useStore.getState().progress.xp).toBe(20);

    // New work on the phone after combining still counts once.
    finish('1.1.3', '2026-12-13');
    expect(useStore.getState().progress.xp).toBe(30);
    useStore.getState().combineWith(parseBackup(fileFromMac));
    expect(useStore.getState().progress.xp).toBe(30);
  });

  it('keeps this device\'s settings when combining', () => {
    useStore.getState().startOver(emptyProgress());
    useStore.getState().update((p) => ({ ...p, settings: { ...p.settings, theme: 'light' } }));
    const file = backupText();
    useStore.getState().startOver(emptyProgress());
    useStore.getState().update((p) => ({ ...p, settings: { ...p.settings, theme: 'dark' } }));
    useStore.getState().combineWith(parseBackup(file));
    expect(useStore.getState().progress.settings.theme).toBe('dark');
  });

  it('can replace this device\'s progress with a file instead', () => {
    useStore.getState().startOver(emptyProgress());
    finish('1.1.1', '2026-12-12');
    const file = backupText();
    useStore.getState().startOver(emptyProgress());
    finish('1.1.2', '2026-12-13');
    finish('1.1.3', '2026-12-13');
    useStore.getState().startOver(parseBackup(file));
    expect(Object.keys(useStore.getState().progress.lessons)).toEqual(['1.1.1']);
    expect(useStore.getState().progress.xp).toBe(10);
  });

  it('still reads a backup saved before this bookkeeping existed', () => {
    const old = { ...emptyProgress(), xp: 40, lessons: { '1.1.1': { completedOn: '2026-12-01', times: 1 } } };
    useStore.getState().startOver(emptyProgress());
    finish('1.1.2', '2026-12-13');
    useStore.getState().combineWith(parseBackup(JSON.stringify(old)));
    expect(useStore.getState().progress.xp).toBe(50);
    expect(Object.keys(useStore.getState().progress.lessons).sort()).toEqual(['1.1.1', '1.1.2']);
  });
});
