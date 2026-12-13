/**
 * The circuit solver (stage 1: batteries, resistors, ideal wires).
 *
 * Method: nodal analysis. For every junction ("node") we write
 * "current flowing in = current flowing out", which gives one equation per
 * node, then solve all the equations together.
 *
 * Node 0 is the reference (0 V). Every other node's voltage is an unknown.
 * Each voltage source adds one more unknown: the current through it.
 */

export type Element =
  /** A resistor between nodes a and b. */
  | { kind: 'resistor'; id: string; a: number; b: number; ohms: number }
  /** An ideal voltage source. `volts: 0` makes it an ideal wire that also reports its current. */
  | { kind: 'source'; id: string; plus: number; minus: number; volts: number };

export interface Solution {
  /** Voltage at each node, relative to node 0. */
  voltages: number[];
  /**
   * Current for each element, in amps.
   * Resistor: positive when flowing from `a` to `b`.
   * Source: positive when flowing out of the `plus` terminal into the circuit.
   */
  currents: Record<string, number>;
}

/**
 * A vanishingly small leak from every node to ground. It changes no visible
 * result, but it keeps the equations solvable when part of a circuit is
 * disconnected (an open switch leaves a node attached to nothing).
 */
const LEAK = 1e-12;

export function solve(nodeCount: number, elements: Element[]): Solution {
  const sources = elements.filter((e) => e.kind === 'source');
  const n = nodeCount - 1; // unknown node voltages (node 0 is fixed at 0 V)
  const size = n + sources.length;

  // The equations, as a matrix A and a right-hand side z:  A · x = z
  const A: number[][] = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const z = new Array<number>(size).fill(0);

  for (let i = 0; i < n; i++) A[i][i] += LEAK;

  const row = (node: number) => node - 1; // node 0 has no row

  let sourceIndex = 0;
  for (const el of elements) {
    if (el.kind === 'resistor') {
      if (!(el.ohms > 0)) throw new Error(`Resistor "${el.id}" must have a resistance above zero.`);
      const g = 1 / el.ohms;
      if (el.a !== 0) A[row(el.a)][row(el.a)] += g;
      if (el.b !== 0) A[row(el.b)][row(el.b)] += g;
      if (el.a !== 0 && el.b !== 0) {
        A[row(el.a)][row(el.b)] -= g;
        A[row(el.b)][row(el.a)] -= g;
      }
    } else {
      const k = n + sourceIndex++;
      if (el.plus !== 0) {
        A[row(el.plus)][k] += 1;
        A[k][row(el.plus)] += 1;
      }
      if (el.minus !== 0) {
        A[row(el.minus)][k] -= 1;
        A[k][row(el.minus)] -= 1;
      }
      z[k] = el.volts;
    }
  }

  const x = gaussianSolve(A, z);

  const voltages = [0, ...x.slice(0, n)];
  const currents: Record<string, number> = {};
  sourceIndex = 0;
  for (const el of elements) {
    if (el.kind === 'resistor') {
      currents[el.id] = (voltages[el.a] - voltages[el.b]) / el.ohms;
    } else {
      // The unknown is the current from plus to minus *through* the source,
      // so the current it delivers to the circuit is the negative of that.
      currents[el.id] = -x[n + sourceIndex++];
    }
  }
  return { voltages, currents };
}

/** Solve A·x = z by Gaussian elimination with partial pivoting. */
function gaussianSolve(A: number[][], z: number[]): number[] {
  const n = z.length;
  const M = A.map((r, i) => [...r, z[i]]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-18) {
      throw new Error('This circuit cannot be solved (for example, two batteries fighting each other through plain wire).');
    }
    [M[col], M[pivot]] = [M[pivot], M[col]];
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / M[col][col];
      if (f === 0) continue;
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) sum -= M[r][c] * x[c];
    x[r] = sum / M[r][r];
  }
  return x;
}
