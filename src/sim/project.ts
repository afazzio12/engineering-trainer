/**
 * The sums and settings checks behind Chapter 10's pictures: a mock datasheet,
 * a schematic split into blocks, a power budget, and the battery night-light.
 * Everything here is plain arithmetic, so the lessons' numbers can be checked against it.
 */
import { runHours } from './power';

type Config = Record<string, unknown>;

const SLACK = 1e-9;
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';
const isId = (v: unknown): v is string => typeof v === 'string' && /^\w+$/.test(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
/** Single capital letters that other lessons use as answer choices: never a part's label. */
const LETTER = /^[ABCD]$/;

function unknownFields(config: Config, allowed: string[], out: string[]) {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting this picture understands`);
}

function flags(config: Config, names: string[], out: string[]) {
  for (const name of names) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
}

function noLetter(label: unknown, what: string, out: string[]) {
  if (typeof label === 'string' && LETTER.test(label.trim())) out.push(`${what}: don't use "${label}" as a label; the lessons keep single letters for answer choices`);
}

/** A list of numbers, each above zero, smallest first and with no repeats. */
function checkSteps(list: unknown, what: string, out: string[], max = 8): number[] {
  if (!Array.isArray(list) || list.length === 0 || list.length > max || !list.every((n) => isNumber(n) && n > 0)) {
    out.push(`"${what}" must be a list of 1 to ${max} numbers above zero`);
    return [];
  }
  const nums = list as number[];
  if (nums.some((n, i) => i > 0 && n <= nums[i - 1])) out.push(`"${what}" must go from smallest to largest, with no repeats`);
  return nums;
}

// ======================================================================
// 1. The mock datasheet
// ======================================================================

export interface MockPin {
  n: number;
  name: string;
}
export interface AbsMaxRow {
  id: string;
  label: string;
  value: number;
  unit: string;
}
export interface TypicalRow {
  id: string;
  label: string;
  min?: number | null;
  typ?: number | null;
  max?: number | null;
  unit: string;
}
export interface ExtraRow {
  id: string;
  label: string;
  value: string;
}
export interface MockPart {
  name: string;
  description: string;
  pins: MockPin[];
  absMax: AbsMaxRow[];
  typical: TypicalRow[];
  extra: ExtraRow[];
}

/** The part from a picture's settings, with missing lists as empty ones. */
export function mockPart(config: Config = {}): MockPart {
  const p = (config.part ?? {}) as Partial<MockPart>;
  return {
    name: typeof p.name === 'string' ? p.name : '',
    description: typeof p.description === 'string' ? p.description : '',
    pins: Array.isArray(p.pins) ? p.pins : [],
    absMax: Array.isArray(p.absMax) ? p.absMax : [],
    typical: Array.isArray(p.typical) ? p.typical : [],
    extra: Array.isArray(p.extra) ? p.extra : [],
  };
}

/** Every tappable thing on the sheet: row ids, and `pin-<n>` for each pin. */
export function sheetTargets(part: MockPart): string[] {
  return [...part.absMax.map((r) => r.id), ...part.typical.map((r) => r.id), ...part.extra.map((r) => r.id), ...part.pins.map((p) => `pin-${p.n}`)];
}

/** The events a tap sends: `row-<id>` or `pin-<n>`, then `found` or `wrong-<id>` when there is a target. */
export function sheetTapEvents(tapped: string, target: string | undefined): string[] {
  const first = /^pin-\d+$/.test(tapped) ? tapped : `row-${tapped}`;
  if (target === undefined) return [first];
  return [first, tapped === target ? 'found' : `wrong-${tapped}`];
}

/** Problems with a `sheet` picture's settings, in plain words. An empty list means it is fine. */
export function checkSheet(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['part', 'tap', 'target', 'highlight', 'hide'], out);
  flags(config, ['tap', 'hide'], out);
  const raw = config.part as Record<string, unknown> | undefined;
  if (!raw || typeof raw !== 'object') return [...out, 'a sheet picture needs "part": { name, description, pins, absMax, typical, extra }'];
  unknownFields(raw, ['name', 'description', 'pins', 'absMax', 'typical', 'extra'], out);
  if (!isText(raw.name) || raw.name.length > 16) out.push('"part.name" must be a short made-up part number, 16 characters at most');
  if (!isText(raw.description) || raw.description.length > 70) out.push('"part.description" must be one line, 70 characters at most');
  const part = mockPart(config);

  // Pins: 3 (a small three-legged package) or an even number from 4 to 14 (two rows), numbered 1 to N.
  const pins = raw.pins;
  if (!Array.isArray(pins) || !(pins.length === 3 || (pins.length >= 4 && pins.length <= 14 && pins.length % 2 === 0))) out.push('"part.pins" must list 3 pins, or an even number from 4 to 14');
  else {
    const ns = (pins as Record<string, unknown>[]).map((p) => p?.n);
    if (!ns.every((n) => Number.isInteger(n)) || [...(ns as number[])].sort((a, b) => a - b).some((n, i) => n !== i + 1)) out.push('the pins must be numbered 1, 2, 3 and so on, each once');
    for (const p of pins as Record<string, unknown>[]) {
      if (!isText(p?.name) || p.name.length > 6) out.push(`pin ${String(p?.n)} needs a short name, 6 characters at most (such as VCC or OUT)`);
      noLetter(p?.name, `pin ${String(p?.n)}`, out);
    }
  }

  const ids: string[] = [];
  const rowsOf = (list: unknown, what: string, min: number, max: number, each: (row: Record<string, unknown>) => void) => {
    if (!Array.isArray(list) || list.length < min || list.length > max) {
      out.push(`"part.${what}" needs ${min} to ${max} lines`);
      return;
    }
    for (const row of list as Record<string, unknown>[]) {
      if (!row || !isId(row.id)) out.push(`each line in "part.${what}" needs an id made of letters and digits`);
      else ids.push(row.id);
      if (!row || !isText(row.label)) out.push(`each line in "part.${what}" needs a label`);
      noLetter(row?.label, `"part.${what}"`, out);
      if (row) each(row);
    }
  };
  rowsOf(raw.absMax, 'absMax', 1, 5, (row) => {
    if (!isNumber(row.value) || typeof row.unit !== 'string') out.push(`absMax "${String(row.id)}" needs a number for "value" and a unit`);
  });
  rowsOf(raw.typical, 'typical', 1, 6, (row) => {
    const cells = [row.min, row.typ, row.max];
    if (!cells.every((c) => c === undefined || c === null || isNumber(c)) || !cells.some(isNumber)) out.push(`typical "${String(row.id)}" needs at least one of min, typ and max, each a number`);
    else {
      const given = cells.filter(isNumber);
      if (given.some((c, i) => i > 0 && c < given[i - 1])) out.push(`typical "${String(row.id)}": min, typ and max must go from smallest to largest`);
    }
    if (typeof row.unit !== 'string') out.push(`typical "${String(row.id)}" needs a unit`);
  });
  if (raw.extra !== undefined)
    rowsOf(raw.extra, 'extra', 0, 3, (row) => {
      if (!isText(row.value)) out.push(`extra "${String(row.id)}" needs a "value" in words, such as "SOT-23, 3 mm × 1.3 mm"`);
    });
  if (new Set(ids).size !== ids.length) out.push('two lines on the sheet share an id');

  const targets = sheetTargets(part);
  if (config.target !== undefined) {
    if (typeof config.target !== 'string' || !targets.includes(config.target)) out.push(`"target" must be a line's id or "pin-<n>"; this sheet has ${targets.join(', ')}`);
    if (config.tap !== true) out.push('"target" needs tap: true, so the learner can tap');
  }
  if (config.highlight !== undefined) {
    const list = config.highlight;
    if (!Array.isArray(list) || list.length === 0 || !list.every((h) => typeof h === 'string' && targets.includes(h))) out.push('"highlight" must be a list of line ids or "pin-<n>" on this sheet');
    else if (config.target !== undefined && list.includes(config.target)) out.push('"highlight" marks the target, which gives the answer away');
  }
  if (config.hide === true && config.target === undefined) out.push('"hide" only hides the right-or-wrong sentence, so it needs a "target"');
  return out;
}

// ======================================================================
// 2. A schematic in blocks
// ======================================================================

export const BLOCK_IDS = ['power', 'input', 'decide', 'output'] as const;
export type BlockId = (typeof BLOCK_IDS)[number];
export const BLOCK_LAYOUTS = ['nightlight', 'alarm'] as const;
export type BlockLayout = (typeof BLOCK_LAYOUTS)[number];

export const BLOCK_NAMES: Record<BlockId, string> = { power: 'Power', input: 'Input', decide: 'Decision', output: 'Output' };

/** What each block does, in each drawing. */
export const BLOCK_JOBS: Record<BlockLayout, Record<BlockId, string>> = {
  nightlight: {
    power: 'The battery and regulator give the rest a steady 5 V.',
    input: 'The light sensor and resistor turn the light level into a voltage.',
    decide: 'The comparator asks one question: is it dark enough? Yes or no.',
    output: 'The transistor switches the LED, which makes the light.',
  },
  alarm: {
    power: 'The battery feeds everything.',
    input: 'The button and pull-down resistor give a clear high or low.',
    decide: 'The transistor lets the button’s tiny current switch the buzzer’s bigger one.',
    output: 'The buzzer makes the noise.',
  },
};

/** Problems with a `blocks` picture's settings, in plain words. An empty list means it is fine. */
export function checkBlocks(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['layout', 'outline', 'ask', 'labels', 'hide'], out);
  flags(config, ['outline', 'labels', 'hide'], out);
  if (!BLOCK_LAYOUTS.includes(config.layout as BlockLayout)) out.push(`"layout" must be one of ${BLOCK_LAYOUTS.join(', ')}`);
  if (config.ask !== undefined && !BLOCK_IDS.includes(config.ask as BlockId)) out.push(`"ask" must be one of ${BLOCK_IDS.join(', ')}`);
  if (config.ask !== undefined && config.outline === true) out.push('use either "outline" (tap to explore) or "ask" (a question), not both');
  if (config.ask !== undefined && config.labels === true) out.push('"labels" names every block, which gives the "ask" answer away');
  if (config.hide === true && config.ask === undefined) out.push('"hide" only hides the right-or-wrong sentence, so it needs "ask"');
  return out;
}

/** The events a tap on a block sends. */
export function blockTapEvents(block: BlockId, ask: BlockId | undefined): string[] {
  if (ask === undefined) return [`block-${block}`];
  return [`block-${block}`, block === ask ? 'found' : `wrong-${block}`];
}

// ======================================================================
// 3. A power budget
// ======================================================================

export interface BudgetPart {
  id: string;
  label: string;
  milliamps: number;
  on?: boolean;
}
export interface BudgetBattery {
  id: string;
  label: string;
  mah: number;
  volts: number;
}
export interface Regulator {
  vout: number;
  maxWatts: number;
}
export interface BudgetResult {
  /** Total current of the parts switched on, in milliamps. */
  milliamps: number;
  /** How long the battery lasts: capacity ÷ total current. Infinity when nothing draws current. */
  hours: number;
  /** Heat in the regulator, in watts: (battery volts − output volts) × total current. Null without a regulator. */
  watts: number | null;
  tooHot: boolean;
  /** True when there is a target and the run time reaches it. */
  meetsTarget: boolean;
  /** Nothing too hot, the target met (if any), and something draws current. */
  ok: boolean;
}

/** Adds up the current, the run time and the regulator's heat. */
export function budget(parts: BudgetPart[], on: Record<string, boolean>, battery: BudgetBattery, regulator: Regulator | null, target: number | null): BudgetResult {
  const milliamps = Number(parts.reduce((sum, p) => sum + (on[p.id] ? p.milliamps : 0), 0).toFixed(6));
  const hours = milliamps > 0 ? runHours(battery.mah, milliamps) : Infinity;
  const watts = regulator ? Number(((battery.volts - regulator.vout) * (milliamps / 1000)).toFixed(6)) : null;
  const tooHot = regulator !== null && watts !== null && watts > regulator.maxWatts + SLACK;
  const meetsTarget = target !== null && hours >= target - SLACK;
  return { milliamps, hours, watts, tooHot, meetsTarget, ok: milliamps > 0 && !tooHot && (target === null || meetsTarget) };
}

/** Which parts start switched on: each part's `on`, true when left out. */
export function budgetStart(parts: BudgetPart[]): Record<string, boolean> {
  return Object.fromEntries(parts.map((p) => [p.id, p.on !== false]));
}

/** The state events after any change to the budget. */
export function budgetEvents(r: BudgetResult): string[] {
  const out: string[] = [];
  if (r.meetsTarget) out.push('meets-target');
  if (r.tooHot) out.push('too-hot');
  if (r.ok) out.push('ok');
  return out;
}

/** Problems with a `budget` picture's settings, in plain words. An empty list means it is fine. */
export function checkBudget(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['parts', 'batteries', 'start', 'regulator', 'target', 'hide', 'still', 'expect'], out);
  flags(config, ['hide', 'still'], out);
  const parts = config.parts as Record<string, unknown>[] | undefined;
  if (!Array.isArray(parts) || parts.length < 1 || parts.length > 8) out.push('"parts" needs 1 to 8 parts');
  else {
    for (const p of parts) {
      if (!p || !isId(p.id)) out.push('each part needs an id made of letters and digits');
      if (!p || !isText(p.label)) out.push('each part needs a label');
      noLetter(p?.label, `part "${String(p?.id)}"`, out);
      if (!p || !isNumber(p.milliamps) || p.milliamps <= 0) out.push(`part "${String(p?.id)}" needs "milliamps": its current, above zero`);
      if (p && !isFlag(p.on)) out.push(`part "${String(p.id)}": "on" must be true or false`);
    }
    if (new Set(parts.map((p) => p?.id)).size !== parts.length) out.push('two parts share an id');
  }
  const batteries = config.batteries as Record<string, unknown>[] | undefined;
  if (!Array.isArray(batteries) || batteries.length < 1 || batteries.length > 5) out.push('"batteries" needs 1 to 5 batteries');
  else {
    for (const b of batteries) {
      if (!b || !isId(b.id)) out.push('each battery needs an id made of letters and digits');
      if (!b || !isText(b.label)) out.push('each battery needs a label');
      noLetter(b?.label, `battery "${String(b?.id)}"`, out);
      if (!b || !isNumber(b.mah) || b.mah <= 0) out.push(`battery "${String(b?.id)}" needs "mah": its capacity, above zero`);
      if (!b || !isNumber(b.volts) || b.volts <= 0) out.push(`battery "${String(b?.id)}" needs "volts", above zero`);
    }
    if (new Set(batteries.map((b) => b?.id)).size !== batteries.length) out.push('two batteries share an id');
    if (config.start !== undefined && !batteries.some((b) => b?.id === config.start)) out.push(`"start" must be one of the batteries' ids`);
  }
  let regulator: Regulator | null = null;
  if (config.regulator !== undefined) {
    const r = config.regulator as Record<string, unknown>;
    if (!r || !isNumber(r.vout) || r.vout <= 0 || !isNumber(r.maxWatts) || r.maxWatts <= 0) out.push('"regulator" must be { vout: volts out, maxWatts: the most heat it can take }');
    else {
      regulator = { vout: r.vout, maxWatts: r.maxWatts };
      if (Array.isArray(batteries)) for (const b of batteries) if (isNumber(b?.volts) && b.volts <= r.vout) out.push(`battery "${String(b.id)}" (${b.volts} V) is not above the regulator's ${r.vout} V: a regulator can only lower the voltage`);
    }
  }
  if (config.target !== undefined && (!isNumber(config.target) || config.target <= 0)) out.push('"target" must be a run time in hours, above zero');
  if (config.expect !== undefined) {
    const e = config.expect as Record<string, unknown>;
    unknownFields(e ?? {}, ['totalMilliamps', 'hours', 'watts'], out);
    if (!e || [e.totalMilliamps, e.hours, e.watts].every((v) => v === undefined)) out.push('"expect" must give at least one of totalMilliamps, hours and watts');
    else if (out.length === 0) {
      const ps = parts as unknown as BudgetPart[];
      const bs = batteries as unknown as BudgetBattery[];
      const battery = bs.find((b) => b.id === config.start) ?? bs[0];
      const r = budget(ps, budgetStart(ps), battery, regulator, isNumber(config.target) ? config.target : null);
      if (e.totalMilliamps !== undefined && (!isNumber(e.totalMilliamps) || Math.abs(e.totalMilliamps - r.milliamps) > 0.005)) out.push(`the parts switched on at the start draw ${r.milliamps} mA, but the lesson expects ${String(e.totalMilliamps)} mA`);
      if (e.hours !== undefined) {
        const shown = Number(r.hours.toFixed(1));
        if (!isNumber(e.hours) || Math.abs(e.hours - shown) > 0.05 + SLACK) out.push(`${battery.mah} mAh ÷ ${r.milliamps} mA is about ${shown} hours, but the lesson expects ${String(e.hours)}`);
      }
      if (e.watts !== undefined) {
        if (r.watts === null) out.push('"expect.watts" needs a "regulator"');
        else if (!isNumber(e.watts) || Math.abs(e.watts - Number(r.watts.toFixed(2))) > 0.005 + SLACK) out.push(`the regulator turns ${Number(r.watts.toFixed(2))} W into heat at the start, but the lesson expects ${String(e.watts)} W`);
      }
    }
  }
  return out;
}

// ======================================================================
// 4. The battery night-light
// ======================================================================

export const LIGHT_LEVELS = ['day', 'dusk', 'night'] as const;
export type LightLevel = (typeof LIGHT_LEVELS)[number];

/** The light sensor's resistance at each light level, in ohms: low in bright light, high in the dark. */
export const LDR_OHMS: Record<LightLevel, number> = { day: 1_000, dusk: 10_000, night: 100_000 };
/** A red LED's forward voltage, and what the transistor drops when it is fully on. */
export const LED_VF = 2;
export const TRANSISTOR_DROP = 0.2;
/** The comparator's own current, always flowing, in milliamps. */
export const STANDBY_MA = 0.5;
export const NIGHT_HOURS = 10;
export const LED_LIMIT_MA = 20;

export interface NightBattery {
  id: string;
  label: string;
  volts: number;
  mah: number;
}
export interface NightDesign {
  /** The fixed resistor at the top of the divider, in ohms. */
  resistor: number;
  /** The comparator turns the LED on when the divider's voltage is above this. */
  threshold: number;
  /** The LED's resistor, in ohms. */
  ledResistor: number;
  battery: NightBattery;
}
export interface NightModel {
  ldr: Record<LightLevel, number>;
  vf: number;
  standby: number;
  maxMilliamps: number;
  nightHours: number;
}
export const DEFAULT_MODEL: NightModel = { ldr: LDR_OHMS, vf: LED_VF, standby: STANDBY_MA, maxMilliamps: LED_LIMIT_MA, nightHours: NIGHT_HOURS };

export interface NightResult {
  /** The divider's voltage at each light level. */
  volts: Record<LightLevel, number>;
  /** Whether the LED is on at each light level. */
  lit: Record<LightLevel, boolean>;
  /** The LED's current when it is on, in milliamps, rounded to 0.1 as printed. */
  ledMilliamps: number;
  /** Everything drawn at night: the LED (if it lights), the comparator and the divider. */
  nightMilliamps: number;
  /** How long the battery lasts at night: capacity ÷ the night current. */
  hours: number;
  tooBright: boolean;
  neverOn: boolean;
  onInDay: boolean;
  deadInANight: boolean;
  /** On in the dark, off in the day, and an LED current above zero and within the limit. */
  works: boolean;
}

/**
 * The divider's voltage: the fixed resistor is on top (to +), the light sensor below (to ground).
 * The darker it is, the more the sensor resists, and the higher the voltage.
 */
export function dividerVolts(battery: number, fixed: number, ldr: number): number {
  return (battery * ldr) / (fixed + ldr);
}

/** The LED's current when the transistor is on: what is left after the LED and transistor, over the resistor. */
export function nightLedMilliamps(battery: number, vf: number, ohms: number): number {
  return Math.max(0, ((battery - vf - TRANSISTOR_DROP) / ohms) * 1000);
}

/** How the whole night-light behaves with one set of choices. */
export function nightLight(d: NightDesign, m: NightModel = DEFAULT_MODEL): NightResult {
  const v = d.battery.volts;
  const volts = Object.fromEntries(LIGHT_LEVELS.map((l) => [l, dividerVolts(v, d.resistor, m.ldr[l])])) as Record<LightLevel, number>;
  const ledMilliamps = Number(nightLedMilliamps(v, m.vf, d.ledResistor).toFixed(1));
  const lit = Object.fromEntries(LIGHT_LEVELS.map((l) => [l, volts[l] > d.threshold + SLACK && ledMilliamps > 0])) as Record<LightLevel, boolean>;
  const divider = (v / (d.resistor + m.ldr.night)) * 1000;
  const nightMilliamps = (lit.night ? ledMilliamps : 0) + m.standby + divider;
  const hours = runHours(d.battery.mah, nightMilliamps);
  const tooBright = ledMilliamps > m.maxMilliamps + SLACK;
  const neverOn = !lit.night;
  const onInDay = lit.day;
  const deadInANight = hours < m.nightHours - SLACK;
  return { volts, lit, ledMilliamps, nightMilliamps, hours, tooBright, neverOn, onInDay, deadInANight, works: lit.night && !lit.day && ledMilliamps > 0 && !tooBright };
}

/** The model's settings, read from a picture's config (defaults for anything left out). */
export function nightModel(config: Config = {}): NightModel {
  const ldr = (config.ldr ?? {}) as Partial<Record<LightLevel, number>>;
  return {
    ldr: { day: ldr.day ?? LDR_OHMS.day, dusk: ldr.dusk ?? LDR_OHMS.dusk, night: ldr.night ?? LDR_OHMS.night },
    vf: isNumber(config.vf) ? config.vf : LED_VF,
    standby: isNumber(config.standby) ? config.standby : STANDBY_MA,
    maxMilliamps: isNumber(config.maxMilliamps) ? config.maxMilliamps : LED_LIMIT_MA,
    nightHours: isNumber(config.nightHours) ? config.nightHours : NIGHT_HOURS,
  };
}

export interface NightStart extends NightDesign {
  light: LightLevel;
}

/** The starting choices, read from a picture's config: `start`, else the first of each list (and night). */
export function nightStart(config: Config = {}): NightStart {
  const s = (config.start ?? {}) as Record<string, unknown>;
  const first = (list: unknown, fallback: number) => (Array.isArray(list) && isNumber(list[0]) ? list[0] : fallback);
  const batteries = (Array.isArray(config.batteries) ? config.batteries : []) as NightBattery[];
  return {
    resistor: isNumber(s.resistor) ? s.resistor : first(config.resistors, 10_000),
    threshold: isNumber(s.threshold) ? s.threshold : first(config.thresholds, 2),
    ledResistor: isNumber(s.ledResistor) ? s.ledResistor : first(config.ledResistors, 220),
    battery: batteries.find((b) => b.id === s.battery) ?? batteries[0] ?? { id: 'aa3', label: '3 × AA', volts: 4.5, mah: 2000 },
    light: LIGHT_LEVELS.includes(s.light as LightLevel) ? (s.light as LightLevel) : 'night',
  };
}

/** The state events after any change: `led-on` or `led-off` for the light level showing, and `works` if the design works. */
export function nightEvents(r: NightResult, light: LightLevel): string[] {
  return [r.lit[light] ? 'led-on' : 'led-off', ...(r.works ? ['works'] : [])];
}

/** Problems with a `nightlight` picture's settings, in plain words. An empty list means it is fine. */
export function checkNightLight(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['resistors', 'thresholds', 'ledResistors', 'batteries', 'start', 'ldr', 'vf', 'standby', 'maxMilliamps', 'nightHours', 'hide', 'still', 'expect'], out);
  flags(config, ['hide', 'still'], out);
  const resistors = checkSteps(config.resistors, 'resistors', out);
  const thresholds = checkSteps(config.thresholds, 'thresholds', out);
  const ledResistors = checkSteps(config.ledResistors, 'ledResistors', out);
  const batteries = config.batteries as Record<string, unknown>[] | undefined;
  if (!Array.isArray(batteries) || batteries.length < 1 || batteries.length > 4) out.push('"batteries" needs 1 to 4 batteries');
  else {
    for (const b of batteries) {
      if (!b || !isId(b.id)) out.push('each battery needs an id made of letters and digits');
      if (!b || !isText(b.label)) out.push('each battery needs a label');
      noLetter(b?.label, `battery "${String(b?.id)}"`, out);
      if (!b || !isNumber(b.volts) || b.volts <= 0 || !isNumber(b.mah) || b.mah <= 0) out.push(`battery "${String(b?.id)}" needs "volts" and "mah", each above zero`);
    }
    if (new Set(batteries.map((b) => b?.id)).size !== batteries.length) out.push('two batteries share an id');
  }
  if (config.start !== undefined) {
    const s = config.start as Record<string, unknown>;
    if (!s || typeof s !== 'object') out.push('"start" must be { resistor, threshold, ledResistor, battery, light }');
    else {
      unknownFields(s, ['resistor', 'threshold', 'ledResistor', 'battery', 'light'], out);
      if (s.resistor !== undefined && !resistors.includes(s.resistor as number)) out.push('"start.resistor" must be one of "resistors"');
      if (s.threshold !== undefined && !thresholds.includes(s.threshold as number)) out.push('"start.threshold" must be one of "thresholds"');
      if (s.ledResistor !== undefined && !ledResistors.includes(s.ledResistor as number)) out.push('"start.ledResistor" must be one of "ledResistors"');
      if (s.battery !== undefined && !(Array.isArray(batteries) && batteries.some((b) => b?.id === s.battery))) out.push('"start.battery" must be one of the batteries\' ids');
      if (s.light !== undefined && !LIGHT_LEVELS.includes(s.light as LightLevel)) out.push('"start.light" must be day, dusk or night');
    }
  }
  if (config.ldr !== undefined) {
    const l = config.ldr as Record<string, unknown>;
    if (!l || !LIGHT_LEVELS.every((k) => isNumber(l[k]) && (l[k] as number) > 0)) out.push('"ldr" must be { day, dusk, night }: the sensor\'s ohms at each, all above zero');
    else if (!((l.day as number) < (l.dusk as number) && (l.dusk as number) < (l.night as number))) out.push('"ldr": the sensor resists more as it gets darker, so day < dusk < night');
  }
  for (const key of ['vf', 'maxMilliamps', 'nightHours']) if (config[key] !== undefined && (!isNumber(config[key]) || (config[key] as number) <= 0)) out.push(`"${key}" must be a number above zero`);
  if (config.standby !== undefined && (!isNumber(config.standby) || config.standby < 0)) out.push('"standby" must be the comparator\'s current in milliamps, zero or more');
  if (config.expect !== undefined) {
    const e = config.expect as Record<string, unknown>;
    unknownFields(e ?? {}, ['ledMilliamps', 'hours', 'works'], out);
    if (!e || [e.ledMilliamps, e.hours, e.works].every((v) => v === undefined)) out.push('"expect" must give at least one of ledMilliamps, hours and works');
    else if (out.length === 0) {
      const r = nightLight(nightStart(config), nightModel(config));
      if (e.ledMilliamps !== undefined && (!isNumber(e.ledMilliamps) || Math.abs(e.ledMilliamps - r.ledMilliamps) > 0.05 + SLACK)) out.push(`the starting choices give an LED current of ${r.ledMilliamps} mA, but the lesson expects ${String(e.ledMilliamps)} mA`);
      if (e.hours !== undefined) {
        const shown = Number(r.hours.toFixed(1));
        if (!isNumber(e.hours) || Math.abs(e.hours - shown) > 0.05 + SLACK) out.push(`the starting choices run for about ${shown} hours at night, but the lesson expects ${String(e.hours)}`);
      }
      if (e.works !== undefined && e.works !== r.works) out.push(`the starting design ${r.works ? 'works' : 'does not work'}, but the lesson expects works: ${String(e.works)}`);
    }
  }
  return out;
}

/** Every event these four pictures can send. */
export const PROJECT_EVENTS: RegExp[] = [
  /^row-\w+$/,
  /^pin-\d+$/,
  /^found$/,
  /^wrong-(\w+|pin-\d+)$/,
  /^block-(power|input|decide|output)$/,
  /^all-blocks$/,
  /^part-\w+-(on|off)$/,
  /^battery-\w+$/,
  /^(meets-target|too-hot|ok)$/,
  /^light-(day|dusk|night)$/,
  /^led-(on|off)$/,
  /^r-\d+(\.\d+)?$/,
  /^rled-\d+(\.\d+)?$/,
  /^threshold-\d+(\.\d+)?$/,
  /^(works|slide)$/,
];
