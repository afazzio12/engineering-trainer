/**
 * The sums behind two of Chapter 9's pictures: an analog signal next to a digital one,
 * and an amplifier whose output is a bigger copy of its input, until it hits the supply rails.
 */
import { plain } from './power';

type Config = Record<string, unknown>;

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';
/** Readings are printed with two decimal places, so a lesson's figure only has to match that closely. */
const close = (a: number, b: number) => Math.abs(a - b) <= 0.005 + 1e-9;

function unknownFields(config: Config, allowed: string[], out: string[], where = '') {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`${where}"${key}" is not a setting this picture understands`);
}

function flags(config: Config, names: string[], out: string[]) {
  for (const name of names) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
}

/** "50 mV", "1.5 V": a voltage in the unit that reads best. */
export function formatSignalVolts(volts: number): string {
  const size = Math.abs(volts);
  return size > 0 && size < 1 ? `${plain(volts * 1000, 1)} mV` : `${plain(volts)} V`;
}

/** An input voltage as it appears in an event name: "0.05", "0.005", "1.5" (kept to four decimal places, so millivolts survive). */
export function inputEventNumber(volts: number): string {
  return String(Number(volts.toFixed(4)));
}

// ---------- Analog and digital ----------

/** How far the noise can push either signal, as a share of the supply. */
export const NOISE_SHARE = 0.08;

/** The dimmer's output: any value from 0 V to the supply, in proportion to how far the knob is turned. */
export function knobVolts(percent: number, supply: number): number {
  return (supply * Math.min(100, Math.max(0, percent))) / 100;
}

/** The switch's output: the whole supply when on, nothing when off. Nothing in between. */
export function switchVolts(on: boolean, supply: number): number {
  return on ? supply : 0;
}

/**
 * A made-up but repeatable wobble for sample number `i`, between −1 and 1.
 * Two sine waves at unrelated rates, so it looks irregular without needing random numbers.
 */
export function wobble(i: number): number {
  return (Math.sin(i * 1.7) + 0.5 * Math.sin(i * 4.3 + 1)) / 1.5;
}

/** The size of the noise on a given supply. */
export function noiseVolts(supply: number): number {
  return supply * NOISE_SHARE;
}

/**
 * How a digital input reads a voltage: anything above half the supply counts as high, anything below as low.
 * (Real chips have their own thresholds; half the supply is the simple picture.)
 */
export function readDigital(volts: number, supply: number): 'high' | 'low' {
  return volts > supply / 2 ? 'high' : 'low';
}

export interface SignalSetup {
  supply: number;
  /** Knob position from 0 to 100. */
  knob: number;
  on: boolean;
  noise: boolean;
}

export const KNOB_STEPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

export function signalSetup(config: Config = {}): SignalSetup {
  return {
    supply: isNumber(config.supply) ? config.supply : 5,
    knob: isNumber(config.knob) ? config.knob : 50,
    on: config.on === true,
    noise: config.noise === true,
  };
}

/** Problems with a `signalkind` picture's settings, in plain words. An empty list means it is fine. */
export function checkSignalKind(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['supply', 'knob', 'on', 'noise', 'hide', 'still', 'expect'], out);
  flags(config, ['on', 'noise', 'hide', 'still'], out);
  if (config.supply !== undefined && (!isNumber(config.supply) || config.supply <= 0 || config.supply > 24)) out.push('"supply" must be a voltage above 0 and no more than 24');
  if (config.knob !== undefined && (!isNumber(config.knob) || !KNOB_STEPS.includes(config.knob))) out.push('"knob" must be where the knob starts: 0, 10, 20 … 100 (percent)');
  if (config.expect !== undefined) {
    const claim = config.expect as Record<string, unknown>;
    if (!claim || typeof claim !== 'object' || Array.isArray(claim)) out.push('"expect" must be { analog: volts, digital: volts }');
    else {
      unknownFields(claim, ['analog', 'digital'], out, 'expect: ');
      if (out.length === 0) {
        const s = signalSetup(config);
        const analog = knobVolts(s.knob, s.supply);
        const digital = switchVolts(s.on, s.supply);
        if (claim.analog !== undefined && (!isNumber(claim.analog) || !close(analog, claim.analog))) out.push(`the dimmer starts at ${plain(analog)} V, but the lesson expects ${String(claim.analog)} V`);
        if (claim.digital !== undefined && (!isNumber(claim.digital) || !close(digital, claim.digital))) out.push(`the switch starts at ${plain(digital)} V, but the lesson expects ${String(claim.digital)} V`);
      }
    }
  }
  return out;
}

// ---------- The amplifier ----------

export type Clip = 'none' | 'top' | 'bottom' | 'both';

export interface AmpSettings {
  /** How many times bigger the output's swing is than the input's. */
  gain: number;
  /** The input's peak, in volts. */
  input: number;
  /** The output's resting voltage: where it sits with no input. */
  rest: number;
  /** The supply rails, [low, high], in volts. */
  rails: [number, number];
  /** How close to each rail the output can get. 0: all the way. */
  margin: number;
}

export interface AmpResult {
  /** The highest and lowest the output actually reaches. */
  high: number;
  low: number;
  /** Half of the output's full swing (high − low) ÷ 2. With no clipping this is gain × input. */
  outPeak: number;
  clipped: Clip;
}

/** The limits the output cannot pass: each rail, brought in by the margin. */
export function outputLimits(a: AmpSettings): [number, number] {
  return [a.rails[0] + a.margin, a.rails[1] - a.margin];
}

/**
 * The output at one moment, for an input of `vin` volts:
 * resting voltage + gain × input, held between the limits (that holding is the clipping).
 * `invert` turns the swing upside down, as a one-transistor (common-emitter) stage does.
 */
export function ampOut(a: AmpSettings, vin: number, invert = false): number {
  const [bottom, top] = outputLimits(a);
  const ideal = a.rest + (invert ? -1 : 1) * a.gain * vin;
  return Math.min(top, Math.max(bottom, ideal));
}

/** What the output does over a whole cycle of a sine wave input. */
export function ampResult(a: AmpSettings): AmpResult {
  const [bottom, top] = outputLimits(a);
  const swing = a.gain * a.input;
  const wantHigh = a.rest + swing;
  const wantLow = a.rest - swing;
  // A tiny allowance so a wave that just touches a rail does not count as clipped.
  const overTop = wantHigh > top + 1e-9;
  const underBottom = wantLow < bottom - 1e-9;
  const high = Math.min(top, wantHigh);
  const low = Math.max(bottom, wantLow);
  const clipped: Clip = overTop && underBottom ? 'both' : overTop ? 'top' : underBottom ? 'bottom' : 'none';
  return { high, low, outPeak: (high - low) / 2, clipped };
}

/**
 * How many times more power the output wave carries than the input wave, if both drove the same resistance.
 * Power goes with voltage squared, so with no clipping this is gain × gain. Worked out from samples of one
 * cycle so that clipping (which flattens the wave) is counted too.
 */
export function powerRatio(a: AmpSettings, samples = 400): number {
  let inSq = 0;
  let outSq = 0;
  for (let i = 0; i < samples; i++) {
    const vin = a.input * Math.sin((2 * Math.PI * i) / samples);
    const swing = ampOut(a, vin) - a.rest;
    inSq += vin * vin;
    outSq += swing * swing;
  }
  return inSq > 0 ? outSq / inSq : 0;
}

export const CLIP_WORDS: Record<Clip, string> = { none: 'clean', top: 'clipping at the top', bottom: 'clipping at the bottom', both: 'clipping at both' };

export const CLIP_EVENTS: Record<Clip, string> = { none: 'clean', top: 'clip-top', bottom: 'clip-bottom', both: 'clip-both' };

export interface AmpSetup {
  gains: number[];
  inputs: number[];
  rests: number[];
  start: AmpSettings;
  transistor: boolean;
}

function numbers(v: unknown): number[] {
  return Array.isArray(v) && v.every(isNumber) ? (v as number[]) : [];
}

function railsOf(v: unknown): [number, number] {
  return Array.isArray(v) && v.length === 2 && isNumber(v[0]) && isNumber(v[1]) ? [v[0], v[1]] : [0, 9];
}

export function ampSetup(config: Config = {}): AmpSetup {
  const rails = railsOf(config.rails);
  const gains = numbers(config.gains);
  const inputs = numbers(config.inputs);
  const rests = numbers(config.rests);
  const gain = isNumber(config.gain) ? config.gain : (gains[0] ?? 10);
  const input = isNumber(config.input) ? config.input : (inputs[0] ?? 0.1);
  const rest = isNumber(config.rest) ? config.rest : (rests[0] ?? (rails[0] + rails[1]) / 2);
  return {
    gains: gains.length > 0 ? gains : [gain],
    inputs: inputs.length > 0 ? inputs : [input],
    rests: rests.length > 0 ? rests : [rest],
    start: { gain, input, rest, rails, margin: isNumber(config.margin) ? config.margin : 0 },
    transistor: config.transistor === true,
  };
}

/** Checks a slider list (`list`) and its single starting value (`one`). `rule` describes one allowed value. */
function checkList(config: Config, list: string, one: string, ok: (n: number) => boolean, rule: string, out: string[]) {
  const v = config[list];
  if (v !== undefined) {
    if (!Array.isArray(v) || v.length < 2 || !v.every((n) => isNumber(n) && ok(n))) out.push(`"${list}" must be a list of two or more numbers, each ${rule}`);
    else if ((v as number[]).some((n, i) => i > 0 && n <= (v as number[])[i - 1])) out.push(`"${list}" must go from lowest to highest`);
    else if (isNumber(config[one]) && !(v as number[]).includes(config[one])) out.push(`the starting "${one}" ${String(config[one])} is not one of the "${list}" choices`);
  }
  if (config[one] !== undefined && (!isNumber(config[one]) || !ok(config[one]))) out.push(`"${one}" must be a number ${rule}`);
}

const AMP_EXPECT_FIELDS = ['gain', 'input', 'rest', 'outPeak', 'outHigh', 'outLow', 'clipped'];

/** Problems with an `amp` picture's settings, in plain words. An empty list means it is fine. */
export function checkAmp(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['gain', 'gains', 'input', 'inputs', 'rails', 'rest', 'rests', 'margin', 'transistor', 'power', 'hide', 'still', 'expect'], out);
  flags(config, ['transistor', 'power', 'hide', 'still'], out);
  if (config.hide === true && config.power === true) out.push('"hide" is for questions: it cannot be combined with power');

  if (config.rails !== undefined) {
    const r = config.rails;
    if (!Array.isArray(r) || r.length !== 2 || !isNumber(r[0]) || !isNumber(r[1]) || r[0] >= r[1]) out.push('"rails" must be [low, high] in volts, low first, such as [0, 9] or [-9, 9]');
    else if (r[1] - r[0] > 40) out.push('"rails" can be at most 40 V apart');
  }
  const rails = railsOf(config.rails);
  const span = rails[1] - rails[0];
  if (config.transistor === true && rails[0] !== 0) out.push('the transistor stage runs from a single supply: "rails" must start at 0, such as [0, 9]');
  const margin = isNumber(config.margin) ? config.margin : 0;
  if (config.margin !== undefined && (!isNumber(config.margin) || config.margin < 0 || config.margin >= span / 4)) out.push(`"margin" must be 0 or more, and less than a quarter of the gap between the rails (${plain(span / 4)} V)`);

  checkList(config, 'gains', 'gain', (n) => n > 0 && n <= 1000, 'above 0 and up to 1000', out);
  checkList(config, 'inputs', 'input', (n) => n > 0 && n <= span / 2, `above 0 and up to ${plain(span / 2)} V (half the gap between the rails), in volts`, out);
  checkList(config, 'rests', 'rest', (n) => n > rails[0] + margin && n < rails[1] - margin, `between ${plain(rails[0] + margin)} V and ${plain(rails[1] - margin)} V (inside the rails, not on them)`, out);

  if (config.expect !== undefined && out.length === 0) {
    const setup = ampSetup(config);
    const list = Array.isArray(config.expect) ? (config.expect as Record<string, unknown>[]) : [config.expect as Record<string, unknown>];
    list.forEach((claim, i) => {
      const where = list.length > 1 ? `expect ${i + 1}: ` : 'expect: ';
      if (!claim || typeof claim !== 'object') return void out.push(`${where}must be a set of readings`);
      unknownFields(claim, AMP_EXPECT_FIELDS, out, where);
      const a: AmpSettings = { ...setup.start };
      for (const [name, choices] of [
        ['gain', setup.gains],
        ['input', setup.inputs],
        ['rest', setup.rests],
      ] as const) {
        if (claim[name] === undefined) continue;
        if (!isNumber(claim[name]) || !choices.includes(claim[name] as number)) return void out.push(`${where}${name} ${String(claim[name])} is not one of the picture's choices`);
        a[name] = claim[name] as number;
      }
      const r = ampResult(a);
      const sums: [string, number][] = [
        ['outPeak', r.outPeak],
        ['outHigh', r.high],
        ['outLow', r.low],
      ];
      for (const [name, got] of sums) {
        if (claim[name] === undefined) continue;
        if (!isNumber(claim[name])) out.push(`${where}"${name}" must be a number (in volts)`);
        else if (!close(got, claim[name] as number)) out.push(`${where}"${name}" works out as ${plain(got, 3)} V, but the lesson expects ${String(claim[name])} V`);
      }
      if (claim.clipped !== undefined) {
        if (!['none', 'top', 'bottom', 'both'].includes(claim.clipped as string)) out.push(`${where}"clipped" must be none, top, bottom or both`);
        else if (claim.clipped !== r.clipped) out.push(`${where}the output is "${CLIP_WORDS[r.clipped]}", but the lesson expects clipped: ${String(claim.clipped)}`);
      }
    });
  }
  return out;
}

/** Every event these two pictures can send. */
export const AMPS_EVENTS: RegExp[] = [
  /^knob-\d+$/,
  /^switch-(on|off)$/,
  /^noise-(on|off)$/,
  /^gain-\d+(\.\d+)?$/,
  /^input-\d+(\.\d+)?$/,
  /^rest-(-)?\d+(\.\d+)?$/,
  /^(slide|clean|clip-top|clip-bottom|clip-both)$/,
];
