import { describe, expect, it } from 'vitest';
import {
  FINGER_STEPS,
  MOSFET_EVENTS,
  baseMilliamps,
  channelOhms,
  checkMosSwitch,
  checkTransParts,
  fingerVolts,
  formatAmps,
  formatChannel,
  formatHeat,
  formatVolts,
  mosConfig,
  mosState,
  mosSwitch,
  terminalNote,
  terminalsOf,
  worstWatts,
} from './mosfet';

const logic = { vth: 2, vFull: 4.5, ron: 0.1 };
const lampOn12 = { ...logic, supply: 12, loadOhms: 6 };

describe('the MOSFET model', () => {
  it('is off below the threshold, partly on up to vFull, fully on from there', () => {
    expect(mosState(logic, 0)).toBe('off');
    expect(mosState(logic, 1.9)).toBe('off');
    expect(mosState(logic, 2)).toBe('partly');
    expect(mosState(logic, 4.4)).toBe('partly');
    expect(mosState(logic, 4.5)).toBe('on');
    expect(mosState(logic, 10)).toBe('on');
  });
  it('has the documented channel resistances', () => {
    expect(channelOhms(logic, 1)).toBe(Infinity);
    expect(channelOhms(logic, 2)).toBeCloseTo(100, 6);
    expect(channelOhms(logic, 2.5)).toBeCloseTo(25.12, 2);
    expect(channelOhms(logic, 3)).toBeCloseTo(6.31, 2);
    expect(channelOhms(logic, 3.5)).toBeCloseTo(1.585, 3);
    expect(channelOhms(logic, 4)).toBeCloseTo(0.398, 3);
    expect(channelOhms(logic, 4.5)).toBe(0.1);
    expect(channelOhms(logic, 9)).toBe(0.1);
  });
  it('never gets more resistive as the gate voltage rises', () => {
    let last = Infinity;
    for (let v = 2; v <= 6; v += 0.1) {
      const now = channelOhms(logic, v);
      expect(now).toBeLessThanOrEqual(last);
      last = now;
    }
  });
  it('passes nothing when off, and the whole supply sits across it', () => {
    const r = mosSwitch(lampOn12, 0);
    expect(r).toMatchObject({ state: 'off', amps: 0, vds: 12, loadVolts: 0, watts: 0, share: 0 });
  });
  it('fully on, nearly all the voltage reaches the load and little heat is made', () => {
    const r = mosSwitch(lampOn12, 5);
    expect(r.amps).toBeCloseTo(12 / 6.1, 6);
    expect(r.vds).toBeCloseTo(0.1967, 3);
    expect(r.watts).toBeCloseTo(0.387, 3);
    expect(r.share).toBeCloseTo(1, 9);
    expect(r.vds + r.loadVolts).toBeCloseTo(12, 9);
  });
  it('half on with a big load, it makes a lot of heat', () => {
    const r = mosSwitch(lampOn12, 3);
    expect(r.state).toBe('partly');
    expect(r.amps).toBeCloseTo(0.975, 2);
    expect(r.watts).toBeCloseTo(6.0, 1);
    expect(r.watts).toBeGreaterThan(mosSwitch(lampOn12, 5).watts * 10);
    expect(r.watts).toBeLessThanOrEqual(worstWatts(lampOn12) + 1e-9);
  });
  it('a standard part on 5 V is only partly on', () => {
    const standard = { vth: 3, vFull: 10, ron: 0.05, supply: 12, loadOhms: 6 };
    expect(mosSwitch(standard, 5).state).toBe('partly');
    expect(mosSwitch(standard, 10).state).toBe('on');
    expect(mosSwitch(standard, 5).watts).toBeGreaterThan(1);
  });
  it('the worst heat is when the channel matches the load', () => {
    expect(worstWatts(lampOn12)).toBe(6);
  });
});

describe('the finger and the comparison', () => {
  it('runs through a fixed sequence that repeats and visits all three states', () => {
    const states = FINGER_STEPS.map((_, i) => mosState(logic, fingerVolts(logic, i)));
    expect(new Set(states)).toEqual(new Set(['off', 'partly', 'on']));
    expect(fingerVolts(logic, 0)).toBe(4.05);
    expect(fingerVolts(logic, FINGER_STEPS.length)).toBe(fingerVolts(logic, 0));
    expect(states[0]).not.toBe('off');
  });
  it('works out a bipolar base current', () => {
    expect(baseMilliamps(5, 1000)).toBeCloseTo(4.3, 9);
    expect(baseMilliamps(0.5, 1000)).toBe(0);
    expect(baseMilliamps(0, 1000)).toBe(0);
  });
});

describe('formatting', () => {
  it('prints currents, heat, volts and ohms the way the picture shows them', () => {
    expect(formatAmps(0)).toBe('about 0');
    expect(formatAmps(0.35)).toBe('350 mA');
    expect(formatAmps(0.0043)).toBe('4.3 mA');
    expect(formatAmps(1.967)).toBe('1.97 A');
    expect(formatHeat(0)).toBe('about 0 W');
    expect(formatHeat(0.387)).toBe('390 mW');
    expect(formatHeat(5.96)).toBe('6 W');
    expect(formatVolts(0.1967)).toBe('0.2 V');
    expect(formatVolts(12)).toBe('12 V');
    expect(formatChannel(6.31)).toBe('6.3 Ω');
    expect(formatChannel(Infinity)).toBe('no path');
  });
});

describe('reading a mosswitch picture', () => {
  it('fills in defaults', () => {
    const c = mosConfig({});
    expect(c).toMatchObject({ supply: 12, loadOhms: 6, loadKind: 'lamp', loadLabel: 'lamp', vth: 2, vFull: 4.5, ron: 0.1, drive: 'fixed', startGate: 0, pulldown: 'none' });
    expect(c.show).toEqual(['gate', 'current', 'state']);
  });
  it('picks the drive from the settings', () => {
    expect(mosConfig({ gate: [0, 2, 5] })).toMatchObject({ drive: 'slider', startGate: 0 });
    expect(mosConfig({ gate: [0, 2, 5], startGate: 5 }).startGate).toBe(5);
    expect(mosConfig({ control: 5, switch: true })).toMatchObject({ drive: 'control', control: 5, toggle: true });
    expect(mosConfig({ floating: true, finger: true, pulldown: 'add' })).toMatchObject({ drive: 'floating', finger: true, pulldown: 'add' });
    expect(mosConfig({ load: { kind: 'led', ohms: 350 } }).loadLabel).toBe('LED');
  });
});

describe('checking a mosswitch picture', () => {
  it('accepts sensible pictures', () => {
    expect(checkMosSwitch({})).toEqual([]);
    expect(checkMosSwitch({ supply: 12, load: { kind: 'motor', ohms: 6, label: 'motor' }, gate: [0, 1, 2, 3, 4, 5], show: ['gate', 'current', 'vds', 'power', 'state'], maxWatts: 2 })).toEqual([]);
    expect(checkMosSwitch({ control: 5, finger: true, pulldown: 'add' })).toEqual([]);
    expect(checkMosSwitch({ floating: true, finger: true, pulldown: true })).toEqual([]);
    expect(checkMosSwitch({ gate: [0, 5], compare: { baseOhms: 1000 }, expect: { at: 5, baseMilliamps: 4.3, state: 'on' } })).toEqual([]);
    expect(checkMosSwitch({ startGate: 3, hide: true })).toEqual([]);
  });
  it('checks the numbers a lesson quotes', () => {
    const base = { supply: 12, load: { kind: 'lamp', ohms: 6 }, gate: [0, 3, 5], maxWatts: 2 };
    expect(checkMosSwitch({ ...base, expect: { state: 'off', amps: 0 } })).toEqual([]);
    expect(checkMosSwitch({ ...base, expect: [{ at: 3, state: 'partly', amps: 0.975, watts: 6, hot: true }, { at: 5, state: 'on', amps: 1.97, vds: 0.197, watts: 0.387, ohms: 0.1, hot: false }] })).toEqual([]);
    expect(checkMosSwitch({ ...base, expect: { at: 5, amps: 2.5 } })[0]).toMatch(/lesson expects 2.5/);
    expect(checkMosSwitch({ ...base, expect: { at: 3, state: 'on' } })[0]).toMatch(/"partly"/);
    expect(checkMosSwitch({ ...base, expect: { at: 3, hot: false } })[0]).toMatch(/hot is true/);
    expect(checkMosSwitch({ ...base, expect: { at: 0, ohms: 5 } })[0]).toMatch(/no Ω/);
    expect(checkMosSwitch({ ...base, expect: { at: 3, volts: 2 } })[0]).toMatch(/"volts" is not a setting/);
    expect(checkMosSwitch({ supply: 12, gate: [0, 5], expect: { at: 5, hot: false } })[0]).toMatch(/needs "maxWatts"/);
    expect(checkMosSwitch({ gate: [0, 5], expect: { at: 5, baseMilliamps: 4.3 } })[0]).toMatch(/needs "compare"/);
  });
  it('rejects muddled settings', () => {
    expect(checkMosSwitch({ colour: 'red' })[0]).toMatch(/not a setting/);
    expect(checkMosSwitch({ vth: 5, vFull: 4 })[0]).toMatch(/must be higher/);
    expect(checkMosSwitch({ ron: 0 })[0]).toMatch(/positive/);
    expect(checkMosSwitch({ load: { kind: 'heater', ohms: 6 } })[0]).toMatch(/kind must be one of/);
    expect(checkMosSwitch({ load: { kind: 'lamp', ohms: 6, label: 'B' } })[0]).toMatch(/A to D/);
    expect(checkMosSwitch({ gate: [0, 5], control: 5 })[0]).toMatch(/one way to drive/);
    expect(checkMosSwitch({ gate: [5, 0] })[0]).toMatch(/lowest to highest/);
    expect(checkMosSwitch({ gate: [0, 5], startGate: 3 })[0]).toMatch(/not one of the choices/);
    expect(checkMosSwitch({ gate: [] })[0]).toMatch(/list of gate voltages/);
    expect(checkMosSwitch({ switch: true })[0]).toMatch(/needs "control"/);
    expect(checkMosSwitch({ gate: [0, 5], finger: true })[0]).toMatch(/left unconnected/);
    expect(checkMosSwitch({ gate: [0, 5], pulldown: true })[0]).toMatch(/only matters/);
    expect(checkMosSwitch({ floating: true, pulldown: 'maybe' })[0]).toMatch(/"pulldown" must be/);
    expect(checkMosSwitch({ floating: true, pulldown: true, startGate: 3 })[0]).toMatch(/sits at 0 V/);
    expect(checkMosSwitch({ show: ['gate', 'speed'] })[0]).toMatch(/"show" must be a list/);
    expect(checkMosSwitch({ hide: true, show: ['gate'] })[0]).toMatch(/leaves every reading out/);
    expect(checkMosSwitch({ floating: true, compare: { baseOhms: 1000 } })[0]).toMatch(/needs a control voltage/);
    expect(checkMosSwitch({ gate: [0, 5], compare: {} })[0]).toMatch(/baseOhms/);
    expect(checkMosSwitch({ hide: 'yes' })[0]).toMatch(/true or false/);
  });
});

describe('transistor terminals', () => {
  it('names them by kind', () => {
    expect(terminalsOf('npn')).toEqual(['base', 'collector', 'emitter']);
    expect(terminalsOf('pnp')).toEqual(['base', 'collector', 'emitter']);
    expect(terminalsOf('nmos')).toEqual(['gate', 'drain', 'source']);
  });
  it('has a note for every terminal', () => {
    for (const kind of ['npn', 'pnp', 'nmos'] as const) for (const t of terminalsOf(kind)) expect(terminalNote(kind, t)).toMatch(new RegExp(t));
    expect(terminalNote('pnp', 'emitter')).toMatch(/comes in/);
    expect(terminalNote('npn', 'emitter')).toMatch(/leaves/);
  });
});

describe('checking a transparts picture', () => {
  const npn = { id: 't', kind: 'npn' };
  it('accepts sensible pictures', () => {
    expect(checkTransParts({ items: [npn], names: true, arrow: true })).toEqual([]);
    expect(checkTransParts({ items: [npn], pins: true, hide: true })).toEqual([]);
    expect(checkTransParts({ items: [npn, { id: 'p', kind: 'pnp' }, { id: 'm', kind: 'nmos' }], tap: true, hide: true })).toEqual([]);
    expect(checkTransParts({ items: [{ ...npn, legs: ['emitter', 'base', 'collector'] }], package: true, names: true })).toEqual([]);
    expect(checkTransParts({ items: [{ ...npn, legs: ['emitter', 'base', 'collector'] }], symbol: false, package: true, pins: true })).toEqual([]);
    expect(checkTransParts({ items: [{ id: 'm', kind: 'nmos', label: 'first part' }], package: true })).toEqual([]);
  });
  it('rejects muddled settings', () => {
    expect(checkTransParts({})[0]).toMatch(/one to three/);
    expect(checkTransParts({ items: [npn, npn] })[0]).toMatch(/share an id/);
    expect(checkTransParts({ items: [{ id: 't', kind: 'jfet' }] })[0]).toMatch(/npn, pnp or nmos/);
    expect(checkTransParts({ items: [{ id: 'a b', kind: 'npn' }] })[0]).toMatch(/needs an id/);
    expect(checkTransParts({ items: [{ ...npn, label: 'C' }] })[0]).toMatch(/A to D/);
    expect(checkTransParts({ items: [npn], symbol: false })[0]).toMatch(/nothing to draw/);
    expect(checkTransParts({ items: [npn], hide: true, names: true })[0]).toMatch(/"hide" leaves/);
    expect(checkTransParts({ items: [{ id: 'm', kind: 'nmos' }], arrow: true })[0]).toMatch(/needs an NPN or a PNP/);
    expect(checkTransParts({ items: [npn], symbol: false, package: true, arrow: true })[0]).toMatch(/needs the symbol/);
    expect(checkTransParts({ items: [npn, { id: 'p', kind: 'pnp' }], pins: true })[0]).toMatch(/single transistor/);
    expect(checkTransParts({ items: [npn], pins: true, tap: true }).join()).toMatch(/not both/);
    expect(checkTransParts({ items: [npn], symbol: false, package: true, pins: true })[0]).toMatch(/needs "legs"/);
    expect(checkTransParts({ items: [npn], tap: true })[0]).toMatch(/at least two/);
    expect(checkTransParts({ items: [{ ...npn, legs: ['gate', 'drain', 'source'] }], package: true })[0]).toMatch(/once each/);
    expect(checkTransParts({ items: [{ ...npn, legs: ['emitter', 'base', 'collector'] }] })[0]).toMatch(/only shows with/);
    expect(checkTransParts({ items: [npn], letters: true })[0]).toMatch(/not a setting/);
    expect(checkTransParts({ items: [npn], names: 'yes' })[0]).toMatch(/true or false/);
  });
});

describe('events', () => {
  const known = (e: string) => MOSFET_EVENTS.some((p) => p.test(e));
  it('covers everything the pictures send', () => {
    for (const e of ['gate-0', 'gate-4.5', 'on', 'off', 'partly', 'hot', 'press', 'release', 'finger-near', 'finger-away', 'flicker', 'steady', 'stuck-on', 'pulldown-added', 'pulldown-removed', 'pin-base', 'pin-source', 'part-t1']) expect(known(e)).toBe(true);
  });
  it('and nothing else', () => {
    for (const e of ['gate-', 'pin-anode', 'onn', 'finger', 'part-']) expect(known(e)).toBe(false);
  });
});
