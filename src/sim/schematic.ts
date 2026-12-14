/**
 * Circuit diagrams (schematics) drawn on a grid.
 *
 * A lesson describes a diagram as wires and parts placed on grid points.
 * This file works out what is connected to what, the way a reader of the
 * diagram would: wires that meet at a corner, a T or a dot are joined;
 * wires that merely cross are not. It then hands the circuit to the solver.
 */
import { solve, type Element } from './solver';

export type SchematicKind = 'battery' | 'resistor' | 'lamp' | 'switch' | 'button' | 'led' | 'ground' | 'meter';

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
  /** Brightness of each lamp or LED, from 0 (dark) to 1. */
  glow: Record<string, number>;
  /** True when a battery is joined + to − with nothing to hold the current back. */
  short: boolean;
}

/** The drawings in a figure's settings, with anything left out filled in (a drawing of bare wires lists no parts). */
export function drawingsOf(config: Record<string, unknown> | undefined): SchematicSpec[] {
  const raw = (config?.drawings as Partial<SchematicSpec>[] | undefined) ?? [config as Partial<SchematicSpec>];
  return raw.map((d) => ({ ...d, cols: d.cols ?? 4, rows: d.rows ?? 2, wires: d.wires ?? [], parts: d.parts ?? [] }));
}

/** A real battery has a little resistance inside. Including it keeps a shorted battery solvable. */
const BATTERY_INSIDE_OHMS = 0.05;
const CLOSED_OHMS = 0.001;
const DEFAULT_OHMS: Partial<Record<SchematicKind, number>> = { lamp: 30, led: 150, resistor: 100 };

const keyOf = (x: number, y: number) => `${x},${y}`;

/** Is the point on the wire (ends included)? Wires are horizontal or vertical. */
function onWire(w: [number, number, number, number], x: number, y: number): boolean {
  const [x1, y1, x2, y2] = w;
  if (x1 === x2) return x === x1 && y >= Math.min(y1, y2) && y <= Math.max(y1, y2);
  if (y1 === y2) return y === y1 && x >= Math.min(x1, x2) && x <= Math.max(x1, x2);
  return false;
}

export function analyze(spec: SchematicSpec, closed: Record<string, boolean> = {}): Analysis {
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
  const netAt = (x: number, y: number) => (anchors.has(keyOf(x, y)) ? number.get(find(keyOf(x, y))) : undefined);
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
      elements.push({ kind: 'source', id: p.id, plus: inside, minus: b, volts: p.volts ?? 9 });
      elements.push({ kind: 'resistor', id: `${p.id}/inside`, a: inside, b: a, ohms: BATTERY_INSIDE_OHMS });
      batteries.push(p.id);
      continue;
    }
    if (a === b) continue; // both ends on the same wire: nothing flows through it
    if (p.kind === 'switch' || p.kind === 'button') {
      if (closed[p.id] ?? p.closed ?? false) elements.push({ kind: 'resistor', id: p.id, a, b, ohms: CLOSED_OHMS });
      continue;
    }
    elements.push({ kind: 'resistor', id: p.id, a, b, ohms: p.kind === 'meter' ? CLOSED_OHMS : (p.ohms ?? DEFAULT_OHMS[p.kind] ?? 100) });
  }

  const solution = solve(Math.max(nodeCount, 1), elements);
  const amps: Record<string, number> = {};
  const glow: Record<string, number> = {};
  const supply = Math.max(...spec.parts.filter((p) => p.kind === 'battery').map((p) => p.volts ?? 9), 1);
  for (const p of spec.parts) {
    amps[p.id] = Math.abs(solution.currents[p.id] ?? 0);
    if (p.kind === 'lamp' || p.kind === 'led') {
      const share = (amps[p.id] * (p.ohms ?? DEFAULT_OHMS[p.kind] ?? 100)) / supply;
      glow[p.id] = share < 0.05 ? 0 : Math.min(1, Math.pow(share, 1.5));
    }
  }
  return {
    netAt,
    wireNets: spec.wires.map((w) => net(w[0], w[1])),
    volts: solution.voltages.slice(0, number.size),
    amps,
    glow,
    short: batteries.some((id) => amps[id] > 20),
  };
}

/** The lamps and LEDs that are lit, by id, in alphabetical order. */
export function litParts(spec: SchematicSpec, closed: Record<string, boolean> = {}): string[] {
  const { glow } = analyze(spec, closed);
  return Object.keys(glow)
    .filter((id) => glow[id] > 0)
    .sort();
}
