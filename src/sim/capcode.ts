/**
 * Real capacitors: reading the three-digit code on a small one, and whether an electrolytic
 * survives the way it has been fitted.
 *
 * Everything here is plain arithmetic, so the lessons' numbers can be checked against it.
 */

/** A number with thousands separators and no trailing zeros: "100,000", "0.1", "4.7". */
function num(n: number): string {
  return Number(n.toPrecision(6)).toLocaleString('en-US', { maximumFractionDigits: 6 });
}

/**
 * The value a three-digit code stands for, in picofarads: the first two digits, then that many zeros.
 * "104" is 10 followed by 4 zeros: 100,000 pF. Anything that is not such a code gives undefined.
 * (Third digits 8 and 9 mean "divide", on parts too small for these lessons, so they are not read.)
 */
export function decodeCap(code: string): number | undefined {
  if (!/^[1-9]\d[0-7]$/.test(code)) return undefined;
  return Number(code.slice(0, 2)) * 10 ** Number(code[2]);
}

/** The three-digit code for a value in picofarads, when it has one: 100,000 gives "104". */
export function encodeCap(picofarads: number): string | undefined {
  if (!Number.isInteger(picofarads) || picofarads < 10) return undefined;
  let lead = picofarads;
  let zeros = 0;
  while (lead >= 100 && lead % 10 === 0) {
    lead /= 10;
    zeros++;
  }
  return lead < 100 && zeros <= 7 ? `${lead}${zeros}` : undefined;
}

/** A value in the unit people would say it in: "47 pF", "100 nF", "470 µF". */
export function formatCap(picofarads: number): string {
  if (picofarads < 1000) return `${num(picofarads)} pF`;
  if (picofarads < 1e6) return `${num(picofarads / 1000)} nF`;
  return `${num(picofarads / 1e6)} µF`;
}

/** The same value in every unit worth writing: "100,000 pF = 100 nF = 0.1 µF". */
export function capUnits(picofarads: number): string {
  const steps = [`${num(picofarads)} pF`];
  if (picofarads >= 1000) steps.push(`${num(picofarads / 1000)} nF`);
  if (picofarads >= 10000) steps.push(`${num(picofarads / 1e6)} µF`);
  return steps.join(' = ');
}

/** The working for a code: "10 then 4 zeros = 100,000 pF = 100 nF = 0.1 µF". */
export function decodeWorking(code: string): string | undefined {
  const pf = decodeCap(code);
  if (pf === undefined) return undefined;
  const zeros = Number(code[2]);
  const count = zeros === 0 ? 'no zeros' : zeros === 1 ? '1 zero' : `${zeros} zeros`;
  return `${code.slice(0, 2)} then ${count} = ${capUnits(pf)}`;
}

export type CapKind = 'ceramic' | 'electrolytic';

export interface CapItem {
  id: string;
  kind: CapKind;
  /** Ceramic: the three digits printed on it. */
  code?: string;
  /** The value in microfarads. An electrolytic has it printed on the can. */
  microfarads?: number;
  /** Electrolytic: the most voltage it is made for, in volts. */
  rating?: number;
  label?: string;
}

/** An item's value in picofarads, from its code or its stated value. */
export function picofaradsOf(item: CapItem): number | undefined {
  if (item.kind === 'ceramic' && item.code !== undefined) return decodeCap(String(item.code));
  return typeof item.microfarads === 'number' ? Math.round(item.microfarads * 1e6) : undefined;
}

/** What is printed on an electrolytic: "470 µF" and "16 V". */
export function printedOn(item: CapItem): string[] {
  const lines: string[] = [];
  if (typeof item.microfarads === 'number') lines.push(`${num(item.microfarads)} µF`);
  if (typeof item.rating === 'number') lines.push(`${num(item.rating)} V`);
  return lines;
}

export type FitVerdict = 'ok' | 'reversed' | 'overvoltage';

/**
 * What happens to an electrolytic across a supply. Backward, any voltage at all ruins it; the right way
 * round, it is fine up to and including its rating.
 */
export function fitVerdict(rating: number, volts: number, reversed: boolean): FitVerdict {
  if (reversed && volts > 0) return 'reversed';
  return volts > rating ? 'overvoltage' : 'ok';
}

/** One line saying what has happened, and why. */
export function fitStatus(verdict: FitVerdict, rating: number, volts: number): string {
  if (verdict === 'reversed') return 'Failed. It is fitted backward: the insulating layer inside breaks down.';
  if (verdict === 'overvoltage') return `Failed. ${num(volts)} V across a part rated for ${num(rating)} V.`;
  return `Fine. It is the right way round, and ${num(volts)} V is ${volts === rating ? 'just ' : ''}within its ${num(rating)} V rating.`;
}

/** A plain number for a label: "6.3", "2,200". */
export const formatPlain = num;

// ---------- Checks on what a lesson asks for ----------

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
function unknownFields(thing: Record<string, unknown>, known: string[], where: string): string[] {
  return Object.keys(thing)
    .filter((k) => !known.includes(k))
    .map((k) => `${where} has a field "${k}" that the picture does not know`);
}

/** Problems with a `capcode` picture's settings, in plain words. An empty list means it is sound. */
export function checkCapCode(config: unknown): string[] {
  if (!isObject(config)) return ['capcode needs settings: a list of items'];
  const problems = unknownFields(config, ['items', 'decode', 'hide', 'letters', 'tap', 'expect'], 'capcode');
  for (const flag of ['decode', 'hide', 'letters', 'tap']) if (config[flag] !== undefined && typeof config[flag] !== 'boolean') problems.push(`capcode: "${flag}" must be true or false`);
  if (config.decode === true && config.hide === true) problems.push('capcode: "decode" shows the working and "hide" leaves it out, so they cannot both be set');
  const items = config.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > 3) return [...problems, 'capcode needs one to three items'];
  const values: Record<string, number | undefined> = {};
  for (const [i, raw] of items.entries()) {
    const where = `capcode item ${i + 1}`;
    if (!isObject(raw)) {
      problems.push(`${where} is not a set of fields`);
      continue;
    }
    problems.push(...unknownFields(raw, ['id', 'kind', 'code', 'microfarads', 'rating', 'label'], where));
    const id = raw.id;
    if (typeof id !== 'string' || !/^[a-z0-9]+$/i.test(id)) problems.push(`${where} needs an id made of letters and digits`);
    else if (id in values) problems.push(`${where} repeats the id "${id}"`);
    if (raw.label !== undefined && typeof raw.label !== 'string') problems.push(`${where}: "label" must be text`);
    if (raw.microfarads !== undefined && !positive(raw.microfarads)) problems.push(`${where}: "microfarads" must be a number above zero`);
    if (raw.rating !== undefined && !positive(raw.rating)) problems.push(`${where}: "rating" must be a number of volts above zero`);
    let pf: number | undefined;
    if (raw.kind === 'ceramic') {
      const code = raw.code === undefined ? undefined : String(raw.code);
      pf = code === undefined ? undefined : decodeCap(code);
      if (code === undefined) problems.push(`${where} is a ceramic, so it needs a three-digit code`);
      else if (pf === undefined) problems.push(`${where}: "${code}" is not a three-digit code the picture can read`);
      else if (positive(raw.microfarads) && Math.abs(pf - raw.microfarads * 1e6) > pf * 1e-9) problems.push(`${where}: the code ${code} means ${formatCap(pf)}, not ${num(raw.microfarads)} µF`);
      if (raw.rating !== undefined) problems.push(`${where}: a ceramic is drawn without a voltage rating`);
    } else if (raw.kind === 'electrolytic') {
      if (!positive(raw.microfarads)) problems.push(`${where} is an electrolytic, so it needs its value in microfarads`);
      else pf = Math.round(raw.microfarads * 1e6);
      if (raw.code !== undefined) problems.push(`${where}: an electrolytic has its value printed in full, not a code`);
    } else problems.push(`${where}: "kind" must be ceramic or electrolytic`);
    if (typeof id === 'string') values[id] = pf;
  }
  const expect = config.expect;
  if (expect !== undefined) {
    if (!isObject(expect)) problems.push('capcode: "expect" must list a value in picofarads for each id');
    else
      for (const [id, want] of Object.entries(expect)) {
        if (!(id in values)) problems.push(`capcode: "expect" names "${id}", which is not one of the items`);
        else if (values[id] !== undefined && values[id] !== want) problems.push(`capcode: the lesson expects "${id}" to be ${String(want)} pF, but it is ${num(values[id] as number)} pF`);
      }
  }
  return problems;
}

/** The supply voltages a `capfit` picture can show, lowest first as listed. */
export function fitVolts(config: Record<string, unknown> | undefined): number[] {
  const v = config?.volts;
  return Array.isArray(v) ? (v as number[]) : typeof v === 'number' ? [v] : [5];
}

/** The supply voltage a `capfit` picture starts at. */
export function fitStartVolts(config: Record<string, unknown> | undefined): number {
  return typeof config?.startVolts === 'number' ? config.startVolts : fitVolts(config)[0];
}

/** Problems with a `capfit` picture's settings, in plain words. An empty list means it is sound. */
export function checkCapFit(config: unknown): string[] {
  if (!isObject(config)) return ['capfit needs settings: a rating and the supply voltages'];
  const problems = unknownFields(config, ['rating', 'volts', 'startVolts', 'reversed', 'still', 'hideVerdict', 'expect'], 'capfit');
  for (const flag of ['reversed', 'still', 'hideVerdict']) if (config[flag] !== undefined && typeof config[flag] !== 'boolean') problems.push(`capfit: "${flag}" must be true or false`);
  if (!positive(config.rating)) problems.push('capfit needs "rating": the capacitor\'s voltage rating, above zero');
  const listed = config.volts;
  const volts = Array.isArray(listed) ? listed : [listed];
  if (listed === undefined || volts.length === 0 || !volts.every(positive)) problems.push('capfit needs "volts": one supply voltage, or a list of them, each above zero');
  else {
    if (new Set(volts).size !== volts.length) problems.push('capfit: "volts" lists the same voltage twice');
    if (volts.some((v, i) => i > 0 && v <= volts[i - 1])) problems.push('capfit: "volts" must run from lowest to highest');
    if (config.startVolts !== undefined && !volts.includes(config.startVolts as number)) problems.push(`capfit: "startVolts" is ${String(config.startVolts)}, which is not one of the voltages listed`);
    if (positive(config.rating) && volts.length > 1 && volts[0] > config.rating) problems.push('capfit: even the lowest voltage is over the rating, so a new capacitor would fail at once');
  }
  if (config.expect !== undefined) {
    if (config.expect !== 'ok' && config.expect !== 'reversed' && config.expect !== 'overvoltage') problems.push('capfit: "expect" must be ok, reversed or overvoltage');
    else if (problems.length === 0) {
      const verdict = fitVerdict(config.rating as number, fitStartVolts(config), config.reversed === true);
      if (verdict !== config.expect) problems.push(`capfit: the lesson expects "${config.expect}" at the start, but the picture starts as "${verdict}"`);
    }
  }
  return problems;
}

/** Every event the capacitor-part pictures can send. */
export const CAPPARTS_EVENTS: RegExp[] = [/^cap-[a-z0-9]+$/i, /^(turned|failed-reversed|failed-overvoltage|replaced|slide|ok)$/];
