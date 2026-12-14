import { describe, expect, it } from 'vitest';
import { CAPS_EVENTS, capTotal, charge, checkBucket, checkCapSum, checkRipple, formatCharge, formatFarads, parallelTotal, rippleOf, seriesTotal, smoothedTrace, supplyAt } from './caps';

describe('charge on a capacitor', () => {
  it('is capacitance times voltage', () => {
    expect(charge(100, 6)).toBe(600);
    expect(charge(100, 12)).toBe(1200);
    expect(charge(470, 6)).toBe(2820);
    expect(charge(0.1, 5)).toBeCloseTo(0.5, 9);
  });
});

describe('capacitors combined', () => {
  it('add in parallel', () => {
    expect(parallelTotal([10, 22])).toBe(32);
    expect(parallelTotal([10, 22, 47])).toBe(79);
    expect(capTotal('parallel', [100, 100])).toBe(200);
  });

  it('come to less than the smallest in series', () => {
    expect(seriesTotal([10, 10])).toBeCloseTo(5, 9);
    expect(seriesTotal([10, 22])).toBeCloseTo(6.875, 9);
    expect(seriesTotal([30, 60])).toBeCloseTo(20, 9);
    expect(seriesTotal([10, 22, 47])).toBeLessThan(10);
    expect(capTotal('series', [12, 12, 12])).toBeCloseTo(4, 9);
  });
});

describe('smoothing a bumpy supply', () => {
  it('has humps from zero to the peak', () => {
    expect(supplyAt(12, 10, 0)).toBeCloseTo(0, 9);
    expect(supplyAt(12, 10, 5)).toBeCloseTo(12, 9);
    expect(supplyAt(12, 10, 10)).toBeCloseTo(0, 9);
    expect(supplyAt(12, 10, 15)).toBeCloseTo(12, 9);
  });

  it('follows the supply exactly when there is no capacitor', () => {
    const trace = smoothedTrace(12, 10, 100, 0, 2, 100);
    expect(trace).toHaveLength(201);
    expect(trace[50]).toBeCloseTo(12, 6);
    expect(trace[100]).toBeCloseTo(0, 6);
    expect(rippleOf(12, 10, 100, 0)).toEqual({ lowest: 0, ripple: 12, smooth: false });
  });

  it('never falls below the supply, and never rises above the peak', () => {
    const trace = smoothedTrace(12, 10, 100, 470, 3, 200);
    trace.forEach((v, i) => {
      expect(v).toBeGreaterThanOrEqual(supplyAt(12, 10, i * 0.05) - 1e-9);
      expect(v).toBeLessThanOrEqual(12 + 1e-9);
    });
  });

  it('droops less with a bigger capacitor', () => {
    const sizes = [0, 100, 470, 1000, 4700].map((c) => rippleOf(12, 10, 100, c));
    for (let i = 1; i < sizes.length; i++) {
      expect(sizes[i].ripple).toBeLessThan(sizes[i - 1].ripple);
      expect(sizes[i].lowest).toBeGreaterThan(sizes[i - 1].lowest);
    }
    expect(sizes[1].smooth).toBe(false);
    expect(sizes[4].smooth).toBe(true);
    for (const s of sizes) expect(s.lowest + s.ripple).toBeCloseTo(12, 9);
  });

  it('droops more with a heavier load', () => {
    expect(rippleOf(12, 10, 50, 470).ripple).toBeGreaterThan(rippleOf(12, 10, 500, 470).ripple);
  });

  it('is close to the usual estimate when the ripple is small', () => {
    // Fall ≈ peak × time between humps ÷ (R × C): 12 × 10 ms ÷ 470 ms ≈ 0.26 V, a little less in practice.
    const r = rippleOf(12, 10, 100, 4700);
    expect(r.ripple).toBeGreaterThan(0.1);
    expect(r.ripple).toBeLessThan(0.3);
  });
});

describe('written values', () => {
  it('uses the unit a part would be marked with', () => {
    expect(formatFarads(100)).toBe('100 µF');
    expect(formatFarads(4700)).toBe('4,700 µF');
    expect(formatFarads(6.875)).toBe('6.88 µF');
    expect(formatFarads(0.1)).toBe('100 nF');
    expect(formatFarads(0.000022)).toBe('22 pF');
    expect(formatCharge(600)).toBe('600 µC');
    expect(formatCharge(0.5)).toBe('0.5 µC');
    expect(formatCharge(0.0001)).toBe('0.1 nC');
    expect(formatCharge(0)).toBe('0 µC');
  });
});

describe('checking a picture', () => {
  it('accepts well-formed settings', () => {
    expect(checkBucket({ farads: [47, 100, 220], volts: [3, 6, 12], startFarads: 100, startVolts: 6, expect: 600 })).toEqual([]);
    expect(checkBucket({ farads: 100, volts: 6, hide: true })).toEqual([]);
    expect(checkBucket({ compare: [{ id: 'p', label: 'Bucket 1', farads: 100, volts: 3 }, { id: 'q', label: 'Bucket 2', farads: 47, volts: 9 }], expect: { p: 300, q: 423 } })).toEqual([]);
    expect(checkCapSum({ values: [10, 22], expect: 32 })).toEqual([]);
    expect(checkCapSum({ values: [10, 22], mode: 'series', fixed: true, expect: 6.88 })).toEqual([]);
    expect(checkCapSum({ values: [10, 22], sliders: true, choices: [10, 22, 47] })).toEqual([]);
    const r = rippleOf(12, 10, 100, 470);
    expect(checkRipple({ peak: 12, period: 10, load: 100, caps: [0, 100, 470, 4700], startCap: 470, expect: { lowest: r.lowest, ripple: r.ripple } })).toEqual([]);
    expect(checkRipple({ caps: [0, 470] })).toEqual([]);
  });

  it('names what is wrong', () => {
    expect(checkBucket({ farads: 100, volts: 6, expect: 500 })).toHaveLength(1);
    expect(checkBucket({ farads: [47, 100], volts: 6, startFarads: 220 })).toHaveLength(1);
    expect(checkBucket({ farads: 100, volts: 6, colour: 'red' })).toHaveLength(1);
    expect(checkBucket({ compare: [{ id: 'p', label: 'One', farads: 100, volts: 3 }] })).toHaveLength(1);
    expect(checkCapSum({ values: [10] })).not.toEqual([]);
    expect(checkCapSum({ values: [10, 22], mode: 'series', expect: 32 })).toHaveLength(1);
    expect(checkCapSum({ values: [10, 33], sliders: true, choices: [10, 22] })).toHaveLength(1);
    expect(checkRipple({ peak: 12 })).not.toEqual([]);
    expect(checkRipple({ caps: [0, 470], startCap: 100 })).toHaveLength(1);
    expect(checkRipple({ caps: [0, 470], expect: { lowest: 5, ripple: 7 } })).toHaveLength(2);
  });
});

describe('events', () => {
  const sent = (name: string) => CAPS_EVENTS.some((p) => p.test(name));
  it('covers everything the pictures send', () => {
    for (const name of ['slide', 'cv-100-6', 'cv-0.1-4.5', 'charge-600', 'charge-0.5', 'mode-series', 'mode-parallel', 'total-32', 'total-6.88', 'cap-0', 'cap-470', 'ripple-1.6', 'ripple-12', 'smooth']) expect(sent(name), name).toBe(true);
    for (const name of ['cv-100', 'charge-', 'mode-both', 'ripple-x', 'smoothed']) expect(sent(name), name).toBe(false);
  });
});
