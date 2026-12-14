/**
 * The sums behind three of Chapter 6's pictures: a one-way valve (the diode analogy),
 * parts chosen from short datasheet extracts, and a calculated resistance turned
 * into a standard value you can buy.
 */
import { plain } from './power';

// ---------- The one-way valve ----------

export type Push = 'left' | 'right';

export interface ValveSetup {
  /** Which side the water is pushed from. */
  push: Push;
  /** False: the valve lets water through from left to right. True: it faces the other way. */
  flipped: boolean;
  /** True when a spring holds the flap shut until the push is strong enough. */
  spring: boolean;
  /** How hard the water is pushed. Only matters with a spring. */
  pressure: number;
  /** The pressure the spring needs before the flap opens. */
  opensAt: number;
}

export interface ValveState {
  /** True when the push comes from the side the valve lets through. */
  rightWay: boolean;
  flows: boolean;
  /** Pressure remaining after the valve. Zero when nothing flows. */
  left: number;
}

/**
 * What the valve does. Pushed the wrong way it is always shut.
 * Pushed the right way it opens, unless a spring needs more pressure than there is:
 * the flap opens only when the pressure is above `opensAt`, and that much is used up at the valve.
 */
export function valveState(v: ValveSetup): ValveState {
  const rightWay = (v.push === 'left') !== v.flipped;
  if (!rightWay) return { rightWay, flows: false, left: 0 };
  if (!v.spring) return { rightWay, flows: true, left: v.pressure };
  const flows = v.pressure > v.opensAt;
  return { rightWay, flows, left: flows ? Number((v.pressure - v.opensAt).toFixed(6)) : 0 };
}

// ---------- Datasheets ----------

export interface SheetRow {
  label: string;
  value: number;
  unit: string;
}

export interface SheetNeed extends SheetRow {
  /** Default true: the part's rating must be at least this. False: it must be no more than this. */
  atLeast?: boolean;
  /** Short wording for the line above the cards, such as "0.4 A forward". */
  text?: string;
}

export interface SheetPart {
  id: string;
  name: string;
  rows: SheetRow[];
}

export interface RowVerdict {
  label: string;
  /** The part's own figure, or null when its datasheet extract has no such line. */
  rated: number | null;
  need: SheetNeed;
  ok: boolean;
}

/** Each thing the circuit needs, set against the matching line of the part's datasheet. */
export function sheetVerdicts(part: SheetPart, need: SheetNeed[]): RowVerdict[] {
  return need.map((n) => {
    const row = part.rows.find((r) => r.label === n.label);
    if (!row) return { label: n.label, rated: null, need: n, ok: false };
    const ok = n.atLeast === false ? row.value <= n.value : row.value >= n.value;
    return { label: n.label, rated: row.value, need: n, ok };
  });
}

/** A part suits the circuit when every one of its needs is covered. */
export function isSuitable(part: SheetPart, need: SheetNeed[]): boolean {
  return sheetVerdicts(part, need).every((v) => v.ok);
}

// ---------- Standard resistor values ----------

/** The twelve values in each decade of the common "E12" series. */
export const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];

/** Every E12 value from 1 Ω to 8.2 MΩ, smallest first. */
export function e12Values(): number[] {
  const out: number[] = [];
  for (let decade = -1; decade <= 5; decade++) for (const base of E12) out.push(Number((base * 10 ** decade).toPrecision(2)));
  return out;
}

const SLACK = 1e-9;

/** The smallest standard value that is at least `ohms`. */
export function standardUp(ohms: number): number {
  const all = e12Values();
  return all.find((v) => v >= ohms * (1 - SLACK)) ?? all[all.length - 1];
}

/** The largest standard value that is no more than `ohms`. */
export function standardDown(ohms: number): number {
  const all = e12Values();
  return [...all].reverse().find((v) => v <= ohms * (1 + SLACK)) ?? all[0];
}

/** The standard value closest to `ohms`. A tie goes to the higher one. */
export function standardNearest(ohms: number): number {
  const up = standardUp(ohms);
  const down = standardDown(ohms);
  return up - ohms <= ohms - down ? up : down;
}

/** `count` neighboring standard values with `ohms` in the middle of them, smallest first. */
export function standardAround(ohms: number, count = 6): number[] {
  const all = e12Values();
  const at = all.indexOf(standardUp(ohms));
  const first = Math.max(0, Math.min(all.length - count, at - Math.floor(count / 2)));
  return all.slice(first, first + count);
}

/** The current through an LED and its resistor, in milliamps. Zero if the supply is below the LED's forward voltage. */
export function ledMilliamps(supply: number, vf: number, ohms: number): number {
  return Math.max(0, ((supply - vf) / ohms) * 1000);
}

/** The heat made in the resistor, in watts: current squared times resistance. */
export function resistorWatts(milliamps: number, ohms: number): number {
  const amps = milliamps / 1000;
  return amps * amps * ohms;
}

export const COMMON_RATINGS = [0.125, 0.25, 0.5, 1, 2];
const RATING_NAMES: Record<number, string> = { 0.125: '⅛ W', 0.25: '¼ W', 0.5: '½ W', 1: '1 W', 2: '2 W' };

/** The smallest common power rating that is at least `watts`, or null if none is big enough. */
export function coveringRating(watts: number): number | null {
  return COMMON_RATINGS.find((r) => r >= watts * (1 - SLACK)) ?? null;
}

export function ratingName(rating: number): string {
  return RATING_NAMES[rating] ?? `${plain(rating)} W`;
}

/** "45 mW", "1.2 W": a small power in the unit that reads best. */
export function formatSmallWatts(watts: number): string {
  return watts < 1 ? `${plain(watts * 1000, watts < 0.01 ? 1 : 0)} mW` : `${plain(watts)} W`;
}

/** The current as the picture prints it: one decimal place. */
export function shownMilliamps(supply: number, vf: number, ohms: number): number {
  return Number(ledMilliamps(supply, vf, ohms).toFixed(1));
}

/** True when a resistor keeps the LED current within the limit, judged on the printed figure. */
export function withinLimit(supply: number, vf: number, ohms: number, maxMilliamps: number): boolean {
  return shownMilliamps(supply, vf, ohms) <= maxMilliamps + SLACK;
}

// ---------- Checking a lesson's picture ----------

type Config = Record<string, unknown>;

function unknownFields(config: Config, allowed: string[], out: string[]) {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting this picture understands`);
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';
const isId = (v: unknown): v is string => typeof v === 'string' && /^\w+$/.test(v);

function flags(config: Config, names: string[], out: string[]) {
  for (const name of names) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
}

/** The valve's starting state, read from a picture's settings. */
export function valveSetup(config: Config = {}): ValveSetup {
  const list = Array.isArray(config.pressures) ? (config.pressures as number[]) : [];
  return {
    push: config.push === 'right' ? 'right' : 'left',
    flipped: config.flipped === true,
    spring: config.spring === true,
    pressure: isNumber(config.startPressure) ? config.startPressure : (list[0] ?? 0),
    opensAt: isNumber(config.opensAt) ? config.opensAt : 0,
  };
}

/** Problems with a `valve` picture's settings, in plain words. An empty list means it is fine. */
export function checkValve(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['push', 'flipped', 'turn', 'spring', 'pressures', 'startPressure', 'opensAt', 'unit', 'hide', 'expect'], out);
  flags(config, ['flipped', 'turn', 'spring', 'hide'], out);
  if (config.push !== undefined && config.push !== 'left' && config.push !== 'right') out.push('"push" must be left or right');
  if (config.unit !== undefined && typeof config.unit !== 'string') out.push('"unit" must be a word or two, such as "psi"');
  if (config.spring === true) {
    const list = config.pressures;
    if (!Array.isArray(list) || list.length === 0 || !list.every((p) => isNumber(p) && p >= 0)) out.push('a valve with a spring needs "pressures": a list of numbers of zero or more');
    else {
      if ([...list].sort((a, b) => a - b).some((p, i) => p !== list[i])) out.push('"pressures" must go from lowest to highest');
      if (config.startPressure !== undefined && !list.includes(config.startPressure)) out.push(`the starting pressure ${String(config.startPressure)} is not one of the choices`);
      if (isNumber(config.opensAt) && list.includes(config.opensAt)) out.push(`one of the pressures equals the opening pressure (${config.opensAt}): the flap opens only above it, so pick values clearly below or above`);
    }
    if (!isNumber(config.opensAt) || config.opensAt <= 0) out.push('a valve with a spring needs "opensAt": the pressure that opens it');
  } else {
    for (const key of ['pressures', 'startPressure', 'opensAt', 'unit']) if (config[key] !== undefined) out.push(`"${key}" only applies with spring: true`);
  }
  if (config.expect !== undefined) {
    if (config.expect !== 'flows' && config.expect !== 'blocked') out.push('"expect" must be flows or blocked');
    else if (out.length === 0) {
      const got = valveState(valveSetup(config)).flows ? 'flows' : 'blocked';
      if (got !== config.expect) out.push(`the valve starts out "${got}", but the lesson expects "${config.expect}"`);
    }
  }
  return out;
}

function checkRows(rows: unknown, what: string, min: number, max: number, out: string[]): SheetRow[] {
  if (!Array.isArray(rows) || rows.length < min || rows.length > max) {
    out.push(`${what} needs ${min === max ? min : `${min} to ${max}`} lines`);
    return [];
  }
  const good: SheetRow[] = [];
  for (const row of rows as Record<string, unknown>[]) {
    if (!row || typeof row.label !== 'string' || !row.label || !isNumber(row.value) || typeof row.unit !== 'string') out.push(`${what}: each line needs a label, a number for "value", and a unit`);
    else good.push(row as unknown as SheetRow);
  }
  if (new Set(good.map((r) => r.label)).size !== good.length) out.push(`${what}: two lines share a label`);
  return good;
}

/** Problems with a `datasheet` picture's settings, in plain words. An empty list means it is fine. */
export function checkDatasheet(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['parts', 'need', 'tap', 'verdicts', 'hide', 'expect'], out);
  flags(config, ['tap', 'verdicts', 'hide'], out);
  const parts = config.parts as Record<string, unknown>[] | undefined;
  if (!Array.isArray(parts) || parts.length < 2 || parts.length > 4) return [...out, 'a datasheet picture needs two to four parts'];
  const good: SheetPart[] = [];
  for (const part of parts) {
    if (!part || !isId(part.id)) out.push('each part needs an id made of letters and digits');
    if (!part || typeof part.name !== 'string' || !part.name) out.push('each part needs a name');
    const rows = checkRows(part?.rows, `part "${String(part?.id)}"`, 2, 4, out);
    if (part && isId(part.id)) good.push({ id: part.id, name: String(part.name), rows });
  }
  if (new Set(good.map((p) => p.id)).size !== good.length) out.push('two parts share an id');
  if (new Set(good.map((p) => p.name)).size !== good.length) out.push('two parts share a name');
  let need: SheetNeed[] = [];
  if (config.need !== undefined) {
    need = checkRows(config.need, '"need"', 1, 4, out) as SheetNeed[];
    for (const n of need) {
      if (!isFlag(n.atLeast)) out.push(`need "${n.label}": "atLeast" must be true or false`);
      if (n.text !== undefined && typeof n.text !== 'string') out.push(`need "${n.label}": "text" must be words`);
      const matches = good.flatMap((p) => p.rows.filter((r) => r.label === n.label));
      if (matches.length === 0) out.push(`need "${n.label}" matches no line on any part: labels must be spelled the same`);
      for (const row of matches) if (row.unit !== n.unit) out.push(`"${n.label}" is in ${row.unit} on a part but in ${n.unit} in "need": use one unit`);
    }
  }
  if ((config.verdicts === true || config.expect !== undefined) && need.length === 0) out.push('verdicts and "expect" need a "need" list to judge the parts against');
  if (config.verdicts === true && config.tap !== true) out.push('"verdicts" shows after a card is tapped, so it needs tap: true');
  if (config.expect !== undefined) {
    const claimed = (config.expect as { suitable?: unknown }).suitable;
    if (!Array.isArray(claimed) || !claimed.every((id) => good.some((p) => p.id === id))) out.push('"expect" must be { suitable: [ids of parts in the picture] }');
    else if (out.length === 0) {
      const got = good.filter((p) => isSuitable(p, need)).map((p) => p.id);
      if ([...got].sort().join() !== [...(claimed as string[])].sort().join()) out.push(`the suitable parts are [${got.join(', ')}], but the lesson expects [${(claimed as string[]).join(', ')}]`);
    }
  }
  return out;
}

/** Problems with a `stdvalues` picture's settings, in plain words. An empty list means it is fine. */
export function checkStdValues(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['target', 'count', 'supply', 'vf', 'maxMilliamps', 'power', 'start', 'hide', 'expect'], out);
  flags(config, ['power', 'hide'], out);
  if (!isNumber(config.target) || config.target < 1 || config.target > 8_200_000) return [...out, '"target" must be the calculated resistance in ohms, from 1 to 8,200,000'];
  const target = config.target;
  const count = config.count ?? 6;
  if (!isNumber(count) || !Number.isInteger(count) || count < 4 || count > 6) out.push('"count" must be 4, 5 or 6');
  const shown = standardAround(target, isNumber(count) ? count : 6);
  const hasSupply = config.supply !== undefined || config.vf !== undefined;
  if (hasSupply) {
    if (!isNumber(config.supply) || config.supply <= 0) out.push('"supply" must be a positive voltage');
    if (!isNumber(config.vf) || config.vf <= 0) out.push('"vf" must be the LED\'s forward voltage');
    if (isNumber(config.supply) && isNumber(config.vf) && config.vf >= config.supply) out.push('the supply must be higher than the LED\'s forward voltage');
  }
  if (config.maxMilliamps !== undefined && (!isNumber(config.maxMilliamps) || config.maxMilliamps <= 0)) out.push('"maxMilliamps" must be a positive current');
  if ((config.maxMilliamps !== undefined || config.power === true) && !hasSupply) out.push('"maxMilliamps" and "power" need "supply" and "vf", so the current can be worked out');
  if (config.start !== undefined && !shown.includes(config.start as number)) out.push(`the starting value ${String(config.start)} is not one of those shown (${shown.join(', ')})`);
  if (config.expect !== undefined) {
    const claimed = config.expect as { up?: unknown; down?: unknown; current?: unknown };
    if (!isNumber(claimed.up) || !isNumber(claimed.down)) out.push('"expect" must give { up: ohms, down: ohms }');
    else {
      if (claimed.up !== standardUp(target)) out.push(`the next standard value up from ${target} Ω is ${standardUp(target)} Ω, but the lesson expects ${claimed.up} Ω`);
      if (claimed.down !== standardDown(target)) out.push(`the next standard value down from ${target} Ω is ${standardDown(target)} Ω, but the lesson expects ${claimed.down} Ω`);
    }
    if (claimed.current !== undefined) {
      if (!isNumber(config.supply) || !isNumber(config.vf)) out.push('"expect.current" needs "supply" and "vf"');
      else
        for (const [ohms, mA] of Object.entries(claimed.current as Record<string, unknown>)) {
          const got = shownMilliamps(config.supply, config.vf, Number(ohms));
          if (!shown.includes(Number(ohms))) out.push(`"expect.current" names ${ohms} Ω, which the picture does not show`);
          else if (!isNumber(mA) || Math.abs(got - mA) > 0.05 + 1e-9) out.push(`${ohms} Ω gives ${got} mA, but the lesson expects ${String(mA)} mA`);
        }
    }
  }
  return out;
}

/** Every event these three pictures can send. */
export const LEDPARTS_EVENTS: RegExp[] = [/^push-(left|right)$/, /^(flows|blocked|turned|opens|slide)$/, /^pressure-\d+(\.\d+)?$/, /^card-\w+$/, /^(suitable|unsuitable)$/, /^value-\d+(\.\d+)?$/, /^chose-(up|down)$/];
