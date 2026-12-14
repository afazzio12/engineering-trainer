/**
 * A solderless breadboard: which holes are joined underneath, and what a
 * circuit built on one does.
 *
 * Holes are named the way the board is printed: a column letter and a row
 * number ("c4"). The power rails down each side are "L+4", "L-4", "R+4", "R-4".
 *
 * Underneath, holes a to e of a row are one metal strip, holes f to j of the
 * same row are another, and each rail is one long strip.
 */
import { solve, type Element } from './solver';

export const LEFT = ['a', 'b', 'c', 'd', 'e'];
export const RIGHT = ['f', 'g', 'h', 'i', 'j'];
export const RAILS = ['L+', 'L-', 'R+', 'R-'];

export interface BoardPart {
  id: string;
  kind: 'resistor' | 'led' | 'wire';
  /** The hole each leg is in. An LED's `from` is its long leg (the + side). Left out: not placed yet. */
  from?: string;
  to?: string;
  ohms?: number;
  label?: string;
  color?: string;
}

/** Splits "c4" into its column and row. Returns undefined for anything that is not a hole. */
export function parseHole(hole: string): { column: string; row: number } | undefined {
  const m = /^([a-j]|[LR][+-])(\d+)$/.exec(hole);
  return m ? { column: m[1], row: Number(m[2]) } : undefined;
}

/** The metal strip a hole belongs to: a rail ("L+"), or half a row ("A4" for a–e, "B4" for f–j). */
export function netOf(hole: string): string {
  const h = parseHole(hole);
  if (!h) throw new Error(`"${hole}" is not a hole on the board.`);
  if (RAILS.includes(h.column)) return h.column;
  return `${LEFT.includes(h.column) ? 'A' : 'B'}${h.row}`;
}

/** Every hole on one strip. */
export function holesOf(net: string, rows: number): string[] {
  if (RAILS.includes(net)) return Array.from({ length: rows }, (_, i) => `${net}${i + 1}`);
  return (net[0] === 'A' ? LEFT : RIGHT).map((c) => `${c}${net.slice(1)}`);
}

export type Verdict = 'short' | 'same-row' | 'over' | 'lit' | 'backward' | 'open';

export interface BoardState {
  verdict: Verdict;
  /** The part the verdict is about, if it is about one. */
  part?: string;
  /** Current through each part, in amps. */
  amps: Record<string, number>;
  lit: string[];
}

const BATTERY_INSIDE_OHMS = 1;
/** A lit LED keeps about this much voltage for itself, whatever the current. */
const LED_VOLTS = 2;
const LED_INSIDE_OHMS = 10;
/** More than this and an ordinary LED is on its way out. */
export const LED_MAX_AMPS = 0.03;

/**
 * Works out what a build does. The battery (if any) feeds the left-hand rails:
 * + to "L+" and − to "L-".
 */
export function analyzeBoard(parts: BoardPart[], volts: number | null): BoardState {
  const placed = parts.filter((p) => p.from !== undefined && p.to !== undefined) as (BoardPart & { from: string; to: string })[];

  // Wires join strips into one.
  const parent = new Map<string, string>();
  const find = (k: string): string => {
    if (!parent.has(k)) parent.set(k, k);
    let r = k;
    while (parent.get(r) !== r) r = parent.get(r) as string;
    parent.set(k, r);
    return r;
  };
  for (const p of placed) if (p.kind === 'wire') parent.set(find(netOf(p.from)), find(netOf(p.to)));

  const number = new Map<string, number>([[find('L-'), 0]]);
  const node = (hole: string) => {
    const root = find(netOf(hole));
    if (!number.has(root)) number.set(root, number.size);
    return number.get(root) as number;
  };
  const plus = (() => {
    const root = find('L+');
    if (!number.has(root)) number.set(root, number.size);
    return number.get(root) as number;
  })();

  const sameRow = placed.find((p) => p.kind !== 'wire' && node(p.from) === node(p.to));
  const leds = placed.filter((p) => p.kind === 'led' && node(p.from) !== node(p.to));

  /** Solve with each LED either conducting forward, conducting the other way round (to test for "backward"), or off. */
  const run = (mode: Record<string, 'on' | 'flipped' | 'off'>) => {
    let count = number.size;
    const elements: Element[] = [];
    if (volts !== null) {
      const inside = count++;
      elements.push({ kind: 'source', id: '_battery', plus: inside, minus: 0, volts });
      elements.push({ kind: 'resistor', id: '_inside', a: inside, b: plus, ohms: BATTERY_INSIDE_OHMS });
    }
    for (const p of placed) {
      const a = node(p.from);
      const b = node(p.to);
      if (a === b || p.kind === 'wire') continue;
      if (p.kind === 'resistor') elements.push({ kind: 'resistor', id: p.id, a, b, ohms: p.ohms ?? 470 });
      if (p.kind === 'led' && mode[p.id] !== 'off') {
        const [anode, cathode] = mode[p.id] === 'flipped' ? [b, a] : [a, b];
        const mid = count++;
        elements.push({ kind: 'source', id: `${p.id}/drop`, plus: anode, minus: mid, volts: LED_VOLTS });
        elements.push({ kind: 'resistor', id: p.id, a: mid, b: cathode, ohms: LED_INSIDE_OHMS });
      }
    }
    return solve(Math.max(count, 1), elements).currents;
  };

  // An LED only conducts one way. Start by assuming each is on, and switch off any that turn out not to be.
  const mode: Record<string, 'on' | 'flipped' | 'off'> = Object.fromEntries(leds.map((p) => [p.id, 'on']));
  let currents = run(mode);
  for (let pass = 0; pass < leds.length + 1; pass++) {
    const off = leds.filter((p) => mode[p.id] === 'on' && currents[p.id] < 1e-4);
    if (off.length === 0) break;
    for (const p of off) mode[p.id] = 'off';
    currents = run(mode);
  }

  const amps: Record<string, number> = {};
  for (const p of parts) amps[p.id] = mode[p.id] === 'off' ? 0 : Math.abs(currents[p.id] ?? 0);
  const lit = leds.filter((p) => amps[p.id] > 0.001).map((p) => p.id);
  const battery = Math.abs(currents._battery ?? 0);

  if (battery > 3) return { verdict: 'short', amps, lit };
  if (sameRow) return { verdict: 'same-row', part: sameRow.id, amps, lit };
  const over = lit.find((id) => amps[id] > LED_MAX_AMPS);
  if (over) return { verdict: 'over', part: over, amps, lit };
  if (lit.length > 0) return { verdict: 'lit', part: lit[0], amps, lit };
  // A dark LED that would light the other way round is in backward.
  for (const p of leds) {
    const flipped = run({ ...mode, [p.id]: 'flipped' });
    if ((flipped[p.id] ?? 0) > 0.001) return { verdict: 'backward', part: p.id, amps, lit };
  }
  return { verdict: 'open', amps, lit };
}
