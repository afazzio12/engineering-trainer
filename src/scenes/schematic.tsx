/**
 * Circuit diagrams: the symbols, and whole schematics drawn on a grid.
 * What is joined to what is worked out in sim/schematic.ts.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { blownFuses, burntParts, canFlip, drawingsOf, formatWatts, hotParts, isDiodeLike, isReversed, ohmsOf, settle, usesPower, voltsOf, type Analysis, type Changes, type LedColor, type SchematicKind, type SchematicPart, type SchematicSpec, type Settled, type WattUnit } from '../sim/schematic';
import { formatOhms } from '../sim/bands';
import { formatVolts, labelVolts } from '../sim/loop';
import type { SceneEvent } from './LoopScene';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const ON_INK = 'var(--fig-on-ink)';
const RED = 'var(--fig-red)';
const AMBER = '#f59e0b';
/** What each color of LED glows: the lit body, and the softer halo round it. */
const LED_LIGHT: Record<LedColor, { body: string; halo: string }> = {
  red: { body: '#ef4444', halo: '#ef4444' },
  yellow: { body: '#facc15', halo: '#facc15' },
  green: { body: '#22c55e', halo: '#22c55e' },
  blue: { body: '#3b82f6', halo: '#3b82f6' },
  white: { body: '#ffffff', halo: '#bfdbfe' },
};

type Config = Record<string, unknown> | undefined;
interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

/** One grid square, in drawing units. */
const U = 56;
const PAD_X = 42;
const PAD_Y = 34;
/** How much of a part's length its symbol takes up; the rest is plain lead. */
const BODY = 40;

// ---------- The symbols ----------

/**
 * One symbol, drawn along a horizontal line from 0 to `length`.
 * `k` thickens the lines for small drawings.
 */
/** A part's label for a spoken name, unless the label only repeats what kind of part it is. */
function nameIfOwn(p: { label?: string; id: string }, kind: string): string {
  const name = p.label ?? p.id;
  return name.toLowerCase() === kind ? '' : ` ${name}`;
}

export function SymbolShape({ kind, length, closed = false, glow = 0, k = 1, ink = INK, blown = false, polar = false, color, burnt = false }: { kind: SchematicKind; /** A capacitor that must go in one way round: its first end is the + end. */ polar?: boolean; length: number; closed?: boolean; glow?: number; k?: number; /** The line color: red for a part that is overheating. */ ink?: string; /** A fuse that has melted. */ blown?: boolean; /** An LED's color, when the lesson gives it one. */ color?: LedColor; /** A diode, Zener or LED that has burned out. */ burnt?: boolean }) {
  const c = length / 2;
  const sw = 2.5 * k;
  const line = (x1: number, y1: number, x2: number, y2: number, width = sw) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth={width} strokeLinecap="round" />;
  const leads = (gap: number) => (
    <>
      {line(0, 0, c - gap, 0)}
      {line(c + gap, 0, length, 0)}
    </>
  );
  if (kind === 'battery')
    return (
      <>
        {leads(5)}
        <line x1={c - 5} y1={-15} x2={c - 5} y2={15} stroke={INK} strokeWidth={sw} />
        <line x1={c + 5} y1={-8} x2={c + 5} y2={8} stroke={INK} strokeWidth={sw * 2.2} />
      </>
    );
  if (kind === 'resistor')
    return (
      <>
        {leads(20)}
        <path d={`M${c - 20} 0 L${c - 16} -8 L${c - 8} 8 L${c} -8 L${c + 8} 8 L${c + 16} -8 L${c + 20} 0`} fill="none" stroke={ink} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" />
      </>
    );
  if (kind === 'lamp')
    return (
      <>
        {leads(13)}
        {glow > 0 && <circle cx={c} cy={0} r={24} fill={AMBER} opacity={0.3 * glow} />}
        <circle cx={c} cy={0} r={13} fill={glow > 0 ? AMBER : FACE} fillOpacity={glow > 0 ? 0.45 + 0.55 * glow : 1} stroke={ink} strokeWidth={sw} />
        {line(c - 9, -9, c + 9, 9, sw * 0.8)}
        {line(c - 9, 9, c + 9, -9, sw * 0.8)}
      </>
    );
  // A scorch mark over the middle of a part that has burned out.
  const scorch = <path d={`M${c - 6} -6 L${c + 6} 6 M${c + 6} -6 L${c - 6} 6 M${c} -8 L${c} 8`} fill="none" stroke={RED} strokeWidth={sw * 0.8} strokeLinecap="round" />;
  if (kind === 'led') {
    const light = color ? LED_LIGHT[color] : undefined;
    const lit = glow > 0 && !burnt;
    return (
      <>
        {leads(9)}
        {lit && <circle cx={c} cy={0} r={24} fill={light?.halo ?? AMBER} opacity={(light ? 0.12 : 0) + (light ? 0.33 : 0.3) * glow} />}
        <path d={`M${c - 9} -11 L${c - 9} 11 L${c + 9} 0 Z`} fill={lit ? (light?.body ?? AMBER) : FACE} fillOpacity={lit && light ? 0.35 + 0.65 * glow : 1} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        {line(c + 9, -11, c + 9, 11)}
        {/* two little arrows: light leaving */}
        <path d={`M${c - 1} -15 l7 -8 m0 0 l-1 5 m1 -5 l-5 1 M${c + 8} -15 l7 -8 m0 0 l-1 5 m1 -5 l-5 1`} fill="none" stroke={INK} strokeWidth={sw * 0.65} strokeLinecap="round" opacity={burnt ? 0.35 : 1} />
        {burnt && scorch}
      </>
    );
  }
  if (kind === 'diode' || kind === 'zener')
    // A triangle pointing at a bar: current can pass from the triangle's flat side to the bar, and not back.
    // A Zener's bar has its two ends bent over.
    return (
      <>
        {leads(9)}
        <path d={`M${c - 9} -11 L${c - 9} 11 L${c + 9} 0 Z`} fill={FACE} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
        {kind === 'zener' ? <path d={`M${c + 4} -15 L${c + 9} -11 L${c + 9} 11 L${c + 14} 15`} fill="none" stroke={ink} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" /> : line(c + 9, -11, c + 9, 11)}
        {burnt && scorch}
      </>
    );
  if (kind === 'switch')
    return (
      <>
        {leads(14)}
        {closed ? line(c - 14, 0, c + 14, 0) : line(c - 14, 0, c + 11, -14)}
        <circle cx={c - 14} cy={0} r={3.4 * k} fill={FACE} stroke={INK} strokeWidth={sw * 0.8} />
        <circle cx={c + 14} cy={0} r={3.4 * k} fill={FACE} stroke={INK} strokeWidth={sw * 0.8} />
      </>
    );
  if (kind === 'button') {
    const bar = closed ? -5 : -13;
    return (
      <>
        {leads(12)}
        {line(c - 16, bar, c + 16, bar)}
        {line(c, bar, c, bar - 9)}
        {line(c - 5, bar - 9, c + 5, bar - 9)}
        <circle cx={c - 12} cy={0} r={3.4 * k} fill={FACE} stroke={INK} strokeWidth={sw * 0.8} />
        <circle cx={c + 12} cy={0} r={3.4 * k} fill={FACE} stroke={INK} strokeWidth={sw * 0.8} />
      </>
    );
  }
  if (kind === 'meter' || kind === 'voltmeter')
    return (
      <>
        {leads(13)}
        <circle cx={c} cy={0} r={13} fill={FACE} stroke={INK} strokeWidth={sw} />
      </>
    );
  if (kind === 'capacitor')
    // Two plates facing each other across a gap. Polarized: a + by the first plate, and the other plate drawn curved.
    return (
      <>
        {line(0, 0, c - 5, 0)}
        {line(polar ? c + 3.5 : c + 5, 0, length, 0)}
        {line(c - 5, -14, c - 5, 14, sw * 1.15)}
        {polar ? <path d={`M${c + 8} -14 Q${c - 1} 0 ${c + 8} 14`} fill="none" stroke={ink} strokeWidth={sw * 1.15} strokeLinecap="round" /> : line(c + 5, -14, c + 5, 14, sw * 1.15)}
        {polar && <path d={`M${c - 19} -11 h8 m-4 -4 v8`} fill="none" stroke={ink} strokeWidth={sw * 0.7} strokeLinecap="round" />}
      </>
    );
  if (kind === 'fuse')
    // A box with the wire running through it. Blown, the wire inside has a gap with a scorch mark in it.
    return (
      <>
        {leads(17)}
        <rect x={c - 17} y={-7.5} width={34} height={15} rx={2.5} fill={FACE} stroke={INK} strokeWidth={sw} />
        {blown ? (
          <>
            {line(c - 17, 0, c - 9, 0, sw * 0.8)}
            {line(c + 9, 0, c + 17, 0, sw * 0.8)}
            <path d={`M${c - 4} -4.5 L${c + 4} 4.5 M${c + 4} -4.5 L${c - 4} 4.5 M${c} -6 L${c} 6`} fill="none" stroke={RED} strokeWidth={sw * 0.75} strokeLinecap="round" />
          </>
        ) : (
          line(c - 17, 0, c + 17, 0, sw * 0.8)
        )}
      </>
    );
  // ground: a short stub and three shrinking lines, hanging from the left end
  return (
    <>
      {line(c, -14, c, 0)}
      {line(c - 14, 0, c + 14, 0)}
      {line(c - 9, 7, c + 9, 7)}
      {line(c - 4, 14, c + 4, 14)}
    </>
  );
}

// ---------- A whole schematic ----------

interface DrawingProps {
  spec: SchematicSpec;
  closed: Record<string, boolean>;
  selected: number | null;
  /** Called with a net number when the learner taps a wire. */
  onNet?: (net: number) => void;
  /** Called when the learner taps a switch or a push-button. */
  onPart?: (part: SchematicPart) => void;
  dense?: boolean;
  /** Draw every lamp dark, so a picture doesn't answer the question printed under it. */
  unlit?: boolean;
  /** Slider settings and failed parts. */
  changes?: Changes;
  /** Parts whose label is their resistance as it stands (they have a slider). */
  live?: string[];
  /** Show currents in milliamps. */
  milli?: boolean;
  /** Hide what the meters read, for a question that asks for it. */
  blank?: string[];
  /** Don't show which parts are overheating, for a question that asks for it. */
  hideHeat?: boolean;
  label: string;
}

const NONE: Changes = {};
const NO_IDS: string[] = [];

/** A current the way a meter in these drawings shows it. */
export function ampsText(amps: number, milli: boolean): string {
  return milli ? `${Number((amps * 1000).toFixed(1))} mA` : `${amps.toFixed(2)} A`;
}

/** A part's name in a sentence: its label, or "the 100 Ω resistor" when the label is only a value. */
function nameOf(p: SchematicPart, parts: SchematicPart[]): string {
  if (p.label && !/^[\d.]/.test(p.label)) return p.label;
  if (p.label) return `the ${p.label} ${NAMES[p.kind]}`;
  const alike = parts.filter((q) => q.kind === p.kind && !q.label);
  return alike.length > 1 ? `${NAMES[p.kind]} ${alike.indexOf(p) + 1}` : `the ${NAMES[p.kind]}`;
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Drawing({ spec, closed, selected, onNet, onPart, dense = false, unlit = false, changes: asked = NONE, live = NO_IDS, milli = false, blank = NO_IDS, hideHeat = false, label }: DrawingProps) {
  // Any fuse carrying more than its limit is drawn blown, with the rest of the circuit as that leaves it.
  const { result, changes } = useMemo(() => settle(spec, closed, asked), [spec, closed, asked]);
  const hot = useMemo(() => (hideHeat ? NO_IDS : hotParts(spec, result)), [hideHeat, spec, result]);
  const k = dense ? 1.35 : 1;
  const sw = 2.5 * k;
  const px = (x: number) => PAD_X + x * U;
  // A labeled box round the top of the drawing needs room above it for its label.
  const lift = (spec.boxes ?? []).some((b) => b.label && Math.min(b.at[1], b.at[3]) < 0) ? 16 : 0;
  const py = (y: number) => PAD_Y + lift + y * U;
  const width = spec.cols * U + PAD_X * 2;
  const height = spec.rows * U + PAD_Y * 2 + lift;
  const font = 13 * (dense ? 1.3 : 1);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto block w-full" style={{ maxWidth: dense ? undefined : width * 1.05 }} role="img" aria-label={label}>
      {/* highlight under the wires of the chosen net */}
      {selected !== null && spec.wires.map(([x1, y1, x2, y2], i) => result.wireNets[i] === selected && <line key={`h${i}`} x1={px(x1)} y1={py(y1)} x2={px(x2)} y2={py(y2)} stroke={AMBER} strokeWidth={sw * 4.2} strokeLinecap="round" opacity={0.75} />)}
      {selected !== null &&
        spec.parts.map((p) => {
          if (p.kind === 'ground') return null;
          const [x1, y1, x2, y2] = p.at;
          const length = Math.hypot(px(x2) - px(x1), py(y2) - py(y1));
          const lead = (length - BODY) / 2;
          const ux = (px(x2) - px(x1)) / length;
          const uy = (py(y2) - py(y1)) / length;
          return (
            <g key={`hp${p.id}`} stroke={AMBER} strokeWidth={sw * 4.2} strokeLinecap="round" opacity={0.75}>
              {result.netAt(x1, y1) === selected && <line x1={px(x1)} y1={py(y1)} x2={px(x1) + ux * lead} y2={py(y1) + uy * lead} />}
              {result.netAt(x2, y2) === selected && <line x1={px(x2)} y1={py(y2)} x2={px(x2) - ux * lead} y2={py(y2) - uy * lead} />}
            </g>
          );
        })}

      {(spec.boxes ?? []).map((b, i) => {
        const [x1, y1, x2, y2] = b.at;
        return (
          <g key={`b${i}`}>
            <rect x={px(Math.min(x1, x2))} y={py(Math.min(y1, y2))} width={Math.abs(x2 - x1) * U} height={Math.abs(y2 - y1) * U} rx={12} fill="none" stroke={INK} strokeWidth={1.4 * k} strokeDasharray="6 5" opacity={0.6} />
            {b.label && (
              <text x={px(Math.min(x1, x2)) + 6} y={py(Math.min(y1, y2)) - 6} fontSize={font * 0.9} fill={INK} opacity={0.8}>
                {b.label}
              </text>
            )}
          </g>
        );
      })}

      {spec.wires.map(([x1, y1, x2, y2], i) => (
        <g key={`w${i}`}>
          <line x1={px(x1)} y1={py(y1)} x2={px(x2)} y2={py(y2)} stroke={INK} strokeWidth={sw} strokeLinecap="round" />
          {onNet && (
            <line
              x1={px(x1)}
              y1={py(y1)}
              x2={px(x2)}
              y2={py(y2)}
              stroke="transparent"
              strokeWidth={24}
              role="button"
              tabIndex={0}
              aria-label={`Wire ${i + 1}: tap to light up everything joined to it`}
              style={{ cursor: 'pointer' }}
              onClick={() => onNet(result.wireNets[i])}
              onKeyDown={(e) => e.key === 'Enter' && onNet(result.wireNets[i])}
            />
          )}
        </g>
      ))}
      {(spec.dots ?? []).map(([x, y]) => (
        <circle key={`d${x},${y}`} cx={px(x)} cy={py(y)} r={4.6 * k} fill={INK} />
      ))}

      {spec.parts.map((p) => {
        const [x1, y1, x2, y2] = p.at;
        if (p.kind === 'ground')
          return (
            <g key={p.id} transform={`translate(${px(x1) - 20} ${py(y1) + 14})`}>
              <SymbolShape kind="ground" length={40} k={k} />
            </g>
          );
        const ax = px(x1);
        const ay = py(y1);
        const length = Math.hypot(px(x2) - ax, py(y2) - ay);
        const angle = Math.atan2(py(y2) - ay, px(x2) - ax);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        /** A point given along and across the part, as a place on the page. */
        const at = (along: number, across: number) => ({ x: ax + along * cos - across * sin, y: ay + along * sin + across * cos });
        const isClosed = closed[p.id] ?? p.closed ?? false;
        const tappable = onPart && (p.kind === 'switch' || p.kind === 'button');
        // The label goes on whichever side of the part faces the middle of the drawing, unless the lesson flips it.
        const reach = p.kind === 'lamp' || p.kind === 'meter' || p.kind === 'voltmeter' || p.kind === 'led' || p.kind === 'capacitor' ? 30 : 26;
        const far = (q: { x: number; y: number }) => Math.hypot(q.x - width / 2, q.y - height / 2);
        const inner = far(at(length / 2, reach)) <= far(at(length / 2, -reach)) ? 1 : -1;
        const side = p.flip ? -inner : inner;
        const spot = at(length / 2, side * reach);
        const upright = Math.abs(cos) < 0.5;
        const hidden = blank.includes(p.id);
        const reading = p.kind === 'meter' ? (hidden ? '? A' : ampsText(result.amps[p.id], milli)) : p.kind === 'voltmeter' ? (hidden ? '? V' : formatVolts(result.across[p.id])) : undefined;
        // A part with a slider shows its value as it stands. (A battery's label is usually its voltage already, so the live voltage replaces it.)
        const liveValue = !live.includes(p.id) ? undefined : p.kind === 'battery' ? labelVolts(voltsOf(p, changes)) : formatOhms(ohmsOf(p, changes));
        const named = p.label && !(p.kind === 'battery' && /^[\d.]/.test(p.label)) ? `${p.label}: ` : '';
        const text = reading !== undefined ? (p.label ? `${p.label}: ${reading}` : reading) : liveValue !== undefined ? `${named}${liveValue}` : p.label;
        const fault = changes.fault?.[p.id];
        const blown = p.kind === 'fuse' && fault === 'open';
        const burnt = isDiodeLike(p) && fault === 'open';
        // A part that has been turned round is drawn as its own mirror image, end for end.
        const turned = canFlip(p) && isReversed(p, changes);
        const tooHot = hot.includes(p.id);
        // Heat rising off an overheating part, on the side away from its label.
        const wiggles = [-1, 0, 1].map((i) => (upright ? at(length / 2, -side * (27 + i * 7)) : at(length / 2 + i * 12, -side * 24)));
        const bowStart = at(8, 0);
        const bowMid = at(length / 2, -side * 46);
        const bowEnd = at(length - 8, 0);
        const plus = at(length / 2 + (turned ? 16 : -16), -16);
        const middle = at(length / 2, 0);
        return (
          <g key={p.id}>
            <g transform={`translate(${ax} ${ay}) rotate(${(angle * 180) / Math.PI})${turned ? ` translate(${length} 0) scale(-1 1)` : ''}`}>
              <SymbolShape kind={p.kind} length={length} closed={isClosed} glow={unlit ? 0 : (result.glow[p.id] ?? 0)} k={k} ink={tooHot ? RED : INK} blown={blown} polar={p.polar === true} color={p.kind === 'led' ? p.color : undefined} burnt={burnt} />
            </g>
            {tooHot && wiggles.map((w, i) => <path key={i} d={`M${w.x} ${w.y + 7} q3.5 -3.5 0 -7 t0 -7`} fill="none" stroke={RED} strokeWidth={sw * 0.7} strokeLinecap="round" />)}
            {fault === 'open' && !blown && !burnt && <path d={`M${middle.x - 11} ${middle.y - 11} l22 22 m0 -22 l-22 22`} stroke={RED} strokeWidth={sw * 1.5} strokeLinecap="round" />}
            {fault === 'short' && <path d={`M${bowStart.x} ${bowStart.y} Q ${bowMid.x} ${bowMid.y} ${bowEnd.x} ${bowEnd.y}`} fill="none" stroke={RED} strokeWidth={sw * 1.2} strokeLinecap="round" />}
            {p.kind === 'battery' && (
              <text x={plus.x} y={plus.y + 5} textAnchor="middle" fontSize={font * 1.15} fontWeight={700} fill={INK}>
                +
              </text>
            )}
            {(p.kind === 'meter' || p.kind === 'voltmeter') && (
              <text x={middle.x} y={middle.y + 5} textAnchor="middle" fontSize={font} fontWeight={700} fill={INK}>
                {p.kind === 'meter' ? 'A' : 'V'}
              </text>
            )}
            {text && (
              <text x={spot.x} y={spot.y + (upright ? 4 : spot.y > middle.y ? 9 : 0)} textAnchor={upright ? (spot.x > middle.x ? 'start' : 'end') : 'middle'} fontSize={font} fontWeight={reading !== undefined ? 700 : 500} fill={INK}>
                {text}
              </text>
            )}
            {tappable && (
              <circle
                cx={middle.x}
                cy={middle.y}
                r={26}
                fill="transparent"
                role="button"
                tabIndex={0}
                aria-label={p.kind === 'button' ? `Push-button${nameIfOwn(p, 'button')}: tap to press it` : `Switch${nameIfOwn(p, 'switch')}, ${isClosed ? 'closed' : 'open'}: tap to ${isClosed ? 'open' : 'close'} it`}
                style={{ cursor: 'pointer' }}
                onClick={() => onPart(p)}
                onKeyDown={(e) => e.key === 'Enter' && onPart(p)}
              />
            )}
          </g>
        );
      })}

      {(spec.tags ?? []).map((t) => {
        const x = px(t.at[0]) + (t.dx ?? -15);
        const y = py(t.at[1]) + (t.dy ?? -15);
        return (
          <g key={t.text}>
            <circle cx={px(t.at[0])} cy={py(t.at[1])} r={3.2 * k} fill={INK} />
            <circle cx={x} cy={y} r={10.5 * k} fill={INK} />
            <text x={x} y={y + 4.5 * k} textAnchor="middle" fontSize={font} fontWeight={700} fill={ON_INK}>
              {t.text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const NAMES: Record<SchematicKind, string> = { battery: 'battery', resistor: 'resistor', lamp: 'lamp', switch: 'switch', button: 'push-button', led: 'LED', ground: 'ground', meter: 'ammeter', voltmeter: 'voltmeter', fuse: 'fuse', capacitor: 'capacitor', diode: 'diode', zener: 'Zener diode' };

/** A sentence describing a drawing, for screen readers. */
function describe(spec: SchematicSpec): string {
  const parts = spec.parts.map((p) => {
    const name = p.kind === 'capacitor' && p.polar ? 'polarized capacitor' : p.kind === 'led' && p.color ? `${p.color} LED` : NAMES[p.kind];
    return p.label ? `${name} ${p.label}` : name;
  });
  if (parts.length === 0) return `${spec.label ? `${spec.label}: ` : ''}Wires on a circuit diagram${spec.dots?.length ? ', some joined with a dot' : ''}.`;
  return `${spec.label ? `${spec.label}: a` : 'A'} circuit diagram with ${parts.join(', ')}.`;
}

/**
 * A bar chart of power: what the battery supplies, then what each part uses.
 * Every bar is measured against `max` watts, so the "used" bars add up to the "supplied" bar.
 */
function PowerBars({ spec, result, blank, unit, max, hot }: { spec: SchematicSpec; result: Analysis; blank: string[]; unit: WattUnit; max: number; hot: string[] }) {
  const row = (p: SchematicPart) => {
    const hidden = blank.includes(p.id);
    const watts = result.watts[p.id];
    const share = hidden || !(max > 0) ? 0 : Math.min(1, watts / max);
    const batteries = spec.parts.filter((q) => q.kind === 'battery');
    // A battery's label is its voltage, which is no name for a bar; other parts go by their label.
    const name = p.kind === 'battery' ? (batteries.length > 1 ? `Battery ${batteries.indexOf(p) + 1}` : 'Battery') : (p.label ?? capital(nameOf(p, spec.parts).replace(/^the /, '')));
    const value = hidden ? `? ${unit}` : formatWatts(watts, unit);
    return (
      <div key={p.id} className="contents" role="listitem" aria-label={`${name}: ${hidden ? 'power hidden' : value}`}>
        <span className="truncate">{name}</span>
        <span className="block h-3 overflow-hidden rounded-full border border-mist bg-card" aria-hidden="true">
          <span className="block h-full rounded-full transition-[width] duration-300" style={{ width: `${share * 100}%`, background: p.kind === 'battery' ? INK : hot.includes(p.id) ? RED : AMBER }} />
        </span>
        <span className="text-right font-semibold tabular-nums">{value}</span>
      </div>
    );
  };
  const heading = (text: string) => <span className="col-span-3 mt-1 text-xs font-semibold tracking-wide text-ink-soft uppercase">{text}</span>;
  return (
    <div className="mx-auto mt-2 grid w-full max-w-xs grid-cols-[minmax(0,auto)_minmax(5rem,1fr)_auto] items-center gap-x-2 gap-y-1 text-sm" role="list" aria-label="Power: what the battery supplies, and what each part uses">
      {heading('Power supplied')}
      {spec.parts.filter((p) => p.kind === 'battery').map(row)}
      {heading('Power used')}
      {spec.parts.filter(usesPower).map(row)}
    </div>
  );
}

interface SliderSpec {
  part: string;
  label: string;
  values: number[];
}
interface FaultSpec {
  part: string;
  kind: 'open' | 'short';
  /** The button's words before and after: "Unscrew lamp 1" / "Screw lamp 1 back in". */
  label: string;
  undo: string;
}

/**
 * config: one drawing (cols, rows, wires, dots, parts, tags, boxes), or `drawings`: a list of them.
 * config.view: 'tabs' shows one drawing at a time with buttons to switch; 'all' shows them side by side;
 *   'steps' walks through them in order with one button (each drawing gives its `action` and `note`).
 * config.tap: 'nodes' lets the learner tap a wire to light up everything joined to it.
 * config.showVolts: say what voltage the tapped wire is at.
 * config.status: list which lamps are lit under the drawing.
 * config.total: say what current the battery supplies, and what single resistance the circuit amounts to.
 * config.sliders: resistors the learner can change ({ part, label, values }). A slider may name a battery
 *   instead: its values are then volts, and the lamps are at full brightness at the top value.
 * config.power: show a bar chart under the drawing: what the battery supplies, then what each resistor,
 *   lamp and LED uses. The bars are scaled to the supply, or to `powerMax` watts when that is given
 *   (so that the battery's own bar can be seen to grow). Sends `watts-<id>-<n>` for every bar.
 * A resistor or lamp with `maxWatts` overheats above that power: it turns red, with heat rising off it and
 *   a line saying so. Sends `hot-<id>` when it starts to overheat and `cool-<id>` when it stops.
 *   config.hideHeat: draw nothing of this, for a question that asks which part overheats.
 * A `fuse` part with `maxAmps` blows when it carries more than that. It stays open until the learner
 *   presses "Replace the fuse". Sends `blown-<id>` and `replaced-<id>`.
 * A `capacitor` part is drawn as two plates (`polar: true` adds a + by its first end and curves the other
 *   plate). The circuit is shown as it is once everything has settled: no current passes through a
 *   capacitor, and the voltage across it is whatever the rest of the circuit leaves across the gap.
 * A `diode` part passes current one way only (from its first end, the anode, to its second, the cathode,
 *   where the bar is) and keeps its forward voltage `vf` (0.7 V unless given) while it conducts. An `led`
 *   with a `color` (red, yellow, green, blue, white) or a `vf` behaves the same way, glows in its color, and
 *   is at full brightness at `fullAmps` (20 mA unless given). An `led` with neither is the simple lamp-like
 *   LED of the early chapters. A `zener` with `vz` also conducts backward once that voltage is reached,
 *   and then holds it. `maxAmps` on any of these makes it burn out above that current, and `maxReverse`
 *   (diode or LED) makes it fail above that backward voltage; it stays dead until the learner presses
 *   "Fit a new LED". `reversed: true` starts a battery, diode, Zener or LED the other way round.
 *   Sends `conducts-<id>` or `blocks-<id>` for each of them after every change, `glow-<id>` for an LED
 *   that is lit, `burnt-<id>` when one burns out, and `replaced-<id>` when a new one is fitted.
 * config.flippable: batteries, diodes, Zeners and LEDs the learner can turn round, each with a button
 *   ("Turn the diode round"). Sends `flip-<id>`.
 * config.faults: parts the learner can break or bridge ({ part, kind: open | short, label, undo }).
 * config.fault: parts that have already failed ({ id: open | short }), for pictures in questions.
 *   A fuse listed as `open` is drawn blown.
 * config.milli: show currents in milliamps (and powers in milliwatts).
 * config.blank: meters whose reading is hidden, and parts whose power bar is left empty.
 * config.expectLit: the lamps the lesson says are lit at the start (checked by the tests).
 * config.checks: readings the lesson text quotes, each checked against the solver (see content.test.ts).
 * config.unlit: draw every lamp dark, for a question that asks which lamps are lit.
 */
export function SchematicFigure({ config, interactive, onEvent }: FigureProps) {
  const drawings = useMemo<SchematicSpec[]>(() => drawingsOf(config), [config]);
  const view = (config?.view as string | undefined) ?? (drawings.length > 1 ? 'all' : 'one');
  const tapNodes = interactive && config?.tap === 'nodes';
  const unlit = config?.unlit === true;
  const milli = config?.milli === true;
  const blank = useMemo(() => (config?.blank as string[] | undefined) ?? NO_IDS, [config]);
  const sliders = useMemo(() => (config?.sliders as SliderSpec[] | undefined) ?? [], [config]);
  const faults = useMemo(() => (config?.faults as FaultSpec[] | undefined) ?? [], [config]);
  const live = useMemo(() => sliders.map((sl) => sl.part), [sliders]);
  const hideHeat = config?.hideHeat === true;
  const showPower = config?.power === true;
  const [shown, setShown] = useState((config?.stage as number | undefined) ?? 0);
  const [selected, setSelected] = useState<number | null>(null);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [ohms, setOhms] = useState<Record<string, number>>({});
  const [volts, setVolts] = useState<Record<string, number>>({});
  const [fault, setFault] = useState<Record<string, 'open' | 'short'>>(() => (config?.fault as Record<string, 'open' | 'short'> | undefined) ?? {});
  const flippable = useMemo(() => (config?.flippable as string[] | undefined) ?? NO_IDS, [config]);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  // Why each burned-out diode or LED failed, kept for the line under the drawing.
  const [why, setWhy] = useState<Settled['why']>({});
  // With a voltage slider, the lamps are at their brightest at the top of the slider.
  const fullVolts = useMemo(() => {
    const top = sliders.filter((sl) => drawings[0].parts.some((p) => p.id === sl.part && p.kind === 'battery')).flatMap((sl) => sl.values);
    return top.length > 0 ? Math.max(...top) : undefined;
  }, [sliders, drawings]);
  const changes = useMemo<Changes>(() => ({ ohms, volts, fault, fullVolts, flipped }), [ohms, volts, fault, fullVolts, flipped]);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const paged = view === 'tabs' || view === 'steps';
  const spec = drawings[paged ? Math.min(shown, drawings.length - 1) : 0];
  // The circuit as it stands, with any fuse that is over its limit blown.
  const settled = useMemo(() => settle(spec, closed, changes), [spec, closed, changes]);
  const result = settled.result;

  /** Tell the lesson which lamps are lit with everything set this way, and keep any fuse that blows blown. */
  const report = (nextClosed: Record<string, boolean>, nextChanges: Changes) => {
    const after = settle(spec, nextClosed, { flipped, ...nextChanges, fullVolts });
    const now = after.result;
    if (after.blown.length > 0) {
      setFault((after.changes.fault ?? {}) as Record<string, 'open' | 'short'>);
      setWhy((before) => ({ ...before, ...after.why }));
      // A fuse blows; a diode or an LED burns out.
      for (const id of after.blown) onEvent?.(spec.parts.some((p) => p.id === id && p.kind === 'fuse') ? `blown-${id}` : `burnt-${id}`);
    }
    // What each diode is doing, and which one-way LEDs are glowing.
    for (const p of spec.parts) {
      if (!isDiodeLike(p)) continue;
      if (now.state[p.id] === 'on' || now.state[p.id] === 'breakdown') onEvent?.(`conducts-${p.id}`);
      if (now.state[p.id] === 'off') onEvent?.(`blocks-${p.id}`);
      if (p.kind === 'led' && now.glow[p.id] > 0) onEvent?.(`glow-${p.id}`);
    }
    for (const id of Object.keys(now.glow)) onEvent?.(now.glow[id] > 0 ? `lit-${id}` : `dark-${id}`);
    if (showPower) for (const p of spec.parts) if (p.kind === 'battery' || usesPower(p)) onEvent?.(`watts-${p.id}-${Number(Number((now.watts[p.id] * (milli ? 1000 : 1)).toPrecision(3)).toFixed(2))}`);
    // Parts that have just started to overheat, and parts that have just stopped.
    const wasHot = hotParts(spec, result);
    const isHot = hotParts(spec, now);
    for (const id of isHot) if (!wasHot.includes(id)) onEvent?.(`hot-${id}`);
    for (const id of wasHot) if (!isHot.includes(id)) onEvent?.(`cool-${id}`);
    // What each meter now shows, so a task can ask for a reading ("get the output to 9 V").
    for (const p of spec.parts) {
      if (p.kind === 'voltmeter') onEvent?.(`reading-${p.id}-${Number(Math.abs(now.across[p.id]).toFixed(1))}`);
      if (p.kind === 'meter') onEvent?.(`reading-${p.id}-${Number((now.amps[p.id] * (milli ? 1000 : 1)).toFixed(2))}`);
    }
    if (now.short) onEvent?.('shorted');
  };
  const pressPart = (p: SchematicPart) => {
    if (p.kind === 'button') {
      const down = { ...closed, [p.id]: true };
      setClosed(down);
      onEvent?.(`button-${p.id}`);
      report(down, changes);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setClosed((now) => ({ ...now, [p.id]: false })), 1500);
      return;
    }
    const now = !(closed[p.id] ?? p.closed ?? false);
    const next = { ...closed, [p.id]: now };
    setClosed(next);
    onEvent?.(`switch-${p.id}-${now ? 'closed' : 'open'}`);
    report(next, changes);
  };
  const pickNet = (net: number) => {
    setSelected(net);
    onEvent?.('node', String(net));
    for (const t of spec.tags ?? []) if (result.netAt(t.at[0], t.at[1]) === net) onEvent?.(`node-${t.text}`);
  };
  const slide = (part: string, value: number) => {
    const isBattery = spec.parts.some((p) => p.id === part && p.kind === 'battery');
    const nextOhms = isBattery ? ohms : { ...ohms, [part]: value };
    const nextVolts = isBattery ? { ...volts, [part]: value } : volts;
    setOhms(nextOhms);
    setVolts(nextVolts);
    onEvent?.('slide', `${part}=${value}`);
    onEvent?.(`slide-${part}-${value}`);
    report(closed, { ohms: nextOhms, volts: nextVolts, fault });
  };
  const turnRound = (id: string) => {
    const next = { ...flipped, [id]: !flipped[id] };
    setFlipped(next);
    onEvent?.(`flip-${id}`);
    report(closed, { ohms, volts, fault, flipped: next });
  };
  const replaceFuse = (id: string) => {
    const next = { ...fault };
    delete next[id];
    setFault(next);
    onEvent?.(`replaced-${id}`);
    // If whatever overloaded it is still there, it blows again at once.
    report(closed, { ohms, volts, fault: next });
  };
  const toggleFault = (f: FaultSpec) => {
    const next = { ...fault };
    const on = next[f.part] !== f.kind;
    if (on) next[f.part] = f.kind;
    else delete next[f.part];
    setFault(next);
    onEvent?.(`fault-${f.part}-${on ? f.kind : 'off'}`);
    report(closed, { ohms, volts, fault: next });
  };
  const goTo = (i: number) => {
    setShown(i);
    setSelected(null);
    onEvent?.(view === 'steps' ? `step-${i + 1}` : `drawing-${i + 1}`);
  };

  const lamps = spec.parts.filter((p) => p.kind === 'lamp' || p.kind === 'led');
  const battery = spec.parts.find((p) => p.kind === 'battery');
  let note: ReactNode = null;
  if (result.short) note = <span style={{ color: RED }}>Short circuit: the battery's + end is joined straight to its − end.</span>;
  else if (tapNodes && selected !== null)
    note = (
      <>
        Everything lit up is joined by plain wire, so the circuit treats it as <strong>one point</strong>.{config?.showVolts === true && <> All of it is at {Number(result.volts[selected].toFixed(1))} V.</>}
      </>
    );
  else if (tapNodes) note = 'Tap any wire to light up everything joined to it.';
  else if (view === 'steps' && spec.note) note = spec.note;
  else if (config?.status === true && lamps.length > 0) note = lamps.map((p) => `${p.label ?? 'Lamp'}: ${result.glow[p.id] > 0 ? 'lit' : 'dark'}`).join(' · ');

  // Fuses that have blown and parts that are overheating each get a line of their own.
  const fuses = spec.parts.filter((p) => p.kind === 'fuse');
  const blown = blownFuses(spec, settled.changes);
  const supplied = battery ? result.watts[battery.id] : 0;
  const unit: WattUnit = milli ? 'mW' : supplied >= 1000 ? 'kW' : 'W';
  const alerts: string[] = [];
  for (const p of fuses) {
    if (!blown.includes(p.id)) continue;
    const limit = p.maxAmps === undefined ? '' : `: the current went over its ${milli ? `${Number((p.maxAmps * 1000).toPrecision(3))} mA` : `${p.maxAmps} A`} limit`;
    alerts.push(`${fuses.length > 1 ? capital(nameOf(p, spec.parts)) : 'The fuse'} has blown${limit}.`);
  }
  const burnt = burntParts(spec, settled.changes);
  /** "the LED", "LED 2", "the diode": a part's name for a sentence or a button. */
  const calling = (p: SchematicPart) => (p.label && p.label.toLowerCase() === NAMES[p.kind].toLowerCase() ? `the ${NAMES[p.kind]}` : nameOf(p, spec.parts));
  const smallAmps = (amps: number) => (amps < 1 ? `${Number((amps * 1000).toPrecision(3))} mA` : `${Number(amps.toPrecision(3))} A`);
  for (const id of burnt) {
    const p = spec.parts.find((q) => q.id === id) as SchematicPart;
    const cause = settled.why[id] ?? why[id];
    const name = capital(calling(p));
    if (cause?.reverse !== undefined && p.maxReverse !== undefined) alerts.push(`${name} has failed: ${labelVolts(Number(cause.reverse.toPrecision(3)))} backward across it is more than the ${labelVolts(p.maxReverse)} it can block.`);
    else if (cause?.amps !== undefined && p.maxAmps !== undefined)
      alerts.push(
        cause.amps > Math.max(p.maxAmps * 100, 5)
          ? `${name} has burned out: with almost nothing to limit it, the current shot far above its ${smallAmps(p.maxAmps)} limit.`
          : `${name} has burned out: ${smallAmps(cause.amps)} is ${cause.amps >= p.maxAmps * 2 ? 'far ' : ''}above its ${smallAmps(p.maxAmps)} limit.`,
      );
    else alerts.push(`${name} has burned out.`);
  }
  if (!hideHeat && !result.short)
    for (const id of hotParts(spec, result)) {
      const p = spec.parts.find((q) => q.id === id) as SchematicPart;
      alerts.push(`${capital(nameOf(p, spec.parts))} is handling ${formatWatts(result.watts[id], unit)} but is rated for ${formatWatts(p.maxWatts as number, unit)}. It overheats.`);
    }

  let total: ReactNode = null;
  if (config?.total === true && battery && !result.short) {
    const amps = result.amps[battery.id];
    total =
      amps > 0 ? (
        <>
          The battery supplies <strong>{ampsText(amps, milli)}</strong>. To the battery, everything joined to it looks like <strong>one {formatOhms(Number((voltsOf(battery, changes) / amps).toPrecision(3)))} resistor</strong>.
        </>
      ) : (
        'No current flows.'
      );
  }

  if (view === 'all')
    return (
      <div className={`mx-auto mb-3 grid w-full max-w-md gap-2 ${drawings.length > 1 ? 'grid-cols-2' : ''}`}>
        {drawings.map((d, i) => (
          <div key={i} className="rounded-2xl border border-mist bg-card px-1 pt-1.5 pb-1">
            {d.label && <p className="m-0 text-center text-sm font-semibold">{d.label}</p>}
            <Drawing spec={d} closed={closed} selected={null} dense unlit={unlit} changes={changes} milli={milli} blank={blank} hideHeat={hideHeat} label={describe(d)} />
          </div>
        ))}
      </div>
    );

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {view === 'tabs' && (
        <div className="mb-1 flex justify-center">
          <div className="inline-flex overflow-hidden rounded-full border border-mist text-sm font-medium" role="radiogroup" aria-label="Which drawing to show">
            {drawings.map((d, i) => (
              <button key={i} role="radio" aria-checked={shown === i} disabled={!interactive} className={`px-3.5 py-1.5 ${shown === i ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => goTo(i)}>
                {d.label ?? `Drawing ${i + 1}`}
              </button>
            ))}
          </div>
        </div>
      )}
      {view === 'steps' && (
        <p className="mt-0 mb-1 text-center text-sm text-ink-soft">
          {spec.label ?? `Step ${shown + 1}`} · {shown + 1} of {drawings.length}
        </p>
      )}
      <Drawing spec={spec} closed={closed} selected={selected} onNet={tapNodes ? pickNet : undefined} onPart={interactive ? pressPart : undefined} unlit={unlit} changes={changes} live={live} milli={milli} blank={blank} hideHeat={hideHeat} label={describe(spec)} />
      {note && (
        <p className="mt-0 mb-0 text-center text-sm" role="status">
          {note}
        </p>
      )}
      {alerts.map((line) => (
        <p key={line} className="mt-1 mb-0 text-center text-sm font-medium" style={{ color: RED }} role="status">
          {line}
        </p>
      ))}
      {interactive && blown.length > 0 && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {blown.map((id) => (
            <button key={id} className="rounded-full border border-ink bg-ink px-4 py-2 text-sm font-medium text-on-ink" onClick={() => replaceFuse(id)}>
              {fuses.length > 1 ? `Replace ${nameOf(fuses.find((p) => p.id === id) as SchematicPart, spec.parts)}` : 'Replace the fuse'}
            </button>
          ))}
        </div>
      )}
      {interactive && burnt.length > 0 && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {burnt.map((id) => {
            const p = spec.parts.find((q) => q.id === id) as SchematicPart;
            const alike = spec.parts.filter((q) => isDiodeLike(q) && q.kind === p.kind);
            return (
              <button key={id} className="rounded-full border border-ink bg-ink px-4 py-2 text-sm font-medium text-on-ink" onClick={() => replaceFuse(id)}>
                {alike.length > 1 ? `Fit a new ${NAMES[p.kind]} in place of ${calling(p).replace(/^the /, '')}` : `Fit a new ${NAMES[p.kind]}`}
              </button>
            );
          })}
        </div>
      )}
      {interactive && flippable.length > 0 && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {flippable.map((id) => {
            const p = spec.parts.find((q) => q.id === id);
            if (!p || !canFlip(p)) return null;
            const alike = flippable.filter((other) => spec.parts.some((q) => q.id === other && q.kind === p.kind));
            const word = p.kind === 'zener' ? 'Zener' : NAMES[p.kind];
            return (
              <button key={id} aria-pressed={isReversed(p, changes)} className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium" onClick={() => turnRound(id)}>
                {alike.length > 1 ? `Turn ${calling(p)} round` : `Turn the ${word} round`}
              </button>
            );
          })}
        </div>
      )}
      {showPower && battery && !result.short && <PowerBars spec={spec} result={result} blank={blank} unit={unit} max={(config?.powerMax as number | undefined) ?? supplied} hot={hideHeat ? NO_IDS : hotParts(spec, result)} />}
      {total && (
        <p className="mt-1 mb-0 text-center text-sm" role="status">
          {total}
        </p>
      )}
      {interactive && view === 'steps' && (
        <div className="mt-2 flex justify-center">
          <button className="rounded-full border border-ink bg-ink px-4 py-2 text-sm font-medium text-on-ink" onClick={() => goTo(shown + 1 < drawings.length ? shown + 1 : 0)}>
            {shown + 1 < drawings.length ? (drawings[shown + 1].action ?? 'Next step') : 'Start again'}
          </button>
        </div>
      )}
      {interactive && sliders.length > 0 && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {sliders.map((sl) => {
            const part = spec.parts.find((p) => p.id === sl.part);
            const isBattery = part?.kind === 'battery';
            const value = isBattery ? voltsOf(part, changes) : (ohms[sl.part] ?? part?.ohms ?? sl.values[0]);
            return (
              <label key={sl.part} className="flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
                {`${sl.label}: ${isBattery ? labelVolts(value) : formatOhms(value)}`}
                <input type="range" className="w-full accent-ink" min={0} max={sl.values.length - 1} step={1} value={Math.max(0, sl.values.indexOf(value))} onChange={(e) => slide(sl.part, sl.values[Number(e.target.value)])} />
              </label>
            );
          })}
        </div>
      )}
      {interactive && faults.length > 0 && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {faults.map((f) => {
            const on = fault[f.part] === f.kind;
            return (
              <button key={`${f.part}-${f.kind}`} aria-pressed={on} className={`rounded-full border px-4 py-2 text-sm font-medium ${on ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card'}`} onClick={() => toggleFault(f)}>
                {on ? f.undo : f.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------- The symbols one by one, with the real parts they stand for ----------

const JOBS: Record<SchematicKind, { name: string; job: string }> = {
  battery: { name: 'Battery', job: 'Pushes current round the loop. The long line is the + end, and the short thick line is the − end.' },
  resistor: { name: 'Resistor', job: 'Holds the current back by a set amount. The zigzag suggests a path that is harder to get along.' },
  lamp: { name: 'Lamp', job: 'Glows when current passes through it. The cross stands for the glowing filament.' },
  switch: { name: 'Switch', job: 'Opens or closes the path. Drawn open here, like a raised drawbridge.' },
  button: { name: 'Push-button', job: 'A switch that is closed only while you press it. The bar on top is the part you push down.' },
  led: { name: 'LED', job: 'Gives out light, and passes current one way only. The triangle points the way the current can go.' },
  ground: { name: 'Ground', job: 'Marks the point the circuit calls 0 V. No part to hold: it is a label on the wire.' },
  meter: { name: 'Ammeter', job: 'Measures the current passing through it.' },
  voltmeter: { name: 'Voltmeter', job: 'Measures the voltage between the two points it is joined to.' },
  capacitor: { name: 'Capacitor', job: 'Stores a little charge on two metal plates with a gap between them. The two lines are the plates, and the wire does not cross the gap.' },
  diode: { name: 'Diode', job: 'Lets current pass one way only. The triangle points the way the current can go, and the bar is the wall it cannot get back through.' },
  zener: { name: 'Zener diode', job: 'A diode made to be used backward: it blocks until the voltage across it reaches a set value, then holds that voltage. The bar with bent ends marks it out.' },
  fuse: { name: 'Fuse', job: 'A thin wire that melts and opens the path if too much current flows. The box is its case, and the line through it is the thin wire.' },
};

/** A small sketch of the real part. */
function Pictorial({ kind }: { kind: SchematicKind }) {
  const lead = '#9aa5b1';
  return (
    <svg viewBox="0 0 120 60" className="h-14 w-28 shrink-0" aria-hidden="true">
      {kind === 'battery' && (
        <>
          <rect x={22} y={16} width={70} height={28} rx={5} fill="var(--fig-battery)" stroke="var(--fig-battery-edge)" strokeWidth={1.5} />
          <rect x={92} y={24} width={7} height={12} rx={2} fill="var(--fig-battery-edge)" />
          <text x={78} y={35} fontSize={15} fontWeight={700} fill={AMBER}>
            +
          </text>
          <text x={30} y={35} fontSize={15} fontWeight={700} fill="#ffffff">
            −
          </text>
        </>
      )}
      {kind === 'resistor' && (
        <>
          <line x1={8} y1={30} x2={112} y2={30} stroke={lead} strokeWidth={3} strokeLinecap="round" />
          <rect x={34} y={19} width={52} height={22} rx={9} fill="#e9d8b4" stroke={INK} strokeWidth={1.5} />
          {['#c0392b', '#c0392b', '#7b4a2a'].map((c, i) => (
            <rect key={i} x={43 + i * 9} y={20} width={5} height={20} fill={c} />
          ))}
          <rect x={73} y={20} width={5} height={20} fill="#c9a227" />
        </>
      )}
      {kind === 'lamp' && (
        <>
          <circle cx={60} cy={24} r={17} fill="#fde68a" stroke={INK} strokeWidth={1.5} />
          <path d="M53 28 q3.5 -10 7 0 q3.5 -10 7 0" fill="none" stroke={INK} strokeWidth={1.3} />
          <rect x={52} y={40} width={16} height={13} rx={2} fill={lead} stroke={INK} strokeWidth={1.5} />
        </>
      )}
      {kind === 'switch' && (
        <>
          <rect x={30} y={34} width={60} height={16} rx={3} fill="var(--fig-part-tan)" stroke={INK} strokeWidth={1.5} />
          <line x1={60} y1={36} x2={74} y2={14} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <circle cx={75} cy={12} r={5} fill={INK} />
        </>
      )}
      {kind === 'button' && (
        <>
          <rect x={36} y={30} width={48} height={20} rx={3} fill="var(--fig-part-tan)" stroke={INK} strokeWidth={1.5} />
          <rect x={49} y={17} width={22} height={14} rx={5} fill={RED} stroke={INK} strokeWidth={1.5} />
        </>
      )}
      {kind === 'led' && (
        <>
          <path d="M46 34 V20 a14 14 0 0 1 28 0 V34 Z" fill="#ef6f5e" stroke={INK} strokeWidth={1.5} />
          <rect x={43} y={33} width={34} height={5} rx={1.5} fill="#ef6f5e" stroke={INK} strokeWidth={1.5} />
          <line x1={53} y1={38} x2={53} y2={58} stroke={lead} strokeWidth={2.5} />
          <line x1={67} y1={38} x2={67} y2={52} stroke={lead} strokeWidth={2.5} />
        </>
      )}
      {(kind === 'meter' || kind === 'voltmeter') && (
        <>
          <rect x={34} y={8} width={52} height={44} rx={6} fill={AMBER} stroke={INK} strokeWidth={1.5} />
          <rect x={41} y={14} width={38} height={15} rx={2} fill={FACE} stroke={INK} strokeWidth={1.2} />
          <circle cx={60} cy={40} r={6} fill={INK} />
        </>
      )}
      {kind === 'fuse' && (
        <>
          <rect x={30} y={20} width={60} height={20} rx={4} fill={FACE} stroke={INK} strokeWidth={1.5} />
          <path d="M40 30 q10 -7 20 0 t20 0" fill="none" stroke={INK} strokeWidth={1.2} />
          <rect x={22} y={18} width={16} height={24} rx={3} fill={lead} stroke={INK} strokeWidth={1.5} />
          <rect x={82} y={18} width={16} height={24} rx={3} fill={lead} stroke={INK} strokeWidth={1.5} />
        </>
      )}
      {kind === 'capacitor' && (
        <>
          <line x1={52} y1={40} x2={52} y2={58} stroke={lead} strokeWidth={2.5} />
          <line x1={68} y1={40} x2={68} y2={52} stroke={lead} strokeWidth={2.5} />
          <rect x={42} y={4} width={36} height={38} rx={5} fill="var(--fig-part-blue)" stroke={INK} strokeWidth={1.5} />
          <rect x={66} y={5} width={8} height={36} fill={FACE} opacity={0.85} />
          {[13, 23, 33].map((y) => (
            <line key={y} x1={68} y1={y} x2={72} y2={y} stroke={INK} strokeWidth={1.5} />
          ))}
        </>
      )}
      {kind === 'diode' && (
        <>
          <line x1={8} y1={30} x2={112} y2={30} stroke={lead} strokeWidth={3} strokeLinecap="round" />
          <rect x={36} y={19} width={48} height={22} rx={4} fill="#2b2f36" stroke={INK} strokeWidth={1.5} />
          <rect x={70} y={19} width={7} height={22} fill="#d5dae0" />
        </>
      )}
      {kind === 'zener' && (
        <>
          <line x1={8} y1={30} x2={112} y2={30} stroke={lead} strokeWidth={3} strokeLinecap="round" />
          <rect x={40} y={21} width={40} height={18} rx={8} fill="#e8894a" stroke={INK} strokeWidth={1.5} />
          <rect x={66} y={22} width={6} height={16} fill="#2b2f36" />
        </>
      )}
      {kind === 'ground' && (
        <text x={60} y={35} textAnchor="middle" fontSize={22} fontWeight={700} fill={INK}>
          0 V
        </text>
      )}
    </svg>
  );
}

/**
 * config.kinds: which symbols to show, in order.
 * config.names: false hides the names (for questions that ask what a symbol is).
 * config.reveal: the names start hidden, and tapping a symbol shows its name, the real part and its job.
 */
export function LegendFigure({ config, interactive, onEvent }: FigureProps) {
  const kinds = (config?.kinds as SchematicKind[] | undefined) ?? ['battery', 'resistor', 'lamp', 'switch', 'led', 'ground'];
  const reveal = config?.reveal === true && interactive;
  const named = config?.names !== false;
  const [seen, setSeen] = useState<SchematicKind[]>([]);
  const [open, setOpen] = useState<SchematicKind | null>(null);
  const card = (kind: SchematicKind) => {
    const known = named && (!reveal || seen.includes(kind));
    const body = (
      <>
        <svg viewBox="0 0 100 62" className="w-full" role="img" aria-label={known ? `The symbol for ${JOBS[kind].name}` : 'A circuit symbol'}>
          <g transform={kind === 'ground' ? 'translate(30 30)' : 'translate(8 36)'}>
            <SymbolShape kind={kind} length={kind === 'ground' ? 40 : 84} k={1.15} />
          </g>
        </svg>
        <span className="block pb-1 text-center text-sm font-semibold">{known ? JOBS[kind].name : reveal ? 'Tap' : '?'}</span>
      </>
    );
    const frame = `rounded-2xl border bg-card px-1 ${open === kind ? 'border-ink' : 'border-mist'}`;
    if (!reveal)
      return (
        <div key={kind} className={frame}>
          {body}
        </div>
      );
    return (
      <button
        key={kind}
        className={frame}
        aria-pressed={open === kind}
        onClick={() => {
          setOpen(kind);
          if (!seen.includes(kind)) setSeen([...seen, kind]);
          onEvent?.('symbol', kind);
          onEvent?.(`symbol-${kind}`);
        }}
      >
        {body}
      </button>
    );
  };
  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <div className={`grid gap-2 ${kinds.length === 1 ? 'mx-auto max-w-[9rem] grid-cols-1' : kinds.length === 2 ? 'mx-auto max-w-[18rem] grid-cols-2' : 'grid-cols-3'}`}>{kinds.map(card)}</div>
      {reveal && (
        <div className="mt-2 flex min-h-[4.5rem] items-center gap-3 rounded-2xl border border-mist bg-card px-3 py-2 text-sm" role="status">
          {open === null ? (
            <span className="w-full text-center">Tap a symbol to see what it stands for.</span>
          ) : (
            <>
              <Pictorial kind={open} />
              <span>
                <strong>{JOBS[open].name}.</strong> {JOBS[open].job}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
