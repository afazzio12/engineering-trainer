/**
 * The sums behind the wave pictures of Chapters 8 and 9: charges in a DC and an AC loop,
 * one sine wave with its amplitude, period, frequency and RMS level, and a virtual
 * oscilloscope that draws several kinds of signal on a grid of divisions.
 *
 * Everything here is deliberately simple. Times on graphs are in milliseconds,
 * frequencies in hertz (cycles per second), voltages in volts.
 */

// ---------- DC and AC: charges in a loop ----------

export type Current = 'dc' | 'ac';

/** How fast the charges drift round the loop on DC, in drawing units per second. Real drift is far slower. */
export const DRIFT_SPEED = 24;
/** How far a charge swings back and forth on AC, in drawing units (the whole swing is twice this). */
export const JIGGLE = 9;
/** How many back-and-forth swings a second the AC picture shows. Real wall power does 50 or 60. */
export const JIGGLE_HZ = 0.8;
/** How long the learner watches each kind before `watched-dc` or `watched-ac` is sent. */
export const WATCH_SECONDS = 4;

/**
 * How far a charge has moved along the wire, in drawing units, `seconds` after the picture
 * started showing this kind of current. Negative means "the way the battery pushes".
 * DC: a steady drift, so it keeps going. AC: the push follows a sine, so the charge
 * swings out and comes back: its speed follows the voltage, its place never strays
 * more than 2 × JIGGLE from where it started.
 */
export function chargeShift(mode: Current, seconds: number): number {
  if (mode === 'dc') return -DRIFT_SPEED * seconds;
  return JIGGLE * (Math.cos(2 * Math.PI * JIGGLE_HZ * seconds) - 1);
}

/** The source's voltage as a fraction of its largest: always 1 for DC, a sine for AC. */
export function sourceLevel(mode: Current, seconds: number): number {
  return mode === 'dc' ? 1 : Math.sin(2 * Math.PI * JIGGLE_HZ * seconds);
}

// ---------- One sine wave ----------

/** The RMS value of a sine wave: its peak divided by √2 (about 0.707 × the peak). */
export function rmsOf(peak: number): number {
  return peak / Math.SQRT2;
}

/** One period, in milliseconds: T = 1 ÷ f, turned from seconds into milliseconds. */
export function periodMs(hertz: number): number {
  return 1000 / hertz;
}

/** The voltage of a sine wave `ms` milliseconds after it last rose through zero. */
export function sineAt(peak: number, hertz: number, ms: number): number {
  return peak * Math.sin((2 * Math.PI * hertz * ms) / 1000);
}

/** Numbers as the pictures print them and as events carry them: two decimal places at most. */
export function round2(n: number): number {
  return Number(n.toFixed(2));
}

export type SnapKind = 'peak' | 'rise';

export interface SnapPoint {
  /** Time along the axis, in milliseconds. */
  ms: number;
  /** A top of the wave, or a place where the wave rises through zero. */
  kind: SnapKind;
}

/** The places a tap can snap to: every peak and every upward zero crossing from 0 to `spanMs`. */
export function snapTargets(hertz: number, spanMs: number): SnapPoint[] {
  const T = periodMs(hertz);
  const out: SnapPoint[] = [];
  for (let k = 0; k * T <= spanMs + 1e-9; k++) {
    out.push({ ms: k * T, kind: 'rise' });
    if ((k + 0.25) * T <= spanMs + 1e-9) out.push({ ms: (k + 0.25) * T, kind: 'peak' });
  }
  return out;
}

/** How many cycles lie between two marked times. */
export function cyclesBetween(a: number, b: number, hertz: number): number {
  return Math.abs(a - b) / periodMs(hertz);
}

/** True when two marks are exactly one period apart. */
export function isOneCycle(a: number, b: number, hertz: number): boolean {
  return Math.abs(cyclesBetween(a, b, hertz) - 1) < 1e-6;
}

/** A tidy step for axis ticks: 1, 2 or 5 times a power of ten, giving about `count` steps over `range`. */
export function niceStep(range: number, count = 5): number {
  const raw = range / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 5, 10]) if (m * mag >= raw * (1 - 1e-9)) return m * mag;
  return 10 * mag;
}

/** The time axis when a lesson gives none: two cycles of the slowest wave. */
export function defaultSpan(frequencies: number[]): number {
  return round2(2 * periodMs(Math.min(...frequencies)));
}

// ---------- The oscilloscope ----------

export const SHAPES = ['sine', 'square', 'triangle', 'dc', 'halfwave', 'fullwave', 'smoothed', 'digital', 'noisy'] as const;
export type Shape = (typeof SHAPES)[number];

export interface Signal {
  shape: Shape;
  /**
   * sine, square, triangle, noisy: how far above and below `offset` it swings.
   * dc: its voltage. halfwave, fullwave, smoothed: the peak of the AC going in, before the diodes.
   * digital: how far the high level is above the low level.
   */
  peak: number;
  /** Cycles per second of the AC (or, for digital, how often the whole pattern repeats). Unused for dc. */
  frequency: number;
  /** Volts added to the whole signal. For digital this is the low level. */
  offset: number;
  /** halfwave, fullwave, smoothed: volts lost in the diodes (0.7 for one diode, 1.4 for a bridge). */
  drop: number;
  /** smoothed: how far the voltage sags between humps. */
  ripple: number;
  /** smoothed: a full-wave (bridge) or half-wave rectifier in front of the capacitor. */
  rectifier: 'full' | 'half';
  /** digital: the levels in one repeat, high (1) and low (0). */
  pattern: string;
  /** noisy: the most the noise adds or takes away. */
  noise: number;
  /** Flatten the signal at these levels, as an amplifier does when its output hits the supply. */
  clip: { high?: number; low?: number };
  /** Short id used in `signal-<name>` events. */
  name: string;
  /** Words for the signal's button and channel tag. */
  label?: string;
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** A signal from a lesson's settings, with the gaps filled in. */
export function signalOf(raw: Record<string, unknown> = {}): Signal {
  const shape = (SHAPES as readonly string[]).includes(raw.shape as string) ? (raw.shape as Shape) : 'sine';
  const peak = isNumber(raw.peak) ? raw.peak : 1;
  const clip = (raw.clip ?? {}) as Record<string, unknown>;
  return {
    shape,
    peak,
    frequency: isNumber(raw.frequency) && raw.frequency > 0 ? raw.frequency : 1000,
    offset: isNumber(raw.offset) ? raw.offset : 0,
    drop: isNumber(raw.drop) ? raw.drop : 0,
    ripple: isNumber(raw.ripple) ? raw.ripple : 0,
    rectifier: raw.rectifier === 'half' ? 'half' : 'full',
    pattern: typeof raw.pattern === 'string' && /^[01]+$/.test(raw.pattern) ? raw.pattern : '10',
    noise: isNumber(raw.noise) ? raw.noise : 0.1 * Math.abs(peak),
    clip: { high: isNumber(clip.high) ? clip.high : undefined, low: isNumber(clip.low) ? clip.low : undefined },
    name: typeof raw.name === 'string' && raw.name ? raw.name : shape,
    label: typeof raw.label === 'string' && raw.label ? raw.label : undefined,
  };
}

/**
 * How many times a second the trace repeats on the screen. Usually the signal's frequency;
 * after a full-wave rectifier both halves of each AC cycle make a hump, so twice it.
 * A digital signal repeats once per pattern. A dc signal never repeats: 0.
 */
export function seenFrequency(s: Signal): number {
  if (s.shape === 'dc') return 0;
  if (s.shape === 'fullwave' || (s.shape === 'smoothed' && s.rectifier === 'full')) return 2 * s.frequency;
  return s.frequency;
}

const frac = (x: number) => x - Math.floor(x);

/** The rectified AC at a point in the cycle: the sine's top halves (both halves, flipped, for full-wave), less the diode drop. */
function rectified(s: Signal, phase: number, full: boolean): number {
  const sin = Math.sin(2 * Math.PI * phase);
  const v = full ? Math.abs(sin) : Math.max(0, sin);
  return Math.max(0, s.peak * v - s.drop);
}

/**
 * The smoothed output: at each hump's top the capacitor is full; then, in this simple model,
 * its voltage falls in a straight line until the next hump rises to meet it, `ripple` volts lower.
 * That meeting point is Δ before the next top, where peak × cos(2π × Δ) − drop = top − ripple.
 */
function smoothedAt(s: Signal, phase: number): number {
  const full = s.rectifier === 'full';
  const q = full ? 0.5 : 1; // cycles from one hump to the next
  const top = s.peak - s.drop;
  const lastTop = 0.25 + q * Math.floor((phase - 0.25) / q);
  const since = phase - lastTop;
  const delta = Math.acos(Math.min(1, Math.max(-1, 1 - s.ripple / s.peak))) / (2 * Math.PI);
  const meet = q - delta;
  if (since < meet) return top - (s.ripple * since) / meet;
  return rectified(s, phase, full);
}

/** A small, repeatable wobble (three fast sines) standing in for noise. Never more than `size` either way. */
function noiseAt(size: number, phase: number): number {
  return size * (0.5 * Math.sin(2 * Math.PI * 13.7 * phase) + 0.3 * Math.sin(2 * Math.PI * 29.3 * phase + 1) + 0.2 * Math.sin(2 * Math.PI * 47.9 * phase + 2));
}

/** The signal's voltage `ms` milliseconds after the screen's left edge, before any clipping. */
function rawAt(s: Signal, ms: number): number {
  const phase = (s.frequency * ms) / 1000;
  const p = frac(phase);
  switch (s.shape) {
    case 'sine':
      return s.offset + s.peak * Math.sin(2 * Math.PI * phase);
    case 'square':
      return s.offset + (p < 0.5 ? s.peak : -s.peak);
    case 'triangle':
      return s.offset + s.peak * (p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4);
    case 'dc':
      return s.peak;
    case 'halfwave':
      return s.offset + rectified(s, phase, false);
    case 'fullwave':
      return s.offset + rectified(s, phase, true);
    case 'smoothed':
      return s.offset + smoothedAt(s, phase);
    case 'digital':
      return s.offset + (s.pattern[Math.min(s.pattern.length - 1, Math.floor(p * s.pattern.length))] === '1' ? s.peak : 0);
    case 'noisy':
      return s.offset + s.peak * Math.sin(2 * Math.PI * phase) + noiseAt(s.noise, phase);
  }
}

function clipped(s: Signal, v: number): number {
  let out = v;
  if (s.clip.high !== undefined) out = Math.min(out, s.clip.high);
  if (s.clip.low !== undefined) out = Math.max(out, s.clip.low);
  return out;
}

/** The signal's voltage `ms` milliseconds after the screen's left edge, clipping included. */
export function signalAt(s: Signal, ms: number): number {
  return clipped(s, rawAt(s, ms));
}

/** The highest and lowest voltages the trace reaches. (For noisy signals, the most the noise could add: about.) */
export function extremes(s: Signal): { max: number; min: number } {
  let max: number;
  let min: number;
  switch (s.shape) {
    case 'dc':
      max = min = s.peak;
      break;
    case 'halfwave':
    case 'fullwave':
      max = s.offset + Math.max(0, s.peak - s.drop);
      min = s.offset;
      break;
    case 'smoothed':
      max = s.offset + s.peak - s.drop;
      min = max - s.ripple;
      break;
    case 'digital':
      max = s.offset + Math.max(0, s.peak);
      min = s.offset + Math.min(0, s.peak);
      break;
    case 'noisy':
      max = s.offset + s.peak + s.noise;
      min = s.offset - s.peak - s.noise;
      break;
    default:
      max = s.offset + s.peak;
      min = s.offset - s.peak;
  }
  return { max: clipped(s, max), min: clipped(s, min) };
}

/** The screen: 10 divisions across, 8 up and down (4 above and 4 below the middle line). */
export const DIVS_ACROSS = 10;
export const DIVS_UP = 8;

/** Volts per division the knob offers when a lesson gives none: the usual 1-2-5 steps. */
export const VDIVS = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20];
/** Milliseconds per division the knob offers when a lesson gives none. */
export const TDIVS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];

/** True for 1, 2 or 5 times a power of ten (0.5, 2, 10, 200…): the steps real scope knobs use. */
export function isOneTwoFive(n: number): boolean {
  if (!(n > 0)) return false;
  const mag = 10 ** Math.floor(Math.log10(n) + 1e-9);
  return [1, 2, 5].some((m) => Math.abs(n / mag - m) < 1e-9);
}

export interface ScreenView {
  /** How many divisions the trace covers from its lowest to its highest point. */
  tall: number;
  /** How many divisions one cycle takes up across the screen. 0 for dc. */
  perCycle: number;
  /** The whole trace is between the top and bottom edges. */
  onScreen: boolean;
  /** On screen and at least half the screen's height (4 divisions). */
  fits: boolean;
  /** At least one whole cycle is across the screen. */
  oneCycleFits: boolean;
}

/**
 * What the screen shows with the knobs at `vdiv` volts and `tdiv` milliseconds per division.
 * `position` moves 0 V up (positive) or down from the middle line, in divisions.
 * The knobs change only these numbers: the signal itself stays the same.
 */
export function screenOf(s: Signal, vdiv: number, tdiv: number, position = 0): ScreenView {
  const { max, min } = extremes(s);
  const tall = (max - min) / vdiv;
  const top = max / vdiv + position;
  const bottom = min / vdiv + position;
  const onScreen = top <= DIVS_UP / 2 + 1e-9 && bottom >= -DIVS_UP / 2 - 1e-9;
  const f = seenFrequency(s);
  const perCycle = f > 0 ? periodMs(f) / tdiv : 0;
  return { tall, perCycle, onScreen, fits: onScreen && tall >= DIVS_UP / 2 - 1e-9, oneCycleFits: f > 0 && perCycle <= DIVS_ACROSS + 1e-9 };
}

/** The smallest volts-per-division in `list` that keeps the whole trace on screen (the largest if none does). */
export function autoVdiv(s: Signal, list: number[], position = 0): number {
  return list.find((v) => screenOf(s, v, 1, position).onScreen) ?? list[list.length - 1];
}

/** The smallest time-per-division in `list` that shows two whole cycles (for dc, 1 ms if offered). */
export function autoTdiv(s: Signal, list: number[]): number {
  const f = seenFrequency(s);
  if (f === 0) return list.includes(1) ? 1 : list[Math.floor(list.length / 2)];
  return list.find((t) => DIVS_ACROSS * t >= 2 * periodMs(f) - 1e-9) ?? list[list.length - 1];
}

/** `count` + 1 evenly spaced voltages across the whole screen width. */
export function traceOf(s: Signal, tdiv: number, count = 400): number[] {
  const span = DIVS_ACROSS * tdiv;
  return Array.from({ length: count + 1 }, (_, i) => signalAt(s, (span * i) / count));
}

/** How many cycles fit across the screen. Above about 40 the trace is drawn as a solid band, as a real scope would blur it. */
export function cyclesOnScreen(s: Signal, tdiv: number): number {
  const f = seenFrequency(s);
  return f === 0 ? 0 : (DIVS_ACROSS * tdiv) / periodMs(f);
}

// ---------- Checking a lesson's picture ----------

type Config = Record<string, unknown>;

function unknownFields(config: Config, allowed: string[], out: string[], what = '') {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`${what}"${key}" is not a setting this picture understands`);
}

const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';
const isId = (v: unknown): v is string => typeof v === 'string' && /^\w+$/.test(v);

function flags(config: Config, names: string[], out: string[]) {
  for (const name of names) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
}

/** Part labels must say what a thing is: single letters A to D read like answer choices. */
function badLabel(v: unknown): boolean {
  return typeof v !== 'string' || !v.trim() || /^[A-Da-d]$/.test(v.trim());
}

/** A number or an ascending list of positive numbers, with an optional start that must be in it. */
function checkChoices(config: Config, key: string, startKey: string, out: string[]): number[] {
  const v = config[key];
  let list: number[] = [];
  if (isNumber(v)) {
    if (v <= 0) out.push(`"${key}" must be more than zero`);
    list = [v];
  } else if (Array.isArray(v) && v.length > 0 && v.every((n) => isNumber(n) && n > 0)) {
    list = v as number[];
    if (list.some((n, i) => i > 0 && n <= list[i - 1])) out.push(`"${key}" must go from lowest to highest, with no repeats`);
  } else if (v !== undefined) out.push(`"${key}" must be a number more than zero, or a list of them`);
  if (config[startKey] !== undefined) {
    if (list.length < 2) out.push(`"${startKey}" needs a list of "${key}" values to start from`);
    else if (!list.includes(config[startKey] as number)) out.push(`the starting value ${String(config[startKey])} is not one of the "${key}" choices`);
  }
  return list;
}

function close(a: number, b: number): boolean {
  return Math.abs(a - b) <= 0.01 + 1e-9;
}

/** Problems with an `acdc` picture's settings, in plain words. An empty list means it is fine. */
export function checkAcDc(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['start', 'fixed', 'highlight', 'trace', 'hide'], out);
  flags(config, ['fixed', 'highlight', 'trace', 'hide'], out);
  if (config.start !== undefined && config.start !== 'dc' && config.start !== 'ac') out.push('"start" must be dc or ac');
  if (config.hide === true && config.fixed !== true) out.push('"hide" is for question pictures and the DC / AC buttons would give the answer away: add fixed: true');
  return out;
}

export interface WaveSetup {
  amplitudes: number[];
  frequencies: number[];
  amplitude: number;
  frequency: number;
  span: number;
}

/** The wave picture's lists and starting values, read from its settings. */
export function waveSetup(config: Config = {}): WaveSetup {
  const list = (v: unknown, fallback: number) => (Array.isArray(v) ? (v as number[]) : [isNumber(v) ? v : fallback]);
  const amplitudes = list(config.amplitude, 5);
  const frequencies = list(config.frequency, 50);
  const compare = config.compare as Record<string, unknown> | undefined;
  const all = compare && isNumber(compare.frequency) ? [...frequencies, compare.frequency] : frequencies;
  return {
    amplitudes,
    frequencies,
    amplitude: isNumber(config.startAmplitude) ? config.startAmplitude : amplitudes[0],
    frequency: isNumber(config.startFrequency) ? config.startFrequency : frequencies[0],
    span: isNumber(config.span) ? config.span : defaultSpan(all),
  };
}

export const READOUTS = ['amplitude', 'period', 'frequency'] as const;
export const LEVELS = ['peak', 'peakToPeak', 'rms'] as const;

function subsetOf(v: unknown, allowed: readonly string[], key: string, out: string[]): string[] {
  if (v === undefined) return [];
  if (!Array.isArray(v) || !v.every((x) => allowed.includes(x as string)) || new Set(v).size !== v.length) {
    out.push(`"${key}" must be a list drawn from ${allowed.join(', ')}, each at most once`);
    return [];
  }
  return v as string[];
}

/** Problems with a `wave` picture's settings, in plain words. An empty list means it is fine. */
export function checkWave(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['amplitude', 'startAmplitude', 'frequency', 'startFrequency', 'span', 'readouts', 'mark', 'levels', 'tapLevels', 'heat', 'compare', 'labels', 'hide', 'expect'], out);
  flags(config, ['mark', 'tapLevels', 'heat', 'hide'], out);
  checkChoices(config, 'amplitude', 'startAmplitude', out);
  const freqs = checkChoices(config, 'frequency', 'startFrequency', out);
  subsetOf(config.readouts, READOUTS, 'readouts', out);
  const levels = subsetOf(config.levels, LEVELS, 'levels', out);
  if (Array.isArray(config.levels) && config.levels.length === 0) out.push('"levels" needs at least one of peak, peakToPeak, rms');
  if (config.tapLevels === true && levels.length < 2) out.push('"tapLevels" needs at least two "levels" to choose between');
  if (config.hide === true && config.readouts !== undefined) out.push('"hide" leaves out every readout, so don\'t also list "readouts"');
  if (config.span !== undefined && (!isNumber(config.span) || config.span <= 0)) out.push('"span" must be the time across the graph, in milliseconds');
  let compareHz: number | null = null;
  if (config.compare !== undefined) {
    const c = config.compare as Record<string, unknown>;
    if (!c || typeof c !== 'object' || Array.isArray(c)) out.push('"compare" must be { amplitude, frequency }');
    else {
      unknownFields(c, ['amplitude', 'frequency'], out, 'compare: ');
      if (!isNumber(c.amplitude) || c.amplitude <= 0) out.push('"compare" needs an "amplitude" in volts, more than zero');
      if (!isNumber(c.frequency) || c.frequency <= 0) out.push('"compare" needs a "frequency" in hertz, more than zero');
      else compareHz = c.frequency;
    }
    if (config.mark === true) out.push('"mark" works on one wave: leave out "compare"');
    if (config.heat === true) out.push('"heat" works on one wave: leave out "compare"');
    if (config.levels !== undefined) out.push('"levels" works on one wave: leave out "compare"');
  }
  if (config.labels !== undefined) {
    const l = config.labels;
    if (config.compare === undefined) out.push('"labels" names the two waves, so it needs "compare"');
    if (!Array.isArray(l) || l.length !== 2 || l.some(badLabel)) out.push('"labels" must be two short names, such as [slow, fast] (not single letters A to D)');
    else if (l[0] === l[1]) out.push('the two "labels" must differ');
  }
  if (out.length === 0) {
    const setup = waveSetup(config);
    const all = compareHz === null ? freqs : [...freqs, compareHz];
    const most = config.mark === true ? 8 : 20;
    for (const f of all) {
      const cycles = (setup.span * f) / 1000;
      if (cycles < 1 - 1e-9) out.push(`at ${f} Hz the graph shows less than one cycle: make "span" at least ${round2(periodMs(f))} ms`);
      if (cycles > most + 1e-9) out.push(`at ${f} Hz the graph would cram in ${round2(cycles)} cycles${config.mark === true ? ' (too many to tap)' : ''}: keep it to ${most} or fewer`);
    }
  }
  if (config.expect !== undefined) {
    const e = config.expect as Record<string, unknown>;
    if (!e || typeof e !== 'object' || Array.isArray(e) || Object.keys(e).length === 0) out.push('"expect" must give some of { period, frequency, rms, peakToPeak }');
    else {
      unknownFields(e, ['period', 'frequency', 'rms', 'peakToPeak'], out, 'expect: ');
      if (out.length === 0) {
        const s = waveSetup(config);
        const got: Record<string, [number, string]> = {
          period: [round2(periodMs(s.frequency)), 'ms'],
          frequency: [s.frequency, 'Hz'],
          rms: [round2(rmsOf(s.amplitude)), 'V'],
          peakToPeak: [round2(2 * s.amplitude), 'V'],
        };
        for (const [key, value] of Object.entries(e)) {
          const [want, unit] = got[key];
          if (!isNumber(value) || !close(value, want)) out.push(`the ${key === 'peakToPeak' ? 'peak-to-peak voltage' : key} at the start is ${want} ${unit}, but the lesson expects ${String(value)} ${unit}`);
        }
      }
    }
  }
  return out;
}

const SIGNAL_FIELDS: Record<Shape, string[]> = {
  sine: ['frequency', 'offset'],
  square: ['frequency', 'offset'],
  triangle: ['frequency', 'offset'],
  dc: [],
  halfwave: ['frequency', 'offset', 'drop'],
  fullwave: ['frequency', 'offset', 'drop'],
  smoothed: ['frequency', 'offset', 'drop', 'ripple', 'rectifier'],
  digital: ['frequency', 'offset', 'pattern'],
  noisy: ['frequency', 'offset', 'noise'],
};

/** Problems with one signal's settings. `what` names it in the messages. */
export function checkSignal(raw: unknown, what: string): string[] {
  const out: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [`${what} must be { shape, peak, frequency, … }`];
  const r = raw as Config;
  if (!(SHAPES as readonly string[]).includes(r.shape as string)) return [`${what}: "shape" must be one of ${SHAPES.join(', ')}`];
  const shape = r.shape as Shape;
  unknownFields(r, ['shape', 'peak', 'clip', 'name', 'label', ...SIGNAL_FIELDS[shape]], out, `${what} (${shape}): `);
  if (shape === 'dc') {
    if (!isNumber(r.peak)) out.push(`${what}: a dc signal needs "peak": its voltage`);
  } else {
    if (!isNumber(r.peak) || r.peak <= 0) out.push(`${what}: "peak" must be a voltage more than zero`);
    if (!isNumber(r.frequency) || r.frequency <= 0) out.push(`${what}: "frequency" must be in hertz, more than zero`);
  }
  if (r.offset !== undefined && !isNumber(r.offset)) out.push(`${what}: "offset" must be a voltage`);
  const peak = isNumber(r.peak) ? r.peak : 0;
  if (r.drop !== undefined && (!isNumber(r.drop) || r.drop < 0 || r.drop >= peak)) out.push(`${what}: "drop" must be zero or more, and less than the peak`);
  if (shape === 'smoothed') {
    const top = peak - (isNumber(r.drop) ? r.drop : 0);
    if (!isNumber(r.ripple) || r.ripple <= 0 || r.ripple >= top) out.push(`${what}: a smoothed signal needs "ripple": volts more than zero and less than its top (${round2(top)} V)`);
    if (r.rectifier !== undefined && r.rectifier !== 'full' && r.rectifier !== 'half') out.push(`${what}: "rectifier" must be full or half`);
  }
  if (shape === 'digital' && r.pattern !== undefined && (typeof r.pattern !== 'string' || !/^[01]{2,16}$/.test(r.pattern) || !r.pattern.includes('0') || !r.pattern.includes('1'))) out.push(`${what}: "pattern" must be 2 to 16 of the digits 0 and 1, with both in it, such as "1011"`);
  if (shape === 'noisy' && r.noise !== undefined && (!isNumber(r.noise) || r.noise <= 0 || r.noise >= peak)) out.push(`${what}: "noise" must be more than zero and smaller than the peak`);
  if (r.clip !== undefined) {
    const c = r.clip as Config;
    if (!c || typeof c !== 'object' || Array.isArray(c) || (c.high === undefined && c.low === undefined)) out.push(`${what}: "clip" must be { high, low } (one or both)`);
    else {
      unknownFields(c, ['high', 'low'], out, `${what} clip: `);
      if ((c.high !== undefined && !isNumber(c.high)) || (c.low !== undefined && !isNumber(c.low))) out.push(`${what}: clip levels must be voltages`);
      else if (isNumber(c.high) && isNumber(c.low) && c.high <= c.low) out.push(`${what}: clip "high" must be above "low"`);
    }
  }
  if (r.name !== undefined && !isId(r.name)) out.push(`${what}: "name" must be letters and digits only`);
  if (r.label !== undefined && badLabel(r.label)) out.push(`${what}: "label" must be a few words (not a single letter A to D)`);
  return out;
}

function checkKnobList(v: unknown, key: string, out: string[]): number[] | null {
  if (v === undefined) return null;
  if (!Array.isArray(v) || v.length === 0 || !v.every((n) => isNumber(n) && isOneTwoFive(n))) {
    out.push(`"${key}" must be a list of 1-2-5 steps, such as [0.5, 1, 2, 5]`);
    return null;
  }
  if (v.some((n, i) => i > 0 && n <= v[i - 1])) out.push(`"${key}" must go from lowest to highest, with no repeats`);
  return v as number[];
}

export interface ScopeSetup {
  signals: Signal[];
  signal: Signal;
  ch2: Signal | null;
  vdivs: number[];
  tdivs: number[];
  vdiv: number;
  vdiv2: number;
  tdiv: number;
  position: number;
  position2: number;
}

/** The scope's signals and starting knob settings, read from its settings. Missing knob settings are chosen to fit the trace. */
export function scopeSetup(config: Config = {}): ScopeSetup {
  const signals = Array.isArray(config.signals) ? (config.signals as Config[]).map((s) => signalOf(s)) : [signalOf((config.signal ?? {}) as Config)];
  const signal = signals.find((s) => s.name === config.start) ?? signals[0];
  const ch2 = config.ch2 ? signalOf(config.ch2 as Config) : null;
  const vdivs = Array.isArray(config.vdivs) ? (config.vdivs as number[]) : VDIVS;
  const tdivs = Array.isArray(config.tdivs) ? (config.tdivs as number[]) : TDIVS;
  const position = isNumber(config.position) ? config.position : 0;
  const position2 = isNumber(config.position2) ? config.position2 : 0;
  return {
    signals,
    signal,
    ch2,
    vdivs,
    tdivs,
    vdiv: isNumber(config.vdiv) ? config.vdiv : autoVdiv(signal, vdivs, position),
    vdiv2: isNumber(config.vdiv2) ? config.vdiv2 : ch2 ? autoVdiv(ch2, vdivs, position2) : 1,
    tdiv: isNumber(config.tdiv) ? config.tdiv : autoTdiv(signal, tdivs),
    position,
    position2,
  };
}

/** Problems with a `scope` picture's settings, in plain words. An empty list means it is fine. */
export function checkScope(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['signal', 'signals', 'start', 'ch2', 'vdiv', 'vdiv2', 'tdiv', 'vdivs', 'tdivs', 'position', 'position2', 'fixed', 'cursors', 'hide', 'expect'], out);
  flags(config, ['fixed', 'cursors', 'hide'], out);
  if (config.signal !== undefined && config.signals !== undefined) out.push('give either "signal" or "signals" (a list to switch between), not both');
  if (config.signal === undefined && config.signals === undefined) out.push('a scope needs a "signal" to show');
  if (config.signal !== undefined) out.push(...checkSignal(config.signal, 'signal'));
  if (config.signals !== undefined) {
    const list = config.signals;
    if (!Array.isArray(list) || list.length < 2 || list.length > 5) out.push('"signals" must be a list of two to five signals');
    else {
      list.forEach((s, i) => out.push(...checkSignal(s, `signal ${i + 1}`)));
      const names = list.map((s) => signalOf(s as Config).name);
      if (new Set(names).size !== names.length) out.push('two signals in "signals" share a name: give each a different "name"');
    }
    if (config.start !== undefined && (!Array.isArray(list) || !list.some((s) => signalOf(s as Config).name === config.start))) out.push(`"start" (${String(config.start)}) is not the name of one of the signals`);
  } else if (config.start !== undefined) out.push('"start" picks one of "signals", so it needs a "signals" list');
  if (config.ch2 !== undefined) out.push(...checkSignal(config.ch2, 'ch2'));
  if (config.vdiv2 !== undefined && config.ch2 === undefined) out.push('"vdiv2" is for the second channel, so it needs "ch2"');
  if (config.position2 !== undefined && config.ch2 === undefined) out.push('"position2" is for the second channel, so it needs "ch2"');
  for (const key of ['position', 'position2']) if (config[key] !== undefined && (!isNumber(config[key]) || Math.abs(config[key] as number) > 4)) out.push(`"${key}" must be between -4 and 4 divisions`);
  const vdivs = checkKnobList(config.vdivs, 'vdivs', out) ?? VDIVS;
  const tdivs = checkKnobList(config.tdivs, 'tdivs', out) ?? TDIVS;
  for (const key of ['vdiv', 'vdiv2']) if (config[key] !== undefined && !vdivs.includes(config[key] as number)) out.push(`"${key}" (${String(config[key])}) is not one of the volts-per-division steps (${vdivs.join(', ')})`);
  if (config.tdiv !== undefined && !tdivs.includes(config.tdiv as number)) out.push(`"tdiv" (${String(config.tdiv)}) is not one of the time-per-division steps (${tdivs.join(', ')})`);
  if (config.fixed === true && (config.vdivs !== undefined || config.tdivs !== undefined)) out.push('"fixed" hides the knobs, so "vdivs" and "tdivs" do nothing');
  if (config.cursors === true && config.hide === true) out.push('"cursors" gives the answers that "hide" is meant to hold back: use one or the other');
  if (config.expect !== undefined) {
    const e = config.expect as Record<string, unknown>;
    if (!e || typeof e !== 'object' || Array.isArray(e) || Object.keys(e).length === 0) out.push('"expect" must give some of { divisionsTall, divisionsPerCycle, peak, frequency }');
    else {
      unknownFields(e, ['divisionsTall', 'divisionsPerCycle', 'peak', 'frequency'], out, 'expect: ');
      if (out.length === 0) {
        const s = scopeSetup(config);
        const view = screenOf(s.signal, s.vdiv, s.tdiv, s.position);
        const f = seenFrequency(s.signal);
        if (f === 0 && (e.divisionsPerCycle !== undefined || e.frequency !== undefined)) out.push('a dc signal has no cycles: leave "divisionsPerCycle" and "frequency" out of "expect"');
        else {
          const got: Record<string, [number, string]> = {
            divisionsTall: [round2(view.tall), 'divisions'],
            divisionsPerCycle: [round2(view.perCycle), 'divisions'],
            peak: [round2(extremes(s.signal).max), 'V'],
            frequency: [round2(f), 'Hz'],
          };
          for (const [key, value] of Object.entries(e)) {
            const [want, unit] = got[key];
            if (!isNumber(value) || !close(value, want)) out.push(`at the starting settings (${s.vdiv} V/div, ${s.tdiv} ms/div) "${key}" is ${want} ${unit}, but the lesson expects ${String(value)}`);
          }
        }
      }
    }
  }
  return out;
}

/** Every event these three pictures can send. */
export const WAVES_EVENTS: RegExp[] = [
  /^(dc|ac)$/,
  /^watched-(dc|ac)$/,
  /^slide$/,
  /^amp-\d+(\.\d+)?$/,
  /^freq-\d+(\.\d+)?$/,
  /^marked-\d+(\.\d+)?$/,
  /^marked-cycle$/,
  /^level-(peak|pp|rms)$/,
  /^vdiv2?-\d+(\.\d+)?$/,
  /^tdiv-\d+(\.\d+)?$/,
  /^(fits|one-cycle-fits)$/,
  /^signal-\w+$/,
];
