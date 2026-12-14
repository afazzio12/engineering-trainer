import { describe, expect, it } from 'vitest';
import {
  BJT_EVENTS,
  baseHeadroom,
  baseOverLimit,
  bjtOutcome,
  bjtSetup,
  checkBjtSwitch,
  checkTap,
  formatBaseAmps,
  formatLoadAmps,
  formatMilliwatts,
  saturationAmps,
  solveBjt,
  tapSetup,
  tapState,
  tapWaste,
  type BjtCircuit,
  type BjtDrive,
} from './bjt';

const npn: BjtCircuit = { type: 'npn', supply: 9, loadOhms: 100, loadDrop: 0, gain: 100, follower: false };
const pnp: BjtCircuit = { ...npn, type: 'pnp' };
const volts = (control: number, baseOhms: number | null = 10_000): BjtDrive => ({ mode: 'voltage', control, baseOhms, baseMicroamps: 0, pressed: false });
const micro = (baseMicroamps: number): BjtDrive => ({ mode: 'current', control: 0, baseOhms: null, baseMicroamps, pressed: false });
const button = (pressed: boolean, control = 9, baseOhms: number | null = 4700): BjtDrive => ({ mode: 'button', control, baseOhms, baseMicroamps: 0, pressed });

describe('base current', () => {
  it('needs 0.7 V before any flows', () => {
    expect(solveBjt(npn, volts(0.5)).ib).toBe(0);
    expect(solveBjt(npn, volts(0.7)).ib).toBe(0);
    expect(solveBjt(npn, volts(0.7)).state).toBe('off');
  });
  it('is the voltage left after 0.7 V, divided by the base resistor', () => {
    expect(solveBjt(npn, volts(5, 10_000)).ib).toBeCloseTo(0.00043, 9);
    expect(solveBjt(npn, volts(5, 4300)).ib).toBeCloseTo(0.001, 9);
  });
  it('for a PNP is set by how far the control sits below the supply', () => {
    expect(baseHeadroom(pnp, volts(0))).toBeCloseTo(8.3, 9);
    expect(baseHeadroom(pnp, volts(9))).toBe(0);
    expect(baseHeadroom(pnp, volts(8.5))).toBe(0);
    expect(solveBjt(pnp, volts(0, 8300)).ib).toBeCloseTo(0.001, 9);
  });
  it('is unlimited with no base resistor', () => {
    const r = solveBjt(npn, volts(5, null));
    expect(r.unlimited).toBe(true);
    expect(r.ib).toBe(Infinity);
    expect(solveBjt(npn, volts(0.5, null)).unlimited).toBe(false);
  });
});

describe('collector current', () => {
  it('is gain times base current while partly on', () => {
    const r = solveBjt(npn, micro(200));
    expect(r.ic).toBeCloseTo(0.02, 9);
    expect(r.state).toBe('active');
    expect(r.vce).toBeCloseTo(7, 9);
    expect(r.loadVolts).toBeCloseTo(2, 9);
  });
  it('stops rising at what the load allows', () => {
    expect(saturationAmps(npn)).toBeCloseTo(0.088, 9);
    const r = solveBjt(npn, micro(2000));
    expect(r.ic).toBeCloseTo(0.088, 9);
    expect(r.state).toBe('saturated');
    expect(r.vce).toBe(0.2);
    expect(r.loadVolts).toBeCloseTo(8.8, 9);
  });
  it('is fully on exactly at the edge', () => {
    expect(solveBjt(npn, micro(880)).state).toBe('saturated');
    expect(solveBjt(npn, micro(870)).state).toBe('active');
  });
  it('is zero with no base current', () => {
    const r = solveBjt(npn, micro(0));
    expect(r).toMatchObject({ ic: 0, vce: 9, loadVolts: 0, state: 'off', transistorWatts: 0, loadWatts: 0 });
  });
  it('an LED load takes its forward voltage first', () => {
    const led: BjtCircuit = { ...npn, loadOhms: 340, loadDrop: 2 };
    expect(saturationAmps(led)).toBeCloseTo(0.02, 9);
    const r = solveBjt(led, volts(5, 4300));
    expect(r.state).toBe('saturated');
    expect(r.ic).toBeCloseTo(0.02, 9);
    expect(r.loadVolts).toBeCloseTo(8.8, 9);
    expect(solveBjt({ ...led, supply: 2 }, volts(5, 4300)).state).toBe('off');
  });
});

describe('heat in the transistor', () => {
  it('is tiny when off or fully on, and large in between', () => {
    const off = solveBjt(npn, micro(0)).transistorWatts;
    const half = solveBjt(npn, micro(450)).transistorWatts;
    const on = solveBjt(npn, micro(2000)).transistorWatts;
    expect(off).toBe(0);
    expect(half).toBeCloseTo(4.5 * 0.045, 9);
    expect(on).toBeCloseTo(0.2 * 0.088, 9);
    expect(half).toBeGreaterThan(on * 10);
  });
  it('load power is its voltage times the current', () => {
    expect(solveBjt(npn, micro(2000)).loadWatts).toBeCloseTo(8.8 * 0.088, 9);
  });
});

describe('a button', () => {
  it('drives an NPN from the control voltage only while pressed', () => {
    expect(solveBjt(npn, button(false)).state).toBe('off');
    const r = solveBjt(npn, button(true, 9, 8300));
    expect(r.ib).toBeCloseTo(0.001, 9);
    expect(r.state).toBe('saturated');
  });
  it('pulls a PNP base to the bottom rail while pressed', () => {
    expect(solveBjt(pnp, button(false)).state).toBe('off');
    expect(solveBjt(pnp, button(true, 9, 8300)).ib).toBeCloseTo(0.001, 9);
  });
});

describe('the load on the emitter side', () => {
  const follower: BjtCircuit = { ...npn, follower: true };
  it('never gets more than the control minus 0.7 V', () => {
    const r = solveBjt(follower, volts(5, null));
    expect(r.loadVolts).toBeCloseTo(4.3, 6);
    expect(r.vce).toBeCloseTo(4.7, 6);
    expect(r.state).toBe('active');
    expect(r.unlimited).toBe(false);
  });
  it('loses a little more across a base resistor', () => {
    expect(solveBjt(follower, volts(5, 1000)).loadVolts).toBeLessThan(4.3);
  });
  it('is off below 0.7 V and tops out at the supply', () => {
    expect(solveBjt(follower, volts(0.5)).state).toBe('off');
    const r = solveBjt(follower, volts(12, null));
    expect(r.loadVolts).toBeCloseTo(8.8, 9);
    expect(r.state).toBe('saturated');
  });
});

describe('burning out', () => {
  it('happens with no base resistor, or above the base limit', () => {
    expect(baseOverLimit(solveBjt(npn, volts(5, null)), null)).toBe(true);
    expect(baseOverLimit(solveBjt(npn, volts(5, 43)), 50)).toBe(true);
    expect(baseOverLimit(solveBjt(npn, volts(5, 430)), 50)).toBe(false);
    expect(baseOverLimit(solveBjt(npn, volts(5, 43)), null)).toBe(false);
  });
  it('leaves the transistor doing nothing', () => {
    const setup = bjtSetup({ supply: 9, load: { kind: 'lamp', ohms: 100 }, control: 5, baseResistor: 'none' });
    expect(setup.maxBaseMilliamps).toBe(50);
    const { result, burnt } = bjtOutcome(setup, setup.circuit, setup.drive);
    expect(burnt).toBe(true);
    expect(result.ic).toBe(0);
  });
});

describe('printing', () => {
  it('base currents in the unit that reads best', () => {
    expect(formatBaseAmps(0)).toBe('0 µA');
    expect(formatBaseAmps(0.00005)).toBe('50 µA');
    expect(formatBaseAmps(0.00043)).toBe('430 µA');
    expect(formatBaseAmps(0.001)).toBe('1 mA');
    expect(formatBaseAmps(0.0125)).toBe('12.5 mA');
    expect(formatBaseAmps(Infinity)).toBe('far too much');
  });
  it('load currents and powers', () => {
    expect(formatLoadAmps(0)).toBe('0 mA');
    expect(formatLoadAmps(0.088)).toBe('88 mA');
    expect(formatLoadAmps(0.0205)).toBe('20.5 mA');
    expect(formatLoadAmps(1.2)).toBe('1.2 A');
    expect(formatMilliwatts(0.0176)).toBe('18 mW');
    expect(formatMilliwatts(1.5)).toBe('1.5 W');
  });
});

describe('reading settings', () => {
  it('fills in sensible starts', () => {
    const s = bjtSetup({ supply: 6, load: { kind: 'led', ohms: 200, color: 'blue' }, controls: [0, 1, 5], baseResistor: 4700 });
    expect(s.drive.control).toBe(0);
    expect(s.circuit.loadDrop).toBe(3);
    expect(s.show).toEqual(['collector', 'state']);
    expect(bjtSetup({ supply: 6, drive: 'button', baseResistor: 1000, load: { kind: 'motor', ohms: 30 } }).drive.control).toBe(6);
    expect(bjtSetup({ drive: 'current', baseCurrents: [50, 100] }).drive.baseMicroamps).toBe(50);
  });
});

describe('checking a bjtswitch picture', () => {
  const good = { supply: 9, load: { kind: 'lamp', ohms: 100, label: 'lamp' }, control: 5, baseResistor: 4300 };
  it('accepts a plain switch', () => {
    expect(checkBjtSwitch(good)).toEqual([]);
    expect(checkBjtSwitch({ ...good, type: 'pnp', names: true, show: ['base', 'collector', 'vce', 'power', 'loadPower', 'state'], hotMilliwatts: 300 })).toEqual([]);
  });
  it('accepts each kind of drive', () => {
    expect(checkBjtSwitch({ supply: 9, load: { kind: 'motor', ohms: 30 }, drive: 'button', baseResistor: 1000 })).toEqual([]);
    expect(checkBjtSwitch({ supply: 9, load: { kind: 'resistor', ohms: 100 }, drive: 'current', baseCurrents: [0, 100, 200, 500, 1000, 2000], baseMicroamps: 0 })).toEqual([]);
    expect(checkBjtSwitch({ ...good, control: undefined, controls: [0, 0.5, 1, 2, 5] })).toEqual([]);
    expect(checkBjtSwitch({ ...good, baseResistor: 'none' })).toEqual([]);
    expect(checkBjtSwitch({ supply: 5, pair: true, load: { kind: 'led', ohms: 150, color: 'red' }, controls: [0, 5], baseResistor: 4300 })).toEqual([]);
    expect(checkBjtSwitch({ ...good, layout: 'emitter-load' })).toEqual([]);
  });
  it('rejects settings it does not know and missing ones', () => {
    expect(checkBjtSwitch({ ...good, colour: 1 })[0]).toMatch(/not a setting/);
    expect(checkBjtSwitch({ load: good.load, control: 5, baseResistor: 100 }).join()).toMatch(/supply/);
    expect(checkBjtSwitch({ supply: 9, control: 5, baseResistor: 100 }).join()).toMatch(/load/);
    expect(checkBjtSwitch({ supply: 9, load: good.load, control: 5 }).join()).toMatch(/baseResistor/);
    expect(checkBjtSwitch({ supply: 9, load: good.load, baseResistor: 100 }).join()).toMatch(/control/);
    expect(checkBjtSwitch({ ...good, type: 'fet' }).join()).toMatch(/npn or pnp/);
    expect(checkBjtSwitch({ ...good, show: ['watts'] }).join()).toMatch(/show/);
  });
  it('rejects mixed-up drives', () => {
    expect(checkBjtSwitch({ ...good, drive: 'current', baseMicroamps: 10 }).join()).toMatch(/does not apply with drive: current/);
    expect(checkBjtSwitch({ ...good, baseMicroamps: 10 }).join()).toMatch(/only applies with drive: current/);
    expect(checkBjtSwitch({ ...good, pressed: true }).join()).toMatch(/pressed/);
    expect(checkBjtSwitch({ ...good, controls: [5, 1] }).join()).toMatch(/lowest to highest/);
    expect(checkBjtSwitch({ ...good, controls: [0, 1] }).join()).toMatch(/not one of the choices/);
    expect(checkBjtSwitch({ ...good, baseResistor: 'none', baseResistors: [100, 200] }).join()).toMatch(/none cannot/);
    expect(checkBjtSwitch({ ...good, pair: true, drive: 'button' }).join()).toMatch(/pair/);
    expect(checkBjtSwitch({ ...good, layout: 'emitter-load', type: 'pnp' }).join()).toMatch(/NPN only/);
  });
  it('rejects letter labels and LED settings on other loads', () => {
    expect(checkBjtSwitch({ ...good, load: { kind: 'lamp', ohms: 100, label: 'B' } }).join()).toMatch(/A to D/);
    expect(checkBjtSwitch({ ...good, load: { kind: 'lamp', ohms: 100, color: 'red' } }).join()).toMatch(/LED load/);
    expect(checkBjtSwitch({ ...good, load: { kind: 'led', ohms: 100, color: 'pink' } }).join()).toMatch(/color/);
  });
  it('verifies the numbers a lesson quotes', () => {
    expect(checkBjtSwitch({ ...good, expect: { base: 1, collector: 88, vce: 0.2, loadVolts: 8.8, power: 17.6, loadPower: 774.4, state: 'saturated', burnt: false } })).toEqual([]);
    expect(checkBjtSwitch({ ...good, expect: { collector: 100 } }).join()).toMatch(/collector.*88.*expects 100/);
    expect(checkBjtSwitch({ ...good, expect: { state: 'active' } }).join()).toMatch(/saturated/);
    expect(checkBjtSwitch({ ...good, expect: { watts: 1 } }).join()).toMatch(/not a setting/);
  });
  it('verifies other slider positions', () => {
    const slider = { supply: 9, load: { kind: 'resistor', ohms: 100 }, drive: 'current', baseCurrents: [0, 200, 450, 2000], hotMilliwatts: 150 };
    expect(
      checkBjtSwitch({
        ...slider,
        expect: [
          { collector: 0, state: 'off', hot: false },
          { baseMicroamps: 200, collector: 20, vce: 7, power: 140, state: 'active', hot: false },
          { baseMicroamps: 450, collector: 45, power: 202.5, hot: true },
          { baseMicroamps: 2000, collector: 88, state: 'saturated', hot: false },
        ],
      }),
    ).toEqual([]);
    expect(checkBjtSwitch({ ...slider, expect: { baseMicroamps: 300, collector: 30 } }).join()).toMatch(/not one of the slider/);
  });
  it('verifies a button, a burn-out and a pair', () => {
    const press = { supply: 9, load: { kind: 'motor', ohms: 30 }, drive: 'button', baseResistor: 830 };
    expect(checkBjtSwitch({ ...press, expect: [{ state: 'off' }, { pressed: true, base: 10, state: 'saturated' }] })).toEqual([]);
    expect(checkBjtSwitch({ ...good, baseResistor: 'none', expect: { burnt: true, collector: 0 } })).toEqual([]);
    expect(checkBjtSwitch({ ...good, expect: { burnt: true } }).join()).toMatch(/does not burn out/);
    const pair = { supply: 5, pair: true, load: { kind: 'led', ohms: 150, color: 'red' }, controls: [0, 5], baseResistor: 4300 };
    expect(
      checkBjtSwitch({
        ...pair,
        expect: [
          { type: 'npn', state: 'off' },
          { type: 'pnp', state: 'saturated' },
          { type: 'npn', control: 5, state: 'saturated', base: 1 },
          { type: 'pnp', control: 5, state: 'off' },
        ],
      }),
    ).toEqual([]);
    expect(checkBjtSwitch({ ...pair, expect: { state: 'off' } }).join()).toMatch(/which transistor/);
  });
});

describe('the tap', () => {
  it('is shut, partway or open', () => {
    expect(tapState(0)).toBe('shut');
    expect(tapState(40)).toBe('partway');
    expect(tapState(100)).toBe('open');
  });
  it('wastes nothing at either end and most at half open', () => {
    expect(tapWaste(0)).toBe(0);
    expect(tapWaste(100)).toBe(0);
    expect(tapWaste(50)).toBe(1);
    expect(tapWaste(25)).toBe(0.75);
    expect(tapWaste(75)).toBe(0.75);
  });
  it('reads its settings', () => {
    expect(tapSetup({})).toEqual({ levels: [0, 25, 50, 75, 100], start: 0 });
    expect(tapSetup({ levels: [0, 50, 100], start: 50 })).toEqual({ levels: [0, 50, 100], start: 50 });
  });
  it('checks its settings', () => {
    expect(checkTap({})).toEqual([]);
    expect(checkTap({ levels: [0, 50, 100], start: 50, names: true, terminals: true, heat: true, expect: 'partway' })).toEqual([]);
    expect(checkTap({ tap: true, terminals: true })).toEqual([]);
    expect(checkTap({ hide: true, start: 100, still: true })).toEqual([]);
    expect(checkTap({ levels: [50, 0] }).join()).toMatch(/lowest to highest/);
    expect(checkTap({ levels: [0, 120] }).join()).toMatch(/0 \(shut\) to 100/);
    expect(checkTap({ start: 30 }).join()).toMatch(/not one of the choices/);
    expect(checkTap({ terminals: true }).join()).toMatch(/names: true or tap: true/);
    expect(checkTap({ hide: true, names: true }).join()).toMatch(/hide/);
    expect(checkTap({ expect: 'open' }).join()).toMatch(/starts out "shut"/);
    expect(checkTap({ expect: 'half' }).join()).toMatch(/shut, partway or open/);
    expect(checkTap({ speed: 3 }).join()).toMatch(/not a setting/);
  });
});

describe('events', () => {
  const ok = (e: string) => BJT_EVENTS.some((re) => re.test(e));
  it('covers everything the pictures send', () => {
    for (const e of ['on', 'off', 'saturated', 'active', 'hot', 'burnt', 'replaced', 'press', 'release', 'slide', 'npn-on', 'pnp-off', 'npn-saturated', 'pnp-active', 'control-5', 'control-0.5', 'rb-4700', 'ib-200', 'level-50', 'shut', 'open', 'partway', 'hiss', 'part-inlet', 'part-handle', 'part-outlet']) expect(ok(e), e).toBe(true);
  });
  it('and nothing else', () => {
    for (const e of ['cool', 'control-', 'part-base', 'npn-hot', 'rb-none']) expect(ok(e), e).toBe(false);
  });
});
