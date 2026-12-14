import { useEffect, useReducer, useRef, useState } from 'react';
import { formatOhms } from '../sim/bands';
import { formatVolts, labelVolts } from '../sim/loop';
import { type CurveKind, type RcMode, capAmps, capVolts, curveHeight, curvesSetup, formatFarads, formatJoules, formatSeconds, formatSmallAmps, niceStep, percentAfter, rcChoices, rcEventNumber, rcStart, storedCharge, storedEnergy, timeConstant, timeToReach } from '../sim/rc';
import type { SceneEvent } from './LoopScene';

type Config = Record<string, unknown> | undefined;

interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

const INK = 'var(--fig-ink)';
const WIRE = 'var(--fig-wire)';
const FACE = 'var(--fig-face)';
const PART = 'var(--fig-part)';
const RED = 'var(--fig-red)';
const BLUE = 'var(--fig-blue)';
const AMBER = '#f59e0b';
const AMBER_TEXT = 'var(--fig-amber-text)';

/** How long, in real seconds, the graph's whole time axis takes to play. */
const PLAY_SECONDS = 6;

function Steps({ label, values, value, show, onChange }: { label: string; values: number[]; value: number; show: (n: number) => string; onChange: (n: number) => void }) {
  return (
    <label className="mx-auto flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
      {`${label}: ${show(value)}`}
      <input type="range" className="w-full accent-ink" min={0} max={values.length - 1} step={1} value={Math.max(0, values.indexOf(value))} onChange={(e) => onChange(values[Number(e.target.value)])} />
    </label>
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

/** Tick positions from zero up to `top`, in tidy steps. */
function ticks(top: number, about: number): number[] {
  const step = niceStep(top, about);
  const out: number[] = [];
  for (let v = 0; v <= top * 1.0001; v += step) out.push(Number(v.toPrecision(10)));
  return out;
}

// ---------- The charging and discharging circuit ----------

interface Segment {
  mode: RcMode;
  /** The capacitor's voltage when this stretch began. */
  from: number;
  /** Where along the graph this stretch began, in seconds. */
  at: number;
}

interface Sim {
  mode: RcMode;
  /** Seconds along the graph's current sweep. */
  clock: number;
  /** Seconds since the switch was last moved. */
  since: number;
  /** The capacitor's voltage when the switch was last moved. */
  switchFrom: number;
  /** Where on the graph the switch was last moved. Goes negative when the graph has swept round since. */
  switchAt: number;
  segments: Segment[];
  running: boolean;
  fired: Set<string>;
  /** Seconds it took to reach the threshold after the last switch, once it has. */
  reached: number | null;
  /** Whether the lamp lit brightly after the last switch. */
  lit: boolean;
}

function freshSim(mode: RcMode, capacitor: number, at = 0): Sim {
  return { mode, clock: at, since: at, switchFrom: capacitor, switchAt: 0, segments: [{ mode, from: capacitor, at: 0 }], running: false, fired: new Set(), reached: null, lit: false };
}

/**
 * A battery, a resistor (or a lamp) and a capacitor, with a switch to charge it, discharge it or leave it alone.
 * Time is slowed or sped so the graph's whole axis plays in about six seconds.
 */
export function RcFigure({ config, interactive, onEvent }: FigureProps) {
  const begin = rcStart(config);
  const live = interactive && config?.controls !== false;
  const full = config?.start === 'full';
  const voltChoices = rcChoices(config?.volts ?? begin.volts);
  const ohmChoices = rcChoices(config?.ohms ?? begin.ohms);
  const faradChoices = rcChoices(config?.farads ?? begin.farads);
  const span = begin.span;
  const lamp = config?.lamp === true;
  const canHold = config?.hold === true;
  const showPlates = config?.plates === true;
  const showGraph = config?.graph === true;
  const graphOf = (config?.graphOf as 'volts' | 'amps' | 'both' | undefined) ?? 'volts';
  const showMarks = config?.marks === true;
  const threshold = config?.threshold as number | undefined;
  const target = config?.target as number | undefined;
  const tolerance = (config?.tolerance as number | undefined) ?? (target ?? 0) * 0.1;
  const hidden = (config?.hide as string[] | undefined) ?? [];
  const shows = (what: string) => !hidden.includes(what);

  const [volts, setVolts] = useState(begin.volts);
  const [ohms, setOhms] = useState(begin.ohms);
  const [farads, setFarads] = useState(begin.farads);
  const tau = timeConstant(ohms, farads);
  const peakAmps = volts / ohms;

  const sim = useRef<Sim>(freshSim(begin.mode, begin.capacitor, config?.controls === false ? ((config?.at as number | undefined) ?? 0) : 0));
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const frame = useRef(0);
  const settings = useRef({ volts, tau });
  settings.current = { volts, tau };
  const emit = useRef(onEvent);
  emit.current = onEvent;

  const voltsNow = (s: Sim, supply = volts, constant = tau) => {
    const seg = s.segments[s.segments.length - 1];
    return capVolts(seg.mode, seg.from, supply, constant, s.clock - seg.at);
  };

  const once = (s: Sim, event: string) => {
    if (s.fired.has(event)) return;
    s.fired.add(event);
    emit.current?.(event);
  };

  const run = () => {
    cancelAnimationFrame(frame.current);
    let last = performance.now();
    const step = (now: number) => {
      const s = sim.current;
      const { volts: supply, tau: constant } = settings.current;
      const dt = Math.min(0.1, (now - last) / 1000) * (span / PLAY_SECONDS);
      last = now;
      s.clock += dt;
      s.since += dt;

      const moving = s.mode !== 'hold';
      const toward = s.mode === 'charge' ? supply : 0;
      const v = voltsNow(s, supply, constant);
      if (moving) {
        for (let n = 1; n <= 5; n++) if (s.since >= n * constant) once(s, `tau-${n}`);
        if (s.mode === 'charge' && s.switchFrom < 0.99 * supply && v > 0.99 * supply) once(s, 'charged');
        if (s.mode === 'discharge' && s.switchFrom > 0.01 * supply && v < 0.01 * supply) once(s, 'discharged');
        if (threshold !== undefined && s.reached === null) {
          const due = timeToReach(s.switchFrom, toward, threshold, constant);
          if (due !== null && due > 0 && s.since >= due) {
            s.reached = due;
            once(s, `reached-${rcEventNumber(due)}`);
            if (s.mode === 'charge' && target !== undefined && Math.abs(due - target) <= tolerance + 1e-9) once(s, 'on-target');
          }
        }
        if (lamp && s.mode === 'charge' && s.lit && Math.abs(toward - v) < 0.05 * supply) once(s, 'flash');
      }

      const settled = !moving || Math.abs(toward - v) < 0.001 * supply;
      if (s.clock >= span) {
        if (settled) {
          s.clock = span;
          s.running = false;
        } else {
          // The trace has run off the right-hand edge: sweep round and carry on from the left.
          s.segments = [{ mode: s.mode, from: v, at: 0 }];
          s.clock = 0;
          s.switchAt -= span;
        }
      }
      redraw();
      if (s.running) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const flip = (mode: RcMode) => {
    const s = sim.current;
    onEvent?.(`mode-${mode}`);
    if (mode === s.mode) return;
    const v = voltsNow(s);
    if (!s.running && s.clock >= span) {
      s.clock = 0;
      s.segments = [];
    }
    s.segments.push({ mode, from: v, at: s.clock });
    s.mode = mode;
    s.since = 0;
    s.switchFrom = v;
    s.switchAt = s.clock;
    s.fired = new Set();
    s.reached = null;
    s.lit = mode === 'charge' && volts - v > 0.5 * volts;
    s.running = true;
    run();
    redraw();
  };

  const reset = (name: 'volts' | 'ohms' | 'farads', value: number) => {
    cancelAnimationFrame(frame.current);
    const nextVolts = name === 'volts' ? value : volts;
    sim.current = freshSim(begin.mode, full ? nextVolts : 0);
    if (name === 'volts') setVolts(value);
    if (name === 'ohms') setOhms(value);
    if (name === 'farads') setFarads(value);
    onEvent?.('slide');
    onEvent?.(`slide-${name}-${rcEventNumber(name === 'farads' ? value * 1e6 : value)}`);
  };

  const s = sim.current;
  const v = voltsNow(s);
  const amps = capAmps(s.mode, v, volts, ohms);
  const glow = Math.min(1, Math.abs(amps) / peakAmps);
  const topVolts = Math.max(...voltChoices);
  const topCharge = storedCharge(Math.max(...faradChoices), topVolts);
  const charge = storedCharge(farads, v);
  const marksOnPlates = charge < 0.01 * topCharge ? 0 : Math.max(1, Math.round((6 * charge) / topCharge));
  const leverEnd = s.mode === 'charge' ? [122, 41] : s.mode === 'discharge' ? [122, 79] : [124, 60];
  const flowing = glow > 0.02;

  // ----- The graph -----
  const GX = 46;
  const GW = 338;
  const GY = 22;
  const GH = 112;
  const gx = (t: number) => GX + (GW * t) / span;
  const gyVolts = (value: number) => GY + GH - (GH * value) / topVolts;
  const topAmps = topVolts / Math.min(...ohmChoices);
  const gyAmps = (value: number) => GY + GH - (GH * Math.abs(value)) / topAmps;
  const drawVolts = graphOf !== 'amps';
  const drawAmps = graphOf !== 'volts';
  const pathFor = (y: (seg: Segment, t: number) => number) =>
    s.segments
      .map((seg, i) => {
        const end = i + 1 < s.segments.length ? s.segments[i + 1].at : s.clock;
        return tracePath(seg.at, Math.min(end, span), gx, (t) => y(seg, t));
      })
      .join('');
  const voltsPath = pathFor((seg, t) => gyVolts(capVolts(seg.mode, seg.from, volts, tau, t - seg.at)));
  const ampsPath = pathFor((seg, t) => gyAmps(capAmps(seg.mode, capVolts(seg.mode, seg.from, volts, tau, t - seg.at), volts, ohms)));
  const marks = showMarks && s.mode !== 'hold' && (s.since > 0 || s.switchAt !== 0 || s.segments.length > 1 || !live) ? [1, 2, 3, 4, 5].map((n) => ({ n, at: s.switchAt + n * tau })).filter((m) => m.at >= 0 && m.at <= span) : [];
  const reachAt = s.reached === null ? null : s.switchAt + s.reached;
  const xTicks = ticks(span, 5);
  const yTicks = ticks(topVolts, 3);

  const reachText = (() => {
    if (threshold === undefined || !shows('reach')) return null;
    if (s.reached === null) return target !== undefined ? `Aim: reach ${labelVolts(threshold)} in ${formatSeconds(target)}` : `Marked line: ${labelVolts(threshold)}`;
    const hit = target !== undefined && s.mode === 'charge' && Math.abs(s.reached - target) <= tolerance + 1e-9;
    return `Reached ${labelVolts(threshold)} after ${formatSeconds(s.reached)}${target === undefined ? '' : hit ? ': on target!' : ` (aim: ${formatSeconds(target)})`}`;
  })();

  const state = s.mode === 'hold' ? 'left alone' : s.mode === 'charge' ? (volts - v < 0.01 * volts ? 'full' : 'charging') : v < 0.01 * volts ? 'empty' : 'discharging';
  const label = `A ${labelVolts(volts)} battery, a ${lamp ? 'lamp' : `${formatOhms(ohms)} resistor`} and a ${formatFarads(farads)} capacitor with a switch. The capacitor is ${state}.`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 166" className="mx-auto block w-full" role="img" aria-label={label}>
        {/* wires */}
        <g fill="none" stroke={WIRE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 88 V40 H120" />
          <path d="M60 100 V150 H330 V113" />
          <path d="M120 80 V150" />
          <path d="M165 60 H196" />
          <path d="M244 60 H330 V99" />
        </g>

        {/* battery */}
        <line x1={44} y1={88} x2={76} y2={88} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <line x1={51} y1={100} x2={69} y2={100} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <text x={38} y={84} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
          +
        </text>
        <text x={34} y={118} textAnchor="middle" fontSize={12} fontWeight={600} fill={INK}>
          {labelVolts(volts)}
        </text>
        <text x={34} y={131} textAnchor="middle" fontSize={10} fill={INK} opacity={0.7}>
          battery
        </text>

        {/* switch */}
        <line x1={165} y1={60} x2={leverEnd[0]} y2={leverEnd[1]} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        {[
          [120, 40],
          [120, 80],
          [165, 60],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={4.5} fill={FACE} stroke={INK} strokeWidth={2} />
        ))}
        <text x={126} y={28} textAnchor="middle" fontSize={10} fill={INK} opacity={s.mode === 'charge' ? 1 : 0.55} fontWeight={s.mode === 'charge' ? 700 : 400}>
          charge
        </text>
        <text x={156} y={98} textAnchor="middle" fontSize={10} fill={INK} opacity={s.mode === 'discharge' ? 1 : 0.55} fontWeight={s.mode === 'discharge' ? 700 : 400}>
          discharge
        </text>

        {/* resistor or lamp */}
        {lamp ? (
          <g>
            <circle cx={220} cy={60} r={30} fill={AMBER} opacity={glow * 0.45} />
            <circle cx={220} cy={60} r={24} fill={PART} stroke={INK} strokeWidth={2.5} />
            <circle cx={220} cy={60} r={24} fill={AMBER} opacity={glow} />
            <circle cx={220} cy={60} r={24} fill="none" stroke={INK} strokeWidth={2.5} />
            <path d="M206 60 q4 -12 8 0 t8 0 t8 0" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
            <text x={220} y={24} textAnchor="middle" fontSize={11} fill={INK}>
              {glow > 0.6 ? 'lamp: bright' : glow > 0.08 ? 'lamp: dim' : 'lamp: dark'}
            </text>
          </g>
        ) : (
          <g>
            {/* The same zigzag the circuit drawings in earlier chapters use. */}
            <path d="M196 60 H244" stroke="var(--color-paper)" strokeWidth={6} />
            <path d="M196 60 l4 -9 l8 18 l8 -18 l8 18 l8 -18 l8 18 l4 -9" fill="none" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
            <text x={220} y={40} textAnchor="middle" fontSize={12} fontWeight={600} fill={INK}>
              {formatOhms(ohms)}
            </text>
          </g>
        )}

        {/* which way the current is going */}
        {flowing && (
          <g opacity={0.35 + 0.65 * glow} transform={amps < 0 ? 'translate(560 0) scale(-1 1)' : undefined}>
            <path d="M266 76 H292 M285 70 L293 76 L285 82" fill="none" stroke={AMBER_TEXT} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {flowing && (
          <text x={280} y={50} textAnchor="middle" fontSize={10} fill={AMBER_TEXT}>
            current
          </text>
        )}

        {/* capacitor: two plates with a gap that nothing crosses */}
        <line x1={296} y1={99} x2={364} y2={99} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <line x1={296} y1={113} x2={364} y2={113} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        {showPlates &&
          [301, 312, 323, 338, 349, 360].slice(0, marksOnPlates).map((x) => (
            <g key={x} fontSize={13} fontWeight={700} textAnchor="middle">
              <text x={x} y={93} fill={RED}>
                +
              </text>
              <text x={x} y={128} fill={BLUE}>
                −
              </text>
            </g>
          ))}
        <text x={384} y={104} textAnchor="middle" fontSize={10} fill={INK} opacity={0.7}>
          gap
        </text>
        <text x={290} y={142} textAnchor="end" fontSize={12} fontWeight={600} fill={INK}>
          {formatFarads(farads)}
        </text>
      </svg>

      {(shows('volts') || shows('amps') || config?.energy === true) && (
        <p className="mt-0 mb-1 flex flex-wrap justify-center gap-x-4 gap-y-0 text-center text-sm tabular-nums">
          {shows('volts') && (
            <span>
              Capacitor: <strong>{formatVolts(v)}</strong>
            </span>
          )}
          {shows('amps') && (
            <span>
              Current: <strong>{formatSmallAmps(Math.abs(amps), peakAmps)}</strong>
            </span>
          )}
          {config?.energy === true && shows('energy') && (
            <span>
              Stored: <strong>{formatJoules(storedEnergy(farads, v), storedEnergy(farads, volts))}</strong>
            </span>
          )}
        </p>
      )}

      {showGraph && (
        <svg viewBox="0 0 400 166" className="mx-auto block w-full" role="img" aria-label={`A graph of the capacitor's ${graphOf === 'amps' ? 'current' : graphOf === 'both' ? 'voltage and current' : 'voltage'} against time, drawn as it happens.`}>
          {drawVolts &&
            yTicks.map((tick) => (
              <g key={tick}>
                <line x1={GX} y1={gyVolts(tick)} x2={GX + GW} y2={gyVolts(tick)} stroke={INK} strokeWidth={1} opacity={0.12} />
                <text x={GX - 6} y={gyVolts(tick) + 3.5} textAnchor="end" fontSize={10} fill={INK}>
                  {labelVolts(tick)}
                </text>
              </g>
            ))}
          {!drawVolts && (
            <g fontSize={10} fill={INK} textAnchor="end">
              <text x={GX - 6} y={GY + GH + 3.5}>
                0
              </text>
              <text x={GX - 6} y={gyAmps(peakAmps) + 3.5}>
                {formatSmallAmps(peakAmps).replace(' ', ' ')}
              </text>
            </g>
          )}
          {drawVolts && volts < topVolts && <line x1={GX} y1={gyVolts(volts)} x2={GX + GW} y2={gyVolts(volts)} stroke={INK} strokeWidth={1} strokeDasharray="2 4" opacity={0.5} />}
          {xTicks.map((tick) => (
            <g key={tick}>
              <line x1={gx(tick)} y1={GY + GH} x2={gx(tick)} y2={GY + GH + 4} stroke={INK} strokeWidth={1.5} />
              <text x={Math.min(gx(tick), 400 - 2 - formatSeconds(tick).length * 2.9)} y={GY + GH + 16} textAnchor="middle" fontSize={10} fill={INK}>
                {tick === 0 ? '0' : formatSeconds(tick)}
              </text>
            </g>
          ))}
          <path d={`M${GX} ${GY - 6} V${GY + GH} H${GX + GW + 4}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
          <text x={GX + GW / 2} y={162} textAnchor="middle" fontSize={10} fill={INK} opacity={0.7}>
            time
          </text>

          {marks.map((m) => (
            <g key={m.n}>
              <line x1={gx(m.at)} y1={GY} x2={gx(m.at)} y2={GY + GH} stroke={INK} strokeWidth={1.2} strokeDasharray="4 4" opacity={0.55} />
              {shows('percent') && s.clock >= m.at && (
                <text x={gx(m.at)} y={GY - 6} textAnchor="middle" fontSize={10} fontWeight={600} fill={INK}>
                  {`${s.mode === 'charge' ? percentAfter(m.n) : 100 - percentAfter(m.n)}%`}
                </text>
              )}
            </g>
          ))}

          {threshold !== undefined && drawVolts && (
            <g>
              <line x1={GX} y1={gyVolts(threshold)} x2={GX + GW} y2={gyVolts(threshold)} stroke={RED} strokeWidth={1.5} strokeDasharray="6 4" />
              <text x={GX + GW} y={gyVolts(threshold) - 4} textAnchor="end" fontSize={10} fontWeight={600} fill={RED}>
                {labelVolts(threshold)}
              </text>
            </g>
          )}

          {drawAmps && <path d={ampsPath} fill="none" stroke={AMBER} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
          {drawVolts && <path d={voltsPath} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
          {threshold !== undefined && drawVolts && reachAt !== null && reachAt >= 0 && reachAt <= span && <circle cx={gx(reachAt)} cy={gyVolts(threshold)} r={5} fill={RED} stroke={FACE} strokeWidth={1.5} />}

          {graphOf === 'both' && (
            <g fontSize={10} fontWeight={600}>
              <line x1={GX + 8} y1={8} x2={GX + 26} y2={8} stroke={INK} strokeWidth={3} strokeLinecap="round" />
              <text x={GX + 31} y={11.5} fill={INK}>
                voltage
              </text>
              <line x1={GX + 84} y1={8} x2={GX + 102} y2={8} stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
              <text x={GX + 107} y={11.5} fill={AMBER_TEXT}>
                current
              </text>
            </g>
          )}
        </svg>
      )}

      {showMarks && shows('tau') && (
        <p className="mt-0 mb-1 text-center text-sm">
          Time constant: {formatOhms(ohms)} × {formatFarads(farads)} = <strong>{formatSeconds(tau)}</strong>
        </p>
      )}
      {reachText && (
        <p className="mt-0 mb-1 text-center text-sm" role="status">
          {reachText}
        </p>
      )}

      {live && (
        <div className="mt-2 flex flex-col items-center gap-3">
          <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Switch position">
            {(['charge', ...(canHold ? ['hold'] : []), 'discharge'] as RcMode[]).map((mode) => (
              <button key={mode} type="button" aria-pressed={s.mode === mode} onClick={() => flip(mode)} className={`rounded-full border px-4 py-2 text-sm font-medium ${s.mode === mode ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card'}`}>
                {mode === 'charge' ? 'Charge' : mode === 'discharge' ? 'Discharge' : 'Hold'}
              </button>
            ))}
          </div>
          {voltChoices.length > 1 && <Steps label="Battery" values={voltChoices} value={volts} show={labelVolts} onChange={(n) => reset('volts', n)} />}
          {ohmChoices.length > 1 && <Steps label={lamp ? 'Lamp resistance' : 'Resistor'} values={ohmChoices} value={ohms} show={formatOhms} onChange={(n) => reset('ohms', n)} />}
          {faradChoices.length > 1 && <Steps label="Capacitor" values={faradChoices} value={farads} show={formatFarads} onChange={(n) => reset('farads', n)} />}
        </div>
      )}
    </div>
  );
}

// ---------- Still graphs ----------

function CurvePanel({ kind, span, tau, label, yLabel, xLabel }: { kind: CurveKind; span: number; tau: number; label: string; yLabel: string; xLabel: string }) {
  const X = 24;
  const W = 154;
  const Y = 12;
  const H = 84;
  return (
    <svg viewBox="0 0 190 122" className="block w-full" role="img" aria-label={`${label}: a graph of ${yLabel.toLowerCase()} against ${xLabel.toLowerCase()}.`}>
      <line x1={X} y1={Y} x2={X + W} y2={Y} stroke={INK} strokeWidth={1} strokeDasharray="2 4" opacity={0.4} />
      <path d={`M${X} ${Y - 6} V${Y + H} H${X + W + 4}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <path
        d={tracePath(
          0,
          span,
          (t) => X + (W * t) / span,
          (t) => Y + H - H * curveHeight(kind, t, span, tau),
          160,
        )}
        fill="none"
        stroke={INK}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x={12} y={Y + H / 2} textAnchor="middle" fontSize={9} fill={INK} opacity={0.75} transform={`rotate(-90 12 ${Y + H / 2})`}>
        {yLabel}
      </text>
      <text x={X + W / 2} y={Y + H + 14} textAnchor="middle" fontSize={9} fill={INK} opacity={0.75}>
        {xLabel}
      </text>
    </svg>
  );
}

/**
 * Still graphs. Several small ones side by side to compare shapes (and to tap, as a question),
 * or one large one with numbers on its axes to read values from.
 */
export function CurvesFigure({ config, interactive, onEvent }: FigureProps) {
  const { curves, volts, span, tau } = curvesSetup(config);
  const [picked, setPicked] = useState<string | null>(null);
  const yLabel = (config?.yLabel as string | undefined) ?? 'Voltage';
  const xLabel = (config?.xLabel as string | undefined) ?? 'Time';
  const tap = config?.tap === true && interactive;
  const name = (i: number) => curves[i].label ?? `Curve ${i + 1}`;

  if (curves.length > 1) {
    return (
      <div className="mx-auto mb-3 grid w-full max-w-md grid-cols-2 gap-2">
        {curves.map((curve, i) => {
          const inner = (
            <>
              <span className="mb-1 block text-center text-sm font-medium">{name(i)}</span>
              <CurvePanel kind={curve.kind} span={span} tau={tau} label={name(i)} yLabel={yLabel} xLabel={xLabel} />
            </>
          );
          return tap ? (
            <button
              key={curve.id}
              type="button"
              aria-pressed={picked === curve.id}
              onClick={() => {
                setPicked(curve.id);
                onEvent?.(`curve-${curve.id}`);
              }}
              className={`rounded-xl border-2 bg-card p-2 ${picked === curve.id ? 'border-ink' : 'border-mist'}`}
            >
              {inner}
            </button>
          ) : (
            <div key={curve.id} className="rounded-xl border border-mist bg-card p-2">
              {inner}
            </div>
          );
        })}
      </div>
    );
  }

  const curve = curves[0];
  if (!curve) return null;
  const numbers = config?.axisNumbers !== false;
  const grid = config?.grid === true;
  const dots = (config?.dots as number[] | undefined) ?? [];
  const X = 52;
  const W = 330;
  const Y = 18;
  const H = 150;
  const gx = (t: number) => X + (W * t) / span;
  const gy = (value: number) => Y + H - (H * value) / volts;
  const height = (t: number) => volts * curveHeight(curve.kind, t, span, tau);
  const xTicks = ticks(span, 5);
  const yTicks = ticks(volts, 5);
  const title = curve.label ? `${curve.label}: ` : '';

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {curve.label && <p className="mt-0 mb-1 text-center text-sm font-medium">{curve.label}</p>}
      <svg viewBox="0 0 400 214" className="mx-auto block w-full" role="img" aria-label={`${title}a graph of ${yLabel.toLowerCase()} against ${xLabel.toLowerCase()}.`}>
        {xTicks.map((tick) => (
          <g key={`x${tick}`}>
            {grid && tick > 0 && <line x1={gx(tick)} y1={Y} x2={gx(tick)} y2={Y + H} stroke={INK} strokeWidth={1} opacity={0.15} />}
            {numbers && (
              <>
                <line x1={gx(tick)} y1={Y + H} x2={gx(tick)} y2={Y + H + 4} stroke={INK} strokeWidth={1.5} />
                <text x={gx(tick)} y={Y + H + 17} textAnchor="middle" fontSize={11} fill={INK}>
                  {tick === 0 ? '0' : formatSeconds(tick)}
                </text>
              </>
            )}
          </g>
        ))}
        {yTicks.map((tick) => (
          <g key={`y${tick}`}>
            {grid && tick > 0 && <line x1={X} y1={gy(tick)} x2={X + W} y2={gy(tick)} stroke={INK} strokeWidth={1} opacity={0.15} />}
            {numbers && (
              <>
                <line x1={X - 4} y1={gy(tick)} x2={X} y2={gy(tick)} stroke={INK} strokeWidth={1.5} />
                <text x={X - 7} y={gy(tick) + 4} textAnchor="end" fontSize={11} fill={INK}>
                  {labelVolts(tick)}
                </text>
              </>
            )}
          </g>
        ))}
        <path d={`M${X} ${Y - 8} V${Y + H} H${X + W + 6}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
        <path d={tracePath(0, span, gx, (t) => gy(height(t)), 240)} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        {dots.map((t) => (
          <circle key={t} cx={gx(t)} cy={gy(height(t))} r={5.5} fill={AMBER} stroke={INK} strokeWidth={2} />
        ))}
        <text x={12} y={Y + H / 2} textAnchor="middle" fontSize={11} fill={INK} opacity={0.75} transform={`rotate(-90 12 ${Y + H / 2})`}>
          {yLabel}
        </text>
        <text x={X + W / 2} y={208} textAnchor="middle" fontSize={11} fill={INK} opacity={0.75}>
          {xLabel}
        </text>
      </svg>
    </div>
  );
}
