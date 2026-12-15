/**
 * The sums behind three of Chapter 8's pictures: how much a capacitor, an inductor or a resistor
 * holds back an AC current at different frequencies; how the current through a coil grows after
 * the switch is closed; and how an RC filter lets some frequencies through and not others.
 *
 * Simplifications a lesson can rely on:
 * - Parts are ideal, except that an inductor's own wire has `COIL_WIRE_OHMS` of resistance.
 *   That keeps a coil's current finite on DC. On AC its current is worked out from both together
 *   (V ÷ √(X² + wire²)), which is within 1% of V ÷ X once X is above about 70 Ω.
 * - A capacitor's current is exactly V ÷ X, and zero on DC (0 Hz).
 * - The coil picture's battery, switch and diode are ideal (no voltage lost in them).
 * - Filter outputs are unloaded: nothing draws current from the output.
 */
import { formatOhms } from './bands';
import { voltsAfter } from './rc';

// ---------- Opposition to AC: reactance ----------

/** The resistance of an inductor's own wire, in ohms. It is all that limits the current on DC. */
export const COIL_WIRE_OHMS = 10;
/** The AC source's voltage when a picture does not set one. */
export const AC_VOLTS = 5;

export type ReactPart = 'capacitor' | 'inductor' | 'resistor';
export const REACT_PARTS: ReactPart[] = ['capacitor', 'inductor', 'resistor'];

export interface PartValues {
  microfarads: number;
  millihenries: number;
  ohms: number;
}

/** A capacitor's reactance in ohms: Xc = 1 ÷ (2π f C). Infinite on DC (0 Hz): the gap lets nothing through. */
export function capReactance(hz: number, microfarads: number): number {
  if (hz <= 0) return Infinity;
  return 1 / (2 * Math.PI * hz * microfarads * 1e-6);
}

/** An inductor's reactance in ohms: XL = 2π f L. Zero on DC (0 Hz). */
export function coilReactance(hz: number, millihenries: number): number {
  return 2 * Math.PI * hz * millihenries * 1e-3;
}

/** The part's opposition, in ohms, as the picture prints it: its reactance, or a resistor's fixed resistance. */
export function opposition(part: ReactPart, hz: number, values: PartValues): number {
  if (part === 'capacitor') return capReactance(hz, values.microfarads);
  if (part === 'inductor') return coilReactance(hz, values.millihenries);
  return values.ohms;
}

/**
 * The current through the part, in milliamps (the AC current's RMS value when `volts` is the RMS voltage).
 * Capacitor: V ÷ Xc (zero on DC). Resistor: V ÷ R. Inductor: V ÷ √(XL² + wire²), the wire being `COIL_WIRE_OHMS`.
 */
export function partMilliamps(part: ReactPart, hz: number, values: PartValues, volts: number): number {
  if (part === 'capacitor') return hz <= 0 ? 0 : (volts / capReactance(hz, values.microfarads)) * 1000;
  if (part === 'inductor') return (volts / Math.hypot(coilReactance(hz, values.millihenries), COIL_WIRE_OHMS)) * 1000;
  return (volts / values.ohms) * 1000;
}

/** A number cut to three significant figures, the way the pictures print it. */
export function sig3(n: number): number {
  return Number(n.toPrecision(3));
}

/** "DC", "50 Hz", "159 Hz", "1.59 kHz", "20 kHz", "1 MHz": three significant figures at most. */
export function formatHz(hz: number): string {
  if (hz <= 0) return 'DC';
  const units: [number, string][] = [
    [1e6, 'MHz'],
    [1e3, 'kHz'],
    [1, 'Hz'],
  ];
  const n = sig3(hz);
  const [factor, unit] = units.find(([f]) => n >= f) ?? units[units.length - 1];
  return `${Number((n / factor).toPrecision(3)).toLocaleString('en-US', { maximumFractionDigits: 6 })} ${unit}`;
}

/** An opposition as printed: "318 Ω", "3.18 kΩ", or "open" for a capacitor on DC. */
export function formatReactance(ohms: number): string {
  return Number.isFinite(ohms) ? formatOhms(sig3(ohms)) : 'open: no path';
}

/** "1 µF", "0.1 µF", "470 µF". */
export function formatMicrofarads(uf: number): string {
  return `${Number(uf.toPrecision(3)).toLocaleString('en-US', { maximumFractionDigits: 6 })} µF`;
}

/** "100 mH", "1 H" (1000 mH and more in henries). */
export function formatMillihenries(mh: number): string {
  return mh >= 1000 ? `${sig3(mh / 1000)} H` : `${sig3(mh)} mH`;
}

/** A number as it appears in an event name: "50", "0.5", "0.0047". */
export function filterEventNumber(n: number): string {
  return String(Number(n.toFixed(4)));
}

// ---------- A coil switched on: current against time ----------

/** The coil circuit's time constant, in seconds: L ÷ R. */
export function coilTau(ohms: number, millihenries: number): number {
  return (millihenries * 1e-3) / ohms;
}

/** The current once everything has settled, in milliamps: V ÷ R (the coil adds nothing once the current is steady). */
export function finalMilliamps(volts: number, ohms: number): number {
  return (volts / ohms) * 1000;
}

/**
 * The current `t` seconds after the switch moved, in milliamps, heading from `from` toward `toward`.
 * With a coil it follows the same curve as a charging capacitor, with time constant L ÷ R:
 * from zero that is I = V ÷ R × (1 − e^(−t·R/L)). Without a coil (`tau` 0) it jumps at once.
 */
export function coilMilliamps(from: number, toward: number, tau: number, t: number): number {
  if (t <= 0) return from;
  if (tau <= 0) return toward;
  return voltsAfter(from, toward, tau, t);
}

// ---------- RC filters ----------

export type FilterType = 'low' | 'high';

/** The cutoff frequency in hertz: fc = 1 ÷ (2π R C). */
export function cutoffHz(ohms: number, microfarads: number): number {
  return 1 / (2 * Math.PI * ohms * microfarads * 1e-6);
}

/**
 * The output's size as a fraction of the input's.
 * Low-pass (output across C): 1 ÷ √(1 + (f/fc)²). High-pass (output across R): (f/fc) ÷ √(1 + (f/fc)²).
 * Both give 1 ÷ √2, about 70.7%, at the cutoff frequency.
 */
export function filterGain(type: FilterType, hz: number, fc: number): number {
  const r = hz / fc;
  const root = Math.sqrt(1 + r * r);
  return type === 'low' ? 1 / root : r / root;
}

/** The output as a whole-number percentage of the input. */
export function gainPercent(type: FilterType, hz: number, fc: number): number {
  return Math.round(100 * filterGain(type, hz, fc));
}

/** True when `value` is within 10% of `aim`. */
export function within10(value: number, aim: number): boolean {
  return Math.abs(value - aim) <= 0.1 * aim + 1e-9;
}

// ---------- Reading and checking a lesson's settings ----------

type Config = Record<string, unknown>;

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';
/** Matches a lesson's figure against the picture's own: within 1%, or equal once rounded to three figures. */
const near = (got: number, claimed: number) => Math.abs(got - claimed) <= Math.max(0.01 * Math.abs(got), 1e-9) || sig3(got) === claimed;

function unknownFields(config: Config, allowed: string[], out: string[]) {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting this picture understands`);
}

function flags(config: Config, names: string[], out: string[]) {
  for (const name of names) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
}

/** A single positive number, or a list of them from lowest to highest (a slider). */
function choices(config: Config, name: string, out: string[], min = 0): number[] {
  const v = config[name];
  const list = Array.isArray(v) ? v : [v];
  if (list.length === 0 || !list.every((n) => isNumber(n) && n > min)) {
    out.push(`"${name}" must be a number above ${min}, or a list of them`);
    return [];
  }
  const nums = list as number[];
  if (nums.some((n, i) => i > 0 && n <= nums[i - 1])) out.push(`"${name}" must go from lowest to highest, with no repeats`);
  return nums;
}

/** A list of frequencies in hertz, lowest first. `allowDc` lets 0 Hz in. */
function freqList(config: Config, out: string[], allowDc: boolean, still: boolean): number[] {
  const v = config.freqs;
  if (!Array.isArray(v) || v.length === 0 || !v.every((n) => isNumber(n) && (allowDc ? n >= 0 : n > 0))) {
    out.push(`"freqs" must be a list of frequencies in hertz${allowDc ? ' (0 means DC)' : ', each above 0'}`);
    return [];
  }
  const nums = v as number[];
  if (nums.some((n, i) => i > 0 && n <= nums[i - 1])) out.push('"freqs" must go from lowest to highest, with no repeats');
  if (nums.length < 2 && !still) out.push('"freqs" needs at least two frequencies for the slider (or set still: true)');
  if (config.startFreq !== undefined && !nums.includes(config.startFreq as number)) out.push(`the starting frequency ${String(config.startFreq)} is not one of "freqs"`);
  return nums;
}

/** `hide` is true (hide every readout) or a list of the readouts to hide. */
function hideList(config: Config, allowed: string[], out: string[]): Set<string> {
  const h = config.hide;
  if (h === undefined || h === false) return new Set();
  if (h === true) return new Set(allowed);
  if (!Array.isArray(h) || !h.every((x) => typeof x === 'string' && allowed.includes(x))) {
    out.push(`"hide" must be true, or a list taken from: ${allowed.join(', ')}`);
    return new Set();
  }
  return new Set(h as string[]);
}

// ----- reactance -----

export type ReactMode = ReactPart | 'compare';

export interface ReactanceSetup {
  mode: ReactMode;
  /** The parts drawn: one, or two or three side by side. */
  parts: ReactPart[];
  values: PartValues;
  volts: number;
  freqs: number[];
  start: number;
  hidden: Set<string>;
}

export const REACTANCE_HIDEABLE = ['ohms', 'current'];

/** A `reactance` picture's settings, with defaults filled in. */
export function reactanceSetup(config: Config = {}): ReactanceSetup {
  const mode = (REACT_PARTS as string[]).includes(config.part as string) || config.part === 'compare' ? (config.part as ReactMode) : 'capacitor';
  const parts = mode === 'compare' ? (Array.isArray(config.parts) ? (config.parts as ReactPart[]) : REACT_PARTS) : [mode];
  const freqs = Array.isArray(config.freqs) ? (config.freqs as number[]) : [0, 50, 500, 5000];
  return {
    mode,
    parts,
    values: {
      microfarads: isNumber(config.microfarads) ? config.microfarads : 1,
      millihenries: isNumber(config.millihenries) ? config.millihenries : 100,
      ohms: isNumber(config.ohms) ? config.ohms : 100,
    },
    volts: isNumber(config.volts) ? config.volts : AC_VOLTS,
    freqs,
    start: isNumber(config.startFreq) ? config.startFreq : freqs[0],
    hidden: hideList(config, REACTANCE_HIDEABLE, []),
  };
}

const VALUE_OF: Record<ReactPart, keyof PartValues> = { capacitor: 'microfarads', inductor: 'millihenries', resistor: 'ohms' };

/** Problems with a `reactance` picture's settings, in plain words. An empty list means it is fine. */
export function checkReactance(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['part', 'parts', 'microfarads', 'millihenries', 'ohms', 'volts', 'freqs', 'startFreq', 'hide', 'still', 'expect'], out);
  flags(config, ['still'], out);
  const mode = config.part ?? 'capacitor';
  if (mode !== 'compare' && !(REACT_PARTS as unknown[]).includes(mode)) return [...out, '"part" must be capacitor, inductor, resistor or compare'];
  let parts: ReactPart[] = [mode as ReactPart];
  if (mode === 'compare') {
    const p = config.parts;
    if (!Array.isArray(p) || p.length < 2 || p.length > 3 || !p.every((x) => (REACT_PARTS as unknown[]).includes(x)) || new Set(p).size !== p.length) return [...out, 'part: compare needs "parts": two or three of capacitor, inductor, resistor, each once'];
    parts = p as ReactPart[];
  } else if (config.parts !== undefined) out.push('"parts" only applies with part: compare');
  for (const kind of REACT_PARTS) {
    const field = VALUE_OF[kind];
    if (parts.includes(kind)) {
      if (!isNumber(config[field]) || (config[field] as number) <= 0) out.push(`a ${kind} needs "${field}": a number above 0`);
    } else if (config[field] !== undefined) out.push(`"${field}" only applies when the picture shows a ${kind}`);
  }
  if (config.volts !== undefined && (!isNumber(config.volts) || config.volts <= 0 || config.volts > 24)) out.push('"volts" must be a voltage above 0 and no more than 24');
  const still = config.still === true;
  const freqs = freqList(config, out, true, still);
  hideList(config, REACTANCE_HIDEABLE, out);
  if (config.expect !== undefined) {
    const list = config.expect;
    if (!Array.isArray(list) || list.length === 0) out.push('"expect" must be a list like [{ at: 50, ohms: 3180, milliamps: 1.57 }]');
    else if (out.length === 0) {
      const setup = reactanceSetup(config);
      for (const item of list as Record<string, unknown>[]) {
        const at = item?.at;
        if (!isNumber(at) || !freqs.includes(at)) {
          out.push(`expect: "at" must be one of the frequencies on the slider (${freqs.join(', ')})`);
          continue;
        }
        for (const key of Object.keys(item)) if (!['at', 'part', 'ohms', 'milliamps'].includes(key)) out.push(`expect: "${key}" is not something the checker can confirm`);
        let part = parts[0];
        if (mode === 'compare') {
          if (!parts.includes(item.part as ReactPart)) {
            out.push(`expect: with part: compare, each item needs "part": one of ${parts.join(', ')}`);
            continue;
          }
          part = item.part as ReactPart;
        } else if (item.part !== undefined && item.part !== part) out.push(`expect: "part" ${String(item.part)} is not the part in the picture (${part})`);
        if (item.ohms === undefined && item.milliamps === undefined) out.push('expect: each item needs "ohms", "milliamps" or both');
        const x = opposition(part, at, setup.values);
        if (item.ohms !== undefined) {
          if (item.ohms === 'open') {
            if (Number.isFinite(x)) out.push(`the ${part} at ${formatHz(at)} has ${formatReactance(x)} of opposition, but the lesson expects "open"`);
          } else if (!isNumber(item.ohms)) out.push('expect: "ohms" must be a number, or "open" for a capacitor on DC');
          else if (!Number.isFinite(x)) out.push(`a capacitor on DC is open (no path), but the lesson expects ${item.ohms} Ω: write ohms: open`);
          else if (!near(x, item.ohms)) out.push(`the ${part} at ${formatHz(at)} has ${sig3(x)} Ω of opposition, but the lesson expects ${item.ohms} Ω`);
        }
        if (item.milliamps !== undefined) {
          const mA = partMilliamps(part, at, setup.values, setup.volts);
          if (!isNumber(item.milliamps) || !(near(mA, item.milliamps) || (mA === 0 && item.milliamps === 0))) out.push(`the ${part} at ${formatHz(at)} lets ${sig3(mA)} mA through, but the lesson expects ${String(item.milliamps)} mA`);
        }
      }
    }
  }
  return out;
}

// ----- coil -----

export interface CoilSetup {
  volts: number;
  ohms: number;
  millihenries: number;
  /** The circuit drawn when not comparing: with a coil, or with a plain wire in its place. */
  part: 'coil' | 'wire';
  compare: boolean;
}

/** A `coil` picture's settings, with defaults filled in. */
export function coilSetup(config: Config = {}): CoilSetup {
  return {
    volts: isNumber(config.volts) ? config.volts : 9,
    ohms: isNumber(config.ohms) ? config.ohms : 100,
    millihenries: isNumber(config.millihenries) ? config.millihenries : 100,
    part: config.part === 'wire' ? 'wire' : 'coil',
    compare: config.compare === true,
  };
}

/** Problems with a `coil` picture's settings, in plain words. An empty list means it is fine. */
export function checkCoil(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['volts', 'ohms', 'millihenries', 'part', 'compare', 'wheel', 'switchOff', 'hide', 'still', 'expect'], out);
  flags(config, ['compare', 'wheel', 'switchOff', 'hide', 'still'], out);
  if (config.part !== undefined && config.part !== 'coil' && config.part !== 'wire') out.push('"part" must be coil or wire');
  if (config.part !== undefined && config.compare === true) out.push('"part" does not apply with compare: true (it shows both)');
  const hasCoil = config.compare === true || config.part !== 'wire';
  if (!isNumber(config.volts) || config.volts <= 0 || config.volts > 24) out.push('"volts" must be the battery voltage: above 0 and no more than 24');
  if (!isNumber(config.ohms) || config.ohms <= 0) out.push('"ohms" must be the resistor in ohms, above 0');
  if (hasCoil && (!isNumber(config.millihenries) || config.millihenries <= 0)) out.push('a coil needs "millihenries": a number above 0');
  if (!hasCoil && config.millihenries !== undefined) out.push('"millihenries" only applies when the picture shows a coil');
  if (config.wheel === true && !hasCoil) out.push('"wheel" stands for the coil, so it needs a coil in the picture');
  if (config.still === true && config.switchOff === true) out.push('"switchOff" adds a button, so it cannot go with still: true');
  if (config.expect !== undefined) {
    const e = config.expect as Record<string, unknown>;
    if (typeof e !== 'object' || e === null || Array.isArray(e)) out.push('"expect" must be { finalMilliamps, timeConstantMs }');
    else {
      for (const key of Object.keys(e)) if (!['finalMilliamps', 'timeConstantMs'].includes(key)) out.push(`expect: "${key}" is not something the checker can confirm`);
      if (out.length === 0) {
        const s = coilSetup(config);
        if (e.finalMilliamps !== undefined) {
          const got = finalMilliamps(s.volts, s.ohms);
          if (!isNumber(e.finalMilliamps) || !near(got, e.finalMilliamps)) out.push(`the current settles at ${sig3(got)} mA, but the lesson expects ${String(e.finalMilliamps)} mA`);
        }
        if (e.timeConstantMs !== undefined) {
          if (!hasCoil) out.push('expect.timeConstantMs needs a coil in the picture');
          else {
            const got = coilTau(s.ohms, s.millihenries) * 1000;
            if (!isNumber(e.timeConstantMs) || !near(got, e.timeConstantMs)) out.push(`the time constant L ÷ R is ${sig3(got)} ms, but the lesson expects ${String(e.timeConstantMs)} ms`);
          }
        }
      }
    }
  }
  return out;
}

// ----- filter -----

export interface FilterSetup {
  type: FilterType;
  ohmsList: number[];
  microfaradsList: number[];
  freqs: number[];
  start: number;
  hidden: Set<string>;
}

export const FILTER_HIDEABLE = ['percent', 'cutoff'];

const asList = (v: unknown, fallback: number[]): number[] => (Array.isArray(v) ? (v as number[]) : isNumber(v) ? [v] : fallback);

/** A `filter` picture's settings, with defaults filled in. Sliders start on the first value of each list. */
export function filterSetup(config: Config = {}): FilterSetup {
  const freqs = asList(config.freqs, [10, 100, 1000, 10000]);
  return {
    type: config.type === 'high' ? 'high' : 'low',
    ohmsList: asList(config.ohms, [1000]),
    microfaradsList: asList(config.microfarads, [1]),
    freqs,
    start: isNumber(config.startFreq) ? config.startFreq : freqs[0],
    hidden: hideList(config, FILTER_HIDEABLE, []),
  };
}

/** Problems with a `filter` picture's settings, in plain words. An empty list means it is fine. */
export function checkFilter(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['type', 'swap', 'ohms', 'microfarads', 'freqs', 'startFreq', 'showGraph', 'showCutoff', 'target', 'hide', 'still', 'expect'], out);
  flags(config, ['swap', 'showGraph', 'showCutoff', 'still'], out);
  if (config.type !== undefined && config.type !== 'low' && config.type !== 'high') out.push('"type" must be low or high');
  const still = config.still === true;
  const ohms = choices(config, 'ohms', out);
  const uf = choices(config, 'microfarads', out, 0.0001);
  const freqs = freqList(config, out, false, still);
  const hidden = hideList(config, FILTER_HIDEABLE, out);
  if (still && (ohms.length > 1 || uf.length > 1)) out.push('a still picture has no sliders: give "ohms" and "microfarads" as single numbers');
  if (still && config.swap === true) out.push('"swap" adds a button, so it cannot go with still: true');
  if (config.showCutoff === true && hidden.has('cutoff')) out.push('"showCutoff" marks the cutoff, but "hide" hides it: pick one');
  if (config.showCutoff === true && config.showGraph !== true) out.push('"showCutoff" marks the cutoff on the graph, so it needs showGraph: true');
  if (config.target !== undefined) {
    if (!isNumber(config.target) || config.target <= 0) out.push('"target" must be a cutoff frequency in hertz, above 0');
    else if (ohms.length < 2 && uf.length < 2) out.push('"target" is a design task: give "ohms" or "microfarads" (or both) as a list for the learner to choose from');
    else if (still) out.push('"target" is a design task, so it cannot go with still: true');
    else if (!ohms.some((r) => uf.some((c) => within10(cutoffHz(r, c), config.target as number)))) out.push(`no choice of resistor and capacitor gives a cutoff within 10% of ${String(config.target)} Hz`);
  }
  if (config.expect !== undefined) {
    const e = config.expect as Record<string, unknown>;
    if (typeof e !== 'object' || e === null || Array.isArray(e)) out.push('"expect" must be { cutoff, points: [{ at, percent }] }');
    else {
      for (const key of Object.keys(e)) if (!['cutoff', 'points'].includes(key)) out.push(`expect: "${key}" is not something the checker can confirm`);
      if (out.length === 0) {
        const s = filterSetup(config);
        const fc = cutoffHz(s.ohmsList[0], s.microfaradsList[0]);
        if (e.cutoff !== undefined && (!isNumber(e.cutoff) || !near(fc, e.cutoff))) out.push(`the cutoff starts at ${sig3(fc)} Hz, but the lesson expects ${String(e.cutoff)} Hz`);
        if (e.points !== undefined) {
          if (!Array.isArray(e.points)) out.push('expect.points must be a list like [{ at: 100, percent: 85 }]');
          else
            for (const p of e.points as Record<string, unknown>[]) {
              if (!isNumber(p?.at) || !freqs.includes(p.at)) out.push(`expect.points: "at" must be one of the frequencies on the slider (${freqs.join(', ')})`);
              else if (!isNumber(p.percent)) out.push('expect.points: each needs "percent", a whole number');
              else {
                const got = gainPercent(s.type, p.at, fc);
                if (Math.abs(got - p.percent) > 1) out.push(`at ${formatHz(p.at)} the ${s.type}-pass output is ${got}% of the input, but the lesson expects ${p.percent}%`);
              }
            }
        }
      }
    }
  }
  return out;
}

/** Every event these three pictures can send. */
export const FILTERS_EVENTS: RegExp[] = [
  /^freq-\d+(\.\d+)?$/,
  /^r-\d+(\.\d+)?$/,
  /^c-\d+(\.\d+)?$/,
  /^(slide|dc|more-current|less-current|same-current)$/,
  /^(switched-on|switched-off|settled|died-away)$/,
  /^(low-pass|high-pass|on-target|at-cutoff)$/,
];
