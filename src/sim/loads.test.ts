import { describe, expect, it } from 'vitest';
import { FLOAT_FRACTIONS, LOADS_EVENTS, checkFlyback, checkPull, checkRelay, flybackOff, flybackOn, flybackSetup, isUseless, levelOf, pullReading, pullSetup, relayLit, relayLoads } from './loads';

describe('the coil and its flyback diode', () => {
  const base = { supply: 12, spike: 120, vf: 0.7, damage: false, rating: 40 };
  it('runs the coil when switched on, unless the diode is backward', () => {
    expect(flybackOn({ ...base, diode: 'none' })).toEqual({ runs: true, short: false });
    expect(flybackOn({ ...base, diode: 'correct' })).toEqual({ runs: true, short: false });
    expect(flybackOn({ ...base, diode: 'backward' })).toEqual({ runs: false, short: true });
  });
  it('spikes far above the supply with no diode', () => {
    expect(flybackOff({ ...base, diode: 'none' })).toEqual({ peak: 120, spike: true, clamped: false, damaged: false });
  });
  it('is held one diode drop above the supply with the diode the right way round', () => {
    expect(flybackOff({ ...base, diode: 'correct' })).toEqual({ peak: 12.7, spike: false, clamped: true, damaged: false });
    expect(flybackOff({ ...base, supply: 5, diode: 'correct' }).peak).toBe(5.7);
  });
  it('has no kick with a backward diode, because the coil never ran', () => {
    expect(flybackOff({ ...base, diode: 'backward' })).toEqual({ peak: 12, spike: false, clamped: false, damaged: false });
  });
  it('damages the transistor only when asked to, and only above its rating', () => {
    expect(flybackOff({ ...base, damage: true, diode: 'none' }).damaged).toBe(true);
    expect(flybackOff({ ...base, damage: true, rating: 200, diode: 'none' }).damaged).toBe(false);
    expect(flybackOff({ ...base, damage: true, diode: 'correct' }).damaged).toBe(false);
  });
  it('fills in sensible defaults', () => {
    expect(flybackSetup()).toEqual({ supply: 12, spike: 120, diode: 'none', vf: 0.7, damage: false, rating: 40 });
    expect(flybackSetup({ diode: 'choose', startDiode: 'correct' }).diode).toBe('correct');
    expect(flybackSetup({ diode: 'choose' }).diode).toBe('none');
  });
});

describe('checking a flyback picture', () => {
  it('accepts a plain picture and one with every setting', () => {
    expect(checkFlyback({})).toEqual([]);
    expect(checkFlyback({ supply: 12, spike: 120, spikeText: 'over 100 V', diode: 'choose', startDiode: 'none', load: 'motor', damage: true, rating: 40, start: 'off', expect: { peak: { none: 120, correct: 12.7, backward: 12 } } })).toEqual([]);
  });
  it('catches a wrong expected peak', () => {
    expect(checkFlyback({ supply: 12, expect: { peak: { correct: 12 } } })[0]).toMatch(/peaks at 12.7 V/);
    expect(checkFlyback({ expect: { peak: { sideways: 1 } } })[0]).toMatch(/not none, correct or backward/);
    expect(checkFlyback({ expect: {} })[0]).toMatch(/expect/);
  });
  it('rejects unknown settings and bad choices', () => {
    expect(checkFlyback({ volts: 12 })[0]).toMatch(/not a setting/);
    expect(checkFlyback({ diode: 'sideways' })[0]).toMatch(/"diode" must be one of/);
    expect(checkFlyback({ start: 'maybe' })[0]).toMatch(/"start"/);
    expect(checkFlyback({ startDiode: 'correct' })[0]).toMatch(/only applies with diode: choose/);
    expect(checkFlyback({ damage: 'yes' })[0]).toMatch(/true or false/);
    expect(checkFlyback({ supply: 0 })[0]).toMatch(/positive voltage/);
  });
  it('wants a spike well above the supply and above the rating that it breaks', () => {
    expect(checkFlyback({ supply: 12, spike: 20 })[0]).toMatch(/at least three times/);
    expect(checkFlyback({ supply: 12, spike: 60, damage: true, rating: 80 })[0]).toMatch(/above the transistor's rating/);
    expect(checkFlyback({ supply: 12, spike: 120, damage: true, rating: 12 })[0]).toMatch(/even the diode/);
    expect(checkFlyback({ rating: 30 })[0]).toMatch(/only applies with damage/);
  });
  it('refuses buttons in a hidden picture', () => {
    expect(checkFlyback({ hide: true, diode: 'choose' })[0]).toMatch(/no buttons/);
    expect(checkFlyback({ hide: true, diode: 'backward' })).toEqual([]);
  });
});

describe('the relay', () => {
  const lamp = { id: 'lamp', label: 'lamp', kind: 'lamp' as const };
  const fan = { id: 'fan', label: 'fan', kind: 'motor' as const };
  it('works the normally-closed load at rest and the normally-open load when energized', () => {
    expect(relayLit({ no: lamp, nc: fan }, false)).toEqual(['fan']);
    expect(relayLit({ no: lamp, nc: fan }, true)).toEqual(['lamp']);
  });
  it('works nothing when the contact in use has no load', () => {
    expect(relayLit({ no: lamp }, false)).toEqual([]);
    expect(relayLit({ nc: fan }, true)).toEqual([]);
  });
  it('reads loads from settings, filling in names', () => {
    expect(relayLoads({ loads: { no: { id: 'm', label: 'pump', kind: 'motor' } } })).toEqual({ no: { id: 'm', label: 'pump', kind: 'motor' }, nc: undefined });
    expect(relayLoads({ loads: { nc: {} } }).nc).toEqual({ id: 'nc', label: 'lamp', kind: 'lamp' });
    expect(relayLoads()).toEqual({ no: undefined, nc: undefined });
  });
});

describe('checking a relay picture', () => {
  const loads = { no: { id: 'lamp', label: 'lamp' }, nc: { id: 'fan', label: 'fan', kind: 'motor' } };
  it('accepts good pictures', () => {
    expect(checkRelay({ loads: { no: { id: 'lamp', label: 'lamp' } } })).toEqual([]);
    expect(checkRelay({ control: 5, supply: 12, loads, names: true, trace: true, start: 'off', expect: { off: ['fan'], on: ['lamp'] } })).toEqual([]);
    expect(checkRelay({ loads, tap: true, still: true })).toEqual([]);
    expect(checkRelay({ loads, hide: true, start: 'on' })).toEqual([]);
  });
  it('catches a wrong claim about which loads work', () => {
    expect(checkRelay({ loads, expect: { off: ['lamp'], on: ['fan'] } })[0]).toMatch(/coil off.*\[fan\].*expects \[lamp\]/);
    expect(checkRelay({ loads, expect: { off: ['fan'] } })[0]).toMatch(/expect/);
  });
  it('needs loads, each with an id and a label', () => {
    expect(checkRelay({})[0]).toMatch(/needs "loads"/);
    expect(checkRelay({ loads: {} })[0]).toMatch(/something on "no" or "nc"/);
    expect(checkRelay({ loads: { no: { label: 'lamp' } } })[0]).toMatch(/needs an id/);
    expect(checkRelay({ loads: { no: { id: 'l' } } })[0]).toMatch(/short label/);
    expect(checkRelay({ loads: { no: { id: 'l', label: 'B' } } })[0]).toMatch(/A to D/);
    expect(checkRelay({ loads: { no: { id: 'l', label: 'bell', kind: 'bell' } } })[0]).toMatch(/lamp or a motor/);
    expect(checkRelay({ loads: { middle: { id: 'l', label: 'lamp' } } })[0]).toMatch(/not a contact/);
    expect(checkRelay({ loads: { no: { id: 'x', label: 'lamp' }, nc: { id: 'x', label: 'fan' } } })[0]).toMatch(/share an id/);
  });
  it('rejects settings that clash', () => {
    expect(checkRelay({ loads, trace: true, tap: true })[0]).toMatch(/not both/);
    expect(checkRelay({ loads, hide: true, tap: true })[0]).toMatch(/cannot be tapped/);
    expect(checkRelay({ loads, hide: true, names: true })[0]).toMatch(/give the answer away/);
    expect(checkRelay({ loads, start: 'up' })[0]).toMatch(/"start"/);
    expect(checkRelay({ loads, supply: -1 })[0]).toMatch(/positive voltage/);
    expect(checkRelay({ loads, colour: 'red' })[0]).toMatch(/not a setting/);
  });
});

describe('the button and its pull resistor', () => {
  const up = pullSetup({ resistor: 'up' });
  const down = pullSetup({ resistor: 'down' });
  const none = pullSetup({});
  it('defaults to 5 V, 10 kΩ, and the button that suits the resistor', () => {
    expect(up).toMatchObject({ supply: 5, ohms: 10_000, button: 'to-ground', high: 0.7, low: 0.3 });
    expect(down.button).toBe('to-supply');
    expect(none).toMatchObject({ resistor: 'none', button: 'to-ground' });
    expect(pullSetup({ resistor: 'choose', startResistor: 'up' }).resistor).toBe('up');
  });
  it('reads the supply at rest with a pull-up, and 0 V when pressed', () => {
    expect(pullReading(up, false)).toEqual({ volts: 5, floating: false, level: 'high', milliamps: 0 });
    expect(pullReading(up, true)).toEqual({ volts: 0, floating: false, level: 'low', milliamps: 0.5 });
  });
  it('reads 0 V at rest with a pull-down, and the supply when pressed', () => {
    expect(pullReading(down, false)).toEqual({ volts: 0, floating: false, level: 'low', milliamps: 0 });
    expect(pullReading(down, true)).toEqual({ volts: 5, floating: false, level: 'high', milliamps: 0.5 });
  });
  it('floats with no resistor, wandering through a fixed list that repeats', () => {
    const seen = [0, 1, 2, 3].map((n) => pullReading(none, false, n));
    expect(seen.every((r) => r.floating)).toBe(true);
    expect(seen.map((r) => r.volts)).toEqual([1.8, 0.4, 3.9, 2.6]);
    expect(pullReading(none, false, FLOAT_FRACTIONS.length).volts).toBe(1.8);
    expect(pullReading(none, true)).toEqual({ volts: 0, floating: false, level: 'low', milliamps: 0 });
  });
  it('scales the current with the supply and the resistor', () => {
    expect(pullReading(pullSetup({ resistor: 'up', supply: 3.3, ohms: 4700 }), true).milliamps).toBeCloseTo(0.702128, 5);
  });
  it('passes no current when the resistor pulls the same way as the button', () => {
    const useless = pullSetup({ resistor: 'up', button: 'to-supply' });
    expect(pullReading(useless, true)).toEqual({ volts: 5, floating: false, level: 'high', milliamps: 0 });
    expect(pullReading(useless, false).volts).toBe(5);
    expect(isUseless('up', 'to-supply')).toBe(true);
    expect(isUseless('down', 'to-ground')).toBe(true);
    expect(isUseless('up', 'to-ground')).toBe(false);
    expect(isUseless('none', 'to-ground')).toBe(false);
  });
  it('calls a voltage high, low or undefined', () => {
    const s = { supply: 5, high: 0.7, low: 0.3 };
    expect(levelOf(5, s)).toBe('high');
    expect(levelOf(3.5, s)).toBe('high');
    expect(levelOf(1.5, s)).toBe('low');
    expect(levelOf(2.6, s)).toBe('undefined');
    expect(levelOf(0, s)).toBe('low');
  });
});

describe('checking a pull picture', () => {
  it('accepts good pictures', () => {
    expect(checkPull({})).toEqual([]);
    expect(checkPull({ resistor: 'up', current: true, words: true, expect: { pressed: 0, released: 5, milliamps: 0.5 } })).toEqual([]);
    expect(checkPull({ resistor: 'down', expect: { pressed: 5, released: 0 } })).toEqual([]);
    expect(checkPull({ resistor: 'none', expect: { released: 'floating', pressed: 0 } })).toEqual([]);
    expect(checkPull({ resistor: 'choose', startResistor: 'none', current: true, words: true })).toEqual([]);
    expect(checkPull({ resistor: 'up', hide: true, start: 'pressed' })).toEqual([]);
  });
  it('catches wrong expected readings', () => {
    expect(checkPull({ resistor: 'up', expect: { released: 0 } })[0]).toMatch(/released, the input reads 5 V/);
    expect(checkPull({ resistor: 'up', expect: { pressed: 5 } })[0]).toMatch(/pressed, the input reads 0 V/);
    expect(checkPull({ resistor: 'none', expect: { released: 2 } })[0]).toMatch(/is floating/);
    expect(checkPull({ resistor: 'up', expect: { released: 'floating' } })[0]).toMatch(/reads 5 V/);
    expect(checkPull({ resistor: 'up', ohms: 1000, expect: { milliamps: 0.5 } })[0]).toMatch(/5 mA flows/);
    expect(checkPull({ resistor: 'up', expect: {} })[0]).toMatch(/expect/);
  });
  it('rejects a resistor that pulls the same way as the button, unless a question means it', () => {
    expect(checkPull({ resistor: 'up', button: 'to-supply' })[0]).toMatch(/does nothing when pressed/);
    expect(checkPull({ resistor: 'down', button: 'to-ground' })[0]).toMatch(/does nothing when pressed/);
    expect(checkPull({ resistor: 'up', button: 'to-supply', allowUseless: true, expect: { pressed: 5, released: 5 } })).toEqual([]);
    expect(checkPull({ resistor: 'choose', button: 'to-ground' })).toEqual([]);
  });
  it('rejects unknown settings and bad values', () => {
    expect(checkPull({ volts: 5 })[0]).toMatch(/not a setting/);
    expect(checkPull({ resistor: 'sideways' })[0]).toMatch(/"resistor" must be one of/);
    expect(checkPull({ button: 'to-moon' })[0]).toMatch(/"button"/);
    expect(checkPull({ startResistor: 'up' })[0]).toMatch(/only applies with resistor: choose/);
    expect(checkPull({ ohms: 0 })[0]).toMatch(/positive resistance/);
    expect(checkPull({ high: 2 })[0]).toMatch(/fraction/);
    expect(checkPull({ high: 0.2, low: 0.4 })[0]).toMatch(/below "high"/);
    expect(checkPull({ floats: [1, 2] })[0]).toMatch(/at least three/);
    expect(checkPull({ floats: [1, 2, 9] })[0]).toMatch(/between 0 V and the supply/);
    expect(checkPull({ floats: [1, 1, 2] })[0]).toMatch(/all differ/);
    expect(checkPull({ current: true })[0]).toMatch(/has none/);
    expect(checkPull({ hide: true, resistor: 'choose' })[0]).toMatch(/no buttons/);
  });
});

describe('the events these pictures send', () => {
  const known = (name: string) => LOADS_EVENTS.some((p) => p.test(name));
  it('covers every event', () => {
    for (const name of ['switch-on', 'switch-off', 'running', 'short', 'spike', 'clamped', 'damaged', 'replaced', 'diode-correct', 'diode-backward', 'diode-removed', 'energized', 'released', 'lit-lamp', 'dark-fan', 'trace-control', 'trace-load', 'part-coil', 'part-common', 'part-no', 'part-nc', 'press', 'release', 'floating', 'read-again', 'reading-high', 'reading-low', 'reading-undefined', 'chose-up', 'chose-down', 'chose-none'])
      expect(known(name), name).toBe(true);
  });
  it('rejects names that are not events', () => {
    for (const name of ['switch', 'diode-sideways', 'part-arm', 'reading-5', 'chose-left', 'trace-both']) expect(known(name), name).toBe(false);
  });
});
