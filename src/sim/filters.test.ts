import { describe, expect, it } from 'vitest';
import {
  COIL_WIRE_OHMS,
  FILTERS_EVENTS,
  capReactance,
  checkCoil,
  checkFilter,
  checkReactance,
  coilMilliamps,
  coilReactance,
  coilTau,
  cutoffHz,
  filterEventNumber,
  filterGain,
  finalMilliamps,
  formatHz,
  formatMillihenries,
  formatReactance,
  gainPercent,
  opposition,
  partMilliamps,
  within10,
} from './filters';

const values = { microfarads: 1, millihenries: 100, ohms: 100 };

describe('reactance', () => {
  it('a capacitor holds back slow wiggles more than fast ones', () => {
    expect(capReactance(50, 1)).toBeCloseTo(3183.1, 1);
    expect(capReactance(500, 1)).toBeCloseTo(318.31, 2);
    expect(capReactance(0, 1)).toBe(Infinity);
  });
  it('an inductor holds back fast wiggles more than slow ones', () => {
    expect(coilReactance(50, 100)).toBeCloseTo(31.416, 3);
    expect(coilReactance(5000, 100)).toBeCloseTo(3141.6, 1);
    expect(coilReactance(0, 100)).toBe(0);
  });
  it('a resistor is the same at every frequency', () => {
    expect(opposition('resistor', 0, values)).toBe(100);
    expect(opposition('resistor', 5000, values)).toBe(100);
  });
  it('works out the current', () => {
    expect(partMilliamps('capacitor', 0, values, 5)).toBe(0);
    expect(partMilliamps('capacitor', 50, values, 5)).toBeCloseTo(1.5708, 3);
    expect(partMilliamps('resistor', 50, values, 5)).toBe(50);
    // On DC only the coil's own wire limits the current.
    expect(partMilliamps('inductor', 0, values, 5)).toBe((5 / COIL_WIRE_OHMS) * 1000);
    expect(partMilliamps('inductor', 50, values, 5)).toBeCloseTo(151.65, 1);
    expect(partMilliamps('inductor', 5000, values, 5)).toBeCloseTo(1.5915, 3);
  });
  it('prints values sensibly', () => {
    expect(formatHz(0)).toBe('DC');
    expect(formatHz(50)).toBe('50 Hz');
    expect(formatHz(159.15)).toBe('159 Hz');
    expect(formatHz(1591.5)).toBe('1.59 kHz');
    expect(formatHz(20000)).toBe('20 kHz');
    expect(formatReactance(3183.1)).toBe('3.18 kΩ');
    expect(formatReactance(Infinity)).toBe('open: no path');
    expect(formatMillihenries(100)).toBe('100 mH');
    expect(formatMillihenries(2000)).toBe('2 H');
    expect(filterEventNumber(0.0047)).toBe('0.0047');
  });
});

describe('checkReactance', () => {
  const good = { part: 'capacitor', microfarads: 1, freqs: [0, 50, 500, 5000] };
  it('accepts a sound picture', () => {
    expect(checkReactance(good)).toEqual([]);
    expect(checkReactance({ ...good, expect: [{ at: 50, ohms: 3180, milliamps: 1.57 }, { at: 0, ohms: 'open', milliamps: 0 }] })).toEqual([]);
    expect(checkReactance({ part: 'compare', parts: ['capacitor', 'inductor'], microfarads: 1, millihenries: 100, freqs: [50, 500], hide: ['ohms'], expect: [{ at: 500, part: 'inductor', ohms: 314 }] })).toEqual([]);
  });
  it('rejects unknown and contradictory settings', () => {
    expect(checkReactance({ ...good, colour: 'red' })).toHaveLength(1);
    expect(checkReactance({ ...good, millihenries: 10 })).toHaveLength(1);
    expect(checkReactance({ part: 'inductor', freqs: [0, 50] })).toHaveLength(1);
    expect(checkReactance({ ...good, parts: ['capacitor'] })).toHaveLength(1);
    expect(checkReactance({ part: 'compare', parts: ['capacitor'], microfarads: 1, freqs: [0, 50] })).toHaveLength(1);
    expect(checkReactance({ ...good, freqs: [50, 0] })).toHaveLength(1);
    expect(checkReactance({ ...good, freqs: [50] })).toHaveLength(1);
    expect(checkReactance({ ...good, freqs: [50], still: true })).toEqual([]);
    expect(checkReactance({ ...good, startFreq: 60 })).toHaveLength(1);
    expect(checkReactance({ ...good, hide: ['answers'] })).toHaveLength(1);
  });
  it('rejects wrong expectations', () => {
    expect(checkReactance({ ...good, expect: [{ at: 50, ohms: 318 }] })).toHaveLength(1);
    expect(checkReactance({ ...good, expect: [{ at: 0, ohms: 1000 }] })).toHaveLength(1);
    expect(checkReactance({ ...good, expect: [{ at: 60, ohms: 2650 }] })).toHaveLength(1);
    expect(checkReactance({ ...good, expect: [{ at: 500, milliamps: 1.57 }] })).toHaveLength(1);
  });
});

describe('the coil', () => {
  it('has a time constant of L ÷ R', () => {
    expect(coilTau(100, 100)).toBeCloseTo(0.001, 9);
    expect(finalMilliamps(9, 100)).toBeCloseTo(90, 9);
  });
  it('ramps up with a coil and jumps without one', () => {
    const tau = coilTau(100, 100);
    expect(coilMilliamps(0, 90, tau, 0)).toBe(0);
    expect(coilMilliamps(0, 90, tau, tau)).toBeCloseTo(90 * (1 - Math.exp(-1)), 6);
    expect(coilMilliamps(0, 90, tau, 5 * tau)).toBeGreaterThan(89.3);
    expect(coilMilliamps(0, 90, 0, 1e-9)).toBe(90);
    // Switched off, it falls along the mirror curve.
    expect(coilMilliamps(90, 0, tau, tau)).toBeCloseTo(90 * Math.exp(-1), 6);
  });
  it('checks its settings', () => {
    const good = { volts: 9, ohms: 100, millihenries: 100 };
    expect(checkCoil(good)).toEqual([]);
    expect(checkCoil({ ...good, compare: true, wheel: true, switchOff: true, expect: { finalMilliamps: 90, timeConstantMs: 1 } })).toEqual([]);
    expect(checkCoil({ volts: 9, ohms: 100, part: 'wire' })).toEqual([]);
    expect(checkCoil({ volts: 9, ohms: 100, part: 'wire', wheel: true })).toHaveLength(1);
    expect(checkCoil({ ...good, part: 'wire' })).toHaveLength(1);
    expect(checkCoil({ ...good, part: 'coil', compare: true })).toHaveLength(1);
    expect(checkCoil({ ...good, still: true, switchOff: true })).toHaveLength(1);
    expect(checkCoil({ volts: 9, ohms: 100 })).toHaveLength(1);
    expect(checkCoil({ ...good, expect: { finalMilliamps: 9 } })).toHaveLength(1);
    expect(checkCoil({ ...good, expect: { timeConstantMs: 10 } })).toHaveLength(1);
    expect(checkCoil({ ...good, expect: { peak: 1 } })).toHaveLength(1);
  });
});

describe('RC filters', () => {
  it('works out the cutoff', () => {
    expect(cutoffHz(1000, 1)).toBeCloseTo(159.15, 2);
  });
  it('gives about 70.7% at the cutoff, for both types', () => {
    expect(filterGain('low', 159.15, 159.15)).toBeCloseTo(Math.SQRT1_2, 6);
    expect(filterGain('high', 159.15, 159.15)).toBeCloseTo(Math.SQRT1_2, 6);
    expect(gainPercent('low', 100, 100)).toBe(71);
  });
  it('low-pass lets slow signals through, high-pass fast ones', () => {
    const fc = cutoffHz(1000, 1);
    expect(gainPercent('low', 10, fc)).toBe(100);
    expect(gainPercent('low', 100, fc)).toBe(85);
    expect(gainPercent('low', 1000, fc)).toBe(16);
    expect(gainPercent('high', 10, fc)).toBe(6);
    expect(gainPercent('high', 1000, fc)).toBe(99);
  });
  it('judges "within 10%"', () => {
    expect(within10(109, 100)).toBe(true);
    expect(within10(111, 100)).toBe(false);
  });
  it('checks its settings', () => {
    const good = { type: 'low', ohms: 1000, microfarads: 1, freqs: [10, 100, 1000, 10000] };
    expect(checkFilter(good)).toEqual([]);
    expect(checkFilter({ ...good, swap: true, showGraph: true, showCutoff: true, expect: { cutoff: 159, points: [{ at: 100, percent: 85 }, { at: 1000, percent: 16 }] } })).toEqual([]);
    expect(checkFilter({ ...good, ohms: [100, 1000, 10000], target: 1600, hide: ['percent'] })).toEqual([]);
    expect(checkFilter({ ...good, type: 'band' })).toHaveLength(1);
    expect(checkFilter({ ...good, freqs: [0, 100] })).toHaveLength(1);
    expect(checkFilter({ ...good, showCutoff: true })).toHaveLength(1);
    expect(checkFilter({ ...good, showGraph: true, showCutoff: true, hide: true })).toHaveLength(1);
    expect(checkFilter({ ...good, target: 1600 })).toHaveLength(1);
    expect(checkFilter({ ...good, ohms: [100, 1000], target: 50000 })).toHaveLength(1);
    expect(checkFilter({ ...good, ohms: [100, 1000], still: true })).toHaveLength(1);
    expect(checkFilter({ ...good, swap: true, still: true })).toHaveLength(1);
    expect(checkFilter({ ...good, ohms: [1000, 100] })).toHaveLength(1);
    expect(checkFilter({ ...good, expect: { cutoff: 200 } })).toHaveLength(1);
    expect(checkFilter({ ...good, expect: { points: [{ at: 100, percent: 60 }] } })).toHaveLength(1);
    expect(checkFilter({ ...good, expect: { points: [{ at: 150, percent: 72 }] } })).toHaveLength(1);
    expect(checkFilter({ ...good, type: 'high', expect: { points: [{ at: 1000, percent: 99 }] } })).toEqual([]);
  });
});

describe('events', () => {
  it('lists every event the pictures send', () => {
    for (const ev of ['freq-50', 'freq-0', 'slide', 'dc', 'more-current', 'less-current', 'same-current', 'switched-on', 'switched-off', 'settled', 'died-away', 'low-pass', 'high-pass', 'r-1000', 'c-0.47', 'c-0.0047', 'on-target', 'at-cutoff'])
      expect(FILTERS_EVENTS.some((p) => p.test(ev)), ev).toBe(true);
    expect(FILTERS_EVENTS.some((p) => p.test('band-pass'))).toBe(false);
  });
});
