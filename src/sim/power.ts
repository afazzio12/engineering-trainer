/**
 * The sums behind Chapter 4's pictures: energy, battery run time, warm wires and efficiency.
 * Everything here is plain arithmetic, so the lessons' numbers can be checked against it.
 */

export type TimeUnit = 's' | 'min' | 'h';
export const SECONDS_IN: Record<TimeUnit, number> = { s: 1, min: 60, h: 3600 };
const UNIT_NAMES: Record<TimeUnit, string> = { s: 'second', min: 'minute', h: 'hour' };

/** Energy in joules: watts are joules per second, so multiply by the seconds. */
export function joules(watts: number, time: number, unit: TimeUnit = 's'): number {
  return watts * time * SECONDS_IN[unit];
}

/** "1,500", "0.25", "11.1": a plain number with thousands separators and no trailing zeros. */
export function plain(n: number, decimals = 2): string {
  return Number(n.toFixed(decimals)).toLocaleString('en-US', { maximumFractionDigits: decimals });
}

/** The same number as it appears in an event name: "360000", "0.5", "11.1". */
export function eventNumber(n: number): string {
  return String(Number(n.toFixed(2)));
}

/** "3 minutes", "1 hour", "30 seconds". */
export function formatTime(time: number, unit: TimeUnit): string {
  return `${plain(time)} ${UNIT_NAMES[unit]}${time === 1 ? '' : 's'}`;
}

// ---------- Batteries ----------

/** Hours a battery lasts: its capacity in milliamp-hours divided by the current in milliamps. */
export function runHours(mah: number, ma: number): number {
  return mah / ma;
}

/** "20 hours", "1 hour", "2.5 hours", "45 minutes". */
export function formatHours(hours: number): string {
  if (hours < 1) return `${plain(hours * 60, 0)} minutes`;
  const shown = Number(hours.toFixed(1));
  return `${plain(shown, 1)} hour${shown === 1 ? '' : 's'}`;
}

/** For long run times, the same figure in days: "about 8.3 days". Empty for anything under two days. */
export function alsoDays(hours: number): string {
  return hours >= 48 ? `about ${plain(hours / 24, 1)} days` : '';
}

/** Energy stored, in watt-hours: volts times amp-hours. */
export function wattHours(volts: number, mah: number): number {
  return (volts * mah) / 1000;
}

// ---------- Warm wires ----------

/** Ohms in a copper wire 1 m long and 1 mm² in cross-section. Rounded the same way as in lesson 1.4.2. */
export const COPPER_OHMS = 0.02;
export const ROOM_CELSIUS = 20;

export type HeatBand = 'cool' | 'warm' | 'hot' | 'danger';

export interface WireHeat {
  /** Resistance of one meter of the wire. */
  ohms: number;
  /** Heat made in each meter, in watts. */
  watts: number;
  /** Roughly where the wire's temperature settles, in open air. */
  celsius: number;
  band: HeatBand;
}

/**
 * How warm one meter of insulated copper wire gets, hanging in still air.
 *
 * The heat made is exact: current squared times the wire's resistance.
 * The temperature is an estimate. A wire settles where it sheds heat as fast as it makes it,
 * and it sheds heat through its surface, so a thicker wire also has more surface to cool by.
 * The figures land close to what real wiring tables allow.
 */
export function wireHeat(amps: number, area: number): WireHeat {
  const ohms = COPPER_OHMS / area;
  const watts = amps * amps * ohms;
  const copperMm = 2 * Math.sqrt(area / Math.PI);
  const outerMm = copperMm + 1.6; // 0.8 mm of insulation all round
  const surface = (Math.PI * outerMm) / 1000; // m² of surface on each meter
  const AIR = 12; // watts shed per m² for each degree above the room
  const celsius = ROOM_CELSIUS + watts / (AIR * surface);
  const band: HeatBand = celsius < 30 ? 'cool' : celsius < 45 ? 'warm' : celsius < 70 ? 'hot' : 'danger';
  return { ohms, watts, celsius, band };
}

// ---------- Efficiency ----------

/** Useful output as a percentage of the input. */
export function efficiency(input: number, useful: number): number {
  return (100 * useful) / input;
}
