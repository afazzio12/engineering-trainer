import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import type { SceneEvent } from './LoopScene';
import { SymbolShape } from './schematic';
import {
  CLIP_EVENTS,
  KNOB_STEPS,
  ampOut,
  ampResult,
  ampSetup,
  formatSignalVolts,
  inputEventNumber,
  knobVolts,
  noiseVolts,
  outputLimits,
  powerRatio,
  readDigital,
  signalSetup,
  switchVolts,
  wobble,
  type AmpSettings,
  type Clip,
} from '../sim/amps';
import { eventNumber, plain } from '../sim/power';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const RED = 'var(--fig-red)';
const BLUE = 'var(--fig-blue)';

type Config = Record<string, unknown> | undefined;

interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

const SW = 2.5;

/** A slider that steps through a short list of allowed values. */
function Steps({ label, values, value, show, onChange }: { label: string; values: number[]; value: number; show: (n: number) => string; onChange: (n: number) => void }) {
  return (
    <label className="mx-auto flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
      {`${label}: ${show(value)}`}
      <input type="range" className="w-full accent-ink" min={0} max={values.length - 1} step={1} value={Math.max(0, values.indexOf(value))} onChange={(e) => onChange(values[Number(e.target.value)])} />
    </label>
  );
}

/** A labelled bar, for a power. */
function Bar({ label, value, fraction }: { label: string; value: string; fraction: number }) {
  return (
    <div className="mx-auto mt-1.5 w-full max-w-xs text-sm">
      <div className="flex justify-between">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <div className="mt-0.5 h-2.5 overflow-hidden rounded-full bg-mist">
        <div className="h-full rounded-full" style={{ width: `${Math.max(1, Math.round(Math.min(1, Math.max(0, fraction)) * 100))}%`, background: INK, transition: 'width 200ms' }} />
      </div>
    </div>
  );
}

const wire = (d: string) => <path d={d} fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />;

function Along({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}>{children}</g>;
}

function Down({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) rotate(90)`}>{children}</g>;
}

const points = (xs: number[], ys: number[]) => xs.map((x, i) => `${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');

// ---------- Analog and digital: a dimmer next to a switch ----------

const SAMPLES = 90; // samples on each trace
const RATE = 30; // samples a second, so each trace shows the last 3 seconds
const EASE = 5; // how quickly the dimmer's trace follows the knob (per second): it glides, never jumps

/** A trace that has not been driven yet: a smooth hill for the dimmer and a few on-off steps for the switch. */
function demoTraces(supply: number): { analog: number[]; digital: number[] } {
  const analog: number[] = [];
  const digital: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const f = i / (SAMPLES - 1);
    analog.push(supply * (0.5 + 0.35 * Math.sin(2 * Math.PI * 1.2 * f)));
    digital.push((f > 0.18 && f < 0.42) || (f > 0.6 && f < 0.85) ? supply : 0);
  }
  return { analog, digital };
}

/**
 * Two signals side by side. On the left, a dimmer knob drives a lamp: its voltage can be any value
 * from 0 V to the supply, and its trace glides smoothly. On the right, a light switch drives a lamp:
 * its voltage is either 0 V or the whole supply, and its trace jumps between those two levels.
 *
 * Config:
 *   supply   the supply voltage (default 5)
 *   knob     where the knob starts, in percent: 0, 10 … 100 (default 50)
 *   on       true starts with the switch on
 *   noise    true adds a small wobble to both traces (8% of the supply) and an "Add noise" / "Remove noise"
 *            button; it starts on. The dimmer's value is changed by the noise; the switch is still read as
 *            plainly high or low (anything above half the supply counts as high).
 *   hide     true for questions: no voltage readouts and no status line
 *   still    true leaves out the slider and buttons; the traces show a fixed example
 *   expect   { analog: volts, digital: volts }: the two voltages at the start
 *
 * Events: `knob-<percent>` when the knob slider moves; `switch-on`, `switch-off`; `noise-on`, `noise-off`.
 */
export function SignalKindFigure({ config, interactive, onEvent }: FigureProps) {
  const start = signalSetup(config ?? {});
  const { supply } = start;
  const hide = config?.hide === true;
  const live = interactive && config?.still !== true;
  const canNoise = config?.noise === true;
  const [knob, setKnob] = useState(start.knob);
  const [on, setOn] = useState(start.on);
  const [noisy, setNoisy] = useState(start.noise);
  const [, redraw] = useReducer((n: number) => n + 1, 0);

  // The live traces, kept outside React state because they change many times a second.
  const sim = useRef({ analog: [] as number[], digital: [] as number[], level: knobVolts(start.knob, supply), count: 0, spare: 0 });
  const settings = useRef({ knob, on, noisy });
  settings.current = { knob, on, noisy };
  if (sim.current.analog.length === 0) {
    sim.current.analog = Array(SAMPLES).fill(knobVolts(start.knob, supply));
    sim.current.digital = Array(SAMPLES).fill(switchVolts(start.on, supply));
  }

  useEffect(() => {
    if (!live) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const s = sim.current;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      s.spare += dt;
      let added = false;
      while (s.spare >= 1 / RATE) {
        s.spare -= 1 / RATE;
        const { knob: k, on: o, noisy: n } = settings.current;
        // The dimmer's voltage moves a share of the way toward the knob's setting each sample: a smooth glide.
        s.level += (knobVolts(k, supply) - s.level) * (EASE / RATE);
        const wiggle = n ? noiseVolts(supply) : 0;
        s.analog.push(s.level + wiggle * wobble(s.count));
        s.digital.push(switchVolts(o, supply) + wiggle * wobble(s.count + 37));
        s.analog.shift();
        s.digital.shift();
        s.count++;
        added = true;
      }
      if (added) redraw();
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [live, supply]);

  let traces: { analog: number[]; digital: number[] };
  if (live) traces = sim.current;
  else {
    const demo = demoTraces(supply);
    const wiggle = noisy ? noiseVolts(supply) : 0;
    traces = { analog: demo.analog.map((v, i) => v + wiggle * wobble(i)), digital: demo.digital.map((v, i) => v + wiggle * wobble(i + 37)) };
  }

  function turn(percent: number) {
    setKnob(percent);
    onEvent?.(`knob-${eventNumber(percent)}`);
  }
  function flip() {
    setOn(!on);
    onEvent?.(on ? 'switch-off' : 'switch-on');
  }
  function toggleNoise() {
    setNoisy(!noisy);
    onEvent?.(noisy ? 'noise-off' : 'noise-on');
  }

  const analogVolts = knobVolts(knob, supply);
  const digitalVolts = switchVolts(on, supply);
  const wiggle = noiseVolts(supply);
  const level = readDigital(digitalVolts, supply);

  // Two scope panels, one under each part. Both run from 0 V (bottom) to the supply (top).
  const panel = (x0: number, values: number[], label: string) => {
    const x1 = x0 + 156;
    const top = 112;
    const bottom = 180;
    const py = (v: number) => bottom - ((bottom - top) * Math.min(1.15 * supply, Math.max(-0.15 * supply, v))) / supply;
    const xs = values.map((_, i) => x0 + 4 + ((x1 - x0 - 8) * i) / (SAMPLES - 1));
    return (
      <g>
        <rect x={x0} y={top - 10} width={x1 - x0} height={bottom - top + 20} rx={6} fill={FACE} stroke={INK} strokeWidth={1.5} />
        <line x1={x0} y1={py(supply)} x2={x1} y2={py(supply)} stroke={INK} strokeWidth={1} strokeDasharray="2 5" opacity={0.5} />
        <line x1={x0} y1={py(0)} x2={x1} y2={py(0)} stroke={INK} strokeWidth={1} strokeDasharray="2 5" opacity={0.5} />
        <text x={x0 - 4} y={py(supply) + 4} textAnchor="end" fontSize={11} fill={INK}>{`${plain(supply)} V`}</text>
        <text x={x0 - 4} y={py(0) + 4} textAnchor="end" fontSize={11} fill={INK}>
          0 V
        </text>
        <polyline points={points(xs, values.map(py))} fill="none" stroke={BLUE} strokeWidth={2.5} strokeLinejoin="round" />
        <text x={(x0 + x1) / 2} y={bottom + 28} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
          {label}
        </text>
      </g>
    );
  };

  // The knob's pointer sweeps from 135° left of straight up (off) to 135° right (full).
  const angle = ((-135 + 2.7 * knob) * Math.PI) / 180;
  const kx = 52;
  const ky = 50;

  const analogReading = noisy ? `${plain(analogVolts)} V ± ${plain(wiggle)} V` : `${plain(analogVolts)} V`;
  const digitalReading = noisy ? `${plain(digitalVolts)} V ± ${plain(wiggle)} V: ${level}` : `${plain(digitalVolts)} V: ${level}`;
  const status = noisy
    ? `Noise wobbles both traces. The dimmer's voltage is changed by it. The switch is still read as plainly ${level}.`
    : `The dimmer can sit at any voltage from 0 V to ${plain(supply)} V. The switch is either 0 V or ${plain(supply)} V, nothing between.`;
  const label = `Left: a dimmer knob drives a lamp. Its voltage trace glides smoothly and can take any value: an analog signal. Right: a light switch drives a lamp. Its trace jumps between only two levels, 0 V and ${plain(supply)} V: a digital signal.${hide ? '' : ` The dimmer is at ${analogReading}; the switch is ${on ? 'on' : 'off'}, at ${digitalReading}.`}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 236" className="mx-auto block w-full" role="img" aria-label={label}>
        {/* The dimmer: a round knob with a pointer, wired to a lamp. */}
        <circle cx={kx} cy={ky} r={20} fill={FACE} stroke={INK} strokeWidth={SW} />
        <line x1={kx} y1={ky} x2={kx + 15 * Math.sin(angle)} y2={ky - 15 * Math.cos(angle)} stroke={RED} strokeWidth={4} strokeLinecap="round" style={{ transition: 'all 200ms' }} />
        <circle cx={kx} cy={ky} r={3} fill={INK} />
        {wire(`M${kx + 20} ${ky} H110`)}
        <Along x={110} y={ky}>
          <SymbolShape kind="lamp" length={56} glow={knob / 100} />
        </Along>
        <text x={kx} y={ky + 38} textAnchor="middle" fontSize={12} fill={INK}>
          dimmer
        </text>
        <text x={138} y={ky + 38} textAnchor="middle" fontSize={12} fill={INK}>
          lamp
        </text>

        {/* The light switch, wired to a lamp. */}
        {wire(`M232 ${ky} H236`)}
        <Along x={236} y={ky}>
          <SymbolShape kind="switch" length={50} closed={on} />
        </Along>
        {wire(`M286 ${ky} H310`)}
        <Along x={310} y={ky}>
          <SymbolShape kind="lamp" length={56} glow={on ? 1 : 0} />
        </Along>
        <text x={261} y={ky + 38} textAnchor="middle" fontSize={12} fill={INK}>
          switch
        </text>
        <text x={338} y={ky + 38} textAnchor="middle" fontSize={12} fill={INK}>
          lamp
        </text>

        {panel(36, traces.analog, 'analog: any value')}
        {panel(236, traces.digital, 'digital: high or low')}
        {!hide && (
          <>
            <text x={114} y={228} textAnchor="middle" fontSize={13} fill={INK}>
              {analogReading}
            </text>
            <text x={314} y={228} textAnchor="middle" fontSize={13} fill={INK}>
              {digitalReading}
            </text>
          </>
        )}
      </svg>
      {!hide && (
        <p className="mt-1 mb-0 text-center text-sm" role="status">
          {status}
        </p>
      )}
      {live && (
        <div className="mt-2 flex flex-col items-center gap-2">
          <Steps label="Dimmer knob" values={KNOB_STEPS} value={knob} show={(n) => `${n}%`} onChange={turn} />
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" aria-pressed={on} onClick={flip} className={`rounded-full border px-4 py-2 text-sm font-medium ${on ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card text-ink'}`}>
              {on ? 'Switch off' : 'Switch on'}
            </button>
            {canNoise && (
              <button type="button" aria-pressed={noisy} onClick={toggleNoise} className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium text-ink">
                {noisy ? 'Remove noise' : 'Add noise'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- The amplifier ----------

const PANEL_TOP = 48;
const PANEL_BOTTOM = 160;
const IN_X = 6; // the input panel's left edge
const OUT_X = 274; // the output panel's left edge
const PANEL_W = 120;
const MID = (PANEL_TOP + PANEL_BOTTOM) / 2;
const CYCLES = 2;
const WAVE_POINTS = 121;

function railName(v: number): string {
  return v > 0 ? `+${plain(v)} V` : v < 0 ? `−${plain(-v)} V` : '0 V';
}

function clipSentence(clip: Clip, a: AmpSettings, transistor: boolean): string {
  const [bottom, top] = outputLimits(a);
  if (clip === 'none') return `Clean: the output has the input's shape, ${plain(a.gain)} times bigger${transistor ? ' and upside down' : ''}.`;
  if (clip === 'top') return `Clipping at the top: the output cannot rise above ${plain(top)} V, so its tops are flat.${transistor ? ' There the transistor is fully off.' : ''}`;
  if (clip === 'bottom') return `Clipping at the bottom: the output cannot fall below ${plain(bottom)} V, so its bottoms are flat.${transistor ? ' There the transistor is fully on.' : ''}`;
  return `Clipping at both: the output hits ${plain(top)} V and ${plain(bottom)} V, so its tops and bottoms are flat.`;
}

/**
 * An amplifier with its power supply, and two small scope screens: the input wave on the left and the
 * output wave on the right, drawn to the same volts scale so the output visibly grows.
 * The output is: resting voltage + gain × input, but it can never go past the supply rails, so a wave
 * that would go further is flattened there (clipped).
 *
 * Config:
 *   gain, gains     the voltage gain, or a list of gains for a slider, lowest first (default 10)
 *   input, inputs   the input's peak in volts (0.05 = 50 mV), or a list for a slider (default 0.1).
 *                   At most half the gap between the rails, so it fits its screen.
 *   rails           the supply rails, [low, high] in volts (default [0, 9]; [-9, 9] for a ± supply)
 *   rest, rests     the output's resting voltage with no input, or a list for a "Resting point" slider
 *                   (default: midway between the rails). Must be inside the rails.
 *   margin          how close the output can get to each rail, in volts (default 0: all the way)
 *   transistor      true draws a one-transistor stage (collector resistor, bias resistor, input capacitor)
 *                   in place of the triangle. Its output is upside down, as a real one's is. Rails must start at 0.
 *   power           true adds two bars comparing the power in the input and output waves, and says the
 *                   extra comes from the supply
 *   hide            true for questions: no readouts, no status line
 *   still           true leaves out the sliders
 *   expect          one set of readings, or a list: { gain?, input?, rest?, outPeak?, outHigh?, outLow?,
 *                   clipped: none | top | bottom | both }. outPeak is half the output's full swing:
 *                   (outHigh − outLow) ÷ 2, which is gain × input when nothing clips.
 *
 * Events: `slide` with `gain-<n>`, `input-<volts>` or `rest-<volts>`; then after every change one of
 * `clean`, `clip-top`, `clip-bottom`, `clip-both`.
 */
export function AmpFigure({ config, interactive, onEvent }: FigureProps) {
  const setup = ampSetup(config ?? {});
  const hide = config?.hide === true;
  const transistor = setup.transistor;
  const controlsOn = interactive && config?.still !== true && !hide;
  const [gain, setGain] = useState(setup.start.gain);
  const [input, setInput] = useState(setup.start.input);
  const [rest, setRest] = useState(setup.start.rest);

  const a: AmpSettings = { ...setup.start, gain, input, rest };
  const r = ampResult(a);
  const [low, high] = a.rails;
  const span = high - low;

  function change(next: AmpSettings, event: string) {
    setGain(next.gain);
    setInput(next.input);
    setRest(next.rest);
    onEvent?.('slide');
    onEvent?.(event);
    onEvent?.(CLIP_EVENTS[ampResult(next).clipped]);
  }

  // Both screens use the same volts per drawing unit: the gap between the rails fills a screen's height.
  const perVolt = (PANEL_BOTTOM - PANEL_TOP) / span;
  const outY = (v: number) => PANEL_BOTTOM - (v - low) * perVolt;
  const inY = (v: number) => MID - v * perVolt;
  const ts = Array.from({ length: WAVE_POINTS }, (_, i) => i / (WAVE_POINTS - 1));
  const vin = ts.map((t) => input * Math.sin(2 * Math.PI * CYCLES * t));
  const xsIn = ts.map((t) => IN_X + 4 + (PANEL_W - 8) * t);
  const xsOut = ts.map((t) => OUT_X + 4 + (PANEL_W - 8) * t);
  const inLine = points(xsIn, vin.map(inY));
  const outLine = points(xsOut, vin.map((v) => outY(ampOut(a, v, transistor))));
  const [bottom, top] = outputLimits(a);

  const screen = (x0: number, title: string, children: ReactNode) => (
    <g>
      <rect x={x0} y={PANEL_TOP - 6} width={PANEL_W} height={PANEL_BOTTOM - PANEL_TOP + 12} rx={6} fill={FACE} stroke={INK} strokeWidth={1.5} />
      <text x={x0 + PANEL_W / 2} y={PANEL_TOP - 12} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
        {title}
      </text>
      {children}
    </g>
  );
  const guide = (x0: number, y: number, text: string, dash = '2 5') => (
    <>
      <line x1={x0} y1={y} x2={x0 + PANEL_W} y2={y} stroke={INK} strokeWidth={1} strokeDasharray={dash} opacity={0.5} />
      <text x={x0 + PANEL_W - 4} y={y < MID ? y + 13 : y - 4} textAnchor="end" fontSize={11} fill={INK} opacity={0.8}>
        {text}
      </text>
    </>
  );

  const inText = formatSignalVolts(input);
  const ratio = powerRatio(a);
  const readout = r.clipped === 'none' ? `Input peak: ${inText} · Output peak: ${plain(r.outPeak)} V · Gain: ${plain(r.outPeak)} ÷ ${plain(input, 3)} = ${plain(r.outPeak / input)}` : `Input peak: ${inText} · Output: ${plain(r.low)} V to ${plain(r.high)} V · Gain: clipped`;
  const label = `${transistor ? 'A one-transistor amplifier' : 'An amplifier, drawn as a triangle'}, powered from a supply with rails at ${railName(low)} and ${railName(high)}. On the left, a screen shows the input: a small wave, ${inText} at its peak. On the right, a screen on the same scale shows the output${transistor ? ', upside down,' : ''} resting at ${plain(rest)} V.${hide ? '' : ` ${clipSentence(r.clipped, a, transistor)}`}`;

  // Where the amplifier part of the drawing sits.
  const RAIL_TOP = 16;
  const RAIL_BOT = 192;
  const cy = 118; // the transistor's middle
  const COLX = 226;
  const BARX = 208;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 204" className="mx-auto block w-full" role="img" aria-label={label}>
        {/* The supply rails. */}
        {wire(`M146 ${RAIL_TOP} H252 M146 ${RAIL_BOT} H252`)}
        <text x={258} y={RAIL_TOP + 4} fontSize={12} fill={INK}>{`${railName(high)} supply`}</text>
        <text x={258} y={RAIL_BOT + 4} fontSize={12} fill={INK}>
          {railName(low)}
        </text>

        {transistor ? (
          <>
            {/* Collector resistor from the top rail; the output is taken where it meets the collector. */}
            <Down x={COLX} y={RAIL_TOP}>
              <SymbolShape kind="resistor" length={56} />
            </Down>
            {wire(`M${COLX} 72 V${cy - 22} M${COLX} ${cy + 22} V${RAIL_BOT} M${COLX} 84 H${OUT_X}`)}
            <circle cx={COLX} cy={84} r={4} fill={INK} />
            {/* Bias resistor from the top rail into the base: it holds the transistor partly on. */}
            <Down x={182} y={RAIL_TOP}>
              <SymbolShape kind="resistor" length={56} />
            </Down>
            {wire(`M182 72 V${cy} M${IN_X + PANEL_W} ${cy} H132 M164 ${cy} H${BARX}`)}
            <Along x={132} y={cy}>
              <SymbolShape kind="capacitor" length={32} />
            </Along>
            <circle cx={182} cy={cy} r={4} fill={INK} />
            <text x={168} y={48} textAnchor="end" fontSize={11} fill={INK}>
              bias
            </text>
            {/* The transistor, drawn as in Chapter 7. */}
            <circle cx={COLX - 10} cy={cy} r={25} fill={FACE} stroke={INK} strokeWidth={SW} />
            <line x1={BARX} y1={cy - 14} x2={BARX} y2={cy + 14} stroke={INK} strokeWidth={SW * 1.6} strokeLinecap="round" />
            <path d={`M${BARX} ${cy - 7} L${COLX} ${cy - 22} M${BARX} ${cy + 7} L${COLX} ${cy + 22}`} fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
            <path d="M5 0 L-5 -5 L-5 5 Z" fill={INK} transform={`translate(${(BARX + (COLX - BARX) * 0.72).toFixed(1)} ${(cy + 7 + 15 * 0.72).toFixed(1)}) rotate(${((Math.atan2(15, COLX - BARX) * 180) / Math.PI).toFixed(1)})`} />
          </>
        ) : (
          <>
            {/* The amplifier block, fed from both rails. */}
            {wire(`M200 ${RAIL_TOP} V84 M200 ${RAIL_BOT} V124 M${IN_X + PANEL_W} ${MID} H160 M240 ${MID} H${OUT_X}`)}
            <path d={`M160 64 L160 144 L240 ${MID} Z`} fill={FACE} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
            <text x={186} y={MID + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>{`×${plain(gain)}`}</text>
          </>
        )}

        {screen(
          IN_X,
          'input',
          <>
            {guide(IN_X, inY(0), '0 V')}
            <polyline points={inLine} fill="none" stroke={BLUE} strokeWidth={2.5} strokeLinejoin="round" />
          </>,
        )}
        {screen(
          OUT_X,
          'output',
          <>
            {guide(OUT_X, outY(high), railName(high))}
            {guide(OUT_X, outY(low), railName(low))}
            {a.margin > 0 && (
              <>
                <line x1={OUT_X} y1={outY(top)} x2={OUT_X + PANEL_W} y2={outY(top)} stroke={RED} strokeWidth={1} strokeDasharray="4 4" opacity={0.6} />
                <line x1={OUT_X} y1={outY(bottom)} x2={OUT_X + PANEL_W} y2={outY(bottom)} stroke={RED} strokeWidth={1} strokeDasharray="4 4" opacity={0.6} />
              </>
            )}
            <line x1={OUT_X} y1={outY(rest)} x2={OUT_X + PANEL_W} y2={outY(rest)} stroke={INK} strokeWidth={1} strokeDasharray="6 4" opacity={0.35} />
            <polyline points={outLine} fill="none" stroke={r.clipped === 'none' || hide ? BLUE : RED} strokeWidth={2.5} strokeLinejoin="round" />
          </>,
        )}
      </svg>
      {!hide && (
        <>
          <p className="mt-0 mb-0 text-center text-sm">{readout}</p>
          <p className="mt-1 mb-0 text-center text-sm font-medium" role="status" style={r.clipped === 'none' ? undefined : { color: RED }}>
            {clipSentence(r.clipped, a, transistor)}
          </p>
        </>
      )}
      {!hide && config?.power === true && (
        <>
          <Bar label="Power in the input wave" value="×1" fraction={Math.min(1, 1 / Math.max(1, ratio))} />
          <Bar label="Power in the output wave" value={`×${plain(ratio, ratio < 10 ? 1 : 0)}`} fraction={Math.min(1, ratio / Math.max(1, ratio))} />
          <p className="mt-1 mb-0 text-center text-sm">{`The extra energy is not made from nothing: it is drawn from the ${railName(high)} supply.`}</p>
        </>
      )}
      {controlsOn && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {setup.gains.length > 1 && <Steps label="Gain" values={setup.gains} value={gain} show={(n) => `×${plain(n)}`} onChange={(n) => change({ ...a, gain: n }, `gain-${eventNumber(n)}`)} />}
          {setup.inputs.length > 1 && <Steps label="Input size (peak)" values={setup.inputs} value={input} show={formatSignalVolts} onChange={(n) => change({ ...a, input: n }, `input-${inputEventNumber(n)}`)} />}
          {setup.rests.length > 1 && <Steps label="Resting point" values={setup.rests} value={rest} show={(n) => `${plain(n)} V`} onChange={(n) => change({ ...a, rest: n }, `rest-${eventNumber(n)}`)} />}
        </div>
      )}
    </div>
  );
}
