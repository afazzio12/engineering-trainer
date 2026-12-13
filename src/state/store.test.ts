import { describe, expect, it } from 'vitest';
import { completeLesson, emptyProgress } from './progress';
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
    expect(() => parseBackup('hello')).toThrow(/not a backup/);
    expect(() => parseBackup('{"xp": "lots"}')).toThrow(/not a backup/);
  });
});
