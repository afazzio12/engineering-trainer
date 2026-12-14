import { useState } from 'react';
import type { SceneEvent } from './LoopScene';
import { formatOhms } from '../sim/bands';
import { flybackOff, flybackOn, flybackSetup, isUseless, pullReading, pullSetup, relayLit, relayLoads, type DiodeWay, type FlybackOff, type Pull, type RelayLoad } from '../sim/loads';
import { plain } from '../sim/power';

const INK = 'var(--fig-ink)';
const BLUE = 'var(--fig-blue)';
const RED = 'var(--fig-red)';
const FACE = 'var(--fig-face)';
const PART = 'var(--fig-part)';
const GREEN = 'var(--color-leaf)';
const AMBER = '#f59e0b';

type Config = Record<string, unknown> | undefined;

interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

const volts = (v: number) => `${plain(v, 1)} V`;

/** One of a group of buttons where exactly one is chosen. */
function Choice({ chosen, onClick, children }: { chosen: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-pressed={chosen} onClick={onClick} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${chosen ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card text-ink'}`}>
      {children}
    </button>
  );
}

/** A plain button that does something once. */
function Action({ onClick, children, strong = false }: { onClick: () => void; children: string; strong?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${strong ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card text-ink'}`}>
      {children}
    </button>
  );
}

/** Dashes that march along a path, to show which way current is going. */
function Flow({ d, color = BLUE, fade = false }: { d: string; color?: string; fade?: boolean }) {
  return (
    <path d={d} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="6 9" opacity={0.9}>
      <animate attributeName="stroke-dashoffset" from={15} to={0} dur="0.5s" repeatCount="indefinite" />
      {fade && <animate attributeName="opacity" from={0.95} to={0.25} dur="2.5s" fill="freeze" />}
    </path>
  );
}

/** A zigzag resistor drawn down a vertical wire, centered on (x, y). */
function zigzagDown(x: number, y: number, half = 20, wide = 7): string {
  let d = `M${x} ${y - half}`;
  for (let i = 0; i < 6; i++) d += ` L${x + (i % 2 === 0 ? wide : -wide)} ${y - half + (half * 2 * (i + 0.5)) / 6}`;
  return `${d} L${x} ${y + half}`;
}

/** A coil drawn down a vertical wire: a row of bumps from y1 to y2. */
function coilDown(x: number, y1: number, y2: number, bumps = 5): string {
  const step = (y2 - y1) / bumps;
  let d = `M${x} ${y1}`;
  for (let i = 0; i < bumps; i++) d += ` a${step / 2} ${step / 2} 0 0 1 0 ${step}`;
  return d;
}

function Ground({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 14} ${y} H${x + 14} M${x - 9} ${y + 6} H${x + 9} M${x - 4} ${y + 12} H${x + 4}`} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />;
}

// ---------- Flyback: a coil's kick when it is switched off, and the diode that tames it ----------

type Phase = 'idle' | 'on' | 'off';

const DIODE_EVENT: Record<DiodeWay, string> = { none: 'diode-removed', correct: 'diode-correct', backward: 'diode-backward' };

/**
 * A coil (a motor or a relay coil) switched from below by a transistor used as a switch,
 * with a scope-style trace of the voltage at the switch underneath.
 * With no diode, switching off makes that voltage leap far above the supply.
 * With a diode across the coil, the coil's current coasts round through the diode instead,
 * and the voltage rises only to the supply plus the diode's forward voltage.
 * A diode fitted backward is a short round the coil: the coil never runs.
 *
 * Config:
 *   supply      the supply voltage (default 12)
 *   spike       how high the voltage leaps with no diode (default ten times the supply; at least three times)
 *   spikeText   how the picture words that spike, such as "over 100 V" (default "about <spike> V")
 *   diode       'none' | 'correct' | 'backward' | 'choose' (default none).
 *               'choose' gives the learner three buttons: no diode, stripe toward +, stripe toward the switch.
 *   startDiode  with diode: choose, the diode fitted to begin with (default none)
 *   vf          the diode's forward voltage (default 0.7)
 *   load        a short name for the coil, such as "motor" or "relay coil" (default "coil")
 *   damage      true: a spike above `rating` ruins the transistor, and a "Fit a new transistor" button appears
 *   rating      with damage: the most voltage the transistor can stand (default 40)
 *   start       'off' (default) | 'on' | 'switched-off': 'switched-off' starts just after a switch-off,
 *               with the spike or the clamped bump already on the trace
 *   still       true: no buttons (for a picture that only illustrates)
 *   hide        true for questions: the circuit only, with no trace, no current shown and no status line
 *   expect      { peak: { none: volts, correct: volts, backward: volts } }: checked against the model
 *
 * Events: `switch-on` then `running` or `short`; `switch-off` then `spike` (no diode) or `clamped`
 * (diode the right way) and `damaged` if the transistor is ruined; `replaced`;
 * `diode-correct`, `diode-backward`, `diode-removed`. All are sent at once on the tap.
 */
export function FlybackFigure({ config, interactive, onEvent }: FigureProps) {
  const begin = flybackSetup(config ?? {});
  const hide = config?.hide === true;
  const live = interactive && !hide && config?.still !== true;
  const canChoose = config?.diode === 'choose';
  const load = typeof config?.load === 'string' && config.load ? config.load : 'coil';
  const spikeText = typeof config?.spikeText === 'string' && config.spikeText ? config.spikeText : `about ${plain(begin.spike)} V`;
  const startKick = config?.start === 'switched-off' && begin.diode !== 'backward' ? flybackOff(begin) : null;

  const [diode, setDiode] = useState<DiodeWay>(begin.diode);
  const [phase, setPhase] = useState<Phase>(config?.start === 'on' ? 'on' : config?.start === 'switched-off' ? 'off' : 'idle');
  const [kick, setKick] = useState<FlybackOff | null>(startKick);
  const [damaged, setDamaged] = useState(startKick?.damaged ?? false);

  const setup = { ...begin, diode };
  const on = phase === 'on';
  const state = flybackOn(setup);
  const running = on && state.runs;
  const short = on && state.short;

  function switchOn() {
    if (damaged) return;
    setPhase('on');
    setKick(null);
    onEvent?.('switch-on');
    onEvent?.(state.short ? 'short' : 'running');
  }
  function switchOff() {
    setPhase('off');
    onEvent?.('switch-off');
    if (!state.runs) return setKick(null);
    const k = flybackOff(setup);
    setKick(k);
    if (k.spike) onEvent?.('spike');
    if (k.clamped) onEvent?.('clamped');
    if (k.damaged) {
      setDamaged(true);
      onEvent?.('damaged');
    }
  }
  function fit(way: DiodeWay) {
    setDiode(way);
    setKick(null);
    onEvent?.(DIODE_EVENT[way]);
    if (on) onEvent?.(way === 'backward' ? 'short' : 'running');
  }
  function replace() {
    setDamaged(false);
    setKick(null);
    setPhase('idle');
    onEvent?.('replaced');
  }

  let status: string;
  if (short) status = `The diode is backward. Current pours straight through it and the switch, round the ${load}. The ${load} gets nothing, and the diode and transistor overheat.`;
  else if (running) status = `Switch on: current flows through the ${load}, and the switch holds the voltage below it at about 0 V.`;
  else if (kick?.spike) status = `Switch off, no diode: the coil forces its current onward, and the voltage at the switch leaps to ${spikeText}.${damaged ? ` The transistor can stand only ${plain(begin.rating)} V. It is damaged.` : ''}`;
  else if (kick?.clamped) status = `Switch off, with the diode: the coil's current coasts round through the diode and dies away. The voltage rises only to about ${volts(kick.peak)}.`;
  else if (phase === 'off' && diode === 'backward') status = `Switch off: the short stops. The ${load} never carried current, so there is no kick.`;
  else status = `The switch is off. No current flows, and the voltage at the switch sits at the supply: ${volts(begin.supply)}.`;

  const diodeWords = diode === 'none' ? 'No diode is fitted.' : diode === 'correct' ? 'A diode sits across the coil, its stripe toward the supply.' : 'A diode sits across the coil, its stripe toward the switch.';
  const label = `A ${load} between a ${volts(begin.supply)} supply and a transistor switch to ground. ${diodeWords}${hide ? '' : ` ${status}`}`;

  // The scope trace.
  const top = begin.supply * 2.5;
  const y = (v: number) => 122 - (Math.min(v, top) / top) * 100;
  const ys = y(begin.supply);
  const y0 = y(0);
  let trace: string;
  if (phase === 'idle') trace = `M56 ${ys} H384`;
  else if (phase === 'on') trace = `M56 ${ys} H150 V${y0} H384`;
  else if (kick?.spike) trace = `M56 ${y0} H180 L183 6 L188 ${ys - 30} Q194 ${ys} 236 ${ys} H384`;
  else if (kick?.clamped) trace = `M56 ${y0} H180 V${y(kick.peak) - 3} H232 L250 ${ys} H384`;
  else trace = `M56 ${y0} H180 V${ys} H384`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 190" className="mx-auto block w-full" role="img" aria-label={label}>
        {/* The supply rail, the coil, the switch and ground. */}
        <path d={`M112 26 H${diode === 'none' ? 170 : 250} M170 26 V38 M170 88 V114 M170 146 V164`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <path d={coilDown(170, 38, 88)} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <text x={104} y={31} textAnchor="end" fontSize={13} fontWeight={700} fill={INK}>
          {`+${volts(begin.supply)}`}
        </text>
        <text x={150} y={67} textAnchor="end" fontSize={12} fill={INK}>
          {load}
        </text>
        <Ground x={170} y={164} />

        {/* The diode across the coil. Drawn the right way round (stripe at the top), and turned over when it is backward. */}
        {diode !== 'none' && (
          <g>
            <path d="M170 100 H250 V26" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            <g transform={diode === 'backward' ? 'translate(0 126) scale(1 -1)' : undefined}>
              <path d="M239 74 H261 L250 54 Z" fill={FACE} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
              <path d="M238 54 H262" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
            </g>
            <text x={268} y={61} fontSize={12} fill={INK}>
              diode
            </text>
            <text x={268} y={75} fontSize={10.5} fill={INK} opacity={0.8}>
              {diode === 'correct' ? 'stripe toward +' : 'stripe toward switch'}
            </text>
          </g>
        )}

        {/* Where the current is going. */}
        {!hide && running && <Flow d="M112 26 H170 V164" />}
        {!hide && short && <Flow d="M112 26 H250 V100 H170 V164" color={RED} />}
        {!hide && kick?.clamped && <Flow d="M170 30 V100 H250 V26 H170" fade />}

        {/* The transistor, drawn as the switch it is being used as. */}
        <line x1={170} y1={146} x2={on ? 170 : 153} y2={on ? 114 : 119} stroke={damaged ? RED : INK} strokeWidth={3.4} strokeLinecap="round" />
        <circle cx={170} cy={114} r={4} fill={FACE} stroke={damaged ? RED : INK} strokeWidth={2.4} />
        <circle cx={170} cy={146} r={4} fill={FACE} stroke={damaged ? RED : INK} strokeWidth={2.4} />
        <text x={186} y={128} fontSize={12} fill={damaged ? RED : INK} fontWeight={damaged ? 700 : 400}>
          {damaged ? 'transistor: damaged' : 'transistor switch'}
        </text>
        {!hide && (
          <text x={186} y={143} fontSize={11} fill={INK} opacity={0.8}>
            {on ? 'on' : 'off'}
          </text>
        )}

        {/* The point the trace below is measured at. */}
        <circle cx={170} cy={100} r={4.6} fill={INK} />
        {!hide && (
          <text x={158} y={104} textAnchor="end" fontSize={11} fill={INK}>
            measured here
          </text>
        )}
      </svg>

      {!hide && (
        <svg viewBox="0 0 400 146" className="mx-auto block w-full" role="img" aria-label={`A trace of the voltage at the switch over time. ${status}`}>
          <text x={56} y={14} fontSize={12} fontWeight={700} fill={INK}>
            Voltage at the switch
          </text>
          <path d={`M56 22 V${y0} H384`} fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
          <path d={`M56 ${ys} H384`} stroke={INK} strokeWidth={1} strokeDasharray="3 5" opacity={0.5} />
          <text x={50} y={y0 + 4} textAnchor="end" fontSize={11} fill={INK}>
            0 V
          </text>
          <text x={50} y={ys + 4} textAnchor="end" fontSize={11} fill={INK}>
            {volts(begin.supply)}
          </text>
          <text x={384} y={140} textAnchor="end" fontSize={11} fill={INK} opacity={0.8}>
            time →
          </text>
          <path d={trace} fill="none" stroke={kick?.spike ? RED : BLUE} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
          {phase === 'on' && (
            <text x={150} y={140} textAnchor="middle" fontSize={11} fill={INK}>
              switched on
            </text>
          )}
          {phase === 'off' && (
            <text x={180} y={140} textAnchor="middle" fontSize={11} fill={INK}>
              switched off
            </text>
          )}
          {kick?.spike && (
            <text x={194} y={16} fontSize={12} fontWeight={700} fill={RED}>
              {`↑ off the scale: ${spikeText}`}
            </text>
          )}
          {kick?.clamped && (
            <text x={206} y={y(kick.peak) - 10} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
              {volts(kick.peak)}
            </text>
          )}
        </svg>
      )}

      {!hide && (
        <p className={`mt-0 mb-0 text-center text-sm ${short || damaged ? 'text-clay' : ''}`} role="status">
          {status}
        </p>
      )}
      {live && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {damaged ? (
            <Action onClick={replace} strong>
              Fit a new transistor
            </Action>
          ) : (
            <Action onClick={on ? switchOff : switchOn} strong>
              {on ? 'Switch off' : 'Switch on'}
            </Action>
          )}
          {canChoose && (
            <div className="flex flex-wrap justify-center gap-2">
              <Choice chosen={diode === 'none'} onClick={() => fit('none')}>
                No diode
              </Choice>
              <Choice chosen={diode === 'correct'} onClick={() => fit('correct')}>
                Diode: stripe toward +
              </Choice>
              <Choice chosen={diode === 'backward'} onClick={() => fit('backward')}>
                Diode: stripe toward the switch
              </Choice>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Relay: an electromagnet that works a switch in a separate circuit ----------

type RelayPart = 'coil' | 'common' | 'no' | 'nc';

const PART_WORDS: Record<RelayPart, string> = {
  coil: 'The coil: an electromagnet. Current through it pulls the arm across.',
  common: 'The common terminal: the hinge end of the moving arm. It always connects to one contact or the other.',
  no: 'The normally-open contact (NO): open while the coil is at rest, and closed while it is energized.',
  nc: 'The normally-closed contact (NC): closed while the coil is at rest, and open while it is energized.',
};

function LoadShape({ load, x, y, lit, stroke }: { load: RelayLoad; x: number; y: number; lit: boolean; stroke: string }) {
  return (
    <g>
      {lit && load.kind === 'lamp' && <circle cx={x} cy={y} r={19} fill={AMBER} opacity={0.3} />}
      <circle cx={x} cy={y} r={11} fill={lit ? (load.kind === 'lamp' ? AMBER : 'var(--fig-part-blue)') : PART} stroke={stroke} strokeWidth={2.6} />
      {load.kind === 'lamp' ? (
        <path d={`M${x - 7} ${y - 7} L${x + 7} ${y + 7} M${x - 7} ${y + 7} L${x + 7} ${y - 7}`} stroke={lit ? '#14213d' : stroke} strokeWidth={2} strokeLinecap="round" />
      ) : (
        <text x={x} y={y + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
          M
        </text>
      )}
      {lit && load.kind === 'motor' && (
        <path d={`M${x - 16} ${y - 6} A17 17 0 0 1 ${x + 10} ${y - 14} M${x + 10} ${y - 14} l-7 -1 M${x + 10} ${y - 14} l-2 7`} fill="none" stroke={BLUE} strokeWidth={2.2} strokeLinecap="round">
          <animateTransform attributeName="transform" type="rotate" from={`0 ${x} ${y}`} to={`360 ${x} ${y}`} dur="1.2s" repeatCount="indefinite" />
        </path>
      )}
      <text x={x} y={y + 26} textAnchor="middle" fontSize={11} fill={INK}>
        {load.label}
      </text>
    </g>
  );
}

/**
 * A relay drawn with its case open. On the left, a control circuit: a small battery,
 * a button and the relay's coil. On the right, across a visible gap, a second circuit
 * with its own supply: a moving arm (hinged at the common terminal) that rests on the
 * normally-closed contact and is pulled over to the normally-open contact while the coil is energized.
 *
 * Config:
 *   control   the control circuit's voltage (default 5)
 *   supply    the switched circuit's voltage (default 12)
 *   loads     { no: { id, label, kind }, nc: { id, label, kind } }: a load on either contact or both.
 *             `kind` is lamp (default) or motor. The `no` load works only while the coil is energized,
 *             the `nc` load only while it is at rest.
 *   names     true prints "coil", "common", "NO" and "NC" on the drawing, with a line saying what NO and NC stand for
 *   trace     true: the learner taps either circuit (or the buttons under the picture) to light up all of it
 *   tap       true: the learner taps the coil, the common terminal or either contact to be told what it is
 *   start     'off' (default) | 'on': whether the coil starts energized
 *   still     true: no "Press the button" control
 *   hide      true for questions: loads are drawn unlit, with no status line and no controls.
 *             The arm is still drawn where `start` puts it. Not with names, trace or tap.
 *   expect    { off: [ids working at rest], on: [ids working when energized] }: checked against the model
 *
 * Events: `energized` or `released` on each press, then `lit-<id>` or `dark-<id>` for every load;
 * `trace-control`, `trace-load`; `part-coil`, `part-common`, `part-no`, `part-nc`.
 */
export function RelayFigure({ config, interactive, onEvent }: FigureProps) {
  const loads = relayLoads(config ?? {});
  const hide = config?.hide === true;
  const live = interactive && !hide;
  const names = config?.names === true;
  const canTrace = live && config?.trace === true;
  const canTap = live && config?.tap === true && !canTrace;
  const controlVolts = typeof config?.control === 'number' ? config.control : 5;
  const supplyVolts = typeof config?.supply === 'number' ? config.supply : 12;

  const [energized, setEnergized] = useState(config?.start === 'on');
  const [clicked, setClicked] = useState(false);
  const [traced, setTraced] = useState<'control' | 'load' | null>(null);
  const [picked, setPicked] = useState<RelayPart | null>(null);

  const lit = hide ? [] : relayLit(loads, energized);
  const all = [loads.no, loads.nc].filter((l): l is RelayLoad => !!l);

  function press() {
    const next = !energized;
    setEnergized(next);
    setClicked(true);
    onEvent?.(next ? 'energized' : 'released');
    const now = relayLit(loads, next);
    for (const l of all) onEvent?.(`${now.includes(l.id) ? 'lit' : 'dark'}-${l.id}`);
  }
  function trace(which: 'control' | 'load') {
    setTraced(which);
    onEvent?.(`trace-${which}`);
  }
  function pick(part: RelayPart) {
    setPicked(part);
    onEvent?.(`part-${part}`);
  }

  const cStroke = traced === 'control' ? BLUE : INK;
  const lStroke = traced === 'load' ? GREEN : INK;
  const cWide = traced === 'control' ? 4.4 : 3;
  const lWide = traced === 'load' ? 4.4 : 3;
  const tip = energized ? { x: 195, y: 99 } : { x: 235, y: 99 };

  const loadWords = all.map((l) => `The ${l.label} is ${lit.includes(l.id) ? (l.kind === 'motor' ? 'running' : 'lit') : 'off'}.`).join(' ');
  let status = energized ? `Coil energized: the electromagnet pulls the arm over to the normally-open contact. ${loadWords}` : `Coil at rest: a spring holds the arm on the normally-closed contact. ${loadWords}`;
  if (traced === 'control') status = 'The control circuit: its battery, the button and the coil. It goes no further than the coil.';
  if (traced === 'load') status = 'The switched circuit: its own supply, the arm, the contacts and the load. No wire joins it to the control circuit.';
  if (picked) status = PART_WORDS[picked];

  const label = `A relay with its case open. On the left a ${volts(controlVolts)} battery, a button and the coil. On the right, a separate ${volts(supplyVolts)} circuit through the relay's contacts${all.length ? ` to ${all.map((l) => `a ${l.label}`).join(' and ')}` : ''}.${hide ? '' : ` ${status}`}`;
  const tapProps = (part: RelayPart, name: string) => ({
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `Tap to name this part (${name})`,
    style: { cursor: 'pointer' },
    onClick: () => pick(part),
    onKeyDown: (e: { key: string }) => e.key === 'Enter' && pick(part),
  });
  const ring = (part: RelayPart, x: number, yy: number, w: number, h: number) => picked === part && <rect x={x} y={yy} width={w} height={h} rx={8} fill="none" stroke={AMBER} strokeWidth={3} />;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 214" className="mx-auto block w-full" role="img" aria-label={label}>
        {/* The relay's case. */}
        <rect x={112} y={60} width={152} height={128} rx={12} fill="none" stroke={INK} strokeWidth={1.4} strokeDasharray="6 5" opacity={0.6} />
        <text x={118} y={202} fontSize={11} fill={INK} opacity={0.8}>
          relay
        </text>

        {/* The control circuit: battery, button, coil. */}
        <g fill="none" stroke={cStroke} strokeWidth={cWide} strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 106 V40 H60 M88 40 H140 V78 M140 142 V190 H28 V118" />
          <path d="M16 106 H40" />
          <path d="M21 118 H35" strokeWidth={cWide + 2.5} />
          <path d={energized ? 'M58 37 H90 M74 37 V27' : 'M58 29 H90 M74 29 V19'} />
          <rect x={126} y={78} width={28} height={64} rx={4} fill={FACE} />
          <path d="M126 88 L154 94 M126 100 L154 106 M126 112 L154 118 M126 124 L154 130" strokeWidth={2} />
        </g>
        <circle cx={60} cy={40} r={3.6} fill={FACE} stroke={cStroke} strokeWidth={2.2} />
        <circle cx={88} cy={40} r={3.6} fill={FACE} stroke={cStroke} strokeWidth={2.2} />
        <text x={44} y={102} fontSize={12} fontWeight={700} fill={INK}>
          +
        </text>
        <text x={44} y={124} fontSize={12} fill={INK}>
          {volts(controlVolts)}
        </text>
        <text x={74} y={60} textAnchor="middle" fontSize={11} fill={INK}>
          button
        </text>

        {/* The switched circuit: its own supply, the arm, the two contacts and the loads. */}
        <g fill="none" stroke={lStroke} strokeWidth={lWide} strokeLinecap="round" strokeLinejoin="round">
          <path d="M372 108 V30 H192 V92" />
          <path d="M238 92 V66 H372" />
          <path d="M372 120 V200 H215 V168" />
          <path d="M360 108 H384" />
          <path d="M365 120 H379" strokeWidth={lWide + 2.5} />
          <line x1={215} y1={168} x2={tip.x} y2={tip.y} strokeWidth={lWide + 0.8} style={{ transition: 'all 200ms' }} />
        </g>
        <circle cx={372} cy={66} r={4.2} fill={lStroke} />
        <circle cx={192} cy={95} r={4.4} fill={FACE} stroke={lStroke} strokeWidth={2.4} />
        <circle cx={238} cy={95} r={4.4} fill={FACE} stroke={lStroke} strokeWidth={2.4} />
        <circle cx={215} cy={168} r={4.8} fill={lStroke} />
        <text x={352} y={104} textAnchor="end" fontSize={12} fontWeight={700} fill={INK}>
          +
        </text>
        <text x={356} y={136} textAnchor="end" fontSize={12} fill={INK}>
          {volts(supplyVolts)}
        </text>
        {loads.no && <LoadShape load={loads.no} x={268} y={30} lit={lit.includes(loads.no.id)} stroke={lStroke} />}
        {loads.nc && <LoadShape load={loads.nc} x={310} y={66} lit={lit.includes(loads.nc.id)} stroke={lStroke} />}

        {/* The pull of the electromagnet, and the click of the arm. */}
        {energized && !hide && <path d="M160 100 H180 M160 112 H176 M160 124 H172" stroke={BLUE} strokeWidth={2} strokeLinecap="round" strokeDasharray="3 4" />}
        {clicked && !hide && (
          <text key={String(energized)} x={215} y={84} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
            click
            <animate attributeName="opacity" from={1} to={0} dur="1.4s" fill="freeze" />
          </text>
        )}

        {(names || picked === 'coil') && (
          <text x={148} y={162} fontSize={11} fontWeight={700} fill={INK}>
            coil
          </text>
        )}
        {(names || picked === 'no') && (
          <text x={184} y={84} textAnchor="end" fontSize={11} fontWeight={700} fill={INK}>
            NO
          </text>
        )}
        {(names || picked === 'nc') && (
          <text x={246} y={116} fontSize={11} fontWeight={700} fill={INK}>
            NC
          </text>
        )}
        {(names || picked === 'common') && (
          <text x={204} y={176} textAnchor="end" fontSize={11} fontWeight={700} fill={INK}>
            common
          </text>
        )}

        {canTrace && (
          <g>
            <rect x={4} y={8} width={166} height={196} fill="transparent" role="button" tabIndex={0} aria-label="Tap to light up the control circuit" style={{ cursor: 'pointer' }} onClick={() => trace('control')} onKeyDown={(e) => e.key === 'Enter' && trace('control')} />
            <rect x={180} y={8} width={216} height={202} fill="transparent" role="button" tabIndex={0} aria-label="Tap to light up the switched circuit" style={{ cursor: 'pointer' }} onClick={() => trace('load')} onKeyDown={(e) => e.key === 'Enter' && trace('load')} />
          </g>
        )}
        {canTap && (
          <g>
            {ring('coil', 120, 72, 40, 76)}
            {ring('no', 176, 80, 30, 30)}
            {ring('nc', 224, 80, 30, 30)}
            {ring('common', 199, 152, 32, 32)}
            <rect x={120} y={72} width={40} height={76} fill="transparent" {...tapProps('coil', 'in the control circuit')} />
            <rect x={176} y={80} width={30} height={30} fill="transparent" {...tapProps('no', 'the contact nearer the coil')} />
            <rect x={224} y={80} width={30} height={30} fill="transparent" {...tapProps('nc', 'the contact farther from the coil')} />
            <rect x={199} y={152} width={32} height={32} fill="transparent" {...tapProps('common', 'the hinge of the arm')} />
          </g>
        )}
      </svg>
      {names && !hide && <p className="mt-0 mb-1 text-center text-xs text-ink-soft">NO = normally open · NC = normally closed</p>}
      {!hide && (
        <p className="mt-0 mb-0 text-center text-sm" role="status">
          {status}
        </p>
      )}
      {live && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {config?.still !== true && (
            <Action onClick={press} strong>
              {energized ? 'Release the button' : 'Press the button'}
            </Action>
          )}
          {canTrace && (
            <div className="flex flex-wrap justify-center gap-2">
              <Choice chosen={traced === 'control'} onClick={() => trace('control')}>
                Show the control circuit
              </Choice>
              <Choice chosen={traced === 'load'} onClick={() => trace('load')}>
                Show the switched circuit
              </Choice>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Pull: a button, an input pin, and the resistor that gives it a resting state ----------

const PULL_EVENT: Record<Pull, string> = { none: 'chose-none', up: 'chose-up', down: 'chose-down' };

/**
 * A push button feeding an input pin, between a supply rail and a 0 V rail, with the
 * input's voltage printed on its wire. A pull-up resistor ties the input to the supply
 * and a pull-down ties it to 0 V, so the input has a definite reading while the button is up.
 * With no resistor the released input floats: every reading is a different meaningless number.
 *
 * Config:
 *   supply         the supply voltage (default 5)
 *   resistor       'none' | 'up' | 'down' | 'choose' (default none).
 *                  'choose' gives the learner three buttons: no resistor, pull-up, pull-down.
 *   startResistor  with resistor: choose, the one fitted to begin with (default none)
 *   ohms           the resistor's value (default 10,000)
 *   button         'to-ground' | 'to-supply': the rail the button joins the input to
 *                  (default: to-supply with a pull-down, otherwise to-ground)
 *   allowUseless   true lets a question show a pull-up with a button to supply (or a pull-down with a button
 *                  to ground), where pressing changes nothing. Otherwise the checker rejects that pairing.
 *   start          'released' (default) | 'pressed'
 *   current        true prints the current through the resistor while it flows (supply ÷ ohms)
 *   words          true prints "high" or "low" beside the reading ("undefined" in the band between)
 *   high, low      the fractions of the supply at or above which the input counts as high (default 0.7)
 *                  and at or below which it counts as low (default 0.3)
 *   floats         the readings a floating input steps through (default: a fixed made-up list scaled to the supply,
 *                  for 5 V: 1.8, 0.4, 3.9, 2.6, 0.7, 4.7, 2.2)
 *   still          true: no buttons
 *   hide           true for questions: the reading is printed as "? V", with no word, status line or controls
 *   expect         { pressed: volts, released: volts or "floating", milliamps: current while pressed }: checked against the model
 *
 * Events: `press`, `release`, `read-again`, `chose-up`, `chose-down`, `chose-none`; then after every change
 * `floating` when nothing sets the input, otherwise `reading-high`, `reading-low` or `reading-undefined`.
 */
export function PullFigure({ config, interactive, onEvent }: FigureProps) {
  const begin = pullSetup(config ?? {});
  const hide = config?.hide === true;
  const live = interactive && !hide && config?.still !== true;
  const canChoose = config?.resistor === 'choose';
  const showCurrent = config?.current === true;
  const showWords = config?.words === true;

  const [resistor, setResistor] = useState<Pull>(begin.resistor);
  const [pressed, setPressed] = useState(config?.start === 'pressed');
  const [reads, setReads] = useState(0);

  const setup = { ...begin, resistor };
  const reading = pullReading(setup, pressed, reads);
  const useless = isUseless(resistor, begin.button);

  function report(r: Pull, p: boolean, n: number) {
    const now = pullReading({ ...begin, resistor: r }, p, n);
    onEvent?.(now.floating ? 'floating' : `reading-${now.level}`);
  }
  function toggle() {
    setPressed(!pressed);
    onEvent?.(pressed ? 'release' : 'press');
    report(resistor, !pressed, reads);
  }
  function readAgain() {
    setReads(reads + 1);
    onEvent?.('read-again');
    report(resistor, pressed, reads + 1);
  }
  function choose(r: Pull) {
    setResistor(r);
    onEvent?.(PULL_EVENT[r]);
    report(r, pressed, reads);
  }

  const toGround = begin.button === 'to-ground';
  const railName = toGround ? '0 V' : `the ${volts(begin.supply)} supply`;
  let status: string;
  if (reading.floating) status = 'Nothing sets the input\'s voltage. It is floating: this reading means nothing, and the next one will differ.';
  else if (pressed) {
    status = `Pressed: the button joins the input straight to ${railName}. It reads ${volts(reading.volts)}.`;
    if (useless) status += ' It read that before the press too: this resistor pulls the same way as the button.';
    else if (showCurrent && reading.milliamps > 0) status += ` ${plain(reading.milliamps, 3)} mA flows through the resistor.`;
  } else status = `Released: the pull-${resistor} resistor holds the input at ${volts(reading.volts)}.`;

  const resistorWords = resistor === 'none' ? 'No resistor is fitted.' : `A ${formatOhms(begin.ohms)} pull-${resistor} resistor joins the input to ${resistor === 'up' ? 'the supply' : '0 V'}.`;
  const label = `A push button between an input pin and ${railName}, on a ${volts(begin.supply)} supply. ${resistorWords} The button is ${pressed ? 'pressed' : 'up'}.${hide ? '' : ` ${status}`}`;

  // The button's column runs from the input wire to its rail; the resistor's column to the rail it pulls to.
  const bRail = toGround ? 186 : 28;
  const bMid = (107 + bRail) / 2;
  const rRail = resistor === 'up' ? 28 : 186;
  const rMid = (107 + rRail) / 2;
  const barX = pressed ? 107 : 98;
  const flowing = !hide && pressed && reading.milliamps > 0;
  const word = reading.floating ? 'floating' : reading.level;
  // Current runs from the supply rail down to the 0 V rail, through the resistor and the pressed button.
  const flowPath = resistor === 'up' ? `M200 28 V107 H110 V186` : `M110 28 V107 H200 V186`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 212" className="mx-auto block w-full" role="img" aria-label={label}>
        {/* The two rails. */}
        <path d="M40 28 H300 M40 186 H300" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <text x={40} y={18} fontSize={13} fontWeight={700} fill={INK}>
          {`+${volts(begin.supply)}`}
        </text>
        <text x={40} y={205} fontSize={13} fontWeight={700} fill={INK}>
          0 V
        </text>

        {/* The input wire and the pin it feeds. */}
        <path d="M110 107 H318" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <rect x={318} y={82} width={74} height={50} rx={6} fill={PART} stroke={INK} strokeWidth={2.6} />
        <text x={355} y={112} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
          input
        </text>

        {/* The push button. */}
        <path d={`M110 107 V${bMid + (toGround ? -14 : 14)} M110 ${bMid + (toGround ? 14 : -14)} V${bRail}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <path d={`M${barX} ${bMid - 16} V${bMid + 16} M${barX} ${bMid} H${barX - 12}`} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" style={{ transition: 'all 120ms' }} />
        <circle cx={110} cy={bMid - 14} r={3.8} fill={FACE} stroke={INK} strokeWidth={2.4} />
        <circle cx={110} cy={bMid + 14} r={3.8} fill={FACE} stroke={INK} strokeWidth={2.4} />
        <text x={78} y={bMid - 2} textAnchor="end" fontSize={12} fill={INK}>
          button
        </text>
        <text x={78} y={bMid + 12} textAnchor="end" fontSize={11} fill={INK} opacity={0.8}>
          {pressed ? 'pressed' : 'up'}
        </text>

        {/* The pull-up or pull-down resistor. */}
        {resistor !== 'none' && (
          <g>
            <path d={`M200 107 V${rMid + (resistor === 'up' ? 20 : -20)} M200 ${rMid + (resistor === 'up' ? -20 : 20)} V${rRail}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
            <path d={zigzagDown(200, rMid)} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={200} cy={107} r={4.6} fill={INK} />
            <text x={216} y={rMid - 2} fontSize={12} fill={INK}>
              {formatOhms(begin.ohms)}
            </text>
            <text x={216} y={rMid + 12} fontSize={11} fill={INK} opacity={0.8}>
              {`pull-${resistor}`}
            </text>
            {flowing && showCurrent && (
              <text x={216} y={rMid + 26} fontSize={11} fontWeight={700} fill={BLUE}>
                {`${plain(reading.milliamps, 3)} mA`}
              </text>
            )}
          </g>
        )}
        {flowing && <Flow d={flowPath} />}

        {/* The reading on the input wire. */}
        <circle cx={270} cy={107} r={4.6} fill={INK} />
        <rect x={236} y={resistor === 'up' ? 116 : 66} width={68} height={24} rx={6} fill={FACE} stroke={reading.floating && !hide ? RED : INK} strokeWidth={2} />
        <text x={270} y={resistor === 'up' ? 133 : 83} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
          {hide ? '? V' : volts(reading.volts)}
        </text>
        {!hide && (showWords || reading.floating) && (
          <text x={270} y={resistor === 'up' ? 156 : 58} textAnchor="middle" fontSize={12} fontWeight={700} fill={reading.floating || word === 'undefined' ? RED : INK}>
            {word}
          </text>
        )}
      </svg>
      {!hide && (
        <p className={`mt-0 mb-0 text-center text-sm ${reading.floating ? 'text-clay' : ''}`} role="status">
          {status}
        </p>
      )}
      {live && (
        <div className="mt-2 flex flex-col items-center gap-2">
          <div className="flex flex-wrap justify-center gap-2">
            <Action onClick={toggle} strong>
              {pressed ? 'Release the button' : 'Press the button'}
            </Action>
            {reading.floating && <Action onClick={readAgain}>Read again</Action>}
          </div>
          {canChoose && (
            <div className="flex flex-wrap justify-center gap-2">
              <Choice chosen={resistor === 'none'} onClick={() => choose('none')}>
                No resistor
              </Choice>
              <Choice chosen={resistor === 'up'} onClick={() => choose('up')}>
                Pull-up
              </Choice>
              <Choice chosen={resistor === 'down'} onClick={() => choose('down')}>
                Pull-down
              </Choice>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
