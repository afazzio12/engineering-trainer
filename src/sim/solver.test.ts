import { describe, expect, it } from 'vitest';
import { solve } from './solver';
import { formatAmps, formatVolts, labelVolts, solveLoop } from './loop';

// Every expected number below was worked out by hand with Ohm's law
// and Kirchhoff's laws, then written here for the solver to match.
// Results are compared to six decimal places: the solver adds a deliberate,
// vanishingly small leak (see LEAK in solver.ts) that shifts answers by
// less than a billionth.

describe('solver: hand-solved circuits', () => {
  it('one resistor: 9 V across 450 Ω gives 0.02 A', () => {
    const s = solve(2, [
      { kind: 'source', id: 'bat', plus: 1, minus: 0, volts: 9 },
      { kind: 'resistor', id: 'r', a: 1, b: 0, ohms: 450 },
    ]);
    expect(s.currents.bat).toBeCloseTo(0.02, 6);
    expect(s.currents.r).toBeCloseTo(0.02, 6);
    expect(s.voltages[1]).toBeCloseTo(9, 6);
  });

  it('two resistors in series share the voltage in proportion', () => {
    // 12 V across 100 Ω + 200 Ω: I = 12/300 = 0.04 A, middle node at 8 V.
    const s = solve(3, [
      { kind: 'source', id: 'bat', plus: 1, minus: 0, volts: 12 },
      { kind: 'resistor', id: 'r1', a: 1, b: 2, ohms: 100 },
      { kind: 'resistor', id: 'r2', a: 2, b: 0, ohms: 200 },
    ]);
    expect(s.currents.bat).toBeCloseTo(0.04, 6);
    expect(s.currents.r1).toBeCloseTo(0.04, 6);
    expect(s.currents.r2).toBeCloseTo(0.04, 6);
    expect(s.voltages[2]).toBeCloseTo(8, 6);
  });

  it('two resistors in parallel: branch currents add up to the battery current', () => {
    // 6 V across 100 Ω and 300 Ω side by side: 0.06 A + 0.02 A = 0.08 A.
    const s = solve(2, [
      { kind: 'source', id: 'bat', plus: 1, minus: 0, volts: 6 },
      { kind: 'resistor', id: 'r1', a: 1, b: 0, ohms: 100 },
      { kind: 'resistor', id: 'r2', a: 1, b: 0, ohms: 300 },
    ]);
    expect(s.currents.r1).toBeCloseTo(0.06, 6);
    expect(s.currents.r2).toBeCloseTo(0.02, 6);
    expect(s.currents.bat).toBeCloseTo(0.08, 6);
  });

  it('a mixed circuit: 100 Ω in series with (200 Ω parallel 200 Ω)', () => {
    // Parallel pair = 100 Ω, total 200 Ω, I = 10/200 = 0.05 A, 0.025 A per branch.
    const s = solve(3, [
      { kind: 'source', id: 'bat', plus: 1, minus: 0, volts: 10 },
      { kind: 'resistor', id: 'r1', a: 1, b: 2, ohms: 100 },
      { kind: 'resistor', id: 'r2', a: 2, b: 0, ohms: 200 },
      { kind: 'resistor', id: 'r3', a: 2, b: 0, ohms: 200 },
    ]);
    expect(s.currents.bat).toBeCloseTo(0.05, 6);
    expect(s.currents.r2).toBeCloseTo(0.025, 6);
    expect(s.currents.r3).toBeCloseTo(0.025, 6);
    expect(s.voltages[2]).toBeCloseTo(5, 6);
  });

  it('a disconnected part carries no current and does not break the solver', () => {
    const s = solve(3, [
      { kind: 'source', id: 'bat', plus: 1, minus: 0, volts: 9 },
      { kind: 'resistor', id: 'r1', a: 1, b: 2, ohms: 100 }, // node 2 goes nowhere
    ]);
    expect(Math.abs(s.currents.bat)).toBeLessThan(1e-9);
  });

  it('an ideal wire (0 V source) reports the current flowing through it', () => {
    const s = solve(3, [
      { kind: 'source', id: 'bat', plus: 1, minus: 0, volts: 3 },
      { kind: 'source', id: 'wire', plus: 1, minus: 2, volts: 0 },
      { kind: 'resistor', id: 'r', a: 2, b: 0, ohms: 15 },
    ]);
    expect(s.currents.r).toBeCloseTo(0.2, 6);
    expect(Math.abs(s.currents.wire)).toBeCloseTo(0.2, 6);
  });
});

describe('single loop', () => {
  it('3 V round a 15 Ω bulb is 0.20 A', () => {
    const r = solveLoop(3, [{ id: 'bulb', ohms: 15 }]);
    expect(r.current).toBeCloseTo(0.2, 6);
    expect(r.open).toBe(false);
    expect(r.power.bulb).toBeCloseTo(0.6, 6); // P = I²R = 0.04 × 15
  });

  it('a closed switch changes nothing; an open one stops everything', () => {
    const closed = solveLoop(3, [{ id: 'sw', ohms: 0 }, { id: 'bulb', ohms: 15 }]);
    expect(closed.current).toBeCloseTo(0.2, 6);
    const open = solveLoop(3, [{ id: 'sw', ohms: 0, open: true }, { id: 'bulb', ohms: 15 }]);
    expect(open.current).toBe(0);
    expect(open.open).toBe(true);
    expect(open.power.bulb).toBe(0);
  });

  it('two bulbs in a loop: resistances add, one current', () => {
    const r = solveLoop(3, [{ id: 'b1', ohms: 12.5 }, { id: 'b2', ohms: 12.5 }]);
    expect(r.current).toBeCloseTo(0.12, 6);
  });

  it('an insulator in the loop leaves no current worth showing', () => {
    const r = solveLoop(3, [{ id: 'gap', ohms: 1e13 }, { id: 'bulb', ohms: 15 }]);
    expect(r.current).toBe(0);
  });

  it('formats like a meter', () => {
    expect(formatAmps(0.2)).toBe('0.20 A');
    expect(formatAmps(0)).toBe('0.00 A');
    expect(formatAmps(1e-9)).toBe('0.00 A');
    expect(formatAmps(2)).toBe('2.00 A');
  });
});

describe('voltages round a single loop', () => {
  it('puts the whole battery voltage across a single part', () => {
    const r = solveLoop(4.5, [{ id: 'bulb', ohms: 22.5 }]);
    expect(r.volts).toHaveLength(2);
    expect(r.volts[0]).toBeCloseTo(4.5, 6);
    expect(r.volts[1]).toBe(0);
    expect(r.current).toBeCloseTo(0.2, 6);
  });

  it('shares it between two equal parts', () => {
    const r = solveLoop(6, [
      { id: 'a', ohms: 15 },
      { id: 'b', ohms: 15 },
    ]);
    expect(r.volts.map((v) => Number(v.toFixed(6)))).toEqual([6, 3, 0]);
  });

  it('leaves the full voltage across an open switch, and none across the load after it', () => {
    const r = solveLoop(4.5, [
      { id: 'switch', ohms: 0, open: true },
      { id: 'bulb', ohms: 22.5 },
    ]);
    expect(r.current).toBe(0);
    expect(r.volts[0]).toBeCloseTo(4.5, 6);
    expect(r.volts[1]).toBeCloseTo(0, 6);
    expect(r.volts[2]).toBe(0);
  });

  it('formats readings with a real minus sign and no "-0"', () => {
    expect(formatVolts(4.5)).toBe('4.50 V');
    expect(formatVolts(-4.5)).toBe('−4.50 V');
    expect(formatVolts(-0.0000001)).toBe('0.00 V');
    expect(labelVolts(3)).toBe('3 V');
    expect(labelVolts(-4.5)).toBe('−4.5 V');
    expect(labelVolts(0)).toBe('0 V');
  });
});
