import { describe, expect, it } from 'vitest';
import { RC_EVENTS, capAmps, capVolts, checkCurves, checkRc, curveHeight, formatFarads, formatJoules, formatSeconds, formatSmallAmps, niceStep, percentAfter, rcEventNumber, rcStart, storedCharge, storedEnergy, timeConstant, timeToReach, voltsAfter } from './rc';

describe('a capacitor charging through a resistor', () => {
  const tau = timeConstant(10_000, 100e-6);

  it('has a time constant of R times C', () => {
    expect(tau).toBeCloseTo(1, 9);
    expect(timeConstant(1000, 470e-6)).toBeCloseTo(0.47, 9);
  });

  it('gets 63% of the way in one time constant and is all but full after five', () => {
    expect(voltsAfter(0, 10, tau, 1)).toBeCloseTo(6.321, 3);
    expect(voltsAfter(0, 10, tau, 2)).toBeCloseTo(8.647, 3);
    expect(voltsAfter(0, 10, tau, 5)).toBeCloseTo(9.933, 3);
    expect([1, 2, 3, 4, 5].map(percentAfter)).toEqual([63, 86, 95, 98, 99]);
  });

  it('starts from wherever it was', () => {
    expect(voltsAfter(4, 10, tau, 0)).toBe(4);
    expect(voltsAfter(4, 10, tau, 1)).toBeCloseTo(10 - 6 * Math.exp(-1), 9);
    expect(capVolts('hold', 4, 10, tau, 3)).toBe(4);
  });

  it('discharges along the same curve, mirrored', () => {
    expect(capVolts('discharge', 10, 10, tau, 1)).toBeCloseTo(3.679, 3);
    expect(capVolts('discharge', 10, 10, tau, 1) + capVolts('charge', 0, 10, tau, 1)).toBeCloseTo(10, 9);
  });

  it('draws the most current at the first instant, and none when full', () => {
    expect(capAmps('charge', 0, 9, 9000)).toBeCloseTo(0.001, 9);
    expect(capAmps('charge', 9, 9, 9000)).toBe(0);
    expect(capAmps('discharge', 9, 9, 9000)).toBeCloseTo(-0.001, 9);
    expect(capAmps('hold', 5, 9, 9000)).toBe(0);
  });

  it('reaches a threshold after a time set by R times C', () => {
    expect(timeToReach(0, 10, 6.321, 1)).toBeCloseTo(1, 3);
    expect(timeToReach(0, 9, 4.5, 2)).toBeCloseTo(2 * Math.log(2), 9);
    expect(timeToReach(9, 0, 4.5, 2)).toBeCloseTo(2 * Math.log(2), 9);
    expect(timeToReach(0, 9, 9, 2)).toBeNull();
    expect(timeToReach(0, 9, 12, 2)).toBeNull();
    expect(timeToReach(5, 9, 3, 2)).toBeNull();
  });

  it('stores charge C × V and energy ½ × C × V²', () => {
    expect(storedCharge(100e-6, 9)).toBeCloseTo(900e-6, 12);
    expect(storedEnergy(100e-6, 9)).toBeCloseTo(0.00405, 9);
    expect(storedEnergy(1000e-6, 300)).toBeCloseTo(45, 9);
  });
});

describe('writing values out', () => {
  it('uses the units printed on real parts', () => {
    expect(formatFarads(100e-6)).toBe('100 µF');
    expect(formatFarads(4700e-6)).toBe('4,700 µF');
    expect(formatFarads(100e-9)).toBe('100 nF');
    expect(formatFarads(22e-12)).toBe('22 pF');
    expect(formatFarads(1)).toBe('1 F');
    expect(formatSeconds(4.7)).toBe('4.7 s');
    expect(formatSeconds(0.47)).toBe('470 ms');
    expect(formatSeconds(0)).toBe('0 s');
    expect(formatSmallAmps(0.00045)).toBe('450 µA');
    expect(formatSmallAmps(-0.0045)).toBe('−4.5 mA');
    expect(formatSmallAmps(0.00000002, 0.001)).toBe('0 mA');
    expect(formatSmallAmps(0.00009, 0.001)).toBe('0.09 mA');
    expect(formatJoules(0.00405)).toBe('4.05 mJ');
    expect(formatJoules(45)).toBe('45 J');
    expect(rcEventNumber(2.3026)).toBe('2.3');
    expect(rcEventNumber(100)).toBe('100');
  });

  it('picks tidy axis steps', () => {
    expect(niceStep(10)).toBe(2);
    expect(niceStep(9)).toBe(2);
    expect(niceStep(5)).toBe(1);
    expect(niceStep(0.5)).toBeCloseTo(0.1, 9);
  });
});

describe('the rc picture', () => {
  it('starts at rest', () => {
    expect(rcStart({ volts: 9, ohms: 10000, farads: 100e-6 })).toMatchObject({ mode: 'discharge', capacitor: 0, span: 5 });
    expect(rcStart({ volts: 9, start: 'full' })).toMatchObject({ mode: 'charge', capacitor: 9 });
    expect(rcStart({ hold: true })).toMatchObject({ mode: 'hold', capacitor: 0 });
    expect(rcStart({ ohms: [1000, 2000], startOhms: 2000 }).ohms).toBe(2000);
  });

  it('accepts a good config and confirms the numbers a lesson quotes', () => {
    expect(checkRc({ volts: 10, ohms: 10000, farads: 100e-6, span: 6, graph: true, marks: true, threshold: 5, expect: { tau: 1, reach: 0.693, energy: 0.005, at: { 1: 6.32, 5: 9.93 } } })).toEqual([]);
    expect(checkRc({ volts: 9, ohms: [1000, 10000], startOhms: 10000, farads: 100e-6, start: 'full', expect: { at: { 1: 3.31 } } })).toEqual([]);
    expect(checkRc({ volts: 10, controls: false, mode: 'charge', at: 1, hide: ['volts'], expect: { at: { 1: 6.32 } } })).toEqual([]);
  });

  it('explains what is wrong with a bad one', () => {
    expect(checkRc({ volt: 9 })[0]).toContain('"volt" is not a setting');
    expect(checkRc({ ohms: [1000, 2000], startOhms: 3000 })[0]).toContain('not one of the ohms choices');
    expect(checkRc({ volts: 9, threshold: 9 })[0]).toContain('below the battery voltage');
    expect(checkRc({ volts: 10, ohms: 10000, farads: 100e-6, expect: { tau: 2 } })[0]).toContain('time constant');
    expect(checkRc({ volts: 10, ohms: 10000, farads: 100e-6, expect: { at: { 1: 5 } } })[0]).toContain('lesson expects 5 V');
    expect(checkRc({ hide: ['everything'] })[0]).toContain('can hide');
    expect(checkRc({ target: 3 })[0]).toContain('needs a threshold');
    expect(checkRc({ mode: 'hold' })[0]).toContain('hold: true');
  });
});

describe('the curves picture', () => {
  it('draws each shape between 0 and 1', () => {
    expect(curveHeight('charge', 1, 5, 1)).toBeCloseTo(0.632, 3);
    expect(curveHeight('discharge', 1, 5, 1)).toBeCloseTo(0.368, 3);
    expect(curveHeight('line-up', 1.5, 5, 1)).toBeCloseTo(0.5, 9);
    expect(curveHeight('line-up', 4, 5, 1)).toBe(1);
    expect(curveHeight('line-down', 4, 5, 1)).toBe(0);
    expect(curveHeight('step-up', 0, 5, 1)).toBe(0);
    expect(curveHeight('step-up', 1, 5, 1)).toBe(1);
    expect(curveHeight('step-down', 1, 5, 1)).toBe(0);
    expect(curveHeight('flat', 3, 5, 1)).toBe(1);
  });

  it('checks its settings', () => {
    expect(checkCurves({ curves: [{ id: 'one', kind: 'charge' }, { id: 'two', kind: 'line-up' }], tap: true })).toEqual([]);
    expect(checkCurves({ curves: [{ id: 'c', kind: 'charge' }], volts: 10, tau: 2, span: 10, grid: true, dots: [2, 4], expect: { at: { 2: 6.32, 4: 8.65 } } })).toEqual([]);
    expect(checkCurves({})[0]).toContain('at least one curve');
    expect(checkCurves({ curves: [{ id: 'c', kind: 'wavy' }] })[0]).toContain('unknown kind');
    expect(checkCurves({ curves: [{ id: 'c', kind: 'charge', label: 'Curve B' }] })[0]).toContain('A to D');
    expect(checkCurves({ curves: [{ id: 'c', kind: 'charge' }], dots: [9] })[0]).toContain('off the graph');
    expect(checkCurves({ curves: [{ id: 'c', kind: 'discharge' }], volts: 10, tau: 2, expect: { at: { 2: 5 } } })[0]).toContain('lesson expects 5 V');
  });
});

describe('events', () => {
  it('are all recognized', () => {
    for (const ev of ['slide', 'mode-charge', 'mode-discharge', 'mode-hold', 'charged', 'discharged', 'flash', 'on-target', 'tau-1', 'tau-5', 'reached-2.3', 'reached-10', 'slide-volts-9', 'slide-ohms-10000', 'slide-farads-0.1', 'curve-two']) {
      expect(RC_EVENTS.some((p) => p.test(ev)), ev).toBe(true);
    }
    expect(RC_EVENTS.some((p) => p.test('tau-6'))).toBe(false);
  });
});
