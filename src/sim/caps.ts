/**
 * The sums behind three of Chapter 5's pictures: the charge a capacitor holds,
 * capacitors combined in parallel and in series, and a capacitor smoothing a bumpy supply.
 *
 * Capacitance is in microfarads (µF) and charge in microcoulombs (µC) throughout,
 * because those are the sizes the lessons use: µF × V = µC.
 */
import { plain } from './power';

// ---------- Charge ----------

/** Charge held, in microcoulombs: capacitance in microfarads times the voltage. */
export function charge(microfarads: number, volts: number): number {
  return microfarads * volts;
}

// ---------- Combining capacitors ----------

export type CapMode = 'parallel' | 'series';

/** Side by side, capacitances add. */
export function parallelTotal(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0);
}

/** End to end, the total is less than the smallest: one over the sum of "one over" each. */
export function seriesTotal(values: number[]): number {
  return 1 / values.reduce((sum, v) => sum + 1 / v, 0);
}

export function capTotal(mode: CapMode, values: number[]): number {
  return mode === 'parallel' ? parallelTotal(values) : seriesTotal(values);
}

// ---------- Smoothing a bumpy supply ----------

/** The bumpy supply on its own: humps from zero up to the peak, one every `period` milliseconds. */
export function supplyAt(peak: number, period: number, ms: number): number {
  return peak * Math.abs(Math.sin((Math.PI * ms) / period));
}

/**
 * The voltage across the load, sampled evenly over a few humps.
 *
 * The capacitor follows the supply up whenever the supply is higher than it is.
 * Otherwise it is on its own, emptying through the load with time constant R × C.
 * With no capacitor (0 µF) the result is the supply itself.
 */
export function smoothedTrace(peak: number, period: number, load: number, microfarads: number, periods = 3, stepsPerPeriod = 400): number[] {
  const tau = (load * microfarads) / 1000; // R × C in milliseconds
  const dt = period / stepsPerPeriod;
  const keep = tau > 0 ? Math.exp(-dt / tau) : 0;
  const out: number[] = [];
  let v = 0;
  for (let i = 0; i <= periods * stepsPerPeriod; i++) {
    v = Math.max(supplyAt(peak, period, i * dt), v * keep);
    out.push(v);
  }
  return out;
}

export interface Ripple {
  /** The lowest the voltage falls between humps, once things have settled. Rounded to one decimal. */
  lowest: number;
  /** Peak minus lowest. */
  ripple: number;
  /** True when the ripple is under a tenth of the peak. */
  smooth: boolean;
}

export function rippleOf(peak: number, period: number, load: number, microfarads: number): Ripple {
  const steps = 2000;
  const trace = smoothedTrace(peak, period, load, microfarads, 3, steps);
  // Skip the first hump, where the capacitor is still filling for the first time.
  const settled = trace.slice(steps);
  const lowest = Number(Math.min(...settled).toFixed(1));
  const ripple = Number((peak - lowest).toFixed(1));
  return { lowest, ripple, smooth: ripple < peak / 10 };
}

// ---------- Writing the values ----------

/** "100 µF", "4,700 µF", "100 nF", "22 pF": a capacitance given in microfarads, in the unit a part would be marked with. */
export function formatFarads(microfarads: number): string {
  if (microfarads >= 1) return `${plain(microfarads)} µF`;
  if (microfarads >= 0.001) return `${plain(microfarads * 1000)} nF`;
  return `${plain(microfarads * 1_000_000)} pF`;
}

/** "600 µC", "0.5 µC", "100 nC": a charge given in microcoulombs. */
export function formatCharge(microcoulombs: number): string {
  if (microcoulombs === 0 || microcoulombs >= 0.01) return `${plain(microcoulombs)} µC`;
  return `${plain(microcoulombs * 1000)} nC`;
}

// ---------- Checking a lesson's picture ----------

type Config = Record<string, unknown>;

function unknownFields(config: Config, allowed: string[], out: string[]) {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting this picture understands`);
}

/** A setting that is one positive number, or a list of them. Returns the list, noting any problem. */
function numbers(setting: unknown, what: string, out: string[], allowZero = false): number[] {
  const list = Array.isArray(setting) ? (setting as unknown[]) : [setting];
  const ok = list.length > 0 && list.every((v) => typeof v === 'number' && Number.isFinite(v) && (allowZero ? v >= 0 : v > 0));
  if (!ok) {
    out.push(`${what} must be ${allowZero ? 'a number of zero or more' : 'a positive number'}, or a list of them`);
    return [];
  }
  return list as number[];
}

function startOf(list: number[], start: unknown, what: string, out: string[]): number | undefined {
  if (start === undefined) return list[0];
  if (typeof start !== 'number' || !list.includes(start)) {
    out.push(`${what}: the starting value ${String(start)} is not one of the choices`);
    return undefined;
  }
  return start;
}

const near = (got: number, claimed: unknown, slack = 0) => typeof claimed === 'number' && Math.abs(got - claimed) <= Math.abs(got) * 0.005 + slack + 1e-9;

/** Problems with a `bucket` picture's settings, in plain words. An empty list means it is fine. */
export function checkBucket(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['farads', 'volts', 'startFarads', 'startVolts', 'hide', 'compare', 'expect'], out);
  if (config.compare !== undefined) {
    const rows = config.compare as { id?: unknown; label?: unknown; farads?: unknown; volts?: unknown }[];
    if (!Array.isArray(rows) || rows.length < 2 || rows.length > 3) return [...out, '"compare" needs two or three buckets'];
    if (new Set(rows.map((r) => r.id)).size !== rows.length) out.push('two buckets share an id');
    const claimed = (config.expect ?? {}) as Record<string, unknown>;
    for (const row of rows) {
      if (typeof row.id !== 'string' || typeof row.label !== 'string') out.push('every bucket needs an id and a label');
      if (typeof row.farads !== 'number' || row.farads <= 0 || typeof row.volts !== 'number' || row.volts < 0) {
        out.push(`bucket "${String(row.id)}" needs a positive "farads" (in microfarads) and a "volts" of zero or more`);
        continue;
      }
      const got = charge(row.farads, row.volts);
      if (config.expect !== undefined && !near(got, claimed[String(row.id)])) out.push(`bucket "${String(row.id)}" holds ${got} µC, but the lesson expects ${String(claimed[String(row.id)])}`);
    }
    return out;
  }
  const farads = numbers(config.farads, '"farads" (in microfarads)', out);
  const volts = numbers(config.volts, '"volts"', out);
  const f = startOf(farads, config.startFarads, 'farads', out);
  const v = startOf(volts, config.startVolts, 'volts', out);
  if (config.expect !== undefined && f !== undefined && v !== undefined && !near(charge(f, v), config.expect)) out.push(`the bucket starts with ${charge(f, v)} µC, but the lesson expects ${String(config.expect)}`);
  return out;
}

/** Problems with a `capsum` picture's settings. */
export function checkCapSum(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['values', 'mode', 'fixed', 'sliders', 'choices', 'hide', 'expect'], out);
  const values = numbers(config.values, '"values" (in microfarads)', out);
  if (!Array.isArray(config.values) || values.length < 2 || values.length > 3) out.push('"values" must list two or three capacitors');
  const mode = (config.mode ?? 'parallel') as string;
  if (mode !== 'parallel' && mode !== 'series') out.push('"mode" must be parallel or series');
  if (config.sliders === true) {
    const choices = numbers(config.choices, '"choices" (in microfarads)', out);
    if (!Array.isArray(config.choices) || choices.length < 2) out.push('with "sliders: true", "choices" must list at least two values');
    for (const v of values) if (choices.length && !choices.includes(v)) out.push(`the starting value ${v} is not one of the choices`);
  } else if (config.choices !== undefined) out.push('"choices" is only used with "sliders: true"');
  if (config.expect !== undefined && values.length >= 2 && (mode === 'parallel' || mode === 'series')) {
    const got = capTotal(mode, values);
    if (!near(got, config.expect, 0.006)) out.push(`the total is ${Number(got.toFixed(2))} µF in ${mode}, but the lesson expects ${String(config.expect)}`);
  }
  return out;
}

/** Problems with a `ripple` picture's settings. */
export function checkRipple(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['peak', 'period', 'load', 'caps', 'startCap', 'hide', 'still', 'expect'], out);
  for (const key of ['peak', 'period', 'load']) if (config[key] !== undefined && (typeof config[key] !== 'number' || (config[key] as number) <= 0)) out.push(`"${key}" must be a positive number`);
  if (config.caps === undefined) out.push('"caps" must list the capacitor sizes in microfarads (0 for no capacitor)');
  const caps = config.caps === undefined ? [] : numbers(config.caps, '"caps" (in microfarads)', out, true);
  const cap = caps.length ? startOf(caps, config.startCap, 'caps', out) : undefined;
  if (config.expect !== undefined && cap !== undefined && out.length === 0) {
    const claimed = config.expect as { lowest?: unknown; ripple?: unknown };
    const got = rippleOf((config.peak as number | undefined) ?? 12, (config.period as number | undefined) ?? 10, (config.load as number | undefined) ?? 100, cap);
    if (!near(got.lowest, claimed.lowest, 0.051)) out.push(`the voltage falls to ${got.lowest} V, but the lesson expects ${String(claimed.lowest)}`);
    if (!near(got.ripple, claimed.ripple, 0.051)) out.push(`the ripple is ${got.ripple} V, but the lesson expects ${String(claimed.ripple)}`);
  }
  return out;
}

/** Every event these three pictures can send. */
export const CAPS_EVENTS: RegExp[] = [/^slide$/, /^cv-\d+(\.\d+)?-\d+(\.\d+)?$/, /^charge-\d+(\.\d+)?$/, /^mode-(series|parallel)$/, /^total-\d+(\.\d+)?$/, /^cap-\d+(\.\d+)?$/, /^ripple-\d+(\.\d+)?$/, /^smooth$/];
