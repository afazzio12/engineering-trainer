// The sums behind Chapter 6: diodes and LEDs.
// Pure functions with no drawing, so they can be tested on their own.

/** The forward voltage these lessons use for an ordinary silicon diode. */
export const SILICON_VF = 0.7;

/** Roughly what each color of LED keeps for itself while lit, in volts. Other code should read these, not repeat them. */
export const LED_VF: Record<string, number> = { red: 2.0, yellow: 2.1, green: 2.2, blue: 3.0, white: 3.0 };
export const LED_COLORS = Object.keys(LED_VF);

export type CurveKind = 'diode' | 'led' | 'resistor';

export interface CurvePart {
  id: string;
  kind: CurveKind;
  label: string;
  /** Forward voltage: the voltage at which 10 mA flows. Defaults to 0.7 V for a diode, or the LED color's value. */
  vf?: number;
  color?: string;
  ohms?: number;
}

/** The forward voltage a part on the graph uses. */
export function forwardVolts(part: { kind: CurveKind; vf?: number; color?: string }): number {
  if (typeof part.vf === 'number') return part.vf;
  if (part.kind === 'led') return LED_VF[part.color ?? 'red'] ?? LED_VF.red;
  return SILICON_VF;
}

/** How many volts it takes for the current to double: a diode's curve is sharper than an LED's. */
export function doublingVolts(kind: CurveKind): number {
  return kind === 'led' ? 0.1 : 0.05;
}

/**
 * Current through a diode or LED, in milliamps, with `volts` across it.
 * Exactly 10 mA at the forward voltage, doubling for every further 0.05 V (0.1 V for an LED),
 * exactly zero at 0 V, and zero for any reverse voltage.
 */
export function diodeMilliamps(volts: number, vf: number, step = 0.05): number {
  if (volts <= 0) return 0;
  const floor = 2 ** (-vf / step);
  return (10 * (2 ** ((volts - vf) / step) - floor)) / (1 - floor);
}

/** Current through any part on the graph, in milliamps. A resistor is a straight line both ways. */
export function partMilliamps(part: { kind: CurveKind; vf?: number; color?: string; ohms?: number }, volts: number): number {
  if (part.kind === 'resistor') return (volts / (part.ohms ?? 100)) * 1000;
  return diodeMilliamps(volts, forwardVolts(part), doublingVolts(part.kind));
}

/** The resistor an LED needs: what is left of the supply after the LED's share, divided by the wanted current (amps). */
export function ledResistor(supply: number, vf: number, amps: number): number {
  return (supply - vf) / amps;
}

/** The current (amps) an LED gets through a given resistor. None if the supply is below the forward voltage. */
export function ledAmps(supply: number, vf: number, ohms: number): number {
  return Math.max(0, supply - vf) / ohms;
}

/** Power turned to heat in a resistor carrying `amps`. */
export function resistorWatts(amps: number, ohms: number): number {
  return amps * amps * ohms;
}

/** A number with at most `decimals` places and no trailing zeros, for readings and event names. */
export function trim(n: number, decimals = 2): string {
  return String(Number(n.toFixed(decimals)));
}

/** "about 0 mA", "0.63 mA", "10 mA", "160 mA". */
export function formatMilliamps(mA: number): string {
  if (Math.abs(mA) < 0.05) return 'about 0 mA';
  return `${Number(mA.toPrecision(mA >= 100 ? 3 : 2)).toLocaleString('en-US')} mA`;
}

/** "70 Ω", "1.2 kΩ", "2.5 MΩ". */
export function formatOhmsRough(ohms: number): string {
  const r = Number(ohms.toPrecision(2));
  if (r >= 1e6) return `${trim(r / 1e6)} MΩ`;
  if (r >= 1000) return `${trim(r / 1000)} kΩ`;
  return `${trim(r)} Ω`;
}

// ---------- Checking a lesson's picture ----------

type Config = Record<string, unknown>;

function unknownFields(config: Config, allowed: string[], out: string[]) {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting this picture understands`);
}

const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** The voltages a graph's slider steps through, and where it starts. */
export function curveVolts(config: Config = {}): { list: number[]; start: number } {
  const list = Array.isArray(config.volts) ? (config.volts as number[]) : [typeof config.volts === 'number' ? config.volts : SILICON_VF];
  return { list, start: typeof config.startVolts === 'number' ? config.startVolts : list[0] };
}

/** Problems with an `ivcurve` picture's settings, in plain words. An empty list means it is fine. */
export function checkIvCurve(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['parts', 'volts', 'startVolts', 'reverse', 'showResistance', 'hide', 'still', 'maxMilliamps', 'maxVolts', 'expect'], out);
  const parts = config.parts as Partial<CurvePart>[] | undefined;
  if (!Array.isArray(parts) || parts.length < 1 || parts.length > 3) return [...out, '"parts" must list one to three parts'];
  if (new Set(parts.map((p) => p.id)).size !== parts.length) out.push('two parts share an id');
  for (const p of parts) {
    if (typeof p.id !== 'string' || !/^\w+$/.test(p.id) || typeof p.label !== 'string') out.push('every part needs an id (letters and digits) and a label');
    if (!['diode', 'led', 'resistor'].includes(String(p.kind))) out.push(`part "${String(p.id)}": kind must be diode, led or resistor`);
    if (p.kind === 'resistor' && !positive(p.ohms)) out.push(`resistor "${String(p.id)}" needs a positive "ohms"`);
    if (p.kind !== 'resistor' && p.ohms !== undefined) out.push(`part "${String(p.id)}": only a resistor takes "ohms"`);
    if (p.vf !== undefined && !positive(p.vf)) out.push(`part "${String(p.id)}": "vf" must be a positive number of volts`);
    if (p.color !== undefined && (p.kind !== 'led' || !LED_COLORS.includes(p.color))) out.push(`part "${String(p.id)}": "color" is for an LED, and must be one of ${LED_COLORS.join(', ')}`);
  }
  const list = Array.isArray(config.volts) ? (config.volts as unknown[]) : [config.volts];
  if (list.length === 0 || !list.every((v) => typeof v === 'number' && Number.isFinite(v))) return [...out, '"volts" must be a number, or a list of them'];
  const volts = list as number[];
  if (volts.some((v, i) => i > 0 && v <= volts[i - 1])) out.push('"volts" must go from lowest to highest');
  if (volts.some((v) => v < 0) && config.reverse !== true) out.push('a negative voltage needs "reverse: true", so the graph has a reverse side');
  if (config.startVolts !== undefined && !volts.includes(config.startVolts as number)) out.push(`the starting voltage ${String(config.startVolts)} is not one of the choices`);
  if (config.maxMilliamps !== undefined && !positive(config.maxMilliamps)) out.push('"maxMilliamps" must be a positive number');
  if (config.maxVolts !== undefined && (!positive(config.maxVolts) || config.maxVolts < Math.max(...volts))) out.push('"maxVolts" must be a positive number, at least the highest voltage on the slider');
  if (config.expect !== undefined && out.length === 0) {
    const claimed = config.expect as Record<string, unknown>;
    const start = curveVolts(config).start;
    for (const key of Object.keys(claimed)) if (!parts.some((p) => p.id === key)) out.push(`"expect" names "${key}", which is not one of the parts`);
    for (const p of parts as CurvePart[]) {
      if (!(p.id in claimed)) continue;
      const got = partMilliamps(p, start);
      const want = claimed[p.id];
      if (typeof want !== 'number' || Math.abs(got - want) > Math.abs(got) * 0.05 + 0.005) out.push(`part "${p.id}" carries ${trim(got, 3)} mA at ${start} V, but the lesson expects ${String(want)}`);
    }
  }
  return out;
}

export type DiodePartKind = 'diode' | 'led' | 'zener';

/** Problems with a `diodeparts` picture's settings. */
export function checkDiodeParts(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['items', 'symbol', 'names', 'arrow', 'hide', 'letters', 'tap', 'ends'], out);
  const items = config.items as { id?: unknown; kind?: unknown; color?: unknown; label?: unknown; flipped?: unknown }[] | undefined;
  if (!Array.isArray(items) || items.length < 1 || items.length > 3) return [...out, '"items" must list one to three parts'];
  if (new Set(items.map((i) => i.id)).size !== items.length) out.push('two parts share an id');
  for (const item of items) {
    if (typeof item.id !== 'string' || !/^\w+$/.test(item.id)) out.push('every part needs an id (letters and digits)');
    if (!['diode', 'led', 'zener'].includes(String(item.kind))) out.push(`part "${String(item.id)}": kind must be diode, led or zener`);
    if (item.color !== undefined && (item.kind !== 'led' || !LED_COLORS.includes(String(item.color)))) out.push(`part "${String(item.id)}": "color" is for an LED, and must be one of ${LED_COLORS.join(', ')}`);
    if (item.label !== undefined && typeof item.label !== 'string') out.push(`part "${String(item.id)}": "label" must be text`);
    if (item.label !== undefined && /^[A-D]$/.test(String(item.label).trim())) out.push(`part "${String(item.id)}": don't label parts A to D; answer options use those letters`);
  }
  if (config.hide === true && (config.names === true || config.arrow === true)) out.push('"hide" leaves the names and the arrow out, so don\'t also ask for them');
  if (config.ends === true && items.length !== 1) out.push('"ends" works with a single part');
  if (config.ends === true && config.tap === true) out.push('use "tap" or "ends", not both');
  return out;
}

/** Every event the Chapter 6 graph and parts pictures can send. */
export const DIODE_EVENTS: RegExp[] = [/^slide$/, /^point-(-?\d+(\.\d+)?)$/, /^(knee|steep)-\w+$/, /^part-\w+$/, /^end-(anode|cathode)$/];
