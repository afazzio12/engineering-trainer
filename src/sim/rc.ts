/**
 * The sums behind Chapter 5's pictures: a capacitor charging and discharging through a resistor.
 * Everything here is plain arithmetic, so the lessons' numbers can be checked against it.
 */

export type RcMode = 'charge' | 'discharge' | 'hold';

/** The time constant, in seconds: resistance times capacitance. */
export function timeConstant(ohms: number, farads: number): number {
  return ohms * farads;
}

/**
 * A capacitor's voltage `t` seconds after it starts heading from `from` volts toward `toward` volts.
 * Charging heads toward the battery's voltage; discharging heads toward zero.
 */
export function voltsAfter(from: number, toward: number, tau: number, t: number): number {
  if (t <= 0) return from;
  return toward + (from - toward) * Math.exp(-t / tau);
}

/** The capacitor's voltage `t` seconds after the switch was last moved. */
export function capVolts(mode: RcMode, from: number, supply: number, tau: number, t: number): number {
  if (mode === 'hold') return from;
  return voltsAfter(from, mode === 'charge' ? supply : 0, tau, t);
}

/** The current through the resistor: positive while charging, negative while discharging. */
export function capAmps(mode: RcMode, capacitorVolts: number, supply: number, ohms: number): number {
  if (mode === 'hold') return 0;
  return ((mode === 'charge' ? supply : 0) - capacitorVolts) / ohms;
}

/**
 * Seconds until the capacitor's voltage reaches `threshold`, starting at `from` and heading toward `toward`.
 * Null when it never gets there (the threshold is not between the two, or sits exactly on the final value).
 */
export function timeToReach(from: number, toward: number, threshold: number, tau: number): number | null {
  if (from === toward) return null;
  const left = (threshold - toward) / (from - toward);
  if (!(left > 0 && left <= 1)) return null;
  return -tau * Math.log(left);
}

/** Energy held, in joules: half of C times V squared. */
export function storedEnergy(farads: number, volts: number): number {
  return 0.5 * farads * volts * volts;
}

/** Charge held, in coulombs: C times V. */
export function storedCharge(farads: number, volts: number): number {
  return farads * volts;
}

/** How far a charging capacitor has got after `n` time constants, as a whole percentage: 63, 86, 95, 98, 99. */
export function percentAfter(n: number): number {
  return Math.round(100 * (1 - Math.exp(-n)));
}

// ---------- Writing values out ----------

const tidy = (n: number) => Number(n.toPrecision(3)).toLocaleString('en-US', { maximumFractionDigits: 6 });

function scaled(value: number, units: [number, string][], reference?: number): string {
  const size = Math.abs(reference ?? value);
  const unit = units.find(([factor]) => size >= factor * 0.9995) ?? units[units.length - 1];
  const shown = Math.abs(value) < unit[0] * 1e-4 ? 0 : value / unit[0];
  return `${tidy(shown)} ${unit[1]}`;
}

/** "100 µF", "4,700 µF", "100 nF", "22 pF", "1 F". Microfarads run all the way up to a farad, as they do on real parts. */
export function formatFarads(farads: number): string {
  return scaled(farads, [[1, 'F'], [1e-6, 'µF'], [1e-9, 'nF'], [1e-12, 'pF']]);
}

/** "4.7 s", "470 ms", "22 µs". */
export function formatSeconds(seconds: number): string {
  if (seconds === 0) return '0 s';
  return scaled(seconds, [[1, 's'], [1e-3, 'ms'], [1e-6, 'µs']]);
}

/** "1.2 A", "0.45 mA", "90 µA". Pass a `reference` to keep one unit while a value shrinks toward zero. */
export function formatSmallAmps(amps: number, reference?: number): string {
  return scaled(amps, [[1, 'A'], [1e-3, 'mA'], [1e-6, 'µA']], reference).replace('-', '−');
}

/** "4.05 J", "4.05 mJ", "50 µJ". */
export function formatJoules(joules: number, reference?: number): string {
  return scaled(joules, [[1, 'J'], [1e-3, 'mJ'], [1e-6, 'µJ']], reference);
}

/** "0.9 C", "900 µC", "4.5 mC". */
export function formatCoulombs(coulombs: number, reference?: number): string {
  return scaled(coulombs, [[1, 'C'], [1e-3, 'mC'], [1e-6, 'µC']], reference);
}

/** A number as it appears in an event name: "2.3", "100", "0.001". */
export function rcEventNumber(n: number, decimals = 2): string {
  return String(Number(n.toFixed(decimals)));
}

// ---------- The `rc` picture's settings ----------

type Config = Record<string, unknown> | undefined;

/** A setting given as one number is fixed; given as a list, the learner can step through it. */
export function rcChoices(setting: unknown): number[] {
  return Array.isArray(setting) ? (setting as number[]) : [setting as number];
}

export interface RcStart {
  volts: number;
  ohms: number;
  farads: number;
  mode: RcMode;
  /** The capacitor's own voltage before anything happens. */
  capacitor: number;
  span: number;
}

/** Where an `rc` picture begins: the starting slider values, the switch position and the capacitor's voltage. */
export function rcStart(config: Config): RcStart {
  const pick = (setting: unknown, start: unknown, fallback: number) => (typeof start === 'number' ? start : setting === undefined ? fallback : rcChoices(setting)[0]);
  const volts = pick(config?.volts, config?.startVolts, 9);
  const ohms = pick(config?.ohms, config?.startOhms, 10_000);
  const farads = pick(config?.farads, config?.startFarads, 100e-6);
  const full = config?.start === 'full';
  const mode = (config?.mode as RcMode | undefined) ?? (config?.hold === true ? 'hold' : full ? 'charge' : 'discharge');
  const span = (config?.span as number | undefined) ?? 5 * timeConstant(ohms, farads);
  return { volts, ohms, farads, mode, capacitor: full ? volts : 0, span };
}

const RC_FIELDS = ['volts', 'ohms', 'farads', 'startVolts', 'startOhms', 'startFarads', 'span', 'lamp', 'hold', 'plates', 'graph', 'graphOf', 'marks', 'threshold', 'target', 'tolerance', 'energy', 'start', 'mode', 'hide', 'controls', 'at', 'expect'];
export const RC_HIDEABLE = ['volts', 'amps', 'energy', 'reach', 'tau', 'percent'];

const close = (got: number, claimed: number, slack: number) => Math.abs(got - claimed) <= slack;

/** Problems with an `rc` picture's settings, in plain words. An empty list means it is fine. */
export function checkRc(config: Config): string[] {
  const out: string[] = [];
  const c = config ?? {};
  for (const key of Object.keys(c)) if (!RC_FIELDS.includes(key)) out.push(`"${key}" is not a setting of the rc picture`);
  for (const [name, startName] of [['volts', 'startVolts'], ['ohms', 'startOhms'], ['farads', 'startFarads']] as const) {
    if (c[name] === undefined) {
      if (c[startName] !== undefined) out.push(`${startName} is given without a list of ${name}`);
      continue;
    }
    const values = rcChoices(c[name]);
    if (values.length === 0 || !values.every((v) => typeof v === 'number' && v > 0)) out.push(`${name} must be a positive number, or a list of them`);
    if (c[startName] !== undefined && !values.includes(c[startName] as number)) out.push(`${startName} (${String(c[startName])}) is not one of the ${name} choices`);
  }
  if (out.length) return out;

  const s = rcStart(c);
  const tau = timeConstant(s.ohms, s.farads);
  if (!(s.span > 0)) out.push('span must be a positive number of seconds');
  if (c.start !== undefined && c.start !== 'empty' && c.start !== 'full') out.push('start must be "empty" or "full"');
  if (!['charge', 'discharge', 'hold'].includes(s.mode)) out.push('mode must be charge, discharge or hold');
  if (c.mode === 'hold' && c.hold !== true && c.controls !== false) out.push('mode: hold needs hold: true, or the learner can never get back to it');
  if (c.graphOf !== undefined && !['volts', 'amps', 'both'].includes(c.graphOf as string)) out.push('graphOf must be volts, amps or both');
  for (const h of (c.hide as string[] | undefined) ?? []) if (!RC_HIDEABLE.includes(h)) out.push(`hide: "${h}" is not something the rc picture can hide (${RC_HIDEABLE.join(', ')})`);
  if (c.at !== undefined && !((c.at as number) >= 0)) out.push('at must be zero or a positive number of seconds');
  if (c.at !== undefined && c.controls !== false) out.push('at only applies to a still picture (controls: false)');

  const threshold = c.threshold as number | undefined;
  if (threshold !== undefined) {
    const top = Math.max(...rcChoices(c.volts ?? s.volts));
    if (!(threshold > 0)) out.push('threshold must be a positive voltage');
    else if (threshold >= top) out.push(`threshold (${threshold} V) must be below the battery voltage (${top} V), or the capacitor never reaches it`);
  }
  if (c.target !== undefined) {
    if (threshold === undefined) out.push('target needs a threshold to time');
    if (!((c.target as number) > 0)) out.push('target must be a positive number of seconds');
    if (c.tolerance !== undefined && !((c.tolerance as number) > 0)) out.push('tolerance must be a positive number of seconds');
  }

  const expect = c.expect as { tau?: number; reach?: number; energy?: number; at?: Record<string, number> } | undefined;
  if (expect) {
    for (const key of Object.keys(expect)) if (!['tau', 'reach', 'energy', 'at'].includes(key)) out.push(`expect: "${key}" is not something the checker can confirm`);
    if (expect.tau !== undefined && !close(tau, expect.tau, tau * 0.005)) out.push(`the time constant is ${tau} s, but the lesson expects ${expect.tau} s`);
    if (expect.reach !== undefined) {
      const reach = threshold === undefined ? null : timeToReach(0, s.volts, threshold, tau);
      if (reach === null) out.push('expect.reach needs a threshold below the battery voltage');
      else if (!close(reach, expect.reach, reach * 0.005)) out.push(`charging from empty reaches ${threshold} V after ${reach.toFixed(4)} s, but the lesson expects ${expect.reach} s`);
    }
    if (expect.energy !== undefined) {
      const energy = storedEnergy(s.farads, s.volts);
      if (!close(energy, expect.energy, energy * 0.005)) out.push(`charged to ${s.volts} V it holds ${energy} J, but the lesson expects ${expect.energy} J`);
    }
    for (const [when, claimed] of Object.entries(expect.at ?? {})) {
      const t = Number(when);
      // "at" describes the first thing a learner does: charging an empty capacitor, or discharging a full one.
      const mode: RcMode = c.controls === false ? s.mode : s.capacitor > 0 ? 'discharge' : 'charge';
      const got = capVolts(mode, s.capacitor, s.volts, tau, t);
      if (!(t >= 0)) out.push(`expect.at: "${when}" is not a time in seconds`);
      else if (!close(got, claimed, s.volts * 0.006)) out.push(`after ${when} s of ${mode} the capacitor is at ${got.toFixed(3)} V, but the lesson expects ${claimed} V`);
    }
  }
  return out;
}

// ---------- The `curves` picture ----------

export const CURVE_KINDS = ['charge', 'discharge', 'line-up', 'line-down', 'step-up', 'step-down', 'flat'] as const;
export type CurveKind = (typeof CURVE_KINDS)[number];

/**
 * The height of a curve, from 0 to 1, at time `t` along a graph `span` seconds wide.
 * The straight-line shapes finish 60% of the way along and the steps jump 6% of the way along,
 * so each is easy to tell from the real curve at a glance.
 */
export function curveHeight(kind: CurveKind, t: number, span: number, tau: number): number {
  const x = Math.max(0, t);
  switch (kind) {
    case 'charge':
      return 1 - Math.exp(-x / tau);
    case 'discharge':
      return Math.exp(-x / tau);
    case 'line-up':
      return Math.min(1, x / (0.6 * span));
    case 'line-down':
      return Math.max(0, 1 - x / (0.6 * span));
    case 'step-up':
      return x >= 0.06 * span ? 1 : 0;
    case 'step-down':
      return x >= 0.06 * span ? 0 : 1;
    case 'flat':
      return 1;
  }
}

export interface CurvesSetup {
  curves: { id: string; kind: CurveKind; label?: string }[];
  volts: number;
  span: number;
  tau: number;
}

/** A `curves` picture's settings with the defaults filled in. */
export function curvesSetup(config: Config): CurvesSetup {
  const span = (config?.span as number | undefined) ?? (config?.tau !== undefined ? 5 * (config.tau as number) : 5);
  return {
    curves: (config?.curves as CurvesSetup['curves'] | undefined) ?? [],
    volts: (config?.volts as number | undefined) ?? 1,
    span,
    tau: (config?.tau as number | undefined) ?? span / 5,
  };
}

const CURVES_FIELDS = ['curves', 'volts', 'tau', 'span', 'grid', 'dots', 'yLabel', 'xLabel', 'axisNumbers', 'tap', 'expect'];

/** Problems with a `curves` picture's settings, in plain words. An empty list means it is fine. */
export function checkCurves(config: Config): string[] {
  const out: string[] = [];
  const c = config ?? {};
  for (const key of Object.keys(c)) if (!CURVES_FIELDS.includes(key)) out.push(`"${key}" is not a setting of the curves picture`);
  const s = curvesSetup(c);
  if (!Array.isArray(c.curves) || s.curves.length === 0) return [...out, 'a curves picture needs at least one curve'];
  if (s.curves.length > 4) out.push('a curves picture shows at most four curves');
  if (new Set(s.curves.map((k) => k.id)).size !== s.curves.length) out.push('two curves share an id');
  for (const curve of s.curves) {
    if (typeof curve.id !== 'string' || !/^\w+$/.test(curve.id)) out.push(`curve id "${String(curve.id)}" must be letters, digits or underscores`);
    if (!CURVE_KINDS.includes(curve.kind)) out.push(`curve "${curve.id}" has an unknown kind "${String(curve.kind)}"`);
    if (curve.label !== undefined && /^(Curve |Graph )?[A-D]$/.test(curve.label)) out.push(`curve "${curve.id}" is labeled with a letter from A to D, which clashes with the answer letters`);
  }
  for (const [name, value] of [['volts', s.volts], ['span', s.span], ['tau', s.tau]] as const) if (!(value > 0)) out.push(`${name} must be a positive number`);
  const dots = (c.dots as number[] | undefined) ?? [];
  for (const d of dots) if (!(d >= 0 && d <= s.span)) out.push(`a dot at ${d} s is off the graph, which runs from 0 to ${s.span} s`);
  if ((dots.length > 0 || c.grid === true) && s.curves.length !== 1) out.push('dots and gridlines need a picture with a single curve');
  const expect = c.expect as { at?: Record<string, number> } | undefined;
  if (expect && out.length === 0) {
    for (const key of Object.keys(expect)) if (key !== 'at') out.push(`expect: "${key}" is not something the checker can confirm`);
    for (const [when, claimed] of Object.entries(expect.at ?? {})) {
      const got = s.volts * curveHeight(s.curves[0].kind, Number(when), s.span, s.tau);
      if (!close(got, claimed, s.volts * 0.006)) out.push(`at ${when} s the curve is at ${got.toFixed(3)} V, but the lesson expects ${claimed} V`);
    }
  }
  return out;
}

/** Every event the `rc` and `curves` pictures can send. */
export const RC_EVENTS: RegExp[] = [/^slide$/, /^mode-(charge|discharge|hold)$/, /^(charged|discharged|flash|on-target)$/, /^tau-[1-5]$/, /^reached-\d+(\.\d+)?$/, /^slide-(volts|ohms|farads)-\d+(\.\d+)?$/, /^curve-\w+$/];

/** A step size that gives tidy axis numbers: 1, 2 or 5 times a power of ten. */
export function niceStep(range: number, about = 5): number {
  const rough = range / about;
  const power = Math.pow(10, Math.floor(Math.log10(rough)));
  const lead = rough / power;
  return (lead < 1.5 ? 1 : lead < 3.5 ? 2 : lead < 7.5 ? 5 : 10) * power;
}
