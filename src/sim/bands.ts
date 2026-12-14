/**
 * Resistor color bands (four-band resistors).
 * Band 1 and 2 are digits, band 3 is a multiplier, band 4 is the tolerance.
 */

export const DIGIT_COLORS = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'gray', 'white'] as const;

export const COLOR_HEX: Record<string, string> = {
  black: '#1a1a1a',
  brown: '#7b4a1e',
  red: '#d62828',
  orange: '#f77f00',
  yellow: '#ffd60a',
  green: '#2a9d4b',
  blue: '#2563eb',
  violet: '#8b5cf6',
  gray: '#8d99ae',
  white: '#f8f9fa',
  gold: '#c9a227',
  silver: '#b8c0cc',
};

const MULTIPLIER: Record<string, number> = {
  silver: 0.01,
  gold: 0.1,
  black: 1,
  brown: 10,
  red: 100,
  orange: 1_000,
  yellow: 10_000,
  green: 100_000,
  blue: 1_000_000,
};

const TOLERANCE: Record<string, number> = { brown: 1, red: 2, gold: 5, silver: 10 };

/** Colors that can be a third (multiplier) band, smallest multiplier first. */
export const MULTIPLIER_COLORS = ['silver', 'gold', 'black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue'] as const;
/** Colors that can be a fourth (tolerance) band, loosest first. */
export const TOLERANCE_COLORS = ['silver', 'gold', 'red', 'brown'] as const;

export function multiplierOf(color: string): number | undefined {
  return MULTIPLIER[color];
}

export function toleranceOf(color: string): number | undefined {
  return TOLERANCE[color];
}

/**
 * The first three bands for a value: two digits and a multiplier.
 * Returns null for a value that two digits cannot show, such as 123 Ω.
 */
export function bandsFor(ohms: number): [string, string, string] | null {
  if (!(ohms > 0)) return null;
  for (const color of MULTIPLIER_COLORS) {
    const digits = ohms / MULTIPLIER[color];
    const whole = Math.round(digits);
    if (whole >= 10 && whole <= 99 && Math.abs(digits - whole) < 1e-6) return [DIGIT_COLORS[Math.floor(whole / 10)], DIGIT_COLORS[whole % 10], color];
  }
  return null;
}

export interface BandReading {
  ohms: number;
  tolerancePercent: number;
  digits: [number, number];
  multiplier: number;
}

export function readBands(bands: string[]): BandReading {
  const [a, b, m, t] = bands;
  const d1 = DIGIT_COLORS.indexOf(a as (typeof DIGIT_COLORS)[number]);
  const d2 = DIGIT_COLORS.indexOf(b as (typeof DIGIT_COLORS)[number]);
  if (d1 < 0 || d2 < 0) throw new Error(`"${a}" and "${b}" must both be digit colors.`);
  if (!(m in MULTIPLIER)) throw new Error(`"${m}" is not a multiplier color.`);
  if (!(t in TOLERANCE)) throw new Error(`"${t}" is not a tolerance color.`);
  const multiplier = MULTIPLIER[m];
  // Rounded to avoid results like 0.47000000000000003.
  const ohms = Number(((d1 * 10 + d2) * multiplier).toPrecision(6));
  return { ohms, tolerancePercent: TOLERANCE[t], digits: [d1, d2], multiplier };
}

/** "4.7 kΩ", "330 Ω", "1 MΩ" */
export function formatOhms(ohms: number): string {
  const trim = (n: number) => String(Number(n.toPrecision(6)));
  if (ohms >= 1_000_000) return `${trim(ohms / 1_000_000)} MΩ`;
  if (ohms >= 1_000) return `${trim(ohms / 1_000)} kΩ`;
  return `${trim(ohms)} Ω`;
}

export const OHM_UNITS = [
  { label: 'Ω', factor: 1 },
  { label: 'kΩ', factor: 1_000 },
  { label: 'MΩ', factor: 1_000_000 },
] as const;
