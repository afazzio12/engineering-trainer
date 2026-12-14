/**
 * A single-loop circuit: one battery and a chain of parts, one after another.
 * This is the only circuit shape Chapter 1 needs. It is solved
 * by the general solver, so the numbers on screen always come from the
 * physics and never from the lesson text.
 */
import { solve, type Element } from './solver';

export interface LoopPartInput {
  id: string;
  /** Resistance in ohms. Ignored when `open` is true. Use 0 for a closed switch or plain wire. */
  ohms: number;
  /** True for an open switch, a cut wire, or an empty gap. */
  open?: boolean;
}

export interface LoopResult {
  /** Current round the loop in amps (the same everywhere, which is rather the point). */
  current: number;
  /** True when something in the loop is open, so nothing flows. */
  open: boolean;
  /** Power turned to heat/light/motion in each part, in watts. */
  power: Record<string, number>;
  /**
   * Voltage of each stretch of wire, measured from the battery's minus end.
   * Stretch 0 is the wire from the battery's plus end to the first part,
   * stretch 1 is between the first and second parts, and so on. The last
   * stretch is the wire back to the minus end, so it is always 0.
   */
  volts: number[];
}

/**
 * The resistance of a short piece of wire clipped straight across a part (a short circuit).
 * Small, but not zero: it is what decides how big the short-circuit current is.
 */
export const JUMPER_OHMS = 0.1;

/** Anything below this is shown and treated as "no current". */
export const NEGLIGIBLE_AMPS = 1e-6;

export function solveLoop(volts: number, parts: LoopPartInput[]): LoopResult {
  // Node 0 is the battery's minus end, node 1 its plus end.
  // Part i sits between node i+1 and node i+2; the last part returns to node 0.
  const nodeCount = parts.length + 1;
  const elements: Element[] = [{ kind: 'source', id: 'battery', plus: 1 % nodeCount, minus: 0, volts }];

  parts.forEach((part, i) => {
    const a = i + 1;
    const b = i + 2 === nodeCount ? 0 : i + 2;
    if (part.open) return; // nothing connects these two nodes
    if (part.ohms > 0) elements.push({ kind: 'resistor', id: part.id, a, b, ohms: part.ohms });
    else elements.push({ kind: 'source', id: part.id, plus: a, minus: b, volts: 0 }); // ideal wire
  });

  if (parts.length === 0) throw new Error('A loop needs at least one part; a battery joined to itself is a short circuit.');

  const solution = solve(nodeCount, elements);
  const raw = solution.currents.battery;
  const current = Math.abs(raw) < NEGLIGIBLE_AMPS ? 0 : raw;
  const open = parts.some((p) => p.open);

  const power: Record<string, number> = {};
  for (const part of parts) power[part.id] = part.open || part.ohms <= 0 ? 0 : current * current * part.ohms;

  const wireVolts = Array.from({ length: nodeCount }, (_, s) => {
    const v = solution.voltages[s + 1 === nodeCount ? 0 : s + 1];
    return Math.abs(v) < 1e-6 ? 0 : v;
  });

  return { current, open, power, volts: wireVolts };
}

/** "4.50 V": the way a voltmeter in these lessons shows a voltage. Uses a proper minus sign. */
export function formatVolts(volts: number, decimals = 2): string {
  const shown = Math.abs(volts) < 0.5 * Math.pow(10, -decimals) ? 0 : volts;
  return `${shown.toFixed(decimals).replace('-', '\u2212')} V`;
}

/** "6 V", "4.5 V", "\u22123 V": a voltage as a label, without trailing zeros. */
export function labelVolts(volts: number): string {
  const shown = Math.abs(volts) < 0.005 ? 0 : Math.round(volts * 100) / 100;
  return `${String(shown).replace('-', '\u2212')} V`;
}

/** "0.20 A": the way a meter in these lessons shows a current. */
export function formatAmps(amps: number, decimals = 2): string {
  const shown = Math.abs(amps) < 0.5 * Math.pow(10, -decimals) ? 0 : amps;
  return `${shown.toFixed(decimals)} A`;
}
