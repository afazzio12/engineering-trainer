import { useEffect, useReducer, useRef, useState } from 'react';
import type { SceneEvent } from './LoopScene';
import { formatOhms } from '../sim/bands';
import { labelVolts } from '../sim/loop';
import { formatSeconds, formatSmallAmps, niceStep } from '../sim/rc';
import { eventNumber } from '../sim/power';
import {
  COIL_WIRE_OHMS,
  coilMilliamps,
  coilSetup,
  coilTau,
  cutoffHz,
  filterEventNumber,
  filterGain,
  filterSetup,
  finalMilliamps,
  formatHz,
  formatMicrofarads,
  formatMillihenries,
  formatReactance,
  gainPercent,
  opposition,
  partMilliamps,
  reactanceSetup,
  within10,
  type FilterType,
  type PartValues,
  type ReactPart,
} from '../sim/filters';

const INK = 'var(--fig-ink)';
const WIRE = 'var(--fig-wire)';
const FACE = 'var(--fig-face)';
const PART = 'var(--fig-part)';
const WATER = 'var(--fig-water)';
const BLUE = 'var(--fig-blue)';
const RED = 'var(--fig-red)';
const AMBER = '#f59e0b';
const AMBER_TEXT = 'var(--fig-amber-text)';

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
function Choice({ chosen, onClick, disabled = false, children }: { chosen: boolean; onClick: () => void; disabled?: boolean; children: string }) {
  return (
    <button type="button" aria-pressed={chosen} disabled={disabled} onClick={onClick} className={`rounded-full border px-4 py-2 text-sm font-medium disabled:opacity-40 ${chosen ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card text-ink'}`}>
      {children}
    </button>
  );
}

/** A line through a function's values, as an SVG path. */
function tracePath(from: number, to: number, x: (t: number) => number, y: (t: number) => number, samples = 80): string {
  if (to <= from) return '';
  let d = '';
  for (let i = 0; i <= samples; i++) {
    const t = from + ((to - from) * i) / samples;
    d += `${i === 0 ? 'M' : 'L'}${x(t).toFixed(1)} ${y(t).toFixed(1)}`;
  }
  return d;
}

// ---------- Symbols ----------

type Shape = ReactPart | 'wire';

/** One part drawn along a horizontal line from 0 to `length`, in the same style as the circuit diagrams. */
function PartShape({ kind, length }: { kind: Shape; length: number }) {
  const c = length / 2;
  const sw = 2.5;
  const line = (x1: number, y1: number, x2: number, y2: number, width = sw) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={width} strokeLinecap="round" />;
  const leads = (gap: number) => (
    <>
      {line(0, 0, c - gap, 0)}
      {line(c + gap, 0, length, 0)}
    </>
  );
  if (kind === 'wire') return line(0, 0, length, 0);
  if (kind === 'resistor')
    return (
      <>
        {leads(20)}
        <path d={`M${c - 20} 0 L${c - 16} -8 L${c - 8} 8 L${c} -8 L${c + 8} 8 L${c + 16} -8 L${c + 20} 0`} fill="none" stroke={INK} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" />
      </>
    );
  if (kind === 'capacitor')
    return (
      <>
        {leads(5)}
        {line(c - 5, -14, c - 5, 14, sw * 1.15)}
        {line(c + 5, -14, c + 5, 14, sw * 1.15)}
      </>
    );
  // inductor: four loops of a coil
  return (
    <>
      {leads(20)}
      <path d={`M${c - 20} 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0`} fill="none" stroke={INK} strokeWidth={sw} strokeLinecap="round" />
    </>
  );
}

/** An AC source: a circle with one cycle of a wave inside. */
function AcSource({ cx, cy, r = 18 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={FACE} stroke={INK} strokeWidth={2.5} />
      <path d={`M${cx - 10} ${cy} q5 -11 10 0 t10 0`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

/** An ammeter: a circle with an A in it. */
function Ammeter({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={13} fill={FACE} stroke={INK} strokeWidth={2.5} />
      <text x={cx} y={cy + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
        A
      </text>
    </g>
  );
}

const PART_NAME: Record<ReactPart, string> = { capacitor: 'capacitor', inductor: 'inductor', resistor: 'resistor' };

function valueText(part: ReactPart, v: PartValues): string {
  return part === 'capacitor' ? formatMicrofarads(v.microfarads) : part === 'inductor' ? formatMillihenries(v.millihenries) : formatOhms(v.ohms);
}

// ---------- Reactance: one part on AC, with a frequency slider ----------

/** A short sentence about what a part does at this frequency, for the status line. */
function partNote(part: ReactPart, hz: number): string {
  if (part === 'capacitor') return hz === 0 ? 'On DC the gap between the plates lets no steady current through.' : 'The faster the wiggle, the less the capacitor holds it back.';
  if (part === 'inductor') return hz === 0 ? `On DC the coil is just wire: only its own ${COIL_WIRE_OHMS} Ω holds the current back.` : 'The faster the wiggle, the more the coil holds it back.';
  return 'A resistor holds the current back the same at every frequency.';
}

/**
 * An AC source of fixed voltage feeding one part through an ammeter, with a frequency slider.
 * Shows the part's opposition (reactance) and the current, with a bar for the current.
 * With part: compare, two or three parts stand side by side on the same source and slider.
 *
 * Model: Xc = 1 ÷ (2π f C), XL = 2π f L, R fixed. A capacitor on DC is open (no current).
 * An inductor's own wire is COIL_WIRE_OHMS (10 Ω), so its current is V ÷ √(XL² + 10²): on DC that is V ÷ 10 Ω.
 *
 * Config:
 *   part          capacitor | inductor | resistor | compare (default capacitor)
 *   parts         with compare: two or three of capacitor, inductor, resistor, in the order drawn
 *   microfarads   the capacitor's value, when one is shown
 *   millihenries  the inductor's value, when one is shown
 *   ohms          the resistor's value, when one is shown
 *   volts         the AC source's voltage (default 5)
 *   freqs         the slider's frequencies in hertz, lowest first; 0 means DC
 *   startFreq     where the slider starts (default the first)
 *   hide          true hides every readout; or a list: ohms, current (the bar still shows)
 *   still         true: no slider
 *   expect        [{ at: hz, ohms?, milliamps?, part? }] (part needed with compare; ohms: open for a capacitor on DC)
 *
 * Events: `slide`, `freq-<hz>`, `dc` when moved to 0 Hz, then (not with compare)
 * `more-current`, `less-current` or `same-current` against the previous position.
 */
export function ReactanceFigure({ config, interactive, onEvent }: FigureProps) {
  const setup = reactanceSetup(config ?? {});
  const { parts, values, volts, freqs, hidden } = setup;
  const compare = setup.mode === 'compare';
  const still = config?.still === true;
  const [hz, setHz] = useState(setup.start);
  const showOhms = !hidden.has('ohms');
  const showCurrent = !hidden.has('current');
  const mA = (part: ReactPart, f: number) => partMilliamps(part, f, values, volts);
  const top = Math.max(1e-9, ...parts.flatMap((p) => freqs.map((f) => mA(p, f))));

  function slide(next: number) {
    const before = hz;
    setHz(next);
    onEvent?.('slide');
    onEvent?.(`freq-${eventNumber(next)}`);
    if (next === 0) onEvent?.('dc');
    if (!compare) {
      const a = mA(parts[0], before);
      const b = mA(parts[0], next);
      onEvent?.(b > a * (1 + 1e-9) + 1e-12 ? 'more-current' : b < a * (1 - 1e-9) - 1e-12 ? 'less-current' : 'same-current');
    }
  }

  const sourceText = hz <= 0 ? `${labelVolts(volts)} steady` : `${labelVolts(volts)} AC`;
  const label = compare
    ? `A ${labelVolts(volts)} AC source at ${formatHz(hz)} feeding, in turn, ${parts.map((p) => `a ${valueText(p, values)} ${PART_NAME[p]}`).join(', ')}.${parts.map((p) => ` ${PART_NAME[p]}: ${showOhms ? `${formatReactance(opposition(p, hz, values))}, ` : ''}${showCurrent ? formatSmallAmps(mA(p, hz) / 1000) : ''}.`).join('')}`
    : `A ${labelVolts(volts)} AC source at ${formatHz(hz)}, an ammeter and a ${valueText(parts[0], values)} ${PART_NAME[parts[0]]} in a loop.`;

  let drawing;
  if (!compare) {
    const part = parts[0];
    const now = mA(part, hz);
    const bar = now <= 0 ? 0 : Math.max(2, (180 * now) / top);
    drawing = (
      <svg viewBox="0 0 400 150" className="mx-auto block w-full" role="img" aria-label={label}>
        <g fill="none" stroke={WIRE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="M50 57 V30 H147" />
          <path d="M173 30 H350 V35" />
          <path d="M350 125 H50 V93" />
        </g>
        <AcSource cx={50} cy={75} />
        <text x={76} y={72} fontSize={12} fontWeight={700} fill={INK}>
          {sourceText}
        </text>
        <text x={76} y={87} fontSize={12} fill={INK}>
          {formatHz(hz)}
        </text>
        <Ammeter cx={160} cy={30} />
        <g transform="translate(350 35) rotate(90)">
          <PartShape kind={part} length={90} />
        </g>
        <text x={330} y={76} textAnchor="end" fontSize={12} fill={INK}>
          {PART_NAME[part]}
        </text>
        <text x={330} y={91} textAnchor="end" fontSize={12} fontWeight={700} fill={INK}>
          {valueText(part, values)}
        </text>
        {/* How much current: a bar that grows and shrinks. */}
        <text x={120} y={101} fontSize={11} fill={INK}>
          current
        </text>
        <rect x={120} y={106} width={180} height={10} rx={3} fill={PART} stroke={INK} strokeWidth={1} />
        {bar > 0 && <rect x={120} y={106} width={bar} height={10} rx={3} fill={AMBER} />}
      </svg>
    );
  } else {
    const col = 400 / parts.length;
    drawing = (
      <svg viewBox="0 0 400 186" className="mx-auto block w-full" role="img" aria-label={label}>
        <g transform="translate(20 22)">
          <AcSource cx={0} cy={0} r={14} />
        </g>
        <text x={42} y={26} fontSize={12} fontWeight={700} fill={INK}>
          {hz <= 0 ? `${sourceText} (DC), the same for each part` : `${sourceText} at ${formatHz(hz)}, the same for each part`}
        </text>
        {parts.map((p, i) => {
          const cx = col * i + col / 2;
          const now = mA(p, hz);
          const h = now <= 0 ? 0 : Math.max(2, (62 * now) / top);
          return (
            <g key={p}>
              <text x={cx} y={58} textAnchor="middle" fontSize={12} fill={INK}>
                {PART_NAME[p]}
              </text>
              <text x={cx} y={73} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
                {valueText(p, values)}
              </text>
              <g transform={`translate(${cx - 40} 96)`}>
                <PartShape kind={p} length={80} />
              </g>
              <rect x={cx - 14} y={182 - 62} width={28} height={62} rx={3} fill={PART} stroke={INK} strokeWidth={1} />
              {h > 0 && <rect x={cx - 14} y={182 - h} width={28} height={h} rx={3} fill={AMBER} />}
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {drawing}
      {(showOhms || showCurrent) && (
        <div className="mt-1 mb-1 text-center text-sm tabular-nums">
          {compare ? (
            <p className="m-0 flex flex-wrap justify-center gap-x-4">
              {parts.map((p) => (
                <span key={p}>
                  <span className="capitalize">{PART_NAME[p]}</span>: {showOhms && <strong>{formatReactance(opposition(p, hz, values))}</strong>}
                  {showOhms && showCurrent && ', '}
                  {showCurrent && <strong>{formatSmallAmps(mA(p, hz) / 1000)}</strong>}
                </span>
              ))}
            </p>
          ) : (
            <>
              <p className="m-0 flex flex-wrap justify-center gap-x-4">
                {showOhms && (
                  <span>
                    Opposition: <strong>{formatReactance(opposition(parts[0], hz, values))}</strong>
                  </span>
                )}
                {showCurrent && (
                  <span>
                    Current: <strong>{formatSmallAmps(mA(parts[0], hz) / 1000)}</strong>
                  </span>
                )}
              </p>
              <p className="m-0 mt-0.5" role="status">
                {partNote(parts[0], hz)}
              </p>
            </>
          )}
        </div>
      )}
      {interactive && !still && freqs.length > 1 && (
        <div className="mt-2 flex flex-col items-center">
          <Steps label="Frequency" values={freqs} value={hz} show={formatHz} onChange={slide} />
        </div>
      )}
    </div>
  );
}

// ---------- Coil: current against time after the switch closes ----------

/** How long, in real seconds, a switch-on or switch-off takes to play across the graph. */
const PLAY_SECONDS = 2.5;

type CoilMode = 'idle' | 'on' | 'off';

interface CoilSim {
  mode: CoilMode;
  /** 0 to 1: how far across the graph the trace has got. */
  progress: number;
  /** Each row's current, in mA, at the moment the switch last moved. */
  from: [number, number];
  /** The paddle wheel's angle, in degrees. */
  angle: number;
}

interface Row {
  kind: 'coil' | 'wire';
  tau: number;
}

/** A heavy paddle wheel in a pipe: slow to start turning and slow to stop. */
function Wheel({ angle, speed }: { angle: number; speed: number }) {
  const paddles = [0, 60, 120, 180, 240, 300];
  return (
    <svg viewBox="0 0 400 96" className="mx-auto mt-1 block w-full" role="img" aria-label={`The water picture: a heavy paddle wheel in a pipe, ${speed < 0.02 ? 'standing still' : speed > 0.95 ? 'turning at full speed' : 'turning slowly'}.`}>
      <rect x={16} y={12} width={368} height={58} fill={WATER} opacity={0.45} />
      <path d="M16 12 H384 M16 70 H384" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <g transform={`rotate(${angle.toFixed(1)} 200 41)`}>
        <circle cx={200} cy={41} r={25} fill="none" stroke={INK} strokeWidth={5} />
        {paddles.map((a) => (
          <line key={a} x1={200} y1={41} x2={200 + 25 * Math.cos((a * Math.PI) / 180)} y2={41 + 25 * Math.sin((a * Math.PI) / 180)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        ))}
        <circle cx={200} cy={41} r={6} fill={RED} stroke={INK} strokeWidth={2} />
      </g>
      {speed > 0.02 && <path d="M64 41 H124 M114 33 L124 41 L114 49" fill="none" stroke={BLUE} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.3 + 0.7 * speed} />}
      <text x={200} y={88} textAnchor="middle" fontSize={11} fill={INK}>
        A heavy paddle wheel: hard to get turning, hard to stop.
      </text>
    </svg>
  );
}

/**
 * A battery, a switch, a resistor and a coil (or a plain wire in its place) in a loop,
 * with a graph of the current against time once the switch closes.
 * With a coil the current ramps up along I = V ÷ R × (1 − e^(−t·R/L)); without one it jumps straight up.
 * The graph's time axis is five time constants (L ÷ R) long and plays in about 2.5 seconds.
 *
 * Config:
 *   volts         the battery voltage
 *   ohms          the resistor
 *   millihenries  the coil (needed whenever a coil is drawn)
 *   part          coil | wire: what sits beside the resistor (default coil; not with compare)
 *   compare       true: two rows, "Without the coil" above "With the coil", switched together
 *   wheel         true adds the paddle-wheel picture, turning at a speed that follows the coil's current
 *   switchOff     true adds a diode across the resistor and coil, and a "Switch off" button:
 *                 the coil keeps its current going round through the diode, and it dies away along the mirror curve
 *   hide          true for questions: no numbers on the graph and no readouts
 *   still         true: no buttons; the finished switch-on graph is drawn (with hide, empty axes)
 *   expect        { finalMilliamps, timeConstantMs }
 *
 * Events: `switched-on` and `switched-off` straight from the button, then `settled` (after switching on)
 * or `died-away` (after switching off) once the graph has finished playing, about 2.5 s later.
 */
export function CoilFigure({ config, interactive, onEvent }: FigureProps) {
  const s = coilSetup(config ?? {});
  const hide = config?.hide === true;
  const still = config?.still === true || !interactive;
  const canOff = config?.switchOff === true;
  const showWheel = config?.wheel === true;
  const tau = coilTau(s.ohms, s.millihenries);
  const final = finalMilliamps(s.volts, s.ohms);
  const rows: Row[] = s.compare ? [{ kind: 'wire', tau: 0 }, { kind: 'coil', tau }] : [{ kind: s.part, tau: s.part === 'coil' ? tau : 0 }];
  // Without a coil the graph still needs a time axis: use the coil's, or 5 ms when there is none.
  const span = 5 * (s.part === 'wire' && !s.compare ? 1e-3 : tau);

  const sim = useRef<CoilSim>({ mode: still && !hide ? 'on' : 'idle', progress: still && !hide ? 1 : 0, from: [0, 0], angle: 0 });
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const frame = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      clearTimeout(timer.current);
    },
    [],
  );

  const toward = (mode: CoilMode) => (mode === 'on' ? final : 0);
  const currentOf = (sm: CoilSim, i: number, at = sm.progress) => (sm.mode === 'idle' ? 0 : coilMilliamps(sm.from[i], toward(sm.mode), rows[i].tau, at * span));
  const coilRow = rows.findIndex((r) => r.kind === 'coil');

  const run = () => {
    cancelAnimationFrame(frame.current);
    let last = performance.now();
    const step = (now: number) => {
      const sm = sim.current;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      sm.progress = Math.min(1, sm.progress + dt / PLAY_SECONDS);
      const speed = coilRow < 0 ? 0 : currentOf(sm, coilRow) / final;
      sm.angle = (sm.angle + dt * 360 * speed) % 360;
      redraw();
      // Keep going while the trace is still drawing, or while the wheel is turning.
      if (sm.progress < 1 || (showWheel && speed > 0.001)) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  const flip = (mode: 'on' | 'off') => {
    const sm = sim.current;
    if (canOff && sm.mode === mode) return;
    const from: [number, number] = mode === 'on' && !canOff ? [0, 0] : [currentOf(sm, 0), rows.length > 1 ? currentOf(sm, 1) : 0];
    sim.current = { mode, progress: 0, from, angle: sm.angle };
    onEvent?.(mode === 'on' ? 'switched-on' : 'switched-off');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onEvent?.(mode === 'on' ? 'settled' : 'died-away'), PLAY_SECONDS * 1000);
    run();
    redraw();
  };

  const sm = sim.current;
  const closed = sm.mode === 'on';
  const speed = coilRow < 0 ? 0 : currentOf(sm, coilRow) / final;

  // ----- one row: schematic on the left, graph on the right -----
  const GX = 230;
  const GW = 160;
  const GY = 28;
  const GH = 80;
  const gx = (t: number) => GX + (GW * t) / span;
  const gy = (mA: number) => GY + GH - (GH * 0.85 * mA) / final;
  const tickStep = niceStep(span, 3);
  const xTicks: number[] = [];
  for (let t = 0; t <= span * 1.0001; t += tickStep) xTicks.push(Number(t.toPrecision(10)));

  const traceFor = (i: number) => {
    if (sm.mode === 'idle') return '';
    const end = sm.progress * span;
    if (rows[i].tau <= 0) {
      if (end <= 0) return '';
      return `M${gx(0)} ${gy(sm.from[i])} V${gy(toward(sm.mode)).toFixed(1)} H${gx(end).toFixed(1)}`;
    }
    return tracePath(0, end, gx, (t) => gy(coilMilliamps(sm.from[i], toward(sm.mode), rows[i].tau, t)));
  };

  const rowHeight = 132;
  const drawRow = (row: Row, i: number) => {
    const y0 = i * rowHeight;
    const title = s.compare ? (row.kind === 'coil' ? 'With the coil' : 'Without the coil') : null;
    return (
      <g key={row.kind} transform={`translate(0 ${y0})`}>
        {title && (
          <text x={8} y={13} fontSize={12} fontWeight={700} fill={INK}>
            {title}
          </text>
        )}
        {/* wires */}
        <g fill="none" stroke={WIRE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 66 V30 H58" />
          <path d="M92 30 H170" />
          <path d="M28 78 V118 H170" />
          {row.kind === 'wire' && <path d="M170 74 V118" />}
          {canOff && <path d="M110 30 V60 M110 88 V118" />}
        </g>
        {/* battery */}
        <line x1={14} y1={66} x2={42} y2={66} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <line x1={21} y1={78} x2={35} y2={78} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <text x={46} y={77} fontSize={12} fontWeight={700} fill={INK}>
          {labelVolts(s.volts)}
        </text>
        {/* switch */}
        <line x1={60} y1={30} x2={closed ? 90 : 86} y2={closed ? 30 : 14} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <circle cx={60} cy={30} r={4} fill={FACE} stroke={INK} strokeWidth={2} />
        <circle cx={90} cy={30} r={4} fill={FACE} stroke={INK} strokeWidth={2} />
        {/* diode across the resistor and coil, pointing up: it carries nothing until the switch opens */}
        {canOff && (
          <g>
            <path d="M99 84 L121 84 L110 64 Z" fill={FACE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
            <line x1={99} y1={63} x2={121} y2={63} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
            <line x1={110} y1={60} x2={110} y2={88} stroke={INK} strokeWidth={2.5} />
          </g>
        )}
        {/* resistor above, coil (or plain wire) below */}
        <g transform="translate(170 30) rotate(90)">
          <PartShape kind="resistor" length={44} />
        </g>
        <text x={162} y={57} textAnchor="end" fontSize={11} fill={INK}>
          {formatOhms(s.ohms)}
        </text>
        {row.kind === 'coil' && (
          <>
            <g transform="translate(170 74) rotate(90)">
              <PartShape kind="inductor" length={44} />
            </g>
            <text x={162} y={100} textAnchor="end" fontSize={11} fill={INK}>
              {formatMillihenries(s.millihenries)}
            </text>
          </>
        )}

        {/* graph */}
        <path d={`M${GX} ${GY - 6} V${GY + GH} H${GX + GW + 4}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
        {!hide && (
          <g fontSize={11} fill={INK}>
            <line x1={GX} y1={gy(final)} x2={GX + GW} y2={gy(final)} stroke={INK} strokeWidth={1} strokeDasharray="2 4" opacity={0.5} />
            <text x={GX - 5} y={gy(final) + 4} textAnchor="end">
              {formatSmallAmps(final / 1000)}
            </text>
            <text x={GX - 5} y={GY + GH + 4} textAnchor="end">
              0
            </text>
            {xTicks.map((t) => (
              <g key={t}>
                <line x1={gx(t)} y1={GY + GH} x2={gx(t)} y2={GY + GH + 4} stroke={INK} strokeWidth={1.5} />
                {t > 0 && (
                  <text x={Math.min(gx(t), 380)} y={GY + GH + 16} textAnchor="middle">
                    {formatSeconds(t)}
                  </text>
                )}
              </g>
            ))}
            {row.kind === 'coil' && (
              <>
                <line x1={gx(tau)} y1={GY} x2={gx(tau)} y2={GY + GH} stroke={INK} strokeWidth={1.2} strokeDasharray="4 4" opacity={0.55} />
                <text x={gx(tau) + 3} y={GY - 4} fontSize={11}>
                  L ÷ R
                </text>
              </>
            )}
          </g>
        )}
        {hide && (
          <text x={GX + GW / 2} y={GY + GH + 16} textAnchor="middle" fontSize={11} fill={INK} opacity={0.7}>
            time
          </text>
        )}
        <text x={GX - 5} y={GY - 8} textAnchor="end" fontSize={11} fill={INK} opacity={0.7}>
          current
        </text>
        <path d={traceFor(i)} fill="none" stroke={AMBER} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  };

  const done = sm.progress >= 1;
  let status = '';
  if (sm.mode === 'idle') status = interactive && !still ? 'Press Switch on and watch the current.' : '';
  else if (!done) status = `Current now: ${rows.map((r, i) => `${formatSmallAmps(currentOf(sm, i) / 1000, final / 1000)}${s.compare ? (r.kind === 'coil' ? ' with the coil' : ' without') : ''}`).join(', ')}.`;
  else if (sm.mode === 'on') status = `Settled at ${formatSmallAmps(final / 1000)}: ${labelVolts(s.volts)} ÷ ${formatOhms(s.ohms)}. ${coilRow >= 0 ? 'Once the current is steady, the coil is just wire.' : ''}`.trim();
  else status = coilRow >= 0 ? 'The coil kept the current going round through the diode, and it died away. With no diode, it would jump the switch gap as a spark.' : 'Without a coil, the current stopped at once.';

  const label = `A ${labelVolts(s.volts)} battery, a switch and a ${formatOhms(s.ohms)} resistor${s.compare ? ', drawn twice: once with a plain wire, once with' : rows[0].kind === 'coil' ? ' and' : ' and a plain wire, with no'} a ${formatMillihenries(s.millihenries)} coil, beside a graph of current against time. The switch is ${closed ? 'closed' : 'open'}.`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox={`0 0 400 ${rowHeight * rows.length - 4}`} className="mx-auto block w-full" role="img" aria-label={label}>
        {rows.map(drawRow)}
      </svg>
      {showWheel && <Wheel angle={sm.angle} speed={speed} />}
      {!hide && coilRow >= 0 && (
        <p className="mt-1 mb-0 text-center text-sm">
          Time constant: {formatMillihenries(s.millihenries)} ÷ {formatOhms(s.ohms)} = <strong>{formatSeconds(tau)}</strong>
        </p>
      )}
      {!hide && status && (
        <p className="mt-1 mb-0 text-center text-sm tabular-nums" role="status">
          {status}
        </p>
      )}
      {interactive && !still && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {canOff ? (
            <>
              <Choice chosen={sm.mode === 'on'} onClick={() => flip('on')}>
                Switch on
              </Choice>
              <Choice chosen={sm.mode === 'off'} disabled={sm.mode === 'idle'} onClick={() => flip('off')}>
                Switch off
              </Choice>
            </>
          ) : (
            <button type="button" className="rounded-full border border-ink bg-ink px-4 py-2 text-sm font-medium text-on-ink" onClick={() => flip('on')}>
              Switch on
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Filter: an RC divider whose output depends on frequency ----------

/** A few cycles of a sine wave, as an SVG path. */
function sinePath(x: number, y: number, width: number, amp: number, cycles = 2): string {
  return tracePath(0, 1, (t) => x + width * t, (t) => y - amp * Math.sin(2 * Math.PI * cycles * t), 60);
}

/**
 * An RC filter: an AC source on the left, a resistor and a capacitor as a divider, and the output
 * taken across the capacitor (low-pass) or across the resistor (high-pass). Small input and output
 * waves sit beside it, and an optional response graph (output % against frequency, log axis) below.
 *
 * Model: fc = 1 ÷ (2π R C). Low-pass |H| = 1 ÷ √(1 + (f/fc)²); high-pass |H| = (f/fc) ÷ √(1 + (f/fc)²).
 * The output is unloaded. The output wave is drawn in step with the input (the real one lags or leads a little).
 *
 * Config:
 *   type          low | high (default low)
 *   swap          true adds a "Swap the resistor and capacitor" button, which turns one type into the other
 *   ohms          the resistor: a number, or a list (a slider) lowest first
 *   microfarads   the capacitor: a number, or a list (a slider) lowest first
 *   freqs         the frequency slider's values in hertz, lowest first, each above 0
 *   startFreq     where the frequency slider starts (default the first); the R and C sliders start on their first value
 *   showGraph     true adds the response graph with a dot at the current frequency
 *   showCutoff    true (with showGraph) marks the cutoff frequency and the 70.7% line on the graph
 *   target        a cutoff to aim for, in hertz (a design task; needs an ohms or microfarads list)
 *   hide          true hides every readout; or a list: percent, cutoff
 *   still         true: no sliders or buttons
 *   expect        { cutoff: hz, points: [{ at: hz, percent }] } for the starting R, C and type
 *
 * Events: `slide`, `freq-<hz>`, `r-<ohms>`, `c-<µF>`, `low-pass`, `high-pass`; then after every change
 * `at-cutoff` when the frequency is within 10% of fc, and `on-target` when fc is within 10% of the target.
 */
export function FilterFigure({ config, interactive, onEvent }: FigureProps) {
  const setup = filterSetup(config ?? {});
  const { freqs, ohmsList, microfaradsList, hidden } = setup;
  const live = interactive && config?.still !== true;
  const canSwap = live && config?.swap === true;
  const showGraph = config?.showGraph === true;
  const showCutoff = config?.showCutoff === true;
  const target = typeof config?.target === 'number' ? config.target : null;
  const showPercent = !hidden.has('percent');
  const showFc = !hidden.has('cutoff');

  const [type, setType] = useState<FilterType>(setup.type);
  const [hz, setHz] = useState(setup.start);
  const [ohms, setOhms] = useState(ohmsList[0]);
  const [uf, setUf] = useState(microfaradsList[0]);
  const fc = cutoffHz(ohms, uf);
  const gain = filterGain(type, hz, fc);
  const percent = gainPercent(type, hz, fc);

  function after(next: { hz: number; ohms: number; uf: number }) {
    const nextFc = cutoffHz(next.ohms, next.uf);
    if (within10(next.hz, nextFc)) onEvent?.('at-cutoff');
    if (target !== null && within10(nextFc, target)) onEvent?.('on-target');
  }
  const state = { hz, ohms, uf };
  function slideFreq(n: number) {
    setHz(n);
    onEvent?.('slide');
    onEvent?.(`freq-${eventNumber(n)}`);
    after({ ...state, hz: n });
  }
  function slideOhms(n: number) {
    setOhms(n);
    onEvent?.('slide');
    onEvent?.(`r-${eventNumber(n)}`);
    after({ ...state, ohms: n });
  }
  function slideUf(n: number) {
    setUf(n);
    onEvent?.('slide');
    onEvent?.(`c-${filterEventNumber(n)}`);
    after({ ...state, uf: n });
  }
  function swap() {
    const next: FilterType = type === 'low' ? 'high' : 'low';
    setType(next);
    onEvent?.(next === 'low' ? 'low-pass' : 'high-pass');
    after(state);
  }

  const series: ReactPart = type === 'low' ? 'resistor' : 'capacitor';
  const shunt: ReactPart = type === 'low' ? 'capacitor' : 'resistor';
  const valueOf = (p: ReactPart) => (p === 'resistor' ? formatOhms(ohms) : formatMicrofarads(uf));
  const across = shunt === 'capacitor' ? 'capacitor' : 'resistor';

  // ----- response graph on a log axis -----
  const GX = 50;
  const GW = 330;
  const GY = 14;
  const GH = 112;
  const lo = 10 ** Math.floor(Math.log10(freqs[0]));
  let hi = 10 ** Math.ceil(Math.log10(freqs[freqs.length - 1]));
  if (hi <= lo) hi = lo * 10;
  const decades = Math.round(Math.log10(hi / lo));
  const gx = (f: number) => GX + (GW * Math.log10(f / lo)) / Math.log10(hi / lo);
  const gy = (g: number) => GY + GH - GH * g;
  const curve = tracePath(Math.log10(lo), Math.log10(hi), (l) => gx(10 ** l), (l) => gy(filterGain(type, 10 ** l, fc)), 120);
  const fcShown = fc >= lo && fc <= hi;
  const decadeTicks = Array.from({ length: decades + 1 }, (_, i) => lo * 10 ** i);

  const label = `A ${type}-pass filter: an AC source feeds a ${valueOf(series)} ${series} in series, with a ${valueOf(shunt)} ${shunt} across the output. The input is at ${formatHz(hz)}.${showPercent ? ` The output is ${percent}% of the input.` : ''}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <p className="mt-0 mb-1 text-center text-sm font-medium">{`${type === 'low' ? 'Low-pass' : 'High-pass'}: the output is taken across the ${across}.`}</p>
      <svg viewBox="0 0 400 140" className="mx-auto block w-full" role="img" aria-label={label}>
        <g fill="none" stroke={WIRE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 57 V30 H90" />
          <path d="M170 30 H286" />
          <path d="M210 30 V35 M210 115 V120" />
          <path d="M40 93 V120 H286" />
        </g>
        <AcSource cx={40} cy={75} />
        <text x={64} y={80} fontSize={12} fontWeight={700} fill={INK}>
          in
        </text>
        <g transform="translate(90 30)">
          <PartShape kind={series} length={80} />
        </g>
        <text x={130} y={14} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
          {valueOf(series)}
        </text>
        <g transform="translate(210 35) rotate(90)">
          <PartShape kind={shunt} length={80} />
        </g>
        <text x={190} y={80} textAnchor="end" fontSize={12} fontWeight={700} fill={INK}>
          {valueOf(shunt)}
        </text>
        {/* output terminals */}
        <circle cx={290} cy={30} r={4} fill={FACE} stroke={INK} strokeWidth={2} />
        <circle cx={290} cy={120} r={4} fill={FACE} stroke={INK} strokeWidth={2} />
        <path d="M290 40 V110 M284 47 L290 40 L296 47 M284 103 L290 110 L296 103" fill="none" stroke={INK} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.6} />
        <text x={280} y={80} textAnchor="end" fontSize={12} fontWeight={700} fill={INK}>
          out
        </text>
        {/* little waves: the input, and the output it becomes */}
        <g>
          <text x={310} y={16} fontSize={11} fill={INK}>
            in
          </text>
          <line x1={310} y1={42} x2={394} y2={42} stroke={INK} strokeWidth={1} opacity={0.25} />
          <path d={sinePath(310, 42, 84, 18)} fill="none" stroke={BLUE} strokeWidth={2.5} strokeLinecap="round" />
          <text x={310} y={80} fontSize={11} fill={INK}>
            out
          </text>
          <line x1={310} y1={106} x2={394} y2={106} stroke={INK} strokeWidth={1} opacity={0.25} />
          <path d={sinePath(310, 106, 84, Math.max(0.3, 18 * gain))} fill="none" stroke={AMBER} strokeWidth={2.5} strokeLinecap="round" />
        </g>
      </svg>

      {showGraph && (
        <svg viewBox="0 0 400 160" className="mx-auto mt-1 block w-full" role="img" aria-label={`A graph of the output, as a percentage of the input, against frequency, with a dot at ${formatHz(hz)}.`}>
          {[0, 0.5, 1].map((g) => (
            <g key={g}>
              <line x1={GX} y1={gy(g)} x2={GX + GW} y2={gy(g)} stroke={INK} strokeWidth={1} opacity={0.12} />
              <text x={GX - 6} y={gy(g) + 4} textAnchor="end" fontSize={11} fill={INK}>
                {`${g * 100}%`}
              </text>
            </g>
          ))}
          {decadeTicks.map((f) => (
            <g key={f}>
              <line x1={gx(f)} y1={GY + GH} x2={gx(f)} y2={GY + GH + 4} stroke={INK} strokeWidth={1.5} />
              <text x={Math.min(Math.max(gx(f), GX + 10), 378)} y={GY + GH + 17} textAnchor="middle" fontSize={11} fill={INK}>
                {formatHz(f)}
              </text>
            </g>
          ))}
          <path d={`M${GX} ${GY - 6} V${GY + GH} H${GX + GW + 4}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
          <text x={GX + GW / 2} y={156} textAnchor="middle" fontSize={11} fill={INK} opacity={0.7}>
            frequency
          </text>
          {showCutoff && (
            <g>
              <line x1={GX} y1={gy(Math.SQRT1_2)} x2={GX + GW} y2={gy(Math.SQRT1_2)} stroke={RED} strokeWidth={1.2} strokeDasharray="5 4" />
              <text x={GX + 4} y={gy(Math.SQRT1_2) - 4} fontSize={11} fill={RED}>
                71%
              </text>
              {fcShown && (
                <>
                  <line x1={gx(fc)} y1={GY} x2={gx(fc)} y2={GY + GH} stroke={RED} strokeWidth={1.2} strokeDasharray="5 4" />
                  <text x={Math.min(gx(fc) + 4, 300)} y={GY + 10} fontSize={11} fontWeight={600} fill={RED}>
                    {`cutoff ${formatHz(fc)}`}
                  </text>
                </>
              )}
            </g>
          )}
          <path d={curve} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={gx(hz)} cy={gy(gain)} r={6} fill={AMBER} stroke={INK} strokeWidth={2} />
        </svg>
      )}

      {(showPercent || showFc || target !== null) && (
        <div className="mt-1 mb-1 text-center text-sm tabular-nums">
          {showPercent && (
            <p className="m-0">
              Output: <strong>{percent}%</strong> of the input at {formatHz(hz)}
            </p>
          )}
          {showFc && (
            <p className="m-0">
              Cutoff: 1 ÷ (2π × {formatOhms(ohms)} × {formatMicrofarads(uf)}) = <strong>{formatHz(fc)}</strong>
            </p>
          )}
          {target !== null && (
            <p className="m-0" role="status">
              {`Aim: a cutoff near ${formatHz(target)}.`}
              {within10(fc, target) && <strong style={{ color: AMBER_TEXT }}> On target!</strong>}
            </p>
          )}
        </div>
      )}

      {live && (
        <div className="mt-2 flex flex-col items-center gap-3">
          {freqs.length > 1 && <Steps label="Frequency" values={freqs} value={hz} show={formatHz} onChange={slideFreq} />}
          {ohmsList.length > 1 && <Steps label="Resistor" values={ohmsList} value={ohms} show={formatOhms} onChange={slideOhms} />}
          {microfaradsList.length > 1 && <Steps label="Capacitor" values={microfaradsList} value={uf} show={formatMicrofarads} onChange={slideUf} />}
          {canSwap && (
            <button type="button" onClick={swap} className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium text-ink">
              Swap the resistor and capacitor
            </button>
          )}
        </div>
      )}
    </div>
  );
}
