/**
 * Circuit diagrams (schematics) drawn on a grid.
 *
 * A lesson describes a diagram as wires and parts placed on grid points.
 * This file works out what is connected to what, the way a reader of the
 * diagram would: wires that meet at a corner, a T or a dot are joined;
 * wires that merely cross are not. It then hands the circuit to the solver.
 */
import { solve, type Element } from './solver';

export type SchematicKind = 'battery' | 'resistor' | 'lamp' | 'switch' | 'button' | 'led' | 'ground' | 'meter' | 'voltmeter' | 'fuse' | 'capacitor' | 'diode' | 'zener';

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
  /** Fuse: the current above which it blows, in amps. Diode, Zener or LED: the current above which it burns out. */
  maxAmps?: number;
  /** Diode or LED: the forward voltage it keeps across itself while it conducts. (A plain diode: 0.7 V.) */
  vf?: number;
  /** LED: its color, which sets its forward voltage (unless `vf` is given) and the color it glows. */
  color?: LedColor;
  /** LED: the current at which it is at full brightness, in amps. Left out, 0.02 (20 mA). */
  fullAmps?: number;
  /** Diode or LED: the most backward voltage it can block. Above that it fails. */
  maxReverse?: number;
  /** Zener: the backward voltage at which it starts to conduct, and which it then holds across itself. */
  vz?: number;
  /** Battery, diode, Zener or LED: it starts the other way round from the way `at` is written. */
  reversed?: boolean;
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
  /** Parts the learner has turned round (a battery, a diode, a Zener or an LED). */
  flipped?: Record<string, boolean>;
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
  /**
   * What each diode, Zener and one-way LED is doing: `on` (conducting forward), `breakdown` (a Zener
   * conducting backward), `off` (blocking) or `dead` (burned out, or otherwise failed).
   */
  state: Record<string, DiodeState>;
}

export type LedColor = 'red' | 'yellow' | 'green' | 'blue' | 'white';
export type DiodeState = 'on' | 'off' | 'breakdown' | 'dead';

/** The forward voltage of an LED of each color. */
export const LED_VF: Record<LedColor, number> = { red: 2, yellow: 2.1, green: 2.2, blue: 3, white: 3 };
const DIODE_VF = 0.7;
const LED_FULL_AMPS = 0.02;

/**
 * Does this part pass current one way only? Diodes and Zeners always do. An LED does once the lesson gives
 * it a color or a forward voltage; an LED with neither is the simple one of the early chapters, which is
 * treated as a small lamp.
 */
export function isDiodeLike(p: SchematicPart): boolean {
  return p.kind === 'diode' || p.kind === 'zener' || (p.kind === 'led' && (p.vf !== undefined || p.color !== undefined));
}

/** The forward voltage of a diode, Zener or LED. */
export function forwardVolts(p: SchematicPart): number {
  if (p.vf !== undefined) return p.vf;
  if (p.kind === 'led' && p.color !== undefined) return LED_VF[p.color] ?? LED_VF.red;
  return DIODE_VF;
}

/** Is the part the other way round from the way its `at` is written? */
export function isReversed(p: SchematicPart, changes: Changes = {}): boolean {
  return (p.reversed === true) !== (changes.flipped?.[p.id] === true);
}

/** Can the learner turn this part round? */
export function canFlip(p: SchematicPart): boolean {
  return p.kind === 'battery' || p.kind === 'diode' || p.kind === 'zener' || p.kind === 'led';
}

/**
 * How brightly an LED glows at a given current, from 0 to 1. The glow rises quickly at first and then
 * flattens: half the full current still gives about three quarters of the glow.
 */
export function ledGlow(amps: number, fullAmps = LED_FULL_AMPS): number {
  const x = amps / fullAmps;
  if (x < 0.01) return 0;
  // (Rounded, so that a current a hair under the full figure still counts as full brightness.)
  return Math.min(1, Math.round(((1 - Math.exp(-2.2 * x)) / (1 - Math.exp(-2.2))) * 1000) / 1000);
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
/** A diode that is blocking passes nothing measurable. */
const DIODE_OFF_OHMS = 1e10;
/** A conducting diode keeps its forward voltage whatever the current; this trace of resistance keeps the sums solvable. */
const DIODE_ON_OHMS = 0.0005;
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
  // (A battery that has been turned round has its − end where its + end was.)
  const batteryMinus = battery ? (isReversed(battery, changes) ? keyOf(battery.at[0], battery.at[1]) : keyOf(battery.at[2], battery.at[3])) : undefined;
  const reference = ground ? keyOf(ground.at[0], ground.at[1]) : (batteryMinus ?? [...anchors.keys()][0]);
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

  /** A part's two ends as the circuit sees them: the first is + for a battery, the anode for a diode. */
  const ends = (p: SchematicPart): [number, number] => {
    const first = net(p.at[0], p.at[1]);
    const second = net(p.at[2], p.at[3]);
    return canFlip(p) && isReversed(p, changes) ? [second, first] : [first, second];
  };

  /**
   * A diode is either blocking or conducting, and which one depends on the rest of the circuit. So the
   * circuit is worked out with a guess for every diode, each guess is checked against the answer, the
   * worst wrong guess is changed, and the sums are done again until every guess holds.
   */
  const diodes = spec.parts.filter((p) => isDiodeLike(p) && !changes.fault?.[p.id] && ends(p)[0] !== ends(p)[1]);
  const guess: Record<string, DiodeState> = {};
  for (const p of diodes) guess[p.id] = 'off';

  const build = () => {
    let nodeCount = number.size;
    const elements: Element[] = [];
    for (const p of spec.parts) {
      if (p.kind === 'ground') continue;
      const [a, b] = ends(p);
      if (p.kind === 'battery') {
        const inside = nodeCount++;
        elements.push({ kind: 'source', id: p.id, plus: inside, minus: b, volts: voltsOf(p, changes) });
        elements.push({ kind: 'resistor', id: `${p.id}/inside`, a: inside, b: a, ohms: BATTERY_INSIDE_OHMS });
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
      if (isDiodeLike(p)) {
        // Blocking: next to nothing passes. Conducting: a fixed voltage is lost across it, forward (anode to
        // cathode) or, for a Zener in breakdown, backward.
        const state = guess[p.id];
        if (state === 'off') {
          elements.push({ kind: 'resistor', id: p.id, a, b, ohms: DIODE_OFF_OHMS });
        } else {
          const inside = nodeCount++;
          if (state === 'on') elements.push({ kind: 'source', id: `${p.id}/drop`, plus: a, minus: inside, volts: forwardVolts(p) });
          else elements.push({ kind: 'source', id: `${p.id}/drop`, plus: inside, minus: a, volts: p.vz ?? 0 });
          elements.push({ kind: 'resistor', id: p.id, a: inside, b, ohms: DIODE_ON_OHMS });
        }
        continue;
      }
      elements.push({ kind: 'resistor', id: p.id, a, b, ohms: p.kind === 'meter' ? CLOSED_OHMS : ohmsOf(p, changes) });
    }
    return solve(Math.max(nodeCount, 1), elements);
  };

  const batteries = spec.parts.filter((p) => p.kind === 'battery').map((p) => p.id);
  let solution = build();
  for (let round = 0; round < 12 + diodes.length * 6; round++) {
    // A blocking diode with more than its forward voltage across it should be conducting (and a Zener with
    // more than its Zener voltage backward across it should be in breakdown). Change the worst one first.
    let wrong: { id: string; to: DiodeState; by: number } | undefined;
    for (const p of diodes) {
      if (guess[p.id] !== 'off') continue;
      const [a, b] = ends(p);
      const v = solution.voltages[a] - solution.voltages[b];
      const forward = v - forwardVolts(p);
      const backward = p.kind === 'zener' && p.vz !== undefined ? -v - p.vz : -1;
      if (forward > 1e-9 && (!wrong || forward > wrong.by)) wrong = { id: p.id, to: 'on', by: forward };
      if (backward > 1e-9 && (!wrong || backward > wrong.by)) wrong = { id: p.id, to: 'breakdown', by: backward };
    }
    // Failing that: a diode guessed to be conducting, whose current comes out the wrong way, is blocking.
    if (!wrong)
      for (const p of diodes) {
        if (guess[p.id] === 'off') continue;
        const current = solution.currents[p.id] ?? 0; // positive from anode to cathode
        const against = guess[p.id] === 'on' ? -current : current;
        if (against > 1e-12 && (!wrong || against > wrong.by)) wrong = { id: p.id, to: 'off', by: against };
      }
    if (!wrong) break;
    guess[wrong.id] = wrong.to;
    solution = build();
  }

  const amps: Record<string, number> = {};
  const across: Record<string, number> = {};
  const glow: Record<string, number> = {};
  const watts: Record<string, number> = {};
  const state: Record<string, DiodeState> = {};
  const tidy = (v: number) => (Math.abs(v) < 1e-6 ? 0 : v);
  const supply = changes.fullVolts ?? Math.max(...spec.parts.filter((p) => p.kind === 'battery').map((p) => voltsOf(p, changes)), 1);
  for (const p of spec.parts) {
    amps[p.id] = tidy(Math.abs(solution.currents[p.id] ?? 0));
    // (For a part that can be turned round, "first" means its + end or its anode, whichever way it faces.)
    if (p.kind !== 'ground') across[p.id] = tidy(solution.voltages[ends(p)[0]] - solution.voltages[ends(p)[1]]);
    // The trace of current a blocking diode lets by is not worth a reading: a resistor carrying nothing has nothing across it.
    if (diodes.length > 0 && amps[p.id] === 0 && (p.kind === 'resistor' || p.kind === 'lamp') && !changes.fault?.[p.id]) across[p.id] = 0;
    // Power = voltage × current. For a battery this is what it supplies; for anything else, what it uses.
    // (The current "through" a bridged part goes through the wire across it, so the part itself uses nothing.)
    watts[p.id] = changes.fault?.[p.id] === 'short' ? 0 : tidy(Math.abs(across[p.id] ?? 0) * amps[p.id]);
    if (isDiodeLike(p)) {
      const failed = changes.fault?.[p.id];
      state[p.id] = failed ? 'dead' : amps[p.id] === 0 ? 'off' : across[p.id] > 0 ? 'on' : 'breakdown';
      // An LED's glow follows its current. (Backward, or burned out, it carries none.)
      if (p.kind === 'led') glow[p.id] = failed || state[p.id] !== 'on' ? 0 : ledGlow(amps[p.id], p.fullAmps);
    } else if (p.kind === 'lamp' || p.kind === 'led') {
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
    state,
  };
}

/** The circuit once every fuse that should blow has blown, and every diode or LED that should burn out has. */
export interface Settled {
  result: Analysis;
  /** The changes handed in, with every blown fuse and burned-out part added as an open part. */
  changes: Changes;
  /** The fuses that blew and the diodes and LEDs that burned out just now (not the ones that were open already). */
  blown: string[];
  /** Why each of those failed: the current it was carrying, or the backward voltage across it. */
  why: Record<string, { amps?: number; reverse?: number }>;
}

/**
 * Works the circuit out, then blows any fuse carrying more than its limit and works it out again, until
 * nothing more blows. Fuses go one at a time, the most overloaded first, as they would on a bench:
 * once one has opened, the others on the same path are safe. A fuse that has blown stays blown, so the
 * caller keeps `changes` for next time. Whether the battery is shorted is read from `result`, after the
 * fuses have had their say: a fuse that clears a short leaves no short behind.
 *
 * Diodes, Zeners and one-way LEDs with a current limit (`maxAmps`) burn out the same way, and so does one
 * with more backward voltage across it than it can block (`maxReverse`). A part that has burned out is
 * left open, like a blown fuse.
 */
export function settle(spec: SchematicSpec, closed: Record<string, boolean> = {}, changes: Changes = {}): Settled {
  const limited = spec.parts.filter((p) => (p.kind === 'fuse' && p.maxAmps !== undefined) || (isDiodeLike(p) && (p.maxAmps !== undefined || p.maxReverse !== undefined)));
  let now = changes;
  const blown: string[] = [];
  const why: Settled['why'] = {};
  for (;;) {
    const result = analyze(spec, closed, now);
    let worst: { part: SchematicPart; over: number; amps?: number; reverse?: number } | undefined;
    for (const p of limited) {
      if (now.fault?.[p.id]) continue;
      if (p.maxAmps !== undefined) {
        const over = result.amps[p.id] / p.maxAmps;
        if (over > 1 + 1e-9 && (!worst || over > worst.over)) worst = { part: p, over, amps: result.amps[p.id] };
      }
      if (p.maxReverse !== undefined && p.kind !== 'fuse') {
        const reverse = -result.across[p.id];
        const over = reverse / p.maxReverse;
        if (over > 1 + 1e-9 && (!worst || over > worst.over)) worst = { part: p, over, reverse };
      }
    }
    if (!worst) return { result, changes: now, blown, why };
    blown.push(worst.part.id);
    why[worst.part.id] = worst.amps !== undefined ? { amps: worst.amps } : { reverse: worst.reverse };
    now = { ...now, fault: { ...now.fault, [worst.part.id]: 'open' } };
  }
}

/** The diodes, Zeners and one-way LEDs that have burned out or failed (they are open), by id, in alphabetical order. */
export function burntParts(spec: SchematicSpec, changes: Changes = {}): string[] {
  return spec.parts
    .filter((p) => isDiodeLike(p) && changes.fault?.[p.id] === 'open')
    .map((p) => p.id)
    .sort();
}

/** The diodes, Zeners and one-way LEDs carrying current (forward, or a Zener in breakdown), by id, in alphabetical order. */
export function conductingParts(result: Analysis): string[] {
  return Object.keys(result.state)
    .filter((id) => result.state[id] === 'on' || result.state[id] === 'breakdown')
    .sort();
}

/** The diodes, Zeners and one-way LEDs that are whole but carrying nothing, by id, in alphabetical order. */
export function blockingParts(result: Analysis): string[] {
  return Object.keys(result.state)
    .filter((id) => result.state[id] === 'off')
    .sort();
}

/** What a lesson's check may say about diodes, on top of the readings every check can list. */
export interface DiodeCheck {
  /** Parts turned round before anything is read. */
  flip?: string[];
  conducting?: string[];
  blocking?: string[];
  burnt?: string[];
}

/** The `flipped` entry of `Changes` for a check that turns parts round. */
export function flippedOf(check: DiodeCheck): Record<string, boolean> {
  return Object.fromEntries((check.flip ?? []).map((id) => [id, true]));
}

/**
 * Compares what a check says about the diodes with the circuit as it has settled. Returns one line for
 * each thing that is wrong, and nothing when all is well. (`settled` must have been worked out with
 * `flipped: flippedOf(check)` among its changes.)
 */
export function checkDiodeState(spec: SchematicSpec, check: DiodeCheck, settled: Pick<Settled, 'result' | 'changes'>): string[] {
  const out: string[] = [];
  const same = (got: string[], want: string[] | undefined, what: string) => {
    if (want === undefined) return;
    const sorted = [...want].sort();
    if (got.join(',') !== sorted.join(',')) out.push(`${what}: the lesson says ${sorted.join(', ') || 'none'}, the solver says ${got.join(', ') || 'none'}`);
  };
  for (const id of check.flip ?? []) {
    const part = spec.parts.find((p) => p.id === id);
    if (!part) out.push(`a check turns "${id}" round, but it is not in the drawing`);
    else if (!canFlip(part)) out.push(`a check turns "${id}" round, but only batteries, diodes, Zeners and LEDs can be turned`);
  }
  for (const id of [...(check.conducting ?? []), ...(check.blocking ?? []), ...(check.burnt ?? [])]) {
    const part = spec.parts.find((p) => p.id === id);
    if (!part) out.push(`a check names "${id}", which is not in the drawing`);
    else if (!isDiodeLike(part)) out.push(`a check asks whether "${id}" conducts, but it is not a diode, a Zener or an LED with a color or a forward voltage`);
  }
  same(conductingParts(settled.result), check.conducting, 'the diodes conducting');
  same(blockingParts(settled.result), check.blocking, 'the diodes blocking');
  same(burntParts(spec, settled.changes), check.burnt, 'the parts burned out');
  return out;
}

/**
 * Looks over the diode settings of a drawing (and the figure's `flippable` list) for mistakes a lesson
 * writer could make. Returns one line for each, and nothing when all is well.
 */
export function checkDiodeSetup(spec: SchematicSpec, config: Record<string, unknown> = {}): string[] {
  const out: string[] = [];
  for (const p of spec.parts) {
    const positive = (value: number | undefined, what: string) => {
      if (value !== undefined && !(value > 0)) out.push(`${what} of "${p.id}" must be above zero`);
    };
    if (p.vf !== undefined && !(p.kind === 'diode' || p.kind === 'led' || p.kind === 'zener')) out.push(`"${p.id}" has a forward voltage (vf), but only diodes, Zeners and LEDs have one`);
    if (p.color !== undefined && p.kind !== 'led') out.push(`"${p.id}" has a color, but only an LED can have one`);
    if (p.color !== undefined && LED_VF[p.color] === undefined) out.push(`"${p.id}" has the color "${String(p.color)}", which is not one of ${Object.keys(LED_VF).join(', ')}`);
    if (p.fullAmps !== undefined && !(p.kind === 'led' && isDiodeLike(p))) out.push(`"${p.id}" has fullAmps, which only an LED with a color or a forward voltage uses`);
    if (p.vz !== undefined && p.kind !== 'zener') out.push(`"${p.id}" has a Zener voltage (vz), but is not a Zener`);
    if (p.kind === 'zener' && p.vz === undefined) out.push(`Zener "${p.id}" needs its Zener voltage (vz)`);
    if (p.maxReverse !== undefined && !(isDiodeLike(p) && p.kind !== 'zener')) out.push(`"${p.id}" has maxReverse, which only a diode or an LED with a color or a forward voltage uses`);
    if (p.maxAmps !== undefined && p.kind === 'led' && !isDiodeLike(p)) out.push(`LED "${p.id}" has a current limit, so it needs a color or a forward voltage (vf)`);
    if (p.reversed !== undefined && !canFlip(p)) out.push(`"${p.id}" is marked reversed, but only batteries, diodes, Zeners and LEDs can be turned round`);
    positive(p.vf, 'the forward voltage');
    positive(p.vz, 'the Zener voltage');
    positive(p.fullAmps, 'fullAmps');
    positive(p.maxReverse, 'maxReverse');
    if (isDiodeLike(p)) positive(p.maxAmps, 'the current limit');
  }
  for (const id of (config.flippable as string[] | undefined) ?? []) {
    const part = spec.parts.find((p) => p.id === id);
    if (!part) out.push(`"${id}" is listed as flippable, but is not in the drawing`);
    else if (!canFlip(part)) out.push(`"${id}" is listed as flippable, but only batteries, diodes, Zeners and LEDs can be turned round`);
  }
  return out;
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
  return p.kind === 'resistor' || p.kind === 'lamp' || p.kind === 'led' || p.kind === 'diode' || p.kind === 'zener';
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
