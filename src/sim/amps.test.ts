import { describe, expect, it } from 'vitest';
import {
  AMPS_EVENTS,
  ampOut,
  ampResult,
  ampSetup,
  checkAmp,
  checkSignalKind,
  formatSignalVolts,
  inputEventNumber,
  knobVolts,
  noiseVolts,
  powerRatio,
  readDigital,
  switchVolts,
  wobble,
  type AmpSettings,
} from './amps';

const amp = (over: Partial<AmpSettings> = {}): AmpSettings => ({ gain: 10, input: 0.1, rest: 4.5, rails: [0, 9], margin: 0, ...over });

describe('analog and digital', () => {
  it('the dimmer gives any share of the supply', () => {
    expect(knobVolts(50, 5)).toBe(2.5);
    expect(knobVolts(30, 5)).toBeCloseTo(1.5, 9);
    expect(knobVolts(120, 5)).toBe(5);
  });
  it('the switch gives all or nothing', () => {
    expect(switchVolts(true, 5)).toBe(5);
    expect(switchVolts(false, 5)).toBe(0);
  });
  it('noise never makes a digital level read wrong', () => {
    const n = noiseVolts(5);
    for (let i = 0; i < 500; i++) {
      expect(Math.abs(wobble(i))).toBeLessThanOrEqual(1);
      expect(readDigital(5 + n * wobble(i), 5)).toBe('high');
      expect(readDigital(0 + n * wobble(i), 5)).toBe('low');
    }
  });
});

describe('checkSignalKind', () => {
  it('accepts a plain picture and good settings', () => {
    expect(checkSignalKind({})).toEqual([]);
    expect(checkSignalKind({ supply: 5, knob: 30, on: true, noise: true, still: true, expect: { analog: 1.5, digital: 5 } })).toEqual([]);
  });
  it('rejects unknown and bad settings', () => {
    expect(checkSignalKind({ colour: 'red' })[0]).toMatch(/not a setting/);
    expect(checkSignalKind({ supply: -1 })[0]).toMatch(/supply/);
    expect(checkSignalKind({ knob: 35 })[0]).toMatch(/knob/);
    expect(checkSignalKind({ noise: 'yes' })[0]).toMatch(/true or false/);
  });
  it('checks expect against the starting voltages', () => {
    expect(checkSignalKind({ knob: 30, expect: { analog: 2 } })[0]).toMatch(/1.5 V/);
    expect(checkSignalKind({ expect: { digital: 5 } })[0]).toMatch(/switch starts at 0 V/);
    expect(checkSignalKind({ expect: { lamp: 1 } })[0]).toMatch(/not a setting/);
  });
});

describe('the amplifier', () => {
  it('multiplies the swing by the gain around the resting point', () => {
    expect(ampOut(amp(), 0.1)).toBeCloseTo(5.5, 9);
    expect(ampOut(amp(), -0.1)).toBeCloseTo(3.5, 9);
    expect(ampOut(amp(), 0.1, true)).toBeCloseTo(3.5, 9);
    const r = ampResult(amp());
    expect(r.outPeak).toBeCloseTo(1, 9);
    expect(r.clipped).toBe('none');
  });
  it('flattens the output at the rails', () => {
    expect(ampOut(amp({ gain: 100 }), 0.1)).toBe(9);
    expect(ampOut(amp({ gain: 100 }), -0.1)).toBe(0);
    expect(ampResult(amp({ gain: 100 }))).toEqual({ high: 9, low: 0, outPeak: 4.5, clipped: 'both' });
  });
  it('clips on one side when the resting point is off-center', () => {
    const r = ampResult(amp({ gain: 30, rest: 7 }));
    expect(r.clipped).toBe('top');
    expect(r.high).toBe(9);
    expect(r.low).toBeCloseTo(4, 9);
    expect(r.outPeak).toBeCloseTo(2.5, 9);
    expect(ampResult(amp({ gain: 30, rest: 2 })).clipped).toBe('bottom');
  });
  it('does not count a wave that just touches a rail as clipped', () => {
    expect(ampResult(amp({ gain: 45 })).clipped).toBe('none');
  });
  it('respects the margin', () => {
    const r = ampResult(amp({ gain: 100, margin: 0.5 }));
    expect(r.high).toBe(8.5);
    expect(r.low).toBe(0.5);
  });
  it('works on a ± supply', () => {
    const r = ampResult(amp({ rails: [-9, 9], rest: 0, gain: 50, input: 0.2 }));
    expect(r.clipped).toBe('both');
    expect(r.low).toBe(-9);
  });
  it('gives the output gain² times the power while clean, and less once clipped', () => {
    expect(powerRatio(amp())).toBeCloseTo(100, 6);
    expect(powerRatio(amp({ gain: 100 }))).toBeLessThan(10000);
  });
});

describe('ampSetup', () => {
  it('fills in defaults', () => {
    const s = ampSetup({});
    expect(s.start).toEqual({ gain: 10, input: 0.1, rest: 4.5, rails: [0, 9], margin: 0 });
    expect(ampSetup({ rails: [-9, 9] }).start.rest).toBe(0);
    expect(ampSetup({ gains: [2, 5, 10] }).start.gain).toBe(2);
  });
});

describe('checkAmp', () => {
  it('accepts good pictures', () => {
    expect(checkAmp({})).toEqual([]);
    expect(checkAmp({ gains: [1, 5, 10, 50, 100], inputs: [0.05, 0.1], rails: [0, 9], power: true })).toEqual([]);
    expect(checkAmp({ transistor: true, gain: 20, input: 0.1, rests: [2, 4.5, 7], rest: 4.5 })).toEqual([]);
    expect(checkAmp({ rails: [-9, 9], gain: 2, input: 1 })).toEqual([]);
  });
  it('rejects bad settings', () => {
    expect(checkAmp({ label: 'A' })[0]).toMatch(/not a setting/);
    expect(checkAmp({ rails: [9, 0] })[0]).toMatch(/rails/);
    expect(checkAmp({ transistor: true, rails: [-9, 9] })[0]).toMatch(/single supply/);
    expect(checkAmp({ gains: [10, 5] })[0]).toMatch(/lowest to highest/);
    expect(checkAmp({ gains: [5] })[0]).toMatch(/two or more/);
    expect(checkAmp({ gains: [5, 10], gain: 7 })[0]).toMatch(/not one of/);
    expect(checkAmp({ input: 6 })[0]).toMatch(/input/);
    expect(checkAmp({ rest: 9 })[0]).toMatch(/rest/);
    expect(checkAmp({ rest: 0.2, margin: 0.5 })[0]).toMatch(/rest/);
    expect(checkAmp({ margin: 3 })[0]).toMatch(/margin/);
    expect(checkAmp({ still: 1 })[0]).toMatch(/true or false/);
    expect(checkAmp({ hide: true, power: true })[0]).toMatch(/hide/);
  });
  it('checks expect against the maths', () => {
    const base = { gains: [5, 10, 50, 100], input: 0.1 };
    expect(checkAmp({ ...base, expect: [{ gain: 10, outPeak: 1, clipped: 'none' }, { gain: 100, outPeak: 4.5, outHigh: 9, outLow: 0, clipped: 'both' }] })).toEqual([]);
    expect(checkAmp({ ...base, expect: { gain: 50, outPeak: 5 } })[0]).toMatch(/4.5 V/);
    expect(checkAmp({ ...base, expect: { gain: 100, clipped: 'top' } })[0]).toMatch(/clipping at both/);
    expect(checkAmp({ ...base, expect: { gain: 20 } })[0]).toMatch(/not one of/);
    expect(checkAmp({ ...base, expect: { clipped: 'sideways' } })[0]).toMatch(/none, top, bottom or both/);
    expect(checkAmp({ ...base, expect: { volume: 3 } })[0]).toMatch(/not a setting/);
    expect(checkAmp({ transistor: true, gain: 30, input: 0.1, rests: [2, 4.5, 7], expect: { rest: 7, clipped: 'top', outLow: 4 } })).toEqual([]);
  });
});

describe('formatting and events', () => {
  it('prints small voltages in millivolts', () => {
    expect(formatSignalVolts(0.05)).toBe('50 mV');
    expect(formatSignalVolts(1.5)).toBe('1.5 V');
  });
  it('keeps millivolt inputs in event names', () => {
    expect(inputEventNumber(0.005)).toBe('0.005');
    expect(inputEventNumber(0.1)).toBe('0.1');
  });
  it('lists every event the pictures send', () => {
    const sent = ['knob-0', 'knob-100', 'switch-on', 'switch-off', 'noise-on', 'noise-off', 'gain-10', 'gain-2.5', `input-${inputEventNumber(0.005)}`, 'rest-4.5', 'rest--2', 'slide', 'clean', 'clip-top', 'clip-bottom', 'clip-both'];
    for (const e of sent) expect(AMPS_EVENTS.some((p) => p.test(e))).toBe(true);
  });
});
