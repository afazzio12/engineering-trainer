/**
 * Chapter 10's pictures: a mock datasheet, a schematic split into blocks,
 * a power budget, and the battery night-light to design.
 * The sums and settings checks are in sim/project.ts.
 */
import { useState, type ReactNode } from 'react';
import type { SceneEvent } from './LoopScene';
import { SymbolShape } from './schematic';
import { formatOhms } from '../sim/bands';
import { alsoDays, eventNumber, formatHours, plain } from '../sim/power';
import {
  BLOCK_IDS,
  BLOCK_JOBS,
  BLOCK_LAYOUTS,
  BLOCK_NAMES,
  LIGHT_LEVELS,
  blockTapEvents,
  budget,
  budgetEvents,
  budgetStart,
  mockPart,
  nightEvents,
  nightLight,
  nightModel,
  nightStart,
  sheetTapEvents,
  type BlockId,
  type BlockLayout,
  type BudgetBattery,
  type BudgetPart,
  type LightLevel,
  type MockPart,
  type NightBattery,
  type Regulator,
  type TypicalRow,
} from '../sim/project';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const RED = 'var(--fig-red)';
const BLUE = 'var(--fig-blue)';
const GREEN = 'var(--color-leaf)';
const AMBER = '#f59e0b';
const SW = 2.5;

type Config = Record<string, unknown> | undefined;

interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

/** A slider that steps through a short list of allowed values. */
function Steps<T>({ label, values, value, show, onChange }: { label: string; values: T[]; value: T; show: (n: T) => string; onChange: (n: T) => void }) {
  return (
    <label className="mx-auto flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
      {`${label}: ${show(value)}`}
      <input type="range" className="w-full accent-ink" min={0} max={values.length - 1} step={1} value={Math.max(0, values.indexOf(value))} onChange={(e) => onChange(values[Number(e.target.value)])} />
    </label>
  );
}

/** One of a group of buttons where exactly one is chosen. */
function Choice({ chosen, onClick, children }: { chosen: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-pressed={chosen} onClick={onClick} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${chosen ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card text-ink'}`}>
      {children}
    </button>
  );
}

/** A labelled bar, for a heat against its limit. */
function Bar({ label, value, fraction, hot }: { label: string; value: string; fraction: number; hot: boolean }) {
  return (
    <div className="mx-auto mt-1.5 w-full max-w-xs text-sm">
      <div className="flex justify-between">
        <span>{label}</span>
        <strong style={hot ? { color: RED } : undefined}>{value}</strong>
      </div>
      <div className="mt-0.5 h-2.5 overflow-hidden rounded-full bg-mist">
        <div className="h-full rounded-full" style={{ width: `${Math.round(Math.min(1, Math.max(0, fraction)) * 100)}%`, background: hot ? RED : INK, transition: 'width 200ms' }} />
      </div>
    </div>
  );
}

/** Makes an SVG group act as a button for mouse, touch and keyboard. */
function tappable(onTap: () => void, label: string, pressed?: boolean) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    'aria-pressed': pressed,
    style: { cursor: 'pointer' },
    onClick: onTap,
    onKeyDown: (e: { key: string; preventDefault: () => void }) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onTap();
      }
    },
  } as const;
}

// ---------- Small symbols the schematic file doesn't have ----------

const wire = (d: string, color = INK) => <path d={d} fill="none" stroke={color} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />;

/** A symbol from the schematic drawings, turned to run down the page from (x, y). */
function Down({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) rotate(90)`}>{children}</g>;
}

/** A symbol running left to right from (x, y). */
function Along({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}>{children}</g>;
}

function Dot({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={4.2} fill={INK} />;
}

/** A light sensor (LDR): a resistor in a circle with light arrows pointing in, running down from y1 to y2. */
function Ldr({ x, y1, y2, light = 1 }: { x: number; y1: number; y2: number; light?: number }) {
  const cy = (y1 + y2) / 2;
  return (
    <>
      <Down x={x} y={y1}>
        <SymbolShape kind="resistor" length={y2 - y1} />
      </Down>
      <circle cx={x} cy={cy} r={24} fill="none" stroke={INK} strokeWidth={SW * 0.8} />
      <path d={`M${x - 46} ${cy - 30} L${x - 25} ${cy - 15} m0 0 l-7 -1 m7 1 l-3 -6 M${x - 46} ${cy - 12} L${x - 25} ${cy + 3} m0 0 l-7 -1 m7 1 l-3 -6`} fill="none" stroke={light > 0 ? AMBER : INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={0.35 + 0.65 * light} />
    </>
  );
}

/** A comparator: a triangle with + and − inputs on the left, pointing right. */
function Comparator({ left, cy }: { left: number; cy: number }) {
  return (
    <>
      <path d={`M${left} ${cy - 38} L${left} ${cy + 38} L${left + 54} ${cy} Z`} fill={FACE} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      <text x={left + 6} y={cy - 10} fontSize={15} fontWeight={700} fill={INK}>
        +
      </text>
      <text x={left + 7} y={cy + 22} fontSize={15} fontWeight={700} fill={INK}>
        −
      </text>
    </>
  );
}

/** An NPN transistor with its base on the left at (x, cy); collector and emitter leave on column `col`. */
function Npn({ x, cy, col }: { x: number; cy: number; col: number }) {
  return (
    <>
      <circle cx={x + 11} cy={cy} r={21} fill="none" stroke={INK} strokeWidth={SW * 0.7} />
      {wire(`M${x} ${cy - 13} V${cy + 13}`)}
      {wire(`M${x} ${cy - 6} L${col} ${cy - 20}`)}
      {wire(`M${x} ${cy + 6} L${col} ${cy + 20}`)}
      <path d={`M${col} ${cy + 20} l-9 -1 l4 -7 Z`} fill={INK} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
    </>
  );
}

/** A buzzer: a small box with sound waves, running down from y1 to y2 on column x. */
function Buzzer({ x, y1, y2 }: { x: number; y1: number; y2: number }) {
  const cy = (y1 + y2) / 2;
  return (
    <>
      {wire(`M${x} ${y1} V${cy - 13} M${x} ${cy + 13} V${y2}`)}
      <rect x={x - 17} y={cy - 13} width={34} height={26} rx={5} fill={FACE} stroke={INK} strokeWidth={SW} />
      <path d={`M${x - 8} ${cy - 13} V${cy + 13}`} stroke={INK} strokeWidth={1.4} />
      <path d={`M${x + 24} ${cy - 8} q6 8 0 16 M${x + 31} ${cy - 13} q9 13 0 26`} fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
    </>
  );
}

// ---------- The night-light circuit (used by `blocks` and `nightlight`) ----------

/** Where the night-light's parts sit. */
function nightGeometry(top: number, bottom: number) {
  const plusY = Math.round(top + 0.4 * (bottom - top));
  const minusY = plusY + 30;
  const cy = plusY + 15; // the comparator's middle and output
  const ty = cy + 36; // the transistor's middle
  return { plusY, minusY, cy, ty, ldrY: (plusY + bottom) / 2 };
}

interface NightDrawingProps {
  top: number;
  bottom: number;
  regulator: boolean;
  battery: string;
  fixed: string;
  threshold: string;
  ledResistor: string;
  /** 0 (dark LED) to 1 (fully lit). */
  glow: number;
  /** How much light falls on the sensor, 0 to 1 (draws the arrows fainter in the dark). */
  light: number;
  /** The divider's voltage, printed by the node; empty to leave it out. */
  nodeText?: string;
}

/** The whole night-light, drawn with wires and symbols. Draws into an SVG the caller makes. */
function NightCircuit({ top, bottom, regulator, battery, fixed, threshold, ledResistor, glow, light, nodeText }: NightDrawingProps) {
  const g = nightGeometry(top, bottom);
  const DIV = 140; // the divider's column
  const COMP = 228; // the comparator's inputs
  const REF = 208; // the threshold's column
  const COL = 352; // the LED and transistor column
  const regIn = 54;
  const regOut = 100;
  return (
    <>
      {/* rails */}
      {regulator ? wire(`M30 ${top} H${regIn} M${regOut} ${top} H${COL}`) : wire(`M30 ${top} H${COL}`)}
      {wire(`M30 ${bottom} H${COL}`)}
      {/* battery */}
      <Down x={30} y={top}>
        <SymbolShape kind="battery" length={bottom - top} />
      </Down>
      <text x={14} y={(top + bottom) / 2 - 10} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
        +
      </text>
      <text x={50} y={(top + bottom) / 2 + 5} fontSize={12} fill={INK}>
        {battery}
      </text>
      {regulator && (
        <>
          <rect x={regIn} y={top - 13} width={regOut - regIn} height={26} rx={4} fill={FACE} stroke={INK} strokeWidth={SW} />
          <text x={(regIn + regOut) / 2} y={top + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK}>
            REG
          </text>
          {wire(`M${(regIn + regOut) / 2} ${top + 13} V${bottom}`)}
          <Dot x={(regIn + regOut) / 2} y={bottom} />
          <text x={(regIn + regOut) / 2 + 7} y={top + 30} fontSize={11} fill={INK}>
            5 V
          </text>
        </>
      )}
      {/* the light-sensing divider */}
      <Down x={DIV} y={top}>
        <SymbolShape kind="resistor" length={g.plusY - top} />
      </Down>
      <text x={DIV + 12} y={(top + g.plusY) / 2 + 4} fontSize={11} fill={INK}>
        {fixed}
      </text>
      <Ldr x={DIV} y1={g.plusY} y2={bottom} light={light} />
      <text x={DIV + 14} y={g.ldrY + 40} fontSize={11} fill={INK}>
        LDR
      </text>
      <Dot x={DIV} y={top} />
      <Dot x={DIV} y={bottom} />
      <Dot x={DIV} y={g.plusY} />
      {wire(`M${DIV} ${g.plusY} H${COMP}`)}
      {nodeText && (
        <text x={DIV + 8} y={g.plusY - 7} fontSize={12} fontWeight={700} fill={BLUE}>
          {nodeText}
        </text>
      )}
      {/* the threshold the comparator compares against */}
      {wire(`M${COMP} ${g.minusY} H${REF} V${g.minusY + 22} M${REF} ${g.minusY + 46} V${bottom}`)}
      <rect x={REF - 18} y={g.minusY + 22} width={36} height={24} rx={4} fill={FACE} stroke={INK} strokeWidth={SW * 0.8} />
      <text x={REF} y={g.minusY + 38} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK}>
        {threshold}
      </text>
      <text x={REF + 8} y={g.minusY + 66} fontSize={11} fill={INK}>
        threshold
      </text>
      <Dot x={REF} y={bottom} />
      <Comparator left={COMP} cy={g.cy} />
      {/* output: base resistor, transistor, LED and its resistor */}
      {wire(`M${COMP + 54} ${g.cy} H290 V${g.ty}`)}
      <Along x={290} y={g.ty}>
        <SymbolShape kind="resistor" length={44} />
      </Along>
      <Npn x={334} cy={g.ty} col={COL} />
      <Down x={COL} y={top}>
        <SymbolShape kind="resistor" length={50} />
      </Down>
      <text x={COL - 12} y={top + 29} textAnchor="end" fontSize={11} fill={INK}>
        {ledResistor}
      </text>
      <Down x={COL} y={top + 50}>
        <SymbolShape kind="led" length={g.ty - 20 - top - 50} glow={glow} color="yellow" />
      </Down>
      <text x={COL - 16} y={(top + 50 + g.ty - 20) / 2 + 4} textAnchor="end" fontSize={11} fill={INK}>
        LED
      </text>
      {wire(`M${COL} ${g.ty + 20} V${bottom}`)}
    </>
  );
}

// ---------- 1. A mock datasheet ----------

type Mark = 'found' | 'wrong' | 'picked' | null;

const MARK_LOOK: Record<Exclude<Mark, null>, string> = { found: 'bg-leaf-soft', wrong: 'bg-clay-soft', picked: 'bg-glow-soft' };

function cell(n: number | null | undefined): string {
  return n === null || n === undefined ? '–' : plain(n, 3);
}

/** The pin diagram: two rows of pins on a chip, or three legs under a small package. */
function PinDiagram({ part, markOf, highlight, onPin }: { part: MockPart; markOf: (id: string) => Mark; highlight: string[]; onPin?: (n: number) => void }) {
  const pins = [...part.pins].sort((p, q) => p.n - q.n);
  const tint = (id: string) => {
    const m = markOf(id);
    return m === 'found' ? GREEN : m === 'wrong' ? RED : m === 'picked' || highlight.includes(id) ? AMBER : null;
  };
  if (pins.length === 3) {
    const legs = [160, 200, 240];
    return (
      <svg viewBox="0 0 400 112" className="mx-auto block w-full max-w-xs" role="group" aria-label={`Pin diagram: ${pins.map((p) => `pin ${p.n}, ${p.name}`).join('; ')}`}>
        <path d="M140 40 V14 Q140 8 146 8 H254 Q260 8 260 14 V40 Z" fill={FACE} stroke={INK} strokeWidth={2} />
        <text x={200} y={30} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK}>
          {part.name}
        </text>
        {pins.map((p, i) => {
          const id = `pin-${p.n}`;
          const color = tint(id);
          const body = (
            <>
              {color && <rect x={legs[i] - 19} y={42} width={38} height={66} rx={8} fill={color} opacity={0.3} />}
              <line x1={legs[i]} y1={40} x2={legs[i]} y2={70} stroke={INK} strokeWidth={3} strokeLinecap="round" />
              <text x={legs[i]} y={86} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
                {p.n}
              </text>
              <text x={legs[i]} y={102} textAnchor="middle" fontSize={11} fill={INK}>
                {p.name}
              </text>
            </>
          );
          return onPin ? (
            <g key={p.n} {...tappable(() => onPin(p.n), `Pin ${p.n}, ${p.name}`)}>
              <rect x={legs[i] - 19} y={42} width={38} height={66} fill="transparent" />
              {body}
            </g>
          ) : (
            <g key={p.n}>{body}</g>
          );
        })}
      </svg>
    );
  }
  const half = pins.length / 2;
  const pitch = 24;
  const top = 12;
  const height = half * pitch + 8;
  return (
    <svg viewBox={`0 0 400 ${height + 2 * top}`} className="mx-auto block w-full max-w-xs" role="group" aria-label={`Pin diagram: ${pins.map((p) => `pin ${p.n}, ${p.name}`).join('; ')}`}>
      <rect x={150} y={top} width={100} height={height} rx={4} fill={FACE} stroke={INK} strokeWidth={2} />
      <path d={`M190 ${top} a10 10 0 0 0 20 0`} fill="none" stroke={INK} strokeWidth={2} />
      <circle cx={162} cy={top + 10} r={3} fill={INK} />
      <text x={200} y={top + height / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK} transform={`rotate(-90 200 ${top + height / 2})`}>
        {part.name}
      </text>
      {pins.map((p) => {
        // Pins count down the left side, then back up the right side.
        const left = p.n <= half;
        const row = left ? p.n - 1 : pins.length - p.n;
        const y = top + 4 + pitch * row + pitch / 2;
        const id = `pin-${p.n}`;
        const color = tint(id);
        const body = (
          <>
            {color && <rect x={left ? 40 : 250} y={y - 11} width={110} height={22} rx={6} fill={color} opacity={0.3} />}
            <line x1={left ? 128 : 250} y1={y} x2={left ? 150 : 272} y2={y} stroke={INK} strokeWidth={3} strokeLinecap="round" />
            <text x={left ? 140 : 260} y={y - 4} textAnchor="middle" fontSize={11} fill={INK}>
              {p.n}
            </text>
            <text x={left ? 122 : 278} y={y + 4} textAnchor={left ? 'end' : 'start'} fontSize={12} fontWeight={600} fill={INK}>
              {p.name}
            </text>
          </>
        );
        return onPin ? (
          <g key={p.n} {...tappable(() => onPin(p.n), `Pin ${p.n}, ${p.name}`)}>
            <rect x={left ? 40 : 250} y={y - 11} width={110} height={22} fill="transparent" />
            {body}
          </g>
        ) : (
          <g key={p.n}>{body}</g>
        );
      })}
    </svg>
  );
}

/** A row of the sheet: a button when the learner can tap it. */
function SheetRow({ id, label, cells, mark, lit, onTap, grid }: { id: string; label: string; cells: string[]; mark: Mark; lit: boolean; onTap?: (id: string) => void; grid: string }) {
  const look = `grid w-full items-baseline gap-x-2 border-t border-mist px-1.5 py-1 text-left text-sm ${grid} ${mark ? MARK_LOOK[mark] : lit ? 'bg-glow-soft' : ''}`;
  const body = (
    <>
      <span className="leading-tight">
        {label}
        {mark === 'found' && <span className="ml-1 font-bold text-leaf">✓</span>}
        {mark === 'wrong' && <span className="ml-1 font-bold text-clay">✗</span>}
      </span>
      {cells.map((c, i) => (
        <span key={i} className="text-right font-semibold tabular-nums">
          {c}
        </span>
      ))}
    </>
  );
  return onTap ? (
    <button type="button" className={look} style={lit ? { boxShadow: `inset 3px 0 0 ${AMBER}` } : undefined} onClick={() => onTap(id)}>
      {body}
    </button>
  ) : (
    <div className={look} style={lit ? { boxShadow: `inset 3px 0 0 ${AMBER}` } : undefined}>
      {body}
    </div>
  );
}

/** Finds a row's label anywhere on the sheet, or the pin's name. */
function nameOnSheet(part: MockPart, id: string): string {
  const pin = /^pin-(\d+)$/.exec(id);
  if (pin) {
    const p = part.pins.find((q) => q.n === Number(pin[1]));
    return p ? `pin ${p.n} (${p.name})` : id;
  }
  return [...part.absMax, ...part.typical, ...part.extra].find((r) => r.id === id)?.label ?? id;
}

/**
 * A one-page datasheet for a made-up part: name, one-line description, pin diagram,
 * absolute maximum ratings, electrical characteristics (min / typ / max), and a few
 * lines of ordering or package detail that rarely matter.
 *
 * Config:
 *   part       { name, description,
 *                pins: [{ n, name }]                          3 pins, or an even number from 4 to 14
 *                absMax: [{ id, label, value, unit }]          1 to 5 lines
 *                typical: [{ id, label, min, typ, max, unit }] 1 to 6 lines; leave out (or null) any of min/typ/max
 *                extra: [{ id, label, value }] }               0 to 3 lines of words, such as ordering codes
 *   tap        true lets the learner tap lines and pins
 *   target     a line's id or "pin-<n>": tapping it sends `found`, anything else `wrong-<id>`
 *   highlight  line ids or "pin-<n>" to mark in yellow, for teaching
 *   hide       true for questions: no right-or-wrong sentence after a tap (needs target)
 *
 * Events: `row-<id>` or `pin-<n>` on every tap; with a target, then `found` or `wrong-<id>`
 * (a pin's id is `pin-<n>`, so a wrong pin sends `wrong-pin-<n>`).
 */
export function SheetFigure({ config, interactive, onEvent }: FigureProps) {
  const part = mockPart(config ?? {});
  const canTap = config?.tap === true && interactive;
  const target = typeof config?.target === 'string' ? config.target : undefined;
  const highlight = Array.isArray(config?.highlight) ? (config?.highlight as string[]) : [];
  const hide = config?.hide === true;
  const [picked, setPicked] = useState<string | null>(null);

  function tap(id: string) {
    setPicked(id);
    for (const e of sheetTapEvents(id, target)) onEvent?.(e);
  }
  const markOf = (id: string): Mark => (id !== picked ? null : target === undefined || hide ? 'picked' : id === target ? 'found' : 'wrong');
  const onTap = canTap ? tap : undefined;

  let status = '';
  if (picked && target !== undefined && !hide) {
    const name = nameOnSheet(part, picked);
    const inAbs = (id: string) => part.absMax.some((r) => r.id === id);
    const inTyp = (id: string) => part.typical.some((r) => r.id === id);
    if (picked === target) status = `Yes: ${name}.`;
    else if (inAbs(picked) && inTyp(target)) status = `${name} is an absolute maximum: a limit never to reach, not a value to run at. Look in the electrical characteristics.`;
    else if (inTyp(picked) && inAbs(target)) status = `${name} is how the part works normally. The limit is in the absolute maximum ratings.`;
    else status = `Not that one: that is ${name}. Look again.`;
  }

  const typGrid = 'grid-cols-[1fr_2.6rem_2.6rem_2.6rem_2.2rem]';
  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <div className="rounded-xl border border-mist bg-card p-3">
        <div className="border-b-2 border-ink pb-1.5">
          <span className="block font-mono text-lg font-bold leading-tight">{part.name}</span>
          <span className="block text-sm text-ink-soft">{part.description}</span>
        </div>
        <p className="mt-2 mb-0 text-xs font-bold tracking-wide uppercase">Pin diagram</p>
        <PinDiagram part={part} markOf={markOf} highlight={highlight} onPin={canTap ? (n) => tap(`pin-${n}`) : undefined} />

        <p className="mt-2 mb-0 text-xs font-bold tracking-wide uppercase">Absolute maximum ratings</p>
        <p className="mt-0.5 mb-1 border-l-4 border-clay pl-2 text-xs text-clay">Limits only. Going past them can ruin the part. Never run it here: design well inside them.</p>
        {part.absMax.map((r) => (
          <SheetRow key={r.id} id={r.id} label={r.label} cells={[`${plain(r.value, 3)} ${r.unit}`]} mark={markOf(r.id)} lit={highlight.includes(r.id)} onTap={onTap} grid="grid-cols-[1fr_auto]" />
        ))}

        <p className="mt-3 mb-1 text-xs font-bold tracking-wide uppercase">Electrical characteristics</p>
        <div className={`grid gap-x-2 px-1.5 pb-0.5 text-xs text-ink-soft ${typGrid}`}>
          <span />
          <span className="text-right">min</span>
          <span className="text-right">typ</span>
          <span className="text-right">max</span>
          <span className="text-right">unit</span>
        </div>
        {part.typical.map((r: TypicalRow) => (
          <SheetRow key={r.id} id={r.id} label={r.label} cells={[cell(r.min), cell(r.typ), cell(r.max), r.unit]} mark={markOf(r.id)} lit={highlight.includes(r.id)} onTap={onTap} grid={typGrid} />
        ))}

        {part.extra.length > 0 && (
          <>
            <p className="mt-3 mb-1 text-xs font-bold tracking-wide uppercase">Ordering and package</p>
            {part.extra.map((r) => (
              <SheetRow key={r.id} id={r.id} label={r.label} cells={[r.value]} mark={markOf(r.id)} lit={highlight.includes(r.id)} onTap={onTap} grid="grid-cols-[1fr_auto]" />
            ))}
          </>
        )}
      </div>
      {canTap && target !== undefined && !hide && (
        <p className={`mt-2 mb-0 text-center text-sm ${picked && picked !== target ? 'text-clay' : ''}`} role="status">
          {status || 'Tap the line or pin that answers the question.'}
        </p>
      )}
    </div>
  );
}

// ---------- 2. A schematic in blocks ----------

const BLOCK_COLOR: Record<BlockId, string> = { power: RED, input: BLUE, decide: AMBER, output: GREEN };

/** Each block's tap area, [x1, x2], in each drawing. All run from y 30 to 292. */
const BLOCK_SPANS: Record<BlockLayout, Record<BlockId, [number, number]>> = {
  nightlight: { power: [4, 106], input: [108, 186], decide: [188, 286], output: [288, 394] },
  alarm: { power: [4, 100], input: [102, 176], decide: [178, 290], output: [292, 394] },
};

const BLOCK_TOP = 30;
const BLOCK_BOTTOM = 292;

function AlarmCircuit() {
  const top = 58;
  const bottom = 262;
  const node = 150;
  return (
    <>
      {wire(`M40 ${top} H330 M40 ${bottom} H264`)}
      <Down x={40} y={top}>
        <SymbolShape kind="battery" length={bottom - top} />
      </Down>
      <text x={24} y={(top + bottom) / 2 - 10} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
        +
      </text>
      <text x={60} y={(top + bottom) / 2 + 5} fontSize={12} fill={INK}>
        9 V
      </text>
      {/* the button, with its pull-down resistor */}
      <Down x={150} y={top}>
        <SymbolShape kind="button" length={node - top} />
      </Down>
      <text x={112} y={(top + node) / 2 + 22} fontSize={11} fill={INK}>
        button
      </text>
      <Down x={150} y={node}>
        <SymbolShape kind="resistor" length={bottom - node} />
      </Down>
      <text x={138} y={(node + bottom) / 2 + 4} textAnchor="end" fontSize={11} fill={INK}>
        10 kΩ
      </text>
      <Dot x={150} y={top} />
      <Dot x={150} y={node} />
      <Dot x={150} y={bottom} />
      {/* the transistor and its base resistor */}
      {wire(`M150 ${node} H182`)}
      <Along x={182} y={node}>
        <SymbolShape kind="resistor" length={60} />
      </Along>
      <text x={212} y={node - 14} textAnchor="middle" fontSize={11} fill={INK}>
        1 kΩ
      </text>
      <Npn x={244} cy={node} col={264} />
      {wire(`M264 ${node + 20} V${bottom} M264 ${node - 20} V${node - 34} H330`)}
      {/* the buzzer */}
      <Buzzer x={330} y1={top} y2={node - 34} />
      <text x={330} y={node - 14} textAnchor="middle" fontSize={11} fill={INK}>
        buzzer
      </text>
    </>
  );
}

/**
 * A complete small circuit, drawn as a schematic, to be read in four blocks:
 * power, input, decision and output.
 *
 * Config:
 *   layout   'nightlight': battery and 5 V regulator (power), light sensor divider (input),
 *            comparator (decision), transistor and LED (output)
 *            'alarm': battery (power), button with pull-down resistor (input),
 *            transistor (decision: the small signal switches the big one), buzzer (output)
 *   outline  true: tapping a block outlines it in its color and says what it does; outlines stay
 *   ask      'power' | 'input' | 'decide' | 'output': a question, "Tap the ... block"
 *   labels   true: every block is outlined and named from the start (not with ask)
 *   hide     with ask: no right-or-wrong sentence after a tap
 *
 * Events: `block-<id>` on every tap (power, input, decide, output); with outline,
 * `all-blocks` once every block has been tapped; with ask, then `found` or `wrong-<id>`.
 */
export function BlocksFigure({ config, interactive, onEvent }: FigureProps) {
  const layout: BlockLayout = BLOCK_LAYOUTS.includes(config?.layout as BlockLayout) ? (config?.layout as BlockLayout) : 'nightlight';
  const ask = BLOCK_IDS.includes(config?.ask as BlockId) ? (config?.ask as BlockId) : undefined;
  const outline = config?.outline === true && ask === undefined;
  const labels = config?.labels === true;
  const hide = config?.hide === true;
  const canTap = interactive && (outline || ask !== undefined);
  const [seen, setSeen] = useState<BlockId[]>([]);
  const [last, setLast] = useState<BlockId | null>(null);

  function tap(block: BlockId) {
    setLast(block);
    const next = seen.includes(block) ? seen : [...seen, block];
    setSeen(next);
    for (const e of blockTapEvents(block, ask)) onEvent?.(e);
    if (outline && next.length === BLOCK_IDS.length && seen.length < BLOCK_IDS.length) onEvent?.('all-blocks');
  }

  const spans = BLOCK_SPANS[layout];
  const shown = (b: BlockId) => labels || (outline && seen.includes(b)) || (ask !== undefined && b === last);
  const colorOf = (b: BlockId) => (ask !== undefined && hide ? INK : ask !== undefined && b !== ask ? RED : BLOCK_COLOR[b]);
  const named = (b: BlockId) => labels || (outline && seen.includes(b)) || (ask !== undefined && !hide && b === last);

  let status = '';
  if (last && outline) status = `${BLOCK_NAMES[last]}: ${BLOCK_JOBS[layout][last]}`;
  if (last && ask !== undefined && !hide) status = last === ask ? `Yes. ${BLOCK_JOBS[layout][last]}` : `Not quite: that is the ${BLOCK_NAMES[last].toLowerCase()} block. ${BLOCK_JOBS[layout][last]}`;

  const what = layout === 'nightlight' ? 'A night-light: battery and regulator, a light sensor with a resistor, a comparator, and a transistor switching an LED.' : 'A door alarm: battery, a button with a pull-down resistor, a transistor, and a buzzer.';
  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {ask !== undefined && <p className="mt-0 mb-1 text-center text-sm font-semibold">{`Tap the ${BLOCK_NAMES[ask].toLowerCase()} block.`}</p>}
      <svg viewBox="0 0 400 300" className="mx-auto block w-full" role="group" aria-label={what}>
        {BLOCK_IDS.map((b) => {
          const [x1, x2] = spans[b];
          return shown(b) ? <rect key={`f${b}`} x={x1} y={BLOCK_TOP} width={x2 - x1} height={BLOCK_BOTTOM - BLOCK_TOP} rx={12} fill={colorOf(b)} opacity={0.1} /> : null;
        })}
        {layout === 'nightlight' ? <NightCircuit top={58} bottom={262} regulator battery="9 V" fixed="10 kΩ" threshold="2 V" ledResistor="150 Ω" glow={0} light={1} /> : <AlarmCircuit />}
        {BLOCK_IDS.map((b) => {
          const [x1, x2] = spans[b];
          const box = shown(b) && <rect x={x1} y={BLOCK_TOP} width={x2 - x1} height={BLOCK_BOTTOM - BLOCK_TOP} rx={12} fill="none" stroke={colorOf(b)} strokeWidth={3} strokeDasharray={labels ? '7 5' : undefined} />;
          const name = named(b) && (
            <text x={(x1 + x2) / 2} y={BLOCK_TOP - 9} textAnchor="middle" fontSize={13} fontWeight={700} fill={colorOf(b)}>
              {BLOCK_NAMES[b]}
            </text>
          );
          return canTap ? (
            <g key={b} {...tappable(() => tap(b), ask !== undefined ? `Region ${BLOCK_IDS.indexOf(b) + 1} of 4` : `${BLOCK_NAMES[b]} block`)}>
              <rect x={x1} y={BLOCK_TOP} width={x2 - x1} height={BLOCK_BOTTOM - BLOCK_TOP} fill="transparent" />
              {box}
              {name}
            </g>
          ) : (
            <g key={b}>
              {box}
              {name}
            </g>
          );
        })}
      </svg>
      {canTap && !(ask !== undefined && hide) && (
        <p className={`mt-1 mb-0 text-center text-sm ${ask !== undefined && last && last !== ask ? 'text-clay' : ''}`} role="status">
          {status || (outline ? 'Tap a part of the drawing to outline its block.' : 'Tap a part of the drawing.')}
        </p>
      )}
    </div>
  );
}

// ---------- 3. A power budget ----------

const SEGMENT_COLORS = [BLUE, AMBER, GREEN, RED, 'var(--fig-part-tan)'];

/**
 * A power budget: the parts of a project, each drawing a current, added up;
 * a battery to run them; how long it lasts; and, optionally, the heat in a regulator.
 *
 * Model: run time = battery capacity (mAh) ÷ total current (mA), said as "about".
 * Regulator heat = (battery volts − output volts) × total current.
 *
 * Config:
 *   parts      [{ id, label, milliamps, on }] 1 to 8 parts; `on` (default true) says whether it starts switched on
 *   batteries  [{ id, label, mah, volts }] 1 to 5 batteries; with more than one, buttons choose
 *   start      the id of the battery chosen at the start (default the first)
 *   regulator  { vout, maxWatts }: shows the regulator's heat against its limit, with a warning when over
 *   target     a run time in hours to reach
 *   still      true: no toggles or buttons
 *   hide       true for questions: the total, run time and heat show "?"
 *   expect     { totalMilliamps, hours, watts }: any of the three, checked at the starting choices
 *              (hours to one decimal place, watts to two)
 *
 * Events: `part-<id>-on`, `part-<id>-off`, `battery-<id>`; then after every change
 * `meets-target` (target reached), `too-hot` (regulator over its limit) and
 * `ok` (something draws current, nothing too hot, and the target, if any, met).
 */
export function BudgetFigure({ config, interactive, onEvent }: FigureProps) {
  const parts = (Array.isArray(config?.parts) ? config?.parts : []) as BudgetPart[];
  const batteries = (Array.isArray(config?.batteries) ? config?.batteries : []) as BudgetBattery[];
  const regulator = (config?.regulator as Regulator | undefined) ?? null;
  const target = typeof config?.target === 'number' ? config.target : null;
  const hide = config?.hide === true;
  const live = interactive && config?.still !== true;
  const [on, setOn] = useState<Record<string, boolean>>(() => budgetStart(parts));
  const [batteryId, setBatteryId] = useState<string>(() => (batteries.some((b) => b.id === config?.start) ? (config?.start as string) : (batteries[0]?.id ?? '')));
  const battery = batteries.find((b) => b.id === batteryId) ?? batteries[0] ?? { id: 'none', label: 'Battery', mah: 1, volts: 1 };
  const r = budget(parts, on, battery, regulator, target);

  function toggle(p: BudgetPart) {
    const next = { ...on, [p.id]: !on[p.id] };
    setOn(next);
    onEvent?.(`part-${p.id}-${next[p.id] ? 'on' : 'off'}`);
    for (const e of budgetEvents(budget(parts, next, battery, regulator, target))) onEvent?.(e);
  }
  function choose(b: BudgetBattery) {
    setBatteryId(b.id);
    onEvent?.(`battery-${b.id}`);
    for (const e of budgetEvents(budget(parts, on, b, regulator, target))) onEvent?.(e);
  }

  const all = parts.reduce((sum, p) => sum + p.milliamps, 0) || 1;
  let x = 10;
  const segments = parts.map((p, i) => {
    const w = on[p.id] ? (380 * p.milliamps) / all : 0;
    const seg = { p, x, w, color: SEGMENT_COLORS[i % SEGMENT_COLORS.length] };
    x += w;
    return seg;
  });
  const mA = (n: number) => `${plain(n, 2)} mA`;
  const hoursText = r.milliamps === 0 ? 'nothing draws current' : `about ${formatHours(r.hours)}`;
  const days = r.milliamps > 0 ? alsoDays(r.hours) : '';

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 64" className="mx-auto block w-full" role="img" aria-label={`Total current${hide ? '' : `: ${mA(r.milliamps)}`}, from ${parts.filter((p) => on[p.id]).map((p) => p.label).join(', ') || 'no parts'}.`}>
        <text x={10} y={16} fontSize={13} fontWeight={700} fill={INK}>
          {`Total current: ${hide ? '? mA' : mA(r.milliamps)}`}
        </text>
        <rect x={10} y={24} width={380} height={30} rx={6} fill={FACE} stroke={INK} strokeWidth={1.5} />
        {segments.map(
          (s) =>
            s.w > 0 && (
              <g key={s.p.id}>
                <rect x={s.x} y={24} width={s.w} height={30} fill={s.color} opacity={0.55} stroke={INK} strokeWidth={1} style={{ transition: 'all 200ms' }} />
                {s.w > 44 && (
                  <text x={s.x + s.w / 2} y={44} textAnchor="middle" fontSize={11} fontWeight={600} fill={INK}>
                    {mA(s.p.milliamps)}
                  </text>
                )}
              </g>
            ),
        )}
      </svg>
      <div className="mt-1 flex flex-col gap-1">
        {parts.map((p, i) => {
          const isOn = on[p.id];
          const body = (
            <>
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="inline-block h-3 w-3 rounded-sm" style={{ background: SEGMENT_COLORS[i % SEGMENT_COLORS.length], opacity: isOn ? 0.75 : 0.2 }} />
                <span className={isOn ? '' : 'text-ink-soft line-through'}>{p.label}</span>
              </span>
              <span className="font-semibold tabular-nums">{`${isOn ? '' : 'off · '}${mA(p.milliamps)}`}</span>
            </>
          );
          const look = `flex w-full items-center justify-between rounded-lg border px-3 py-1.5 text-left text-sm ${isOn ? 'border-ink bg-card' : 'border-mist'}`;
          return live ? (
            <button key={p.id} type="button" role="switch" aria-checked={isOn} className={look} onClick={() => toggle(p)}>
              {body}
            </button>
          ) : (
            <div key={p.id} className={look}>
              {body}
            </div>
          );
        })}
      </div>
      {live && batteries.length > 1 ? (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {batteries.map((b) => (
            <Choice key={b.id} chosen={b.id === battery.id} onClick={() => choose(b)}>
              {`${b.label}: ${plain(b.mah)} mAh, ${plain(b.volts)} V`}
            </Choice>
          ))}
        </div>
      ) : (
        <p className="mt-2 mb-0 text-center text-sm">{`Battery: ${battery.label}, ${plain(battery.mah)} mAh, ${plain(battery.volts)} V`}</p>
      )}
      <p className="mt-2 mb-0 text-center text-sm" role="status">
        {plain(battery.mah)} mAh ÷ {hide ? '?' : mA(r.milliamps)} = <strong>{hide ? '? hours' : hoursText}</strong>
        {!hide && days ? ` (${days})` : ''}
      </p>
      {target !== null && !hide && (
        <p className={`mt-1 mb-0 text-center text-sm font-medium ${r.meetsTarget ? 'text-leaf' : 'text-clay'}`}>{r.meetsTarget ? `That reaches the target of ${formatHours(target)}.` : `Short of the target of ${formatHours(target)}.`}</p>
      )}
      {regulator && (
        <>
          <Bar label={`Heat in the ${plain(regulator.vout)} V regulator`} value={hide ? '? W' : `${plain(r.watts ?? 0, 2)} W of ${plain(regulator.maxWatts, 2)} W`} fraction={hide ? 0 : (r.watts ?? 0) / regulator.maxWatts} hot={!hide && r.tooHot} />
          {!hide && (
            <p className="mt-1 mb-0 text-center text-sm text-ink-soft">
              ({plain(battery.volts)} V − {plain(regulator.vout)} V) × {plain(r.milliamps / 1000, 4)} A = {plain(r.watts ?? 0, 2)} W
            </p>
          )}
          {!hide && r.tooHot && (
            <p className="mt-1 mb-0 text-center text-sm font-medium" style={{ color: RED }} role="status">
              {`Too hot: over the regulator's ${plain(regulator.maxWatts, 2)} W limit. Switch parts off, or pick a battery closer to ${plain(regulator.vout)} V.`}
            </p>
          )}
        </>
      )}
    </div>
  );
}

// ---------- 4. The battery night-light ----------

const LIGHT_WORDS: Record<LightLevel, string> = { day: 'Day', dusk: 'Dusk', night: 'Night' };
const LIGHT_AMOUNT: Record<LightLevel, number> = { day: 1, dusk: 0.45, night: 0 };

/** A sun, a half-set sun, or a moon. */
function Sky({ level, x, y }: { level: LightLevel; x: number; y: number }) {
  if (level === 'night') return <path d={`M${x + 4} ${y - 14} a14 14 0 1 0 10 22 a11 11 0 1 1 -10 -22 Z`} fill={FACE} stroke={INK} strokeWidth={2} strokeLinejoin="round" />;
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].filter((a) => level === 'day' || a >= 180);
  return (
    <g>
      {rays.map((a) => {
        const rad = (a * Math.PI) / 180;
        return <line key={a} x1={x + 13 * Math.cos(rad)} y1={y - 13 * Math.sin(rad)} x2={x + 19 * Math.cos(rad)} y2={y - 19 * Math.sin(rad)} stroke={AMBER} strokeWidth={2.4} strokeLinecap="round" />;
      })}
      {level === 'day' ? <circle cx={x} cy={y} r={9} fill={AMBER} /> : <path d={`M${x - 9} ${y} a9 9 0 0 1 18 0 Z`} fill={AMBER} />}
      {level === 'dusk' && <line x1={x - 20} y1={y + 1} x2={x + 20} y2={y + 1} stroke={INK} strokeWidth={2} strokeLinecap="round" />}
    </g>
  );
}

/**
 * The capstone: a battery night-light to design and test. A divider (a fixed resistor on top,
 * a light sensor below) gives a voltage that rises as it gets darker. A comparator turns a
 * transistor on when that voltage is above the threshold, and the transistor lights an LED.
 *
 * Model (simple, said as "about" in lessons):
 *   sensor: 1 kΩ in daylight, 10 kΩ at dusk, 100 kΩ at night (or `ldr`)
 *   divider volts = battery × sensor ÷ (fixed + sensor)
 *   LED on when divider volts > threshold
 *   LED current = (battery − LED's 2 V − transistor's 0.2 V) ÷ LED resistor, rounded to 0.1 mA
 *   run time at night = capacity ÷ (LED current + comparator's 0.5 mA + the divider's current at night)
 *
 * Config:
 *   resistors     the divider's fixed resistor choices, in ohms, smallest first (one value: no slider)
 *   thresholds    the threshold choices, in volts, smallest first
 *   ledResistors  the LED resistor choices, in ohms, smallest first
 *   batteries     [{ id, label, volts, mah }] 1 to 4 batteries; with more than one, buttons choose
 *   start         { resistor, threshold, ledResistor, battery, light }: starting choices
 *                 (default: the first of each, and night)
 *   ldr           { day, dusk, night }: the sensor's ohms at each light level
 *   vf            the LED's forward voltage (default 2)
 *   standby       the comparator's current in mA (default 0.5)
 *   maxMilliamps  the LED's current limit (default 20)
 *   nightHours    how long a night is, for the "dead before morning" warning (default 10)
 *   still         true: no controls
 *   hide          true for questions: no voltage, current, run time, warnings or verdict
 *   expect        { ledMilliamps, hours, works }: any of these, checked at the starting choices.
 *                 ledMilliamps is the current when lit (to 0.1); hours to one decimal place.
 *
 * Events: `r-<ohms>`, `threshold-<volts>`, `rled-<ohms>` and `slide` from the sliders;
 * `battery-<id>`; `light-<day|dusk|night>` (and `slide`) from the light slider;
 * then after every change `led-on` or `led-off` (for the light level showing),
 * and `works` when the design is on at night, off by day, and the LED current is within the limit.
 */
export function NightLightFigure({ config, interactive, onEvent }: FigureProps) {
  const begin = nightStart(config ?? {});
  const model = nightModel(config ?? {});
  const list = (v: unknown, fallback: number) => (Array.isArray(v) && v.length > 0 ? (v as number[]) : [fallback]);
  const resistors = list(config?.resistors, begin.resistor);
  const thresholds = list(config?.thresholds, begin.threshold);
  const ledResistors = list(config?.ledResistors, begin.ledResistor);
  const batteries = (Array.isArray(config?.batteries) && config.batteries.length > 0 ? config.batteries : [begin.battery]) as NightBattery[];
  const hide = config?.hide === true;
  const live = interactive && config?.still !== true;

  const [resistor, setResistor] = useState(begin.resistor);
  const [threshold, setThreshold] = useState(begin.threshold);
  const [ledResistor, setLedResistor] = useState(begin.ledResistor);
  const [battery, setBattery] = useState<NightBattery>(begin.battery);
  const [light, setLight] = useState<LightLevel>(begin.light);
  const design = { resistor, threshold, ledResistor, battery };
  const r = nightLight(design, model);
  const lit = r.lit[light];

  function change(next: typeof design, nextLight: LightLevel, events: string[]) {
    for (const e of events) onEvent?.(e);
    for (const e of nightEvents(nightLight(next, model), nextLight)) onEvent?.(e);
  }
  const slideR = (n: number) => (setResistor(n), change({ ...design, resistor: n }, light, [`r-${eventNumber(n)}`, 'slide']));
  const slideT = (n: number) => (setThreshold(n), change({ ...design, threshold: n }, light, [`threshold-${eventNumber(n)}`, 'slide']));
  const slideLed = (n: number) => (setLedResistor(n), change({ ...design, ledResistor: n }, light, [`rled-${eventNumber(n)}`, 'slide']));
  const chooseBattery = (b: NightBattery) => (setBattery(b), change({ ...design, battery: b }, light, [`battery-${b.id}`]));
  const slideLight = (l: LightLevel) => (setLight(l), change(design, l, [`light-${l}`, 'slide']));

  const volts = (v: number) => `${plain(v, 2)} V`;
  const nights = r.hours / model.nightHours;
  const warnings: string[] = [];
  if (r.ledMilliamps === 0) warnings.push(`The LED never lights: ${volts(battery.volts)} is not enough for the LED's ${volts(model.vf)} plus the transistor's ${volts(0.2)}.`);
  else if (r.neverOn) warnings.push(`The LED never turns on: even at night the divider gives ${volts(r.volts.night)}, which is not above the ${volts(threshold)} threshold.`);
  if (r.onInDay && r.ledMilliamps > 0) warnings.push(`The LED is on in daylight: the divider gives ${volts(r.volts.day)} by day, which is above the ${volts(threshold)} threshold.`);
  if (r.tooBright) warnings.push(`${plain(r.ledMilliamps, 1)} mA is over the LED's ${plain(model.maxMilliamps)} mA limit. It will burn out. Pick a bigger LED resistor.`);
  if (r.deadInANight) warnings.push(`The battery is flat in about ${formatHours(r.hours)}: before a ${plain(model.nightHours)}-hour night is over.`);

  const label = `Night-light circuit: a ${plain(battery.volts)} V battery, a ${formatOhms(resistor)} resistor above a light sensor, a comparator with a ${volts(threshold)} threshold, and a transistor switching an LED through ${formatOhms(ledResistor)}. It is ${LIGHT_WORDS[light].toLowerCase()}${hide ? '' : `, and the LED is ${lit ? 'on' : 'off'}`}.`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 270" className="mx-auto block w-full" role="img" aria-label={label}>
        <NightCircuit top={34} bottom={250} regulator={false} battery={`${plain(battery.volts)} V`} fixed={formatOhms(resistor)} threshold={volts(threshold)} ledResistor={formatOhms(ledResistor)} glow={hide || !lit ? 0 : Math.min(1, 0.35 + r.ledMilliamps / model.maxMilliamps)} light={LIGHT_AMOUNT[light]} nodeText={hide ? undefined : volts(r.volts[light])} />
        <Sky level={light} x={94} y={nightGeometry(34, 250).ldrY - 68} />
      </svg>
      {!hide && (
        <div className="text-center text-sm" role="status">
          <p className="mt-0 mb-0">
            {`${LIGHT_WORDS[light]}: the divider gives `}
            <strong>{volts(r.volts[light])}</strong>
            {` (threshold ${volts(threshold)}), so the LED is `}
            <strong>{lit ? 'on' : 'off'}</strong>.
          </p>
          <p className="mt-1 mb-0">
            LED current when lit: <strong>{plain(r.ledMilliamps, 1)} mA</strong>. Battery at night: <strong>about {formatHours(r.hours)}</strong>
            {r.hours >= model.nightHours ? ` (about ${plain(nights, 1)} nights of ${plain(model.nightHours)} hours)` : ''}.
          </p>
          {warnings.map((w) => (
            <p key={w} className="mt-1 mb-0 font-medium" style={{ color: RED }}>
              {w}
            </p>
          ))}
          {r.works && <p className="mt-1 mb-0 font-medium text-leaf">It works: on in the dark, off by day, and the LED is safe.</p>}
          <p className="mt-1 mb-0 text-ink-soft">{`Trade-off: a smaller LED resistor is brighter, but the battery runs down sooner. At dusk this design is ${r.lit.dusk ? 'already on' : 'still off'}.`}</p>
        </div>
      )}
      {live && (
        <div className="mt-2 flex flex-col gap-2">
          <Steps label="Light" values={[...LIGHT_LEVELS]} value={light} show={(l) => LIGHT_WORDS[l]} onChange={slideLight} />
          {resistors.length > 1 && <Steps label="Fixed resistor" values={resistors} value={resistor} show={formatOhms} onChange={slideR} />}
          {thresholds.length > 1 && <Steps label="Threshold" values={thresholds} value={threshold} show={volts} onChange={slideT} />}
          {ledResistors.length > 1 && <Steps label="LED resistor" values={ledResistors} value={ledResistor} show={formatOhms} onChange={slideLed} />}
          {batteries.length > 1 && (
            <div className="flex flex-wrap justify-center gap-2">
              {batteries.map((b) => (
                <Choice key={b.id} chosen={b.id === battery.id} onClick={() => chooseBattery(b)}>
                  {`${b.label}: ${plain(b.volts)} V, ${plain(b.mah)} mAh`}
                </Choice>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
