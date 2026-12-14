import { describe, expect, it } from 'vitest';
import { bandsFor, readBands } from './bands';
import { formatWireOhms, wireOhms } from './wire';

describe('resistance of a wire', () => {
  const base = { length: 1, thickness: 'thin', metal: 'copper' };

  it('doubles when the length doubles', () => {
    expect(wireOhms(base)).toBeCloseTo(0.2, 6);
    expect(wireOhms({ ...base, length: 2 })).toBeCloseTo(0.4, 6);
    expect(wireOhms({ ...base, length: 4 })).toBeCloseTo(0.8, 6);
  });

  it('halves each time the wire gets one step thicker', () => {
    expect(wireOhms({ ...base, thickness: 'medium' })).toBeCloseTo(0.1, 6);
    expect(wireOhms({ ...base, thickness: 'thick' })).toBeCloseTo(0.05, 6);
  });

  it('depends on the metal', () => {
    expect(wireOhms({ ...base, metal: 'iron' })).toBeCloseTo(1, 6);
    expect(wireOhms({ ...base, metal: 'nichrome' })).toBeCloseTo(10, 6);
    expect(wireOhms({ length: 4, thickness: 'thin', metal: 'nichrome' })).toBeCloseTo(40, 6);
  });

  it('shows small values with two decimals', () => {
    expect(formatWireOhms(0.05)).toBe('0.05 Ω');
    expect(formatWireOhms(0.2)).toBe('0.20 Ω');
    expect(formatWireOhms(2.5)).toBe('2.5 Ω');
    expect(formatWireOhms(40)).toBe('40 Ω');
  });
});

describe('choosing bands for a value', () => {
  it('finds the two digits and the multiplier', () => {
    expect(bandsFor(4700)).toEqual(['yellow', 'violet', 'red']);
    expect(bandsFor(470)).toEqual(['yellow', 'violet', 'brown']);
    expect(bandsFor(47)).toEqual(['yellow', 'violet', 'black']);
    expect(bandsFor(10)).toEqual(['brown', 'black', 'black']);
    expect(bandsFor(1000)).toEqual(['brown', 'black', 'red']);
    expect(bandsFor(1_000_000)).toEqual(['brown', 'black', 'green']);
    expect(bandsFor(4.7)).toEqual(['yellow', 'violet', 'gold']);
  });

  it('agrees with reading the bands back', () => {
    for (const ohms of [10, 22, 150, 330, 1000, 2200, 4700, 10_000, 56_000, 100_000, 820_000, 1_000_000]) {
      const bands = bandsFor(ohms);
      expect(bands).not.toBeNull();
      expect(readBands([...(bands as string[]), 'gold']).ohms).toBeCloseTo(ohms, 6);
    }
  });

  it('gives up on values two digits cannot show', () => {
    expect(bandsFor(123)).toBeNull();
    expect(bandsFor(0)).toBeNull();
  });
});
