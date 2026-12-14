import { useState } from 'react';
import type { SceneEvent } from './LoopScene';
import { capTotal, charge, formatCharge, formatFarads, rippleOf, smoothedTrace, supplyAt, type CapMode } from '../sim/caps';
import { eventNumber, plain } from '../sim/power';

const INK = 'var(--fig-ink)';
const WATER = 'var(--fig-water)';
const BLUE = 'var(--fig-blue)';
const RED = 'var(--fig-red)';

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

function choices(setting: unknown, fallback: number): number[] {
  if (Array.isArray(setting)) return setting as number[];
  return [typeof setting === 'number' ? setting : fallback];
}

function startOf(list: number[], start: unknown): number {
  return typeof start === 'number' ? start : list[0];
}

// ---------- Bucket: charge = capacitance × voltage ----------

interface BucketRow {
  id: string;
  label: string;
  farads: number;
  volts: number;
}

/** One bucket: an open-topped box `width` wide, filled to `level` (both in drawing units), standing on `base`. */
function Bucket({ cx, base, width, tall, level }: { cx: number; base: number; width: number; tall: number; level: number }) {
  const left = cx - width / 2;
  return (
    <g>
      {level > 0 && <rect x={left} y={base - level} width={width} height={level} fill={WATER} />}
      <path d={`M ${left} ${base - tall} V ${base} H ${left + width} V ${base - tall}`} fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
    </g>
  );
}

/**
 * A capacitor pictured as a bucket: how wide it is stands for capacitance,
 * how high the water stands for voltage, and the amount of water is the charge.
 *
 * Config:
 *   farads       capacitance in microfarads: one number, or a list to step through with a slider
 *   volts        voltage: one number, or a list to step through
 *   startFarads, startVolts   where the sliders start (default: first in each list)
 *   hide         true shows "?" in place of the charge, and leaves out the sum
 *   compare      [{ id, label, farads, volts }] two or three fixed buckets side by side instead
 *
 * Events: `slide`, `cv-<microfarads>-<volts>`, `charge-<microcoulombs>`.
 */
export function BucketFigure({ config, interactive, onEvent }: FigureProps) {
  const faradList = choices(config?.farads, 100);
  const voltList = choices(config?.volts, 6);
  const hide = config?.hide === true;
  const compare = Array.isArray(config?.compare) ? (config?.compare as BucketRow[]) : null;
  const [farads, setFarads] = useState(() => startOf(faradList, config?.startFarads));
  const [volts, setVolts] = useState(() => startOf(voltList, config?.startVolts));

  if (compare) {
    const maxF = Math.max(...compare.map((r) => r.farads));
    const maxV = Math.max(...compare.map((r) => r.volts), 1);
    const column = 400 / compare.length;
    const widest = column - 44;
    return (
      <div className="mx-auto mb-3 w-full max-w-md">
        <svg
          viewBox="0 0 400 210"
          className="mx-auto block w-full"
          role="img"
          aria-label={`${compare.length} buckets. ${compare.map((r) => `${r.label}: ${formatFarads(r.farads)} wide, filled to ${plain(r.volts)} volts, holding ${hide ? 'an unknown charge' : formatCharge(charge(r.farads, r.volts))}`).join('. ')}.`}
        >
          {compare.map((r, i) => {
            const cx = column * (i + 0.5);
            return (
              <g key={r.id}>
                <Bucket cx={cx} base={140} width={Math.max(22, (widest * r.farads) / maxF)} tall={120} level={(108 * r.volts) / maxV} />
                <text x={cx} y={160} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>{r.label}</text>
                <text x={cx} y={177} textAnchor="middle" fontSize={12} fill={INK}>{`${formatFarads(r.farads)}, ${plain(r.volts)} V`}</text>
                <text x={cx} y={196} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>{hide ? '?' : formatCharge(charge(r.farads, r.volts))}</text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  const maxF = Math.max(...faradList);
  const maxV = Math.max(...voltList);
  const width = Math.max(26, (220 * farads) / maxF);
  const level = (120 * volts) / maxV;
  const q = charge(farads, volts);
  const cx = 180;

  function change(f: number, v: number) {
    setFarads(f);
    setVolts(v);
    onEvent?.('slide');
    onEvent?.(`cv-${eventNumber(f)}-${eventNumber(v)}`);
    onEvent?.(`charge-${eventNumber(charge(f, v))}`);
  }

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 200" className="mx-auto block w-full" role="img" aria-label={`A bucket ${formatFarads(farads)} wide, filled to ${plain(volts)} volts. It holds ${hide ? 'an unknown charge' : formatCharge(q)}.`}>
        <Bucket cx={cx} base={160} width={width} tall={135} level={level} />
        {/* The water level, read off at the side. */}
        <line x1={cx + width / 2 + 5} y1={160 - level} x2={cx + width / 2 + 17} y2={160 - level} stroke={INK} strokeWidth={1.5} />
        <text x={cx + width / 2 + 22} y={164 - level} fontSize={13} fontWeight={700} fill={INK}>{`${plain(volts)} V`}</text>
        {/* The width, marked underneath. */}
        <line x1={cx - width / 2} y1={172} x2={cx + width / 2} y2={172} stroke={INK} strokeWidth={1.5} />
        <line x1={cx - width / 2} y1={167} x2={cx - width / 2} y2={177} stroke={INK} strokeWidth={1.5} />
        <line x1={cx + width / 2} y1={167} x2={cx + width / 2} y2={177} stroke={INK} strokeWidth={1.5} />
        <text x={cx} y={192} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>{formatFarads(farads)}</text>
      </svg>
      <p className="mt-0 mb-0 text-center text-sm" role="status">
        {hide ? 'Charge: ?' : `Charge: ${formatFarads(farads)} × ${plain(volts)} V = ${formatCharge(q)}`}
      </p>
      {interactive && (faradList.length > 1 || voltList.length > 1) && (
        <div className="mt-2 flex flex-col gap-2">
          {faradList.length > 1 && <Steps label="Capacitance (width)" values={faradList} value={farads} show={formatFarads} onChange={(f) => change(f, volts)} />}
          {voltList.length > 1 && <Steps label="Voltage (water level)" values={voltList} value={volts} show={(v) => `${plain(v)} V`} onChange={(v) => change(farads, v)} />}
        </div>
      )}
    </div>
  );
}

// ---------- CapSum: capacitors in parallel and in series ----------

/** A capacitor symbol across a vertical wire: two flat plates with a gap, centered on (x, y). */
function PlatesAcross({ x, y, top, bottom, wide = 28, gap = 12 }: { x: number; y: number; top: number; bottom: number; wide?: number; gap?: number }) {
  return (
    <g stroke={INK} strokeLinecap="round">
      <line x1={x} y1={top} x2={x} y2={y - gap / 2} strokeWidth={2} />
      <line x1={x} y1={y + gap / 2} x2={x} y2={bottom} strokeWidth={2} />
      <line x1={x - wide / 2} y1={y - gap / 2} x2={x + wide / 2} y2={y - gap / 2} strokeWidth={4} />
      <line x1={x - wide / 2} y1={y + gap / 2} x2={x + wide / 2} y2={y + gap / 2} strokeWidth={4} />
    </g>
  );
}

/**
 * Two or three capacitors joined side by side (parallel) or end to end (series), with the total.
 * Beside them, one capacitor that would do the same job: bigger plates for parallel, a wider gap for series.
 *
 * Config:
 *   values    [microfarads…] two or three capacitors
 *   mode      'parallel' (default) or 'series'
 *   fixed     true locks the mode (no switch)
 *   sliders   true gives each capacitor a slider that steps through `choices`
 *   choices   [microfarads…] the values the sliders offer
 *   hide      true shows "? µF" for the total, and leaves out the sum and the matching single capacitor
 *
 * Events: `mode-series`, `mode-parallel`, `slide`, `total-<microfarads>`.
 */
export function CapSumFigure({ config, interactive, onEvent }: FigureProps) {
  const options = Array.isArray(config?.choices) ? (config?.choices as number[]) : [];
  const hide = config?.hide === true;
  const canSwitch = interactive && config?.fixed !== true;
  const canSlide = interactive && config?.sliders === true && options.length > 1;
  const [mode, setMode] = useState<CapMode>(config?.mode === 'series' ? 'series' : 'parallel');
  const [values, setValues] = useState<number[]>(() => (Array.isArray(config?.values) ? (config?.values as number[]) : [10, 22]));

  const n = values.length;
  const total = capTotal(mode, values);
  const totalText = hide ? '? µF' : formatFarads(total);
  const xs = n === 2 ? [100, 200] : [70, 150, 230];

  function choose(m: CapMode) {
    setMode(m);
    onEvent?.(`mode-${m}`);
    onEvent?.(`total-${eventNumber(capTotal(m, values))}`);
  }

  function step(i: number, v: number) {
    const next = values.map((old, j) => (j === i ? v : old));
    setValues(next);
    onEvent?.('slide');
    onEvent?.(`total-${eventNumber(capTotal(mode, next))}`);
  }

  let working: string;
  if (hide) working = 'Total: ? µF';
  else if (mode === 'parallel') working = `${values.map(formatFarads).join(' + ')} = ${formatFarads(total)}. Side by side, they add up.`;
  else {
    const sum = n === 2 ? `(${plain(values[0])} × ${plain(values[1])}) ÷ (${plain(values[0])} + ${plain(values[1])})` : `1 ÷ (${values.map((v) => `1/${plain(v)}`).join(' + ')})`;
    working = `${sum} = ${formatFarads(total)}. End to end, the total is less than the smallest (${formatFarads(Math.min(...values))}).`;
  }

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {canSwitch && (
        <div className="mb-1 flex justify-center">
          <div className="inline-flex overflow-hidden rounded-full border border-mist text-sm font-medium" role="radiogroup" aria-label="How the capacitors are joined">
            {(['parallel', 'series'] as const).map((m) => (
              <button key={m} role="radio" aria-checked={mode === m} className={`px-3.5 py-1.5 ${mode === m ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => choose(m)}>
                {m === 'series' ? 'End to end (series)' : 'Side by side (parallel)'}
              </button>
            ))}
          </div>
        </div>
      )}
      <svg
        viewBox="0 0 400 180"
        className="mx-auto block w-full"
        role="img"
        aria-label={`${n} capacitors joined ${mode === 'series' ? 'end to end, in series' : 'side by side, in parallel'}: ${values.map(formatFarads).join(', ')}. Total: ${hide ? 'unknown' : formatFarads(total)}.${hide ? '' : mode === 'series' ? ' Together they act like one capacitor with a wider gap.' : ' Together they act like one capacitor with bigger plates.'}`}
      >
        {mode === 'parallel' ? (
          <g>
            <line x1={34} y1={50} x2={xs[n - 1]} y2={50} stroke={INK} strokeWidth={2} strokeLinecap="round" />
            <line x1={34} y1={140} x2={xs[n - 1]} y2={140} stroke={INK} strokeWidth={2} strokeLinecap="round" />
            {values.map((v, i) => (
              <g key={i}>
                <PlatesAcross x={xs[i]} y={95} top={50} bottom={140} />
                <circle cx={xs[i]} cy={50} r={3} fill={INK} />
                <circle cx={xs[i]} cy={140} r={3} fill={INK} />
                <text x={xs[i]} y={34} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>{formatFarads(v)}</text>
              </g>
            ))}
            <circle cx={30} cy={50} r={4} fill="none" stroke={INK} strokeWidth={2} />
            <circle cx={30} cy={140} r={4} fill="none" stroke={INK} strokeWidth={2} />
          </g>
        ) : (
          <g>
            {/* One line with each capacitor turned on its side: plates upright, gap along the wire. */}
            {[30, ...xs.map((x) => x + 6)].map((from, i) => (
              <line key={i} x1={from + (i === 0 ? 4 : 0)} y1={95} x2={i < n ? xs[i] - 6 : 256} y2={95} stroke={INK} strokeWidth={2} strokeLinecap="round" />
            ))}
            {values.map((v, i) => (
              <g key={i}>
                <line x1={xs[i] - 6} y1={81} x2={xs[i] - 6} y2={109} stroke={INK} strokeWidth={4} strokeLinecap="round" />
                <line x1={xs[i] + 6} y1={81} x2={xs[i] + 6} y2={109} stroke={INK} strokeWidth={4} strokeLinecap="round" />
                <text x={xs[i]} y={66} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>{formatFarads(v)}</text>
              </g>
            ))}
            <circle cx={30} cy={95} r={4} fill="none" stroke={INK} strokeWidth={2} />
            <circle cx={260} cy={95} r={4} fill="none" stroke={INK} strokeWidth={2} />
          </g>
        )}

        {/* The single capacitor that would do the same job. */}
        <text x={282} y={101} textAnchor="middle" fontSize={20} fontWeight={700} fill={INK}>=</text>
        <text x={340} y={34} textAnchor="middle" fontSize={14} fontWeight={700} fill={BLUE}>{totalText}</text>
        {hide ? (
          <PlatesAcross x={340} y={95} top={50} bottom={140} />
        ) : mode === 'parallel' ? (
          <PlatesAcross x={340} y={95} top={50} bottom={140} wide={84} />
        ) : (
          <PlatesAcross x={340} y={95} top={50} bottom={140} gap={44} />
        )}
        {!hide && <text x={340} y={164} textAnchor="middle" fontSize={12} fill={INK}>{mode === 'parallel' ? 'like bigger plates' : 'like a wider gap'}</text>}
      </svg>
      <p className="mt-0 mb-0 text-center text-sm" role="status">{working}</p>
      {canSlide && (
        <div className="mt-2 flex flex-col gap-2">
          {values.map((v, i) => (
            <Steps key={i} label={`Capacitor ${i + 1}`} values={options} value={v} show={formatFarads} onChange={(next) => step(i, next)} />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Ripple: a capacitor smoothing a bumpy supply ----------

const DEFAULT_CAPS = [0, 100, 470, 1000, 4700];

/**
 * A scope-style trace of a bumpy supply feeding a load, with a capacitor across the load.
 * The faint line is the supply on its own; the bold line is what the load gets.
 * The capacitor holds the voltage up between humps, drooping as the load drains it.
 *
 * Config:
 *   peak      top of each hump in volts (default 12)
 *   period    milliseconds from one hump to the next (default 10)
 *   load      the load in ohms (default 100)
 *   caps      [microfarads…] the sizes the slider steps through; 0 means no capacitor
 *   startCap  where the slider starts (default: first in the list)
 *   hide      true leaves out the lowest voltage and the ripple
 *   still     true shows no slider
 *
 * Events: `slide`, `cap-<microfarads>`, `ripple-<volts>`, and `smooth` when the ripple is under a tenth of the peak.
 */
export function RippleFigure({ config, interactive, onEvent }: FigureProps) {
  const peak = typeof config?.peak === 'number' ? config.peak : 12;
  const period = typeof config?.period === 'number' ? config.period : 10;
  const load = typeof config?.load === 'number' ? config.load : 100;
  const caps = Array.isArray(config?.caps) ? (config?.caps as number[]) : DEFAULT_CAPS;
  const hide = config?.hide === true;
  const [cap, setCap] = useState(() => startOf(caps, config?.startCap));

  const { lowest, ripple, smooth } = rippleOf(peak, period, load, cap);
  const capName = (c: number) => (c === 0 ? 'none' : formatFarads(c));

  // Plot three settled humps: run four and leave out the first, where the capacitor is still filling.
  const per = 100;
  const shown = 3;
  const trace = smoothedTrace(peak, period, load, cap, shown + 1, per).slice(per);
  const left = 44;
  const right = 392;
  const floor = 160;
  const top = 30;
  const px = (i: number) => left + ((right - left) * i) / (shown * per);
  const py = (v: number) => floor - ((floor - top) * v) / peak;
  const raw = trace.map((_, i) => `${px(i).toFixed(1)},${py(supplyAt(peak, period, (i * period) / per)).toFixed(1)}`).join(' ');
  const held = trace.map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ');

  function change(c: number) {
    setCap(c);
    const next = rippleOf(peak, period, load, c);
    onEvent?.('slide');
    onEvent?.(`cap-${eventNumber(c)}`);
    onEvent?.(`ripple-${eventNumber(next.ripple)}`);
    if (next.smooth) onEvent?.('smooth');
  }

  let status: string;
  if (hide) status = cap === 0 ? 'No capacitor.' : `Capacitor: ${formatFarads(cap)}.`;
  else if (cap === 0) status = `No capacitor: the voltage falls to 0 V between humps. Ripple: ${plain(peak)} V.`;
  else status = `Lowest: ${plain(lowest)} V. Ripple: ${plain(peak)} − ${plain(lowest)} = ${plain(ripple)} V.${smooth ? ' Nearly flat.' : ''}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg
        viewBox="0 0 400 190"
        className="mx-auto block w-full"
        role="img"
        aria-label={`A graph of voltage over time. The bumpy supply rises to ${plain(peak)} volts and falls to zero, over and over. ${cap === 0 ? 'With no capacitor, the load gets the same bumps.' : `With a ${formatFarads(cap)} capacitor, the load's voltage stays up between humps${hide ? '' : `, falling only to ${plain(lowest)} volts`}.`}`}
      >
        <line x1={left} y1={top - 12} x2={left} y2={floor} stroke={INK} strokeWidth={1.5} />
        <line x1={left} y1={floor} x2={right} y2={floor} stroke={INK} strokeWidth={1.5} />
        <line x1={left} y1={top} x2={right} y2={top} stroke={INK} strokeWidth={1} strokeDasharray="2 5" opacity={0.5} />
        <text x={left - 6} y={top + 4} textAnchor="end" fontSize={12} fill={INK}>{`${plain(peak)} V`}</text>
        <text x={left - 6} y={floor + 4} textAnchor="end" fontSize={12} fill={INK}>0 V</text>
        <text x={right} y={floor + 18} textAnchor="end" fontSize={12} fill={INK}>time →</text>
        <polyline points={raw} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.35} />
        {cap > 0 && !hide && <line x1={left} y1={py(lowest)} x2={right} y2={py(lowest)} stroke={RED} strokeWidth={1.5} strokeDasharray="6 4" />}
        <polyline points={held} fill="none" stroke={BLUE} strokeWidth={3} strokeLinejoin="round" />
      </svg>
      <p className="mt-0 mb-1 text-center text-xs text-ink-soft">Faint line: the bumpy supply. Bold line: what the load gets.</p>
      <p className="mt-0 mb-0 text-center text-sm" role="status">{status}</p>
      {interactive && config?.still !== true && caps.length > 1 && (
        <div className="mt-2">
          <Steps label="Capacitor" values={caps} value={cap} show={capName} onChange={change} />
        </div>
      )}
    </div>
  );
}
