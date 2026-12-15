import { describe, expect, it } from 'vitest';
import {
  MAINS_INFO,
  SUPPLY_EVENTS,
  checkMains,
  checkRectifier,
  checkRegulator,
  checkTransformer,
  conductEvent,
  conducting,
  formatAmps,
  formatWatts,
  rectifiedAt,
  rectifiedPeak,
  rectifierState,
  rectifierTrace,
  regulatorOutAt,
  regulatorState,
  transformerState,
} from './supply';

describe('the ideal transformer', () => {
  const base = { volts: 120, primary: 100, secondary: 10, loadOhms: 24, dc: false };
  it('scales the voltage by the turns ratio', () => {
    expect(transformerState(base)).toEqual({ outVolts: 12, outAmps: 0.5, inAmps: 0.05, watts: 6, kind: 'step-down' });
  });
  it('steps up: more volts out, more current in, same power', () => {
    const s = transformerState({ ...base, volts: 12, primary: 10, secondary: 100, loadOhms: 1200 });
    expect(s.kind).toBe('step-up');
    expect(s.outVolts).toBe(120);
    expect(s.outAmps).toBe(0.1);
    expect(s.watts).toBe(12);
    expect(s.inAmps).toBe(1);
  });
  it('passes nothing on with DC', () => {
    expect(transformerState({ ...base, dc: true })).toMatchObject({ outVolts: 0, outAmps: 0, watts: 0 });
  });
  it('calls equal turns "same"', () => {
    expect(transformerState({ ...base, secondary: 100 }).kind).toBe('same');
  });
});

describe('rectifiers', () => {
  const setup = { type: 'bridge' as const, peak: 17, freq: 60, microfarads: 1000, loadOhms: 100 };
  it('loses about 0.7 V per diode in the path', () => {
    expect(rectifiedPeak('half', 12)).toBe(11.3);
    expect(rectifiedPeak('bridge', 12)).toBe(10.6);
    expect(rectifiedPeak('bridge', 1)).toBe(0);
  });
  it('half-wave blocks the second half; a bridge turns it the right way up', () => {
    const quarter = 1 / 60 / 4;
    expect(rectifiedAt('half', 12, 60, quarter)).toBeCloseTo(11.3);
    expect(rectifiedAt('half', 12, 60, 3 * quarter)).toBe(0);
    expect(rectifiedAt('bridge', 12, 60, 3 * quarter)).toBeCloseTo(10.6);
  });
  it('works out ripple as I ÷ (2f × C) for a bridge', () => {
    // I = 15.6 / 100 = 0.156 A; 0.156 / (120 × 0.001) = 1.3 V
    const s = rectifierState(setup);
    expect(s.outPeak).toBe(15.6);
    expect(s.ripple).toBe(1.3);
    expect(s.average).toBe(14.95);
    expect(s.smooth).toBe(true);
    expect(s.bumpsPerSecond).toBe(120);
  });
  it('doubles the ripple for half-wave', () => {
    const s = rectifierState({ ...setup, type: 'half' });
    expect(s.outPeak).toBe(16.3);
    expect(s.ripple).toBeCloseTo(16.3 / 100 / (60 * 0.001), 2);
  });
  it('more load (less resistance) means more ripple; more capacitance means less', () => {
    expect(rectifierState({ ...setup, loadOhms: 50 }).ripple).toBeGreaterThan(rectifierState(setup).ripple);
    expect(rectifierState({ ...setup, microfarads: 2200 }).ripple).toBeLessThan(rectifierState(setup).ripple);
  });
  it('with no capacitor the output falls to 0, and the ripple is capped at the peak', () => {
    const none = rectifierState({ ...setup, microfarads: 0 });
    expect(none.ripple).toBe(15.6);
    expect(none.average).toBeCloseTo((2 * 15.6) / Math.PI, 2);
    expect(none.smooth).toBe(false);
    expect(rectifierState({ ...setup, microfarads: 1, loadOhms: 10 }).ripple).toBe(15.6);
  });
  it('draws a trace that stays near the top with a big capacitor and touches 0 without one', () => {
    const smooth = rectifierTrace(setup);
    expect(Math.max(...smooth)).toBeCloseTo(15.6, 1);
    expect(Math.min(...smooth)).toBeGreaterThan(15.6 - 1.3 - 0.01);
    expect(Math.min(...rectifierTrace({ ...setup, microfarads: 0 }))).toBe(0);
    expect(smooth.every(Number.isFinite)).toBe(true);
  });
  it('knows which diodes conduct on each half', () => {
    expect(conducting('half', 1)).toEqual(['d1']);
    expect(conducting('half', 2)).toEqual([]);
    expect(conducting('bridge', 1)).toEqual(['d1', 'd4']);
    expect(conducting('bridge', 2)).toEqual(['d2', 'd3']);
    expect(conductEvent('bridge', 2)).toBe('conduct-d2-d3');
    expect(conductEvent('half', 2)).toBe('conduct-none');
  });
});

describe('the linear regulator', () => {
  const r = { vout: 5, dropout: 2, vin: 9, wobble: 1, milliamps: 100 };
  it('holds 5 V and turns the spare voltage into heat', () => {
    expect(regulatorState(r)).toEqual({ lowestIn: 8.5, regulating: true, outVolts: 5, watts: 0.4 });
  });
  it('drops out without 2 V to spare, even at the bottom of the wobble', () => {
    const s = regulatorState({ ...r, vin: 7 });
    expect(s.regulating).toBe(false);
    expect(s.outVolts).toBe(4.5);
    expect(regulatorState({ ...r, vin: 5, wobble: 0 })).toMatchObject({ regulating: false, outVolts: 3 });
    expect(regulatorState({ ...r, vin: 7, wobble: 0 }).regulating).toBe(true);
  });
  it('makes more heat with more spare voltage and more current', () => {
    expect(regulatorState({ ...r, vin: 12, milliamps: 500 }).watts).toBe(3.5);
  });
  it('gives a flat output trace when regulating', () => {
    for (const p of [0, 0.25, 0.5, 0.75]) expect(regulatorOutAt(r, p)).toBe(5);
    expect(regulatorOutAt({ ...r, vin: 7 }, 0.75)).toBeCloseTo(4.5);
  });
});

describe('formatting', () => {
  it('prints currents and powers in the unit that reads best', () => {
    expect(formatAmps(0.05)).toBe('50 mA');
    expect(formatAmps(1.5)).toBe('1.5 A');
    expect(formatWatts(0.4)).toBe('0.4 W');
    expect(formatWatts(0.045)).toBe('45 mW');
  });
});

describe('checking transformer pictures', () => {
  it('accepts a good one with the right numbers', () => {
    expect(checkTransformer({ volts: 120, primary: 100, secondary: 10, loadOhms: 24, turnsList: [5, 10, 20, 200], dcButton: true, expect: { outVolts: 12, outAmps: 0.5, inAmps: 0.05, watts: 6 } })).toEqual([]);
    expect(checkTransformer({ dc: true, expect: { outVolts: 0 } })).toEqual([]);
    expect(checkTransformer({ hide: ['inAmps', 'watts'] })).toEqual([]);
  });
  it('rejects wrong numbers and bad settings', () => {
    expect(checkTransformer({ volts: 120, primary: 100, secondary: 10, expect: { outVolts: 1200 } })[0]).toMatch(/outVolts = 12 V/);
    expect(checkTransformer({ colour: 'red' })[0]).toMatch(/not a setting/);
    expect(checkTransformer({ primary: 2.5 })[0]).toMatch(/whole number/);
    expect(checkTransformer({ secondary: 10, turnsList: [5, 20] })[0]).toMatch(/not in "turnsList"/);
    expect(checkTransformer({ turnsList: [20, 10] }).join()).toMatch(/lowest to highest/);
    expect(checkTransformer({ slider: 'primary' })[0]).toMatch(/only applies/);
    expect(checkTransformer({ dc: true, expect: { watts: 0 } })[0]).toMatch(/does not apply/);
    expect(checkTransformer({ hide: ['volts'] })[0]).toMatch(/"hide"/);
  });
});

describe('checking rectifier pictures', () => {
  it('accepts a good one with the right numbers', () => {
    expect(checkRectifier({ type: 'bridge', peak: 17, caps: [0, 100, 470, 1000], loads: [50, 100, 200], startCap: 1000, startLoad: 100, expect: { outPeak: 15.6, ripple: 1.3 } })).toEqual([]);
    expect(checkRectifier({ type: 'half', peak: 12, steps: true, freq: 50, expect: { outPeak: 11.3 } })).toEqual([]);
  });
  it('rejects wrong numbers and bad settings', () => {
    expect(checkRectifier({ type: 'bridge', peak: 12, expect: { outPeak: 11.3 } })[0]).toMatch(/outPeak = 10.6 V/);
    expect(checkRectifier({ peak: 12 })[0]).toMatch(/"type"/);
    expect(checkRectifier({ type: 'half', freq: 55 })[0]).toMatch(/50 or 60/);
    expect(checkRectifier({ type: 'half', caps: [0, 100], startCap: 47 })[0]).toMatch(/not one of the "caps"/);
    expect(checkRectifier({ type: 'half', loads: [0] })[0]).toMatch(/positive/);
    expect(checkRectifier({ type: 'half', steps: true, still: true })[0]).toMatch(/still/);
  });
});

describe('checking regulator pictures', () => {
  it('accepts a good one with the right numbers', () => {
    expect(checkRegulator({ vins: [5, 7, 9, 12], loads: [100, 250, 500], wobble: 1, maxWatts: 1, expect: [{ vin: 9, milliamps: 100, outVolts: 5, watts: 0.4 }, { vin: 5, milliamps: 100, outVolts: 2.5 }] })).toEqual([]);
  });
  it('rejects wrong numbers and bad settings', () => {
    expect(checkRegulator({ vins: [9], loads: [100], expect: [{ vin: 9, milliamps: 100, watts: 0.9 }] })[0]).toMatch(/heat is 0.4 W/);
    expect(checkRegulator({ vins: [9], expect: [{ vin: 12, milliamps: 100, outVolts: 5 }] })[0]).toMatch(/not one of the "vins"/);
    expect(checkRegulator({ vins: [1], wobble: 3 })[0]).toMatch(/below 0 V/);
    expect(checkRegulator({ expect: { vin: 9 } })[0]).toMatch(/list/);
    expect(checkRegulator({ hide: true, maxWatts: 0 })[0]).toMatch(/maxWatts/);
  });
});

describe('checking mains pictures', () => {
  it('accepts good settings', () => {
    expect(checkMains({ tap: true, show: ['socket', 'adapter', 'unplugged'], names: true })).toEqual([]);
    expect(checkMains({})).toEqual([]);
  });
  it('rejects bad settings', () => {
    expect(checkMains({ show: ['socket', 'socket'] })[0]).toMatch(/twice/);
    expect(checkMains({ show: ['kitchen'] })[0]).toMatch(/"show"/);
    expect(checkMains({ hide: true })[0]).toMatch(/tap/);
  });
  it('never treats the neutral wire as safe', () => {
    expect(MAINS_INFO.neutral.dangerous).toBe(true);
    expect(MAINS_INFO.capacitor.dangerous).toBe(true);
  });
});

describe('events', () => {
  it('match every event the pictures send', () => {
    const sent = ['slide', 'turns-200', 'step-up', 'step-down', 'dc', 'ac', 'half-1', 'half-2', 'conduct-d1-d4', 'conduct-d1', 'conduct-none', 'cap-470', 'cap-0', 'load-100', 'ripple-1.3', 'smooth', 'vin-7.5', 'regulating', 'dropped-out', 'hot', 'part-live', 'part-capacitor'];
    for (const e of sent) expect(SUPPLY_EVENTS.some((r) => r.test(e)), e).toBe(true);
    expect(SUPPLY_EVENTS.some((r) => r.test('part-kettle'))).toBe(false);
  });
});
