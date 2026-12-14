/**
 * The sums behind two of Chapter 7's pictures: a transistor used as a switch,
 * and a water tap (the analogy for it).
 *
 * The transistor model is the simple one a beginner can check by hand:
 *   - the base needs 0.7 V before any base current flows;
 *   - base current = (voltage pushing it − 0.7 V) ÷ base resistor;
 *   - collector current = gain × base current, but never more than the rest of the
 *     circuit allows: (supply − 0.2 V) ÷ load resistance;
 *   - a fully-on transistor keeps 0.2 V across itself;
 *   - heat in the transistor = voltage across it × collector current (the base's small share is left out).
 */
import { plain } from './power';

export const VBE = 0.7;
export const VCE_SAT = 0.2;

export type BjtType = 'npn' | 'pnp';
export type BjtState = 'off' | 'active' | 'saturated';
export type LoadKind = 'lamp' | 'motor' | 'led' | 'resistor';
export type DriveMode = 'voltage' | 'current' | 'button';

/** The fixed parts of the circuit. */
export interface BjtCircuit {
  type: BjtType;
  supply: number;
  /** The load's resistance. For an LED load: its series resistor. */
  loadOhms: number;
  /** A fixed voltage the load takes before any current flows: an LED's forward voltage, else 0. */
  loadDrop: number;
  gain: number;
  /** True for the wrong layout with the load on the emitter side (NPN only). */
  follower: boolean;
}

/** How the base is being driven right now. */
export interface BjtDrive {
  mode: DriveMode;
  /** The control signal's voltage, measured from the bottom rail. */
  control: number;
  /** The base resistor, or null when the base is wired straight to the control signal. */
  baseOhms: number | null;
  /** In current mode: the base current, in microamps. */
  baseMicroamps: number;
  /** In button mode: whether the button is held down. */
  pressed: boolean;
}

export interface BjtResult {
  /** Base current in amps. Infinity when nothing limits it. */
  ib: number;
  /** Collector current (the load's current) in amps. */
  ic: number;
  /** Voltage across the transistor, collector to emitter. */
  vce: number;
  /** Voltage across the load. */
  loadVolts: number;
  state: BjtState;
  transistorWatts: number;
  loadWatts: number;
  /** True when the base is wired straight to a voltage above 0.7 V: nothing limits the base current. */
  unlimited: boolean;
}

const round = (n: number) => Number(n.toFixed(9));

/**
 * The voltage left to push current through the base resistor, after the base's own 0.7 V.
 * An NPN is pushed by the control voltage. A PNP is pushed by how far the control sits below the supply.
 * A button passes the control voltage to an NPN's base resistor, or joins a PNP's base resistor to the bottom rail.
 */
export function baseHeadroom(c: BjtCircuit, d: BjtDrive): number {
  if (d.mode === 'button' && !d.pressed) return 0;
  const control = d.mode === 'button' && c.type === 'pnp' ? 0 : d.control;
  const head = c.type === 'npn' ? control - VBE : c.supply - VBE - control;
  return Math.max(0, round(head));
}

/** The most current the load can ever carry: the transistor fully on, keeping 0.2 V for itself. */
export function saturationAmps(c: BjtCircuit): number {
  return Math.max(0, (c.supply - VCE_SAT - c.loadDrop) / c.loadOhms);
}

const OFF = (c: BjtCircuit): BjtResult => ({ ib: 0, ic: 0, vce: c.supply, loadVolts: 0, state: 'off', transistorWatts: 0, loadWatts: 0, unlimited: false });

/** Everything the picture shows, worked out from the circuit and its drive. */
export function solveBjt(c: BjtCircuit, d: BjtDrive): BjtResult {
  if (c.follower) return solveFollower(c, d);
  let ib: number;
  let unlimited = false;
  if (d.mode === 'current') ib = Math.max(0, d.baseMicroamps) / 1e6;
  else {
    const head = baseHeadroom(c, d);
    if (head <= 0) ib = 0;
    else if (d.baseOhms === null) {
      ib = Infinity;
      unlimited = true;
    } else ib = head / d.baseOhms;
  }
  const most = saturationAmps(c);
  if (ib <= 0 || most <= 0) return { ...OFF(c), ib: round(ib) };
  const wanted = c.gain * ib;
  const saturated = wanted >= most * (1 - 1e-9);
  const ic = saturated ? most : wanted;
  const vce = saturated ? VCE_SAT : c.supply - c.loadDrop - ic * c.loadOhms;
  const loadVolts = c.supply - vce;
  return { ib: unlimited ? Infinity : round(ib), ic: round(ic), vce: round(vce), loadVolts: round(loadVolts), state: saturated ? 'saturated' : 'active', transistorWatts: round(vce * ic), loadWatts: round(loadVolts * ic), unlimited };
}

/**
 * The wrong layout: the load between the emitter and the bottom rail.
 * The emitter can only rise to 0.7 V below the base, so the load never gets more than control − 0.7 V.
 */
function solveFollower(c: BjtCircuit, d: BjtDrive): BjtResult {
  const head = baseHeadroom(c, d);
  if (head <= 0) return OFF(c);
  const rb = d.baseOhms ?? 0;
  let ib = head / (rb + (c.gain + 1) * c.loadOhms);
  let ie = (c.gain + 1) * ib;
  let ve = ie * c.loadOhms;
  let state: BjtState = 'active';
  if (ve >= c.supply - VCE_SAT) {
    ve = c.supply - VCE_SAT;
    ie = ve / c.loadOhms;
    ib = rb > 0 ? Math.max(0, (head - ve) / rb) : ie / (c.gain + 1);
    state = 'saturated';
  }
  const vce = c.supply - ve;
  return { ib: round(ib), ic: round(ie), vce: round(vce), loadVolts: round(ve), state, transistorWatts: round(vce * ie), loadWatts: round(ve * ie), unlimited: false };
}

/** True when the base current is above what the transistor's base can take. */
export function baseOverLimit(result: BjtResult, maxBaseMilliamps: number | null): boolean {
  if (result.unlimited) return true;
  return maxBaseMilliamps !== null && result.ib * 1000 > maxBaseMilliamps * (1 + 1e-9);
}

/** What a burned-out transistor does: nothing. */
export function burntResult(c: BjtCircuit): BjtResult {
  return OFF(c);
}

/** The state in everyday words. */
export const STATE_WORDS: Record<BjtState, string> = { off: 'off', active: 'partly on', saturated: 'fully on' };

/** "50 µA", "0.43 mA", "12.5 mA": a base current in the unit that reads best. */
export function formatBaseAmps(amps: number): string {
  if (!Number.isFinite(amps)) return 'far too much';
  const micro = amps * 1e6;
  if (micro < 1000 - 1e-6) return `${plain(micro, micro < 10 ? 1 : 0)} µA`;
  return `${plain(amps * 1000, 2)} mA`;
}

/** "0 mA", "8.8 mA", "90 mA", "1.2 A": a load current in the unit that reads best. */
export function formatLoadAmps(amps: number): string {
  const mA = amps * 1000;
  if (mA >= 1000) return `${plain(amps, 2)} A`;
  return `${plain(mA, mA < 100 ? 1 : 0)} mA`;
}

/** "45 mW", "1.2 W". */
export function formatMilliwatts(watts: number): string {
  return watts < 1 ? `${plain(watts * 1000, watts < 0.01 ? 1 : 0)} mW` : `${plain(watts, 2)} W`;
}

// ---------- Reading a lesson's settings ----------

type Config = Record<string, unknown>;

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';
const numbers = (v: unknown): number[] => (Array.isArray(v) ? (v as unknown[]).filter(isNumber) : []);

export const LED_DROP: Record<string, number> = { red: 2, yellow: 2.1, green: 2.2, blue: 3, white: 3 };
export const SHOWABLE = ['base', 'collector', 'vce', 'power', 'loadPower', 'state'] as const;
export type Showable = (typeof SHOWABLE)[number];

export interface BjtLoad {
  kind: LoadKind;
  ohms: number;
  label?: string;
  /** LED loads: forward voltage (default by color, else 2 V). */
  vf?: number;
  color?: string;
}

export interface BjtSetup {
  circuit: BjtCircuit;
  load: BjtLoad;
  pair: boolean;
  drive: BjtDrive;
  /** Slider choices. Empty when there is no slider. */
  controls: number[];
  baseResistors: number[];
  baseCurrents: number[];
  show: Showable[];
  hotMilliwatts: number | null;
  maxBaseMilliamps: number | null;
}

/** The circuit and its starting drive, read from a picture's settings. */
export function bjtSetup(config: Config = {}): BjtSetup {
  const raw = (config.load ?? {}) as Record<string, unknown>;
  const kind = (['lamp', 'motor', 'led', 'resistor'] as const).find((k) => k === raw.kind) ?? 'lamp';
  const color = typeof raw.color === 'string' ? raw.color : undefined;
  const load: BjtLoad = { kind, ohms: isNumber(raw.ohms) && raw.ohms > 0 ? raw.ohms : 100, label: typeof raw.label === 'string' ? raw.label : undefined, color };
  if (kind === 'led') load.vf = isNumber(raw.vf) ? raw.vf : (color && LED_DROP[color]) || 2;
  const supply = isNumber(config.supply) ? config.supply : 9;
  const mode: DriveMode = config.drive === 'current' || config.drive === 'button' ? config.drive : 'voltage';
  const controls = mode === 'voltage' ? numbers(config.controls) : [];
  const baseResistors = mode === 'current' ? [] : numbers(config.baseResistors);
  const baseCurrents = mode === 'current' ? numbers(config.baseCurrents) : [];
  const type: BjtType = config.type === 'pnp' ? 'pnp' : 'npn';
  const none = config.baseResistor === 'none';
  const drive: BjtDrive = {
    mode,
    control: isNumber(config.control) ? config.control : (controls[0] ?? (mode === 'button' ? supply : 5)),
    baseOhms: none ? null : isNumber(config.baseResistor) ? config.baseResistor : (baseResistors[0] ?? 1000),
    baseMicroamps: isNumber(config.baseMicroamps) ? config.baseMicroamps : (baseCurrents[0] ?? 0),
    pressed: config.pressed === true,
  };
  const shown = Array.isArray(config.show) ? SHOWABLE.filter((s) => (config.show as unknown[]).includes(s)) : (['collector', 'state'] as Showable[]);
  return {
    circuit: { type, supply, loadOhms: load.ohms, loadDrop: load.vf ?? 0, gain: isNumber(config.gain) ? config.gain : 100, follower: config.layout === 'emitter-load' },
    load,
    pair: config.pair === true,
    drive,
    controls,
    baseResistors,
    baseCurrents,
    show: shown,
    hotMilliwatts: isNumber(config.hotMilliwatts) ? config.hotMilliwatts : null,
    maxBaseMilliamps: isNumber(config.maxBaseMilliamps) ? config.maxBaseMilliamps : none ? 50 : null,
  };
}

/** What the transistor is doing, including a burned-out one. */
export function bjtOutcome(setup: BjtSetup, circuit: BjtCircuit, drive: BjtDrive): { result: BjtResult; burnt: boolean } {
  const live = solveBjt(circuit, drive);
  const burnt = baseOverLimit(live, setup.maxBaseMilliamps);
  return { result: burnt ? burntResult(circuit) : live, burnt };
}

// ---------- Checking a lesson's picture ----------

function unknownFields(config: Config, allowed: string[], out: string[]) {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting this picture understands`);
}

function ascending(list: unknown, name: string, what: string, out: string[]): number[] {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length < 2 || !list.every((n) => isNumber(n) && n >= 0)) {
    out.push(`"${name}" must be a list of two or more ${what}`);
    return [];
  }
  if ((list as number[]).some((n, i) => i > 0 && n <= (list as number[])[i - 1])) out.push(`"${name}" must go from lowest to highest`);
  return list as number[];
}

const close = (got: number, want: number) => Math.abs(got - want) <= Math.max(Math.abs(want) * 0.005, 0.005) + 1e-9;

const BJT_FIELDS = ['type', 'pair', 'layout', 'supply', 'load', 'gain', 'drive', 'control', 'controls', 'baseResistor', 'baseResistors', 'baseMicroamps', 'baseCurrents', 'pressed', 'show', 'names', 'hotMilliwatts', 'maxBaseMilliamps', 'hide', 'still', 'expect'];
const EXPECT_FIELDS = ['type', 'control', 'baseResistor', 'baseMicroamps', 'pressed', 'base', 'collector', 'vce', 'loadVolts', 'power', 'loadPower', 'state', 'burnt', 'hot'];

/** Problems with a `bjtswitch` picture's settings, in plain words. An empty list means it is fine. */
export function checkBjtSwitch(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, BJT_FIELDS, out);
  for (const name of ['pair', 'names', 'hide', 'still', 'pressed']) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
  if (config.type !== undefined && config.type !== 'npn' && config.type !== 'pnp') out.push('"type" must be npn or pnp');
  if (config.layout !== undefined && config.layout !== 'normal' && config.layout !== 'emitter-load') out.push('"layout" must be normal or emitter-load');
  if (!isNumber(config.supply) || config.supply <= 0) out.push('"supply" must be the supply voltage');
  if (config.gain !== undefined && (!isNumber(config.gain) || config.gain <= 0)) out.push('"gain" must be a positive number');
  const mode = config.drive ?? 'voltage';
  if (mode !== 'voltage' && mode !== 'current' && mode !== 'button') out.push('"drive" must be voltage, current or button');

  const load = config.load as Record<string, unknown> | undefined;
  if (!load || typeof load !== 'object') out.push('the picture needs a "load": { kind, ohms }');
  else {
    unknownFields(load, ['kind', 'ohms', 'label', 'vf', 'color'], out);
    if (!['lamp', 'motor', 'led', 'resistor'].includes(load.kind as string)) out.push('the load\'s "kind" must be lamp, motor, led or resistor');
    if (!isNumber(load.ohms) || load.ohms <= 0) out.push('the load needs "ohms" (for an LED: its series resistor)');
    if (load.label !== undefined && (typeof load.label !== 'string' || /^[A-D]$/.test(load.label.trim()))) out.push('the load\'s label must be a word, and never a letter A to D');
    if (load.kind !== 'led' && (load.vf !== undefined || load.color !== undefined)) out.push('"vf" and "color" only apply to an LED load');
    if (load.color !== undefined && !(String(load.color) in LED_DROP)) out.push('an LED load\'s color must be red, yellow, green, blue or white');
    if (load.vf !== undefined && (!isNumber(load.vf) || load.vf <= 0)) out.push('an LED load\'s "vf" must be its forward voltage');
  }

  const controls = ascending(config.controls, 'controls', 'control voltages', out);
  const baseResistors = ascending(config.baseResistors, 'baseResistors', 'resistances', out);
  const baseCurrents = ascending(config.baseCurrents, 'baseCurrents', 'base currents in microamps', out);
  const none = config.baseResistor === 'none';
  if (config.baseResistor !== undefined && !none && (!isNumber(config.baseResistor) || config.baseResistor <= 0)) out.push('"baseResistor" must be a resistance in ohms, or none');
  if (config.control !== undefined && (!isNumber(config.control) || config.control < 0)) out.push('"control" must be a voltage of zero or more');
  if (config.baseMicroamps !== undefined && (!isNumber(config.baseMicroamps) || config.baseMicroamps < 0)) out.push('"baseMicroamps" must be zero or more');

  if (mode === 'current') {
    for (const key of ['control', 'controls', 'baseResistor', 'baseResistors', 'pressed', 'maxBaseMilliamps']) if (config[key] !== undefined) out.push(`"${key}" does not apply with drive: current`);
    if (config.baseMicroamps === undefined && baseCurrents.length === 0) out.push('drive: current needs "baseMicroamps" or a "baseCurrents" list');
    if (isNumber(config.baseMicroamps) && baseCurrents.length > 0 && !baseCurrents.includes(config.baseMicroamps)) out.push(`the starting base current ${config.baseMicroamps} µA is not one of the choices`);
  } else {
    for (const key of ['baseMicroamps', 'baseCurrents']) if (config[key] !== undefined) out.push(`"${key}" only applies with drive: current`);
    if (config.baseResistor === undefined && baseResistors.length === 0) out.push('the picture needs a "baseResistor" (ohms, or none) or a "baseResistors" list');
    if (none && baseResistors.length > 0) out.push('baseResistor: none cannot have a "baseResistors" slider');
    if (isNumber(config.baseResistor) && baseResistors.length > 0 && !baseResistors.includes(config.baseResistor)) out.push(`the starting base resistor ${config.baseResistor} Ω is not one of the choices`);
    if (mode === 'button') {
      if (config.controls !== undefined) out.push('"controls" does not apply with drive: button');
    } else {
      if (config.pressed !== undefined) out.push('"pressed" only applies with drive: button');
      if (config.control === undefined && controls.length === 0) out.push('drive: voltage needs "control" or a "controls" list');
      if (isNumber(config.control) && controls.length > 0 && !controls.includes(config.control)) out.push(`the starting control voltage ${config.control} V is not one of the choices`);
    }
  }

  if (config.pair === true) {
    if (mode !== 'voltage') out.push('a pair needs drive: voltage, so both transistors see the same signal');
    if (none) out.push('a pair needs a real base resistor');
    if (config.layout === 'emitter-load') out.push('a pair cannot use the emitter-load layout');
  }
  if (config.layout === 'emitter-load') {
    if (config.type === 'pnp') out.push('the emitter-load layout is drawn for an NPN only');
    if (load?.kind === 'led') out.push('the emitter-load layout cannot have an LED load');
    if (mode === 'current') out.push('the emitter-load layout needs drive: voltage or button');
  }
  if (config.show !== undefined && (!Array.isArray(config.show) || !(config.show as unknown[]).every((s) => (SHOWABLE as readonly unknown[]).includes(s)))) out.push(`"show" must be a list drawn from: ${SHOWABLE.join(', ')}`);
  if (config.hotMilliwatts !== undefined && (!isNumber(config.hotMilliwatts) || config.hotMilliwatts <= 0)) out.push('"hotMilliwatts" must be a positive power in milliwatts');
  if (config.maxBaseMilliamps !== undefined && (!isNumber(config.maxBaseMilliamps) || config.maxBaseMilliamps <= 0)) out.push('"maxBaseMilliamps" must be a positive current in milliamps');

  if (config.expect !== undefined && out.length === 0) {
    const setup = bjtSetup(config);
    const list = Array.isArray(config.expect) ? (config.expect as Record<string, unknown>[]) : [config.expect as Record<string, unknown>];
    list.forEach((claim, i) => {
      const where = list.length > 1 ? `expect ${i + 1}: ` : 'expect: ';
      if (!claim || typeof claim !== 'object') return void out.push(`${where}must be a set of readings`);
      unknownFields(claim, EXPECT_FIELDS, out);
      if (setup.pair && claim.type !== 'npn' && claim.type !== 'pnp') return void out.push(`${where}in a pair, say which transistor with type: npn or type: pnp`);
      if (!setup.pair && claim.type !== undefined) return void out.push(`${where}"type" only applies to a pair`);
      const drive: BjtDrive = { ...setup.drive };
      if (claim.control !== undefined) {
        if (!isNumber(claim.control) || (setup.controls.length > 0 && !setup.controls.includes(claim.control))) return void out.push(`${where}control ${String(claim.control)} is not one of the slider's choices`);
        drive.control = claim.control;
      }
      if (claim.baseResistor !== undefined) {
        if (!isNumber(claim.baseResistor) || !setup.baseResistors.includes(claim.baseResistor)) return void out.push(`${where}baseResistor ${String(claim.baseResistor)} is not one of the slider's choices`);
        drive.baseOhms = claim.baseResistor;
      }
      if (claim.baseMicroamps !== undefined) {
        if (!isNumber(claim.baseMicroamps) || !setup.baseCurrents.includes(claim.baseMicroamps)) return void out.push(`${where}baseMicroamps ${String(claim.baseMicroamps)} is not one of the slider's choices`);
        drive.baseMicroamps = claim.baseMicroamps;
      }
      if (claim.pressed !== undefined) {
        if (typeof claim.pressed !== 'boolean' || drive.mode !== 'button') return void out.push(`${where}"pressed" must be true or false, with drive: button`);
        drive.pressed = claim.pressed;
      }
      const circuit = setup.pair ? { ...setup.circuit, type: claim.type as BjtType } : setup.circuit;
      const { result, burnt } = bjtOutcome(setup, circuit, drive);
      const hot = setup.hotMilliwatts !== null && result.transistorWatts * 1000 > setup.hotMilliwatts;
      const sums: [string, number, string][] = [
        ['base', result.ib * 1000, 'mA'],
        ['collector', result.ic * 1000, 'mA'],
        ['vce', result.vce, 'V'],
        ['loadVolts', result.loadVolts, 'V'],
        ['power', result.transistorWatts * 1000, 'mW'],
        ['loadPower', result.loadWatts * 1000, 'mW'],
      ];
      for (const [name, got, unit] of sums) {
        if (claim[name] === undefined) continue;
        if (!isNumber(claim[name])) out.push(`${where}"${name}" must be a number (in ${unit})`);
        else if (!close(got, claim[name] as number)) out.push(`${where}"${name}" works out as ${plain(got, 3)} ${unit}, but the lesson expects ${String(claim[name])} ${unit}`);
      }
      if (claim.state !== undefined && claim.state !== result.state) out.push(`${where}the transistor is "${result.state}", but the lesson expects "${String(claim.state)}"`);
      if (claim.burnt !== undefined && claim.burnt !== burnt) out.push(`${where}the transistor ${burnt ? 'burns out' : 'does not burn out'}, but the lesson expects the opposite`);
      if (claim.hot !== undefined && claim.hot !== hot) out.push(`${where}the transistor ${hot ? 'is' : 'is not'} above its heat limit, but the lesson expects the opposite`);
    });
  }
  return out;
}

// ---------- The water tap ----------

export type TapState = 'shut' | 'partway' | 'open';

/** What the tap is doing at a handle position from 0 (shut) to 100 (wide open). */
export function tapState(level: number): TapState {
  return level <= 0 ? 'shut' : level >= 100 ? 'open' : 'partway';
}

/**
 * How much the tap itself wastes, from 0 to 1. Shut, no water moves. Wide open, the tap holds
 * nothing back. In between it holds back pressure while water rushes through: worst at half open.
 */
export function tapWaste(level: number): number {
  const f = Math.min(100, Math.max(0, level)) / 100;
  return Number((4 * f * (1 - f)).toFixed(6));
}

export interface TapSetup {
  levels: number[];
  start: number;
}

export function tapSetup(config: Config = {}): TapSetup {
  const levels = numbers(config.levels).length > 0 ? numbers(config.levels) : [0, 25, 50, 75, 100];
  return { levels, start: isNumber(config.start) ? config.start : levels[0] };
}

/** Problems with a `tap` picture's settings, in plain words. An empty list means it is fine. */
export function checkTap(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['levels', 'start', 'names', 'terminals', 'tap', 'heat', 'hide', 'still', 'expect'], out);
  for (const name of ['names', 'terminals', 'tap', 'heat', 'hide', 'still']) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
  if (config.levels !== undefined) {
    const list = config.levels;
    if (!Array.isArray(list) || list.length < 2 || !list.every((n) => isNumber(n) && n >= 0 && n <= 100)) out.push('"levels" must be a list of two or more handle positions from 0 (shut) to 100 (wide open)');
    else if ((list as number[]).some((n, i) => i > 0 && n <= (list as number[])[i - 1])) out.push('"levels" must go from lowest to highest');
  }
  const { levels, start } = tapSetup(config);
  if (config.start !== undefined && (!isNumber(config.start) || !levels.includes(config.start))) out.push(`the starting position ${String(config.start)} is not one of the choices`);
  if (config.terminals === true && config.names !== true && config.tap !== true) out.push('"terminals" adds the transistor words to the names, so it needs names: true or tap: true');
  if (config.hide === true && (config.names === true || config.heat === true)) out.push('"hide" is for questions: it cannot be combined with names or heat');
  if (config.expect !== undefined) {
    if (config.expect !== 'shut' && config.expect !== 'partway' && config.expect !== 'open') out.push('"expect" must be shut, partway or open');
    else if (out.length === 0 && tapState(start) !== config.expect) out.push(`the tap starts out "${tapState(start)}", but the lesson expects "${config.expect}"`);
  }
  return out;
}

/** Every event these two pictures can send. */
export const BJT_EVENTS: RegExp[] = [
  /^(on|off|saturated|active|hot|burnt|replaced|press|release|slide)$/,
  /^(npn|pnp)-(on|off|saturated|active)$/,
  /^control-\d+(\.\d+)?$/,
  /^rb-\d+(\.\d+)?$/,
  /^ib-\d+(\.\d+)?$/,
  /^level-\d+(\.\d+)?$/,
  /^(shut|open|partway|hiss)$/,
  /^part-(inlet|outlet|handle)$/,
];
