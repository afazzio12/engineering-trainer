import { useState } from 'react';
import type { SceneEvent } from './LoopScene';
import { curveVolts, formatMilliamps, formatOhmsRough, partMilliamps, trim, type CurvePart, type DiodePartKind } from '../sim/diode';

const INK = 'var(--fig-ink)';
const BLUE = 'var(--fig-blue)';
const RED = 'var(--fig-red)';
const AMBER = 'var(--fig-amber-text)';
const PART = 'var(--fig-part)';
const TAN = 'var(--fig-part-tan)';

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

/** A round step for axis numbers: about `about` of them across `range`. */
function niceStep(range: number, about = 5): number {
  const rough = range / about;
  const power = 10 ** Math.floor(Math.log10(rough));
  const lead = rough / power;
  return (lead < 1.5 ? 1 : lead < 3.5 ? 2 : lead < 7.5 ? 5 : 10) * power;
}

/** The glow colors of LEDs. They stay the same in light and dark mode, like the real parts. */
const LED_FILL: Record<string, string> = { red: '#e5484d', yellow: '#f2c230', green: '#3fb96a', blue: '#4c8dff', white: '#f3f1e7' };

// ---------- The current-against-voltage graph ----------

const LINE_COLORS = [INK, BLUE, AMBER];
const LINE_DASH = ['', '7 4', '2 4'];
const LED_LINE: Record<string, string> = { red: RED, blue: BLUE, yellow: AMBER, green: '#3fa66b' };

/**
 * A graph of current (up, in milliamps) against the voltage across a part (along, in volts).
 * A diode or LED stays near zero until close to its forward voltage, then climbs steeply;
 * a resistor is a straight line through zero. A dot on each curve marks the chosen voltage.
 *
 * config.parts: one to three curves, each `{ id, kind: diode | led | resistor, label, vf?, color?, ohms? }`.
 *   A diode's `vf` defaults to 0.7; an LED's comes from its `color` (red, yellow, green, blue, white).
 * config.volts: one voltage, or a list (lowest first) the learner steps through; config.startVolts picks the first.
 * config.reverse: true gives the graph a reverse side (negative voltages), where a diode passes nothing.
 * config.showResistance: true also states V ÷ I at the chosen point for each part.
 * config.hide: true leaves the readings out (for questions). config.still: true leaves the slider out.
 * config.maxMilliamps, config.maxVolts: the top of each axis (defaults: 40 mA, and a little past the highest voltage).
 * config.expect: `{ <id>: milliamps at the starting voltage }`, read only by the lesson checker.
 *
 * Events: `slide`, `point-<volts>`, `knee-<id>` when a diode's or LED's current climbs past 1 mA,
 * `steep-<id>` when it reaches 10 mA.
 */
export function IvCurveFigure({ config, interactive, onEvent }: FigureProps) {
  const parts = ((config?.parts as CurvePart[] | undefined) ?? [{ id: 'd', kind: 'diode', label: 'Diode' }]).slice(0, 3);
  const { list, start } = curveVolts(config ?? {});
  const [volts, setVolts] = useState(start);
  const reverse = config?.reverse === true;
  const hide = config?.hide === true;
  const showResistance = config?.showResistance === true && !hide;
  const maxMA = typeof config?.maxMilliamps === 'number' ? config.maxMilliamps : 40;
  const highest = Math.max(...list, 0);
  const maxV = typeof config?.maxVolts === 'number' ? config.maxVolts : Math.max(1, Math.ceil((highest + 0.1) * 5) / 5);
  const minV = reverse ? Math.min(-1, ...list) : 0;
  const minMA = reverse && parts.some((p) => p.kind === 'resistor') ? -maxMA / 2 : 0;

  const X = 48;
  const Y = 14;
  const W = 334;
  const H = 176;
  const gx = (v: number) => X + ((v - minV) / (maxV - minV)) * W;
  const gy = (mA: number) => Y + H - ((mA - minMA) / (maxMA - minMA)) * H;
  const clamp = (mA: number) => Math.max(minMA, Math.min(maxMA, mA));

  const colorOf = (part: CurvePart, index: number) => {
    const own = part.kind === 'led' && part.color ? LED_LINE[part.color] : undefined;
    const taken = parts.slice(0, index).some((p, i) => colorOf(p, i) === own);
    return own && !taken ? own : LINE_COLORS[index];
  };

  /** The curve as a path, stopped where it leaves the top (or bottom) of the graph. */
  const pathOf = (part: CurvePart) => {
    const N = 240;
    let d = '';
    for (let i = 0; i <= N; i++) {
      const v = minV + ((maxV - minV) * i) / N;
      const mA = partMilliamps(part, v);
      if (mA > maxMA || mA < minMA) {
        if (d && mA > maxMA) {
          // Finish exactly on the top edge, so a steep curve doesn't stop short.
          const before = minV + ((maxV - minV) * (i - 1)) / N;
          const last = partMilliamps(part, before);
          const edge = before + ((v - before) * (maxMA - last)) / (mA - last);
          d += ` L ${gx(edge).toFixed(1)} ${gy(maxMA).toFixed(1)}`;
          break;
        }
        continue;
      }
      d += `${d ? ' L' : 'M'} ${gx(v).toFixed(1)} ${gy(mA).toFixed(1)}`;
    }
    return d;
  };

  const xStep = niceStep(maxV - minV, 6);
  const xTicks: number[] = [];
  for (let t = Math.ceil(minV / xStep - 1e-9) * xStep; t <= maxV + 1e-9; t += xStep) xTicks.push(Number(t.toFixed(4)));
  const yStep = niceStep(maxMA, 4);
  const yTicks: number[] = [];
  for (let t = 0; t <= maxMA + 1e-9; t += yStep) yTicks.push(Number(t.toFixed(4)));

  const slide = (next: number) => {
    const before = volts;
    setVolts(next);
    onEvent?.('slide');
    onEvent?.(`point-${trim(next)}`);
    for (const part of parts) {
      if (part.kind === 'resistor') continue;
      const was = partMilliamps(part, before);
      const now = partMilliamps(part, next);
      if (was < 1 && now >= 1 - 1e-9) onEvent?.(`knee-${part.id}`);
      if (was < 10 - 1e-9 && now >= 10 - 1e-9) onEvent?.(`steep-${part.id}`);
    }
  };

  const resistanceOf = (mA: number) => {
    if (Math.abs(volts) < 1e-9) return null;
    if (Math.abs(mA) < 0.05) return 'V ÷ I is enormous';
    return `${trim(volts)} V ÷ ${formatMilliamps(mA)} = ${formatOhmsRough(Math.abs(volts) / (Math.abs(mA) / 1000))}`;
  };

  const label = `A graph of current against voltage for ${parts.map((p) => p.label).join(', ')}.${hide ? '' : ` At ${trim(volts)} volts: ${parts.map((p) => `${p.label} ${formatMilliamps(partMilliamps(p, volts))}`).join(', ')}.`}`;

  return (
    <div className="space-y-2">
      <svg viewBox="0 0 400 226" className="mx-auto block w-full" role="img" aria-label={label}>
        {yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={X} y1={gy(t)} x2={X + W} y2={gy(t)} stroke={INK} strokeWidth={1} opacity={t === 0 ? 0 : 0.12} />
            <text x={X - 6} y={gy(t) + 3.5} textAnchor="end" fontSize={10} fill={INK}>
              {t === 0 ? '0' : `${trim(t)} mA`}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={`x${t}`}>
            <line x1={gx(t)} y1={gy(0)} x2={gx(t)} y2={gy(0) + 4} stroke={INK} strokeWidth={1.5} />
            <text x={Math.min(gx(t), 392 - `${trim(t)} V`.length * 2.8)} y={Y + H + 16} textAnchor="middle" fontSize={10} fill={INK}>
              {t === 0 ? '0' : `${trim(t)} V`}
            </text>
          </g>
        ))}
        {/* The axes: current up the side at 0 V, voltage along the line of zero current. */}
        <line x1={gx(0)} y1={Y - 4} x2={gx(0)} y2={Y + H} stroke={INK} strokeWidth={2} strokeLinecap="round" />
        <line x1={X} y1={gy(0)} x2={X + W} y2={gy(0)} stroke={INK} strokeWidth={2} strokeLinecap="round" />
        {minMA < 0 && <line x1={X} y1={Y + H} x2={X + W} y2={Y + H} stroke={INK} strokeWidth={1} opacity={0.3} />}
        <text x={X + W} y={Y + H + 30} textAnchor="end" fontSize={10} fill={INK} opacity={0.75}>
          voltage across the part →
        </text>
        <text x={X - 40} y={Y + H + 30} fontSize={10} fill={INK} opacity={0.75}>
          ↑ current
        </text>
        {reverse && (
          <text x={(gx(minV) + gx(0)) / 2} y={Y + 10} textAnchor="middle" fontSize={10} fill={INK} opacity={0.75}>
            backward
          </text>
        )}
        {reverse && (
          <text x={(gx(0) + gx(maxV)) / 2} y={Y + 10} textAnchor="middle" fontSize={10} fill={INK} opacity={0.75}>
            forward
          </text>
        )}

        {/* The chosen voltage. */}
        <line x1={gx(volts)} y1={Y} x2={gx(volts)} y2={Y + H} stroke={INK} strokeWidth={1} strokeDasharray="3 4" opacity={0.55} />

        {parts.map((part, i) => (
          <path key={part.id} d={pathOf(part)} fill="none" stroke={colorOf(part, i)} strokeWidth={3} strokeDasharray={LINE_DASH[i]} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {parts.map((part, i) => {
          const mA = partMilliamps(part, volts);
          const off = mA > maxMA || mA < minMA;
          return (
            <g key={part.id}>
              <circle cx={gx(volts)} cy={gy(clamp(mA))} r={6} fill={colorOf(part, i)} stroke="var(--color-paper)" strokeWidth={2} />
              {off && mA > maxMA && <path d={`M ${gx(volts) - 5} ${Y - 3} l 5 -7 l 5 7 z`} fill={colorOf(part, i)} />}
            </g>
          );
        })}

        {/* Which line is which. */}
        {parts.length > 1 &&
          parts.map((part, i) => (
            <g key={part.id} transform={`translate(${(reverse ? gx(minV) : gx(0)) + 12} ${Y + 22 + i * 15})`}>
              <line x1={0} y1={-3.5} x2={22} y2={-3.5} stroke={colorOf(part, i)} strokeWidth={3} strokeDasharray={LINE_DASH[i]} strokeLinecap="round" />
              <text x={28} y={0} fontSize={10.5} fontWeight={600} fill={INK}>
                {part.label}
              </text>
            </g>
          ))}
      </svg>

      {!hide && (
        <div className="space-y-0.5 text-center text-sm" role="status">
          <p className="text-ink-soft">{`With ${trim(volts)} V across ${parts.length > 1 ? 'each part' : 'it'}:`}</p>
          {parts.map((part) => {
            const mA = partMilliamps(part, volts);
            const ratio = showResistance ? resistanceOf(mA) : null;
            return (
              <p key={part.id}>
                {`${part.label}: `}
                {/* Far past the knee the model's number is meaningless: a real part would have burned out long before. */}
                <strong>{mA > maxMA * 10 ? 'far too much' : formatMilliamps(mA)}</strong>
                {mA > maxMA * 10 ? ' (it would burn out)' : mA > maxMA ? ' (off the top of the graph)' : ''}
                {ratio && mA <= maxMA * 10 ? <span className="text-ink-soft">{` · ${ratio}`}</span> : null}
              </p>
            );
          })}
        </div>
      )}

      {interactive && config?.still !== true && list.length > 1 && <Steps label="Voltage across the part" values={list} value={volts} show={(n) => `${trim(n)} V`} onChange={slide} />}
    </div>
  );
}

// ---------- Real diodes and LEDs beside their symbols ----------

interface PartItem {
  id: string;
  kind: DiodePartKind;
  color?: string;
  label?: string;
  flipped?: boolean;
}

const KIND_NAMES: Record<DiodePartKind, string> = { diode: 'Diode', led: 'LED', zener: 'Zener diode' };

/** A small glass or plastic diode lying on its side, with a stripe at the cathode end. `dir` is +1 when the cathode is on the right. */
function DiodeBody({ cx, cy, dir, zener }: { cx: number; cy: number; dir: number; zener: boolean }) {
  return (
    <g>
      <line x1={cx - 50} y1={cy} x2={cx + 50} y2={cy} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <rect x={cx - 22} y={cy - 11} width={44} height={22} rx={5} fill={zener ? TAN : PART} stroke={INK} strokeWidth={2.5} />
      <rect x={cx + dir * 15.5 - 3.5} y={cy - 11} width={7} height={22} fill={INK} />
    </g>
  );
}

/** An LED standing on its legs: a dome with a flat edge on the cathode side, a long anode leg and a short cathode leg. */
function LedBody({ cx, cy, dir, color }: { cx: number; cy: number; dir: number; color: string }) {
  const top = cy - 34;
  const rim = cy - 2;
  // The rim sticks out on the anode side and is cut flat on the cathode side.
  const anodeEdge = cx - dir * 23;
  const cathodeEdge = cx + dir * 18;
  return (
    <g>
      <line x1={cx - dir * 9} y1={rim + 6} x2={cx - dir * 9} y2={cy + 44} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <line x1={cx + dir * 9} y1={rim + 6} x2={cx + dir * 9} y2={cy + 30} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <path d={`M ${cx - 18} ${rim} V ${top + 18} a 18 18 0 0 1 36 0 V ${rim} Z`} fill={LED_FILL[color] ?? LED_FILL.red} fillOpacity={0.85} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M ${anodeEdge} ${rim} H ${cathodeEdge} V ${rim + 6} H ${anodeEdge} Z`} fill={LED_FILL[color] ?? LED_FILL.red} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  );
}

/** The schematic symbol, lying along the wire: a triangle pointing at a bar. The bar is the cathode. */
function DiodeSymbol({ cx, cy, dir, kind }: { cx: number; cy: number; dir: number; kind: DiodePartKind }) {
  const base = cx - dir * 9;
  const bar = cx + dir * 15;
  return (
    <g fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <line x1={cx - 46} y1={cy} x2={cx + 46} y2={cy} />
      <path d={`M ${base} ${cy - 13} L ${bar} ${cy} L ${base} ${cy + 13} Z`} fill="var(--color-paper)" />
      {kind === 'zener' ? <path d={`M ${bar - dir * 6} ${cy - 17} L ${bar} ${cy - 13} V ${cy + 13} L ${bar + dir * 6} ${cy + 17}`} /> : <line x1={bar} y1={cy - 13} x2={bar} y2={cy + 13} />}
      {kind === 'led' && (
        <path
          d={`M ${cx - 2} ${cy - 18} l 8 -9 m 0 0 l -1 5.5 m 1 -5.5 l -5.5 1 M ${cx + 9} ${cy - 18} l 8 -9 m 0 0 l -1 5.5 m 1 -5.5 l -5.5 1`}
          strokeWidth={1.8}
        />
      )}
    </g>
  );
}

/**
 * Real diodes and LEDs drawn beside their schematic symbols.
 * A diode lies on its side with a stripe at its cathode end; an LED stands on a long leg (anode) and a short leg (cathode),
 * with a flat edge on the cathode side; a Zener looks like a diode.
 *
 * config.items: one to three parts, each `{ id, kind: diode | led | zener, color?, label?, flipped? }`.
 *   `color` is an LED's (red, yellow, green, blue, white). `flipped: true` turns the part round, cathode on the left.
 * config.symbol: true draws the schematic symbol under each part, its bar under the stripe.
 * config.names: true labels the ends "anode (+)" and "cathode (−)".
 * config.arrow: true shows the way conventional current can pass.
 * config.hide: true leaves the names, the arrow and the kind of part out (for questions).
 * config.letters: true labels the parts P, Q, R.
 * config.tap: true makes each part tappable. config.ends: true (one part only) makes its two ends tappable.
 *
 * Events: `part-<id>` when a part is tapped; `end-anode` or `end-cathode` when an end is tapped.
 */
export function DiodePartsFigure({ config, interactive, onEvent }: FigureProps) {
  const items = ((config?.items as PartItem[] | undefined) ?? [{ id: 'd', kind: 'diode' }]).slice(0, 3);
  const hide = config?.hide === true;
  const symbol = config?.symbol === true;
  const names = config?.names === true && !hide;
  const arrow = config?.arrow === true && !hide;
  const letters = config?.letters === true;
  const tap = config?.tap === true && interactive;
  const ends = config?.ends === true && interactive && items.length === 1;
  const [picked, setPicked] = useState<string | null>(null);
  const [end, setEnd] = useState<'anode' | 'cathode' | null>(null);

  const centers = items.length === 1 ? [200] : items.length === 2 ? [110, 290] : [70, 200, 330];
  const anyLed = items.some((i) => i.kind === 'led');
  // Rows, top to bottom; each takes room only if it is drawn.
  let y = 6;
  const letterY = letters ? (y += 16) : 0;
  const partY = (y += 44) + 0;
  y += anyLed ? 52 : 22;
  const symbolY = symbol ? (y += 34) : 0;
  if (symbol) y += 16;
  const namesY = names ? (y += 16) : 0;
  const arrowY = arrow ? (y += 18) : 0;
  const shownLabel = (item: PartItem) => item.label ?? (hide || letters ? undefined : KIND_NAMES[item.kind] + (item.kind === 'led' && item.color ? ` (${item.color})` : ''));
  const anyLabel = items.some((i) => shownLabel(i));
  const labelY = anyLabel ? (y += 20) : 0;
  const height = y + 10;

  const describe = (item: PartItem) => `${item.kind === 'led' ? `${item.color ?? 'red'} LED` : item.kind === 'zener' ? 'Zener diode' : 'diode'}${names ? `, cathode on the ${item.flipped ? 'left' : 'right'}` : ''}`;
  const label = `${items.length === 1 ? 'A real part' : `${items.length} real parts`}${symbol ? ' with the schematic symbol underneath' : ''}: ${items.map(describe).join('; ')}.`;

  const pickEnd = (which: 'anode' | 'cathode') => {
    setEnd(which);
    onEvent?.(`end-${which}`);
  };

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 400 ${height}`} className="mx-auto block w-full" role={tap || ends ? 'group' : 'img'} aria-label={label}>
        {items.map((item, i) => {
          const cx = centers[i];
          const dir = item.flipped ? -1 : 1;
          const chosen = picked === item.id;
          const body = (
            <g>
              {letters && (
                <text x={cx} y={letterY} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
                  {'PQR'[i]}
                </text>
              )}
              {item.kind === 'led' ? <LedBody cx={cx} cy={partY} dir={dir} color={item.color ?? 'red'} /> : <DiodeBody cx={cx} cy={partY + (anyLed ? 10 : 0)} dir={dir} zener={item.kind === 'zener'} />}
              {symbol && <DiodeSymbol cx={cx} cy={symbolY} dir={dir} kind={item.kind} />}
              {names && (
                <g fontSize={10} fill={INK}>
                  <text x={cx - dir * 34} y={namesY} textAnchor="middle">
                    anode (+)
                  </text>
                  <text x={cx + dir * 34} y={namesY} textAnchor="middle">
                    cathode (−)
                  </text>
                </g>
              )}
              {arrow && <path d={`M ${cx - dir * 30} ${arrowY} H ${cx + dir * 30} m ${-dir * 8} -5 l ${dir * 8} 5 l ${-dir * 8} 5`} fill="none" stroke={AMBER} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />}
              {shownLabel(item) && (
                <text x={cx} y={labelY} textAnchor="middle" fontSize={12} fontWeight={600} fill={INK}>
                  {shownLabel(item)}
                </text>
              )}
            </g>
          );
          if (tap) {
            const press = () => {
              setPicked(item.id);
              onEvent?.(`part-${item.id}`);
            };
            return (
              <g
                key={item.id}
                role="button"
                tabIndex={0}
                aria-pressed={chosen}
                aria-label={`${letters ? `Part ${'PQR'[i]}` : (shownLabel(item) ?? `Part ${i + 1}`)}: ${describe(item)}`}
                onClick={press}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    press();
                  }
                }}
                style={{ cursor: 'pointer' }}
              >
                <rect x={cx - 62} y={2} width={124} height={height - 4} rx={10} fill="transparent" stroke={INK} strokeWidth={chosen ? 2 : 1} strokeDasharray={chosen ? '6 4' : undefined} opacity={chosen ? 1 : 0.25} />
                {body}
              </g>
            );
          }
          if (ends) {
            const half = (which: 'anode' | 'cathode') => {
              const side = which === 'cathode' ? dir : -dir;
              const on = end === which;
              return (
                <g
                  role="button"
                  tabIndex={0}
                  aria-pressed={on}
                  aria-label={`The ${side < 0 ? 'left' : 'right'} end`}
                  onClick={() => pickEnd(which)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      pickEnd(which);
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <rect x={side < 0 ? cx - 70 : cx} y={2} width={70} height={height - 4} rx={10} fill={on ? BLUE : 'transparent'} fillOpacity={on ? 0.14 : 0} stroke={INK} strokeWidth={on ? 2 : 1} strokeDasharray={on ? '6 4' : undefined} opacity={on ? 1 : 0.25} />
                </g>
              );
            };
            return (
              <g key={item.id}>
                {body}
                {half('anode')}
                {half('cathode')}
              </g>
            );
          }
          return <g key={item.id}>{body}</g>;
        })}
      </svg>

      {arrow && <p className="text-center text-xs text-ink-soft">The arrow shows the one way current can pass: in at the anode, out at the cathode.</p>}
      {ends && (
        <p className="text-center text-sm" role="status">
          {end === null ? 'Tap one end of the part.' : hide ? `You tapped the ${(end === 'cathode') === !items[0].flipped ? 'right' : 'left'} end.` : end === 'cathode' ? 'That end is the cathode (−): current comes out here.' : 'That end is the anode (+): current goes in here.'}
        </p>
      )}
    </div>
  );
}
