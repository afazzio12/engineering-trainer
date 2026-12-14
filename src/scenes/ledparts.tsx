import { useState } from 'react';
import type { SceneEvent } from './LoopScene';
import { formatOhms } from '../sim/bands';
import {
  coveringRating,
  formatSmallWatts,
  isSuitable,
  ledMilliamps,
  ratingName,
  resistorWatts,
  sheetVerdicts,
  standardAround,
  standardDown,
  standardUp,
  valveSetup,
  valveState,
  withinLimit,
  type Push,
  type SheetNeed,
  type SheetPart,
} from '../sim/ledparts';
import { eventNumber, plain } from '../sim/power';

const INK = 'var(--fig-ink)';
const WATER = 'var(--fig-water)';
const BLUE = 'var(--fig-blue)';
const RED = 'var(--fig-red)';
const FACE = 'var(--fig-face)';
const ON_INK = 'var(--fig-on-ink)';
const GREEN = 'var(--color-leaf)';

type Config = Record<string, unknown> | undefined;

interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

/** A slider that steps through a short list of allowed values. */
function Steps({ label, values, value, show, onChange }: { label: string; values: number[]; value: number; show: (n: number) => string; onChange: (n: number) => void }) {
  return (
    <label className="mx-auto flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
      {`${label}: ${show(value)}`}
      <input type="range" className="w-full accent-ink" min={0} max={values.length - 1} step={1} value={Math.max(0, values.indexOf(value))} onChange={(e) => onChange(values[Number(e.target.value)])} />
    </label>
  );
}

/** One of a pair of buttons where exactly one is chosen. */
function Choice({ chosen, onClick, children }: { chosen: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-pressed={chosen} onClick={onClick} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${chosen ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card text-ink'}`}>
      {children}
    </button>
  );
}

// ---------- Valve: the one-way flap that stands for a diode ----------

/** A zigzag spring drawn between two points. */
function springPath(x1: number, y1: number, x2: number, y2: number, turns = 5, wide = 5): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  let d = `M${x1} ${y1}`;
  for (let i = 1; i <= turns * 2; i++) {
    const f = i / (turns * 2 + 1);
    const side = i % 2 === 0 ? -wide : wide;
    d += ` L${(x1 + dx * f + nx * side).toFixed(1)} ${(y1 + dy * f + ny * side).toFixed(1)}`;
  }
  return `${d} L${x2} ${y2}`;
}

const OPEN_ANGLE = 62;
const DOT_ROWS = [80, 88];
const DOT_SECONDS = 2.6;

/**
 * A pipe with a hinged one-way flap: the water analogy for a diode.
 * Pushed the right way the flap swings open and water flows. Pushed the other way
 * the flap is held against its stop and nothing moves.
 *
 * Config:
 *   push          'left' | 'right': which side the water is pushed from to begin with (default left)
 *   flipped       true starts with the valve facing the other way (it then passes water from right to left)
 *   turn          true adds a "Turn the valve round" button
 *   spring        true: a spring holds the flap shut until the pressure is above `opensAt`,
 *                 and that much pressure is used up at the valve
 *   pressures     with spring: the list of pressures the slider steps through, lowest first
 *   startPressure with spring: where the slider starts (default: first in the list)
 *   opensAt       with spring: the pressure needed to open the flap (don't list a pressure equal to it)
 *   unit          with spring: a unit to print after each pressure (default none)
 *   hide          true for questions: the flap is drawn shut, no water moves and no status line is shown
 *
 * Events: `push-left`, `push-right`, `turned`, `slide`, `pressure-<n>`,
 * then after every change `flows` or `blocked`, and `opens` when a sprung valve is flowing.
 */
export function ValveFigure({ config, interactive, onEvent }: FigureProps) {
  const start = valveSetup(config ?? {});
  const pressures = Array.isArray(config?.pressures) ? (config?.pressures as number[]) : [];
  const unit = typeof config?.unit === 'string' && config.unit ? ` ${config.unit}` : '';
  const hide = config?.hide === true;
  const canTurn = config?.turn === true;
  const [push, setPush] = useState<Push>(start.push);
  const [flipped, setFlipped] = useState(start.flipped);
  const [pressure, setPressure] = useState(start.pressure);

  const setup = { push, flipped, spring: start.spring, pressure, opensAt: start.opensAt };
  const state = valveState(setup);
  const open = state.flows && !hide;
  const show = (n: number) => `${plain(n)}${unit}`;

  function report(next: typeof setup) {
    const s = valveState(next);
    onEvent?.(s.flows ? 'flows' : 'blocked');
    if (s.flows && next.spring) onEvent?.('opens');
  }
  function pushFrom(side: Push) {
    setPush(side);
    onEvent?.(`push-${side}`);
    report({ ...setup, push: side });
  }
  function turnRound() {
    setFlipped(!flipped);
    onEvent?.('turned');
    report({ ...setup, flipped: !flipped });
  }
  function slide(p: number) {
    setPressure(p);
    onEvent?.('slide');
    onEvent?.(`pressure-${eventNumber(p)}`);
    report({ ...setup, pressure: p });
  }

  // The flap, in the valve's own frame (it passes water from left to right; mirrored when flipped).
  const angle = open ? OPEN_ANGLE : 0;
  const rad = (angle * Math.PI) / 180;
  const midX = 200 + 25 * Math.sin(rad);
  const midY = 50 + 25 * Math.cos(rad);
  const passes = flipped ? 'right to left' : 'left to right';
  const fromX = push === 'left' ? 24 : 376;
  const toX = push === 'left' ? 376 : 24;

  let status: string;
  if (!state.rightWay) status = `Pushed from the ${push}: the flap is pressed against its stop. Nothing flows.`;
  else if (!start.spring) status = `Pushed from the ${push}: the flap swings open and water flows.`;
  else if (!state.flows) status = `Pressure in: ${show(pressure)}. The spring needs more than ${show(start.opensAt)} to open, so nothing flows.`;
  else status = `Pressure in: ${show(pressure)}. The valve uses up ${show(start.opensAt)}. Pressure left after the valve: ${show(state.left)}.`;

  const label = `A pipe with a one-way flap${start.spring ? ' held by a spring' : ''}, built to pass water from ${passes}. Water is pushed from the ${push}.${hide ? '' : ` ${status}`}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 132" className="mx-auto block w-full" role="img" aria-label={label}>
        {/* Which way the water is being pushed. */}
        <g transform={push === 'left' ? undefined : 'translate(400 0) scale(-1 1)'}>
          <path d="M30 26 H104 M92 18 L104 26 L92 34" fill="none" stroke={BLUE} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <text x={push === 'left' ? 116 : 284} y={31} textAnchor={push === 'left' ? 'start' : 'end'} fontSize={13} fontWeight={700} fill={INK}>
          push
        </text>

        {/* The pipe, full of water. */}
        <rect x={16} y={48} width={368} height={54} fill={WATER} opacity={0.45} />
        <path d="M16 48 H384 M16 102 H384" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />

        {/* Water: moving when the valve is open, still when it is shut. */}
        {open
          ? DOT_ROWS.map((y, row) => (
              <g key={`${y}-${push}`}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <circle key={i} cy={y} r={3.5} fill={BLUE} cx={fromX}>
                    <animate attributeName="cx" from={fromX} to={toX} dur={`${DOT_SECONDS}s`} begin={`-${((i + row * 0.5) * DOT_SECONDS) / 5}s`} repeatCount="indefinite" />
                  </circle>
                ))}
              </g>
            ))
          : !hide && DOT_ROWS.map((y, row) => [44, 92, 140, 258, 306, 354].map((x) => <circle key={`${y}-${x}`} cx={x + row * 18} cy={y} r={3.5} fill={BLUE} opacity={0.55} />))}

        {/* The valve itself. Drawn to pass water from left to right, and mirrored when it faces the other way. */}
        <g transform={flipped ? 'translate(400 0) scale(-1 1)' : undefined}>
          {/* The stop that keeps the flap from swinging backward. */}
          <rect x={189} y={92} width={9} height={10} fill={INK} />
          {start.spring && <path d={springPath(252, 49, midX + 2, midY)} fill="none" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />}
          <line x1={200} y1={50} x2={200} y2={99} stroke={RED} strokeWidth={6} strokeLinecap="round" style={{ transform: `rotate(${-angle}deg)`, transformOrigin: '200px 50px', transition: 'transform 250ms' }} />
          <circle cx={200} cy={50} r={5} fill={INK} />
        </g>
        <text x={flipped ? 207 : 193} y={118} textAnchor="middle" fontSize={11} fill={INK}>
          stop
        </text>
        <text x={200} y={40} textAnchor="middle" fontSize={11} fill={INK}>
          hinge
        </text>
      </svg>
      {!hide && (
        <p className="mt-0 mb-0 text-center text-sm" role="status">
          {status}
        </p>
      )}
      {interactive && !hide && (
        <div className="mt-2 flex flex-col items-center gap-2">
          <div className="flex flex-wrap justify-center gap-2">
            <Choice chosen={push === 'left'} onClick={() => pushFrom('left')}>
              Push from the left
            </Choice>
            <Choice chosen={push === 'right'} onClick={() => pushFrom('right')}>
              Push from the right
            </Choice>
          </div>
          {start.spring && pressures.length > 1 && <Steps label="Pressure" values={pressures} value={pressure} show={show} onChange={slide} />}
          {canTurn && (
            <button type="button" onClick={turnRound} className="rounded-full border border-mist bg-card px-3 py-1.5 text-sm font-medium text-ink">
              Turn the valve round
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Datasheet: pick a part whose ratings cover the circuit ----------

function needText(n: SheetNeed): string {
  return n.text ?? `${n.label}: ${plain(n.value)} ${n.unit} or ${n.atLeast === false ? 'less' : 'more'}`;
}

/**
 * Two to four parts, each on a card with a few lines from its datasheet,
 * set against what the circuit needs.
 *
 * Config:
 *   parts     [{ id, name, rows: [{ label, value, unit }] }] two to four parts, each with two to four lines
 *   need      [{ label, value, unit, atLeast?, text? }] what the circuit demands, shown above the cards.
 *             A need is matched to a part's line by `label` (spelled the same, same unit).
 *             `atLeast` (default true): the part's figure must be at least the need; false: no more than it.
 *             `text`: short wording for the top line, such as "0.4 A forward".
 *   tap       true lets the learner tap a card to select it
 *   verdicts  true (with tap): the selected card gets a tick or cross on each line that matters,
 *             and a sentence says whether the part suits the circuit
 *   hide      true for questions: verdicts are never shown
 *
 * Events: `card-<id>`, then (with verdicts) `suitable` or `unsuitable`.
 */
export function DatasheetFigure({ config, interactive, onEvent }: FigureProps) {
  const parts = Array.isArray(config?.parts) ? (config?.parts as SheetPart[]) : [];
  const need = Array.isArray(config?.need) ? (config?.need as SheetNeed[]) : [];
  const hide = config?.hide === true;
  const canTap = config?.tap === true && interactive;
  const verdicts = config?.verdicts === true && !hide && need.length > 0;
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = parts.find((p) => p.id === picked) ?? null;

  function pick(part: SheetPart) {
    setPicked(part.id);
    onEvent?.(`card-${part.id}`);
    if (verdicts) onEvent?.(isSuitable(part, need) ? 'suitable' : 'unsuitable');
  }

  let status = '';
  if (chosen && verdicts) {
    const failed = sheetVerdicts(chosen, need).filter((v) => !v.ok);
    if (failed.length === 0) status = `${chosen.name} suits this circuit: every rating covers what is needed.`;
    else
      status = `${chosen.name} does not suit this circuit: ${failed
        .map((v) => (v.rated === null ? `its datasheet gives no ${v.label.toLowerCase()}` : `its ${v.label.toLowerCase()} is ${plain(v.rated)} ${v.need.unit}, and the circuit needs ${v.need.atLeast === false ? 'no more than' : 'at least'} ${plain(v.need.value)} ${v.need.unit}`))
        .join('; ')}.`;
  }

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {need.length > 0 && (
        <p className="mt-0 mb-2 text-center text-sm font-medium">
          <span className="text-ink-soft">This circuit: </span>
          {need.map(needText).join(', ')}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {parts.map((part) => {
          const selected = part.id === picked;
          const marks = selected && verdicts ? sheetVerdicts(part, need) : [];
          const body = (
            <>
              <span className="block font-mono text-base font-bold">{part.name}</span>
              {part.rows.map((row) => {
                const mark = marks.find((m) => m.label === row.label);
                return (
                  <span key={row.label} className="mt-1.5 block text-left">
                    <span className="block text-xs leading-tight text-ink-soft">{row.label}</span>
                    <span className="block text-sm font-semibold">
                      {`${plain(row.value)} ${row.unit}`}
                      {mark && (
                        <span className="ml-1.5 font-bold" style={{ color: mark.ok ? GREEN : RED }}>
                          <span aria-hidden="true">{mark.ok ? '✓' : '✗'}</span>
                          <span className="sr-only">{mark.ok ? ' (enough)' : ' (not enough)'}</span>
                        </span>
                      )}
                    </span>
                  </span>
                );
              })}
            </>
          );
          const look = `rounded-xl border p-3 text-left ${selected ? 'border-ink bg-card' : 'border-mist'}`;
          return canTap ? (
            <button key={part.id} type="button" aria-pressed={selected} onClick={() => pick(part)} className={look} style={selected ? { boxShadow: `0 0 0 2px ${INK}` } : undefined}>
              {body}
            </button>
          ) : (
            <div key={part.id} className={look}>
              {body}
            </div>
          );
        })}
      </div>
      {verdicts && canTap && (
        <p className="mt-2 mb-0 text-center text-sm" role="status">
          {status || 'Tap a part to check it against the circuit.'}
        </p>
      )}
    </div>
  );
}

// ---------- Standard values: from a calculated resistance to one you can buy ----------

/**
 * A row of standard (E12) resistor values around a calculated resistance,
 * with a marker where the calculated value falls between them.
 *
 * Config:
 *   target        the calculated resistance in ohms
 *   count         how many standard values to show: 4, 5 or 6 (default 6)
 *   supply, vf    supply voltage and the LED's forward voltage: with both, a tapped value
 *                 states the LED current it would give
 *   maxMilliamps  the current the design allows: the status says "safe" or "over"
 *   power         true also states the heat in the resistor and the smallest common rating that covers it
 *   start         a value that starts out selected
 *   hide          true for questions: values can still be drawn, but no verdict text is shown
 *
 * Events: `value-<ohms>` on every tap, plus `chose-up` when it is the next standard value
 * above the target and `chose-down` when it is the next one below.
 */
export function StdValuesFigure({ config, interactive, onEvent }: FigureProps) {
  const target = typeof config?.target === 'number' ? config.target : 350;
  const count = typeof config?.count === 'number' ? config.count : 6;
  const supply = typeof config?.supply === 'number' ? config.supply : null;
  const vf = typeof config?.vf === 'number' ? config.vf : null;
  const max = typeof config?.maxMilliamps === 'number' ? config.maxMilliamps : null;
  const hide = config?.hide === true;
  const values = standardAround(target, count);
  const up = standardUp(target);
  const down = standardDown(target);
  const [picked, setPicked] = useState<number | null>(typeof config?.start === 'number' ? config.start : null);

  const gap = 6;
  const wide = (400 - 8 - (values.length - 1) * gap) / values.length;
  const left = (i: number) => 4 + i * (wide + gap);
  const upAt = values.indexOf(up);
  const downAt = values.indexOf(down);
  // The marker sits over the gap between the two neighbors, or over the value itself on an exact match.
  const markX = up === down ? left(upAt) + wide / 2 : downAt < 0 ? 4 : upAt < 0 ? 396 : left(upAt) - gap / 2;
  const textX = Math.min(322, Math.max(78, markX));

  function pick(ohms: number) {
    setPicked(ohms);
    onEvent?.(`value-${eventNumber(ohms)}`);
    if (ohms === up) onEvent?.('chose-up');
    if (ohms === down) onEvent?.('chose-down');
  }

  let status = '';
  if (picked !== null && !hide) {
    if (supply !== null && vf !== null) {
      const mA = ledMilliamps(supply, vf, picked);
      const verdict = max === null ? '' : withinLimit(supply, vf, picked, max) ? ': safe' : `: over the ${plain(max)} mA you designed for`;
      status = `${formatOhms(picked)} gives ${plain(mA, 1)} mA${verdict}.`;
      if (config?.power === true) {
        const watts = resistorWatts(mA, picked);
        const rating = coveringRating(watts);
        status += ` The resistor turns ${formatSmallWatts(watts)} into heat. ${rating === null ? 'That is more than a 2 W resistor can take.' : `A ${ratingName(rating)} resistor covers it.`}`;
      }
    } else if (up === down && picked === up) status = `${formatOhms(picked)} is exactly the calculated value.`;
    else if (picked === up) status = `${formatOhms(picked)} is the next standard value above ${formatOhms(target)}.`;
    else if (picked === down) status = `${formatOhms(picked)} is the next standard value below ${formatOhms(target)}.`;
    else status = `${formatOhms(picked)} is ${picked > target ? 'above' : 'below'} ${formatOhms(target)}, but there is a standard value closer to it.`;
  }

  const label = `Standard resistor values: ${values.map((v) => formatOhms(v)).join(', ')}. The calculated value, ${formatOhms(target)}, falls ${up === down ? 'exactly on one of them' : `between ${formatOhms(down)} and ${formatOhms(up)}`}.${picked !== null ? ` ${formatOhms(picked)} is selected.` : ''}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 84" className="mx-auto block w-full" role="group" aria-label={label}>
        <text x={textX} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>{`calculated: ${formatOhms(target)}`}</text>
        <path d={`M${textX} 21 L${markX} 27 V31`} fill="none" stroke={INK} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M${markX - 6} 30 L${markX} 39 L${markX + 6} 30 Z`} fill={RED} />
        {values.map((v, i) => {
          const selected = v === picked;
          const chip = (
            <>
              <rect x={left(i)} y={42} width={wide} height={36} rx={9} fill={selected ? INK : FACE} stroke={INK} strokeWidth={selected ? 3 : 1.8} />
              <text x={left(i) + wide / 2} y={65} textAnchor="middle" fontSize={values.length > 5 ? 13 : 14} fontWeight={700} fill={selected ? ON_INK : INK} style={{ pointerEvents: 'none' }}>
                {formatOhms(v)}
              </text>
            </>
          );
          return interactive ? (
            <g
              key={v}
              role="button"
              tabIndex={0}
              aria-pressed={selected}
              aria-label={formatOhms(v)}
              style={{ cursor: 'pointer' }}
              onClick={() => pick(v)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  pick(v);
                }
              }}
            >
              {chip}
            </g>
          ) : (
            <g key={v}>{chip}</g>
          );
        })}
      </svg>
      {!hide && (interactive || status) && (
        <p className="mt-1 mb-0 text-center text-sm" role="status">
          {status || 'Tap a standard value to try it.'}
        </p>
      )}
    </div>
  );
}
