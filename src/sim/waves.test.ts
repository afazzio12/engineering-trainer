import { describe, expect, it } from 'vitest';
import {
  WAVES_EVENTS,
  autoTdiv,
  autoVdiv,
  chargeShift,
  checkAcDc,
  checkScope,
  checkSignal,
  checkWave,
  cyclesOnScreen,
  defaultSpan,
  extremes,
  isOneCycle,
  isOneTwoFive,
  niceStep,
  periodMs,
  rmsOf,
  scopeSetup,
  screenOf,
  seenFrequency,
  signalAt,
  signalOf,
  sineAt,
  snapTargets,
  sourceLevel,
  traceOf,
  waveSetup,
  JIGGLE,
  VDIVS,
  TDIVS,
} from './waves';

describe('charges in a DC and an AC loop', () => {
  it('on DC, keep drifting one way', () => {
    expect(chargeShift('dc', 0)).toBeCloseTo(0);
    expect(chargeShift('dc', 10)).toBeLessThan(chargeShift('dc', 5));
    expect(Math.abs(chargeShift('dc', 10))).toBeGreaterThan(100);
  });
  it('on AC, never stray more than two jiggles from home, however long you wait', () => {
    for (let t = 0; t < 60; t += 0.37) {
      const s = chargeShift('ac', t);
      expect(s).toBeLessThanOrEqual(1e-9);
      expect(s).toBeGreaterThanOrEqual(-2 * JIGGLE - 1e-9);
    }
  });
  it('the push is steady for DC and reverses for AC', () => {
    expect(sourceLevel('dc', 0.3)).toBe(1);
    const levels = Array.from({ length: 50 }, (_, i) => sourceLevel('ac', i * 0.05));
    expect(Math.max(...levels)).toBeGreaterThan(0.9);
    expect(Math.min(...levels)).toBeLessThan(-0.9);
  });
});

describe('one sine wave', () => {
  it('RMS is the peak divided by √2', () => {
    expect(rmsOf(10)).toBeCloseTo(7.071, 3);
    expect(rmsOf(170)).toBeCloseTo(120.2, 1);
  });
  it('the period is 1 ÷ f, in milliseconds', () => {
    expect(periodMs(50)).toBe(20);
    expect(periodMs(1000)).toBe(1);
    expect(periodMs(60)).toBeCloseTo(16.667, 3);
  });
  it('the sine starts at zero, peaks a quarter-cycle in', () => {
    expect(sineAt(5, 50, 0)).toBeCloseTo(0);
    expect(sineAt(5, 50, 5)).toBeCloseTo(5);
    expect(sineAt(5, 50, 15)).toBeCloseTo(-5);
  });
  it('snap targets are the peaks and the rising zero crossings', () => {
    expect(snapTargets(50, 40)).toEqual([
      { ms: 0, kind: 'rise' },
      { ms: 5, kind: 'peak' },
      { ms: 20, kind: 'rise' },
      { ms: 25, kind: 'peak' },
      { ms: 40, kind: 'rise' },
    ]);
  });
  it('one cycle is two matching points one period apart', () => {
    expect(isOneCycle(5, 25, 50)).toBe(true);
    expect(isOneCycle(0, 40, 50)).toBe(false);
    expect(isOneCycle(0, 5, 50)).toBe(false);
  });
  it('picks tidy axis steps and a two-cycle span', () => {
    expect(niceStep(40, 5)).toBe(10);
    expect(niceStep(10, 2)).toBe(5);
    expect(niceStep(3, 5)).toBe(1);
    expect(defaultSpan([50, 100])).toBe(40);
  });
});

describe('the wave picture settings', () => {
  it('accepts a full lesson setup and checks expect against the sums', () => {
    const config = { amplitude: [5, 10], frequency: [50, 100], readouts: ['amplitude', 'period'], expect: { period: 20, frequency: 50, rms: 3.54, peakToPeak: 10 } };
    expect(checkWave(config)).toEqual([]);
    expect(waveSetup(config)).toMatchObject({ amplitude: 5, frequency: 50, span: 40 });
    expect(checkWave({ ...config, expect: { rms: 5 } })[0]).toMatch(/rms at the start is 3.54 V/);
    expect(checkWave({ ...config, startFrequency: 100, expect: { period: 10 } })).toEqual([]);
  });
  it('rejects unknown and contradictory settings', () => {
    expect(checkWave({ colour: 'red' })[0]).toMatch(/not a setting/);
    expect(checkWave({ mark: true, compare: { amplitude: 2, frequency: 100 } }).join()).toMatch(/one wave/);
    expect(checkWave({ tapLevels: true, levels: ['rms'] }).join()).toMatch(/at least two/);
    expect(checkWave({ hide: true, readouts: ['period'] }).join()).toMatch(/hide/);
    expect(checkWave({ labels: ['slow', 'fast'] }).join()).toMatch(/needs "compare"/);
    expect(checkWave({ compare: { amplitude: 2, frequency: 100 }, labels: ['A', 'B'] }).join()).toMatch(/not single letters/);
    expect(checkWave({ frequency: [100, 50] }).join()).toMatch(/lowest to highest/);
    expect(checkWave({ frequency: [50, 100], startFrequency: 60 }).join()).toMatch(/not one of/);
    expect(checkWave({ levels: ['peak', 'average'] }).join()).toMatch(/levels/);
  });
  it('keeps the number of cycles readable', () => {
    expect(checkWave({ frequency: [1, 50] }).join()).toMatch(/cram in 100 cycles/);
    expect(checkWave({ frequency: [10, 50], mark: true }).join()).toMatch(/too many to tap/);
    expect(checkWave({ frequency: 50, span: 10 }).join()).toMatch(/less than one cycle/);
    expect(checkWave({ amplitude: [5, 10], frequency: 50, compare: { amplitude: 5, frequency: 100 }, labels: ['slow', 'fast'] })).toEqual([]);
  });
  it('accepts the level-labeling and same-heat setups', () => {
    expect(checkWave({ amplitude: 10, levels: ['peak', 'peakToPeak', 'rms'], tapLevels: true, hide: true })).toEqual([]);
    expect(checkWave({ amplitude: [5, 10, 170], heat: true, expect: { rms: 3.54 } })).toEqual([]);
  });
});

describe('scope signals', () => {
  it('a sine swings either side of its offset', () => {
    const s = signalOf({ shape: 'sine', peak: 2, frequency: 1000, offset: 1 });
    expect(signalAt(s, 0.25)).toBeCloseTo(3);
    expect(signalAt(s, 0.75)).toBeCloseTo(-1);
    expect(extremes(s)).toEqual({ max: 3, min: -1 });
  });
  it('square and triangle', () => {
    const sq = signalOf({ shape: 'square', peak: 5, frequency: 100 });
    expect(signalAt(sq, 2)).toBe(5);
    expect(signalAt(sq, 7)).toBe(-5);
    const tri = signalOf({ shape: 'triangle', peak: 4, frequency: 100 });
    expect(signalAt(tri, 2.5)).toBeCloseTo(4);
    expect(signalAt(tri, 5)).toBeCloseTo(0);
    expect(signalAt(tri, 7.5)).toBeCloseTo(-4);
  });
  it('a half-wave rectifier keeps the top halves, a diode drop lower', () => {
    const s = signalOf({ shape: 'halfwave', peak: 10, frequency: 50, drop: 0.7 });
    expect(signalAt(s, 5)).toBeCloseTo(9.3);
    expect(signalAt(s, 15)).toBe(0);
    expect(extremes(s)).toEqual({ max: 9.3, min: 0 });
    expect(seenFrequency(s)).toBe(50);
  });
  it('a full-wave rectifier flips the bottom halves up and repeats twice as often', () => {
    const s = signalOf({ shape: 'fullwave', peak: 10, frequency: 50, drop: 1.4 });
    expect(signalAt(s, 15)).toBeCloseTo(8.6);
    expect(seenFrequency(s)).toBe(100);
  });
  it('a smoothed supply sags by exactly its ripple and never below', () => {
    for (const rectifier of ['full', 'half']) {
      const s = signalOf({ shape: 'smoothed', peak: 12, frequency: 50, drop: 1.4, ripple: 1, rectifier });
      const values = Array.from({ length: 4001 }, (_, i) => signalAt(s, (i * 40) / 4000));
      expect(Math.max(...values)).toBeCloseTo(10.6, 3);
      expect(Math.min(...values)).toBeCloseTo(9.6, 2);
      // No jumps: the line and the next hump meet.
      for (let i = 1; i < values.length; i++) expect(Math.abs(values[i] - values[i - 1])).toBeLessThan(0.05);
    }
  });
  it('digital follows its pattern between two levels', () => {
    const s = signalOf({ shape: 'digital', peak: 5, frequency: 100, pattern: '1011' });
    expect([1, 3.5, 6, 8.5].map((ms) => signalAt(s, ms))).toEqual([5, 0, 5, 5]);
    expect(extremes(s)).toEqual({ max: 5, min: 0 });
  });
  it('noise is repeatable and stays within its size', () => {
    const s = signalOf({ shape: 'noisy', peak: 2, frequency: 10, noise: 0.2 });
    expect(signalAt(s, 13)).toBe(signalAt(s, 13));
    for (let ms = 0; ms < 200; ms += 0.7) expect(Math.abs(signalAt(s, ms) - 2 * Math.sin((2 * Math.PI * 10 * ms) / 1000))).toBeLessThanOrEqual(0.2 + 1e-9);
  });
  it('clipping flattens the signal at the supply', () => {
    const s = signalOf({ shape: 'sine', peak: 8, frequency: 1000, clip: { high: 5, low: -5 } });
    expect(signalAt(s, 0.25)).toBe(5);
    expect(signalAt(s, 0.75)).toBe(-5);
    expect(extremes(s)).toEqual({ max: 5, min: -5 });
  });
  it('dc is flat and never repeats', () => {
    const s = signalOf({ shape: 'dc', peak: 3 });
    expect(signalAt(s, 7)).toBe(3);
    expect(seenFrequency(s)).toBe(0);
  });
});

describe('the scope screen', () => {
  const sine = signalOf({ shape: 'sine', peak: 2, frequency: 1000 });
  it('counts divisions; the knobs change the view only', () => {
    expect(screenOf(sine, 1, 0.2)).toMatchObject({ tall: 4, perCycle: 5, onScreen: true, fits: true, oneCycleFits: true });
    expect(screenOf(sine, 0.5, 0.2)).toMatchObject({ tall: 8, fits: true });
    expect(screenOf(sine, 0.2, 0.05)).toMatchObject({ onScreen: false, fits: false, oneCycleFits: false });
    expect(screenOf(sine, 2, 1)).toMatchObject({ tall: 2, fits: false });
    expect(signalAt(sine, 0.25)).toBeCloseTo(2);
  });
  it('position moves 0 V so one-sided signals can fill the screen', () => {
    const half = signalOf({ shape: 'halfwave', peak: 10, frequency: 50 });
    expect(screenOf(half, 2, 5)).toMatchObject({ onScreen: false, fits: false });
    expect(screenOf(half, 5, 5)).toMatchObject({ onScreen: true, fits: false });
    expect(screenOf(half, 2, 5, -3).fits).toBe(true);
    expect(screenOf(half, 1, 5, -3)).toMatchObject({ onScreen: false, tall: 10, fits: false });
    expect(screenOf(half, 1, 5).onScreen).toBe(false);
  });
  it('picks fitting starting knobs', () => {
    expect(autoVdiv(sine, VDIVS)).toBe(0.5);
    expect(autoTdiv(sine, TDIVS)).toBe(0.2);
    expect(autoTdiv(signalOf({ shape: 'dc', peak: 3 }), TDIVS)).toBe(1);
  });
  it('knows the usual 1-2-5 steps', () => {
    expect([0.05, 0.2, 1, 5, 20, 100].every(isOneTwoFive)).toBe(true);
    expect([0.3, 3, 25, 0].some(isOneTwoFive)).toBe(false);
  });
  it('draws a trace across the screen and spots crowded ones', () => {
    expect(traceOf(sine, 0.1, 400)).toHaveLength(401);
    expect(cyclesOnScreen(sine, 1)).toBe(10);
    expect(cyclesOnScreen(sine, 10)).toBe(100);
  });
});

describe('the scope picture settings', () => {
  it('accepts a lesson setup and checks expect against the screen', () => {
    const config = { signal: { shape: 'sine', peak: 2, frequency: 1000 }, vdiv: 1, tdiv: 0.2, expect: { divisionsTall: 4, divisionsPerCycle: 5, peak: 2, frequency: 1000 } };
    expect(checkScope(config)).toEqual([]);
    expect(checkScope({ ...config, expect: { divisionsTall: 2 } })[0]).toMatch(/"divisionsTall" is 4 divisions/);
    expect(checkScope({ signal: config.signal, expect: { divisionsTall: 8 } })).toEqual([]);
  });
  it('reports the repeat rate after a bridge', () => {
    expect(checkScope({ signal: { shape: 'fullwave', peak: 10, frequency: 50, drop: 1.4 }, position: -3, expect: { frequency: 100, peak: 8.6 } })).toEqual([]);
    expect(checkScope({ signal: { shape: 'smoothed', peak: 12, frequency: 50, drop: 1.4, ripple: 1 }, expect: { peak: 10.6 } })).toEqual([]);
  });
  it('rejects bad signals', () => {
    expect(checkSignal({ shape: 'sawtooth', peak: 1 }, 'signal')[0]).toMatch(/must be one of/);
    expect(checkSignal({ shape: 'sine', peak: 1 }, 'signal').join()).toMatch(/frequency/);
    expect(checkSignal({ shape: 'dc', peak: 3, frequency: 50 }, 'signal').join()).toMatch(/not a setting/);
    expect(checkSignal({ shape: 'smoothed', peak: 10, frequency: 50, drop: 1.4 }, 'signal').join()).toMatch(/ripple/);
    expect(checkSignal({ shape: 'smoothed', peak: 10, frequency: 50, drop: 1.4, ripple: 9 }, 'signal').join()).toMatch(/less than its top/);
    expect(checkSignal({ shape: 'digital', peak: 5, frequency: 10, pattern: '1111' }, 'signal').join()).toMatch(/pattern/);
    expect(checkSignal({ shape: 'sine', peak: 5, frequency: 10, clip: { high: -1, low: 1 } }, 'signal').join()).toMatch(/above/);
    expect(checkSignal({ shape: 'sine', peak: 5, frequency: 10, label: 'B' }, 'signal').join()).toMatch(/single letter/);
    expect(checkSignal({ shape: 'halfwave', peak: 5, frequency: 10, drop: 0.7 }, 'signal')).toEqual([]);
  });
  it('rejects contradictory scope settings', () => {
    const signal = { shape: 'sine', peak: 2, frequency: 1000 };
    expect(checkScope({}).join()).toMatch(/needs a "signal"/);
    expect(checkScope({ signal, signals: [signal, signal] }).join()).toMatch(/not both/);
    expect(checkScope({ signal, vdiv: 3 }).join()).toMatch(/not one of the volts/);
    expect(checkScope({ signal, vdivs: [1, 3] }).join()).toMatch(/1-2-5/);
    expect(checkScope({ signal, vdiv2: 1 }).join()).toMatch(/needs "ch2"/);
    expect(checkScope({ signal, cursors: true, hide: true }).join()).toMatch(/one or the other/);
    expect(checkScope({ signal, fixed: true, tdivs: [1, 2] }).join()).toMatch(/fixed/);
    expect(checkScope({ signal, start: 'sine' }).join()).toMatch(/needs a "signals" list/);
    expect(checkScope({ signal: { shape: 'dc', peak: 3 }, expect: { frequency: 0 } }).join()).toMatch(/no cycles/);
    expect(checkScope({ signal, position: 6 }).join()).toMatch(/between -4 and 4/);
  });
  it('lets a lesson switch between named signals and add a second channel', () => {
    const config = {
      signals: [
        { shape: 'sine', peak: 1, frequency: 100, name: 'analog', label: 'dimmer' },
        { shape: 'digital', peak: 5, frequency: 100, pattern: '1010', name: 'digital', label: 'switch' },
      ],
      start: 'digital',
      ch2: { shape: 'sine', peak: 4, frequency: 100, clip: { high: 3, low: -3 }, label: 'output' },
      vdiv2: 2,
    };
    expect(checkScope(config)).toEqual([]);
    const s = scopeSetup(config);
    expect(s.signal.name).toBe('digital');
    expect(s.vdiv2).toBe(2);
    expect(checkScope({ ...config, signals: [config.signals[0], { ...config.signals[1], name: 'analog' }] }).join()).toMatch(/share a name/);
  });
});

describe('the acdc picture settings', () => {
  it('accepts its options and rejects others', () => {
    expect(checkAcDc({ start: 'ac', highlight: true, trace: false })).toEqual([]);
    expect(checkAcDc({ start: 'ac', fixed: true, hide: true })).toEqual([]);
    expect(checkAcDc({ start: 'mains' })[0]).toMatch(/dc or ac/);
    expect(checkAcDc({ hide: true }).join()).toMatch(/fixed/);
    expect(checkAcDc({ speed: 2 })[0]).toMatch(/not a setting/);
  });
});

describe('events', () => {
  it('cover every event the pictures send', () => {
    const sent = ['dc', 'ac', 'watched-dc', 'watched-ac', 'slide', 'amp-5', 'amp-0.5', 'freq-50', 'marked-20', 'marked-16.67', 'marked-cycle', 'level-peak', 'level-pp', 'level-rms', 'vdiv-0.5', 'vdiv2-2', 'tdiv-0.2', 'fits', 'one-cycle-fits', 'signal-analog'];
    for (const e of sent) expect(WAVES_EVENTS.some((p) => p.test(e)), e).toBe(true);
    expect(WAVES_EVENTS.some((p) => p.test('marked-'))).toBe(false);
  });
});
