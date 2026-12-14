import { describe, expect, it } from 'vitest';
import { analyze, blockingParts, burntParts, checkDiodeSetup, checkDiodeState, conductingParts, flippedOf, isDiodeLike, ledGlow, litParts, settle, type SchematicPart, type SchematicSpec } from './schematic';

/** One loop: battery on the left, then the listed parts in a row along the top, and a wire back along the bottom. */
function loop(volts: number, parts: Partial<SchematicPart>[]): SchematicSpec {
  const n = parts.length;
  return {
    cols: n,
    rows: 2,
    wires: [[n, 0, n, 2], [n, 2, 0, 2]],
    parts: [{ id: 'b', kind: 'battery', at: [0, 0, 0, 2], volts }, ...parts.map((p, i) => ({ id: `p${i}`, kind: 'resistor', ...p, at: [i, 0, i + 1, 0] }) as SchematicPart)],
  };
}
const near = (got: number, want: number) => expect(Math.abs(got - want)).toBeLessThan(Math.abs(want) * 0.002 + 1e-6);

describe('a diode in a loop with a resistor', () => {
  const spec = loop(9, [
    { id: 'd', kind: 'diode' },
    { id: 'r', kind: 'resistor', ohms: 1000 },
  ]);

  it('conducts forward and keeps 0.7 V', () => {
    const now = analyze(spec);
    near(now.amps.r, 0.0083);
    near(now.amps.d, 0.0083);
    near(now.across.d, 0.7);
    near(now.across.r, 8.3);
    expect(now.state.d).toBe('on');
    expect(conductingParts(now)).toEqual(['d']);
    expect(blockingParts(now)).toEqual([]);
    expect(now.short).toBe(false);
  });

  it('blocks when turned round, with the whole battery voltage backward across it', () => {
    const now = analyze(spec, {}, { flipped: { d: true } });
    expect(now.amps.r).toBe(0);
    expect(now.amps.d).toBe(0);
    near(now.across.d, -9);
    expect(now.across.r).toBe(0);
    expect(now.state.d).toBe('off');
    expect(blockingParts(now)).toEqual(['d']);
  });

  it('starts the other way round when marked reversed, and a flip then puts it right', () => {
    const backward = loop(9, [
      { id: 'd', kind: 'diode', reversed: true },
      { id: 'r', kind: 'resistor', ohms: 1000 },
    ]);
    expect(analyze(backward).state.d).toBe('off');
    expect(analyze(backward, {}, { flipped: { d: true } }).state.d).toBe('on');
  });

  it('blocks when the battery is turned round instead', () => {
    const now = analyze(spec, {}, { flipped: { b: true } });
    expect(now.state.d).toBe('off');
    expect(now.amps.b).toBe(0);
    // A battery's voltage is still counted from its own + end to its own − end.
    near(now.across.b, 9);
  });

  it('passes nothing when the supply is below the forward voltage', () => {
    const now = analyze(spec, {}, { volts: { b: 0.5 } });
    expect(now.state.d).toBe('off');
    expect(now.amps.r).toBe(0);
    near(now.across.d, 0.5);
  });

  it('follows the battery slider and a resistor slider', () => {
    near(analyze(spec, {}, { volts: { b: 5 } }).amps.r, 0.0043);
    near(analyze(spec, {}, { ohms: { r: 430 } }).amps.r, 8.3 / 430);
  });

  it('uses a different forward voltage when given one', () => {
    const schottky = loop(5, [
      { id: 'd', kind: 'diode', vf: 0.3 },
      { id: 'r', kind: 'resistor', ohms: 470 },
    ]);
    near(analyze(schottky).amps.r, 0.01);
  });

  it('is read correctly by a voltmeter across it and an ammeter in line', () => {
    // The diode is on the top rail (row 1), with a voltmeter bridging it one row up.
    const metered: SchematicSpec = {
      cols: 3,
      rows: 3,
      wires: [[0, 0, 0, 1], [1, 0, 1, 1], [3, 1, 3, 3], [3, 3, 0, 3]],
      parts: [
        { id: 'b', kind: 'battery', at: [0, 1, 0, 3], volts: 9 },
        { id: 'd', kind: 'diode', at: [0, 1, 1, 1] },
        { id: 'v', kind: 'voltmeter', at: [0, 0, 1, 0] },
        { id: 'a', kind: 'meter', at: [1, 1, 2, 1] },
        { id: 'r', kind: 'resistor', at: [2, 1, 3, 1], ohms: 1000 },
      ],
    };
    const now = analyze(metered);
    near(now.across.v, 0.7);
    near(now.amps.a, 0.0083);
  });
});

describe('diodes that burn out or fail', () => {
  it('burns out above its current limit and leaves the loop open', () => {
    const spec = loop(9, [
      { id: 'd', kind: 'diode', maxAmps: 1 },
      { id: 'r', kind: 'resistor', ohms: 4 },
    ]);
    const after = settle(spec);
    expect(after.blown).toEqual(['d']);
    near(after.why.d.amps as number, 8.3 / 4);
    expect(burntParts(spec, after.changes)).toEqual(['d']);
    expect(after.result.state.d).toBe('dead');
    expect(after.result.amps.r).toBe(0);
    // It stays dead until replaced, and burns again if nothing else has changed.
    expect(settle(spec, {}, after.changes).blown).toEqual([]);
    expect(settle(spec, {}, { ...after.changes, fault: {} }).blown).toEqual(['d']);
  });

  it('survives at or under its limit', () => {
    const spec = loop(9, [
      { id: 'd', kind: 'diode', maxAmps: 1 },
      { id: 'r', kind: 'resistor', ohms: 8.3 },
    ]);
    expect(settle(spec).blown).toEqual([]);
  });

  it('fails when the backward voltage is more than it can block', () => {
    const spec = loop(24, [
      { id: 'd', kind: 'diode', reversed: true, maxReverse: 20 },
      { id: 'r', kind: 'resistor', ohms: 1000 },
    ]);
    const after = settle(spec);
    expect(after.blown).toEqual(['d']);
    near(after.why.d.reverse as number, 24);
    expect(settle(spec, {}, { volts: { b: 12 } }).blown).toEqual([]);
  });
});

describe('LEDs', () => {
  const red = (ohms: number, extra: Partial<SchematicPart> = {}) =>
    loop(9, [
      { id: 'r', kind: 'resistor', ohms },
      { id: 'd', kind: 'led', color: 'red', maxAmps: 0.03, ...extra },
    ]);

  it('takes its forward voltage from its color', () => {
    near(analyze(red(350)).amps.d, 0.02);
    near(analyze(red(350)).across.d, 2);
    near(analyze(red(350, { color: 'blue' })).amps.d, 6 / 350);
    near(analyze(red(350, { color: 'green' })).across.d, 2.2);
    near(analyze(red(350, { color: 'white', vf: 3.2 })).across.d, 3.2);
  });

  it('glows forward and is dark backward', () => {
    expect(analyze(red(350)).glow.d).toBe(1);
    expect(litParts(red(350))).toEqual(['d']);
    expect(litParts(red(350), {}, { flipped: { d: true } })).toEqual([]);
    expect(analyze(red(350), {}, { flipped: { d: true } }).state.d).toBe('off');
  });

  it('gets brighter with current, but not in proportion', () => {
    const half = analyze(red(700)).glow.d; // 10 mA
    const quarter = analyze(red(1400)).glow.d; // 5 mA
    expect(half).toBeGreaterThan(0.7);
    expect(half).toBeLessThan(0.85);
    expect(quarter).toBeGreaterThan(0.4);
    expect(quarter).toBeLessThan(half);
    expect(ledGlow(0.04)).toBe(1);
    expect(ledGlow(0.0001)).toBe(0);
    expect(ledGlow(0.01, 0.01)).toBe(1);
  });

  it('burns out with too small a resistor, and says how much current did it', () => {
    const after = settle(red(47));
    expect(after.blown).toEqual(['d']);
    near(after.why.d.amps as number, 7 / 47);
    expect(after.result.glow.d).toBe(0);
    expect(litParts(red(47))).toEqual([]);
  });

  it('burns out with no resistor at all, and that clears the short', () => {
    const bare = loop(9, [{ id: 'd', kind: 'led', color: 'red', maxAmps: 0.03 }]);
    expect(analyze(bare).short).toBe(true);
    const after = settle(bare);
    expect(after.blown).toEqual(['d']);
    expect(after.why.d.amps as number).toBeGreaterThan(100);
    expect(after.result.short).toBe(false);
    expect(after.result.amps.b).toBe(0);
  });

  it('does not conduct on a supply just under its forward voltage, and is swamped just over it', () => {
    const bare = (volts: number) => loop(volts, [{ id: 'd', kind: 'led', color: 'red', maxAmps: 0.03 }]);
    expect(settle(bare(1.9)).result.amps.d).toBe(0);
    expect(settle(bare(2.2)).blown).toEqual(['d']);
  });

  it('adds forward voltages in series', () => {
    const two = loop(9, [
      { id: 'r', kind: 'resistor', ohms: 250 },
      { id: 'd1', kind: 'led', color: 'red' },
      { id: 'd2', kind: 'led', color: 'red' },
    ]);
    const now = analyze(two);
    near(now.amps.r, 0.02);
    near(now.across.d1, 2);
    near(now.across.d2, 2);
    near(now.across.r, 5);
    expect(litParts(two)).toEqual(['d1', 'd2']);
    // Three blue LEDs need 9 V before anything is left for the resistor: on 8 V none lights.
    const three = loop(8, [
      { id: 'r', kind: 'resistor', ohms: 100 },
      { id: 'd1', kind: 'led', color: 'blue' },
      { id: 'd2', kind: 'led', color: 'blue' },
      { id: 'd3', kind: 'led', color: 'blue' },
    ]);
    expect(litParts(three)).toEqual([]);
    expect(analyze(three).amps.r).toBe(0);
  });

  it('lets the LED with the lower forward voltage take everything when two share one resistor', () => {
    const shared: SchematicSpec = {
      cols: 3,
      rows: 2,
      wires: [[1, 0, 3, 0], [0, 2, 3, 2]],
      parts: [
        { id: 'b', kind: 'battery', at: [0, 0, 0, 2], volts: 9 },
        { id: 'r', kind: 'resistor', at: [0, 0, 1, 0], ohms: 175 },
        { id: 'd1', kind: 'led', at: [2, 0, 2, 2], vf: 1.9 },
        { id: 'd2', kind: 'led', at: [3, 0, 3, 2], vf: 2.0 },
      ],
    };
    const now = analyze(shared);
    near(now.amps.r, 7.1 / 175);
    near(now.amps.d1, 7.1 / 175);
    expect(now.amps.d2).toBe(0);
    expect(litParts(shared)).toEqual(['d1']);
    // With a limit, the greedy one burns out, and then the other takes the lot and follows it.
    const limited: SchematicSpec = { ...shared, parts: shared.parts.map((p) => (p.kind === 'led' ? { ...p, maxAmps: 0.03 } : p)) };
    expect(settle(limited).blown).toEqual(['d1', 'd2']);
  });

  it('shares properly when each parallel LED has its own resistor', () => {
    const own: SchematicSpec = {
      cols: 3,
      rows: 4,
      wires: [[0, 0, 3, 0], [0, 4, 3, 4]],
      parts: [
        { id: 'b', kind: 'battery', at: [0, 0, 0, 4], volts: 9 },
        { id: 'r1', kind: 'resistor', at: [2, 0, 2, 2], ohms: 355 },
        { id: 'd1', kind: 'led', at: [2, 2, 2, 4], vf: 1.9 },
        { id: 'r2', kind: 'resistor', at: [3, 0, 3, 2], ohms: 350 },
        { id: 'd2', kind: 'led', at: [3, 2, 3, 4], vf: 2.0 },
      ],
    };
    const now = analyze(own);
    near(now.amps.d1, 0.02);
    near(now.amps.d2, 0.02);
    near(now.amps.b, 0.04);
  });

  it('leaves an LED with neither a color nor a forward voltage exactly as it was: a 150 Ω lamp', () => {
    const old = loop(9, [
      { id: 'r', kind: 'resistor', ohms: 300 },
      { id: 'd', kind: 'led' },
    ]);
    expect(isDiodeLike(old.parts[2])).toBe(false);
    const now = analyze(old);
    near(now.amps.d, 0.02);
    near(now.across.d, 3);
    expect(now.state.d).toBeUndefined();
    near(now.glow.d, Math.pow(1 / 3, 1.5));
    // Turned round on paper (its ends swapped), it still lights: the early chapters draw it that way.
    const swapped = { ...old, parts: old.parts.map((p) => (p.id === 'd' ? { ...p, at: [p.at[2], p.at[3], p.at[0], p.at[1]] as SchematicPart['at'] } : p)) };
    near(analyze(swapped).amps.d, 0.02);
    expect(checkDiodeSetup({ ...old, parts: old.parts.map((p) => (p.id === 'd' ? { ...p, maxAmps: 0.03 } : p)) })).toHaveLength(1);
  });
});

describe('a diode guarding against a backward battery', () => {
  const guarded = loop(9, [
    { id: 'd', kind: 'diode' },
    { id: 'load', kind: 'lamp', ohms: 83 },
  ]);

  it('costs its forward voltage the right way round', () => {
    const now = analyze(guarded);
    near(now.across.load, 8.3);
    near(now.amps.load, 0.1);
  });

  it('lets nothing through with the battery backward', () => {
    const now = settle(guarded, {}, { flipped: { b: true } }).result;
    expect(now.amps.load).toBe(0);
    expect(now.across.load).toBe(0);
    expect(now.state.d).toBe('off');
    near(now.across.d, -9);
  });

  it('without the diode, a backward battery drives the load backward', () => {
    const bare = loop(9, [{ id: 'load', kind: 'resistor', ohms: 90 }]);
    const now = analyze(bare, {}, { flipped: { b: true } });
    near(now.amps.load, 0.1);
    near(now.across.load, -9);
  });
});

describe('a Zener with a series resistor', () => {
  // Battery, resistor along the top, then the Zener down the right side with its cathode (bar) at the top.
  const regulator = (extra: SchematicPart[] = []): SchematicSpec => ({
    cols: 3,
    rows: 2,
    wires: [[1, 0, 3, 0], [0, 2, 3, 2]],
    parts: [{ id: 'b', kind: 'battery', at: [0, 0, 0, 2], volts: 9 }, { id: 'r', kind: 'resistor', at: [0, 0, 1, 0], ohms: 390 }, { id: 'z', kind: 'zener', at: [2, 2, 2, 0], vz: 5.1 }, ...extra],
  });

  it('holds its voltage as the input slides', () => {
    for (const volts of [7, 9, 12, 15]) {
      const now = analyze(regulator(), {}, { volts: { b: volts } });
      near(now.across.z, -5.1);
      near(now.amps.r, (volts - 5.1) / 390);
      expect(now.state.z).toBe('breakdown');
      expect(conductingParts(now)).toEqual(['z']);
    }
  });

  it('drops out when the input is below its voltage: the output just follows the input', () => {
    const now = analyze(regulator(), {}, { volts: { b: 4 } });
    expect(now.state.z).toBe('off');
    expect(now.amps.r).toBe(0);
    near(now.across.z, -4);
  });

  it('keeps holding with a light load, and gives up with a heavy one', () => {
    const light = analyze(regulator([{ id: 'load', kind: 'resistor', at: [3, 0, 3, 2], ohms: 1000 }]));
    near(light.across.load, 5.1);
    near(light.amps.load, 0.0051);
    near(light.amps.z, 0.01 - 0.0051);
    const heavy = analyze(regulator([{ id: 'load', kind: 'resistor', at: [3, 0, 3, 2], ohms: 220 }]));
    expect(heavy.state.z).toBe('off');
    near(heavy.across.load, (9 * 220) / 610);
  });

  it('is an ordinary 0.7 V diode the other way round', () => {
    const now = analyze(regulator(), {}, { flipped: { z: true } });
    expect(now.state.z).toBe('on');
    near(now.across.z, 0.7);
    near(now.amps.r, 8.3 / 390);
  });
});

describe('checks a lesson can make', () => {
  const spec = loop(9, [
    { id: 'r', kind: 'resistor', ohms: 47 },
    { id: 'd', kind: 'led', color: 'red', maxAmps: 0.03 },
    { id: 'g', kind: 'diode' },
  ]);

  it('passes when the lesson is right', () => {
    const flipped = { flip: ['g'], conducting: [], blocking: ['d', 'g'], burnt: [] };
    expect(checkDiodeState(spec, flipped, settle(spec, {}, { flipped: flippedOf(flipped) }))).toEqual([]);
    const plain = { burnt: ['d'], conducting: [], blocking: ['g'] };
    expect(checkDiodeState(spec, plain, settle(spec))).toEqual([]);
    const safe = { conducting: ['d', 'g'], burnt: [] };
    expect(checkDiodeState(spec, safe, settle(spec, {}, { ohms: { r: 315 } }))).toEqual([]);
  });

  it('says what is wrong when the lesson is wrong', () => {
    expect(checkDiodeState(spec, { conducting: ['d'] }, settle(spec))).toHaveLength(1);
    expect(checkDiodeState(spec, { flip: ['r'] }, settle(spec))).toHaveLength(1);
    expect(checkDiodeState(spec, { blocking: ['nobody'] }, settle(spec)).length).toBeGreaterThan(0);
  });

  it('spots badly set up parts', () => {
    expect(checkDiodeSetup(spec, { flippable: ['d', 'g', 'b'] })).toEqual([]);
    expect(checkDiodeSetup(spec, { flippable: ['r'] })).toHaveLength(1);
    expect(checkDiodeSetup(loop(9, [{ id: 'z', kind: 'zener' }]))).toHaveLength(1);
    expect(checkDiodeSetup(loop(9, [{ id: 'x', kind: 'resistor', vf: 2 }]))).toHaveLength(1);
    expect(checkDiodeSetup(loop(9, [{ id: 'd', kind: 'led', color: 'purple' as never }]))).toHaveLength(1);
  });
});
