import { describe, expect, it } from 'vitest';
import { DIODE_EVENTS, LED_VF, checkDiodeParts, checkIvCurve, diodeMilliamps, formatMilliamps, formatOhmsRough, ledAmps, ledResistor, partMilliamps, resistorWatts, trim } from './diode';

describe('the diode curve', () => {
  it('passes exactly 10 mA at the forward voltage and doubles every 0.05 V', () => {
    expect(diodeMilliamps(0.7, 0.7)).toBe(10);
    expect(diodeMilliamps(0.75, 0.7)).toBeCloseTo(20, 2);
    expect(diodeMilliamps(0.8, 0.7)).toBeCloseTo(40, 2);
    expect(diodeMilliamps(0.65, 0.7)).toBeCloseTo(5, 2);
    expect(diodeMilliamps(0.5, 0.7)).toBeCloseTo(0.625, 2);
  });

  it('passes nothing at zero or in reverse', () => {
    expect(diodeMilliamps(0, 0.7)).toBe(0);
    expect(diodeMilliamps(-5, 0.7)).toBe(0);
    expect(diodeMilliamps(0.2, 0.7)).toBeLessThan(0.05);
  });

  it('gives an LED its color\'s forward voltage and a gentler knee', () => {
    const red = { kind: 'led' as const, color: 'red' };
    expect(partMilliamps(red, LED_VF.red)).toBe(10);
    expect(partMilliamps(red, 2.1)).toBeCloseTo(20, 2);
    expect(partMilliamps(red, 1.8)).toBeCloseTo(2.5, 2);
    expect(partMilliamps(red, 1.0)).toBeLessThan(0.05);
    expect(partMilliamps({ kind: 'led', color: 'blue' }, 3)).toBe(10);
    expect(partMilliamps({ kind: 'led', color: 'blue' }, 2)).toBeLessThan(0.05);
  });

  it('draws a resistor as a straight line through zero', () => {
    const r = { kind: 'resistor' as const, ohms: 70 };
    expect(partMilliamps(r, 0.7)).toBeCloseTo(10);
    expect(partMilliamps(r, 1.4)).toBeCloseTo(20);
    expect(partMilliamps(r, -0.7)).toBeCloseTo(-10);
  });
});

describe('LED resistor sums', () => {
  it('finds the resistor from what is left of the supply', () => {
    expect(ledResistor(9, 2, 0.02)).toBeCloseTo(350);
    expect(ledResistor(5, 3, 0.01)).toBeCloseTo(200);
  });

  it('finds the current through a chosen resistor', () => {
    expect(ledAmps(9, 2, 390)).toBeCloseTo(0.01795, 4);
    expect(ledAmps(1.5, 2, 100)).toBe(0);
  });

  it('finds the heat in the resistor', () => {
    expect(resistorWatts(0.02, 350)).toBeCloseTo(0.14);
  });
});

describe('wording', () => {
  it('formats readings', () => {
    expect(formatMilliamps(0.01)).toBe('about 0 mA');
    expect(formatMilliamps(0.625)).toBe('0.63 mA');
    expect(formatMilliamps(10)).toBe('10 mA');
    expect(formatMilliamps(160)).toBe('160 mA');
    expect(formatOhmsRough(70)).toBe('70 Ω');
    expect(formatOhmsRough(1120)).toBe('1.1 kΩ');
    expect(trim(0.7)).toBe('0.7');
    expect(trim(-1)).toBe('-1');
  });
});

describe('checking a picture', () => {
  const parts = [
    { id: 'd', kind: 'diode', label: 'Diode' },
    { id: 'r', kind: 'resistor', label: '70 Ω resistor', ohms: 70 },
  ];

  it('accepts a sound graph and its expected readings', () => {
    expect(checkIvCurve({ parts, volts: [0, 0.5, 0.6, 0.7, 0.8], startVolts: 0.7, expect: { d: 10, r: 10 } })).toEqual([]);
    expect(checkIvCurve({ parts: [{ id: 'l', kind: 'led', color: 'red', label: 'Red LED' }], volts: [-2, 0, 2], reverse: true, startVolts: 2, expect: { l: 10 } })).toEqual([]);
  });

  it('catches a wrong expected reading and bad settings', () => {
    expect(checkIvCurve({ parts, volts: [0.5, 0.7], expect: { d: 10 } }).join(' ')).toMatch(/expects 10/);
    expect(checkIvCurve({ parts, volts: [0.7, 0.5] }).join(' ')).toMatch(/lowest to highest/);
    expect(checkIvCurve({ parts, volts: [-1, 0.5] }).join(' ')).toMatch(/reverse/);
    expect(checkIvCurve({ parts, volts: [0.5], startVolts: 0.6 }).join(' ')).toMatch(/starting voltage/);
    expect(checkIvCurve({ parts: [{ id: 'r', kind: 'resistor', label: 'R' }], volts: 1 }).join(' ')).toMatch(/ohms/);
    expect(checkIvCurve({ parts, volts: 1, wobble: true }).join(' ')).toMatch(/wobble/);
    expect(checkIvCurve({ volts: 1 }).join(' ')).toMatch(/one to three/);
  });

  it('checks a parts picture', () => {
    expect(checkDiodeParts({ items: [{ id: 'p', kind: 'diode' }, { id: 'q', kind: 'led', color: 'blue' }, { id: 'z', kind: 'zener' }], symbol: true, names: true, arrow: true })).toEqual([]);
    expect(checkDiodeParts({ items: [{ id: 'p', kind: 'led' }], ends: true, hide: true })).toEqual([]);
    expect(checkDiodeParts({ items: [{ id: 'p', kind: 'diode', color: 'red' }] }).join(' ')).toMatch(/color/);
    expect(checkDiodeParts({ items: [{ id: 'p', kind: 'diode' }, { id: 'q', kind: 'led' }], ends: true }).join(' ')).toMatch(/single part/);
    expect(checkDiodeParts({ items: [{ id: 'p', kind: 'diode', label: 'B' }] }).join(' ')).toMatch(/A to D/);
    expect(checkDiodeParts({ items: [{ id: 'p', kind: 'diode' }], hide: true, names: true }).join(' ')).toMatch(/hide/);
    expect(checkDiodeParts({ items: [] }).join(' ')).toMatch(/one to three/);
  });

  it('recognizes every event', () => {
    for (const ev of ['slide', 'point-0.7', 'point--1', 'point-2', 'knee-d', 'steep-led1', 'part-q', 'end-anode', 'end-cathode']) expect(DIODE_EVENTS.some((p) => p.test(ev)), ev).toBe(true);
    expect(DIODE_EVENTS.some((p) => p.test('end-middle'))).toBe(false);
  });
});
