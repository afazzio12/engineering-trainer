import { describe, expect, it } from 'vitest';
import { CAPPARTS_EVENTS, capUnits, checkCapCode, checkCapFit, decodeCap, decodeWorking, encodeCap, fitStatus, fitVerdict, formatCap, picofaradsOf, printedOn } from './capcode';
import { analyze, usesPower, type SchematicSpec } from './schematic';

describe('three-digit capacitor codes', () => {
  it('reads two digits, then that many zeros, in picofarads', () => {
    expect(decodeCap('104')).toBe(100000);
    expect(decodeCap('472')).toBe(4700);
    expect(decodeCap('220')).toBe(22);
    expect(decodeCap('101')).toBe(100);
    expect(decodeCap('105')).toBe(1000000);
  });
  it('refuses anything that is not such a code', () => {
    for (const bad of ['10', '1040', '1o4', '047', '109', '']) expect(decodeCap(bad)).toBeUndefined();
  });
  it('writes the code for a value, and gets the same value back', () => {
    expect(encodeCap(100000)).toBe('104');
    expect(encodeCap(22)).toBe('220');
    expect(encodeCap(4700)).toBe('472');
    for (const code of ['100', '221', '333', '474', '106', '687']) expect(encodeCap(decodeCap(code) as number)).toBe(code);
  });
  it('has no code for a value that needs three digits, or is too small', () => {
    expect(encodeCap(123)).toBeUndefined();
    expect(encodeCap(5)).toBeUndefined();
    expect(encodeCap(4.7)).toBeUndefined();
  });
  it('names a value in the unit people use', () => {
    expect(formatCap(47)).toBe('47 pF');
    expect(formatCap(4700)).toBe('4.7 nF');
    expect(formatCap(100000)).toBe('100 nF');
    expect(formatCap(1000000)).toBe('1 µF');
    expect(formatCap(470e6)).toBe('470 µF');
    expect(formatCap(2200e6)).toBe('2,200 µF');
  });
  it('writes out the working', () => {
    expect(decodeWorking('104')).toBe('10 then 4 zeros = 100,000 pF = 100 nF = 0.1 µF');
    expect(decodeWorking('472')).toBe('47 then 2 zeros = 4,700 pF = 4.7 nF');
    expect(decodeWorking('221')).toBe('22 then 1 zero = 220 pF');
    expect(decodeWorking('100')).toBe('10 then no zeros = 10 pF');
    expect(decodeWorking('12')).toBeUndefined();
    expect(capUnits(10000)).toBe('10,000 pF = 10 nF = 0.01 µF');
  });
  it('knows an item’s value and what is printed on a can', () => {
    expect(picofaradsOf({ id: 'a', kind: 'ceramic', code: '104' })).toBe(100000);
    expect(picofaradsOf({ id: 'b', kind: 'electrolytic', microfarads: 470, rating: 16 })).toBe(470e6);
    expect(printedOn({ id: 'b', kind: 'electrolytic', microfarads: 470, rating: 16 })).toEqual(['470 µF', '16 V']);
    expect(printedOn({ id: 'c', kind: 'electrolytic', microfarads: 2200, rating: 6.3 })).toEqual(['2,200 µF', '6.3 V']);
  });
});

describe('fitting an electrolytic', () => {
  it('is fine the right way round, up to and including its rating', () => {
    expect(fitVerdict(16, 5, false)).toBe('ok');
    expect(fitVerdict(16, 16, false)).toBe('ok');
  });
  it('fails over its rating', () => {
    expect(fitVerdict(6.3, 12, false)).toBe('overvoltage');
  });
  it('fails backward, whatever the voltage', () => {
    expect(fitVerdict(16, 5, true)).toBe('reversed');
    expect(fitVerdict(6.3, 12, true)).toBe('reversed');
  });
  it('says why', () => {
    expect(fitStatus('overvoltage', 6.3, 12)).toBe('Failed. 12 V across a part rated for 6.3 V.');
    expect(fitStatus('reversed', 16, 5)).toContain('fitted backward: the insulating layer inside breaks down');
    expect(fitStatus('ok', 16, 5)).toBe('Fine. It is the right way round, and 5 V is within its 16 V rating.');
    expect(fitStatus('ok', 16, 16)).toContain('just within');
  });
});

describe('checking a capcode picture', () => {
  const good = { items: [{ id: 'p', kind: 'ceramic', code: '104' }, { id: 'q', kind: 'electrolytic', microfarads: 470, rating: 16 }], letters: true, tap: true, hide: true, expect: { p: 100000, q: 470000000 } };
  it('passes a sound one', () => {
    expect(checkCapCode(good)).toEqual([]);
    expect(checkCapCode({ items: [{ id: 'a', kind: 'ceramic', code: 104, microfarads: 0.1, label: 'Ceramic' }], decode: true })).toEqual([]);
  });
  it('catches a wrong expected value', () => {
    expect(checkCapCode({ ...good, expect: { p: 10000 } })[0]).toContain('100,000 pF');
    expect(checkCapCode({ ...good, expect: { z: 1 } })[0]).toContain('not one of the items');
  });
  it('catches a code that does not match the stated value', () => {
    expect(checkCapCode({ items: [{ id: 'a', kind: 'ceramic', code: '104', microfarads: 0.01 }] })[0]).toContain('the code 104 means 100 nF');
  });
  it('catches bad settings', () => {
    expect(checkCapCode(undefined)).toHaveLength(1);
    expect(checkCapCode({ items: [] })).toHaveLength(1);
    expect(checkCapCode({ items: [{ id: 'a', kind: 'ceramic', code: '104' }], colour: 'red' })[0]).toContain('"colour"');
    expect(checkCapCode({ items: [{ id: 'a', kind: 'ceramic', code: '1045' }] })[0]).toContain('not a three-digit code');
    expect(checkCapCode({ items: [{ id: 'a', kind: 'ceramic' }] })[0]).toContain('needs a three-digit code');
    expect(checkCapCode({ items: [{ id: 'a', kind: 'electrolytic' }] })[0]).toContain('microfarads');
    expect(checkCapCode({ items: [{ id: 'a', kind: 'film', code: '104' }] })[0]).toContain('ceramic or electrolytic');
    expect(checkCapCode({ items: [{ id: 'a', kind: 'ceramic', code: '104' }, { id: 'a', kind: 'ceramic', code: '103' }] })[0]).toContain('repeats');
    expect(checkCapCode({ items: [{ id: 'a', kind: 'ceramic', code: '104', size: 3 }] })[0]).toContain('"size"');
    expect(checkCapCode({ items: [{ id: 'a', kind: 'ceramic', code: '104' }], decode: true, hide: true })[0]).toContain('cannot both');
  });
});

describe('checking a capfit picture', () => {
  it('passes a sound one', () => {
    expect(checkCapFit({ rating: 16, volts: [5, 9, 12, 25], startVolts: 9, expect: 'ok' })).toEqual([]);
    expect(checkCapFit({ rating: 6.3, volts: 12, still: true, expect: 'overvoltage' })).toEqual([]);
    expect(checkCapFit({ rating: 16, volts: 5, reversed: true, still: true, hideVerdict: true, expect: 'reversed' })).toEqual([]);
  });
  it('catches a wrong expected start', () => {
    expect(checkCapFit({ rating: 16, volts: [5, 25], expect: 'overvoltage' })[0]).toContain('starts as "ok"');
    expect(checkCapFit({ rating: 16, volts: 5, expect: 'fine' })[0]).toContain('ok, reversed or overvoltage');
  });
  it('catches bad settings', () => {
    expect(checkCapFit(undefined)).toHaveLength(1);
    expect(checkCapFit({ volts: 5 })[0]).toContain('rating');
    expect(checkCapFit({ rating: 16 })[0]).toContain('volts');
    expect(checkCapFit({ rating: 16, volts: [9, 5] })[0]).toContain('lowest to highest');
    expect(checkCapFit({ rating: 16, volts: [5, 9], startVolts: 7 })[0]).toContain('not one of the voltages');
    expect(checkCapFit({ rating: 5, volts: [9, 12] })[0]).toContain('fail at once');
    expect(checkCapFit({ rating: 16, volts: 5, backwards: true })[0]).toContain('"backwards"');
    expect(checkCapFit({ rating: 16, volts: 5, reversed: 'yes' })[0]).toContain('true or false');
  });
});

describe('the events the pictures send', () => {
  it('are all recognized', () => {
    for (const event of ['cap-p', 'cap-big1', 'turned', 'failed-reversed', 'failed-overvoltage', 'replaced', 'slide', 'ok']) expect(CAPPARTS_EVENTS.some((r) => r.test(event))).toBe(true);
    for (const event of ['cap-', 'failed', 'okay', 'cap-a b']) expect(CAPPARTS_EVENTS.some((r) => r.test(event))).toBe(false);
  });
});

describe('a capacitor in a circuit diagram, once things have settled', () => {
  // battery + → resistor → capacitor → battery −, with a voltmeter across the capacitor
  const series: SchematicSpec = {
    cols: 3,
    rows: 2,
    wires: [
      [0, 0, 1, 0],
      [2, 0, 3, 0],
      [3, 2, 0, 2],
      [3, 0, 4, 0],
      [4, 2, 3, 2],
    ],
    parts: [
      { id: 'b', kind: 'battery', at: [0, 0, 0, 2], volts: 9 },
      { id: 'r', kind: 'resistor', at: [1, 0, 2, 0], ohms: 1000 },
      { id: 'c', kind: 'capacitor', at: [3, 0, 3, 2], label: '100 µF', polar: true },
      { id: 'v', kind: 'voltmeter', at: [4, 0, 4, 2] },
    ],
  };
  it('passes no steady current and holds the whole battery voltage', () => {
    const a = analyze(series);
    expect(a.amps.c).toBe(0);
    expect(a.amps.r).toBeLessThan(1e-5);
    expect(a.across.c).toBeCloseTo(9, 2);
    expect(a.across.v).toBeCloseTo(9, 2);
    expect(a.across.r).toBeCloseTo(0, 2);
    expect(a.watts.c).toBe(0);
    expect(a.short).toBe(false);
  });
  it('does the same without a voltmeter', () => {
    const a = analyze({ ...series, wires: series.wires.slice(0, 3), parts: series.parts.slice(0, 3) });
    expect(a.across.c).toBeCloseTo(9, 3);
    expect(a.amps.b).toBe(0);
  });
  it('sits at the voltage of the resistor it is across', () => {
    // battery → 1 kΩ → 2 kΩ → back, with the capacitor across the 2 kΩ resistor
    const divider: SchematicSpec = {
      cols: 3,
      rows: 2,
      wires: [
        [0, 0, 1, 0],
        [2, 0, 3, 0],
        [0, 2, 3, 2],
      ],
      parts: [
        { id: 'b', kind: 'battery', at: [0, 0, 0, 2], volts: 9 },
        { id: 'r1', kind: 'resistor', at: [1, 0, 2, 0], ohms: 1000 },
        { id: 'r2', kind: 'resistor', at: [2, 0, 2, 2], ohms: 2000 },
        { id: 'c', kind: 'capacitor', at: [3, 0, 3, 2] },
      ],
    };
    const a = analyze(divider);
    expect(a.across.c).toBeCloseTo(6, 3);
    expect(a.amps.c).toBe(0);
    expect(a.amps.r1).toBeCloseTo(0.003, 6);
  });
  it('gets no power bar', () => {
    expect(usesPower({ id: 'c', kind: 'capacitor', at: [0, 0, 1, 0] })).toBe(false);
  });
});
