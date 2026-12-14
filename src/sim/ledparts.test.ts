import { describe, expect, it } from 'vitest';
import {
  LEDPARTS_EVENTS,
  checkDatasheet,
  checkStdValues,
  checkValve,
  coveringRating,
  e12Values,
  formatSmallWatts,
  isSuitable,
  ledMilliamps,
  ratingName,
  resistorWatts,
  sheetVerdicts,
  shownMilliamps,
  standardAround,
  standardDown,
  standardNearest,
  standardUp,
  valveState,
  withinLimit,
} from './ledparts';

describe('the one-way valve', () => {
  const plainValve = { flipped: false, spring: false, pressure: 0, opensAt: 0 };
  it('lets water through one way only', () => {
    expect(valveState({ ...plainValve, push: 'left' }).flows).toBe(true);
    expect(valveState({ ...plainValve, push: 'right' }).flows).toBe(false);
  });
  it('turned round, it passes the other way', () => {
    expect(valveState({ ...plainValve, flipped: true, push: 'left' }).flows).toBe(false);
    expect(valveState({ ...plainValve, flipped: true, push: 'right' }).flows).toBe(true);
  });
  it('with a spring, stays shut until the pressure is above the opening pressure', () => {
    const sprung = { push: 'left' as const, flipped: false, spring: true, opensAt: 0.7 };
    expect(valveState({ ...sprung, pressure: 0.5 })).toEqual({ rightWay: true, flows: false, left: 0 });
    expect(valveState({ ...sprung, pressure: 0.7 }).flows).toBe(false);
    expect(valveState({ ...sprung, pressure: 5 })).toEqual({ rightWay: true, flows: true, left: 4.3 });
  });
  it('with a spring, still blocks the wrong way however hard the push', () => {
    expect(valveState({ push: 'right', flipped: false, spring: true, opensAt: 2, pressure: 100 }).flows).toBe(false);
  });
});

describe('datasheet extracts', () => {
  const need = [
    { label: 'Max forward current', value: 0.4, unit: 'A' },
    { label: 'Max reverse voltage', value: 30, unit: 'V' },
  ];
  const small = { id: 'p', name: 'D-20', rows: [{ label: 'Max forward current', value: 1, unit: 'A' }, { label: 'Max reverse voltage', value: 20, unit: 'V' }] };
  const big = { id: 'q', name: 'D-50', rows: [{ label: 'Max forward current', value: 1, unit: 'A' }, { label: 'Max reverse voltage', value: 50, unit: 'V' }] };
  it('judges each rating against what the circuit needs', () => {
    expect(sheetVerdicts(small, need).map((v) => v.ok)).toEqual([true, false]);
    expect(isSuitable(small, need)).toBe(false);
    expect(isSuitable(big, need)).toBe(true);
  });
  it('a rating exactly equal to the need is enough', () => {
    expect(isSuitable(big, [{ label: 'Max reverse voltage', value: 50, unit: 'V' }])).toBe(true);
  });
  it('can require a figure to be no more than the need', () => {
    const drop = [{ label: 'Forward voltage', value: 0.5, unit: 'V', atLeast: false }];
    expect(isSuitable({ id: 's', name: 'S', rows: [{ label: 'Forward voltage', value: 0.3, unit: 'V' }, { label: 'x', value: 1, unit: 'A' }] }, drop)).toBe(true);
    expect(isSuitable({ id: 't', name: 'T', rows: [{ label: 'Forward voltage', value: 0.7, unit: 'V' }, { label: 'x', value: 1, unit: 'A' }] }, drop)).toBe(false);
  });
  it('a missing line counts against the part', () => {
    expect(isSuitable(big, [{ label: 'Max power', value: 1, unit: 'W' }])).toBe(false);
  });
  it('checks a picture and its expected answer', () => {
    const config = { parts: [small, big], need, tap: true, verdicts: true, expect: { suitable: ['q'] } };
    expect(checkDatasheet(config)).toEqual([]);
    expect(checkDatasheet({ ...config, expect: { suitable: ['p', 'q'] } })[0]).toContain('suitable parts are [q]');
    expect(checkDatasheet({ ...config, need: [{ label: 'Max forward curent', value: 1, unit: 'A' }] }).join(' ')).toContain('matches no line');
    expect(checkDatasheet({ parts: [small] })[0]).toContain('two to four parts');
    expect(checkDatasheet({ ...config, tap: false }).join(' ')).toContain('tap: true');
  });
});

describe('standard resistor values', () => {
  it('lists the E12 series across the decades', () => {
    const all = e12Values();
    expect(all[0]).toBe(1);
    expect(all).toContain(330);
    expect(all).toContain(4700);
    expect(all[all.length - 1]).toBe(8_200_000);
    expect([...all].sort((a, b) => a - b)).toEqual(all);
  });
  it('finds the next value up, down and nearest', () => {
    expect(standardUp(350)).toBe(390);
    expect(standardDown(350)).toBe(330);
    expect(standardNearest(350)).toBe(330);
    expect(standardNearest(365)).toBe(390);
    expect(standardUp(330)).toBe(330);
    expect(standardDown(330)).toBe(330);
    expect(standardUp(83)).toBe(100);
    expect(standardDown(99)).toBe(82);
  });
  it('shows neighbors with the target in the middle', () => {
    expect(standardAround(350)).toEqual([220, 270, 330, 390, 470, 560]);
    expect(standardAround(350, 4)).toEqual([270, 330, 390, 470]);
  });
  it('works out the LED current and the resistor heat', () => {
    expect(ledMilliamps(9, 2, 350)).toBeCloseTo(20);
    expect(shownMilliamps(9, 2, 390)).toBe(17.9);
    expect(shownMilliamps(9, 2, 330)).toBe(21.2);
    expect(ledMilliamps(2, 3, 100)).toBe(0);
    expect(resistorWatts(20, 350)).toBeCloseTo(0.14);
    expect(withinLimit(9, 2, 390, 20)).toBe(true);
    expect(withinLimit(9, 2, 330, 20)).toBe(false);
  });
  it('picks the smallest common rating that covers the heat', () => {
    expect(coveringRating(0.1)).toBe(0.125);
    expect(coveringRating(0.14)).toBe(0.25);
    expect(coveringRating(0.25)).toBe(0.25);
    expect(coveringRating(3)).toBeNull();
    expect(ratingName(0.25)).toBe('¼ W');
    expect(formatSmallWatts(0.1253)).toBe('125 mW');
    expect(formatSmallWatts(0.0045)).toBe('4.5 mW');
  });
  it('checks a picture and its expected answer', () => {
    const config = { target: 350, supply: 9, vf: 2, maxMilliamps: 20, power: true, expect: { up: 390, down: 330, current: { 390: 17.9, 330: 21.2 } } };
    expect(checkStdValues(config)).toEqual([]);
    expect(checkStdValues({ target: 350, expect: { up: 330, down: 330 } })[0]).toContain('390');
    expect(checkStdValues({ ...config, expect: { up: 390, down: 330, current: { 390: 20 } } })[0]).toContain('17.9');
    expect(checkStdValues({ target: 350, power: true }).join(' ')).toContain('supply');
    expect(checkStdValues({})[0]).toContain('target');
  });
});

describe('checking a valve picture', () => {
  it('accepts sound settings and confirms the starting state', () => {
    expect(checkValve({ expect: 'flows' })).toEqual([]);
    expect(checkValve({ push: 'right', turn: true, expect: 'blocked' })).toEqual([]);
    expect(checkValve({ spring: true, pressures: [0.2, 0.5, 1, 3, 5], opensAt: 0.7, startPressure: 0.5, expect: 'blocked' })).toEqual([]);
    expect(checkValve({ spring: true, pressures: [0.2, 0.5, 1, 3, 5], opensAt: 0.7, startPressure: 3, expect: 'flows' })).toEqual([]);
  });
  it('reports mistakes in plain words', () => {
    expect(checkValve({ flipped: true, expect: 'flows' })[0]).toContain('blocked');
    expect(checkValve({ sprung: true })[0]).toContain('sprung');
    expect(checkValve({ spring: true, opensAt: 1 }).join(' ')).toContain('pressures');
    expect(checkValve({ spring: true, pressures: [1, 2], opensAt: 2 }).join(' ')).toContain('equals the opening pressure');
    expect(checkValve({ opensAt: 2 }).join(' ')).toContain('spring: true');
  });
});

describe('events', () => {
  it('recognizes everything the pictures send', () => {
    for (const ev of ['push-left', 'push-right', 'flows', 'blocked', 'turned', 'opens', 'slide', 'pressure-0.5', 'pressure-3', 'card-q', 'suitable', 'unsuitable', 'value-390', 'value-4.7', 'chose-up', 'chose-down']) {
      expect(LEDPARTS_EVENTS.some((p) => p.test(ev)), ev).toBe(true);
    }
    expect(LEDPARTS_EVENTS.some((p) => p.test('push-up'))).toBe(false);
  });
});
