import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { SceneEvent } from './LoopScene';
import {
  DIVS_ACROSS,
  DIVS_UP,
  WATCH_SECONDS,
  chargeShift,
  cyclesBetween,
  cyclesOnScreen,
  extremes,
  isOneCycle,
  niceStep,
  periodMs,
  rmsOf,
  scopeSetup,
  screenOf,
  seenFrequency,
  sineAt,
  snapTargets,
  sourceLevel,
  traceOf,
  waveSetup,
  type Current,
  type Shape,
  type Signal,
} from '../sim/waves';
import { eventNumber, plain } from '../sim/power';

const INK = 'var(--fig-ink)';
const BLUE = 'var(--fig-blue)';
const RED = 'var(--fig-red)';
const FACE = 'var(--fig-face)';
const PART_BLUE = 'var(--fig-part-blue)';
const AMBER = '#f59e0b';
const MINUS = '−';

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

/** A row of buttons where exactly one is chosen. */
function Pick<T extends string>({ label, options, value, onPick }: { label: string; options: { id: T; text: string }[]; value: T; onPick: (id: T) => void }) {
  return (
    <div className="flex justify-center">
      <div className="inline-flex flex-wrap justify-center overflow-hidden rounded-full border border-mist text-sm font-medium" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={value === o.id} className={`px-3.5 py-1.5 ${value === o.id ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => onPick(o.id)}>
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "−3", with a true minus sign, for axis labels. */
function signed(n: number, decimals = 2): string {
  return n < 0 ? `${MINUS}${plain(-n, decimals)}` : plain(n, decimals);
}

/** Lets a drawn shape act as a button from the keyboard too. */
function pressKeys(action: () => void) {
  return (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };
}

// ---------- DC and AC: charges in a loop ----------

const LX0 = 50;
const LY0 = 24;
const LX1 = 350;
const LY1 = 134;
const LW = LX1 - LX0;
const LH = LY1 - LY0;
const LOOP = 2 * (LW + LH);
const DOTS = 22;
/** Where the highlighted charge starts: the middle of the bottom wire. */
const HOME = LW + LH + LW / 2;
const MID_Y = (LY0 + LY1) / 2;
/** Seconds of push shown across the little graph. */
const TRACE_SECONDS = 2.5;

/** The point `d` drawing units round the loop, clockwise from the top-left corner. */
function loopPoint(d: number): [number, number] {
  const s = ((d % LOOP) + LOOP) % LOOP;
  if (s < LW) return [LX0 + s, LY0];
  if (s < LW + LH) return [LX1, LY0 + (s - LW)];
  if (s < 2 * LW + LH) return [LX1 - (s - LW - LH), LY1];
  return [LX0, LY1 - (s - 2 * LW - LH)];
}

/**
 * A loop of wire with a source and a lamp, and the charges in the wire drawn as dots.
 * DC: the battery pushes one way, so the dots drift slowly round the loop.
 * AC: the push keeps reversing, so each dot only jiggles back and forth where it is.
 * The lamp is lit either way: energy arrives even though the charges go nowhere.
 * The motion is slowed right down so it can be seen (real AC reverses 50 or 60 times a second).
 *
 * Config:
 *   start      'dc' | 'ac': which kind to show first (default dc)
 *   fixed      true: no DC / AC buttons
 *   highlight  true: one charge is drawn red, with a mark where it started, so you can see how far it gets
 *   trace      false leaves out the little graph of the push against time (shown by default)
 *   hide       true for questions (needs fixed): no "DC" / "AC" words and no status line;
 *              the source symbol, the motion and the graph still show
 *
 * Events: `dc`, `ac` on each tap of a button, then `watched-dc` or `watched-ac` once that kind
 * has been on screen for 4 seconds (from a timer started when it was chosen, or when the picture appeared).
 */
export function AcDcFigure({ config, interactive, onEvent }: FigureProps) {
  const hide = config?.hide === true;
  const highlight = config?.highlight === true;
  const showTrace = config?.trace !== false;
  const canSwitch = interactive && config?.fixed !== true;
  const [state, setState] = useState<{ mode: Current; clock: number; base: number }>({ mode: config?.start === 'ac' ? 'ac' : 'dc', clock: 0, base: 0 });
  const { mode, clock } = state;
  const emit = useRef(onEvent);
  emit.current = onEvent;

  useEffect(() => {
    let id = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setState((s) => ({ ...s, clock: s.clock + dt }));
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!interactive) return;
    const id = window.setTimeout(() => emit.current?.(`watched-${mode}`), WATCH_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, [mode, interactive]);

  function choose(next: Current) {
    onEvent?.(next);
    // Carry on from where the charges are now, so nothing jumps.
    setState((s) => (s.mode === next ? s : { mode: next, clock: 0, base: s.base + chargeShift(s.mode, s.clock) }));
  }

  const shift = state.base + chargeShift(mode, clock);
  const dots = Array.from({ length: DOTS }, (_, i) => loopPoint(HOME + (i * LOOP) / DOTS + shift));
  const [homeX, homeY] = loopPoint(HOME);

  // The little graph of the push.
  const GX = 52;
  const GR = 388;
  const G0 = 226;
  const GA = 26;
  const gx = (t: number) => GX + ((GR - GX) * t) / TRACE_SECONDS;
  const gy = (level: number) => G0 - GA * level;
  const samples = Array.from({ length: 121 }, (_, i) => (i * TRACE_SECONDS) / 120);
  const tracePath = samples.map((t, i) => `${i ? 'L' : 'M'}${gx(t).toFixed(1)} ${gy(sourceLevel(mode, t)).toFixed(1)}`).join(' ');
  const now = clock % TRACE_SECONDS;
  const height = showTrace ? 272 : 172;

  const status =
    mode === 'dc'
      ? `DC: the battery always pushes the same way, so the charges drift slowly round the loop.${highlight ? ' The red one keeps going.' : ''} The lamp lights.`
      : `AC: the push keeps reversing, so each charge only jiggles back and forth.${highlight ? ' The red one never gets far from its mark.' : ''} The lamp still lights: energy arrives without the charges traveling.`;
  const label = `A loop of wire with ${mode === 'dc' ? 'a battery' : 'an AC source'} and a lit lamp. ${hide ? 'Charges in the wire are shown as dots.' : status}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {canSwitch && (
        <div className="mb-1">
          <Pick
            label="Kind of current"
            options={[
              { id: 'dc', text: 'DC' },
              { id: 'ac', text: 'AC' },
            ]}
            value={mode}
            onPick={choose}
          />
        </div>
      )}
      <svg viewBox={`0 0 400 ${height}`} className="mx-auto block w-full" role="img" aria-label={label}>
        {/* The wire, drawn as a tube the charges move along. */}
        <rect x={LX0} y={LY0} width={LW} height={LH} fill="none" stroke={INK} strokeWidth={18} strokeLinejoin="round" />
        <rect x={LX0} y={LY0} width={LW} height={LH} fill="none" stroke={PART_BLUE} strokeWidth={13} strokeLinejoin="round" />
        {dots.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={highlight && i === 0 ? 5 : 3.5} fill={highlight && i === 0 ? RED : BLUE} />
        ))}
        {highlight && (
          <g>
            <line x1={homeX} y1={homeY - 12} x2={homeX} y2={homeY + 12} stroke={RED} strokeWidth={2} strokeDasharray="3 2" />
            <text x={homeX} y={homeY + 26} textAnchor="middle" fontSize={11} fill={RED}>
              start
            </text>
          </g>
        )}

        {/* The source, sitting over the left-hand wire. */}
        <rect x={LX0 - 22} y={MID_Y - 22} width={44} height={44} rx={8} fill={FACE} stroke={INK} strokeWidth={2.5} />
        {mode === 'dc' ? (
          <g stroke={INK} strokeLinecap="round">
            <line x1={LX0} y1={MID_Y - 22} x2={LX0} y2={MID_Y - 6} strokeWidth={2.5} />
            <line x1={LX0} y1={MID_Y + 6} x2={LX0} y2={MID_Y + 22} strokeWidth={2.5} />
            <line x1={LX0 - 14} y1={MID_Y - 6} x2={LX0 + 14} y2={MID_Y - 6} strokeWidth={2.5} />
            <line x1={LX0 - 7} y1={MID_Y + 6} x2={LX0 + 7} y2={MID_Y + 6} strokeWidth={5.5} />
          </g>
        ) : (
          <g>
            <circle cx={LX0} cy={MID_Y} r={15} fill={FACE} stroke={INK} strokeWidth={2.5} />
            <path d={`M${LX0 - 9} ${MID_Y} q4.5 -10 9 0 t9 0`} fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
          </g>
        )}
        {mode === 'dc' && (
          <g fontSize={12} fontWeight={700} fill={INK} textAnchor="middle">
            <text x={LX0 + 15} y={MID_Y - 10}>+</text>
            <text x={LX0 + 15} y={MID_Y + 18}>{MINUS}</text>
          </g>
        )}
        {!hide && (
          <text x={LX0 + 30} y={MID_Y + 4} fontSize={12} fontWeight={700} fill={INK}>
            {mode === 'dc' ? 'DC: battery' : 'AC source'}
          </text>
        )}

        {/* The lamp, lit in both cases. */}
        <circle cx={LX1} cy={MID_Y} r={30} fill={AMBER} opacity={0.3} />
        <circle cx={LX1} cy={MID_Y} r={18} fill={AMBER} fillOpacity={0.85} stroke={INK} strokeWidth={2.5} />
        <path d={`M${LX1 - 12} ${MID_Y - 12} L${LX1 + 12} ${MID_Y + 12} M${LX1 - 12} ${MID_Y + 12} L${LX1 + 12} ${MID_Y - 12}`} stroke={INK} strokeWidth={2} strokeLinecap="round" />
        <text x={LX1 - 36} y={MID_Y + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={INK}>
          lamp
        </text>

        {showTrace && (
          <g>
            <text x={GX} y={186} fontSize={11} fill={INK}>
              {hide ? 'The push against time' : mode === 'dc' ? 'The push against time: steady' : 'The push against time: it keeps reversing'}
            </text>
            <line x1={GX} y1={G0 - GA - 6} x2={GX} y2={G0 + GA + 4} stroke={INK} strokeWidth={1.5} />
            <line x1={GX} y1={G0} x2={GR} y2={G0} stroke={INK} strokeWidth={1.5} />
            <text x={GX - 6} y={G0 + 4} textAnchor="end" fontSize={11} fill={INK}>
              0 V
            </text>
            <text x={GR} y={G0 + GA + 14} textAnchor="end" fontSize={11} fill={INK}>
              time →
            </text>
            <path d={tracePath} fill="none" stroke={BLUE} strokeWidth={2.5} strokeLinejoin="round" />
            <circle cx={gx(now)} cy={gy(sourceLevel(mode, now))} r={4.5} fill={RED} />
          </g>
        )}
      </svg>
      {!hide && (
        <p className="mt-0 mb-0 text-center text-sm" role="status">
          {status}
        </p>
      )}
    </div>
  );
}

// ---------- Wave: amplitude, period, frequency, peak and RMS ----------

type LevelId = 'peak' | 'peakToPeak' | 'rms';
const LEVEL_EVENT: Record<LevelId, string> = { peak: 'level-peak', peakToPeak: 'level-pp', rms: 'level-rms' };
const LEVEL_NAME: Record<LevelId, string> = { peak: 'peak', peakToPeak: 'peak-to-peak', rms: 'RMS' };

/**
 * A sine wave on axes (volts against milliseconds), with what can be read from it.
 *
 * Config:
 *   amplitude       peak volts: one number, or a list for a slider (lowest first; default 5)
 *   startAmplitude  where that slider starts (default: first)
 *   frequency       hertz: one number, or a list for a slider (default 50)
 *   startFrequency  where that slider starts (default: first)
 *   span            milliseconds across the graph (default: two cycles of the slowest wave). It stays
 *                   the same as the frequency slider moves, so a faster wave squeezes more cycles in.
 *   readouts        which lines to show under the graph: any of [amplitude, period, frequency]
 *                   (default all three). The period readout also draws a bracket over one cycle.
 *   mark            true: tap two points on the wave (they snap to peaks and upward zero crossings)
 *                   and the picture says how much time you marked
 *   levels          lines to draw: any of [peak, peakToPeak, rms]. Peak and RMS are flat dashed lines;
 *                   peak-to-peak is an up-and-down arrow from the lowest point to the highest.
 *   tapLevels       true (with two or more levels): the lines start unnamed; tapping one names it
 *   heat            true: a steady DC line at the RMS value, and two lamps below glowing equally:
 *                   the sine and its RMS voltage heat a resistor the same
 *   compare         { amplitude, frequency }: a second, fixed wave on the same axes, in red
 *   labels          [first, second]: names for the two waves when comparing (default "wave 1", "wave 2")
 *   hide            true for questions: no readouts, no level names, no marked times, no RMS figure
 *   expect          { period, frequency, rms, peakToPeak } at the starting settings (ms, Hz, V, V)
 *
 * Events: `slide`, `amp-<volts>`, `freq-<hertz>` on the sliders; with mark, `marked-<ms>` after each
 * second tap and `marked-cycle` when the two marks are exactly one period apart; with tapLevels,
 * `level-peak`, `level-pp` or `level-rms`.
 */
export function WaveFigure({ config, interactive, onEvent }: FigureProps) {
  const setup = waveSetup(config ?? {});
  const hide = config?.hide === true;
  const readouts = hide ? [] : Array.isArray(config?.readouts) ? (config?.readouts as string[]) : ['amplitude', 'period', 'frequency'];
  const levels = Array.isArray(config?.levels) ? (config?.levels as LevelId[]) : [];
  const tapLevels = config?.tapLevels === true && interactive && levels.length > 1;
  const heat = config?.heat === true;
  const compare = config?.compare as { amplitude: number; frequency: number } | undefined;
  const labels = Array.isArray(config?.labels) ? (config?.labels as string[]) : ['wave 1', 'wave 2'];
  const canMark = config?.mark === true && interactive;
  const [amp, setAmp] = useState(setup.amplitude);
  const [freq, setFreq] = useState(setup.frequency);
  const [marks, setMarks] = useState<number[]>([]);
  const [tapped, setTapped] = useState<LevelId | null>(null);

  const span = setup.span;
  const T = periodMs(freq);
  const rms = rmsOf(amp);
  const vmax = Math.max(...setup.amplitudes, compare?.amplitude ?? 0);
  const GX = 52;
  const GR = levels.includes('peakToPeak') ? 336 : 386;
  const MID = 104;
  const HALF = 70;
  const px = (ms: number) => GX + ((GR - GX) * ms) / span;
  const py = (v: number) => MID - (HALF * v) / vmax;
  const wavePath = (peak: number, hz: number) =>
    Array.from({ length: 361 }, (_, i) => (i * span) / 360)
      .map((ms, i) => `${i ? 'L' : 'M'}${px(ms).toFixed(1)} ${py(sineAt(peak, hz, ms)).toFixed(1)}`)
      .join(' ');
  const vStep = niceStep(vmax, 2);
  const vTicks: number[] = [];
  for (let v = -Math.floor(vmax / vStep + 1e-9) * vStep; v <= vmax + 1e-9; v += vStep) vTicks.push(Number(v.toFixed(6)));
  const tStep = niceStep(span, 5);
  const tTicks: number[] = [];
  for (let t = 0; t <= span + 1e-9; t += tStep) tTicks.push(Number(t.toFixed(6)));
  const vText = (v: number) => `${plain(v)} V`;

  function slideAmp(v: number) {
    setAmp(v);
    setMarks([]);
    onEvent?.('slide');
    onEvent?.(`amp-${eventNumber(v)}`);
  }
  function slideFreq(f: number) {
    setFreq(f);
    setMarks([]);
    onEvent?.('slide');
    onEvent?.(`freq-${eventNumber(f)}`);
  }
  function mark(ms: number) {
    if (marks.length === 1) {
      if (Math.abs(marks[0] - ms) < 1e-9) return;
      setMarks([marks[0], ms]);
      onEvent?.(`marked-${eventNumber(Math.abs(marks[0] - ms))}`);
      if (isOneCycle(marks[0], ms, freq)) onEvent?.('marked-cycle');
    } else setMarks([ms]);
  }
  function tapLevel(id: LevelId) {
    setTapped(id);
    onEvent?.(LEVEL_EVENT[id]);
  }

  const showBracket = readouts.includes('period') && !canMark && levels.length === 0 && !compare;
  const named = (id: LevelId) => !hide && (!tapLevels || tapped === id);
  const levelText: Record<LevelId, string> = { peak: `peak: ${vText(amp)}`, peakToPeak: `peak-to-peak: ${vText(2 * amp)}`, rms: `RMS: ${vText(rms)}` };

  // The level lines, each in its own group so it can be tapped. The peak-to-peak arrow stands to the right of the graph.
  const AX = 358;
  const levelShapes: Record<LevelId, { hit: string; body: ReactNode; name: ReactNode }> = {
    peak: {
      hit: `M${GX} ${py(amp)} H${GR}`,
      body: <line x1={GX} y1={py(amp)} x2={GR} y2={py(amp)} stroke={INK} strokeWidth={1.8} strokeDasharray="6 4" />,
      name: (
        <text x={GR - 4} y={py(amp) - 5} textAnchor="end" fontSize={12} fontWeight={700} fill={INK}>
          {levelText.peak}
        </text>
      ),
    },
    rms: {
      hit: `M${GX} ${py(rms)} H${GR}`,
      body: <line x1={GX} y1={py(rms)} x2={GR} y2={py(rms)} stroke={RED} strokeWidth={1.8} strokeDasharray="6 4" />,
      name: (
        <text x={GR - 4} y={py(rms) + 14} textAnchor="end" fontSize={12} fontWeight={700} fill={RED}>
          {levelText.rms}
        </text>
      ),
    },
    peakToPeak: {
      hit: `M${AX} ${py(amp)} V${py(-amp)}`,
      body: (
        <g stroke={BLUE} strokeWidth={2} strokeLinecap="round" fill="none">
          <path d={`M${GR} ${py(amp)} H${AX + 8} M${GR} ${py(-amp)} H${AX + 8}`} strokeWidth={1.2} strokeDasharray="3 3" />
          <line x1={AX} y1={py(amp) + 2} x2={AX} y2={py(-amp) - 2} />
          <path d={`M${AX - 5} ${py(amp) + 8} L${AX} ${py(amp) + 1} L${AX + 5} ${py(amp) + 8} M${AX - 5} ${py(-amp) - 8} L${AX} ${py(-amp) - 1} L${AX + 5} ${py(-amp) - 8}`} />
        </g>
      ),
      name: (
        <text x={AX + 20} y={MID} textAnchor="middle" fontSize={12} fontWeight={700} fill={BLUE} transform={`rotate(-90 ${AX + 20} ${MID})`}>
          {levelText.peakToPeak}
        </text>
      ),
    },
  };

  let status = '';
  if (canMark) {
    if (marks.length === 0) status = 'Tap a point on the wave, then the matching point one full cycle later.';
    else if (marks.length === 1) status = 'Now tap the matching point one cycle later.';
    else if (hide) status = 'Marked. Tap again to start over.';
    else {
      const gap = Math.abs(marks[1] - marks[0]);
      const cycles = cyclesBetween(marks[0], marks[1], freq);
      const whole = Math.abs(cycles - Math.round(cycles)) < 1e-6;
      if (isOneCycle(marks[0], marks[1], freq)) status = `You marked ${plain(gap)} ms: exactly one cycle. That is the period, T.`;
      else if (whole) status = `You marked ${plain(gap)} ms: that is ${Math.round(cycles)} cycles. Mark just one.`;
      else status = `You marked ${plain(gap)} ms: not a whole cycle. A cycle ends where the wave is back at the same height, heading the same way.`;
    }
  } else if (tapLevels) status = hide || !tapped ? 'Tap a line.' : `That is the ${LEVEL_NAME[tapped]} line.`;

  const glow = (amp / Math.max(...setup.amplitudes)) ** 2;
  const height = heat ? 292 : 206;

  const readoutLines = (peak: number, hz: number, prefix = '') => {
    const out: string[] = [];
    const t = periodMs(hz);
    if (readouts.includes('amplitude')) out.push(`Amplitude (peak): ${vText(peak)}`);
    if (readouts.includes('period')) out.push(`Period T: ${plain(t)} ms`);
    if (readouts.includes('frequency')) out.push(readouts.includes('period') ? `Frequency f = 1 ÷ T = 1 ÷ ${plain(t / 1000, 4)} s = ${plain(hz)} Hz` : `Frequency f: ${plain(hz)} Hz`);
    return out.map((line) => `${prefix}${line}`);
  };

  const label = `A graph of voltage against time in milliseconds: a sine wave${hide ? '' : ` with a peak of ${plain(amp)} volts and a frequency of ${plain(freq)} hertz, so one cycle takes ${plain(T)} milliseconds`}.${compare ? ` A second wave${hide ? '' : `, ${labels[1]}, with a peak of ${plain(compare.amplitude)} volts at ${plain(compare.frequency)} hertz`}, is drawn in red.` : ''}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {compare && (
        <p className="mt-0 mb-1 flex justify-center gap-4 text-sm font-medium">
          <span>
            <span aria-hidden="true" style={{ color: BLUE }}>
              ━{' '}
            </span>
            {labels[0]}
          </span>
          <span>
            <span aria-hidden="true" style={{ color: RED }}>
              ━{' '}
            </span>
            {labels[1]}
          </span>
        </p>
      )}
      <svg viewBox={`0 0 400 ${height}`} className="mx-auto block w-full" role="group" aria-label={label}>
        {/* Grid and axes. */}
        {vTicks.map((v) => (
          <g key={`v${v}`}>
            <line x1={GX} y1={py(v)} x2={GR} y2={py(v)} stroke={INK} strokeWidth={1} opacity={v === 0 ? 0 : 0.12} />
            <text x={GX - 6} y={py(v) + 4} textAnchor="end" fontSize={11} fill={INK}>{`${signed(v)} V`}</text>
          </g>
        ))}
        {tTicks.map((t) => (
          <g key={`t${t}`}>
            <line x1={px(t)} y1={MID - HALF} x2={px(t)} y2={MID + HALF} stroke={INK} strokeWidth={1} opacity={t === 0 ? 0 : 0.12} />
            <text x={px(t)} y={MID + HALF + 14} textAnchor="middle" fontSize={11} fill={INK}>
              {plain(t)}
            </text>
          </g>
        ))}
        <line x1={GX} y1={MID - HALF - 4} x2={GX} y2={MID + HALF} stroke={INK} strokeWidth={1.5} />
        <line x1={GX} y1={MID} x2={GR} y2={MID} stroke={INK} strokeWidth={1.5} />
        <text x={GR} y={MID + HALF + 28} textAnchor="end" fontSize={11} fill={INK}>
          time (ms) →
        </text>

        {/* The waves. */}
        {compare && <path d={wavePath(compare.amplitude, compare.frequency)} fill="none" stroke={RED} strokeWidth={2.5} strokeLinejoin="round" />}
        <path d={wavePath(amp, freq)} fill="none" stroke={BLUE} strokeWidth={3} strokeLinejoin="round" />

        {/* One cycle, bracketed above the wave. */}
        {showBracket && T <= span + 1e-9 && (
          <g>
            <path d={`M${px(0)} ${MID - HALF - 2} V${MID - HALF - 10} H${px(T)} V${MID - HALF - 2}`} fill="none" stroke={INK} strokeWidth={1.5} />
            <text x={(px(0) + px(T)) / 2} y={MID - HALF - 15} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>{`one cycle: T = ${plain(T)} ms`}</text>
          </g>
        )}

        {/* The steady voltage that heats a resistor the same: the RMS value. */}
        {heat && (
          <g>
            <line x1={GX} y1={py(rms)} x2={GR} y2={py(rms)} stroke={AMBER} strokeWidth={3} />
          </g>
        )}

        {/* Peak, peak-to-peak and RMS. */}
        {levels.map((id, i) => {
          const shape = levelShapes[id];
          if (!tapLevels)
            return (
              <g key={id}>
                {shape.body}
                {named(id) && shape.name}
              </g>
            );
          return (
            <g key={id} role="button" tabIndex={0} aria-label={`Line ${i + 1}`} aria-pressed={tapped === id} style={{ cursor: 'pointer' }} onClick={() => tapLevel(id)} onKeyDown={pressKeys(() => tapLevel(id))}>
              <path d={shape.hit} stroke="transparent" strokeWidth={18} fill="none" />
              <g opacity={tapped === null || tapped === id ? 1 : 0.55}>{shape.body}</g>
              {named(id) && shape.name}
            </g>
          );
        })}

        {/* Marking one cycle. */}
        {canMark && (
          <g>
            {marks.length === 2 && (
              <g>
                <path d={`M${px(marks[0])} ${MID - HALF - 2} V${MID - HALF - 10} H${px(marks[1])} V${MID - HALF - 2}`} fill="none" stroke={RED} strokeWidth={1.8} />
                {!hide && (
                  <text x={(px(marks[0]) + px(marks[1])) / 2} y={MID - HALF - 15} textAnchor="middle" fontSize={12} fontWeight={700} fill={RED}>{`${plain(Math.abs(marks[1] - marks[0]))} ms`}</text>
                )}
              </g>
            )}
            {snapTargets(freq, span).map((p) => {
              const chosen = marks.some((m) => Math.abs(m - p.ms) < 1e-9);
              const x = px(p.ms);
              const y = py(p.kind === 'peak' ? amp : 0);
              const where = `${p.kind === 'peak' ? 'a peak' : 'a rising zero crossing'} at ${plain(p.ms)} milliseconds`;
              return (
                <g key={`${p.kind}${p.ms}`} role="button" tabIndex={0} aria-label={where} aria-pressed={chosen} style={{ cursor: 'pointer' }} onClick={() => mark(p.ms)} onKeyDown={pressKeys(() => mark(p.ms))}>
                  <circle cx={x} cy={y} r={11} fill="transparent" />
                  {chosen && <line x1={x} y1={MID - HALF} x2={x} y2={MID + HALF} stroke={RED} strokeWidth={1.5} strokeDasharray="4 3" />}
                  <circle cx={x} cy={y} r={chosen ? 6 : 4.5} fill={chosen ? RED : FACE} stroke={chosen ? RED : INK} strokeWidth={1.8} />
                </g>
              );
            })}
          </g>
        )}

        {/* Two lamps: one fed the sine, one fed steady DC at the RMS value. */}
        {heat && (
          <g>
            {[
              { x: 120, text: `sine, ${vText(amp)} peak` },
              { x: 280, text: hide ? 'steady DC: ? V' : `steady DC: ${vText(rms)}` },
            ].map((lamp) => (
              <g key={lamp.x}>
                <circle cx={lamp.x} cy={240} r={26} fill={AMBER} opacity={0.3 * glow} />
                <circle cx={lamp.x} cy={240} r={14} fill={AMBER} fillOpacity={0.2 + 0.8 * glow} stroke={INK} strokeWidth={2} />
                <path d={`M${lamp.x - 9} 231 L${lamp.x + 9} 249 M${lamp.x - 9} 249 L${lamp.x + 9} 231`} stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
                <text x={lamp.x} y={278} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
                  {lamp.text}
                </text>
                {lamp.x > 200 && <line x1={lamp.x - 40} y1={286} x2={lamp.x + 40} y2={286} stroke={AMBER} strokeWidth={3} />}
              </g>
            ))}
            <text x={200} y={246} textAnchor="middle" fontSize={16} fontWeight={700} fill={INK}>
              =
            </text>
          </g>
        )}
      </svg>
      {(readouts.length > 0 || (heat && !hide)) && (
        <div className="mt-0 mb-0 text-center text-sm" role="status">
          {readoutLines(amp, freq, compare ? `${labels[0]}: ` : '').map((line) => (
            <p key={line} className="my-0">
              {line}
            </p>
          ))}
          {compare &&
            readoutLines(compare.amplitude, compare.frequency, `${labels[1]}: `).map((line) => (
              <p key={line} className="my-0">
                {line}
              </p>
            ))}
          {heat && !hide && <p className="my-0">{`Same heat: ${plain(amp)} ÷ √2 = ${vText(rms)} steady warms a resistor just as much as this sine.`}</p>}
        </div>
      )}
      {status && (
        <p className="mt-1 mb-0 text-center text-sm" role="status">
          {status}
        </p>
      )}
      {interactive && (setup.amplitudes.length > 1 || setup.frequencies.length > 1) && (
        <div className="mt-2 flex flex-col gap-2">
          {setup.amplitudes.length > 1 && <Steps label="Amplitude (peak)" values={setup.amplitudes} value={amp} show={vText} onChange={slideAmp} />}
          {setup.frequencies.length > 1 && <Steps label="Frequency" values={setup.frequencies} value={freq} show={(f) => `${plain(f)} Hz`} onChange={slideFreq} />}
        </div>
      )}
    </div>
  );
}

// ---------- Scope: a virtual oscilloscope ----------

/** Scope colors stay the same in light and dark themes: a real scope screen is always dark. */
const SCREEN = '#06140c';
const BEZEL = '#26332c';
const GRID = '#2f6b48';
const SCREEN_TEXT = '#a6f0bd';
const TRACE1 = '#6dff95';
const TRACE2 = '#ffd447';

const SHAPE_WORDS: Record<Shape, string> = {
  sine: 'Sine',
  square: 'Square',
  triangle: 'Triangle',
  dc: 'Steady (DC)',
  halfwave: 'Half-wave',
  fullwave: 'Full-wave',
  smoothed: 'Smoothed',
  digital: 'Digital',
  noisy: 'Noisy',
};

const SHAPE_SPOKEN: Record<Shape, string> = {
  sine: 'a sine wave',
  square: 'a square wave',
  triangle: 'a triangle wave',
  dc: 'a steady, flat line',
  halfwave: 'half-wave rectified humps with gaps between',
  fullwave: 'full-wave rectified humps, one after another',
  smoothed: 'a nearly steady line with a small ripple',
  digital: 'a digital signal jumping between two levels',
  noisy: 'a slow wave with small fast wiggles on it',
};

const SDIV = 36;
const SX = 20;
const SY = 10;
const SW = SDIV * DIVS_ACROSS;
const SH = SDIV * DIVS_UP;
const SMID = SY + SH / 2;

/** A knob shown as − and + buttons either side of its current setting. */
function Knob({ label, text, onDown, onUp, canDown, canUp }: { label: string; text: string; onDown: () => void; onUp: () => void; canDown: boolean; canUp: boolean }) {
  const look = 'h-9 w-9 rounded-full border border-mist bg-card text-lg font-bold leading-none text-ink disabled:opacity-40';
  return (
    <div className="flex items-center justify-center gap-2 text-sm font-medium">
      <span className="w-36 text-right">{label}</span>
      <button type="button" className={look} onClick={onDown} disabled={!canDown} aria-label={`${label}: smaller`}>
        {MINUS}
      </button>
      <span className="w-24 text-center font-mono" aria-live="polite">
        {text}
      </span>
      <button type="button" className={look} onClick={onUp} disabled={!canUp} aria-label={`${label}: bigger`}>
        +
      </button>
    </div>
  );
}

const vdivText = (v: number) => `${plain(v, 3)} V/div`;
const tdivText = (t: number) => `${plain(t, 3)} ms/div`;

/** What the measurement readout says about one channel. */
function cursorLines(s: Signal, vdiv: number, tdiv: number, position: number, name: string): string[] {
  const view = screenOf(s, vdiv, tdiv, position);
  const { max, min } = extremes(s);
  const out: string[] = [];
  if (!view.onScreen) out.push(`${name}: the trace runs off the screen. Turn the volts knob up.`);
  else if (s.shape === 'dc') out.push(`${name}: steady at ${plain(max)} V (${plain(max / vdiv)} div × ${vdivText(vdiv)}).`);
  else out.push(`${name}: ${plain(view.tall)} div tall × ${vdivText(vdiv)} = ${plain(max - min)} V from top to bottom. Highest point: ${plain(max)} V.`);
  if (s.shape !== 'dc') {
    const f = seenFrequency(s);
    if (!view.oneCycleFits) out.push('One cycle is wider than the screen. Turn the time knob up.');
    else out.push(`One cycle: ${plain(view.perCycle)} div × ${tdivText(tdiv)} = ${plain(periodMs(f))} ms, so f = 1 ÷ ${plain(periodMs(f) / 1000, 5)} s = ${plain(f)} Hz.`);
  }
  return out;
}

/** One channel's trace: a line, or a solid band when too many cycles are squeezed in to draw. */
function Trace({ s, vdiv, tdiv, position, color }: { s: Signal; vdiv: number; tdiv: number; position: number; color: string }) {
  const y = (v: number) => SMID - (v / vdiv + position) * SDIV;
  if (cyclesOnScreen(s, tdiv) > 40) {
    const { max, min } = extremes(s);
    return <rect x={SX} y={y(max)} width={SW} height={Math.max(2, y(min) - y(max))} fill={color} opacity={0.4} />;
  }
  const values = traceOf(s, tdiv, 400);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${(SX + (SW * i) / 400).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} stroke={color} strokeWidth={6} opacity={0.25} />
      <path d={d} stroke={color} strokeWidth={2.2} />
    </g>
  );
}

/**
 * A virtual oscilloscope: a dark screen 10 divisions across and 8 up and down, a bright trace,
 * and two knobs (− and + buttons): volts per division and time per division, in 1-2-5 steps.
 * The knobs change only how the signal is drawn, never the signal itself.
 * 0 V is the middle line unless `position` moves it.
 *
 * Config:
 *   signal     { shape, peak, frequency, offset, … } the signal on channel 1. Shapes:
 *                sine, square, triangle   swing `peak` volts above and below `offset`
 *                dc                       a flat line at `peak` volts (no frequency)
 *                halfwave                 a sine of `peak` volts through one diode: only the top halves,
 *                                         each `drop` volts lower (default drop 0)
 *                fullwave                 through a bridge: every half flipped upward, `drop` volts lower
 *                                         (use drop 1.4 for two diodes); repeats at twice `frequency`
 *                smoothed                 a rectifier with a reservoir capacitor: rises to peak − drop, sags
 *                                         `ripple` volts in a straight line between humps;
 *                                         `rectifier: full` (default) or `half`
 *                digital                  low at `offset`, high `peak` volts above it, following `pattern`
 *                                         (such as "1011"; default "10"); the whole pattern repeats
 *                                         `frequency` times a second
 *                noisy                    a sine plus small, repeatable wiggles up to `noise` volts
 *                                         (default a tenth of the peak)
 *              Any signal may have `clip: { high, low }` to flatten it there (an amplifier hitting its supply),
 *              `name` (for events; default the shape) and `label` (a few words for its button and screen tag).
 *   signals    instead of `signal`: two to five signals, with buttons to switch between them
 *   start      with signals: the name of the one to show first (default the first)
 *   ch2        a second signal, drawn in yellow, with its own volts-per-division knob
 *   vdiv, vdiv2, tdiv   starting knob settings (V/div for channels 1 and 2, ms/div). Left out, they are
 *              chosen to fit: the smallest V/div that keeps the trace on screen, the smallest ms/div showing two cycles
 *   vdivs, tdivs  the steps the knobs may use (1-2-5 values, lowest first;
 *              default 0.05 to 20 V/div and 0.1 to 100 ms/div)
 *   position, position2  where 0 V sits, in divisions above (+) or below (−) the middle line (default 0)
 *   fixed      true: no knobs
 *   cursors    true: a readout under the screen works out the height, the period and the frequency
 *   hide       true for questions: no readout and no hints (the knob settings still show on the screen)
 *   expect     { divisionsTall, divisionsPerCycle, peak, frequency } for channel 1 at the starting settings:
 *              how many divisions from lowest to highest point, divisions per cycle, highest voltage,
 *              and how many times a second the trace repeats
 *
 * Events: `vdiv-<volts>`, `vdiv2-<volts>`, `tdiv-<ms>` on each knob turn, `signal-<name>` on each signal
 * button, then after every change `fits` (channel 1's whole trace is on screen and at least half the
 * screen tall) and `one-cycle-fits` (at least one whole cycle of channel 1 is across the screen).
 */
export function ScopeFigure({ config, interactive, onEvent }: FigureProps) {
  const setup = scopeSetup(config ?? {});
  const clipId = useId();
  const hide = config?.hide === true;
  const cursors = config?.cursors === true && !hide;
  const knobs = interactive && config?.fixed !== true;
  const [signalName, setSignalName] = useState(setup.signal.name);
  const [vdiv, setVdiv] = useState(setup.vdiv);
  const [vdiv2, setVdiv2] = useState(setup.vdiv2);
  const [tdiv, setTdiv] = useState(setup.tdiv);
  const [turned, setTurned] = useState(false);
  const signal = setup.signals.find((s) => s.name === signalName) ?? setup.signal;
  const ch2 = setup.ch2;
  const view = screenOf(signal, vdiv, tdiv, setup.position);

  function report(s: Signal, v: number, t: number) {
    const next = screenOf(s, v, t, setup.position);
    if (next.fits) onEvent?.('fits');
    if (next.oneCycleFits) onEvent?.('one-cycle-fits');
  }
  const stepIn = (list: number[], now: number, by: number) => list[Math.min(list.length - 1, Math.max(0, list.indexOf(now) + by))];
  function turnV(by: number) {
    const v = stepIn(setup.vdivs, vdiv, by);
    setVdiv(v);
    setTurned(true);
    onEvent?.(`vdiv-${eventNumber(v)}`);
    report(signal, v, tdiv);
  }
  function turnV2(by: number) {
    const v = stepIn(setup.vdivs, vdiv2, by);
    setVdiv2(v);
    setTurned(true);
    onEvent?.(`vdiv2-${eventNumber(v)}`);
    report(signal, vdiv, tdiv);
  }
  function turnT(by: number) {
    const t = stepIn(setup.tdivs, tdiv, by);
    setTdiv(t);
    setTurned(true);
    onEvent?.(`tdiv-${eventNumber(t)}`);
    report(signal, vdiv, t);
  }
  function pickSignal(name: string) {
    const s = setup.signals.find((x) => x.name === name) ?? setup.signal;
    setSignalName(name);
    onEvent?.(`signal-${name}`);
    report(s, vdiv, tdiv);
  }

  const groundY = (position: number) => Math.min(SY + SH - 2, Math.max(SY + 8, SMID - position * SDIV));
  const tagOf = (s: Signal, n: number) => (s.label ? `${n}: ${s.label}` : `CH${n}`);
  const minorTicks: number[] = [];
  for (let i = 1; i < DIVS_ACROSS * 5; i++) if (i % 5) minorTicks.push(i);
  const minorUp: number[] = [];
  for (let i = 1; i < DIVS_UP * 5; i++) if (i % 5) minorUp.push(i);

  let status = '';
  if (turned) status = 'You changed the view, not the signal.';
  else if (knobs) status = 'Turn the knobs to change the view.';
  if (!hide && turned && view.fits && view.oneCycleFits) status += ' The whole wave fits nicely.';

  const label = `An oscilloscope screen, ${DIVS_ACROSS} divisions across and ${DIVS_UP} up and down, set to ${vdivText(vdiv).replace('V/div', 'volts')} and ${tdivText(tdiv).replace('ms/div', 'milliseconds')} per division. Channel 1 shows ${SHAPE_SPOKEN[signal.shape]}${
    view.onScreen ? `, ${plain(view.tall)} divisions tall` : ' that runs off the screen'
  }${signal.shape !== 'dc' ? (view.oneCycleFits ? `, with one cycle every ${plain(view.perCycle)} divisions` : ', with one cycle wider than the screen') : ''}.${ch2 ? ` Channel 2, in yellow, shows ${SHAPE_SPOKEN[ch2.shape]} at ${vdivText(vdiv2).replace('V/div', 'volts')} per division.` : ''}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {interactive && setup.signals.length > 1 && (
        <div className="mb-1">
          <Pick label="Signal" options={setup.signals.map((s) => ({ id: s.name, text: s.label ?? SHAPE_WORDS[s.shape] }))} value={signalName} onPick={pickSignal} />
        </div>
      )}
      <svg viewBox="0 0 400 334" className="mx-auto block w-full" role="img" aria-label={label}>
        <defs>
          <clipPath id={clipId}>
            <rect x={SX} y={SY} width={SW} height={SH} />
          </clipPath>
        </defs>
        <rect x={4} y={0} width={392} height={334} rx={14} fill={BEZEL} />
        <rect x={SX - 6} y={SY - 6} width={SW + 12} height={SH + 34} rx={8} fill={SCREEN} />

        {/* The grid of divisions, with fine ticks along the middle lines. */}
        <g stroke={GRID} strokeWidth={1}>
          {Array.from({ length: DIVS_ACROSS + 1 }, (_, i) => (
            <line key={`x${i}`} x1={SX + i * SDIV} y1={SY} x2={SX + i * SDIV} y2={SY + SH} opacity={i === DIVS_ACROSS / 2 ? 0.95 : 0.55} strokeDasharray={i === 0 || i === DIVS_ACROSS || i === DIVS_ACROSS / 2 ? undefined : '2 3'} />
          ))}
          {Array.from({ length: DIVS_UP + 1 }, (_, i) => (
            <line key={`y${i}`} x1={SX} y1={SY + i * SDIV} x2={SX + SW} y2={SY + i * SDIV} opacity={i === DIVS_UP / 2 ? 0.95 : 0.55} strokeDasharray={i === 0 || i === DIVS_UP || i === DIVS_UP / 2 ? undefined : '2 3'} />
          ))}
          {minorTicks.map((i) => (
            <line key={`mx${i}`} x1={SX + (i * SDIV) / 5} y1={SMID - 3} x2={SX + (i * SDIV) / 5} y2={SMID + 3} opacity={0.9} />
          ))}
          {minorUp.map((i) => (
            <line key={`my${i}`} x1={SX + SW / 2 - 3} y1={SY + (i * SDIV) / 5} x2={SX + SW / 2 + 3} y2={SY + (i * SDIV) / 5} opacity={0.9} />
          ))}
        </g>

        <g clipPath={`url(#${clipId})`}>
          {ch2 && <Trace s={ch2} vdiv={vdiv2} tdiv={tdiv} position={setup.position2} color={TRACE2} />}
          <Trace s={signal} vdiv={vdiv} tdiv={tdiv} position={setup.position} color={TRACE1} />
        </g>

        {/* Where 0 V is for each channel. */}
        <path d={`M${SX} ${groundY(setup.position) - 5} l7 5 l-7 5 Z`} fill={TRACE1} />
        {ch2 && <path d={`M${SX} ${groundY(setup.position2) - 5} l7 5 l-7 5 Z`} fill={TRACE2} />}
        {(ch2 || signal.label) && (
          <g fontSize={12} fontWeight={700}>
            <text x={SX + 12} y={SY + 15} fill={TRACE1}>
              {tagOf(signal, 1)}
            </text>
            {ch2 && (
              <text x={SX + SW - 6} y={SY + 15} textAnchor="end" fill={TRACE2}>
                {tagOf(ch2, 2)}
              </text>
            )}
          </g>
        )}

        {/* The settings, printed along the bottom of the screen as a real scope does. */}
        <g fontSize={12} fontWeight={700} fontFamily="ui-monospace, monospace">
          <text x={SX + 2} y={SY + SH + 19} fill={TRACE1}>{`CH1 ${vdivText(vdiv)}`}</text>
          {ch2 && <text x={SX + 140} y={SY + SH + 19} fill={TRACE2}>{`CH2 ${vdivText(vdiv2)}`}</text>}
          <text x={SX + SW - 2} y={SY + SH + 19} textAnchor="end" fill={SCREEN_TEXT}>
            {tdivText(tdiv)}
          </text>
        </g>
      </svg>
      {cursors && (
        <div className="mt-1 mb-0 text-center text-sm" role="status">
          {[...cursorLines(signal, vdiv, tdiv, setup.position, ch2 ? 'CH1' : 'Height'), ...(ch2 ? cursorLines(ch2, vdiv2, tdiv, setup.position2, 'CH2').slice(0, 1) : [])].map((line) => (
            <p key={line} className="my-0">
              {line}
            </p>
          ))}
        </div>
      )}
      {status && (
        <p className="mt-1 mb-0 text-center text-sm" role="status">
          {status}
        </p>
      )}
      {knobs && (
        <div className="mt-2 flex flex-col gap-2">
          <Knob label={ch2 ? 'CH1 volts per division' : 'Volts per division'} text={vdivText(vdiv)} onDown={() => turnV(-1)} onUp={() => turnV(1)} canDown={setup.vdivs.indexOf(vdiv) > 0} canUp={setup.vdivs.indexOf(vdiv) < setup.vdivs.length - 1} />
          {ch2 && <Knob label="CH2 volts per division" text={vdivText(vdiv2)} onDown={() => turnV2(-1)} onUp={() => turnV2(1)} canDown={setup.vdivs.indexOf(vdiv2) > 0} canUp={setup.vdivs.indexOf(vdiv2) < setup.vdivs.length - 1} />}
          <Knob label="Time per division" text={tdivText(tdiv)} onDown={() => turnT(-1)} onUp={() => turnT(1)} canDown={setup.tdivs.indexOf(tdiv) > 0} canUp={setup.tdivs.indexOf(tdiv) < setup.tdivs.length - 1} />
        </div>
      )}
    </div>
  );
}
