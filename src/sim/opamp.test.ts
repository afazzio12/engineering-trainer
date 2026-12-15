import { describe, expect, it } from 'vitest';
import {
  IDEAL,
  OPAMP_EVENTS,
  checkOpAmp,
  checkSensor,
  driftSequence,
  feedbackSteps,
  flipsFor,
  follower,
  formatSigned,
  formatTiny,
  inverting,
  ldrOhms,
  loadedDivider,
  nonInverting,
  ntcOhms,
  openLoop,
  opAmpSetup,
  outputRange,
  runLed,
  sensorReading,
  sensorSetup,
  sensorVolts,
  switchPoints,
  type OpAmpLimits,
} from './opamp';

const REAL: OpAmpLimits = { ...IDEAL, margin: 1.5, inputRange: [-9, 7.5] };
const SINGLE: OpAmpLimits = { low: 0, high: 9, margin: 1.5, inputRange: [0, 7.5], gain: 100_000 };

describe('the op-amp with no feedback', () => {
  it('multiplies a tiny difference and slams into a rail', () => {
    const r = openLoop(2.002, 2, IDEAL);
    expect(r.diff).toBeCloseTo(0.002, 9);
    expect(r.wanted).toBeCloseTo(200);
    expect(r).toMatchObject({ out: 9, clipped: true, state: 'high' });
    expect(openLoop(1.998, 2, IDEAL)).toMatchObject({ out: -9, state: 'low' });
  });
  it('sits in the middle only when the inputs are exactly equal', () => {
    expect(openLoop(2, 2, IDEAL)).toMatchObject({ out: 0, state: 'mid', clipped: false });
    expect(openLoop(2.00001, 2, IDEAL)).toMatchObject({ out: 1, state: 'mid' });
  });
  it('stops short of the rails with real limits', () => {
    expect(outputRange(REAL)).toEqual([-7.5, 7.5]);
    expect(openLoop(3, 2, REAL).out).toBe(7.5);
    expect(openLoop(2, 3, SINGLE).out).toBe(1.5);
  });
});

describe('the op-amp with feedback', () => {
  it('a follower copies its input', () => {
    expect(follower(3.3, IDEAL)).toMatchObject({ out: 3.3, gain: 1, clipped: false });
    expect(follower(3.3, IDEAL).diff).toBeCloseTo(3.3e-5, 9);
  });
  it('a non-inverting amplifier has gain 1 + Rf/Rg, and its − input matches its + input', () => {
    const r = nonInverting(0.5, 30_000, 10_000, IDEAL);
    expect(r.gain).toBe(4);
    expect(r.out).toBe(2);
    expect(r.minus).toBeCloseTo(0.5, 4);
  });
  it('an inverting amplifier has gain −Rf/Rin and holds − at 0 V', () => {
    const r = inverting(0.5, 10_000, 20_000, IDEAL);
    expect(r.gain).toBe(-2);
    expect(r.out).toBe(-1);
    expect(Math.abs(r.minus)).toBeLessThan(1e-4);
  });
  it('clips, and then the inputs no longer match', () => {
    const r = inverting(1, 10_000, 100_000, REAL);
    expect(r).toMatchObject({ wanted: -10, out: -7.5, clipped: true });
    expect(r.minus).toBeCloseTo(0.227, 3);
    expect(nonInverting(4, 10_000, 10_000, REAL)).toMatchObject({ out: 7.5, clipped: true });
  });
  it('on a single supply the output cannot go negative', () => {
    expect(inverting(1, 10_000, 10_000, { ...SINGLE, margin: 0 })).toMatchObject({ out: 0, clipped: true });
  });
  it('an input outside the input range gives a wrong output', () => {
    const r = follower(8, SINGLE);
    expect(r.outOfRange).toBe(true);
    expect(r.out).toBe(1.5);
    expect(follower(7, SINGLE)).toMatchObject({ out: 7, outOfRange: false });
  });
});

describe('the loaded divider and the buffer', () => {
  const d = { supply: 9, top: 1000, bottom: 1000, load: 1000 };
  it('sags without the buffer, as in lesson 3.3.4', () => {
    expect(loadedDivider(d, false, IDEAL)).toMatchObject({ divider: 3, load: 3, loadMilliamps: 3 });
    expect(loadedDivider({ ...d, load: 100 }, false, IDEAL).divider).toBe(0.75);
  });
  it('holds its voltage with the buffer', () => {
    expect(loadedDivider(d, true, IDEAL)).toMatchObject({ divider: 4.5, load: 4.5, loadMilliamps: 4.5, fromDividerMilliamps: 0 });
  });
});

describe('the feedback loop step by step', () => {
  it('walks from rest to settled, with the difference shrinking', () => {
    const steps = feedbackSteps(2, 1, IDEAL);
    expect(steps).toHaveLength(7);
    expect(steps.map((s) => s.out)).toEqual([0, 0, 0, 1.2, 1.2, 1.9, 2]);
    expect(steps.map((s) => s.diff)).toEqual([0, 2, 2, 2, 0.8, 0.1, 0.00002]);
    expect(steps[6].says).toContain('20 µV');
  });
  it('with a gain of 2 the output settles at twice the input', () => {
    const steps = feedbackSteps(1, 0.5, IDEAL);
    expect(steps[6].out).toBe(2);
    expect(steps[4].minus).toBe(0.6);
  });
});

describe('formatting', () => {
  it('prints signed and tiny voltages', () => {
    expect(formatSigned(-4.5)).toBe('−4.5 V');
    expect(formatSigned(2.003, 3)).toBe('2.003 V');
    expect(formatTiny(0.002)).toBe('2 mV');
    expect(formatTiny(-0.00002)).toBe('−20 µV');
    expect(formatTiny(0.5)).toBe('0.5 V');
  });
});

describe('checking an op-amp picture', () => {
  it('accepts sound settings and confirms the numbers', () => {
    expect(checkOpAmp({ mode: 'open', plus: [1.998, 2, 2.002], minus: 2, names: true, tap: true, expect: [{ plus: 2.002, out: 9, diff: 0.002 }, { plus: 2, out: 0 }, { plus: 1.998, out: -9 }] })).toEqual([]);
    expect(checkOpAmp({ mode: 'open', plus: [1, 5], minus: 4.5, rails: [0, 9], led: true, expect: { plus: 5, out: 9 } })).toEqual([]);
    expect(checkOpAmp({ mode: 'follower', divider: { top: 1000, bottom: 1000, load: 1000 }, expect: [{ buffer: false, divider: 3 }, { buffer: true, divider: 4.5, load: 4.5, out: 4.5 }] })).toEqual([]);
    expect(checkOpAmp({ mode: 'noninverting', inputs: [0.5, 1], rf: [10_000, 30_000], rg: 10_000, expect: [{ rf: 30_000, input: 0.5, gain: 4, out: 2, vminus: 0.5 }] })).toEqual([]);
    expect(checkOpAmp({ mode: 'inverting', inputs: 0.5, rin: 10_000, rf: [20_000, 47_000], expect: { rf: 20_000, gain: -2, out: -1, vminus: 0 } })).toEqual([]);
    expect(checkOpAmp({ mode: 'inverting', inputs: 1, rin: 10_000, rf: 100_000, limits: true, expect: { out: -7.5, clipped: true } })).toEqual([]);
    expect(checkOpAmp({ mode: 'follower', inputs: [2, 7, 8], rails: [0, 9], limits: true, expect: [{ input: 7, out: 7 }, { input: 8, out: 1.5 }] })).toEqual([]);
    expect(checkOpAmp({ mode: 'steps', inputs: 2 })).toEqual([]);
    expect(checkOpAmp({ mode: 'steps', inputs: 1, rf: 10_000, rg: 10_000 })).toEqual([]);
  });
  it('reports mistakes in plain words', () => {
    expect(checkOpAmp({ mode: 'open', plus: 3 })[0]).toContain('"minus"');
    expect(checkOpAmp({ mode: 'opn' })[0]).toContain('"mode"');
    expect(checkOpAmp({ mode: 'follower', inputs: 1, rf: 1000 })[0]).toContain('follower');
    expect(checkOpAmp({ mode: 'inverting', inputs: 1, rin: 1000, rg: 1000, rf: 1000 })[0]).toContain('rg');
    expect(checkOpAmp({ mode: 'noninverting', inputs: 1, rf: 1000, rg: 1000, expect: { gain: 3 } })[0]).toContain('gain');
    expect(checkOpAmp({ mode: 'noninverting', inputs: [2, 1], rf: 1000, rg: 1000 })[0]).toContain('lowest to highest');
    expect(checkOpAmp({ mode: 'open', plus: 1, minus: 2, colour: 'red' })[0]).toContain('colour');
    expect(checkOpAmp({ mode: 'open', plus: 1, minus: 12 })[0]).toContain('between the rails');
    expect(checkOpAmp({ mode: 'open', plus: 1, minus: 2, inputRange: [0, 5] })[0]).toContain('limits: true');
    expect(checkOpAmp({ mode: 'steps', inputs: 5, rf: 10_000, rg: 10_000 })[0]).toContain('beyond');
    expect(checkOpAmp({ mode: 'open', plus: [1, 2], minus: 2, start: { plus: 3 } })[0]).toContain('starting plus');
    expect(checkOpAmp({ mode: 'open', plus: 1, minus: 2, tap: true, still: true })[0]).toContain('contradict');
    expect(checkOpAmp({ mode: 'follower', inputs: 1, buffer: true })[0]).toContain('divider');
  });
  it('reads the readouts to show', () => {
    expect(opAmpSetup({ mode: 'open', plus: 1, minus: 2 }).readouts).toEqual(['plus', 'minus', 'diff', 'out']);
    expect(opAmpSetup({ mode: 'open', plus: 1, minus: 2, hide: ['diff'] }).readouts).toEqual(['plus', 'minus', 'out']);
    expect(opAmpSetup({ mode: 'open', plus: 1, minus: 2, hide: true }).readouts).toEqual([]);
    expect(opAmpSetup({ mode: 'follower', inputs: 1, show: ['current'] }).readouts).toEqual(['current']);
  });
});

describe('sensors', () => {
  it('follows the LDR and thermistor tables, and joins them smoothly', () => {
    expect(ldrOhms(0)).toBe(100_000);
    expect(ldrOhms(50)).toBe(5_000);
    expect(ldrOhms(100)).toBe(200);
    expect(ldrOhms(37.5)).toBeCloseTo(10_000, 0);
    expect(ntcOhms(25)).toBe(10_000);
    expect(ntcOhms(0)).toBe(33_000);
    expect(ntcOhms(80)).toBe(1_200);
  });
  it('turns resistance into a voltage, rising or falling with light depending on position', () => {
    expect(sensorVolts(9, 5000, 10_000, 'top')).toBe(6);
    expect(sensorVolts(9, 5000, 10_000, 'bottom')).toBe(3);
    const top = sensorSetup({});
    expect(sensorReading(top, 'dark').volts).toBeCloseTo(0.818, 3);
    expect(sensorReading(top, 'bright').volts).toBeCloseTo(8.182, 3);
  });
  it('lights the LED in the dark with the sensor at the bottom', () => {
    const s = sensorSetup({ stage: 'switch' });
    expect(s.position).toBe('bottom');
    expect(sensorReading(s, 'dark').high).toBe(true);
    expect(sensorReading(s, 'dim').high).toBe(true);
    expect(sensorReading(s, 'room').high).toBe(false);
  });
  it('flickers with one threshold and settles with hysteresis', () => {
    expect(driftSequence(4.5)).toHaveLength(60);
    expect(driftSequence(4.5)).toEqual(driftSequence(4.5));
    expect(flipsFor(4.5, 0)).toBe(7);
    expect(flipsFor(4.5, 0.1)).toBe(5);
    expect(flipsFor(4.5, 0.4)).toBe(1);
    expect(switchPoints(4.5, 0.4)).toEqual({ on: 4.7, off: 4.3 });
    const run = runLed([4, 4.8, 4.5, 4.2, 4.8], { on: 4.7, off: 4.3 });
    expect(run.states).toEqual([false, true, true, false, true]);
    expect(run.flips).toBe(3);
  });
});

describe('checking a sensor picture', () => {
  it('accepts sound settings and confirms the numbers', () => {
    expect(checkSensor({ stage: 'divider', levels: ['dark', 'room', 'bright'], start: 'room', expect: [{ level: 'room', sensorOhms: 5000, volts: 6 }, { level: 'dark', volts: 0.82 }] })).toEqual([]);
    expect(checkSensor({ sensor: 'ntc', position: 'bottom', expect: { level: 25, sensorOhms: 10_000, volts: 4.5 } })).toEqual([]);
    expect(checkSensor({ stage: 'switch', expect: [{ level: 'dark', volts: 8.18, led: true }, { level: 'room', volts: 3, led: false }] })).toEqual([]);
    expect(checkSensor({ stage: 'switch', direct: true })).toEqual([]);
    expect(checkSensor({ stage: 'hysteresis', expect: [{ hyst: 0, flips: 7 }, { hyst: 0.4, flips: 1 }] })).toEqual([]);
  });
  it('reports mistakes in plain words', () => {
    expect(checkSensor({ stage: 'divider', expect: { level: 'room', volts: 3 } })[0]).toContain('6 V');
    expect(checkSensor({ stage: 'switch', expect: { level: 'room', led: true } })[0]).toContain('off');
    expect(checkSensor({ stage: 'divider', expect: { level: 'room', led: true } })[0]).toContain('stage: switch');
    expect(checkSensor({ levels: ['bright', 'dark'] })[0]).toContain('in order');
    expect(checkSensor({ levels: ['dusk', 'dark'] })[0]).toContain('levels');
    expect(checkSensor({ sensor: 'ntc', levels: [25, 30] })[0]).toContain('temperatures');
    expect(checkSensor({ stage: 'divider', threshold: 4 })[0]).toContain('threshold');
    expect(checkSensor({ stage: 'switch', hyst: 0.2 })[0]).toContain('hysteresis');
    expect(checkSensor({ stage: 'hysteresis', threshold: 0.5 })[0]).toContain('drifting');
    expect(checkSensor({ stage: 'hysteresis', expect: { hyst: 0, flips: 1 } })[0]).toContain('7 times');
    expect(checkSensor({ stage: 'hysteresis', hyst: [0.4, 0] })[0]).toContain('lowest to highest');
    expect(checkSensor({ stage: 'switch', start: 'noon' })[0]).toContain('noon');
  });
});

describe('events', () => {
  it('recognizes everything the pictures send', () => {
    for (const ev of ['pin-plus', 'pin-vneg', 'out-high', 'out-low', 'out-mid', 'slide', 'clipped', 'out-of-range', 'buffer-on', 'buffer-off', 'settled', 'plus-2.002', 'minus-2', 'in--0.5', 'in-1', 'rf-20000', 'rg-10000', 'rin-4700', 'step-0', 'step-6', 'level-dark', 'level-25', 'led-on', 'led-off', 'stage-sense', 'stage-drive', 'flicker', 'steady', 'play', 'hyst-0', 'hyst-0.4']) {
      expect(OPAMP_EVENTS.some((p) => p.test(ev)), ev).toBe(true);
    }
    expect(OPAMP_EVENTS.some((p) => p.test('pin-ground'))).toBe(false);
    expect(OPAMP_EVENTS.some((p) => p.test('level-noon'))).toBe(false);
  });
});
