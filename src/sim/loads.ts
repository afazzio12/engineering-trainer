/**
 * The sums behind three of Chapter 7's pictures: a coil that kicks back when it is
 * switched off (and the diode that tames it), a relay with its two separate circuits,
 * and a button whose input pin needs a pull-up or pull-down resistor.
 */

// ---------- The coil's kick and the flyback diode ----------

export type DiodeWay = 'none' | 'correct' | 'backward';

export interface FlybackSetup {
  /** The supply voltage. */
  supply: number;
  /** How high the voltage at the switch jumps when the coil is switched off with no diode. */
  spike: number;
  /** No diode across the coil, one the right way round, or one fitted backward. */
  diode: DiodeWay;
  /** The diode's forward voltage. */
  vf: number;
  /** True when a spike above `rating` ruins the transistor. */
  damage: boolean;
  /** The most voltage the transistor can stand. */
  rating: number;
}

export interface FlybackOn {
  /** True when current flows through the coil, so the motor or relay works. */
  runs: boolean;
  /** True when a backward diode carries the supply straight to the switch, round the coil. */
  short: boolean;
}

/** What happens while the switch is on. A backward diode is a short across the coil. */
export function flybackOn(s: FlybackSetup): FlybackOn {
  const short = s.diode === 'backward';
  return { runs: !short, short };
}

export interface FlybackOff {
  /** The highest voltage at the switch just after it opens. */
  peak: number;
  /** True for the tall spike of a coil with no diode. */
  spike: boolean;
  /** True when a diode holds the voltage just above the supply. */
  clamped: boolean;
  /** True when the spike ruins the transistor. */
  damaged: boolean;
}

/**
 * What happens when the switch opens after the coil has been running.
 * No diode: the voltage at the switch leaps to `spike`.
 * Diode the right way round: it rises only to the supply plus the diode's forward voltage.
 * Diode backward: the coil never carried current, so there is no kick. The voltage just returns to the supply.
 */
export function flybackOff(s: FlybackSetup): FlybackOff {
  if (s.diode === 'correct') return { peak: Number((s.supply + s.vf).toFixed(6)), spike: false, clamped: true, damaged: false };
  if (s.diode === 'backward') return { peak: s.supply, spike: false, clamped: false, damaged: false };
  return { peak: s.spike, spike: true, clamped: false, damaged: s.damage && s.spike > s.rating };
}

// ---------- The relay ----------

export interface RelayLoad {
  id: string;
  label: string;
  kind: 'lamp' | 'motor';
}

export interface RelayLoads {
  /** The load on the normally-open contact: it works only while the coil is energized. */
  no?: RelayLoad;
  /** The load on the normally-closed contact: it works only while the coil is at rest. */
  nc?: RelayLoad;
}

/** The ids of the loads that are working, with the coil energized or not. */
export function relayLit(loads: RelayLoads, energized: boolean): string[] {
  const load = energized ? loads.no : loads.nc;
  return load ? [load.id] : [];
}

// ---------- The button and its pull-up or pull-down ----------

export type Pull = 'none' | 'up' | 'down';
export type ButtonTo = 'to-ground' | 'to-supply';

export interface PullSetup {
  supply: number;
  resistor: Pull;
  ohms: number;
  /** Which rail the button joins the input to while it is pressed. */
  button: ButtonTo;
  /** The readings a floating input wanders through, one for each time it is read. */
  floats: number[];
  /** An input at or above this fraction of the supply counts as high. */
  high: number;
  /** An input at or below this fraction of the supply counts as low. */
  low: number;
}

/** The readings a floating input gives by default, as fractions of the supply. Made up, but always the same. */
export const FLOAT_FRACTIONS = [0.36, 0.08, 0.78, 0.52, 0.14, 0.94, 0.44];

export type Level = 'high' | 'low' | 'undefined';

export interface PullReading {
  /** The voltage on the input. */
  volts: number;
  /** True when nothing sets the input's voltage, so the reading means nothing. */
  floating: boolean;
  level: Level;
  /** The current through the resistor, in milliamps. */
  milliamps: number;
}

/** High, low, or the undefined band between. */
export function levelOf(volts: number, s: Pick<PullSetup, 'supply' | 'high' | 'low'>): Level {
  if (volts >= s.high * s.supply - 1e-9) return 'high';
  if (volts <= s.low * s.supply + 1e-9) return 'low';
  return 'undefined';
}

/**
 * What the input reads. A pressed button always wins: it joins the input straight to its rail.
 * Released, the resistor decides: a pull-up gives the supply, a pull-down gives 0 V.
 * Released with no resistor, the input floats and each reading is a different meaningless number.
 * Current flows in the resistor only while the button joins it to the opposite rail.
 */
export function pullReading(s: PullSetup, pressed: boolean, reads = 0): PullReading {
  const rail = s.button === 'to-ground' ? 0 : s.supply;
  if (pressed) {
    const across = s.resistor === 'up' ? s.supply - rail : s.resistor === 'down' ? rail : 0;
    return { volts: rail, floating: false, level: levelOf(rail, s), milliamps: Number(((across / s.ohms) * 1000).toFixed(6)) };
  }
  if (s.resistor === 'none') {
    const volts = s.floats[((reads % s.floats.length) + s.floats.length) % s.floats.length];
    return { volts, floating: true, level: levelOf(volts, s), milliamps: 0 };
  }
  const volts = s.resistor === 'up' ? s.supply : 0;
  return { volts, floating: false, level: levelOf(volts, s), milliamps: 0 };
}

/** True when pressing the button changes nothing, because the resistor pulls to the same rail the button does. */
export function isUseless(resistor: Pull, button: ButtonTo): boolean {
  return (resistor === 'up' && button === 'to-supply') || (resistor === 'down' && button === 'to-ground');
}

// ---------- Checking a lesson's picture ----------

type Config = Record<string, unknown>;

function unknownFields(config: Config, allowed: string[], out: string[]) {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting this picture understands`);
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';
const isId = (v: unknown): v is string => typeof v === 'string' && /^\w+$/.test(v);
const close = (a: number, b: number) => Math.abs(a - b) <= 0.005 + 1e-9;

function flags(config: Config, names: string[], out: string[]) {
  for (const name of names) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
}

function oneOf(config: Config, name: string, choices: string[], out: string[]) {
  if (config[name] !== undefined && !choices.includes(config[name] as string)) out.push(`"${name}" must be one of: ${choices.join(', ')}`);
}

const DIODE_WAYS: DiodeWay[] = ['none', 'correct', 'backward'];

/** The coil circuit as a picture's settings describe it, with the diode it starts with. */
export function flybackSetup(config: Config = {}): FlybackSetup {
  const supply = isNumber(config.supply) ? config.supply : 12;
  const asked = config.diode === 'choose' ? config.startDiode : config.diode;
  return {
    supply,
    spike: isNumber(config.spike) ? config.spike : supply * 10,
    diode: DIODE_WAYS.includes(asked as DiodeWay) ? (asked as DiodeWay) : 'none',
    vf: isNumber(config.vf) ? config.vf : 0.7,
    damage: config.damage === true,
    rating: isNumber(config.rating) ? config.rating : 40,
  };
}

/** Problems with a `flyback` picture's settings, in plain words. An empty list means it is fine. */
export function checkFlyback(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['supply', 'spike', 'spikeText', 'diode', 'startDiode', 'vf', 'load', 'damage', 'rating', 'start', 'hide', 'still', 'expect'], out);
  flags(config, ['damage', 'hide', 'still'], out);
  oneOf(config, 'diode', [...DIODE_WAYS, 'choose'], out);
  oneOf(config, 'startDiode', DIODE_WAYS, out);
  oneOf(config, 'start', ['off', 'on', 'switched-off'], out);
  if (config.startDiode !== undefined && config.diode !== 'choose') out.push('"startDiode" only applies with diode: choose');
  if (config.supply !== undefined && (!isNumber(config.supply) || config.supply <= 0)) out.push('"supply" must be a positive voltage');
  if (config.vf !== undefined && (!isNumber(config.vf) || config.vf <= 0)) out.push('"vf" must be the diode\'s forward voltage');
  if (config.load !== undefined && (typeof config.load !== 'string' || !config.load || config.load.length > 14)) out.push('"load" must be a short name for the coil, such as "motor" or "relay coil"');
  if (config.spikeText !== undefined && (typeof config.spikeText !== 'string' || !config.spikeText)) out.push('"spikeText" must be a few words, such as "over 100 V"');
  if (config.rating !== undefined && (!isNumber(config.rating) || config.rating <= 0)) out.push('"rating" must be the most voltage the transistor can stand');
  if (config.rating !== undefined && config.damage !== true) out.push('"rating" only applies with damage: true');
  if (config.hide === true && config.still !== true && config.diode === 'choose') out.push('a hidden picture has no buttons, so diode: choose makes no sense with hide: true');
  const s = flybackSetup(config);
  if (config.spike !== undefined && !isNumber(config.spike)) out.push('"spike" must be a voltage');
  else if (s.spike < s.supply * 3) out.push(`the spike (${s.spike} V) should be far above the supply (${s.supply} V): make it at least three times as big`);
  if (s.damage && s.spike <= s.rating) out.push(`with damage: true the spike (${s.spike} V) must be above the transistor's rating (${s.rating} V)`);
  if (s.damage && s.rating <= s.supply + s.vf) out.push(`the transistor's rating (${s.rating} V) must be above the supply plus the diode's forward voltage, or even the diode could not save it`);
  if (config.expect !== undefined) {
    const peak = (config.expect as { peak?: unknown } | null)?.peak;
    if (!peak || typeof peak !== 'object' || Object.keys(peak).length === 0) out.push('"expect" must be { peak: { none: volts, correct: volts } }');
    else if (out.length === 0)
      for (const [way, volts] of Object.entries(peak as Record<string, unknown>)) {
        if (!DIODE_WAYS.includes(way as DiodeWay)) out.push(`"expect.peak" names "${way}", which is not none, correct or backward`);
        else {
          const got = flybackOff({ ...s, diode: way as DiodeWay }).peak;
          if (!isNumber(volts) || !close(got, volts)) out.push(`with diode "${way}" the voltage peaks at ${got} V, but the lesson expects ${String(volts)} V`);
        }
      }
  }
  return out;
}

/** The loads on a relay's contacts, read from a picture's settings. Missing names and kinds are filled in. */
export function relayLoads(config: Config = {}): RelayLoads {
  const raw = (config.loads ?? {}) as Record<string, Record<string, unknown> | undefined>;
  const read = (which: 'no' | 'nc'): RelayLoad | undefined => {
    const load = raw[which];
    if (!load || typeof load !== 'object') return undefined;
    const kind = load.kind === 'motor' ? 'motor' : 'lamp';
    return { id: isId(load.id) ? load.id : which, label: typeof load.label === 'string' ? load.label : kind, kind };
  };
  return { no: read('no'), nc: read('nc') };
}

/** Problems with a `relay` picture's settings, in plain words. An empty list means it is fine. */
export function checkRelay(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['control', 'supply', 'loads', 'names', 'trace', 'tap', 'start', 'hide', 'still', 'expect'], out);
  flags(config, ['names', 'trace', 'tap', 'hide', 'still'], out);
  oneOf(config, 'start', ['on', 'off'], out);
  for (const name of ['control', 'supply']) if (config[name] !== undefined && (!isNumber(config[name]) || (config[name] as number) <= 0)) out.push(`"${name}" must be a positive voltage`);
  if (config.trace === true && config.tap === true) out.push('use "trace" or "tap", not both: each gives a tap a different meaning');
  if (config.hide === true && (config.trace === true || config.tap === true)) out.push('a hidden picture cannot be tapped: drop "trace" and "tap" or drop "hide"');
  if (config.hide === true && config.names === true) out.push('"names" would give the answer away in a hidden picture');
  const raw = config.loads as Record<string, unknown> | undefined;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [...out, 'a relay picture needs "loads": { no: {...} } and, if you like, nc: {...}'];
  for (const key of Object.keys(raw)) if (key !== 'no' && key !== 'nc') out.push(`"loads.${key}" is not a contact: use "no" (normally open) or "nc" (normally closed)`);
  if (raw.no === undefined && raw.nc === undefined) out.push('"loads" needs something on "no" or "nc"');
  for (const which of ['no', 'nc'] as const) {
    const load = raw[which] as Record<string, unknown> | undefined;
    if (load === undefined) continue;
    if (!load || typeof load !== 'object' || !isId(load.id)) out.push(`the load on "${which}" needs an id made of letters and digits`);
    else {
      if (typeof load.label !== 'string' || !load.label || load.label.length > 12) out.push(`the load on "${which}" needs a short label`);
      else if (/^[A-D]$/.test(load.label)) out.push(`the load on "${which}" is labelled "${load.label}": don't label things A to D`);
      if (load.kind !== undefined && load.kind !== 'lamp' && load.kind !== 'motor') out.push(`the load on "${which}" must be a lamp or a motor`);
    }
  }
  const loads = relayLoads(config);
  if (loads.no && loads.nc && loads.no.id === loads.nc.id) out.push('the two loads share an id');
  if (config.expect !== undefined) {
    const claimed = config.expect as { off?: unknown; on?: unknown } | null;
    const lists = [claimed?.off, claimed?.on];
    if (!lists.every((l) => Array.isArray(l) && l.every((id) => typeof id === 'string'))) out.push('"expect" must be { off: [ids lit at rest], on: [ids lit when energized] }');
    else if (out.length === 0)
      for (const [word, energized] of [['off', false], ['on', true]] as const) {
        const got = relayLit(loads, energized);
        const want = (claimed as Record<string, string[]>)[word];
        if ([...got].sort().join() !== [...want].sort().join()) out.push(`with the coil ${word}, the working loads are [${got.join(', ')}], but the lesson expects [${want.join(', ')}]`);
      }
  }
  return out;
}

const PULLS: Pull[] = ['none', 'up', 'down'];

/** The button circuit as a picture's settings describe it, with the resistor it starts with. */
export function pullSetup(config: Config = {}): PullSetup {
  const supply = isNumber(config.supply) ? config.supply : 5;
  const asked = config.resistor === 'choose' ? config.startResistor : config.resistor;
  const resistor = PULLS.includes(asked as Pull) ? (asked as Pull) : 'none';
  const button: ButtonTo = config.button === 'to-supply' || config.button === 'to-ground' ? config.button : resistor === 'down' ? 'to-supply' : 'to-ground';
  const floats = Array.isArray(config.floats) && config.floats.every(isNumber) && config.floats.length > 0 ? (config.floats as number[]) : FLOAT_FRACTIONS.map((f) => Number((f * supply).toFixed(1)));
  return { supply, resistor, ohms: isNumber(config.ohms) ? config.ohms : 10_000, button, floats, high: isNumber(config.high) ? config.high : 0.7, low: isNumber(config.low) ? config.low : 0.3 };
}

/** Problems with a `pull` picture's settings, in plain words. An empty list means it is fine. */
export function checkPull(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['supply', 'resistor', 'startResistor', 'ohms', 'button', 'allowUseless', 'start', 'current', 'words', 'high', 'low', 'floats', 'hide', 'still', 'expect'], out);
  flags(config, ['allowUseless', 'current', 'words', 'hide', 'still'], out);
  oneOf(config, 'resistor', [...PULLS, 'choose'], out);
  oneOf(config, 'startResistor', PULLS, out);
  oneOf(config, 'button', ['to-ground', 'to-supply'], out);
  oneOf(config, 'start', ['pressed', 'released'], out);
  if (config.startResistor !== undefined && config.resistor !== 'choose') out.push('"startResistor" only applies with resistor: choose');
  if (config.supply !== undefined && (!isNumber(config.supply) || config.supply <= 0)) out.push('"supply" must be a positive voltage');
  if (config.ohms !== undefined && (!isNumber(config.ohms) || config.ohms <= 0)) out.push('"ohms" must be a positive resistance');
  for (const name of ['high', 'low']) if (config[name] !== undefined && (!isNumber(config[name]) || (config[name] as number) <= 0 || (config[name] as number) >= 1)) out.push(`"${name}" must be a fraction of the supply, between 0 and 1`);
  if (config.floats !== undefined && (!Array.isArray(config.floats) || config.floats.length < 3 || !config.floats.every(isNumber))) out.push('"floats" must be a list of at least three voltages');
  if (config.hide === true && config.still !== true && config.resistor === 'choose') out.push('a hidden picture has no buttons, so resistor: choose makes no sense with hide: true');
  if (out.length > 0) return out;
  const s = pullSetup(config);
  if (s.low >= s.high) out.push('"low" must be below "high"');
  if (s.floats.some((v) => v < 0 || v > s.supply)) out.push('every floating reading must lie between 0 V and the supply');
  if (new Set(s.floats.slice(0, 3)).size < 3) out.push('the first three floating readings should all differ, so the input is seen to wander');
  if (config.resistor !== 'choose' && isUseless(s.resistor, s.button) && config.allowUseless !== true)
    out.push(`a pull-${s.resistor} with a button ${s.button.replace('-', ' ')} does nothing when pressed: the reading never changes. Swap one of them, or add allowUseless: true if a question means to show this mistake`);
  if (config.current === true && s.resistor === 'none' && config.resistor !== 'choose') out.push('"current" shows the current through the resistor, and this picture has none');
  if (config.expect !== undefined) {
    const claimed = config.expect as { pressed?: unknown; released?: unknown; milliamps?: unknown } | null;
    if (!claimed || (claimed.pressed === undefined && claimed.released === undefined && claimed.milliamps === undefined)) out.push('"expect" must give pressed, released or milliamps');
    else {
      const pressed = pullReading(s, true);
      const released = pullReading(s, false);
      if (claimed.pressed !== undefined && (!isNumber(claimed.pressed) || !close(pressed.volts, claimed.pressed))) out.push(`pressed, the input reads ${pressed.volts} V, but the lesson expects ${String(claimed.pressed)} V`);
      if (claimed.released !== undefined) {
        if (released.floating ? claimed.released !== 'floating' : !isNumber(claimed.released) || !close(released.volts, claimed.released))
          out.push(`released, the input ${released.floating ? 'is floating' : `reads ${released.volts} V`}, but the lesson expects ${String(claimed.released)}${isNumber(claimed.released) ? ' V' : ''}`);
      }
      if (claimed.milliamps !== undefined && (!isNumber(claimed.milliamps) || !close(pressed.milliamps, claimed.milliamps))) out.push(`pressed, ${pressed.milliamps} mA flows in the resistor, but the lesson expects ${String(claimed.milliamps)} mA`);
    }
  }
  return out;
}

/** Every event these three pictures can send. */
export const LOADS_EVENTS: RegExp[] = [
  /^switch-(on|off)$/,
  /^(running|spike|clamped|short|damaged|replaced)$/,
  /^diode-(correct|backward|removed)$/,
  /^(energized|released)$/,
  /^(lit|dark)-\w+$/,
  /^trace-(control|load)$/,
  /^part-(coil|common|no|nc)$/,
  /^(press|release|floating|read-again)$/,
  /^reading-(high|low|undefined)$/,
  /^chose-(up|down|none)$/,
];
