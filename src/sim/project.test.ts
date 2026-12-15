import { describe, expect, it } from 'vitest';
import {
  PROJECT_EVENTS,
  blockTapEvents,
  budget,
  budgetEvents,
  budgetStart,
  checkBlocks,
  checkBudget,
  checkNightLight,
  checkSheet,
  dividerVolts,
  nightEvents,
  nightLedMilliamps,
  nightLight,
  nightModel,
  nightStart,
  sheetTapEvents,
  sheetTargets,
  mockPart,
} from './project';

// ---------- the mock datasheet ----------

const part = {
  name: 'KL-410',
  description: 'Low-power light sensor amplifier, 2.7 V to 5.5 V',
  pins: [
    { n: 1, name: 'OUT' },
    { n: 2, name: 'IN−' },
    { n: 3, name: 'IN+' },
    { n: 4, name: 'GND' },
    { n: 5, name: 'NC' },
    { n: 6, name: 'NC' },
    { n: 7, name: 'NC' },
    { n: 8, name: 'VCC' },
  ],
  absMax: [
    { id: 'vmax', label: 'Supply voltage', value: 7, unit: 'V' },
    { id: 'tmax', label: 'Storage temperature', value: 150, unit: '°C' },
  ],
  typical: [
    { id: 'vcc', label: 'Supply voltage', min: 2.7, typ: 5, max: 5.5, unit: 'V' },
    { id: 'icc', label: 'Supply current', typ: 0.4, max: 0.7, unit: 'mA' },
  ],
  extra: [{ id: 'order', label: 'Ordering code', value: 'KL-410-DIP8-TR' }],
};

describe('the mock datasheet', () => {
  it('lists every tappable thing', () => {
    expect(sheetTargets(mockPart({ part }))).toEqual(['vmax', 'tmax', 'vcc', 'icc', 'order', 'pin-1', 'pin-2', 'pin-3', 'pin-4', 'pin-5', 'pin-6', 'pin-7', 'pin-8']);
  });
  it('sends row, pin, found and wrong events', () => {
    expect(sheetTapEvents('vcc', undefined)).toEqual(['row-vcc']);
    expect(sheetTapEvents('pin-8', undefined)).toEqual(['pin-8']);
    expect(sheetTapEvents('vcc', 'vcc')).toEqual(['row-vcc', 'found']);
    expect(sheetTapEvents('vmax', 'vcc')).toEqual(['row-vmax', 'wrong-vmax']);
    expect(sheetTapEvents('pin-4', 'pin-8')).toEqual(['pin-4', 'wrong-pin-4']);
  });
  it('accepts a good sheet', () => {
    expect(checkSheet({ part, tap: true, target: 'vcc' })).toEqual([]);
    expect(checkSheet({ part, highlight: ['vmax', 'vcc'] })).toEqual([]);
    expect(checkSheet({ part: { ...part, pins: part.pins.slice(0, 3), extra: undefined } })).toEqual([]);
  });
  it('rejects bad sheets', () => {
    const msg = (c: Record<string, unknown>) => checkSheet(c).join(' | ');
    expect(msg({ part, target: 'vcc' })).toContain('tap: true');
    expect(msg({ part, tap: true, target: 'nope' })).toContain('"target" must be');
    expect(msg({ part, tap: true, target: 'vcc', highlight: ['vcc'] })).toContain('gives the answer away');
    expect(msg({ part, hide: true })).toContain('needs a "target"');
    expect(msg({ part: { ...part, pins: part.pins.slice(0, 5) } })).toContain('even number');
    expect(msg({ part: { ...part, pins: [{ n: 1, name: 'A' }, { n: 2, name: 'X' }, { n: 4, name: 'Y' }] } })).toMatch(/numbered 1, 2, 3.*single letters/);
    expect(msg({ part: { ...part, typical: [{ id: 'q', label: 'x', min: 5, typ: 3, unit: 'V' }] } })).toContain('smallest to largest');
    expect(msg({ part: { ...part, absMax: [...part.absMax, { id: 'vcc', label: 'Dup', value: 1, unit: 'V' }] } })).toContain('share an id');
    expect(msg({ part, colour: 'red' })).toContain('"colour" is not a setting');
    expect(msg({})).toContain('needs "part"');
  });
});

// ---------- blocks ----------

describe('a schematic in blocks', () => {
  it('sends block, found and wrong events', () => {
    expect(blockTapEvents('input', undefined)).toEqual(['block-input']);
    expect(blockTapEvents('decide', 'decide')).toEqual(['block-decide', 'found']);
    expect(blockTapEvents('output', 'decide')).toEqual(['block-output', 'wrong-output']);
  });
  it('checks its settings', () => {
    expect(checkBlocks({ layout: 'nightlight', outline: true })).toEqual([]);
    expect(checkBlocks({ layout: 'alarm', ask: 'decide', hide: true })).toEqual([]);
    expect(checkBlocks({ layout: 'alarm', labels: true })).toEqual([]);
    expect(checkBlocks({ layout: 'radio' }).join()).toContain('"layout"');
    expect(checkBlocks({ layout: 'alarm', ask: 'brain' }).join()).toContain('"ask"');
    expect(checkBlocks({ layout: 'alarm', ask: 'power', outline: true }).join()).toContain('not both');
    expect(checkBlocks({ layout: 'alarm', ask: 'power', labels: true }).join()).toContain('gives the "ask" answer away');
    expect(checkBlocks({ layout: 'alarm', hide: true }).join()).toContain('needs "ask"');
  });
});

// ---------- power budget ----------

const parts = [
  { id: 'mcu', label: 'Microcontroller', milliamps: 20 },
  { id: 'lcd', label: 'Screen', milliamps: 15 },
  { id: 'gps', label: 'GPS module', milliamps: 30, on: false },
  { id: 'led', label: 'Status LED', milliamps: 5 },
];
const aa = { id: 'aa3', label: '3 × AA', mah: 2000, volts: 4.5 };
const nine = { id: 'pp3', label: '9 V', mah: 500, volts: 9 };
const reg = { vout: 3.3, maxWatts: 0.25 };

describe('a power budget', () => {
  it('adds up the parts that are on', () => {
    const on = budgetStart(parts);
    expect(on).toEqual({ mcu: true, lcd: true, gps: false, led: true });
    const r = budget(parts, on, aa, reg, 24);
    expect(r.milliamps).toBe(40);
    expect(r.hours).toBe(50);
    expect(r.watts).toBeCloseTo(0.048, 6);
    expect(r).toMatchObject({ tooHot: false, meetsTarget: true, ok: true });
    expect(budgetEvents(r)).toEqual(['meets-target', 'ok']);
  });
  it('warns when the regulator gets too hot', () => {
    const r = budget(parts, { ...budgetStart(parts), gps: true }, nine, reg, null);
    expect(r.milliamps).toBe(70);
    expect(r.watts).toBeCloseTo(0.399, 6);
    expect(r.tooHot).toBe(true);
    expect(budgetEvents(r)).toEqual(['too-hot']);
  });
  it('misses a target the battery cannot reach', () => {
    const r = budget(parts, budgetStart(parts), nine, null, 24);
    expect(r.hours).toBe(12.5);
    expect(r.meetsTarget).toBe(false);
    expect(r.watts).toBeNull();
    expect(budgetEvents(r)).toEqual([]);
  });
  it('nothing on means no run time to speak of', () => {
    const r = budget(parts, { mcu: false, lcd: false, gps: false, led: false }, aa, null, null);
    expect(r.hours).toBe(Infinity);
    expect(r.ok).toBe(false);
  });
  it('checks its settings and expected numbers', () => {
    const config = { parts, batteries: [aa, nine], start: 'aa3', regulator: reg, target: 24, expect: { totalMilliamps: 40, hours: 50, watts: 0.05 } };
    expect(checkBudget(config)).toEqual([]);
    expect(checkBudget({ ...config, expect: { hours: 40 } }).join()).toContain('about 50 hours');
    expect(checkBudget({ ...config, expect: { totalMilliamps: 70 } }).join()).toContain('draw 40 mA');
    expect(checkBudget({ ...config, start: 'nine', expect: { watts: 0.23 } }).join()).toContain('"start"');
    expect(checkBudget({ ...config, start: 'pp3', expect: { watts: 0.23 } })).toEqual([]);
    expect(checkBudget({ ...config, regulator: undefined, expect: { watts: 0.1 } }).join()).toContain('needs a "regulator"');
    expect(checkBudget({ ...config, regulator: { vout: 5, maxWatts: 1 } }).join()).toContain('can only lower');
    expect(checkBudget({ ...config, parts: [...parts, { id: 'x', label: 'B', milliamps: 1 }] }).join()).toContain('single letters');
    expect(checkBudget({ ...config, parts: [{ id: 'mcu', label: 'Thing', milliamps: 0 }] }).join()).toContain('above zero');
  });
});

// ---------- night-light ----------

const coin = { id: 'coin', label: 'Coin cell', volts: 2, mah: 220 };
const small = { id: 'small', label: 'Small pack', volts: 4.5, mah: 100 };
const night = {
  resistors: [1000, 10000, 100000],
  thresholds: [2, 4.2],
  ledResistors: [100, 150, 220],
  batteries: [aa, nine, coin, small],
  start: { resistor: 10000, threshold: 2, ledResistor: 150, battery: 'aa3', light: 'night' },
};
const design = (over: Partial<ReturnType<typeof nightStart>> = {}) => ({ ...nightStart(night), ...over });

describe('the battery night-light', () => {
  it('the divider rises as it gets darker', () => {
    expect(dividerVolts(4.5, 10000, 1000)).toBeCloseTo(0.409, 3);
    expect(dividerVolts(4.5, 10000, 10000)).toBe(2.25);
    expect(dividerVolts(4.5, 10000, 100000)).toBeCloseTo(4.091, 3);
    expect(nightLedMilliamps(4.5, 2, 150)).toBeCloseTo(15.333, 3);
    expect(nightLedMilliamps(2, 2, 150)).toBe(0);
  });
  it('a good design works', () => {
    const r = nightLight(design());
    expect(r.lit).toEqual({ day: false, dusk: true, night: true });
    expect(r.ledMilliamps).toBe(15.3);
    expect(r.nightMilliamps).toBeCloseTo(15.3 + 0.5 + 4.5 / 110, 9);
    expect(Number(r.hours.toFixed(1))).toBe(126.3);
    expect(r.works).toBe(true);
    expect(nightEvents(r, 'night')).toEqual(['led-on', 'works']);
    expect(nightEvents(r, 'day')).toEqual(['led-off', 'works']);
  });
  it('spots each kind of bad choice', () => {
    expect(nightLight(design({ ledResistor: 100 }))).toMatchObject({ ledMilliamps: 23, tooBright: true, works: false });
    expect(nightLight(design({ threshold: 4.2 }))).toMatchObject({ neverOn: true, works: false });
    expect(nightLight(design({ resistor: 1000 }))).toMatchObject({ onInDay: true, works: false });
    expect(nightLight(design({ battery: coin }))).toMatchObject({ ledMilliamps: 0, neverOn: true, works: false });
    expect(nightLight(design({ battery: small }))).toMatchObject({ deadInANight: true, works: true });
  });
  it('the 9 V battery needs a bigger LED resistor', () => {
    const r = nightLight(design({ battery: nine, ledResistor: 470 }));
    expect(r.ledMilliamps).toBe(14.5);
    expect(r.works).toBe(true);
    expect(nightLight(design({ battery: nine })).tooBright).toBe(true);
  });
  it('reads its model and starting choices', () => {
    expect(nightModel({ vf: 3, ldr: { day: 500, dusk: 5000, night: 50000 } })).toMatchObject({ vf: 3, standby: 0.5, ldr: { day: 500 } });
    expect(nightStart({ ...night, start: undefined })).toMatchObject({ resistor: 1000, threshold: 2, ledResistor: 100, battery: aa, light: 'night' });
  });
  it('checks its settings and expected numbers', () => {
    expect(checkNightLight({ ...night, expect: { ledMilliamps: 15.3, hours: 126.3, works: true } })).toEqual([]);
    expect(checkNightLight({ ...night, expect: { works: false } }).join()).toContain('design works');
    expect(checkNightLight({ ...night, expect: { hours: 100 } }).join()).toContain('126.3');
    expect(checkNightLight({ ...night, expect: { ledMilliamps: 20 } }).join()).toContain('15.3 mA');
    expect(checkNightLight({ ...night, resistors: [10000, 1000] }).join()).toContain('smallest to largest');
    expect(checkNightLight({ ...night, start: { ...night.start, ledResistor: 330 } }).join()).toContain('start.ledResistor');
    expect(checkNightLight({ ...night, start: { ...night.start, light: 'noon' } }).join()).toContain('day, dusk or night');
    expect(checkNightLight({ ...night, ldr: { day: 5000, dusk: 1000, night: 9000 } }).join()).toContain('day < dusk < night');
    expect(checkNightLight({ ...night, batteries: [] }).join()).toContain('1 to 4 batteries');
    expect(checkNightLight({ ...night, colour: 1 }).join()).toContain('not a setting');
  });
});

describe('events', () => {
  it('every event the pictures send matches the list', () => {
    const sent = ['row-vcc', 'pin-8', 'found', 'wrong-vmax', 'wrong-pin-4', 'block-decide', 'all-blocks', 'part-gps-on', 'part-gps-off', 'battery-aa3', 'meets-target', 'too-hot', 'ok', 'light-dusk', 'led-on', 'led-off', 'r-10000', 'rled-150', 'threshold-2.5', 'works', 'slide'];
    for (const e of sent) expect(PROJECT_EVENTS.some((re) => re.test(e)), e).toBe(true);
    expect(PROJECT_EVENTS.some((re) => re.test('block-brain'))).toBe(false);
  });
});
