/**
 * The sums behind two of Chapter 7's pictures: a MOSFET switching a load (`mosswitch`),
 * and transistor symbols and packages with their terminals (`transparts`).
 *
 * The MOSFET model is deliberately simple. Lesson writers should know its three rules:
 *   1. Gate voltage below the threshold `vth`: off. No current at all.
 *   2. Gate voltage at or above `vFull`: fully on. The channel is a small resistance, `ron`.
 *   3. In between: partly on. The channel resistance falls smoothly from 1,000 × ron (at the threshold)
 *      to ron (at vFull), by the same factor for every equal step of gate voltage:
 *        ohms = ron × 1000 ^ (1 − (gate − vth) ÷ (vFull − vth))
 *      With vth 2 V, vFull 4.5 V and ron 0.1 Ω that is 100 Ω at 2 V, 25 Ω at 2.5 V, 6.3 Ω at 3 V,
 *      1.6 Ω at 3.5 V, 0.4 Ω at 4 V and 0.1 Ω at 4.5 V and above.
 * The load is treated as a plain resistance (a lamp, a motor and an LED-with-its-resistor all are), so
 *   current = supply ÷ (load + channel), voltage across the MOSFET = current × channel,
 *   heat in the MOSFET = current² × channel.
 * The gate takes no current in this model. Say "almost none" or "about 0" in lessons.
 */
import { plain } from './power';

// ---------- The MOSFET switch ----------

export type MosState = 'off' | 'partly' | 'on';
export type LoadKind = 'lamp' | 'motor' | 'led' | 'resistor';
export const LOAD_KINDS: LoadKind[] = ['lamp', 'motor', 'led', 'resistor'];

export interface MosPart {
  /** Threshold voltage: below this gate voltage the MOSFET is off. */
  vth: number;
  /** The gate voltage at which it is fully on. */
  vFull: number;
  /** Its resistance when fully on, in ohms. */
  ron: number;
}

export interface MosSetup extends MosPart {
  supply: number;
  loadOhms: number;
}

export interface MosResult {
  state: MosState;
  /** The channel's resistance. Infinity when off. */
  ohms: number;
  /** Current through the load and the MOSFET, in amps. */
  amps: number;
  /** Voltage across the MOSFET, drain to source. */
  vds: number;
  /** Voltage across the load. */
  loadVolts: number;
  /** Heat made in the MOSFET, in watts. */
  watts: number;
  /** The current as a share of the fully-on current, 0 to 1: how brightly a lamp glows. */
  share: number;
}

/** How steeply the channel resistance falls between the threshold and fully on. */
const SPAN = 1000;
const SLACK = 1e-9;

export function mosState(part: MosPart, gate: number): MosState {
  if (gate < part.vth - SLACK) return 'off';
  return gate >= part.vFull - SLACK ? 'on' : 'partly';
}

/** The channel's resistance at a gate voltage. Infinity when off. */
export function channelOhms(part: MosPart, gate: number): number {
  const state = mosState(part, gate);
  if (state === 'off') return Infinity;
  if (state === 'on') return part.ron;
  const done = (gate - part.vth) / (part.vFull - part.vth);
  return part.ron * SPAN ** (1 - done);
}

/** Everything about the circuit at one gate voltage. */
export function mosSwitch(setup: MosSetup, gate: number): MosResult {
  const state = mosState(setup, gate);
  const ohms = channelOhms(setup, gate);
  if (state === 'off') return { state, ohms, amps: 0, vds: setup.supply, loadVolts: 0, watts: 0, share: 0 };
  const amps = setup.supply / (setup.loadOhms + ohms);
  const full = setup.supply / (setup.loadOhms + setup.ron);
  return { state, ohms, amps, vds: amps * ohms, loadVolts: amps * setup.loadOhms, watts: amps * amps * ohms, share: amps / full };
}

/** The most heat the MOSFET could ever make with this load: when its resistance equals the load's. */
export function worstWatts(setup: MosSetup): number {
  return (setup.supply * setup.supply) / (4 * setup.loadOhms);
}

/**
 * A made-up, repeating run of gate voltages for a gate with nothing connected while a finger is near,
 * as shares of `vFull`. It visits off, partly on and fully on in no tidy order. The picture steps
 * through it about twice a second; when the finger is taken away the gate keeps whatever it had.
 */
export const FINGER_STEPS = [0.9, 0.3, 1.2, 0.55, 0.1, 1.0, 0.7, 0.2];

/** The stray gate voltage at one step of the finger's run. */
export function fingerVolts(part: MosPart, step: number): number {
  const n = FINGER_STEPS.length;
  return Number((FINGER_STEPS[((step % n) + n) % n] * part.vFull).toFixed(2));
}

/** What a bipolar transistor's base would take from the same control voltage through a base resistor, in mA. */
export function baseMilliamps(control: number, baseOhms: number): number {
  return Math.max(0, ((control - 0.7) / baseOhms) * 1000);
}

/** "about 0", "350 mA", "1.94 A". */
export function formatAmps(amps: number): string {
  if (Math.abs(amps) < 0.00005) return 'about 0';
  if (Math.abs(amps) < 1) return `${Number((amps * 1000).toPrecision(3)).toLocaleString('en-US')} mA`;
  return `${plain(amps)} A`;
}

/** "about 0 W", "45 mW", "5.9 W". */
export function formatHeat(watts: number): string {
  if (watts < 0.0005) return 'about 0 W';
  if (watts < 1) return `${Number((watts * 1000).toPrecision(2)).toLocaleString('en-US')} mW`;
  return `${plain(watts, 1)} W`;
}

/** "12 V", "0.19 V", "5.96 V". */
export function formatVolts(volts: number): string {
  return `${plain(volts, 2)} V`;
}

/** "0.1 Ω", "6.3 Ω", "100 Ω". */
export function formatChannel(ohms: number): string {
  if (!Number.isFinite(ohms)) return 'no path';
  return `${Number(ohms.toPrecision(2)).toLocaleString('en-US')} Ω`;
}

export const STATE_WORDS: Record<MosState, string> = { off: 'off', partly: 'partly on', on: 'fully on' };

// ---------- Transistor terminals ----------

export type TransKind = 'npn' | 'pnp' | 'nmos';
export const TRANS_KINDS: TransKind[] = ['npn', 'pnp', 'nmos'];
export type Terminal = 'base' | 'collector' | 'emitter' | 'gate' | 'drain' | 'source';

/** A transistor's three terminals: the control one first, then where the main current comes in, then where it leaves (for NPN and N-channel). */
export function terminalsOf(kind: TransKind): [Terminal, Terminal, Terminal] {
  return kind === 'nmos' ? ['gate', 'drain', 'source'] : ['base', 'collector', 'emitter'];
}

export const TRANS_NAMES: Record<TransKind, string> = { npn: 'NPN transistor', pnp: 'PNP transistor', nmos: 'N-channel MOSFET' };

/** One sentence on what a terminal does, for the line under the picture. */
export function terminalNote(kind: TransKind, terminal: Terminal): string {
  if (terminal === 'base') return kind === 'pnp' ? 'That is the base: the control terminal. Pulling a small current out of it switches a PNP on.' : 'That is the base: the control terminal. A small current in here switches the transistor on.';
  if (terminal === 'gate') return 'That is the gate: the control terminal. It is worked by voltage and takes almost no current.';
  if (terminal === 'collector') return kind === 'pnp' ? 'That is the collector: in a PNP the main current leaves here.' : 'That is the collector: the main current comes in here.';
  if (terminal === 'emitter') return kind === 'pnp' ? 'That is the emitter, the one with the arrow. In a PNP the main current comes in here.' : 'That is the emitter, the one with the arrow. The main current leaves here.';
  if (terminal === 'drain') return 'That is the drain: the main current comes in here.';
  return 'That is the source: the main current leaves here.';
}

// ---------- Checking a lesson's picture ----------

type Config = Record<string, unknown>;

function unknownFields(config: Config, allowed: string[], out: string[]) {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting this picture understands`);
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const positive = (v: unknown): v is number => isNumber(v) && v > 0;
const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';

export const READOUTS = ['gate', 'gateCurrent', 'current', 'vds', 'power', 'state', 'ohms'] as const;
export type Readout = (typeof READOUTS)[number];

export type Drive = 'slider' | 'control' | 'floating' | 'fixed';

export interface MosConfig extends MosSetup {
  loadKind: LoadKind;
  loadLabel: string;
  drive: Drive;
  /** Slider values, lowest first (slider drive only). */
  gateValues: number[];
  /** The gate voltage the picture starts at. */
  startGate: number;
  /** The control voltage a button or switch connects (control drive only). */
  control: number;
  toggle: boolean;
  finger: boolean;
  /** 'none', 'fitted' from the start, or 'add': the learner can fit it. */
  pulldown: 'none' | 'fitted' | 'add';
  maxWatts: number | null;
  show: Readout[];
  baseOhms: number | null;
  hide: boolean;
  names: boolean;
}

/** A `mosswitch` picture's settings with every default filled in. */
export function mosConfig(config: Config = {}): MosConfig {
  const load = (config.load ?? {}) as { kind?: LoadKind; ohms?: number; label?: string };
  const gateValues = Array.isArray(config.gate) ? (config.gate as number[]) : [];
  const drive: Drive = gateValues.length > 0 ? 'slider' : isNumber(config.control) ? 'control' : config.floating === true ? 'floating' : 'fixed';
  const loadKind = LOAD_KINDS.includes(load.kind as LoadKind) ? (load.kind as LoadKind) : 'lamp';
  const compare = config.compare as { baseOhms?: number } | undefined;
  return {
    supply: isNumber(config.supply) ? config.supply : 12,
    loadOhms: isNumber(load.ohms) ? load.ohms : 6,
    loadKind,
    loadLabel: typeof load.label === 'string' ? load.label : loadKind === 'led' ? 'LED' : loadKind,
    vth: isNumber(config.vth) ? config.vth : 2,
    vFull: isNumber(config.vFull) ? config.vFull : 4.5,
    ron: isNumber(config.ron) ? config.ron : 0.1,
    drive,
    gateValues,
    startGate: isNumber(config.startGate) ? config.startGate : drive === 'slider' ? gateValues[0] : 0,
    control: isNumber(config.control) ? config.control : 0,
    toggle: config.switch === true,
    finger: config.finger === true,
    pulldown: config.pulldown === true ? 'fitted' : config.pulldown === 'add' ? 'add' : 'none',
    maxWatts: isNumber(config.maxWatts) ? config.maxWatts : null,
    show: Array.isArray(config.show) ? (config.show as Readout[]) : ['gate', 'current', 'state'],
    baseOhms: compare && isNumber(compare.baseOhms) ? compare.baseOhms : null,
    hide: config.hide === true,
    names: config.names === true,
  };
}

interface Claim {
  at?: unknown;
  state?: unknown;
  amps?: unknown;
  vds?: unknown;
  watts?: unknown;
  ohms?: unknown;
  hot?: unknown;
  baseMilliamps?: unknown;
}

const near = (got: number, want: number) => Math.abs(got - want) <= Math.abs(got) * 0.02 + 1e-6;

/** Problems with a `mosswitch` picture's settings, in plain words. An empty list means it is fine. */
export function checkMosSwitch(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['supply', 'load', 'vth', 'vFull', 'ron', 'gate', 'startGate', 'control', 'switch', 'floating', 'finger', 'pulldown', 'maxWatts', 'show', 'compare', 'hide', 'names', 'expect'], out);
  for (const name of ['switch', 'floating', 'finger', 'hide', 'names']) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
  for (const name of ['supply', 'vth', 'vFull', 'ron', 'maxWatts']) if (config[name] !== undefined && !positive(config[name])) out.push(`"${name}" must be a positive number`);
  const c = mosConfig(config);
  if (c.vFull <= c.vth) out.push('"vFull" (the gate voltage for fully on) must be higher than "vth" (the threshold)');
  if (config.load !== undefined) {
    const load = config.load as Record<string, unknown>;
    if (!load || typeof load !== 'object') out.push('"load" must be { kind, ohms, label }');
    else {
      unknownFields(load, ['kind', 'ohms', 'label'], out);
      if (load.kind !== undefined && !LOAD_KINDS.includes(load.kind as LoadKind)) out.push(`the load's kind must be one of ${LOAD_KINDS.join(', ')}`);
      if (load.ohms !== undefined && !positive(load.ohms)) out.push('the load\'s "ohms" must be a positive number');
      if (load.label !== undefined && (typeof load.label !== 'string' || /^[A-D]$/.test(load.label.trim()))) out.push('the load\'s label must be a word or two, and not a letter A to D');
    }
  }
  // Exactly one way of driving the gate.
  const ways = [config.gate !== undefined, config.control !== undefined, config.floating === true].filter(Boolean).length;
  if (ways > 1) out.push('choose one way to drive the gate: "gate" (a slider), "control" (a button) or "floating: true"');
  if (config.gate !== undefined) {
    const list = config.gate;
    if (!Array.isArray(list) || list.length === 0 || !list.every((v) => isNumber(v) && v >= 0)) out.push('"gate" must be a list of gate voltages of zero or more');
    else {
      if (list.some((v, i) => i > 0 && v <= list[i - 1])) out.push('"gate" must go from lowest to highest');
      if (config.startGate !== undefined && !list.includes(config.startGate)) out.push(`the starting gate voltage ${String(config.startGate)} is not one of the choices`);
    }
  } else if (config.startGate !== undefined && (!isNumber(config.startGate) || config.startGate < 0)) out.push('"startGate" must be a gate voltage of zero or more');
  if (config.control !== undefined && !positive(config.control)) out.push('"control" must be the control voltage the button connects, such as 5');
  if (config.switch === true && config.control === undefined) out.push('"switch" turns the control button into a switch, so it needs "control"');
  if (config.finger === true && c.drive !== 'floating' && c.drive !== 'control') out.push('"finger" needs a gate that can be left unconnected: "floating: true" or "control"');
  if (config.pulldown !== undefined) {
    if (config.pulldown !== true && config.pulldown !== false && config.pulldown !== 'add') out.push('"pulldown" must be true (fitted) or "add" (the learner fits it)');
    else if (config.pulldown !== false && c.drive !== 'floating' && c.drive !== 'control') out.push('a pull-down resistor only matters with "floating: true" or "control"');
  }
  if (config.pulldown === true && c.drive !== 'control' && isNumber(config.startGate) && config.startGate > 0) out.push('with a pull-down fitted and nothing driving it, the gate sits at 0 V: leave "startGate" out');
  if (config.show !== undefined) {
    if (!Array.isArray(config.show) || !config.show.every((s) => (READOUTS as readonly string[]).includes(String(s)))) out.push(`"show" must be a list from: ${READOUTS.join(', ')}`);
  }
  if (config.hide === true && config.show !== undefined && (config.show as unknown[]).length > 0) out.push('"hide" leaves every reading out, so don\'t also list readings in "show"');
  if (config.compare !== undefined) {
    const compare = config.compare as Record<string, unknown>;
    if (!compare || !positive(compare.baseOhms)) out.push('"compare" must be { baseOhms: the bipolar transistor\'s base resistor }');
    if (c.drive === 'floating' || c.drive === 'fixed') out.push('"compare" needs a control voltage: use "gate" or "control"');
  }
  if (config.expect !== undefined && out.length === 0) {
    const claims = (Array.isArray(config.expect) ? config.expect : [config.expect]) as Claim[];
    for (const claim of claims) {
      if (!claim || typeof claim !== 'object') {
        out.push('"expect" must be { at, state, amps, vds, watts, ohms, hot, baseMilliamps }, or a list of those');
        continue;
      }
      unknownFields(claim as Config, ['at', 'state', 'amps', 'vds', 'watts', 'ohms', 'hot', 'baseMilliamps'], out);
      const at = claim.at === undefined ? c.startGate : claim.at;
      if (!isNumber(at) || at < 0) {
        out.push('"expect.at" must be a gate voltage');
        continue;
      }
      const got = mosSwitch(c, at);
      const where = `with ${at} V on the gate`;
      if (claim.state !== undefined && claim.state !== got.state) out.push(`${where} the MOSFET is "${got.state}", but the lesson expects "${String(claim.state)}"`);
      const numbers: [keyof Claim, number, string][] = [
        ['amps', got.amps, 'A'],
        ['vds', got.vds, 'V across the MOSFET'],
        ['watts', got.watts, 'W in the MOSFET'],
        ['ohms', got.ohms, 'Ω of channel'],
      ];
      for (const [key, value, unit] of numbers) {
        const want = claim[key];
        if (want === undefined) continue;
        if (!isNumber(want) || !Number.isFinite(value) || !near(value, want)) out.push(`${where} there are ${Number.isFinite(value) ? Number(value.toPrecision(4)) : 'no'} ${unit}, but the lesson expects ${String(want)}`);
      }
      if (claim.hot !== undefined) {
        if (c.maxWatts === null) out.push('"expect.hot" needs "maxWatts"');
        else if ((got.watts > c.maxWatts) !== claim.hot) out.push(`${where} the MOSFET makes ${Number(got.watts.toPrecision(3))} W against a ${c.maxWatts} W limit, so hot is ${String(got.watts > c.maxWatts)}, but the lesson expects ${String(claim.hot)}`);
      }
      if (claim.baseMilliamps !== undefined) {
        if (c.baseOhms === null) out.push('"expect.baseMilliamps" needs "compare"');
        else if (!isNumber(claim.baseMilliamps) || !near(baseMilliamps(at, c.baseOhms), claim.baseMilliamps)) out.push(`${where} the bipolar base would take ${Number(baseMilliamps(at, c.baseOhms).toPrecision(4))} mA, but the lesson expects ${String(claim.baseMilliamps)}`);
      }
    }
  }
  return out;
}

export interface TransItem {
  id: string;
  kind: TransKind;
  label?: string;
  /** The package's legs, left to right as you face the flat side. Real parts differ, so the lesson must say. */
  legs?: Terminal[];
}

/** Problems with a `transparts` picture's settings, in plain words. An empty list means it is fine. */
export function checkTransParts(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['items', 'symbol', 'package', 'names', 'arrow', 'hide', 'tap', 'pins'], out);
  for (const name of ['symbol', 'package', 'names', 'arrow', 'hide', 'tap', 'pins']) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
  const items = config.items as { id?: unknown; kind?: unknown; label?: unknown; legs?: unknown }[] | undefined;
  if (!Array.isArray(items) || items.length < 1 || items.length > 3) return [...out, '"items" must list one to three transistors'];
  if (new Set(items.map((i) => i.id)).size !== items.length) out.push('two transistors share an id');
  const showSymbol = config.symbol !== false;
  const showPackage = config.package === true;
  if (!showSymbol && !showPackage) out.push('with "symbol: false" there is nothing to draw unless "package: true"');
  for (const item of items) {
    const name = `transistor "${String(item.id)}"`;
    if (typeof item.id !== 'string' || !/^\w+$/.test(item.id)) out.push('every transistor needs an id (letters and digits)');
    if (!TRANS_KINDS.includes(item.kind as TransKind)) {
      out.push(`${name}: kind must be npn, pnp or nmos`);
      continue;
    }
    if (item.label !== undefined && typeof item.label !== 'string') out.push(`${name}: "label" must be text`);
    if (item.label !== undefined && /^[A-D]$/.test(String(item.label).trim())) out.push(`${name}: don't label parts A to D; answer options use those letters`);
    if (item.legs !== undefined) {
      const want = [...terminalsOf(item.kind as TransKind)].sort().join();
      if (!Array.isArray(item.legs) || [...(item.legs as string[])].sort().join() !== want) out.push(`${name}: "legs" must list ${terminalsOf(item.kind as TransKind).join(', ')} once each, left to right facing the flat side`);
      if (!showPackage) out.push(`${name}: "legs" only shows with "package: true"`);
    }
  }
  const kinds = items.map((i) => i.kind);
  if (config.hide === true && (config.names === true || config.arrow === true)) out.push('"hide" leaves the names and the arrow note out, so don\'t also ask for them');
  if (config.arrow === true && !kinds.some((k) => k === 'npn' || k === 'pnp')) out.push('"arrow" points out the emitter arrow, so it needs an NPN or a PNP');
  if (config.arrow === true && !showSymbol) out.push('"arrow" points out the arrow on the symbol, so it needs the symbol');
  if (config.pins === true && items.length !== 1) out.push('"pins" works with a single transistor');
  if (config.pins === true && config.tap === true) out.push('use "tap" or "pins", not both');
  if (config.pins === true && !showSymbol && items.length === 1 && items[0].legs === undefined) out.push('"pins" on a package alone needs "legs", so each leg has a name');
  if (config.tap === true && items.length < 2) out.push('"tap" chooses between transistors, so it needs at least two');
  return out;
}

/** Every event the two pictures can send. */
export const MOSFET_EVENTS: RegExp[] = [
  /^gate-\d+(\.\d+)?$/,
  /^(on|off|partly|hot|press|release|finger-near|finger-away|flicker|steady|stuck-on|pulldown-added|pulldown-removed)$/,
  /^pin-(base|collector|emitter|gate|drain|source)$/,
  /^part-\w+$/,
];
