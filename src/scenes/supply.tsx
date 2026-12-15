/**
 * Section 8.3's pictures, from AC to DC: a transformer, half-wave and bridge rectifiers with smoothing,
 * a three-pin linear regulator, and a wall-power safety picture.
 * The sums live in sim/supply.ts.
 */
import { useState, type ReactNode } from 'react';
import type { SceneEvent } from './LoopScene';
import { SymbolShape } from './schematic';
import { formatOhms } from '../sim/bands';
import { formatFarads } from '../sim/caps';
import { eventNumber, plain } from '../sim/power';
import {
  DIODE_DROP,
  MAINS_INFO,
  MAINS_PANELS,
  RECTIFIER_READOUTS,
  REGULATOR_READOUTS,
  TRANSFORMER_READOUTS,
  acAt,
  conductEvent,
  conducting,
  diodesInPath,
  formatAmps,
  formatWatts,
  rectifierSetup,
  rectifierState,
  rectifierTrace,
  regulatorInAt,
  regulatorOutAt,
  regulatorSetup,
  regulatorState,
  transformerSetup,
  transformerState,
  type MainsPanel,
  type MainsPart,
  type RectifierSetup,
  type RegulatorSetup,
} from '../sim/supply';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const RED = 'var(--fig-red)';
const BLUE = 'var(--fig-blue)';
const TAN = 'var(--fig-part-tan)';
const COPPER = 'var(--fig-amber-text)';
const GREEN = 'var(--color-leaf)';
const SW = 2.5;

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

/** A labelled bar, for a power. */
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

const wire = (d: string, color = INK) => <path d={d} fill="none" stroke={color} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />;

/** A symbol from the schematic drawings, turned to run down the page from (x, y). */
function Down({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) rotate(90)`}>{children}</g>;
}

/** A symbol running from (x1, y1) to (x2, y2), at any angle. */
function Between({ x1, y1, x2, y2, children }: { x1: number; y1: number; x2: number; y2: number; children: ReactNode }) {
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return <g transform={`translate(${x1} ${y1}) rotate(${angle.toFixed(2)})`}>{children}</g>;
}

const lengthOf = (x1: number, y1: number, x2: number, y2: number) => Math.hypot(x2 - x1, y2 - y1);

/** An AC source: a circle with a wave inside. */
function AcSource({ x, y, r = 17 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={FACE} stroke={INK} strokeWidth={SW} />
      <path d={`M${x - r * 0.6} ${y} q${r * 0.3} ${-r * 0.7} ${r * 0.6} 0 t${r * 0.6} 0`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

/** A small arrowhead at (x, y) pointing at `angle` degrees (0 = right, 90 = down). */
function Arrow({ x, y, angle, color = BLUE }: { x: number; y: number; angle: number; color?: string }) {
  return <path d="M-6 -6 L6 0 L-6 6 Z" fill={color} transform={`translate(${x} ${y}) rotate(${angle})`} />;
}

/** `hide`: true hides every readout; a list hides just those. */
function hiddenSet(setting: unknown, all: readonly string[]): Set<string> {
  if (setting === true) return new Set(all);
  return new Set(Array.isArray(setting) ? (setting as string[]) : []);
}

const numberList = (setting: unknown, fallback: number[]) => (Array.isArray(setting) ? (setting as number[]) : fallback);

// ---------- Transformer ----------

/**
 * A coil wound round one leg of the core, centered on x, with `loops` turns 8 units apart, centered on y = 95.
 * `outer` is the side the wires leave from (-1 left, +1 right). Leads run from the coil's ends to y = top and y = bottom.
 */
function Coil({ x, top, bottom, loops, outer }: { x: number; top: number; bottom: number; loops: number; outer: -1 | 1 }) {
  const step = 8;
  const first = (top + bottom) / 2 - (loops * step) / 2;
  const out = x + 16 * outer;
  const inner = x - 16 * outer;
  let d = `M${out} ${top} V${first}`;
  for (let i = 0; i < loops; i++) {
    const y = first + i * step;
    // Across the front of the leg, slanting down; then hidden behind it, back to the outer side.
    d += ` Q${x} ${y + 1} ${inner} ${y + step / 2} M${out} ${y + step}`;
  }
  d += ` V${bottom}`;
  return <path d={d} fill="none" stroke={COPPER} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />;
}

/** How many loops to draw for a coil, so the two coils compare by eye (3 to 10). */
function loopsFor(turns: number, most: number): number {
  return Math.max(3, Math.min(10, Math.round((10 * turns) / most)));
}

/** A small scope trace: a sine wave (or a flat line for DC) of `amp` pixels about mid-height. */
function MiniScope({ x, w, label, amp, dc, spike, value }: { x: number; w: number; label: string; amp: number; dc: 'none' | 'input' | 'output'; spike?: boolean; value: string }) {
  const mid = 50;
  const points: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const px = x + (w * i) / 80;
    let v = 0;
    if (dc === 'input') v = i < 6 ? 0 : -amp;
    else if (dc === 'output') v = spike && i >= 6 && i < 14 ? -24 * Math.exp(-(i - 6) / 2) : 0;
    else v = -amp * Math.sin((2 * Math.PI * i) / 40);
    points.push(`${px.toFixed(1)},${(mid + v).toFixed(1)}`);
  }
  return (
    <g>
      <rect x={x} y={18} width={w} height={64} rx={6} fill="none" stroke={INK} strokeWidth={1} opacity={0.4} />
      <line x1={x} y1={mid} x2={x + w} y2={mid} stroke={INK} strokeWidth={1} strokeDasharray="2 4" opacity={0.5} />
      <text x={x} y={12} fontSize={12} fontWeight={700} fill={INK}>{label}</text>
      <text x={x + w} y={12} textAnchor="end" fontSize={12} fill={INK}>{value}</text>
      <polyline points={points.join(' ')} fill="none" stroke={BLUE} strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  );
}

/**
 * Two coils wound on an iron core. AC in the first coil (the primary) makes a changing magnetism in the core,
 * which makes an AC voltage in the second coil (the secondary). An ideal transformer: no losses.
 *
 * Config:
 *   volts       AC input voltage (default 120)
 *   primary     turns on the input coil (default 100)
 *   secondary   turns on the output coil (default 10)
 *   turnsList   [turns…] gives a slider for one coil, stepping through these (lowest first; must include its starting turns)
 *   slider      'secondary' (default) or 'primary': which coil the slider changes
 *   loadOhms    the load on the output, in ohms (default 24)
 *   dc          true starts with steady DC in place of AC
 *   dcButton    true adds a "Switch to DC" / "Switch to AC" button
 *   hide        true hides every readout ("?" on the drawing); or a list from outVolts, outAmps, inAmps, watts
 *   expect      { outVolts, outAmps, inAmps, watts } (any of them; amps in A, watts in W) for the starting state
 *
 * Output volts = input volts × secondary turns ÷ primary turns. Output current = output volts ÷ load.
 * Power in = power out, so input current = power ÷ input volts. With DC, the output is 0 V after the switch-on moment.
 *
 * Events: `slide`, `turns-<n>` (the slid coil's new turns), then `step-up` or `step-down` (nothing extra when the
 * turns are equal); `dc` and `ac` from the button.
 */
export function TransformerFigure({ config, interactive, onEvent }: FigureProps) {
  const start = transformerSetup(config ?? {});
  const coil = config?.slider === 'primary' ? 'primary' : 'secondary';
  const list = numberList(config?.turnsList, []);
  const hidden = hiddenSet(config?.hide, TRANSFORMER_READOUTS);
  const [turns, setTurns] = useState({ primary: start.primary, secondary: start.secondary });
  const [dc, setDc] = useState(start.dc);

  const setup = { ...start, ...turns, dc };
  const s = transformerState(setup);
  const most = Math.max(turns.primary, turns.secondary);
  const show = (key: string, text: string) => (hidden.has(key) ? '?' : text);

  function slide(n: number) {
    const next = { ...turns, [coil]: n };
    setTurns(next);
    onEvent?.('slide');
    onEvent?.(`turns-${n}`);
    const kind = transformerState({ ...setup, ...next }).kind;
    if (kind !== 'same') onEvent?.(kind);
  }
  function toggle() {
    setDc(!dc);
    onEvent?.(dc ? 'ac' : 'dc');
  }

  // Shared vertical scale for the two little scopes, so a step-up looks bigger and a step-down smaller.
  const scale = 28 / Math.max(setup.volts, s.outVolts, 1e-9);
  const ratioText = `${plain(setup.volts)} V × ${plain(turns.secondary)} ÷ ${plain(turns.primary)}`;

  let status: string;
  if (dc) status = 'Steady DC in: the magnetism in the core does not change, so after the first moment no voltage is made in the second coil. Output: 0 V. Transformers work only with AC. (A real one left on DC can overheat.)';
  else if (s.kind === 'same') status = 'Same turns on both coils: the voltage stays the same.';
  else if (s.kind === 'step-up') status = 'Step-up: more turns on the output coil, so more voltage out, and less current.';
  else status = 'Step-down: fewer turns on the output coil, so less voltage out, and more current.';

  const label = `A transformer: two coils on an iron core. The input coil has ${turns.primary} turns and is fed ${plain(setup.volts)} volts ${dc ? 'DC' : 'AC'}. The output coil has ${turns.secondary} turns and feeds a ${formatOhms(setup.loadOhms)} load.${hidden.has('outVolts') ? '' : ` Output: ${plain(s.outVolts)} volts.`}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 190" className="mx-auto block w-full" role="img" aria-label={label}>
        {/* The iron core: a thick square ring. */}
        <path d="M146 34 H254 V156 H146 Z M168 56 V134 H232 V56 Z" fill={TAN} fillRule="evenodd" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <text x={200} y={93} textAnchor="middle" fontSize={11} fill={INK}>iron</text>
        <text x={200} y={106} textAnchor="middle" fontSize={11} fill={INK}>core</text>

        {/* Input side. */}
        {wire('M141 50 H60 V78 M141 140 H60 V112')}
        {dc ? (
          <Down x={60} y={78}>
            <SymbolShape kind="battery" length={34} />
          </Down>
        ) : (
          <AcSource x={60} y={95} />
        )}
        <text x={60} y={172} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>{`${plain(setup.volts)} V ${dc ? 'DC' : 'AC'}`}</text>
        <Coil x={157} top={50} bottom={140} loops={loopsFor(turns.primary, most)} outer={-1} />
        <text x={157} y={22} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>{`${plain(turns.primary)} turns`}</text>
        <text x={157} y={172} textAnchor="middle" fontSize={11} fill={INK}>input coil</text>

        {/* Output side. */}
        {wire('M259 50 H340 M259 140 H340')}
        <Down x={340} y={50}>
          <SymbolShape kind="resistor" length={90} />
        </Down>
        <text x={352} y={99} fontSize={12} fill={INK}>{formatOhms(setup.loadOhms)}</text>
        <Coil x={243} top={50} bottom={140} loops={loopsFor(turns.secondary, most)} outer={1} />
        <text x={243} y={22} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>{`${plain(turns.secondary)} turns`}</text>
        <text x={243} y={172} textAnchor="middle" fontSize={11} fill={INK}>output coil</text>
        <text x={300} y={42} textAnchor="middle" fontSize={12} fontWeight={700} fill={BLUE}>{show('outVolts', `${plain(s.outVolts)} V`)}</text>
      </svg>
      <svg viewBox="0 0 400 88" className="mx-auto block w-full" role="img" aria-label={dc ? 'Input: a steady flat line. Output: one brief flick at switch-on, then a flat line at 0 volts.' : 'Input and output: both are AC waves, in step.'}>
        <MiniScope x={20} w={170} label="input" amp={setup.volts * scale} dc={dc ? 'input' : 'none'} value={`${plain(setup.volts)} V`} />
        <MiniScope x={210} w={170} label="output" amp={hidden.has('outVolts') ? 14 : s.outVolts * scale} dc={dc ? 'output' : 'none'} spike value={show('outVolts', `${plain(s.outVolts)} V`)} />
      </svg>
      <div className="mt-1 text-center text-sm" role="status">
        {!hidden.has('outVolts') && <p className="my-0">{dc ? 'Output: 0 V.' : `Output: ${ratioText} = ${plain(s.outVolts)} V AC`}</p>}
        {!dc && (!hidden.has('outAmps') || !hidden.has('inAmps')) && (
          <p className="my-0">
            {!hidden.has('outAmps') && `Output current: ${formatAmps(s.outAmps)}. `}
            {!hidden.has('inAmps') && `Input current: ${formatAmps(s.inAmps)}.`}
          </p>
        )}
        {!dc && !hidden.has('watts') && <p className="my-0">{`Power in: ${formatWatts(s.watts)}. Power out: ${formatWatts(s.watts)}. In an ideal transformer they are equal: it never gives more power than it takes.`}</p>}
        {hidden.size < TRANSFORMER_READOUTS.length && <p className="mt-1 mb-0">{status}</p>}
      </div>
      {interactive && (list.length > 1 || config?.dcButton === true) && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {list.length > 1 && <Steps label={coil === 'primary' ? 'Input coil turns' : 'Output coil turns'} values={list} value={turns[coil]} show={(n) => plain(n)} onChange={slide} />}
          {config?.dcButton === true && (
            <button type="button" onClick={toggle} className="rounded-full border border-mist bg-card px-3 py-1.5 text-sm font-medium text-ink">
              {dc ? 'Switch to AC' : 'Switch to DC'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Rectifier ----------

type Pt = [number, number];
const pathOf = (pts: Pt[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join(' L')}`;

// Bridge corners: AC in at left and right, + out at the top, − back in at the bottom.
const TOPC: Pt = [180, 42];
const LEFTC: Pt = [130, 92];
const RIGHTC: Pt = [230, 92];
const BOTC: Pt = [180, 142];
const BRIDGE_DIODES: { id: string; from: Pt; to: Pt; tag: Pt }[] = [
  { id: 'd1', from: LEFTC, to: TOPC, tag: [138, 58] },
  { id: 'd2', from: RIGHTC, to: TOPC, tag: [224, 58] },
  { id: 'd3', from: BOTC, to: LEFTC, tag: [136, 134] },
  { id: 'd4', from: BOTC, to: RIGHTC, tag: [226, 134] },
];

/** The current's path for each half, as points from the + end of the source round to its − end. */
const PATHS: Record<'half' | 'bridge', Record<1 | 2, Pt[] | null>> = {
  half: {
    1: [[50, 81], [50, 30], [340, 30], [340, 170], [50, 170], [50, 115]],
    2: null,
  },
  bridge: {
    1: [[46, 101], [46, 92], LEFTC, TOPC, [180, 24], [340, 24], [340, 172], [180, 172], BOTC, RIGHTC, [268, 92], [268, 186], [46, 186], [46, 133]],
    2: [[46, 133], [46, 186], [268, 186], [268, 92], RIGHTC, TOPC, [180, 24], [340, 24], [340, 172], [180, 172], BOTC, LEFTC, [46, 92], [46, 101]],
  },
};

function RectifierDrawing({ setup, half, label }: { setup: RectifierSetup; half: 1 | 2 | null; label: string }) {
  const bridge = setup.type === 'bridge';
  const on = half === null ? null : conducting(setup.type, half);
  const path = half === null ? null : PATHS[setup.type][half];
  const diodeInk = (id: string) => (on === null ? INK : on.includes(id) ? BLUE : INK);
  const diodeFade = (id: string) => (on === null || on.includes(id) ? 1 : 0.4);
  const railTop = bridge ? 24 : 30;
  const railBottom = bridge ? 172 : 170;
  const capX = bridge ? 300 : 270;
  const sourceY = bridge ? 117 : 98;
  const plusAt: Pt | null = half === null ? null : half === 1 ? [bridge ? 30 : 30, bridge ? 104 : 82] : [bridge ? 30 : 30, bridge ? 136 : 120];

  return (
    <svg viewBox="0 0 400 200" className="mx-auto block w-full" role="img" aria-label={label}>
      {/* The current's path for the chosen half, drawn wide and pale under the wires. */}
      {path && <path d={pathOf(path)} fill="none" stroke={BLUE} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" opacity={0.25} />}

      <AcSource x={bridge ? 46 : 50} y={sourceY} r={16} />
      {plusAt && (
        <text x={plusAt[0]} y={plusAt[1]} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
          +
        </text>
      )}
      <text x={bridge ? 46 : 50} y={196} textAnchor="middle" fontSize={12} fill={INK}>{`AC in: ${plain(setup.peak)} V peak`}</text>

      {bridge ? (
        <>
          {wire(`M46 101 V92 H${LEFTC[0]}`)}
          {/* To the right-hand corner: round the bottom, hopping over the − wire (no join there). */}
          {wire(`M46 133 V186 H268 V178 A6 6 0 0 0 268 166 V92 H${RIGHTC[0]}`)}
          {wire(`M${TOPC[0]} ${TOPC[1]} V24 H340 M340 172 H180 V${BOTC[1]}`)}
          {BRIDGE_DIODES.map((d) => (
            <g key={d.id} opacity={diodeFade(d.id)}>
              <Between x1={d.from[0]} y1={d.from[1]} x2={d.to[0]} y2={d.to[1]}>
                <SymbolShape kind="diode" length={lengthOf(...d.from, ...d.to)} ink={diodeInk(d.id)} />
              </Between>
              <text x={d.tag[0]} y={d.tag[1]} textAnchor="middle" fontSize={12} fontWeight={700} fill={diodeInk(d.id)}>
                {d.id.toUpperCase()}
              </text>
            </g>
          ))}
          {[TOPC, LEFTC, RIGHTC, BOTC].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={3} fill={INK} />
          ))}
        </>
      ) : (
        <>
          {wire('M50 82 V30 H130 M200 30 H340 M340 170 H50 V114')}
          <g opacity={diodeFade('d1')}>
            <Between x1={130} y1={30} x2={200} y2={30}>
              <SymbolShape kind="diode" length={70} ink={half === 2 ? RED : diodeInk('d1')} />
            </Between>
          </g>
          <text x={165} y={14} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>D1</text>
          {half === 2 && (
            <text x={165} y={56} textAnchor="middle" fontSize={12} fontWeight={700} fill={RED}>
              blocked
            </text>
          )}
        </>
      )}

      {/* The load, and the reservoir capacitor across it. */}
      <Down x={340} y={railTop}>
        <SymbolShape kind="resistor" length={railBottom - railTop} />
      </Down>
      <text x={352} y={(railTop + railBottom) / 2 + 4} fontSize={12} fill={INK}>{formatOhms(setup.loadOhms)}</text>
      <text x={326} y={railTop + 22} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>+</text>
      <text x={326} y={railBottom - 12} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>−</text>
      {setup.microfarads > 0 && (
        <>
          <Down x={capX} y={railTop}>
            <SymbolShape kind="capacitor" length={railBottom - railTop} polar />
          </Down>
          <circle cx={capX} cy={railTop} r={3} fill={INK} />
          <circle cx={capX} cy={railBottom} r={3} fill={INK} />
          <text x={capX} y={railTop - 8} textAnchor="middle" fontSize={12} fill={INK}>{formatFarads(setup.microfarads)}</text>
        </>
      )}
      {path && (
        <>
          <Arrow x={bridge ? 250 : 240} y={railTop} angle={0} />
          <Arrow x={354} y={(railTop + railBottom) / 2 + 26} angle={90} />
          <Arrow x={bridge ? 240 : 150} y={railBottom} angle={180} />
        </>
      )}
    </svg>
  );
}

/** The input (faint) and output (bold) waves over two cycles, with the chosen half shaded. */
function RectifierWaves({ setup, half, output }: { setup: RectifierSetup; half: 1 | 2 | null; output: boolean }) {
  const steps = 120;
  const cycles = 2;
  const left = 44;
  const right = 392;
  const mid = 60;
  const amp = 44;
  const px = (i: number) => left + ((right - left) * i) / (cycles * steps);
  const py = (v: number) => mid - (amp * v) / setup.peak;
  const period = 1 / setup.freq;
  const input: string[] = [];
  for (let i = 0; i <= cycles * steps; i++) input.push(`${px(i).toFixed(1)},${py(acAt(setup.peak, setup.freq, (i * period) / steps)).toFixed(1)}`);
  const trace = rectifierTrace(setup, cycles, steps);
  const out = trace.map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ');
  const halfWidth = (right - left) / (cycles * 2);
  const shaded = half === null ? [] : [0, 1].map((c) => left + (c * 2 + (half - 1)) * halfWidth);
  const ms = plain(period * 1000 * cycles, 1);

  return (
    <svg viewBox="0 0 400 128" className="mx-auto block w-full" role="img" aria-label={`A graph over two cycles. The faint input wave swings between plus and minus ${plain(setup.peak)} volts.${output ? ' The bold line is the output across the load.' : ''}`}>
      {shaded.map((x) => (
        <rect key={x} x={x} y={mid - amp - 6} width={halfWidth} height={2 * amp + 12} fill={BLUE} opacity={0.1} />
      ))}
      <line x1={left} y1={mid - amp - 8} x2={left} y2={mid + amp + 4} stroke={INK} strokeWidth={1.5} />
      <line x1={left} y1={mid} x2={right} y2={mid} stroke={INK} strokeWidth={1.5} />
      <text x={left - 6} y={mid - amp + 4} textAnchor="end" fontSize={11} fill={INK}>{`${plain(setup.peak)} V`}</text>
      <text x={left - 6} y={mid + 4} textAnchor="end" fontSize={11} fill={INK}>0 V</text>
      <text x={left - 6} y={mid + amp + 4} textAnchor="end" fontSize={11} fill={INK}>{`−${plain(setup.peak)}`}</text>
      <text x={right} y={124} textAnchor="end" fontSize={11} fill={INK}>{`time → (${ms} ms shown)`}</text>
      <polyline points={input.join(' ')} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.35} />
      {output && <polyline points={out} fill="none" stroke={BLUE} strokeWidth={3} strokeLinejoin="round" />}
    </svg>
  );
}

/**
 * An AC source feeding a load through one diode (half-wave) or a four-diode bridge, with an optional
 * reservoir capacitor across the load. Under it, the input wave (faint) and the output (bold).
 *
 * Config:
 *   type       'half' or 'bridge' (required)
 *   peak       the AC input's peak, in volts (default 12; 3 to 400)
 *   freq       60 (default) or 50 hertz
 *   caps       [microfarads…] capacitor sizes for a slider, lowest first; 0 means none (default [0])
 *   loads      [ohms…] load resistances for a slider, lowest first (default [100])
 *   startCap, startLoad   where the sliders start (default: first in each list)
 *   steps      true adds "First half" / "Second half" buttons: each shows which diodes conduct and the
 *              current's path, and shades that half of each cycle on the graph
 *   output     false draws only the input wave (for "predict the output" screens). Default true.
 *   hide       true hides every readout; or a list from outPeak, ripple, average
 *   still      true shows no controls (cannot be used with steps)
 *   expect     { outPeak, ripple, average } (any of them, in volts) for the starting state
 *
 * Output peak = input peak − about 0.7 V (half-wave) or about 1.4 V (bridge: two diodes in the path).
 * Ripple ≈ I ÷ (f × C) half-wave, I ÷ (2f × C) bridge, with I = output peak ÷ load, capped at the peak.
 * Average ≈ output peak − ripple ÷ 2 with a capacitor; peak ÷ π (half) or 2 × peak ÷ π (bridge) without.
 *
 * Choosing among candidate output waves is left to the lesson's own choice questions; `output: false` sets them up.
 *
 * Events: `half-1`, `half-2`, then `conduct-d1-d4`, `conduct-d2-d3` (bridge), `conduct-d1` or `conduct-none` (half-wave);
 * `slide`, `cap-<microfarads>`, `load-<ohms>`, then `ripple-<volts>`, and `smooth` when the ripple is under a tenth of the output peak.
 */
export function RectifierFigure({ config, interactive, onEvent }: FigureProps) {
  const start = rectifierSetup(config ?? {});
  const caps = numberList(config?.caps, [0]);
  const loads = numberList(config?.loads, [100]);
  const hidden = hiddenSet(config?.hide, RECTIFIER_READOUTS);
  const output = config?.output !== false;
  const controls = interactive && config?.still !== true;
  const [cap, setCap] = useState(start.microfarads);
  const [load, setLoad] = useState(start.loadOhms);
  const [half, setHalf] = useState<1 | 2 | null>(null);

  const setup: RectifierSetup = { ...start, microfarads: cap, loadOhms: load };
  const s = rectifierState(setup);
  const bridge = setup.type === 'bridge';
  const drops = diodesInPath(setup.type);

  function change(c: number, r: number, which: 'cap' | 'load') {
    setCap(c);
    setLoad(r);
    const next = rectifierState({ ...setup, microfarads: c, loadOhms: r });
    onEvent?.('slide');
    onEvent?.(which === 'cap' ? `cap-${eventNumber(c)}` : `load-${eventNumber(r)}`);
    onEvent?.(`ripple-${eventNumber(next.ripple)}`);
    if (next.smooth) onEvent?.('smooth');
  }
  function step(h: 1 | 2) {
    setHalf(h);
    onEvent?.(`half-${h}`);
    onEvent?.(conductEvent(setup.type, h));
  }

  let halfText = '';
  if (half !== null) {
    const plus = half === 1 ? 'top' : 'bottom';
    if (!bridge) halfText = half === 1 ? 'First half: the top of the source is +. D1 points the right way, so it conducts. Current flows down through the load.' : 'Second half: the bottom of the source is +. D1 is the wrong way round for this push, so it blocks. Nothing flows: the output is 0 V.';
    else {
      const [a, b] = conducting('bridge', half).map((d) => d.toUpperCase());
      const [c, d] = conducting('bridge', half === 1 ? 2 : 1).map((x) => x.toUpperCase());
      halfText = `${half === 1 ? 'First' : 'Second'} half: the ${plus} of the source is +. ${a} and ${b} conduct; ${c} and ${d} block. Current flows down through the load${half === 2 ? ', the same way as before' : ''}.`;
    }
  }

  const readouts: string[] = [];
  if (!hidden.has('outPeak')) readouts.push(`Output peak: about ${plain(setup.peak)} − ${plain(DIODE_DROP * drops, 1)} = ${plain(s.outPeak)} V (${drops === 1 ? 'one diode' : 'two diodes'}, about 0.7 V each).`);
  if (!hidden.has('ripple')) readouts.push(cap === 0 ? `No capacitor: the output falls to 0 V between bumps. Ripple: ${plain(s.ripple)} V.` : `Ripple: about ${plain(s.ripple)} V.${s.smooth ? ' Nearly steady DC.' : ''}`);
  if (!hidden.has('average')) readouts.push(`Average: about ${plain(s.average, 1)} V.`);

  const label = `A ${bridge ? 'bridge rectifier: four diodes in a diamond' : 'half-wave rectifier: one diode'}, fed from AC with a ${plain(setup.peak)} volt peak, feeding a ${formatOhms(load)} load${cap > 0 ? ` with a ${formatFarads(cap)} capacitor across it` : ''}.${halfText ? ` ${halfText}` : ''}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <RectifierDrawing setup={setup} half={half} label={label} />
      <RectifierWaves setup={setup} half={half} output={output} />
      <p className="mt-0 mb-1 text-center text-xs text-ink-soft">{output ? 'Faint line: the AC input. Bold line: what the load gets.' : 'The AC input.'}</p>
      {halfText && (
        <p className="mt-0 mb-1 text-center text-sm" role="status">
          {halfText}
        </p>
      )}
      {readouts.length > 0 && (
        <div className="text-center text-sm" role="status">
          {readouts.map((r) => (
            <p key={r} className="my-0">
              {r}
            </p>
          ))}
        </div>
      )}
      {controls && (config?.steps === true || caps.length > 1 || loads.length > 1) && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {config?.steps === true && (
            <div className="flex flex-wrap justify-center gap-2">
              <Choice chosen={half === 1} onClick={() => step(1)}>
                First half
              </Choice>
              <Choice chosen={half === 2} onClick={() => step(2)}>
                Second half
              </Choice>
            </div>
          )}
          {caps.length > 1 && <Steps label="Capacitor" values={caps} value={cap} show={(c) => (c === 0 ? 'none' : formatFarads(c))} onChange={(c) => change(c, load, 'cap')} />}
          {loads.length > 1 && <Steps label="Load" values={loads} value={load} show={formatOhms} onChange={(r) => change(cap, r, 'load')} />}
        </div>
      )}
    </div>
  );
}

// ---------- Regulator ----------

/** A scope trace of one quantity over two wobble cycles. */
function RegScope({ x, w, label, value, vmax, at, line, lineText }: { x: number; w: number; label: string; value: string; vmax: number; at: (phase: number) => number; line?: number; lineText?: string }) {
  const top = 22;
  const floor = 82;
  const py = (v: number) => floor - ((floor - top) * Math.max(0, v)) / vmax;
  const pts: string[] = [];
  for (let i = 0; i <= 80; i++) pts.push(`${(x + (w * i) / 80).toFixed(1)},${py(at((2 * i) / 80)).toFixed(1)}`);
  return (
    <g>
      <rect x={x} y={top - 6} width={w} height={floor - top + 12} rx={6} fill="none" stroke={INK} strokeWidth={1} opacity={0.4} />
      <text x={x} y={11} fontSize={12} fontWeight={700} fill={INK}>{label}</text>
      <text x={x + w} y={11} textAnchor="end" fontSize={12} fill={INK}>{value}</text>
      <line x1={x} y1={floor} x2={x + w} y2={floor} stroke={INK} strokeWidth={1} opacity={0.5} />
      {line !== undefined && (
        <>
          <line x1={x} y1={py(line)} x2={x + w} y2={py(line)} stroke={RED} strokeWidth={1.5} strokeDasharray="5 4" />
          {lineText && <text x={x + w - 3} y={py(line) - 4} textAnchor="end" fontSize={11} fill={RED}>{lineText}</text>}
        </>
      )}
      <polyline points={pts.join(' ')} fill="none" stroke={BLUE} strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  );
}

/**
 * A three-pin linear regulator (IN, GND, OUT) between a wobbly DC input and a load,
 * with scope traces of the input and the output, and a bar for the heat in the regulator.
 *
 * Config:
 *   vout      the rated output in volts (default 5, like a 7805)
 *   dropout   spare volts it needs above its output (default 2)
 *   vins      [volts…] input voltages for a slider, lowest first (default [9]). This is the middle of the wobble.
 *   loads     [milliamps…] load currents for a slider, lowest first (default [100])
 *   wobble    ripple on the input, peak to peak, in volts (default 1; 0 for a steady battery)
 *   maxWatts  heat above this turns the bar red and sends `hot` (default 1)
 *   hide      true hides every readout; or a list from outVolts, watts
 *   still     true shows no sliders
 *   expect    [{ vin, milliamps, outVolts, watts }] cases from the slider lists, each with outVolts or watts or both
 *
 * Regulating when the lowest input (vin − wobble ÷ 2) is at least vout + dropout: the output is vout.
 * Otherwise it has dropped out: the output sags to the lowest input − dropout, and wobbles.
 * Heat = (vin − output) × current.
 *
 * Events: `slide`, `vin-<volts>` or `load-<milliamps>`, then `regulating` or `dropped-out`, and `hot` when over maxWatts.
 */
export function RegulatorFigure({ config, interactive, onEvent }: FigureProps) {
  const start = regulatorSetup(config ?? {});
  const vins = numberList(config?.vins, [9]);
  const loads = numberList(config?.loads, [100]);
  const maxWatts = typeof config?.maxWatts === 'number' ? config.maxWatts : 1;
  const hidden = hiddenSet(config?.hide, REGULATOR_READOUTS);
  const [vin, setVin] = useState(start.vin);
  const [mA, setMA] = useState(start.milliamps);

  const setup: RegulatorSetup = { ...start, vin, milliamps: mA };
  const s = regulatorState(setup);
  const hot = s.watts > maxWatts + 1e-9;
  const vmax = Math.ceil(Math.max(...vins) + start.wobble / 2 + 1);
  const worst = Math.max(maxWatts * 1.25, ...vins.flatMap((v) => loads.map((l) => regulatorState({ ...start, vin: v, milliamps: l }).watts)));
  const need = start.vout + start.dropout;

  function change(v: number, m: number, which: 'vin' | 'load') {
    setVin(v);
    setMA(m);
    const next = regulatorState({ ...setup, vin: v, milliamps: m });
    onEvent?.('slide');
    onEvent?.(which === 'vin' ? `vin-${eventNumber(v)}` : `load-${eventNumber(m)}`);
    onEvent?.(next.regulating ? 'regulating' : 'dropped-out');
    if (next.watts > maxWatts + 1e-9) onEvent?.('hot');
  }

  const outText = hidden.has('outVolts') ? '?' : `${plain(s.outVolts)} V`;
  const inText = start.wobble > 0 ? `${plain(vin)} V ± ${plain(start.wobble / 2)}` : `${plain(vin)} V`;
  let status: string;
  if (s.regulating) status = `It has at least ${plain(start.vout)} + ${plain(start.dropout)} = ${plain(need)} V to work with, so the output holds steady${hidden.has('outVolts') ? '' : ` at ${plain(start.vout)} V`}. The spare voltage becomes heat, not extra current.`;
  else status = `The input ${start.wobble > 0 ? 'dips' : 'is'} to ${plain(s.lowestIn)} V, below the ${plain(need)} V it needs. It has dropped out: ${hidden.has('outVolts') ? 'the output sags' : `the output sags to about ${plain(s.lowestIn)} − ${plain(start.dropout)} = ${plain(s.outVolts)} V`}${start.wobble > 0 ? ' and wobbles with the input' : ''}.`;
  const heatSum = `(${plain(vin)} − ${plain(s.outVolts)}) V × ${plain(mA / 1000, 3)} A = ${formatWatts(s.watts)}`;

  const label = `A ${plain(start.vout)} volt regulator with three pins: in, ground and out. The input is ${inText}; the load draws ${plain(mA)} milliamps.${hidden.has('outVolts') ? '' : ` Output: ${plain(s.outVolts)} volts${s.regulating ? ', steady' : ', dropped out'}.`}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 206" className="mx-auto block w-full" role="img" aria-label={label}>
        <RegScope x={14} w={160} label="input" value={inText} vmax={vmax} at={(p) => regulatorInAt(setup, p)} line={need} lineText={`needs ${plain(need)} V`} />
        <RegScope x={226} w={160} label="output" value={outText} vmax={vmax} at={(p) => (hidden.has('outVolts') ? 0 : regulatorOutAt(setup, p))} />

        {/* Input supply, regulator, load, and the ground rail. */}
        {wire('M30 124 H150 M250 124 H340 M30 196 H340 M200 150 V196')}
        <Down x={30} y={124}>
          <SymbolShape kind="battery" length={72} />
        </Down>
        <text x={50} y={164} fontSize={11} fill={INK}>bumpy DC</text>
        <text x={96} y={117} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>{`${plain(vin)} V`}</text>
        <text x={296} y={117} textAnchor="middle" fontSize={12} fontWeight={700} fill={BLUE}>{outText}</text>
        <rect x={150} y={100} width={100} height={50} rx={6} fill={FACE} stroke={hot ? RED : INK} strokeWidth={hot ? 3.5 : SW} />
        <text x={200} y={121} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>{`${plain(start.vout)} V regulator`}</text>
        <text x={156} y={142} fontSize={11} fill={INK}>IN</text>
        <text x={200} y={142} textAnchor="middle" fontSize={11} fill={INK}>GND</text>
        <text x={244} y={142} textAnchor="end" fontSize={11} fill={INK}>OUT</text>
        {s.watts > 0 && !hidden.has('watts') && (
          <path d="M178 94 q4 -6 0 -12 t0 -12 M200 94 q4 -6 0 -12 t0 -12 M222 94 q4 -6 0 -12 t0 -12" fill="none" stroke={RED} strokeWidth={2} strokeLinecap="round" opacity={Math.min(1, 0.25 + s.watts / Math.max(maxWatts, 1e-9))} />
        )}
        <Down x={340} y={124}>
          <SymbolShape kind="resistor" length={72} />
        </Down>
        <text x={352} y={156} fontSize={12} fill={INK}>load</text>
        <text x={352} y={171} fontSize={12} fill={INK}>{`${plain(mA)} mA`}</text>
      </svg>
      <div className="text-center text-sm" role="status">
        {hidden.size < REGULATOR_READOUTS.length && <p className="my-0">{status}</p>}
      </div>
      {!hidden.has('watts') && (
        <>
          <Bar label={`Heat in the regulator (limit ${formatWatts(maxWatts)})`} value={formatWatts(s.watts)} fraction={s.watts / worst} hot={hot} />
          <p className="mt-1 mb-0 text-center text-sm">{`Heat: ${heatSum}.${hot ? ' Too hot: it needs a heat sink, or less spare voltage.' : ''}`}</p>
        </>
      )}
      {interactive && config?.still !== true && (vins.length > 1 || loads.length > 1) && (
        <div className="mt-2 flex flex-col gap-2">
          {vins.length > 1 && <Steps label="Input" values={vins} value={vin} show={(v) => `${plain(v)} V`} onChange={(v) => change(v, mA, 'vin')} />}
          {loads.length > 1 && <Steps label="Load current" values={loads} value={mA} show={(m) => `${plain(m)} mA`} onChange={(m) => change(vin, m, 'load')} />}
        </div>
      )}
    </div>
  );
}

// ---------- Mains ----------

/** A tappable group: a button when tapping is on, a plain group otherwise. */
function Part({ id, tap, picked, onPick, children }: { id: MainsPart; tap: boolean; picked: MainsPart | null; onPick: (p: MainsPart) => void; children: ReactNode }) {
  if (!tap) return <g>{children}</g>;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={picked === id}
      aria-label={MAINS_INFO[id].name}
      style={{ cursor: 'pointer' }}
      onClick={() => onPick(id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPick(id);
        }
      }}
    >
      {children}
    </g>
  );
}

const WIRE_LOOK: Record<'live' | 'neutral' | 'earth', { color: string; dash?: string; words: string }> = {
  live: { color: RED, words: 'live (hot)' },
  neutral: { color: BLUE, words: 'neutral' },
  earth: { color: GREEN, dash: '8 4', words: 'earth (ground)' },
};

function SocketPanel({ tap, names, picked, onPick }: { tap: boolean; names: boolean; picked: MainsPart | null; onPick: (p: MainsPart) => void }) {
  const ring = (id: MainsPart) => (picked === id ? 6 : 0);
  // Each wire: in the wall down to the socket, then from the plug along the cable to the appliance.
  const rows: { id: 'live' | 'neutral' | 'earth'; wallX: number; y: number; fan: number }[] = [
    { id: 'live', wallX: 58, y: 96, fan: 78 },
    { id: 'neutral', wallX: 44, y: 110, fan: 112 },
    { id: 'earth', wallX: 26, y: 124, fan: 146 },
  ];
  return (
    <svg viewBox="0 0 400 186" className="mx-auto block w-full" role="group" aria-label="A wall socket feeding an appliance through a plug and cable. Inside the cable are three wires: live, neutral and earth. The live wire passes through a fuse or breaker in the wall.">
      {/* The wall. */}
      <rect x={0} y={0} width={120} height={186} fill={TAN} opacity={0.6} />
      <text x={8} y={180} fontSize={11} fill={INK}>in the wall</text>
      {/* The socket plate, and the plug pushed into it. */}
      <rect x={72} y={76} width={46} height={68} rx={6} fill={FACE} stroke={INK} strokeWidth={2} />
      <rect x={118} y={82} width={44} height={56} rx={8} fill={FACE} stroke={INK} strokeWidth={2} />
      <text x={140} y={154} textAnchor="middle" fontSize={11} fill={INK}>plug</text>
      <text x={95} y={160} textAnchor="middle" fontSize={11} fill={INK}>socket</text>
      {/* The cable's outer sheath, near the plug and at the appliance. */}
      <rect x={160} y={88} width={26} height={44} rx={8} fill={TAN} stroke={INK} strokeWidth={1.5} />
      <rect x={292} y={88} width={24} height={44} rx={8} fill={TAN} stroke={INK} strokeWidth={1.5} />
      {/* The appliance: a metal case. */}
      <rect x={316} y={52} width={78} height={112} rx={8} fill={FACE} stroke={INK} strokeWidth={2.5} />
      <text x={355} y={176} textAnchor="middle" fontSize={11} fill={INK}>appliance</text>
      <text x={355} y={66} textAnchor="middle" fontSize={11} fill={INK}>metal case</text>

      {rows.map((r) => {
        const look = WIRE_LOOK[r.id];
        const wallPath = r.id === 'live' ? `M${r.wallX} 0 V18 M${r.wallX} 52 V${r.y} H96` : `M${r.wallX} 0 V${r.y} H96`;
        const cable = `M140 ${r.y} H186 C206 ${r.y} 206 ${r.fan} 226 ${r.fan} H264 C284 ${r.fan} 284 ${r.y} 304 ${r.y} H${r.id === 'earth' ? 316 : 336}`;
        return (
          <Part key={r.id} id={r.id} tap={tap} picked={picked} onPick={onPick}>
            {/* A wide invisible stroke makes the wire easy to tap. */}
            {tap && <path d={cable} fill="none" stroke="transparent" strokeWidth={18} />}
            {ring(r.id) > 0 && <path d={cable} fill="none" stroke={look.color} strokeWidth={10} opacity={0.3} strokeLinecap="round" />}
            <path d={wallPath} fill="none" stroke={look.color} strokeWidth={3} strokeDasharray={look.dash} strokeLinecap="round" />
            <circle cx={96} cy={r.y} r={3.5} fill={INK} />
            <path d={cable} fill="none" stroke={look.color} strokeWidth={4} strokeDasharray={look.dash} strokeLinecap="round" />
            {names && (
              <text x={245} y={r.id === 'earth' ? r.fan + 17 : r.fan - 6} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK}>
                {look.words}
              </text>
            )}
          </Part>
        );
      })}
      {/* Earth joined to the metal case. */}
      <circle cx={316} cy={124} r={4} fill={GREEN} />

      {/* The fuse or breaker, in the live wire inside the wall. */}
      <Part id="fuse" tap={tap} picked={picked} onPick={onPick}>
        {ring('fuse') > 0 && <rect x={42} y={12} width={32} height={46} rx={6} fill={RED} opacity={0.2} />}
        {tap && <rect x={38} y={8} width={40} height={54} fill="transparent" />}
        <Down x={58} y={16}>
          <SymbolShape kind="fuse" length={38} />
        </Down>
        {names && (
          <>
            <text x={74} y={30} fontSize={11} fill={INK}>fuse or</text>
            <text x={74} y={44} fontSize={11} fill={INK}>breaker</text>
          </>
        )}
      </Part>
    </svg>
  );
}

function AdapterPanel({ tap, picked, onPick }: { tap: boolean; picked: MainsPart | null; onPick: (p: MainsPart) => void }) {
  return (
    <svg viewBox="0 0 400 140" className="mx-auto block w-full" role="group" aria-label="A sealed low-voltage adapter plugged into the wall. The wall side is dangerous. Only a few safe volts come out of its cable to the bench.">
      <rect x={0} y={0} width={60} height={140} fill={TAN} opacity={0.6} />
      <rect x={30} y={48} width={30} height={46} rx={5} fill={FACE} stroke={INK} strokeWidth={2} />
      <text x={6} y={18} fontSize={11} fontWeight={700} fill={RED}>wall side:</text>
      <text x={6} y={32} fontSize={11} fontWeight={700} fill={RED}>dangerous</text>
      <Part id="adapter" tap={tap} picked={picked} onPick={onPick}>
        {picked === 'adapter' && <rect x={54} y={34} width={96} height={74} rx={12} fill={GREEN} opacity={0.2} />}
        <rect x={60} y={40} width={84} height={62} rx={9} fill={FACE} stroke={INK} strokeWidth={2.5} />
        {/* A tiny transformer inside: two coils that never touch. */}
        <path d="M88 54 a5 4 0 0 1 0 8 a5 4 0 0 1 0 8 a5 4 0 0 1 0 8 a5 4 0 0 1 0 8 M110 54 a5 4 0 0 0 0 8 a5 4 0 0 0 0 8 a5 4 0 0 0 0 8 a5 4 0 0 0 0 8" fill="none" stroke={COPPER} strokeWidth={2.5} />
        <line x1={99} y1={52} x2={99} y2={90} stroke={INK} strokeWidth={1.5} />
        <text x={102} y={120} textAnchor="middle" fontSize={11} fill={INK}>sealed adapter</text>
      </Part>
      <line x1={150} y1={10} x2={150} y2={130} stroke={INK} strokeWidth={1.5} strokeDasharray="4 4" opacity={0.6} />
      {wire('M144 71 C190 71 200 92 250 92', INK)}
      <rect x={250} y={70} width={140} height={46} rx={6} fill={FACE} stroke={INK} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <circle key={i} cx={266 + i * 16} cy={93} r={2.5} fill={INK} opacity={0.6} />
      ))}
      <text x={160} y={18} fontSize={11} fontWeight={700} fill={GREEN}>low-voltage side</text>
      <text x={320} y={62} textAnchor="middle" fontSize={11} fill={INK}>bench: about 5 V</text>
    </svg>
  );
}

function UnpluggedPanel({ tap, picked, onPick }: { tap: boolean; picked: MainsPart | null; onPick: (p: MainsPart) => void }) {
  return (
    <svg viewBox="0 0 400 156" className="mx-auto block w-full" role="group" aria-label="An unplugged appliance with its cover off. Inside, a big capacitor is still charged.">
      <rect x={0} y={0} width={40} height={156} fill={TAN} opacity={0.6} />
      <rect x={18} y={60} width={22} height={40} rx={4} fill={FACE} stroke={INK} strokeWidth={2} />
      {/* The plug, pulled out and lying apart from the socket. */}
      <rect x={62} y={104} width={34} height={26} rx={6} fill={FACE} stroke={INK} strokeWidth={2} />
      <path d="M56 110 h6 M56 124 h6" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <text x={78} y={146} textAnchor="middle" fontSize={11} fill={INK}>unplugged</text>
      {wire('M96 117 C130 117 140 112 170 112')}
      {/* The opened case, with its cover lifted off. */}
      <path d="M176 34 L262 14 L388 26" fill="none" stroke={INK} strokeWidth={2} strokeDasharray="6 4" />
      <text x={290} y={12} fontSize={11} fill={INK}>cover off</text>
      <rect x={170} y={40} width={220} height={110} rx={8} fill="none" stroke={INK} strokeWidth={2.5} />
      <Part id="capacitor" tap={tap} picked={picked} onPick={onPick}>
        {picked === 'capacitor' && <rect x={226} y={50} width={74} height={92} rx={10} fill={RED} opacity={0.18} />}
        {/* A big can capacitor. */}
        <rect x={240} y={62} width={46} height={70} rx={6} fill={FACE} stroke={INK} strokeWidth={2.5} />
        <ellipse cx={263} cy={62} rx={23} ry={6} fill={FACE} stroke={INK} strokeWidth={2} />
        <text x={250} y={86} fontSize={14} fontWeight={700} fill={INK}>+</text>
        <path d="M268 78 L258 98 L266 98 L258 118" fill="none" stroke={RED} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      </Part>
      <text x={300} y={84} fontSize={12} fontWeight={700} fill={RED}>still</text>
      <text x={300} y={99} fontSize={12} fontWeight={700} fill={RED}>charged!</text>
      <path d="M184 112 h40 M184 126 h40" stroke={INK} strokeWidth={2} opacity={0.5} />
    </svg>
  );
}

/**
 * Wall power: respect it. Up to three panels: a socket feeding an appliance (live, neutral and earth,
 * with a fuse or breaker), a sealed low-voltage adapter (the wall side and the safe side), and an
 * unplugged appliance with its cover off and a big capacitor still charged. Drawings are generic and
 * region-neutral; wire colors vary by country, and the picture says so.
 * It never tells anyone to open equipment: it says not to.
 *
 * Config:
 *   tap     true: tapping a wire or part shows what it does and how dangerous it is
 *   show    [panels…] from socket, adapter, unplugged, in that order on screen (default [socket])
 *   names   false leaves the names off the socket drawing (for "which wire is this?" screens). Default true.
 *   hide    true (with tap): a tap only highlights; no explanation is shown
 *
 * Events: `part-live`, `part-neutral`, `part-earth`, `part-fuse` (socket panel), `part-adapter` (adapter panel),
 * `part-capacitor` (unplugged panel).
 */
export function MainsFigure({ config, interactive, onEvent }: FigureProps) {
  const asked = Array.isArray(config?.show) ? (config?.show as MainsPanel[]) : ['socket'];
  const panels = MAINS_PANELS.filter((p) => asked.includes(p));
  const tap = interactive && config?.tap === true;
  const names = config?.names !== false;
  const hide = config?.hide === true;
  const [picked, setPicked] = useState<MainsPart | null>(null);

  function pick(p: MainsPart) {
    setPicked(p);
    onEvent?.(`part-${p}`);
  }
  const info = picked ? MAINS_INFO[picked] : null;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {panels.includes('socket') && (
        <>
          <SocketPanel tap={tap} names={names} picked={picked} onPick={pick} />
          {names && <p className="mt-0 mb-2 text-center text-xs text-ink-soft">Wire colors vary by country. Never judge a wire by its color alone.</p>}
        </>
      )}
      {panels.includes('adapter') && <AdapterPanel tap={tap} picked={picked} onPick={pick} />}
      {panels.includes('unplugged') && (
        <>
          <UnpluggedPanel tap={tap} picked={picked} onPick={pick} />
          {!hide && <p className="mt-0 mb-2 text-center text-sm font-medium" style={{ color: RED }}>Unplugged does not mean safe inside. Do not open wall-powered equipment.</p>}
        </>
      )}
      {tap && !hide && (
        <div className="mt-1 rounded-xl border border-mist p-3 text-sm" role="status">
          {info ? (
            <>
              <p className="my-0 font-bold">
                {info.name}
                <span className="ml-2 font-semibold" style={{ color: info.dangerous ? RED : GREEN }}>{info.danger}</span>
              </p>
              <p className="mt-1 mb-0">{info.job}</p>
            </>
          ) : (
            <p className="my-0 text-center">Tap a wire or part to see what it does.</p>
          )}
        </div>
      )}
      {!hide && <p className="mt-2 mb-0 text-center text-sm">Wall power can kill. Do your bench work on the low-voltage side of a sealed adapter.</p>}
    </div>
  );
}
