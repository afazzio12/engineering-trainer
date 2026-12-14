/**
 * Marks an answer and chooses the explanation to show.
 * Plain functions, so they can be tested without a screen.
 */
import type { BandsQuestion, ChoiceQuestion, NumericQuestion, OrderQuestion, PaintQuestion } from '../content/schema';
import { DIGIT_COLORS, bandsFor, formatOhms, multiplierOf, readBands } from '../sim/bands';

export interface Verdict {
  correct: boolean;
  /** The explanation for the answer that was given. */
  feedback: string;
  misconception?: string;
  /** For choice questions: a line about each option that was not picked. */
  others?: { label: string; text: string; isCorrect: boolean }[];
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

/**
 * The same items in a random order. Used to mix up the options of a multiple-choice
 * question each time it is shown, so the right answer has no usual position.
 * `random` can be swapped for a fixed sequence in tests.
 */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function evaluateChoice(q: ChoiceQuestion, optionId: string): Verdict {
  const chosen = q.options.find((o) => o.id === optionId);
  if (!chosen) throw new Error(`No option "${optionId}" in this question.`);
  return {
    correct: chosen.correct === true,
    feedback: chosen.feedback,
    misconception: chosen.correct ? undefined : chosen.misconception,
    others: q.options
      .map((o, i) => ({ o, label: LETTERS[i] }))
      .filter(({ o }) => o.id !== optionId)
      .map(({ o, label }) => ({ label, text: o.short, isCorrect: o.correct === true })),
  };
}

/**
 * Read what was typed into a number box. Accepts "0.15", ".15", "0,15" (comma as the decimal mark)
 * and "1,500" or "400 000" (grouped thousands). Returns null if it is not a number.
 */
export function parseNumber(raw: string): number | null {
  let cleaned = raw.trim();
  // Groups of exactly three digits after a comma or space are thousands, not decimals: "1,500", "400 000".
  if (/^-?[1-9]\d{0,2}([, ]\d{3})+(\.\d+)?$/.test(cleaned)) cleaned = cleaned.replace(/[, ]/g, '');
  cleaned = cleaned.replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  return Number(cleaned);
}

/**
 * Is the value close enough to the target to count as the same answer?
 * By default: within half a percent, and never as much as one in the target's last written place.
 * So 0.201 passes for 0.2 (a rounding difference), but 221 does not pass for 220.
 */
function near(value: number, target: number, tolerance?: number): boolean {
  if (tolerance !== undefined) return Math.abs(value - target) <= tolerance;
  const decimals = (String(target).split('.')[1] ?? '').length;
  const lastPlace = 0.5 * 10 ** -decimals;
  return Math.abs(value - target) <= Math.max(1e-9, Math.min(Math.abs(target) * 0.005, lastPlace));
}

function matches(value: number, rule: number | string, tolerance?: number): boolean {
  if (typeof rule === 'number') return near(value, rule, tolerance);
  const m = /^(>=|<=|>|<|!=)\s*(-?\d*\.?\d+)$/.exec(rule.trim());
  if (!m) throw new Error(`Cannot read the rule "${rule}". Use a number, or a comparison such as ">0.15".`);
  const n = Number(m[2]);
  switch (m[1]) {
    case '>':
      return value > n && !near(value, n, tolerance);
    case '<':
      return value < n && !near(value, n, tolerance);
    case '>=':
      return value > n || near(value, n, tolerance);
    case '<=':
      return value < n || near(value, n, tolerance);
    default:
      return !near(value, n, tolerance);
  }
}

export function evaluateNumeric(q: NumericQuestion, values: Record<string, number>): Verdict {
  const allRight = q.blanks.every((b) => near(values[b.id], b.answer, b.tolerance));
  if (allRight) return { correct: true, feedback: q.correct };
  for (const r of q.recognized ?? []) {
    const hit = Object.entries(r.when).every(([id, rule]) => {
      const blank = q.blanks.find((b) => b.id === id);
      return blank !== undefined && matches(values[id], rule, blank.tolerance);
    });
    if (hit) return { correct: false, feedback: r.feedback, misconception: r.misconception };
  }
  return { correct: false, feedback: q.fallback };
}

export function evaluateOrder(q: OrderQuestion, order: string[]): Verdict {
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
  if (same(order, q.answer)) return { correct: true, feedback: q.correct };
  const hit = (q.recognized ?? []).find((r) => same(order, r.order));
  if (hit) return { correct: false, feedback: hit.feedback, misconception: hit.misconception };
  return { correct: false, feedback: q.fallback };
}

/** Color-band feedback is written by the app from the bands themselves, so it can never disagree with them. */
export function evaluateBands(q: BandsQuestion, ohms: number): Verdict {
  const [c1, c2, c3, c4] = q.bands;
  const r = readBands(q.bands);
  const value = formatOhms(r.ohms);
  const times = `× ${r.multiplier.toLocaleString('en-US')}`;
  const working = `The first band, **${c1}**, is ${r.digits[0]}. The second, **${c2}**, is ${r.digits[1]}. That gives the digits ${r.digits[0]}${r.digits[1]}. The third band, **${c3}**, is the multiplier: ${times}.\n\n${r.digits[0]}${r.digits[1]} ${times} = **${value}**.\n\nThe last band, **${c4}**, is the tolerance: the real value is within ${r.tolerancePercent}% of that.`;

  if (near(ohms, r.ohms)) return { correct: true, feedback: `**Right: ${value}.**\n\n${working}` };

  const thirdDigit = DIGIT_COLORS.indexOf(c3 as (typeof DIGIT_COLORS)[number]);
  if (thirdDigit >= 0 && near(ohms, r.digits[0] * 100 + r.digits[1] * 10 + thirdDigit)) {
    return {
      correct: false,
      misconception: 'third-band-is-a-digit',
      feedback: `**Not quite.** You read the third band as a third digit (${thirdDigit}). It's an easy slip, because the same colors are used.\n\nOn a four-band resistor only the first two bands are digits. The third says how many times to multiply.\n\n${working}`,
    };
  }
  const ratio = ohms / r.ohms;
  if (ohms > 0 && near(Math.log10(ratio), Math.round(Math.log10(ratio)), 1e-6)) {
    return {
      correct: false,
      misconception: 'multiplier-slip',
      feedback: `**Close: the digits are right, but the size is off by a factor of ${ratio > 1 ? ratio.toLocaleString('en-US') : (1 / ratio).toLocaleString('en-US')}.** That points at the multiplier band or the unit.\n\n${working}`,
    };
  }
  return { correct: false, feedback: `**Not quite. Here is the reading, step by step.**\n\n${working}` };
}

/** "× 100 (add two zeros)": a multiplier said the way the lessons say it. */
function timesInWords(multiplier: number): string {
  const zeros = Math.round(Math.log10(multiplier));
  const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
  if (zeros === 0) return '× 1 (nothing to add)';
  if (zeros > 0) return `× ${multiplier.toLocaleString('en-US')} (add ${words[zeros]} zero${zeros === 1 ? '' : 's'})`;
  return `× ${multiplier}`;
}

/**
 * Marks a "choose the bands" answer: the first three bands, left to right.
 * As with reading bands, the explanation is built from the value itself.
 */
export function evaluatePaint(q: PaintQuestion, picked: string[]): Verdict {
  const want = bandsFor(q.ohms);
  if (!want) throw new Error(`${q.ohms} Ω cannot be shown with two digits and a multiplier.`);
  const [d1, d2] = [DIGIT_COLORS.indexOf(want[0] as (typeof DIGIT_COLORS)[number]), DIGIT_COLORS.indexOf(want[1] as (typeof DIGIT_COLORS)[number])];
  const multiplier = multiplierOf(want[2]) as number;
  const value = formatOhms(q.ohms);
  const inOhms = `${q.ohms.toLocaleString('en-US')} Ω`;
  const working = `${value === inOhms ? '' : `**${value}** is ${inOhms}. `}The first two digits are ${d1} and ${d2}: **${want[0]}**, then **${want[1]}**.\n\nTo get from ${d1}${d2} to ${q.ohms.toLocaleString('en-US')} you need ${timesInWords(multiplier)}, and the color for that is **${want[2]}**.\n\nSo the bands are **${want.join(', ')}**.`;

  if (picked.length === 3 && picked.every((c, i) => c === want[i])) return { correct: true, feedback: `**Right: ${want.join(', ')}.**\n\n${working}` };

  const digitsRight = picked[0] === want[0] && picked[1] === want[1];
  const written = String(Math.round(q.ohms));
  const thirdDigitColor = written.length >= 3 ? DIGIT_COLORS[Number(written[2])] : undefined;
  if (digitsRight && thirdDigitColor !== undefined && picked[2] === thirdDigitColor) {
    return {
      correct: false,
      misconception: 'third-band-is-a-digit',
      feedback: `**Not quite.** The first two bands are right. For the third you chose **${picked[2]}**, the color for the digit ${written[2]}, as if it were the third digit of ${written}.\n\nThe third band isn't a digit. It says how many times to multiply.\n\n${working}`,
    };
  }
  if (digitsRight) {
    return {
      correct: false,
      misconception: 'multiplier-slip',
      feedback: `**Close: the two digit bands are right, but the third band is off.** With **${picked[2]}** there, the resistor would read ${formatOhms(readBands([...picked, 'gold']).ohms)}.\n\n${working}`,
    };
  }
  if (picked[0] === want[1] && picked[1] === want[0] && want[0] !== want[1]) {
    return {
      correct: false,
      misconception: 'bands-out-of-order',
      feedback: `**Not quite.** You have the right two digit colors, in the wrong order. The first digit of the number goes on the first band.\n\n${working}`,
    };
  }
  return { correct: false, feedback: `**Not quite. Here it is, step by step.**\n\n${working}` };
}
