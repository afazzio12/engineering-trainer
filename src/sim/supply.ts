/**
 * The sums behind Section 8.3's pictures (from AC to DC): a transformer, rectifiers with an
 * optional smoothing capacitor, a three-pin linear regulator, and the wall-power safety picture.
 *
 * Every model here is deliberately simple, so a lesson can say "about" and a beginner can follow it:
 * - The transformer is ideal: no losses, so power out equals power in.
 * - A conducting silicon diode drops about 0.7 V; a bridge always has two in the path (about 1.4 V).
 * - Ripple uses the textbook estimate ripple ≈ I ÷ (f × C) for half-wave, I ÷ (2f × C) for a bridge,
 *   with I = output peak ÷ load. It is never more than the output peak itself.
 * - The regulator holds its rated voltage whenever the input (at its lowest) is at least the rated
 *   voltage plus the dropout. Below that, the output is the input minus the dropout.
 */
import { plain } from './power';

/** The forward voltage of one conducting silicon diode, as taught in Chapter 6. */
export const DIODE_DROP = 0.7;

const SLACK = 1e-9;
const round = (n: number, places = 3) => Number(n.toFixed(places));

/** "0.5 A", "50 mA", "2.5 mA": a current given in amps, in the unit that reads best. */
export function formatAmps(amps: number): string {
  if (amps === 0) return '0 A';
  return amps < 1 ? `${plain(amps * 1000, amps < 0.01 ? 2 : 1)} mA` : `${plain(amps)} A`;
}

/** "0.4 W", "1.2 W", "45 mW". */
export function formatWatts(watts: number): string {
  if (watts === 0) return '0 W';
  return watts < 0.1 ? `${plain(watts * 1000, 1)} mW` : `${plain(watts)} W`;
}

// ---------- Transformer ----------

export interface TransformerSetup {
  /** AC input voltage. */
  volts: number;
  /** Turns on the input (primary) coil. */
  primary: number;
  /** Turns on the output (secondary) coil. */
  secondary: number;
  /** The load across the output, in ohms. */
  loadOhms: number;
  /** True when the input is steady DC instead of AC. */
  dc: boolean;
}

export interface TransformerState {
  outVolts: number;
  outAmps: number;
  inAmps: number;
  /** Power out, which for an ideal transformer is also the power in. */
  watts: number;
  kind: 'step-up' | 'step-down' | 'same';
}

/**
 * An ideal transformer.
 * Output volts = input volts × secondary turns ÷ primary turns.
 * Output current = output volts ÷ load (Ohm's law). Power out = volts × amps.
 * No losses, so power in = power out, and input current = power ÷ input volts.
 * With steady DC nothing changes, so nothing is passed on: everything is 0
 * (only the moment of switching on makes a brief flick at the output).
 */
export function transformerState(t: TransformerSetup): TransformerState {
  const kind = t.secondary > t.primary ? 'step-up' : t.secondary < t.primary ? 'step-down' : 'same';
  if (t.dc) return { outVolts: 0, outAmps: 0, inAmps: 0, watts: 0, kind };
  const outVolts = (t.volts * t.secondary) / t.primary;
  const outAmps = outVolts / t.loadOhms;
  const watts = outVolts * outAmps;
  return { outVolts: round(outVolts), outAmps: round(outAmps, 4), inAmps: round(watts / t.volts, 4), watts: round(watts), kind };
}

// ---------- Rectifier and smoothing ----------

export type RectifierType = 'half' | 'bridge';

export interface RectifierSetup {
  type: RectifierType;
  /** Peak of the AC input, in volts. */
  peak: number;
  /** Mains frequency in hertz: 60 or 50. */
  freq: number;
  /** Reservoir capacitor in microfarads; 0 means none. */
  microfarads: number;
  /** Load resistance in ohms. */
  loadOhms: number;
}

export interface RectifierState {
  /** Peak of the output: input peak minus about 0.7 V (half-wave) or about 1.4 V (bridge). */
  outPeak: number;
  /** How far the output falls between peaks, in volts. */
  ripple: number;
  /** A rough average of the output, in volts. */
  average: number;
  /** True when the ripple is under a tenth of the output peak. */
  smooth: boolean;
  /** Bumps per second at the output: f for half-wave, 2f for a bridge. */
  bumpsPerSecond: number;
}

/** How many diodes the current passes through at once: one in a half-wave rectifier, two in a bridge. */
export function diodesInPath(type: RectifierType): number {
  return type === 'bridge' ? 2 : 1;
}

/** Output peak: the input peak minus the diode drops (never below 0). */
export function rectifiedPeak(type: RectifierType, peak: number): number {
  return round(Math.max(0, peak - DIODE_DROP * diodesInPath(type)), 2);
}

/**
 * Ripple and average for a rectifier feeding a load, with an optional reservoir capacitor.
 *
 * No capacitor: the output falls all the way to 0 between bumps, so the ripple is the whole peak,
 *   and the average is about peak ÷ π for half-wave, 2 × peak ÷ π for a bridge.
 * With a capacitor: ripple ≈ I ÷ (bumps per second × C), where I = output peak ÷ load and C is in farads.
 *   That is I ÷ (f × C) for half-wave and I ÷ (2f × C) for a bridge. It is capped at the output peak.
 *   The average is about the peak minus half the ripple (never less than with no capacitor).
 */
export function rectifierState(r: RectifierSetup): RectifierState {
  const outPeak = rectifiedPeak(r.type, r.peak);
  const bumps = r.freq * diodesInPath(r.type);
  const bare = (outPeak * diodesInPath(r.type)) / Math.PI;
  let ripple = outPeak;
  if (r.microfarads > 0 && outPeak > 0) {
    const amps = outPeak / r.loadOhms;
    ripple = Math.min(outPeak, amps / (bumps * r.microfarads * 1e-6));
  }
  ripple = round(ripple, 2);
  const average = round(r.microfarads > 0 ? Math.max(bare, outPeak - ripple / 2) : bare, 2);
  return { outPeak, ripple, average, smooth: outPeak > 0 && ripple < outPeak / 10 - SLACK, bumpsPerSecond: bumps };
}

/** The AC input at time `t` seconds. */
export function acAt(peak: number, freq: number, t: number): number {
  return peak * Math.sin(2 * Math.PI * freq * t);
}

/** The rectified output with no capacitor at time `t`: the diode drops come off, and nothing goes below 0. */
export function rectifiedAt(type: RectifierType, peak: number, freq: number, t: number): number {
  const v = acAt(peak, freq, t);
  const drop = DIODE_DROP * diodesInPath(type);
  return Math.max(0, (type === 'bridge' ? Math.abs(v) : v) - drop);
}

/**
 * The output voltage sampled evenly over `cycles` AC cycles, `steps` samples per cycle, once settled.
 * With a capacitor, the voltage follows the bumps up, and between them falls in a straight line
 * at I ÷ C volts per second (I = output peak ÷ load): the same simple model as the ripple figure.
 */
export function rectifierTrace(r: RectifierSetup, cycles = 2, steps = 120): number[] {
  const period = 1 / r.freq;
  const dt = period / steps;
  const outPeak = rectifiedPeak(r.type, r.peak);
  const slope = r.microfarads > 0 ? outPeak / r.loadOhms / (r.microfarads * 1e-6) : Infinity;
  const out: number[] = [];
  // Run one cycle first so the capacitor has settled, then keep the rest.
  let held = outPeak;
  for (let i = 0; i <= (cycles + 1) * steps; i++) {
    const bump = rectifiedAt(r.type, r.peak, r.freq, i * dt);
    held = Number.isFinite(slope) ? Math.max(bump, held - slope * dt) : bump;
    if (i >= steps) out.push(held);
  }
  return out;
}

/** Which diodes carry the current in each half of the cycle. Diode ids are d1 to d4. */
export function conducting(type: RectifierType, half: 1 | 2): string[] {
  if (type === 'half') return half === 1 ? ['d1'] : [];
  // Bridge: AC enters at the left and right corners; + leaves at the top, − returns at the bottom.
  // d1 left→top, d2 right→top, d3 bottom→left, d4 bottom→right.
  return half === 1 ? ['d1', 'd4'] : ['d2', 'd3'];
}

/** The event name for which diodes conduct: `conduct-d1-d4`, `conduct-d1`, or `conduct-none`. */
export function conductEvent(type: RectifierType, half: 1 | 2): string {
  const ids = conducting(type, half);
  return `conduct-${ids.length ? ids.join('-') : 'none'}`;
}

// ---------- Linear regulator ----------

export interface RegulatorSetup {
  /** Rated output, in volts (5 for a 7805-style part). */
  vout: number;
  /** Spare voltage the regulator needs above its output, in volts. */
  dropout: number;
  /** The middle of the input, in volts. */
  vin: number;
  /** Ripple on the input, peak to peak, in volts. The input swings half of this above and below `vin`. */
  wobble: number;
  /** Load current in milliamps. */
  milliamps: number;
}

export interface RegulatorState {
  /** The lowest point of the input: vin − wobble ÷ 2. */
  lowestIn: number;
  /** True when even the lowest input is at least vout + dropout. */
  regulating: boolean;
  /** The output: the rated voltage when regulating, otherwise the lowest input minus the dropout (never below 0). */
  outVolts: number;
  /** Heat in the regulator, in watts: (vin − out) × I. */
  watts: number;
}

/**
 * A linear regulator. It holds its output at `vout` as long as the input never dips below
 * vout + dropout. Then the heat is (V in − V out) × I: the spare voltage times the current.
 * Below that it has "dropped out": the output sags to (lowest input − dropout) and follows the wobble.
 * The current is set by the load either way.
 */
export function regulatorState(r: RegulatorSetup): RegulatorState {
  const lowestIn = round(r.vin - r.wobble / 2);
  const regulating = lowestIn >= r.vout + r.dropout - SLACK;
  const outVolts = regulating ? r.vout : round(Math.max(0, lowestIn - r.dropout));
  const watts = round(Math.max(0, r.vin - outVolts) * (r.milliamps / 1000), 4);
  return { lowestIn, regulating, outVolts, watts };
}

/** The input at a point `phase` (0 to 1) through one ripple cycle. */
export function regulatorInAt(r: RegulatorSetup, phase: number): number {
  return r.vin + (r.wobble / 2) * Math.sin(2 * Math.PI * phase);
}

/** The output at the same point: the rated voltage, or the input minus the dropout when that is lower. */
export function regulatorOutAt(r: RegulatorSetup, phase: number): number {
  return Math.max(0, Math.min(r.vout, regulatorInAt(r, phase) - r.dropout));
}

// ---------- Wall power ----------

export type MainsPart = 'live' | 'neutral' | 'earth' | 'fuse' | 'adapter' | 'capacitor';
export type MainsPanel = 'socket' | 'adapter' | 'unplugged';

export const MAINS_PANELS: MainsPanel[] = ['socket', 'adapter', 'unplugged'];

/** The panel each tappable part is drawn on. */
export const PART_PANEL: Record<MainsPart, MainsPanel> = { live: 'socket', neutral: 'socket', earth: 'socket', fuse: 'socket', adapter: 'adapter', capacitor: 'unplugged' };

export interface PartInfo {
  name: string;
  /** A short tag: how dangerous it is. */
  danger: string;
  /** True for parts that are a shock danger. */
  dangerous: boolean;
  job: string;
}

/** What each part does, in a beginner's words. Never tells anyone to open equipment. */
export const MAINS_INFO: Record<MainsPart, PartInfo> = {
  live: {
    name: 'Live (hot) wire',
    danger: 'Always dangerous',
    dangerous: true,
    job: 'Carries the full wall voltage to the appliance. Touching it can kill, even with the appliance switched off.',
  },
  neutral: {
    name: 'Neutral wire',
    danger: 'Treat as dangerous',
    dangerous: true,
    job: 'Carries the current back from the appliance. It can carry a dangerous voltage when something is wrong, so treat it like the live wire.',
  },
  earth: {
    name: 'Earth (ground) wire',
    danger: 'Safety path',
    dangerous: false,
    job: 'Joins a metal case to the ground. If a live wire touches the case, the current rushes down this path and trips the fuse or breaker instead of going through you.',
  },
  fuse: {
    name: 'Fuse or breaker',
    danger: 'Protection',
    dangerous: false,
    job: 'Cuts the live wire off when too much current flows, such as in a short circuit. It protects the wiring from fire. It is not fast enough to protect a person.',
  },
  adapter: {
    name: 'Sealed low-voltage adapter',
    danger: 'Use this for bench work',
    dangerous: false,
    job: 'The dangerous wall voltage stays sealed inside its case. A transformer inside keeps the low-voltage side separate from the wall. Only a few safe volts come out of the cable.',
  },
  capacitor: {
    name: 'Big capacitor inside',
    danger: 'Dangerous even unplugged',
    dangerous: true,
    job: 'Big capacitors in wall-powered equipment can hold a painful or deadly charge for minutes or longer after unplugging. Unplugged does not mean safe inside. Do not open wall-powered equipment.',
  },
};

// ---------- Checking a lesson's picture ----------

type Config = Record<string, unknown>;

function unknownFields(config: Config, allowed: string[], out: string[]) {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting this picture understands`);
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';

function flags(config: Config, names: string[], out: string[]) {
  for (const name of names) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
}

/** A list of numbers, lowest first, each passing `ok`. Returns the list, or [] and a problem. */
function numberList(setting: unknown, what: string, ok: (n: number) => boolean, rule: string, out: string[]): number[] {
  if (!Array.isArray(setting) || setting.length === 0 || !setting.every((v) => isNumber(v) && ok(v))) {
    out.push(`${what} must be a list of ${rule}`);
    return [];
  }
  const list = setting as number[];
  if (list.some((v, i) => i > 0 && v <= list[i - 1])) out.push(`${what} must go from lowest to highest, with no repeats`);
  return list;
}

/** Close enough: within half a percent, plus a little for rounding. */
const near = (got: number, claimed: unknown, slack = 0.006) => isNumber(claimed) && Math.abs(got - claimed) <= Math.abs(got) * 0.005 + slack + SLACK;

/** `hide` may be true (hide every readout) or a list of readout names. Returns the names hidden. */
function hideList(setting: unknown, names: readonly string[], out: string[]): string[] {
  if (setting === undefined || setting === false) return [];
  if (setting === true) return [...names];
  if (Array.isArray(setting) && setting.every((v) => typeof v === 'string' && names.includes(v))) return setting as string[];
  out.push(`"hide" must be true, or a list from: ${names.join(', ')}`);
  return [];
}

export const TRANSFORMER_READOUTS = ['outVolts', 'outAmps', 'inAmps', 'watts'] as const;

/** The transformer's starting state, read from a picture's settings. */
export function transformerSetup(config: Config = {}): TransformerSetup {
  return {
    volts: isNumber(config.volts) ? config.volts : 120,
    primary: isNumber(config.primary) ? config.primary : 100,
    secondary: isNumber(config.secondary) ? config.secondary : 10,
    loadOhms: isNumber(config.loadOhms) ? config.loadOhms : 24,
    dc: config.dc === true,
  };
}

/** Problems with a `transformer` picture's settings, in plain words. An empty list means it is fine. */
export function checkTransformer(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['volts', 'primary', 'secondary', 'turnsList', 'slider', 'loadOhms', 'dc', 'dcButton', 'hide', 'expect'], out);
  flags(config, ['dc', 'dcButton'], out);
  if (config.volts !== undefined && (!isNumber(config.volts) || config.volts <= 0)) out.push('"volts" must be a positive voltage');
  for (const key of ['primary', 'secondary']) if (config[key] !== undefined && (!Number.isInteger(config[key]) || (config[key] as number) < 1)) out.push(`"${key}" must be a whole number of turns, 1 or more`);
  if (config.loadOhms !== undefined && (!isNumber(config.loadOhms) || config.loadOhms <= 0)) out.push('"loadOhms" must be a positive resistance');
  if (config.slider !== undefined && config.slider !== 'primary' && config.slider !== 'secondary') out.push('"slider" must be primary or secondary');
  if (config.turnsList !== undefined) {
    const coil = config.slider === 'primary' ? 'primary' : 'secondary';
    const list = numberList(config.turnsList, '"turnsList"', (n) => Number.isInteger(n) && n >= 1, 'whole numbers of turns', out);
    const start = transformerSetup(config)[coil];
    if (list.length && !list.includes(start)) out.push(`the ${coil} coil starts with ${start} turns, which is not in "turnsList"`);
    if (list.length === 1) out.push('"turnsList" needs at least two choices for a slider');
  } else if (config.slider !== undefined) out.push('"slider" only applies with a "turnsList"');
  hideList(config.hide, TRANSFORMER_READOUTS, out);
  if (config.expect !== undefined) {
    const claimed = config.expect as Record<string, unknown>;
    if (typeof claimed !== 'object' || claimed === null || Array.isArray(claimed)) out.push('"expect" must be { outVolts, outAmps, inAmps, watts } (any of them)');
    else {
      for (const key of Object.keys(claimed)) if (!(TRANSFORMER_READOUTS as readonly string[]).includes(key)) out.push(`"expect.${key}" is not something this picture works out`);
      if (config.dc === true) for (const key of ['inAmps', 'watts']) if (claimed[key] !== undefined) out.push(`with dc: true nothing is passed on, so "expect.${key}" does not apply`);
      if (out.length === 0) {
        const got = transformerState(transformerSetup(config));
        const units: Record<string, string> = { outVolts: 'V', outAmps: 'A', inAmps: 'A', watts: 'W' };
        for (const key of TRANSFORMER_READOUTS) {
          if (claimed[key] === undefined) continue;
          if (!near(got[key], claimed[key], key === 'inAmps' || key === 'outAmps' ? 0.0006 : 0.006)) out.push(`the picture shows ${key} = ${got[key]} ${units[key]}, but the lesson expects ${String(claimed[key])}`);
        }
      }
    }
  }
  return out;
}

export const RECTIFIER_READOUTS = ['outPeak', 'ripple', 'average'] as const;

/** The rectifier's starting state, read from a picture's settings. */
export function rectifierSetup(config: Config = {}): RectifierSetup {
  const caps = Array.isArray(config.caps) ? (config.caps as number[]) : [0];
  const loads = Array.isArray(config.loads) ? (config.loads as number[]) : [100];
  return {
    type: config.type === 'bridge' ? 'bridge' : 'half',
    peak: isNumber(config.peak) ? config.peak : 12,
    freq: config.freq === 50 ? 50 : 60,
    microfarads: isNumber(config.startCap) ? config.startCap : caps[0],
    loadOhms: isNumber(config.startLoad) ? config.startLoad : loads[0],
  };
}

/** Problems with a `rectifier` picture's settings, in plain words. An empty list means it is fine. */
export function checkRectifier(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['type', 'peak', 'freq', 'caps', 'loads', 'startCap', 'startLoad', 'steps', 'output', 'hide', 'still', 'expect'], out);
  flags(config, ['steps', 'output', 'still'], out);
  if (config.type !== 'half' && config.type !== 'bridge') out.push('"type" must be half or bridge');
  if (config.peak !== undefined && (!isNumber(config.peak) || config.peak < 3 || config.peak > 400)) out.push('"peak" must be the input peak in volts, from 3 to 400');
  if (config.freq !== undefined && config.freq !== 50 && config.freq !== 60) out.push('"freq" must be 50 or 60');
  const caps = config.caps === undefined ? [0] : numberList(config.caps, '"caps" (in microfarads, 0 for none)', (n) => n >= 0, 'numbers of zero or more', out);
  const loads = config.loads === undefined ? [100] : numberList(config.loads, '"loads" (in ohms)', (n) => n > 0, 'positive resistances', out);
  if (config.startCap !== undefined && !caps.includes(config.startCap as number)) out.push(`the starting capacitor ${String(config.startCap)} is not one of the "caps"`);
  if (config.startLoad !== undefined && !loads.includes(config.startLoad as number)) out.push(`the starting load ${String(config.startLoad)} is not one of the "loads"`);
  if (config.still === true && config.steps === true) out.push('"still" shows no controls, so it cannot be used with "steps"');
  hideList(config.hide, RECTIFIER_READOUTS, out);
  if (config.expect !== undefined) {
    const claimed = config.expect as Record<string, unknown>;
    if (typeof claimed !== 'object' || claimed === null || Array.isArray(claimed)) out.push('"expect" must be { outPeak, ripple } (either or both)');
    else {
      for (const key of Object.keys(claimed)) if (key !== 'outPeak' && key !== 'ripple' && key !== 'average') out.push(`"expect.${key}" is not something this picture works out`);
      if (out.length === 0) {
        const got = rectifierState(rectifierSetup(config));
        for (const key of ['outPeak', 'ripple', 'average'] as const) {
          if (claimed[key] === undefined) continue;
          if (!near(got[key], claimed[key], 0.011)) out.push(`the picture shows ${key} = ${got[key]} V, but the lesson expects ${String(claimed[key])}`);
        }
      }
    }
  }
  return out;
}

export const REGULATOR_READOUTS = ['outVolts', 'watts'] as const;

/** The regulator's starting state, read from a picture's settings. */
export function regulatorSetup(config: Config = {}): RegulatorSetup {
  const vins = Array.isArray(config.vins) ? (config.vins as number[]) : [9];
  const loads = Array.isArray(config.loads) ? (config.loads as number[]) : [100];
  return {
    vout: isNumber(config.vout) ? config.vout : 5,
    dropout: isNumber(config.dropout) ? config.dropout : 2,
    vin: vins[0],
    wobble: isNumber(config.wobble) ? config.wobble : 1,
    milliamps: loads[0],
  };
}

/** Problems with a `regulator` picture's settings, in plain words. An empty list means it is fine. */
export function checkRegulator(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['vout', 'dropout', 'vins', 'loads', 'wobble', 'maxWatts', 'hide', 'still', 'expect'], out);
  flags(config, ['still'], out);
  if (config.vout !== undefined && (!isNumber(config.vout) || config.vout <= 0 || config.vout > 30)) out.push('"vout" must be the rated output, from just above 0 to 30 V');
  if (config.dropout !== undefined && (!isNumber(config.dropout) || config.dropout < 0 || config.dropout > 5)) out.push('"dropout" must be from 0 to 5 V');
  if (config.wobble !== undefined && (!isNumber(config.wobble) || config.wobble < 0)) out.push('"wobble" must be the input ripple in volts, 0 or more');
  if (config.maxWatts !== undefined && (!isNumber(config.maxWatts) || config.maxWatts <= 0)) out.push('"maxWatts" must be a positive power');
  const vins = config.vins === undefined ? [9] : numberList(config.vins, '"vins"', (n) => n > 0 && n <= 40, 'input voltages from above 0 to 40', out);
  const loads = config.loads === undefined ? [100] : numberList(config.loads, '"loads" (in milliamps)', (n) => n > 0 && n <= 3000, 'currents from above 0 to 3,000 mA', out);
  const base = regulatorSetup(config);
  for (const v of vins) if (v - base.wobble / 2 <= 0) out.push(`an input of ${v} V with ${base.wobble} V of wobble would dip below 0 V`);
  hideList(config.hide, REGULATOR_READOUTS, out);
  if (config.expect !== undefined) {
    const cases = config.expect as Record<string, unknown>[];
    if (!Array.isArray(cases) || cases.length === 0) out.push('"expect" must be a list of { vin, milliamps, outVolts, watts }');
    else
      for (const c of cases) {
        if (!c || !isNumber(c.vin) || !isNumber(c.milliamps)) {
          out.push('each "expect" entry needs "vin" and "milliamps"');
          continue;
        }
        for (const key of Object.keys(c)) if (!['vin', 'milliamps', 'outVolts', 'watts'].includes(key)) out.push(`"expect" entries cannot have "${key}"`);
        if (!vins.includes(c.vin)) out.push(`"expect" names an input of ${c.vin} V, which is not one of the "vins"`);
        if (!loads.includes(c.milliamps)) out.push(`"expect" names a load of ${c.milliamps} mA, which is not one of the "loads"`);
        if (c.outVolts === undefined && c.watts === undefined) out.push('each "expect" entry needs "outVolts" or "watts" (or both)');
        const got = regulatorState({ ...base, vin: c.vin, milliamps: c.milliamps });
        if (c.outVolts !== undefined && !near(got.outVolts, c.outVolts)) out.push(`at ${c.vin} V in and ${c.milliamps} mA the output is ${got.outVolts} V, but the lesson expects ${String(c.outVolts)}`);
        if (c.watts !== undefined && !near(got.watts, c.watts, 0.0006)) out.push(`at ${c.vin} V in and ${c.milliamps} mA the heat is ${got.watts} W, but the lesson expects ${String(c.watts)}`);
      }
  }
  return out;
}

export const MAINS_NAMES = ['live', 'neutral', 'earth', 'fuse'] as const;

/** Problems with a `mains` picture's settings, in plain words. An empty list means it is fine. */
export function checkMains(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['tap', 'show', 'names', 'hide'], out);
  flags(config, ['tap', 'names', 'hide'], out);
  if (config.show !== undefined) {
    const show = config.show;
    if (!Array.isArray(show) || show.length === 0 || !show.every((p) => MAINS_PANELS.includes(p as MainsPanel))) out.push(`"show" must be a list from: ${MAINS_PANELS.join(', ')}`);
    else if (new Set(show).size !== show.length) out.push('"show" names a panel twice');
  }
  if (config.hide === true && config.tap !== true) out.push('"hide" keeps the explanations back after a tap, so it needs tap: true');
  return out;
}

/** Every event these four pictures can send. */
export const SUPPLY_EVENTS: RegExp[] = [
  /^slide$/,
  /^turns-\d+$/,
  /^(step-up|step-down|dc|ac)$/,
  /^half-[12]$/,
  /^conduct-(none|d[1-4](-d[1-4])?)$/,
  /^cap-\d+(\.\d+)?$/,
  /^load-\d+(\.\d+)?$/,
  /^ripple-\d+(\.\d+)?$/,
  /^smooth$/,
  /^vin-\d+(\.\d+)?$/,
  /^(regulating|dropped-out|hot)$/,
  /^part-(live|neutral|earth|fuse|adapter|capacitor)$/,
];
