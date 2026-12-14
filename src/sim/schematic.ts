/**
 * Circuit diagrams (schematics) drawn on a grid.
 *
 * A lesson describes a diagram as wires and parts placed on grid points.
 * This file works out what is connected to what, the way a reader of the
 * diagram would: wires that meet at a corner, a T or a dot are joined;
 * wires that merely cross are not. It then hands the circuit to the solver.
 */
import { solve, type Element } from './solver';

export type SchematicKind = 'battery' | 'resistor' | 'lamp' | 'switch' | 'button' | 'led' | 'ground' | 'meter' | 'voltmeter' | 'fuse' | 'capacitor';

export interface SchematicPart {
  id: string;
  kind: SchematicKind;
  /** From one terminal to the other, in grid points. A battery runs from + to −. Ground uses only the first point. */
  at: [number, number, number, number];
  label?: string;
  /** Put the label on the other side of the part. */
  flip?: boolean;
  ohms?: number;
  volts?: number;
  /** Switch or button: is it closed at the start? */
  closed?: boolean;
  /** Resistor or lamp: the most power it can turn into heat without overheating, in watts. */
  maxWatts?: number;
  /** Fuse: the current above which it blows, in amps. */
  maxAmps?: number;
  /** Capacitor: draw the polarized symbol, for a kind that must go in one way round. Its first end is the + end. */
  polar?: boolean;
}

/** What the learner has changed since the drawing first appeared. */
export interface Changes {
  /** A new resistance for a part (from a slider). */
  ohms?: Record<string, number>;
  /** A new voltage for a battery (from a slider). */
  volts?: Record<string, number>;
  /**
   * The battery voltage at which a lamp joined straight across the battery glows fully. Left out, it is the
   * battery's own voltage. A figure with a voltage slider sets it to the slider's top value, so that turning
   * the voltage up makes the lamps brighter.
   */
  fullVolts?: number;
  /** A part that has failed: `open` passes nothing, `short` is bridged by plain wire. */
  fault?: Record<string, 'open' | 'short'>;
}

export interface SchematicSpec {
  /** A name for this drawing, when several are shown together. */
  label?: string;
  cols: number;
  rows: number;
  /** Straight wires: x1, y1, x2, y2. */
  wires: [number, number, number, number][];
  /** Junction dots: places where wires that cross are joined. */
  dots?: [number, number][];
  parts: SchematicPart[];
  /** Lettered points, for questions and for "tap point A" tasks. */
  tags?: { at: [number, number]; text: string; dx?: number; dy?: number }[];
  /** Dashed outlines round a group of parts (corner to corner, in grid points), each with a caption. */
  boxes?: { at: [number, number, number, number]; label?: string }[];
  /** In a step-by-step figure: the button that leads to this drawing, and the line shown once it is reached. */
  action?: string;
  note?: string;
}

export interface Analysis {
  /** Which group of joined wire ("net") a grid point belongs to, if anything is there. */
  netAt: (x: number, y: number) => number | undefined;
  /** The net of each wire, in the order the wires were listed. */
  wireNets: number[];
  /** Voltage of each net, measured from the battery's − end. */
  volts: number[];
  /** Current through each part, in amps (always positive). */
  amps: Record<string, number>;
  /** Voltage across each part: its first terminal compared with its second. */
  across: Record<string, number>;
  /** Brightness of each lamp or LED, from 0 (dark) to 1. */
  glow: Record<string, number>;
  /** Power of each part, in watts: what a battery supplies, or what any other part turns into heat and light. */
  watts: Record<string, number>;
  /** True when a battery is joined + to − with nothing to hold the current back. */
  short: boolean;
}

/** The drawings in a figure's settings, with anything left out filled in (a drawing of bare wires lists no parts). */
export function drawingsOf(config: Record<string, unknown> | undefined): SchematicSpec[] {
  const raw = (config?.drawings as Partial<SchematicSpec>[] | undefined) ?? [config as Partial<SchematicSpec>];
  return raw.map((d) => ({ ...d, cols: d.cols ?? 4, rows: d.rows ?? 2, wires: d.wires ?? [], parts: d.parts ?? [] }));
}

/**
 * A real battery has a little resistance inside. Including a trace of it keeps a shorted battery solvable,
 * and it is small enough that the readings on screen come out as the round numbers a lesson expects.
 */
const BATTERY_INSIDE_OHMS = 0.0005;
const CLOSED_OHMS = 0.0005;
/** A voltmeter lets almost nothing through. */
const VOLTMETER_OHMS = 1e7;
/**
 * A capacitor has a gap inside, so once the circuit has settled no steady current passes through it.
 * It is treated as a path so poor that nothing measurable flows, which leaves the voltage across it as
 * whatever the rest of the circuit puts across the gap. (A voltmeter passes a hundred times more, so a
 * voltmeter across a capacitor still reads properly.)
 */
const CAPACITOR_OHMS = 1e9;
const DEFAULT_OHMS: Partial<Record<SchematicKind, number>> = { lamp: 30, led: 150, resistor: 100 };

const keyOf = (x: number, y: number) => `${x},${y}`;

/** A part's resistance as it stands, after any slider has changed it. */
export function ohmsOf(p: SchematicPart, changes: Changes = {}): number {
  return changes.ohms?.[p.id] ?? p.ohms ?? DEFAULT_OHMS[p.kind] ?? 100;
}

/** A battery's voltage as it stands, after any slider has changed it. */
export function voltsOf(p: SchematicPart, changes: Changes = {}): number {
  return changes.volts?.[p.id] ?? p.volts ?? 9;
}

/** Is the point on the wire (ends included)? Wires are horizontal or vertical. */
function onWire(w: [number, number, number, number], x: number, y: number): boolean {
  const [x1, y1, x2, y2] = w;
  if (x1 === x2) return x === x1 && y >= Math.min(y1, y2) && y <= Math.max(y1, y2);
  if (y1 === y2) return y === y1 && x >= Math.min(x1, x2) && x <= Math.max(x1, x2);
  return false;
}

export function analyze(spec: SchematicSpec, closed: Record<string, boolean> = {}, changes: Changes = {}): Analysis {
  // Every place something ends: wire ends, part terminals and junction dots.
  const anchors = new Map<string, [number, number]>();
  const add = (x: number, y: number) => anchors.set(keyOf(x, y), [x, y]);
  for (const [x1, y1, x2, y2] of spec.wires) {
    add(x1, y1);
    add(x2, y2);
  }
  for (const p of spec.parts) {
    add(p.at[0], p.at[1]);
    if (p.kind !== 'ground') add(p.at[2], p.at[3]);
  }
  for (const [x, y] of spec.dots ?? []) add(x, y);

  // Join the anchors that sit on the same wire.
  const parent = new Map<string, string>();
  for (const k of anchors.keys()) parent.set(k, k);
  const find = (k: string): string => {
    let r = k;
    while (parent.get(r) !== r) r = parent.get(r) as string;
    parent.set(k, r);
    return r;
  };
  const union = (a: string, b: string) => parent.set(find(a), find(b));
  for (const w of spec.wires) {
    const first = keyOf(w[0], w[1]);
    for (const [k, [x, y]] of anchors) if (onWire(w, x, y)) union(first, k);
  }

  // Number the nets, with the battery's − end (or ground) as net 0.
  const battery = spec.parts.find((p) => p.kind === 'battery');
  const ground = spec.parts.find((p) => p.kind === 'ground');
  const reference = ground ? keyOf(ground.at[0], ground.at[1]) : battery ? keyOf(battery.at[2], battery.at[3]) : [...anchors.keys()][0];
  const number = new Map<string, number>();
  if (reference !== undefined) number.set(find(reference), 0);
  for (const k of anchors.keys()) if (!number.has(find(k))) number.set(find(k), number.size);
  const netAt = (x: number, y: number) => {
    if (anchors.has(keyOf(x, y))) return number.get(find(keyOf(x, y)));
    // A point partway along a wire belongs to that wire.
    const wire = spec.wires.find(([x1, y1, x2, y2]) => (x1 === x2 ? x === x1 && y > Math.min(y1, y2) && y < Math.max(y1, y2) : y === y1 && x > Math.min(x1, x2) && x < Math.max(x1, x2)));
    return wire ? number.get(find(keyOf(wire[0], wire[1]))) : undefined;
  };
  const net = (x: number, y: number) => netAt(x, y) as number;

  let nodeCount = number.size;
  const elements: Element[] = [];
  const batteries: string[] = [];
  for (const p of spec.parts) {
    if (p.kind === 'ground') continue;
    const a = net(p.at[0], p.at[1]);
    const b = net(p.at[2], p.at[3]);
    if (p.kind === 'battery') {
      const inside = nodeCount++;
      elements.push({ kind: 'source', id: p.id, plus: inside, minus: b, volts: voltsOf(p, changes) });
      elements.push({ kind: 'resistor', id: `${p.id}/inside`, a: inside, b: a, ohms: BATTERY_INSIDE_OHMS });
      batteries.push(p.id);
      continue;
    }
    if (a === b) continue; // both ends on the same wire: nothing flows through it
    const fault = changes.fault?.[p.id];
    if (fault === 'open') continue;
    if (fault === 'short') {
      elements.push({ kind: 'resistor', id: p.id, a, b, ohms: CLOSED_OHMS });
      continue;
    }
    if (p.kind === 'voltmeter') {
      elements.push({ kind: 'resistor', id: p.id, a, b, ohms: VOLTMETER_OHMS });
      continue;
    }
    if (p.kind === 'fuse') {
      // An intact fuse is a short piece of thin wire. (A blown one was left out above, as an open part.)
      elements.push({ kind: 'resistor', id: p.id, a, b, ohms: CLOSED_OHMS });
      continue;
    }
    if (p.kind === 'capacitor') {
      elements.push({ kind: 'resistor', id: p.id, a, b, ohms: CAPACITOR_OHMS });
      continue;
    }
    if (p.kind === 'switch' || p.kind === 'button') {
      if (closed[p.id] ?? p.closed ?? false) elements.push({ kind: 'resistor', id: p.id, a, b, ohms: CLOSED_OHMS });
      continue;
    }
    elements.push({ kind: 'resistor', id: p.id, a, b, ohms: p.kind === 'meter' ? CLOSED_OHMS : ohmsOf(p, changes) });
  }

  const solution = solve(Math.max(nodeCount, 1), elements);
  const amps: Record<string, number> = {};
  const across: Record<string, number> = {};
  const glow: Record<string, number> = {};
  const watts: Record<string, number> = {};
  const tidy = (v: number) => (Math.abs(v) < 1e-6 ? 0 : v);
  const supply = changes.fullVolts ?? Math.max(...spec.parts.filter((p) => p.kind === 'battery').map((p) => voltsOf(p, changes)), 1);
  for (const p of spec.parts) {
    amps[p.id] = tidy(Math.abs(solution.currents[p.id] ?? 0));
    if (p.kind !== 'ground') across[p.id] = tidy(solution.voltages[net(p.at[0], p.at[1])] - solution.voltages[net(p.at[2], p.at[3])]);
    // Power = voltage × current. For a battery this is what it supplies; for anything else, what it uses.
    // (The current "through" a bridged part goes through the wire across it, so the part itself uses nothing.)
    watts[p.id] = changes.fault?.[p.id] === 'short' ? 0 : tidy(Math.abs(across[p.id] ?? 0) * amps[p.id]);
    if (p.kind === 'lamp' || p.kind === 'led') {
      // A shorted lamp has no voltage across it, so it is dark however much current the wire across it carries.
      const share = changes.fault?.[p.id] ? 0 : (amps[p.id] * ohmsOf(p, changes)) / supply;
      glow[p.id] = share < 0.05 ? 0 : Math.min(1, Math.pow(share, 1.5));
    }
  }
  const short = batteries.some((id) => amps[id] > 20);
  // A real battery's voltage collapses when its ends are joined by wire, so nothing it feeds stays lit.
  if (short) for (const id of Object.keys(glow)) glow[id] = 0;
  return {
    netAt,
    wireNets: spec.wires.map((w) => net(w[0], w[1])),
    volts: solution.voltages.slice(0, number.size),
    amps,
    across,
    glow,
    watts,
    short,
  };
}

/** The circuit once every fuse that should blow has blown. */
export interface Settled {
  result: Analysis;
  /** The changes handed in, with every blown fuse added as an open part. */
  changes: Changes;
  /** The fuses that blew just now (not the ones that were open already). */
  blown: string[];
}

/**
 * Works the circuit out, then blows any fuse carrying more than its limit and works it out again, until
 * nothing more blows. Fuses go one at a time, the most overloaded first, as they would on a bench:
 * once one has opened, the others on the same path are safe. A fuse that has blown stays blown, so the
 * caller keeps `changes` for next time. Whether the battery is shorted is read from `result`, after the
 * fuses have had their say: a fuse that clears a short leaves no short behind.
 */
export function settle(spec: SchematicSpec, closed: Record<string, boolean> = {}, changes: Changes = {}): Settled {
  const fuses = spec.parts.filter((p) => p.kind === 'fuse' && p.maxAmps !== undefined);
  let now = changes;
  const blown: string[] = [];
  for (;;) {
    const result = analyze(spec, closed, now);
    let worst: SchematicPart | undefined;
    for (const f of fuses) {
      const over = result.amps[f.id] / (f.maxAmps as number);
      if (over > 1 + 1e-9 && (!worst || over > result.amps[worst.id] / (worst.maxAmps as number))) worst = f;
    }
    if (!worst) return { result, changes: now, blown };
    blown.push(worst.id);
    now = { ...now, fault: { ...now.fault, [worst.id]: 'open' } };
  }
}

/** The fuses that are open (blown), by id, in alphabetical order. */
export function blownFuses(spec: SchematicSpec, changes: Changes = {}): string[] {
  return spec.parts
    .filter((p) => p.kind === 'fuse' && changes.fault?.[p.id] === 'open')
    .map((p) => p.id)
    .sort();
}

/** The parts handling more power than they are rated for, by id, in alphabetical order. */
export function hotParts(spec: SchematicSpec, result: Analysis): string[] {
  return spec.parts
    .filter((p) => p.maxWatts !== undefined && result.watts[p.id] > p.maxWatts * (1 + 1e-9))
    .map((p) => p.id)
    .sort();
}

/** The parts that turn power into heat or light: the ones that get a bar in a power chart. */
export function usesPower(p: SchematicPart): boolean {
  return p.kind === 'resistor' || p.kind === 'lamp' || p.kind === 'led';
}

export type WattUnit = 'mW' | 'W' | 'kW';

/** The unit that suits a power: milliwatts under a tenth of a watt, kilowatts from a thousand watts up. */
export function wattUnit(watts: number): WattUnit {
  const size = Math.abs(watts);
  return size >= 1000 ? 'kW' : size >= 0.1 || size < 1e-9 ? 'W' : 'mW';
}

/** "0.36 W", "45 mW", "1.2 kW": a power to three figures. Give a unit to keep a list of powers in step. */
export function formatWatts(watts: number, unit: WattUnit = wattUnit(watts)): string {
  const scaled = watts * (unit === 'mW' ? 1000 : unit === 'kW' ? 0.001 : 1);
  const shown = Math.abs(scaled) < 5e-4 ? 0 : Number(scaled.toPrecision(3));
  return `${shown} ${unit}`;
}

/** The lamps and LEDs that are lit, by id, in alphabetical order. */
export function litParts(spec: SchematicSpec, closed: Record<string, boolean> = {}, changes: Changes = {}): string[] {
  const { glow } = settle(spec, closed, changes).result;
  return Object.keys(glow)
    .filter((id) => glow[id] > 0)
    .sort();
}
