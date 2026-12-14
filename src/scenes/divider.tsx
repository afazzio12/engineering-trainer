/**
 * Two hands-on pictures for Chapter 3: a potentiometer whose knob can be turned,
 * and a battery pack built from single cells.
 */
import { useState } from 'react';
import { formatOhms } from '../sim/bands';
import { formatVolts, labelVolts } from '../sim/loop';
import type { SceneEvent } from './LoopScene';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const ON_INK = 'var(--fig-on-ink)';
const RED = 'var(--fig-red)';
const AMBER = '#f59e0b';

type Config = Record<string, unknown> | undefined;
interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

// ---------- Potentiometer ----------

/**
 * A potentiometer drawn as what it is inside: a strip of resistive material with a
 * terminal at each end, and a sliding contact (the wiper) with a terminal of its own.
 *
 * config.volts: the supply across the two ends (default 9).  config.ohms: the whole track (default 10000).
 * config.start: where the wiper begins, in percent up from the bottom end (default 50).  config.step: slider step (default 10).
 * config.names: false letters the three terminals X, Y and Z instead of naming them (for questions).
 * config.reading: false hides the voltmeter's reading (for questions that ask for it).
 */
export function PotFigure({ config, interactive, onEvent }: FigureProps) {
  const volts = (config?.volts as number | undefined) ?? 9;
  const ohms = (config?.ohms as number | undefined) ?? 10_000;
  const step = (config?.step as number | undefined) ?? 10;
  const named = config?.names !== false;
  const showReading = config?.reading !== false;
  const [percent, setPercent] = useState((config?.start as number | undefined) ?? 50);

  const TOP = 44;
  const BOTTOM = 204;
  const X = 150;
  const y = BOTTOM - ((BOTTOM - TOP) * percent) / 100;
  const below = (ohms * percent) / 100;
  const above = ohms - below;
  const out = (volts * percent) / 100;
  const tidy = (r: number) => formatOhms(Number(r.toPrecision(3)));
  // The wiper's name sits above its lead, or below it when the wiper is up by the top terminal's label.
  const labelY = percent > 80 ? y + 20 : y - 11;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 248" className="mx-auto block w-full" role="img" aria-label={`A potentiometer: a resistive track with a terminal at each end and a sliding contact. The contact is ${percent} percent of the way up from the bottom end${showReading ? `, and the voltmeter on it reads ${formatVolts(out)}` : ''}.`}>
        {/* supply leads */}
        <line x1={X} y1={TOP} x2={X} y2={18} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        <line x1={X} y1={BOTTOM} x2={X} y2={232} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        <text x={X + 14} y={24} fontSize={13} fontWeight={700} fill={INK}>
          {named ? `top end: +${labelVolts(volts)}` : `+${labelVolts(volts)}`}
        </text>
        <text x={X + 14} y={236} fontSize={13} fontWeight={700} fill={INK}>
          {named ? 'bottom end: 0 V' : '0 V'}
        </text>

        {/* the track: the part above the wiper and the part below it */}
        <rect x={X - 12} y={TOP} width={24} height={BOTTOM - TOP} rx={5} fill="var(--fig-part-tan)" stroke={INK} strokeWidth={1.8} />
        <rect x={X - 12} y={y} width={24} height={BOTTOM - y} rx={percent > 3 ? 5 : 0} fill={AMBER} opacity={0.55} />
        <circle cx={X} cy={TOP} r={5} fill={INK} />
        <circle cx={X} cy={BOTTOM} r={5} fill={INK} />

        {/* how the track is split */}
        <text x={X - 22} y={Math.max(TOP + 12, (TOP + y) / 2 + 4)} textAnchor="end" fontSize={12.5} fill={INK}>
          {percent < 100 ? `above: ${tidy(above)}` : ''}
        </text>
        <text x={X - 22} y={Math.min(BOTTOM - 4, (y + BOTTOM) / 2 + 4)} textAnchor="end" fontSize={12.5} fontWeight={600} fill="var(--fig-amber-text)">
          {percent > 0 ? `below: ${tidy(below)}` : ''}
        </text>

        {/* the wiper: an arrow touching the track, with its own lead */}
        <line x1={X + 16} y1={y} x2={250} y2={y} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        <path d={`M${X + 13} ${y} l12 -7 v14 Z`} fill={INK} />
        <circle cx={250} cy={y} r={5} fill={INK} />
        <text x={208} y={labelY} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
          {named ? 'wiper' : ''}
        </text>

        {/* the voltmeter between the wiper and the bottom end */}
        <path d={y >= 118 && y <= 156 ? `M250 ${y} H262` : `M250 ${y} H286 V${y < 118 ? 118 : 156}`} fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="5 4" />
        <path d={`M${X} ${BOTTOM + 14} H340 V156`} fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="5 4" />
        <rect x={262} y={118} width={112} height={38} rx={9} fill={FACE} stroke={INK} strokeWidth={2} />
        <text x={318} y={143} textAnchor="middle" fontSize={17} fontWeight={700} fill={INK} style={{ fontVariantNumeric: 'tabular-nums' }}>
          {showReading ? formatVolts(out) : '? V'}
        </text>
        <text x={372} y={110} textAnchor="end" fontSize={11} fill={INK} opacity={0.75}>
          voltmeter
        </text>

        {!named &&
          [
            { x: X - 26, y: TOP + 5, t: 'X' },
            { x: 208, y: labelY + 1, t: 'Y' },
            { x: X - 26, y: BOTTOM + 5, t: 'Z' },
          ].map((tag) => (
            <g key={tag.t}>
              <circle cx={tag.x} cy={tag.y - 4.5} r={10.5} fill={INK} />
              <text x={tag.x} y={tag.y} textAnchor="middle" fontSize={13} fontWeight={700} fill={ON_INK}>
                {tag.t}
              </text>
            </g>
          ))}
      </svg>
      {showReading && (
        <p className="mt-0 mb-0 text-center text-sm" role="status">
          The wiper is <strong>{percent}%</strong> of the way up, so it picks off {percent}% of {labelVolts(volts)}: <strong>{formatVolts(out)}</strong>.
        </p>
      )}
      {interactive && (
        <label className="mx-auto mt-2 flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
          Turn the knob
          <input
            type="range"
            className="w-full accent-ink"
            min={0}
            max={100}
            step={step}
            value={percent}
            onChange={(e) => {
              const v = Number(e.target.value);
              setPercent(v);
              onEvent?.('turn', String(v));
              onEvent?.(`turn-${v}`);
            }}
          />
        </label>
      )}
    </div>
  );
}

// ---------- A battery pack built from cells ----------

/**
 * config.count: how many cells to start with (default 2).  config.max: the most the holder takes (default 4).
 * config.cellVolts: one cell's voltage (default 1.5).
 * config.mode: 'series' (end to end, the default) or 'parallel' (side by side).  config.modes: true lets the learner switch.
 * config.backward: cells that start turned round (1 is the first cell); series only.
 * config.flips: false stops the learner turning cells round.
 * config.reading: false hides the pack voltage (for questions that ask for it).
 */
export function CellsFigure({ config, interactive, onEvent }: FigureProps) {
  const max = (config?.max as number | undefined) ?? 4;
  const each = (config?.cellVolts as number | undefined) ?? 1.5;
  const canSwitch = config?.modes === true;
  const canFlip = config?.flips !== false;
  const showReading = config?.reading !== false;
  const [mode, setMode] = useState<'series' | 'parallel'>((config?.mode as 'series' | 'parallel' | undefined) ?? 'series');
  const [count, setCount] = useState((config?.count as number | undefined) ?? 2);
  const [backward, setBackward] = useState<number[]>(() => ((config?.backward as number[] | undefined) ?? []).map((n) => n - 1));

  const turned = (i: number) => mode === 'series' && backward.includes(i) && i < count;
  const packVolts = (m: 'series' | 'parallel', n: number, back: number[]) => (m === 'parallel' ? each : Array.from({ length: n }, (_, i) => (back.includes(i) ? -each : each)).reduce((a, b) => a + b, 0));
  const pack = packVolts(mode, count, backward);
  const tell = (m: 'series' | 'parallel', n: number, back: number[]) => onEvent?.(`pack-${Number(Math.abs(packVolts(m, n, back)).toFixed(2))}`);

  const resize = (n: number) => {
    setCount(n);
    onEvent?.(`cells-${n}`);
    tell(mode, n, backward);
  };
  const flip = (i: number) => {
    const next = backward.includes(i) ? backward.filter((b) => b !== i) : [...backward, i];
    setBackward(next);
    onEvent?.('cell-flipped');
    tell(mode, count, next);
  };
  const choose = (m: 'series' | 'parallel') => {
    setMode(m);
    onEvent?.(`mode-${m}`);
    tell(m, count, backward);
  };

  const W = 72;
  const H = 34;
  const cell = (x: number, y: number, i: number) => {
    const back = turned(i);
    const tappable = interactive && canFlip && mode === 'series';
    return (
      <g key={i} role={tappable ? 'button' : undefined} tabIndex={tappable ? 0 : undefined} aria-label={tappable ? `Cell ${i + 1}, ${back ? 'backward' : 'the right way round'}: tap to turn it round` : undefined} style={tappable ? { cursor: 'pointer' } : undefined} onClick={tappable ? () => flip(i) : undefined} onKeyDown={tappable ? (e) => e.key === 'Enter' && flip(i) : undefined}>
        <rect x={x} y={y} width={W} height={H} rx={6} fill="var(--fig-battery)" stroke={back ? RED : 'var(--fig-battery-edge)'} strokeWidth={back ? 3 : 1.6} />
        <rect x={back ? x - 6 : x + W} y={y + H / 2 - 7} width={6} height={14} rx={2} fill={back ? RED : 'var(--fig-battery-edge)'} />
        <text x={back ? x + 12 : x + W - 12} y={y + H / 2 + 5.5} textAnchor="middle" fontSize={16} fontWeight={700} fill={AMBER}>
          +
        </text>
        <text x={back ? x + W - 12 : x + 12} y={y + H / 2 + 5.5} textAnchor="middle" fontSize={16} fontWeight={700} fill="#ffffff">
          −
        </text>
      </g>
    );
  };

  const GAP = 14;
  const rowWidth = count * W + (count - 1) * GAP;
  const x0 = 200 - rowWidth / 2;
  const height = mode === 'series' ? 150 : 46 + count * (H + 10) + 54;
  const sum = Array.from({ length: count }, (_, i) => (turned(i) ? `− ${each}` : i === 0 ? `${each}` : `+ ${each}`)).join(' ');
  const lost = backward.filter((i) => i < count).length;

  let line: string;
  if (mode === 'parallel') line = count === 1 ? `One cell: ${labelVolts(each)}.` : `${count} cells side by side: still ${labelVolts(each)}. Each supplies a share of the current, so the pack runs about ${count} times as long as one cell.`;
  else if (count === 1) line = `One cell: ${labelVolts(pack)}.`;
  else if (lost > 0) line = `${sum} = ${labelVolts(pack)}. A cell turned round pushes against the others, and cancels one of them.`;
  else line = `${count} cells end to end: ${sum} = ${labelVolts(pack)}. The pushes add. The pack runs only as long as one cell.`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {canSwitch && (
        <div className="mb-1 flex justify-center">
          <div className="inline-flex overflow-hidden rounded-full border border-mist text-sm font-medium" role="radiogroup" aria-label="How the cells are joined">
            {(['series', 'parallel'] as const).map((m) => (
              <button key={m} role="radio" aria-checked={mode === m} disabled={!interactive} className={`px-3.5 py-1.5 ${mode === m ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => choose(m)}>
                {m === 'series' ? 'End to end (series)' : 'Side by side (parallel)'}
              </button>
            ))}
          </div>
        </div>
      )}
      <svg viewBox={`0 0 400 ${height}`} className="mx-auto block w-full" role="img" aria-label={`${count} ${count === 1 ? 'cell' : 'cells'} joined ${mode === 'series' ? 'end to end' : 'side by side'}${lost > 0 ? `, ${lost} of them backward` : ''}${showReading ? `. The pack gives ${labelVolts(pack)}` : ''}.`}>
        {mode === 'series' ? (
          <>
            <path d={`M${x0 - 6} 47 H${x0 - 24} V112 H146`} fill="none" stroke={INK} strokeWidth={2.2} />
            <path d={`M${x0 + rowWidth + 6} 47 H${x0 + rowWidth + 24} V112 H254`} fill="none" stroke={INK} strokeWidth={2.2} />
            {Array.from({ length: count - 1 }, (_, i) => (
              <line key={i} x1={x0 + (i + 1) * W + i * GAP} y1={47} x2={x0 + (i + 1) * (W + GAP)} y2={47} stroke={INK} strokeWidth={2.2} />
            ))}
            {Array.from({ length: count }, (_, i) => cell(x0 + i * (W + GAP), 30, i))}
            <rect x={146} y={94} width={108} height={36} rx={9} fill={FACE} stroke={INK} strokeWidth={2} />
            <text x={200} y={118} textAnchor="middle" fontSize={17} fontWeight={700} fill={INK}>
              {showReading ? labelVolts(pack) : '? V'}
            </text>
          </>
        ) : (
          <>
            <path d={`M126 ${30 + H / 2} V${46 + count * (H + 10) + 22} H146`} fill="none" stroke={INK} strokeWidth={2.2} />
            <path d={`M274 ${30 + H / 2} V${46 + count * (H + 10) + 22} H254`} fill="none" stroke={INK} strokeWidth={2.2} />
            {Array.from({ length: count }, (_, i) => {
              const y = 30 + i * (H + 10);
              return (
                <g key={i}>
                  <line x1={126} y1={y + H / 2} x2={164} y2={y + H / 2} stroke={INK} strokeWidth={2.2} />
                  <line x1={236 + 6} y1={y + H / 2} x2={274} y2={y + H / 2} stroke={INK} strokeWidth={2.2} />
                  {cell(164, y, i)}
                </g>
              );
            })}
            <rect x={146} y={46 + count * (H + 10) + 4} width={108} height={36} rx={9} fill={FACE} stroke={INK} strokeWidth={2} />
            <text x={200} y={46 + count * (H + 10) + 28} textAnchor="middle" fontSize={17} fontWeight={700} fill={INK}>
              {showReading ? labelVolts(pack) : '? V'}
            </text>
          </>
        )}
      </svg>
      {showReading && (
        <p className="mt-0 mb-0 text-center text-sm" role="status">
          {line}
        </p>
      )}
      {interactive && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <button disabled={count <= 1} className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium disabled:opacity-40" onClick={() => resize(count - 1)}>
            Take a cell out
          </button>
          <button disabled={count >= max} className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium disabled:opacity-40" onClick={() => resize(count + 1)}>
            Add a cell
          </button>
        </div>
      )}
      {interactive && canFlip && mode === 'series' && <p className="mt-1 mb-0 text-center text-sm text-ink-soft">Tap a cell to turn it round.</p>}
    </div>
  );
}
