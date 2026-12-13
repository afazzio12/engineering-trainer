import { describe, expect, it } from 'vitest';
import { readBands, formatOhms } from '../sim/bands';
import type { BandsQuestion, ChoiceQuestion, NumericQuestion, OrderQuestion } from '../content/schema';
import { evaluateBands, evaluateChoice, evaluateNumeric, evaluateOrder, parseNumber, shuffled } from './evaluate';

const extras = { prompt: 'p', simpler: 's', deeper: 'd' };

describe('reading typed numbers', () => {
  it('accepts the usual ways of writing a number', () => {
    expect(parseNumber('0.15')).toBe(0.15);
    expect(parseNumber(' .15 ')).toBe(0.15);
    expect(parseNumber('0,15')).toBe(0.15);
    expect(parseNumber('250')).toBe(250);
    expect(parseNumber('-2')).toBe(-2);
  });
  it('reads grouped thousands as thousands', () => {
    expect(parseNumber('1,500')).toBe(1500);
    expect(parseNumber('400,000')).toBe(400000);
    expect(parseNumber('400 000')).toBe(400000);
    expect(parseNumber('1,500.5')).toBe(1500.5);
  });
  it('rejects things that are not numbers', () => {
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('1.2.3')).toBeNull();
    expect(parseNumber('0.15 A')).toBeNull();
  });
});

describe('multiple choice', () => {
  const q: ChoiceQuestion = {
    kind: 'choice',
    ...extras,
    options: [
      { id: 'a', text: 'A', feedback: 'fa', short: 'sa', misconception: 'm-a' },
      { id: 'b', text: 'B', feedback: 'fb', short: 'sb', correct: true },
      { id: 'c', text: 'C', feedback: 'fc', short: 'sc', misconception: 'm-c' },
    ],
  };
  it('marks the right option and explains the others', () => {
    const v = evaluateChoice(q, 'b');
    expect(v.correct).toBe(true);
    expect(v.feedback).toBe('fb');
    expect(v.misconception).toBeUndefined();
    expect(v.others?.map((o) => o.label)).toEqual(['A', 'C']);
  });
  it('gives a wrong option its own explanation and names the misunderstanding', () => {
    const v = evaluateChoice(q, 'c');
    expect(v.correct).toBe(false);
    expect(v.feedback).toBe('fc');
    expect(v.misconception).toBe('m-c');
    expect(v.others?.find((o) => o.isCorrect)?.label).toBe('B');
  });
});

describe('numeric entry', () => {
  const q: NumericQuestion = {
    kind: 'numeric',
    ...extras,
    template: '{out} and {back}',
    blanks: [
      { id: 'out', answer: 0.15 },
      { id: 'back', answer: 0.15 },
    ],
    correct: 'yes',
    recognized: [
      { when: { out: 0.15, back: 0 }, feedback: 'nothing returns', misconception: 'source' },
      { when: { out: '>0.15', back: 0.15 }, feedback: 'sends extra', misconception: 'extra' },
    ],
    fallback: 'worked',
  };
  it('accepts the right answer', () => {
    expect(evaluateNumeric(q, { out: 0.15, back: 0.15 }).correct).toBe(true);
  });
  it('recognizes likely mistakes and explains each one', () => {
    expect(evaluateNumeric(q, { out: 0.15, back: 0 })).toMatchObject({ correct: false, feedback: 'nothing returns', misconception: 'source' });
    expect(evaluateNumeric(q, { out: 0.3, back: 0.15 })).toMatchObject({ correct: false, feedback: 'sends extra' });
  });
  it('falls back to a worked solution for anything else', () => {
    expect(evaluateNumeric(q, { out: 7, back: 9 })).toMatchObject({ correct: false, feedback: 'worked' });
  });
  it('allows a little rounding but not a wrong answer', () => {
    const one: NumericQuestion = { ...q, template: '{x}', blanks: [{ id: 'x', answer: 250 }], recognized: [] };
    expect(evaluateNumeric(one, { x: 250.5 }).correct).toBe(true);
    expect(evaluateNumeric(one, { x: 25 }).correct).toBe(false);
    expect(evaluateNumeric(one, { x: 2500 }).correct).toBe(false);
  });
});

describe('ordering', () => {
  const q: OrderQuestion = {
    kind: 'order',
    ...extras,
    items: [
      { id: 'b', text: 'B' },
      { id: 'c', text: 'C' },
      { id: 'a', text: 'A' },
    ],
    answer: ['a', 'b', 'c'],
    topLabel: 'top',
    bottomLabel: 'bottom',
    correct: 'yes',
    recognized: [{ order: ['c', 'b', 'a'], feedback: 'reversed', misconception: 'backwards' }],
    fallback: 'worked',
  };
  it('accepts only the exact order', () => {
    expect(evaluateOrder(q, ['a', 'b', 'c']).correct).toBe(true);
    expect(evaluateOrder(q, ['c', 'b', 'a'])).toMatchObject({ correct: false, feedback: 'reversed', misconception: 'backwards' });
    expect(evaluateOrder(q, ['b', 'a', 'c'])).toMatchObject({ correct: false, feedback: 'worked' });
  });
});

describe('color bands', () => {
  it('reads four-band resistors', () => {
    expect(readBands(['yellow', 'violet', 'red', 'gold'])).toMatchObject({ ohms: 4700, tolerancePercent: 5 });
    expect(readBands(['brown', 'black', 'orange', 'gold']).ohms).toBe(10000);
    expect(readBands(['red', 'red', 'brown', 'gold']).ohms).toBe(220);
    expect(readBands(['brown', 'black', 'black', 'gold']).ohms).toBe(10);
    expect(formatOhms(4700)).toBe('4.7 kΩ');
  });
  const q: BandsQuestion = { kind: 'bands', ...extras, bands: ['yellow', 'violet', 'red', 'gold'] };
  it('accepts the right value and shows the working', () => {
    const v = evaluateBands(q, 4700);
    expect(v.correct).toBe(true);
    expect(v.feedback).toContain('4.7 kΩ');
  });
  it('spots the third band being read as a digit', () => {
    expect(evaluateBands(q, 472)).toMatchObject({ correct: false, misconception: 'third-band-is-a-digit' });
  });
  it('spots a slip in the number of zeros', () => {
    const v = evaluateBands(q, 47000);
    expect(v.correct).toBe(false);
    expect(v.misconception).toBeTruthy();
  });
});

describe('mixing up the options', () => {
  it('keeps every item, exactly once, and leaves the original list alone', () => {
    const original = ['a', 'b', 'c', 'd'];
    const mixed = shuffled(original);
    expect([...mixed].sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(original).toEqual(['a', 'b', 'c', 'd']);
  });

  it('follows the random numbers it is given', () => {
    expect(shuffled(['a', 'b', 'c', 'd'], () => 0)).toEqual(['b', 'c', 'd', 'a']);
    expect(shuffled(['a', 'b', 'c', 'd'], () => 0.999)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('puts each item first about equally often', () => {
    const first: Record<string, number> = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 3000; i++) first[shuffled(['a', 'b', 'c'])[0]]++;
    for (const n of Object.values(first)) expect(n).toBeGreaterThan(800);
  });
});
