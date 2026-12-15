/**
 * The sums behind Chapter 9's op-amp and sensor pictures.
 *
 * The op-amp is modeled the simple way the lessons teach it:
 *   - With no feedback, output = open-loop gain (default 100,000) × (V+ − V−), stopped at the output limits.
 *   - With negative feedback, the output is the ideal formula (follower: 1; non-inverting: 1 + Rf/Rg;
 *     inverting: −Rf/Rin), stopped at the output limits. The tiny difference left between the inputs
 *     is shown as output ÷ open-loop gain, to make the point that it is not quite zero.
 *   - No current flows into the inputs.
 *   - Output limits: ideal parts reach the rails. With real limits the output stops `margin` volts short
 *     of each rail (default 1.5 V; 0 for a "rail-to-rail" part).
 *   - Input range (real limits only): from the low rail up to 1.5 V below the high rail unless set.
 *     An input outside it breaks the rules: this picture then sends the output to the wrong end of its
 *     range (real parts vary; some stick, some flip).
 *
 * Sensors: a light-dependent resistor (LDR) or an NTC thermistor in a divider with a fixed resistor,
 * from simple rounded tables (see LDR_LEVELS and NTC_TABLE), joined between the table's points
 * by straight lines on a log scale of resistance.
 */
import { plain } from './power';

// ---------- The op-amp ----------

export const OPEN_GAIN = 100_000;
/** How far short of each rail a typical older op-amp's output stops. */
export const REAL_MARGIN = 1.5;

export interface OpAmpLimits {
  /** The supply rails, low and high. A single supply has low = 0. */
  low: number;
  high: number;
  /** How far short of each rail the output stops. 0 for an ideal or rail-to-rail part. */
  margin: number;
  /** The range the inputs must stay inside, or null for no limit. */
  inputRange: [number, number] | null;
  /** Open-loop gain. */
  gain: number;
}

export const IDEAL: OpAmpLimits = { low: -9, high: 9, margin: 0, inputRange: null, gain: OPEN_GAIN };

export type OutState = 'high' | 'low' | 'mid';

export interface AmpResult {
  plus: number;
  minus: number;
  /** V+ − V−. */
  diff: number;
  /** The gain the circuit applies to its input (open: the open-loop gain). */
  gain: number;
  /** What the output would be with no limits. */
  wanted: number;
  out: number;
  /** True when the output has been stopped at one of its limits. */
  clipped: boolean;
  /** True when an input is outside the input range, so the output is wrong. */
  outOfRange: boolean;
  /** Which end of its range the output sits at. */
  state: OutState;
}

const SLACK = 1e-9;
const round = (n: number, d = 6) => Number(n.toFixed(d));

/** The lowest and highest voltage the output can reach. */
export function outputRange(l: OpAmpLimits): [number, number] {
  return [l.low + l.margin, l.high - l.margin];
}

export function clampOut(wanted: number, l: OpAmpLimits): { out: number; clipped: boolean } {
  const [lo, hi] = outputRange(l);
  if (wanted > hi + SLACK) return { out: hi, clipped: true };
  if (wanted < lo - SLACK) return { out: lo, clipped: true };
  return { out: round(wanted), clipped: false };
}

/** True when every voltage is inside the input range (always true with no range set). */
export function inputsInRange(volts: number[], l: OpAmpLimits): boolean {
  if (!l.inputRange) return true;
  const [lo, hi] = l.inputRange;
  return volts.every((v) => v >= lo - SLACK && v <= hi + SLACK);
}

/** The wrong output an op-amp gives with an input out of range: the opposite end from where it should be. */
export function wrongOutput(right: number, l: OpAmpLimits): number {
  const [lo, hi] = outputRange(l);
  return right >= (lo + hi) / 2 ? lo : hi;
}

function stateOf(out: number, l: OpAmpLimits): OutState {
  const [lo, hi] = outputRange(l);
  if (out >= hi - SLACK) return 'high';
  if (out <= lo + SLACK) return 'low';
  return 'mid';
}

function finish(plus: number, minus: number, diff: number, gain: number, wanted: number, l: OpAmpLimits, checked: number[]): AmpResult {
  const { out: right, clipped } = clampOut(wanted, l);
  const outOfRange = !inputsInRange(checked, l);
  const out = outOfRange ? wrongOutput(right, l) : right;
  return { plus, minus, diff, gain, wanted: round(wanted), out, clipped, outOfRange, state: stateOf(out, l) };
}

/** No feedback: the comparator. Output = gain × (V+ − V−), stopped at the limits. */
export function openLoop(plus: number, minus: number, l: OpAmpLimits): AmpResult {
  const diff = round(plus - minus, 9);
  return finish(plus, minus, diff, l.gain, l.gain * diff, l, [plus, minus]);
}

/** Closed loop: V− is fed from the output, so the tiny leftover difference is output ÷ open-loop gain. */
function closed(plus: number, gain: number, wanted: number, minusOf: (out: number) => number, l: OpAmpLimits, checked: number[]): AmpResult {
  const r = finish(plus, 0, 0, gain, wanted, l, checked);
  if (r.clipped || r.outOfRange) {
    // The output could not get where it needed to: the inputs no longer match.
    const minus = round(minusOf(r.out));
    return { ...r, minus, diff: round(plus - minus) };
  }
  const diff = r.out / l.gain;
  return { ...r, minus: round(plus - diff, 9), diff };
}

/** The voltage follower: output wired straight back to −, gain 1. */
export function follower(input: number, l: OpAmpLimits): AmpResult {
  return closed(input, 1, input, (out) => out, l, [input]);
}

/** The non-inverting amplifier: gain = 1 + Rf/Rg. V− sits on the divider Rf over Rg. */
export function nonInverting(input: number, rf: number, rg: number, l: OpAmpLimits): AmpResult {
  const gain = 1 + rf / rg;
  return closed(input, gain, input * gain, (out) => (out * rg) / (rf + rg), l, [input]);
}

/** The inverting amplifier: gain = −Rf/Rin, + input to 0 V, so − is held at 0 V (a virtual ground). */
export function inverting(input: number, rin: number, rf: number, l: OpAmpLimits): AmpResult {
  const gain = -rf / rin;
  return closed(0, gain, input * gain, (out) => input + ((out - input) * rin) / (rin + rf), l, [0]);
}

// ---------- The buffer and the loaded divider ----------

export function parallel(a: number, b: number): number {
  return (a * b) / (a + b);
}

export function dividerVolts(supply: number, top: number, bottom: number): number {
  return (supply * bottom) / (top + bottom);
}

export interface DividerSpec {
  supply: number;
  top: number;
  bottom: number;
  load: number;
}

export interface LoadedDivider {
  /** The voltage at the divider's middle point. */
  divider: number;
  /** The voltage across the load. */
  load: number;
  /** The current through the load, in mA. */
  loadMilliamps: number;
  /** The current the divider's middle point gives up, in mA (the op-amp input takes about none). */
  fromDividerMilliamps: number;
}

/**
 * The divider from lesson 3.3.4 with a load on it. Without the buffer the load sits in parallel with
 * the bottom resistor. With the buffer the op-amp's input takes no current, so the divider is unloaded,
 * and the op-amp's output (a copy of the divider voltage, within its limits) feeds the load.
 */
export function loadedDivider(d: DividerSpec, buffered: boolean, l: OpAmpLimits): LoadedDivider {
  if (!buffered) {
    const v = dividerVolts(d.supply, d.top, parallel(d.bottom, d.load));
    return { divider: round(v), load: round(v), loadMilliamps: round((v / d.load) * 1000), fromDividerMilliamps: round((v / d.load) * 1000) };
  }
  const v = dividerVolts(d.supply, d.top, d.bottom);
  const out = follower(v, l).out;
  return { divider: round(v), load: out, loadMilliamps: round((out / d.load) * 1000), fromDividerMilliamps: 0 };
}

// ---------- The feedback loop, one step at a time ----------

export type LoopFocus = 'rest' | 'input' | 'diff' | 'out' | 'back' | 'shrink' | 'settled';

export interface LoopStep {
  focus: LoopFocus;
  title: string;
  says: string;
  plus: number;
  minus: number;
  diff: number;
  out: number;
}

/**
 * A slowed-down story of negative feedback, for an input that jumps from 0 V to `input`.
 * `back` is the fraction of the output fed back to − (1 for a follower, Rg/(Rf+Rg) otherwise).
 * The in-between outputs (60% and then 95% of the final value) are illustrative: the real loop
 * settles in millionths of a second.
 */
export function feedbackSteps(input: number, back: number, l: OpAmpLimits): LoopStep[] {
  const final = round(input / back);
  const first = round(final * 0.6, 2);
  const second = round(final * 0.95, 2);
  const step = (focus: LoopFocus, title: string, says: string, plus: number, minus: number, out: number): LoopStep => ({ focus, title, says, plus, minus: round(minus), diff: round(plus - minus), out });
  const v = (n: number) => `${plain(n)} V`;
  const fed = back === 1 ? 'The output is wired back to the − input' : `A fraction of the output (${plain(back * 100, 1)}%) is fed back to the − input`;
  const settledDiff = final / l.gain;
  return [
    step('rest', 'At rest', 'Both inputs are at 0 V, and so is the output. Nothing to correct.', 0, 0, 0),
    step('input', 'The input rises', `The + input jumps to ${v(input)}. The output has not moved yet, so the − input is still at 0 V.`, input, 0, 0),
    step('diff', 'A difference appears', `+ is now ${v(input)} higher than −. The op-amp multiplies that difference by ${plain(l.gain)}, so it pushes its output up hard.`, input, 0, 0),
    step('out', 'The output rises', `The output climbs. Here it has reached ${v(first)}.`, input, 0, first),
    step('back', 'It is fed back', `${fed}, so the − input rises too: now ${v(first * back)}.`, input, first * back, first),
    step('shrink', 'The difference shrinks', `The difference is down to ${v(input - first * back)}, so the push is gentler. The output creeps on to ${v(second)}, and − follows to ${v(second * back)}.`, input, second * back, second),
    {
      focus: 'settled',
      title: 'It settles',
      says: `The output stops at ${v(final)}, where the − input matches the + input. The difference left over is tiny: about ${formatTiny(settledDiff)}.`,
      plus: input,
      minus: round(input - settledDiff, 9),
      diff: settledDiff,
      out: final,
    },
  ];
}

// ---------- Formatting ----------

/** "−4.5 V", "0 V": a voltage with up to two decimals and a true minus sign. */
export function formatSigned(volts: number, decimals = 2): string {
  const n = Number(volts.toFixed(decimals));
  return `${n < 0 ? '−' : ''}${plain(Math.abs(n), decimals)} V`;
}

/** A small voltage in the unit that reads best: "0.5 V", "3 mV", "40 µV". */
export function formatTiny(volts: number): string {
  const a = Math.abs(volts);
  const sign = volts < 0 ? '−' : '';
  if (a === 0) return '0 V';
  if (a >= 0.1) return `${sign}${plain(a, 3)} V`;
  if (a >= 0.0001) return `${sign}${plain(a * 1000, 3)} mV`;
  return `${sign}${plain(a * 1e6, 2)} µV`;
}

// ---------- Sensors ----------

export type SensorKind = 'ldr' | 'ntc';
export type SensorPosition = 'top' | 'bottom';

/** A light-dependent resistor: rounded, typical values. Light is a 0 to 100 scale for the slider. */
export const LDR_LEVELS = [
  { name: 'dark', light: 0, ohms: 100_000 },
  { name: 'dim', light: 25, ohms: 20_000 },
  { name: 'room', light: 50, ohms: 5_000 },
  { name: 'bright', light: 75, ohms: 1_000 },
  { name: 'sun', light: 100, ohms: 200 },
] as const;

/** A 10 kΩ NTC thermistor: rounded values, 10 kΩ at 25 °C, falling as it warms. */
export const NTC_TABLE = [
  { celsius: 0, ohms: 33_000 },
  { celsius: 10, ohms: 20_000 },
  { celsius: 25, ohms: 10_000 },
  { celsius: 40, ohms: 5_000 },
  { celsius: 60, ohms: 2_500 },
  { celsius: 80, ohms: 1_200 },
] as const;

export const LDR_NAMES: string[] = LDR_LEVELS.map((l) => l.name);
export const NTC_TEMPS: number[] = NTC_TABLE.map((t) => t.celsius);

/** Between two table points, resistance changes by the same factor for each equal step (a straight line on a log scale). */
function between(points: readonly { x: number; ohms: number }[], x: number): number {
  if (x <= points[0].x) return points[0].ohms;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (x <= b.x) return a.ohms * Math.pow(b.ohms / a.ohms, (x - a.x) / (b.x - a.x));
  }
  return points[points.length - 1].ohms;
}

/** An LDR's resistance at a light level from 0 (dark) to 100 (sun). */
export function ldrOhms(light: number): number {
  return between(LDR_LEVELS.map((l) => ({ x: l.light, ohms: l.ohms })), light);
}

/** A thermistor's resistance at a temperature in °C. */
export function ntcOhms(celsius: number): number {
  return between(NTC_TABLE.map((t) => ({ x: t.celsius, ohms: t.ohms })), celsius);
}

/** The light number for a named LDR level, or the temperature itself for a thermistor. */
export function levelX(kind: SensorKind, level: string | number): number {
  if (kind === 'ntc') return Number(level);
  return LDR_LEVELS.find((l) => l.name === level)?.light ?? 50;
}

export function sensorOhms(kind: SensorKind, level: string | number): number {
  return kind === 'ldr' ? ldrOhms(levelX('ldr', level)) : ntcOhms(Number(level));
}

/** The divider's middle point. `top`: the sensor is above the fixed resistor; `bottom`: below it. */
export function sensorVolts(supply: number, sensor: number, fixed: number, position: SensorPosition): number {
  return position === 'top' ? dividerVolts(supply, sensor, fixed) : dividerVolts(supply, fixed, sensor);
}

/** The switching points: on above `on`, off below `off`, keep the last state in between. */
export function switchPoints(threshold: number, hyst: number): { on: number; off: number } {
  return { on: round(threshold + hyst / 2), off: round(threshold - hyst / 2) };
}

/** One step of the comparator with hysteresis (hyst 0: a single threshold). */
export function nextLed(volts: number, wasOn: boolean, points: { on: number; off: number }): boolean {
  if (volts > points.on + SLACK) return true;
  if (volts < points.off - SLACK) return false;
  return wasOn;
}

/** How many samples the slow drift has, and how big the flicker on top of it is (volts, each way). */
export const DRIFT_SAMPLES = 60;
export const DRIFT_SPAN = 0.7;
export const NOISE = 0.2;

/**
 * The sensor voltage creeping slowly through the threshold, from DRIFT_SPAN below it to DRIFT_SPAN above,
 * with a small, fixed, random-looking wobble (passing clouds, leaves) of up to NOISE either way.
 * The same every time, so lessons can quote the counts.
 */
export function driftSequence(threshold: number): number[] {
  let seed = 7;
  const out: number[] = [];
  for (let i = 0; i < DRIFT_SAMPLES; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const wobble = (seed / 2147483648) * 2 - 1;
    const drift = -DRIFT_SPAN + (2 * DRIFT_SPAN * i) / (DRIFT_SAMPLES - 1);
    out.push(round(threshold + drift + NOISE * wobble, 4));
  }
  return out;
}

/** The LED's state at each sample, starting off, and how many times it changed. */
export function runLed(sequence: number[], points: { on: number; off: number }): { states: boolean[]; flips: number } {
  const states: boolean[] = [];
  let on = false;
  let flips = 0;
  for (const v of sequence) {
    const next = nextLed(v, on, points);
    if (next !== on) flips++;
    on = next;
    states.push(on);
  }
  return { states, flips };
}

export function flipsFor(threshold: number, hyst: number): number {
  return runLed(driftSequence(threshold), switchPoints(threshold, hyst)).flips;
}

/** The most current the comparator's output can give, and what a lamp wired straight to it would want (direct: true). */
export const COMPARATOR_MILLIAMPS = 20;
export const LAMP_OHMS = 30;

// ---------- Checking a lesson's picture ----------

type Config = Record<string, unknown>;

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol + 1e-9;

function unknownFields(config: Config, allowed: string[], out: string[], what = 'this picture') {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting ${what} understands`);
}

function flags(config: Config, names: string[], out: string[]) {
  for (const name of names) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
}

/** A number, or a list of numbers lowest first. Returns the choices ([] when missing or wrong). */
function choices(value: unknown, name: string, out: string[], positive = false): number[] {
  if (value === undefined) return [];
  const list = Array.isArray(value) ? value : [value];
  if (list.length === 0 || !list.every(isNumber)) {
    out.push(`"${name}" must be a number or a list of numbers`);
    return [];
  }
  if (positive && list.some((n) => (n as number) <= 0)) out.push(`"${name}" must be more than zero`);
  if (list.some((n, i) => i > 0 && (n as number) <= (list[i - 1] as number))) out.push(`"${name}" must go from lowest to highest, with no repeats`);
  return list as number[];
}

export const OPAMP_MODES = ['open', 'follower', 'noninverting', 'inverting', 'steps'] as const;
export type OpAmpMode = (typeof OPAMP_MODES)[number];
export const READOUTS = ['input', 'plus', 'minus', 'diff', 'out', 'gain', 'current'] as const;
export type Readout = (typeof READOUTS)[number];

const DEFAULT_READOUTS: Record<OpAmpMode, Readout[]> = {
  open: ['plus', 'minus', 'diff', 'out'],
  follower: ['plus', 'out'],
  noninverting: ['plus', 'minus', 'out', 'gain'],
  inverting: ['input', 'minus', 'out', 'gain'],
  steps: [],
};

const OPAMP_FIELDS = ['mode', 'rails', 'plus', 'minus', 'inputs', 'rf', 'rg', 'rin', 'gain', 'margin', 'limits', 'inputRange', 'names', 'tap', 'led', 'divider', 'buffer', 'show', 'hide', 'still', 'start', 'expect'];
const SETTING_KEYS = ['plus', 'minus', 'input', 'rf', 'rg', 'rin'] as const;
type SettingKey = (typeof SETTING_KEYS)[number];

export interface OpAmpSetup {
  mode: OpAmpMode;
  limits: OpAmpLimits;
  /** The slider choices for each setting (a single value is a one-item list). */
  lists: Record<SettingKey, number[]>;
  /** Where each setting starts. */
  start: Record<SettingKey, number>;
  divider: DividerSpec | null;
  buffer: boolean;
  readouts: Readout[];
  hideAll: boolean;
}

function listOf(v: unknown): number[] {
  if (isNumber(v)) return [v];
  return Array.isArray(v) ? (v.filter(isNumber) as number[]) : [];
}

/** A picture's settings, read with defaults filled in. */
export function opAmpSetup(config: Config = {}): OpAmpSetup {
  const mode = (OPAMP_MODES as readonly string[]).includes(config.mode as string) ? (config.mode as OpAmpMode) : 'open';
  const rails = Array.isArray(config.rails) && config.rails.length === 2 && config.rails.every(isNumber) ? (config.rails as [number, number]) : [-9, 9];
  const real = config.limits === true;
  const margin = isNumber(config.margin) ? config.margin : real ? REAL_MARGIN : 0;
  const range = Array.isArray(config.inputRange) && config.inputRange.length === 2 && config.inputRange.every(isNumber) ? (config.inputRange as [number, number]) : real ? ([rails[0], rails[1] - REAL_MARGIN] as [number, number]) : null;
  const limits: OpAmpLimits = { low: rails[0], high: rails[1], margin, inputRange: range, gain: isNumber(config.gain) ? config.gain : OPEN_GAIN };
  const lists: Record<SettingKey, number[]> = {
    plus: listOf(config.plus),
    minus: listOf(config.minus),
    input: listOf(config.inputs),
    rf: listOf(config.rf),
    rg: listOf(config.rg),
    rin: listOf(config.rin),
  };
  if (mode === 'steps' && lists.input.length === 0) lists.input = [2];
  const begin = (config.start ?? {}) as Record<string, unknown>;
  const start = {} as Record<SettingKey, number>;
  for (const key of SETTING_KEYS) start[key] = isNumber(begin[key]) && lists[key].includes(begin[key] as number) ? (begin[key] as number) : (lists[key][0] ?? 0);
  const d = config.divider as Record<string, unknown> | undefined;
  const divider = mode === 'follower' && d && typeof d === 'object' ? { supply: isNumber(d.supply) ? d.supply : 9, top: Number(d.top) || 1000, bottom: Number(d.bottom) || 1000, load: Number(d.load) || 1000 } : null;
  let readouts: Readout[] = Array.isArray(config.show) ? (config.show as Readout[]).filter((r) => (READOUTS as readonly string[]).includes(r)) : [...DEFAULT_READOUTS[mode]];
  if (!Array.isArray(config.show) && divider) readouts = ['current'];
  const hideAll = config.hide === true;
  if (Array.isArray(config.hide)) readouts = readouts.filter((r) => !(config.hide as string[]).includes(r));
  return { mode, limits, lists, start, divider, buffer: config.buffer === true, readouts: hideAll ? [] : readouts, hideAll };
}

export type OpAmpValues = Record<SettingKey, number>;

/** What the op-amp does with these settings. */
export function solveOpAmp(setup: OpAmpSetup, v: OpAmpValues, buffered = setup.buffer): AmpResult {
  const l = setup.limits;
  switch (setup.mode) {
    case 'open':
      return openLoop(v.plus, v.minus, l);
    case 'follower':
      return follower(setup.divider ? dividerVolts(setup.divider.supply, setup.divider.top, buffered ? setup.divider.bottom : parallel(setup.divider.bottom, setup.divider.load)) : v.input, l);
    case 'noninverting':
      return nonInverting(v.input, v.rf, v.rg, l);
    case 'inverting':
      return inverting(v.input, v.rin, v.rf, l);
    case 'steps': {
      const back = setup.lists.rf.length > 0 ? v.rg / (v.rf + v.rg) : 1;
      return follower(v.input / back, l);
    }
  }
}

/** The fraction of the output fed back to − in steps mode. */
export function stepsBack(setup: OpAmpSetup): number {
  return setup.lists.rf.length > 0 ? setup.start.rg / (setup.start.rf + setup.start.rg) : 1;
}

/** Problems with an `opamp` picture's settings, in plain words. An empty list means it is fine. */
export function checkOpAmp(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, OPAMP_FIELDS, out);
  flags(config, ['limits', 'names', 'tap', 'led', 'buffer', 'still'], out);
  const mode = config.mode ?? 'open';
  if (!(OPAMP_MODES as readonly string[]).includes(mode as string)) return [...out, `"mode" must be one of ${OPAMP_MODES.join(', ')}`];

  let low = -9;
  let high = 9;
  if (config.rails !== undefined) {
    const r = config.rails;
    if (!Array.isArray(r) || r.length !== 2 || !r.every(isNumber) || r[0] >= r[1] || r[1] <= 0 || r[0] > 0) out.push('"rails" must be [low, high] supply voltages, such as [-9, 9] or [0, 9]');
    else [low, high] = r as [number, number];
  }
  const margin = config.margin;
  if (margin !== undefined && (!isNumber(margin) || margin < 0 || margin * 2 >= high - low)) out.push('"margin" must be zero or more, and leave the output some room between the rails');
  if (config.gain !== undefined && (!isNumber(config.gain) || config.gain < 100)) out.push('"gain" (the open-loop gain) must be a number of 100 or more');
  if (config.inputRange !== undefined) {
    const r = config.inputRange;
    if (config.limits !== true) out.push('"inputRange" needs limits: true');
    if (!Array.isArray(r) || r.length !== 2 || !r.every(isNumber) || r[0] >= r[1] || r[0] < low || r[1] > high) out.push('"inputRange" must be [lowest, highest] input voltages, inside the rails');
  }

  const plus = choices(config.plus, 'plus', out);
  const minus = choices(config.minus, 'minus', out);
  const inputs = choices(config.inputs, 'inputs', out);
  const rf = choices(config.rf, 'rf', out, true);
  const rg = choices(config.rg, 'rg', out, true);
  const rin = choices(config.rin, 'rin', out, true);
  for (const [name, list] of [['plus', plus], ['minus', minus], ['inputs', inputs]] as const) if (list.some((v) => v < low || v > high)) out.push(`"${name}" must stay between the rails (${low} V to ${high} V)`);

  const only = (keys: string[], why: string) => {
    for (const key of keys) if (config[key] !== undefined) out.push(`"${key}" ${why}`);
  };
  if (mode !== 'open') only(['plus', 'minus', 'led'], 'only applies with mode: open');
  if (mode !== 'follower') only(['divider', 'buffer'], 'only applies with mode: follower');
  if (mode === 'open') {
    only(['inputs', 'rf', 'rg', 'rin'], 'does not apply with mode: open (use plus and minus)');
    if (plus.length === 0 || minus.length === 0) out.push('mode: open needs "plus" and "minus": a voltage or a list for each input');
  }
  if (mode === 'follower') {
    only(['rf', 'rg', 'rin'], 'does not apply to a follower: its output is wired straight back');
    if (config.divider !== undefined) {
      only(['inputs'], 'does not apply with a divider: the divider feeds the + input');
      const d = config.divider as Record<string, unknown>;
      if (!d || typeof d !== 'object' || Array.isArray(d)) out.push('"divider" must be { top, bottom, load } in ohms, with an optional supply');
      else {
        unknownFields(d, ['top', 'bottom', 'load', 'supply'], out, 'the divider');
        for (const key of ['top', 'bottom', 'load']) if (!isNumber(d[key]) || (d[key] as number) <= 0) out.push(`the divider's "${key}" must be a resistance in ohms`);
        if (d.supply !== undefined && (!isNumber(d.supply) || d.supply <= 0 || d.supply > high)) out.push(`the divider's "supply" must be a positive voltage no higher than the top rail (${high} V)`);
      }
    } else {
      if (config.buffer !== undefined) out.push('"buffer" needs a "divider"');
      if (inputs.length === 0) out.push('a follower needs "inputs" (a voltage or a list), or a "divider" to feed it');
    }
  }
  if (mode === 'noninverting') {
    only(['rin'], 'does not apply to a non-inverting amplifier (use rf and rg)');
    if (inputs.length === 0 || rf.length === 0 || rg.length === 0) out.push('a non-inverting amplifier needs "inputs", "rf" and "rg"');
  }
  if (mode === 'inverting') {
    only(['rg'], 'does not apply to an inverting amplifier (use rin and rf)');
    if (inputs.length === 0 || rf.length === 0 || rin.length === 0) out.push('an inverting amplifier needs "inputs", "rin" and "rf"');
  }
  if (mode === 'steps') {
    only(['rin', 'show', 'start', 'limits', 'margin', 'inputRange', 'tap'], 'does not apply with mode: steps');
    if (inputs.length > 1 || rf.length > 1 || rg.length > 1) out.push('mode: steps takes single values for "inputs", "rf" and "rg", not lists');
    if ((rf.length > 0) !== (rg.length > 0)) out.push('mode: steps needs both "rf" and "rg", or neither (a follower)');
    if (inputs.length === 1 && inputs[0] <= 0) out.push('mode: steps needs a positive input, so the output rises');
  }
  if (config.tap === true && config.still === true) out.push('"tap" and "still" contradict each other: still leaves out every control');

  if (config.show !== undefined) {
    if (!Array.isArray(config.show) || !config.show.every((r) => (READOUTS as readonly string[]).includes(r as string))) out.push(`"show" must be a list from: ${READOUTS.join(', ')}`);
  }
  if (config.hide !== undefined && config.hide !== true && config.hide !== false) {
    if (!Array.isArray(config.hide) || !config.hide.every((r) => (READOUTS as readonly string[]).includes(r as string))) out.push(`"hide" must be true (no readouts or answers) or a list from: ${READOUTS.join(', ')}`);
  }

  const lists: Record<string, number[]> = { plus, minus, input: inputs, rf, rg, rin };
  if (config.start !== undefined) {
    const s = config.start as Record<string, unknown>;
    if (!s || typeof s !== 'object' || Array.isArray(s)) out.push('"start" must be { setting: value }, such as { input: 1 }');
    else
      for (const [key, value] of Object.entries(s)) {
        if (!(SETTING_KEYS as readonly string[]).includes(key)) out.push(`"start" names "${key}", which is not one of: ${SETTING_KEYS.join(', ')}`);
        else if (!lists[key].includes(value as number)) out.push(`the starting ${key} ${String(value)} is not one of the choices`);
      }
  }
  if (out.length > 0) return out;

  const setup = opAmpSetup(config);
  if (mode === 'steps') {
    const r = follower(setup.start.input / stepsBack(setup), setup.limits);
    if (r.clipped) out.push(`the step-through would need an output of ${plain(r.wanted)} V, beyond what the rails allow: choose a smaller input or gain`);
  }

  if (config.expect !== undefined) {
    const list = Array.isArray(config.expect) ? config.expect : [config.expect];
    for (const raw of list as Record<string, unknown>[]) {
      if (!raw || typeof raw !== 'object') {
        out.push('each "expect" entry must be { settings..., out, gain, ... }');
        continue;
      }
      unknownFields(raw, [...SETTING_KEYS, 'buffer', 'out', 'gain', 'diff', 'vminus', 'divider', 'load', 'clipped'], out, '"expect"');
      const values = { ...setup.start };
      let ok = true;
      for (const key of SETTING_KEYS) {
        if (raw[key] === undefined) continue;
        if (!lists[key].includes(raw[key] as number)) {
          out.push(`"expect" sets ${key} to ${String(raw[key])}, which is not one of the choices`);
          ok = false;
        } else values[key] = raw[key] as number;
      }
      if (raw.buffer !== undefined && (!setup.divider || typeof raw.buffer !== 'boolean')) {
        out.push('"expect.buffer" must be true or false, and needs a divider');
        ok = false;
      }
      if (!ok) continue;
      const buffered = raw.buffer === undefined ? setup.buffer : raw.buffer === true;
      const r = solveOpAmp(setup, values, buffered);
      const where = SETTING_KEYS.filter((k) => raw[k] !== undefined).map((k) => `${k} ${plain(values[k])}`).join(', ');
      const at = where ? ` with ${where}` : '';
      const claim = (name: string, got: number, tol: number, show: (n: number) => string) => {
        if (raw[name] === undefined) return;
        if (!isNumber(raw[name]) || !near(got, raw[name] as number, tol)) out.push(`${name}${at} is ${show(got)}, but the lesson expects ${String(raw[name])}`);
      };
      claim('out', r.out, 0.005, (n) => formatSigned(n));
      claim('gain', r.gain, 0.005, (n) => plain(n, 2));
      claim('diff', r.diff, Math.max(1e-6, Math.abs(r.diff) * 0.005), formatTiny);
      claim('vminus', r.minus, 0.005, (n) => formatSigned(n));
      if (raw.divider !== undefined || raw.load !== undefined) {
        if (!setup.divider) out.push('"expect.divider" and "expect.load" need a divider');
        else {
          const d = loadedDivider(setup.divider, buffered, setup.limits);
          claim('divider', d.divider, 0.005, (n) => formatSigned(n));
          claim('load', d.load, 0.005, (n) => formatSigned(n));
        }
      }
      if (raw.clipped !== undefined && raw.clipped !== r.clipped) out.push(`the output${at} is ${r.clipped ? '' : 'not '}clipped, but the lesson expects clipped: ${String(raw.clipped)}`);
    }
  }
  return out;
}

const SENSOR_FIELDS = ['stage', 'sensor', 'fixedOhms', 'supply', 'position', 'levels', 'start', 'threshold', 'hyst', 'direct', 'hide', 'still', 'expect'];
export const SENSOR_STAGES = ['divider', 'switch', 'hysteresis'] as const;
export type SensorStage = (typeof SENSOR_STAGES)[number];
/** No hysteresis, a little, and enough: with the fixed drift these give 7, 5 and 1 LED changes. */
export const DEFAULT_HYST = [0, 0.1, 0.4];

export interface SensorSetup {
  stage: SensorStage;
  kind: SensorKind;
  fixed: number;
  supply: number;
  position: SensorPosition;
  levels: (string | number)[];
  start: string | number;
  threshold: number;
  hyst: number[];
  direct: boolean;
}

export function sensorSetup(config: Config = {}): SensorSetup {
  const stage = (SENSOR_STAGES as readonly string[]).includes(config.stage as string) ? (config.stage as SensorStage) : 'divider';
  const kind: SensorKind = config.sensor === 'ntc' ? 'ntc' : 'ldr';
  const supply = isNumber(config.supply) ? config.supply : 9;
  const all: (string | number)[] = kind === 'ldr' ? LDR_NAMES : NTC_TEMPS;
  const levels = Array.isArray(config.levels) && config.levels.length > 0 ? (config.levels as (string | number)[]) : all;
  const start = config.start !== undefined && levels.includes(config.start as string | number) ? (config.start as string | number) : levels[0];
  const hyst = config.hyst === undefined ? DEFAULT_HYST : listOf(config.hyst);
  return {
    stage,
    kind,
    fixed: isNumber(config.fixedOhms) ? config.fixedOhms : 10_000,
    supply,
    position: config.position === 'top' || config.position === 'bottom' ? config.position : stage === 'divider' ? 'top' : 'bottom',
    levels,
    start,
    threshold: isNumber(config.threshold) ? config.threshold : supply / 2,
    hyst: hyst.length > 0 ? hyst : DEFAULT_HYST,
    direct: config.direct === true,
  };
}

/** The sensor's resistance, the divider voltage and (switch stages) whether the LED is lit, at one level. */
export function sensorReading(s: SensorSetup, level: string | number): { sensorOhms: number; volts: number; high: boolean } {
  const ohms = sensorOhms(s.kind, level);
  const volts = sensorVolts(s.supply, ohms, s.fixed, s.position);
  return { sensorOhms: ohms, volts, high: volts > s.threshold };
}

/** Problems with a `sensor` picture's settings, in plain words. An empty list means it is fine. */
export function checkSensor(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, SENSOR_FIELDS, out);
  flags(config, ['direct', 'hide', 'still'], out);
  const stage = config.stage ?? 'divider';
  if (!(SENSOR_STAGES as readonly string[]).includes(stage as string)) return [...out, `"stage" must be one of ${SENSOR_STAGES.join(', ')}`];
  if (config.sensor !== undefined && config.sensor !== 'ldr' && config.sensor !== 'ntc') out.push('"sensor" must be ldr or ntc');
  const kind = config.sensor === 'ntc' ? 'ntc' : 'ldr';
  if (config.fixedOhms !== undefined && (!isNumber(config.fixedOhms) || config.fixedOhms <= 0)) out.push('"fixedOhms" must be a resistance in ohms');
  if (config.supply !== undefined && (!isNumber(config.supply) || config.supply <= 0 || config.supply > 30)) out.push('"supply" must be a battery-sized voltage');
  if (config.position !== undefined && config.position !== 'top' && config.position !== 'bottom') out.push('"position" must be top or bottom');
  const supply = isNumber(config.supply) ? config.supply : 9;

  const all: (string | number)[] = kind === 'ldr' ? LDR_NAMES : NTC_TEMPS;
  if (config.levels !== undefined) {
    const l = config.levels;
    if (stage === 'hysteresis') out.push('"levels" does not apply with stage: hysteresis: the light drifts by itself');
    else if (!Array.isArray(l) || l.length < 2 || !l.every((x) => all.includes(x as string | number))) out.push(kind === 'ldr' ? `"levels" must be a list of two or more of: ${LDR_NAMES.join(', ')}` : `"levels" must be a list of two or more temperatures from: ${NTC_TEMPS.join(', ')} (°C)`);
    else if (l.some((x, i) => i > 0 && all.indexOf(x as string | number) <= all.indexOf(l[i - 1] as string | number))) out.push(`"levels" must go in order (${kind === 'ldr' ? 'darkest' : 'coldest'} first), with no repeats`);
  }
  if (config.start !== undefined) {
    if (stage === 'hysteresis') out.push('"start" does not apply with stage: hysteresis');
    else {
      const levels = Array.isArray(config.levels) ? config.levels : all;
      if (!levels.includes(config.start as string | number)) out.push(`the starting level ${String(config.start)} is not one of the levels`);
    }
  }
  if (stage === 'divider') for (const key of ['threshold', 'hyst', 'direct']) if (config[key] !== undefined) out.push(`"${key}" does not apply with stage: divider`);
  if (stage === 'switch' && config.hyst !== undefined) out.push('"hyst" only applies with stage: hysteresis');
  if (stage === 'hysteresis' && config.direct !== undefined) out.push('"direct" only applies with stage: switch');
  if (config.threshold !== undefined && (!isNumber(config.threshold) || config.threshold <= 0 || config.threshold >= supply)) out.push(`"threshold" must be a voltage between 0 and the supply (${supply} V)`);
  const threshold = isNumber(config.threshold) ? config.threshold : supply / 2;
  if (stage === 'hysteresis') {
    const hyst = config.hyst === undefined ? DEFAULT_HYST : choices(config.hyst, 'hyst', out);
    if (hyst.some((h) => h < 0 || h > 1)) out.push('"hyst" values must be from 0 to 1 volt');
    if (threshold - DRIFT_SPAN - NOISE < 0 || threshold + DRIFT_SPAN + NOISE > supply) out.push(`the threshold must be at least ${plain(DRIFT_SPAN + NOISE)} V from 0 V and from the supply, so the drifting light fits`);
  }
  if (out.length > 0) return out;

  const setup = sensorSetup(config);
  if (config.expect !== undefined) {
    const list = Array.isArray(config.expect) ? config.expect : [config.expect];
    for (const raw of list as Record<string, unknown>[]) {
      if (!raw || typeof raw !== 'object') {
        out.push('each "expect" entry must be { level, sensorOhms?, volts?, led? }');
        continue;
      }
      if (stage === 'hysteresis') {
        unknownFields(raw, ['hyst', 'flips'], out, '"expect" with stage: hysteresis');
        if (!setup.hyst.includes(raw.hyst as number)) out.push(`"expect.hyst" ${String(raw.hyst)} is not one of the hysteresis choices`);
        else if (!isNumber(raw.flips)) out.push('"expect" with stage: hysteresis must be { hyst, flips }');
        else {
          const got = flipsFor(setup.threshold, raw.hyst as number);
          if (got !== raw.flips) out.push(`with hyst ${String(raw.hyst)} the LED changes ${got} times, but the lesson expects ${raw.flips}`);
        }
        continue;
      }
      unknownFields(raw, ['level', 'sensorOhms', 'volts', 'led'], out, '"expect"');
      if (!setup.levels.includes(raw.level as string | number)) {
        out.push(`"expect.level" ${String(raw.level)} is not one of the levels`);
        continue;
      }
      const r = sensorReading(setup, raw.level as string | number);
      if (raw.sensorOhms !== undefined && (!isNumber(raw.sensorOhms) || !near(r.sensorOhms, raw.sensorOhms, r.sensorOhms * 0.005))) out.push(`at ${String(raw.level)} the sensor is ${plain(r.sensorOhms)} Ω, but the lesson expects ${String(raw.sensorOhms)}`);
      if (raw.volts !== undefined && (!isNumber(raw.volts) || !near(r.volts, raw.volts, 0.005))) out.push(`at ${String(raw.level)} the divider gives ${plain(r.volts)} V, but the lesson expects ${String(raw.volts)}`);
      if (raw.led !== undefined) {
        if (stage !== 'switch') out.push('"expect.led" needs stage: switch');
        else if (raw.led !== r.high) out.push(`at ${String(raw.level)} the LED is ${r.high ? 'on' : 'off'}, but the lesson expects led: ${String(raw.led)}`);
      }
    }
  }
  return out;
}

const NUM = '-?\\d+(\\.\\d+)?';

/** Every event these two pictures can send. */
export const OPAMP_EVENTS: RegExp[] = [
  /^pin-(plus|minus|out|vpos|vneg)$/,
  /^out-(high|low|mid)$/,
  /^(slide|clipped|out-of-range|buffer-on|buffer-off|settled)$/,
  new RegExp(`^(plus|minus|in|rf|rg|rin)-${NUM}$`),
  /^step-\d+$/,
  /^level-(dark|dim|room|bright|sun|-?\d+)$/,
  /^led-(on|off)$/,
  /^stage-(sense|decide|drive)$/,
  /^(flicker|steady|play)$/,
  new RegExp(`^hyst-${NUM}$`),
];
