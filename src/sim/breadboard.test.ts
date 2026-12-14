import { describe, expect, it } from 'vitest';
import { analyzeBoard, holesOf, netOf, type BoardPart } from './breadboard';

const wires: BoardPart[] = [
  { id: 'w1', kind: 'wire', from: 'L+3', to: 'a3' },
  { id: 'w2', kind: 'wire', from: 'a9', to: 'L-9' },
];
const build = (r: [string, string], d: [string, string]): BoardPart[] => [...wires, { id: 'r', kind: 'resistor', ohms: 470, from: r[0], to: r[1] }, { id: 'd', kind: 'led', from: d[0], to: d[1] }];

describe('which holes are joined', () => {
  it('joins five holes in half a row, and not across the middle gap', () => {
    expect(netOf('a4')).toBe(netOf('e4'));
    expect(netOf('e4')).not.toBe(netOf('f4'));
    expect(netOf('c4')).not.toBe(netOf('c5'));
    expect(holesOf('B4', 10)).toEqual(['f4', 'g4', 'h4', 'i4', 'j4']);
  });
  it('joins a rail from top to bottom, and keeps the four rails apart', () => {
    expect(netOf('L+1')).toBe(netOf('L+10'));
    expect(new Set(['L+2', 'L-2', 'R+2', 'R-2'].map(netOf)).size).toBe(4);
    expect(holesOf('L-', 3)).toEqual(['L-1', 'L-2', 'L-3']);
  });
});

describe('what a build does', () => {
  it('lights the LED through the resistor, at about 15 mA', () => {
    const s = analyzeBoard(build(['c3', 'c7'], ['e7', 'e9']), 9);
    expect(s.verdict).toBe('lit');
    expect(s.amps.d).toBeCloseTo(7 / 481, 4);
    expect(s.amps.r).toBeCloseTo(s.amps.d, 6);
  });
  it('notices an LED put in backward', () => {
    expect(analyzeBoard(build(['c3', 'c7'], ['e9', 'e7']), 9).verdict).toBe('backward');
  });
  it('notices both legs of a part on one strip', () => {
    const s = analyzeBoard(build(['b3', 'd3'], ['e3', 'e9']), 9);
    expect(s.verdict).toBe('same-row');
    expect(s.part).toBe('r');
  });
  it('warns when the LED has no resistor in its path', () => {
    expect(analyzeBoard([...wires, { id: 'd', kind: 'led', from: 'c3', to: 'c9' }], 9).verdict).toBe('over');
  });
  it('finds no loop when the parts sit side by side without sharing a strip', () => {
    expect(analyzeBoard(build(['c3', 'c6'], ['e7', 'e9']), 9).verdict).toBe('open');
    expect(analyzeBoard(build(['c3', 'h7'], ['e7', 'e9']), 9).verdict).toBe('open');
  });
  it('finds no loop on the right-hand rails, which the battery does not feed', () => {
    const parts: BoardPart[] = [
      { id: 'w1', kind: 'wire', from: 'R+3', to: 'j3' },
      { id: 'w2', kind: 'wire', from: 'j9', to: 'R-9' },
      { id: 'r', kind: 'resistor', ohms: 470, from: 'h3', to: 'h7' },
      { id: 'd', kind: 'led', from: 'g7', to: 'g9' },
    ];
    expect(analyzeBoard(parts, 9).verdict).toBe('open');
  });
  it('calls a wire from rail to rail a short circuit', () => {
    expect(analyzeBoard([{ id: 'w', kind: 'wire', from: 'L+4', to: 'L-4' }], 9).verdict).toBe('short');
  });
  it('copes with parts that are only half plugged in, and with no battery', () => {
    expect(analyzeBoard([{ id: 'r', kind: 'resistor', from: 'c3' }], 9).verdict).toBe('open');
    expect(analyzeBoard(build(['c3', 'c7'], ['e7', 'e9']), null).verdict).toBe('open');
  });
});
