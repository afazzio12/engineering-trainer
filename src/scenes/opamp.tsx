import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SceneEvent } from './LoopScene';
import { SymbolShape } from './schematic';
import { formatOhms } from '../sim/bands';
import {
  COMPARATOR_MILLIAMPS,
  LAMP_OHMS,
  driftSequence,
  feedbackSteps,
  formatSigned,
  formatTiny,
  levelX,
  loadedDivider,
  opAmpSetup,
  outputRange,
  runLed,
  sensorReading,
  sensorSetup,
  solveOpAmp,
  stepsBack,
  switchPoints,
  type AmpResult,
  type OpAmpLimits,
  type OpAmpValues,
  type Readout,
  type SensorKind,
  type SensorSetup,
} from '../sim/opamp';
import { eventNumber, plain } from '../sim/power';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const RED = 'var(--fig-red)';
const BLUE = 'var(--fig-blue)';
const AMBER = '#f59e0b';
const SW = 2.5;

type Config = Record<string, unknown> | undefined;

interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

/** A slider that steps through a short list of allowed values. */
function Steps<T extends string | number>({ label, values, value, show, onChange }: { label: string; values: T[]; value: T; show: (n: T) => string; onChange: (n: T) => void }) {
  return (
    <label className="mx-auto flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
      {`${label}: ${show(value)}`}
      <input type="range" className="w-full accent-ink" min={0} max={values.length - 1} step={1} value={Math.max(0, values.indexOf(value))} onChange={(e) => onChange(values[Number(e.target.value)])} />
    </label>
  );
}

function Button({ onClick, children, strong = false }: { onClick: () => void; children: string; strong?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-full border px-4 py-2 text-sm font-medium ${strong ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card text-ink'}`}>
      {children}
    </button>
  );
}

const wire = (d: string, color: string = INK) => <path d={d} fill="none" stroke={color} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />;
const dot = (x: number, y: number) => <circle cx={x} cy={y} r={3.5} fill={INK} />;

/** A symbol from the schematic drawings, turned to run down the page from (x, y). */
function Down({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) rotate(90)`}>{children}</g>;
}

/** A symbol running left to right from (x, y). */
function Along({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}>{children}</g>;
}

/** The 0 V rail, drawn as a ground symbol hanging from (x, y). */
function Ground({ x, y }: { x: number; y: number }) {
  return <path d={`M${x} ${y} V${y + 6} M${x - 11} ${y + 6} H${x + 11} M${x - 7} ${y + 11} H${x + 7} M${x - 3} ${y + 16} H${x + 3}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />;
}

/** A supply connection drawn as a short bar with its voltage written above (x, y). */
function Supply({ x, y, volts }: { x: number; y: number; volts: number }) {
  return (
    <>
      <path d={`M${x - 10} ${y} H${x + 10}`} stroke={INK} strokeWidth={SW} strokeLinecap="round" />
      <text x={x} y={y - 5} textAnchor="middle" fontSize={11} fill={INK}>
        {railText(volts)}
      </text>
    </>
  );
}

function railText(v: number): string {
  return v > 0 ? `+${plain(v)} V` : v < 0 ? `−${plain(-v)} V` : '0 V';
}

/** A labeled box standing for a voltage fed into the circuit. */
function SourceBox({ x, y, word, volts, hide, wordBelow = false }: { x: number; y: number; word: string; volts: number; hide: boolean; wordBelow?: boolean }) {
  return (
    <>
      <rect x={x} y={y - 14} width={74} height={28} rx={7} fill={FACE} stroke={INK} strokeWidth={SW} />
      <text x={x + 37} y={y + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
        {hide ? '? V' : formatSigned(volts, 3)}
      </text>
      <text x={x + 37} y={wordBelow ? y + 28 : y - 19} textAnchor="middle" fontSize={11} fill={INK}>
        {word}
      </text>
    </>
  );
}

// ---------- The op-amp symbol ----------

type Pin = 'plus' | 'minus' | 'out' | 'vpos' | 'vneg';
const PIN_SAYS: Record<Pin, string> = {
  plus: 'The + input, also called the non-inverting input. The op-amp compares its voltage with the − input.',
  minus: 'The − input, also called the inverting input. Raising it pushes the output down.',
  out: 'The output. It is pushed up when + is higher than −, and down when − is higher.',
  vpos: 'A supply pin: the + side of the power. It powers the op-amp. It is not an input.',
  vneg: 'A supply pin: the − side of the power, or 0 V on a single supply. It is not an input.',
};

const TRI_W = 76;
const TRI_H = 40;

interface TriangleProps {
  x: number;
  y: number;
  /** True puts the + input on top, false the − input. */
  plusTop: boolean;
  limits: OpAmpLimits;
  names: boolean;
  picked: Pin | null;
  onPin?: (pin: Pin) => void;
  ink?: string;
}

/** The op-amp: a triangle pointing right, inputs on the left, output at the tip, supply pins top and bottom. */
function OpAmpSymbol({ x, y, plusTop, limits, names, picked, onPin, ink = INK }: TriangleProps) {
  const px = x + 30;
  const edge = TRI_H - (30 / TRI_W) * TRI_H;
  const top = y - 20;
  const bottom = y + 20;
  const plusY = plusTop ? top : bottom;
  const minusY = plusTop ? bottom : top;
  const tip = x + TRI_W;
  const named = (pin: Pin) => names || picked === pin;
  const weight = (pin: Pin) => (picked === pin ? 700 : 400);
  const hit = (pin: Pin, hx: number, hy: number, w: number, h: number) =>
    onPin ? (
      <rect
        key={`hit-${pin}`}
        x={hx}
        y={hy}
        width={w}
        height={h}
        rx={6}
        fill="transparent"
        stroke={picked === pin ? INK : 'none'}
        strokeWidth={2}
        strokeDasharray="4 3"
        role="button"
        tabIndex={0}
        aria-pressed={picked === pin}
        aria-label={`the ${pin === 'plus' ? '+ input' : pin === 'minus' ? '− input' : pin === 'out' ? 'output' : pin === 'vpos' ? 'top supply pin' : 'bottom supply pin'}`}
        style={{ cursor: 'pointer' }}
        onClick={() => onPin(pin)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPin(pin);
          }
        }}
      />
    ) : null;
  const inputName = (pin: 'plus' | 'minus', at: number, above: boolean) =>
    named(pin) && (
      <g key={`name-${pin}`}>
        <text x={x - 8} y={above ? at - 21 : at + 15} textAnchor="end" fontSize={12} fontWeight={weight(pin)} fill={INK}>
          {pin === 'plus' ? '+ input' : '− input'}
        </text>
        <text x={x - 8} y={above ? at - 8 : at + 28} textAnchor="end" fontSize={11} fill={INK}>
          {pin === 'plus' ? 'non-inverting' : 'inverting'}
        </text>
      </g>
    );
  return (
    <>
      {/* The supply pins: power in, drawn thinner, with their voltages written beside them. */}
      <path d={`M${px} ${y - edge} V${y - TRI_H} M${px} ${y + edge} V${y + TRI_H}`} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <text x={px + 6} y={y - TRI_H + 4} fontSize={11} fontWeight={weight('vpos')} fill={INK}>
        {named('vpos') ? `power ${railText(limits.high)}` : railText(limits.high)}
      </text>
      <text x={px + 6} y={y + TRI_H + 6} fontSize={11} fontWeight={weight('vneg')} fill={INK}>
        {named('vneg') ? `power ${railText(limits.low)}` : railText(limits.low)}
      </text>
      {/* Input and output pins. */}
      {wire(`M${x - 14} ${top} H${x} M${x - 14} ${bottom} H${x} M${tip} ${y} H${tip + 14}`)}
      <path d={`M${x} ${y - TRI_H} L${tip} ${y} L${x} ${y + TRI_H} Z`} fill={FACE} stroke={ink} strokeWidth={SW} strokeLinejoin="round" />
      <text x={x + 10} y={plusY + 5} textAnchor="middle" fontSize={16} fontWeight={700} fill={INK}>
        +
      </text>
      <text x={x + 10} y={minusY + 5} textAnchor="middle" fontSize={16} fontWeight={700} fill={INK}>
        {'−'}
      </text>
      {inputName('plus', plusY, plusTop)}
      {inputName('minus', minusY, !plusTop)}
      {named('out') && (
        <text x={tip + 4} y={y + 18} fontSize={12} fontWeight={weight('out')} fill={INK}>
          output
        </text>
      )}
      {hit('vpos', px - 11, y - TRI_H - 6, 22, TRI_H - edge + 8)}
      {hit('vneg', px - 11, y + edge - 2, 22, TRI_H - edge + 8)}
      {hit(plusTop ? 'plus' : 'minus', x - 20, top - 11, 34, 22)}
      {hit(plusTop ? 'minus' : 'plus', x - 20, bottom - 11, 34, 22)}
      {hit('out', tip - 6, y - 11, 26, 22)}
    </>
  );
}

// ---------- Readouts ----------

const READOUT_NAMES: Record<Readout, string> = { input: 'Input', plus: '+ input', minus: '− input', diff: 'Difference', out: 'Output', gain: 'Gain', current: 'Into the inputs' };

function readoutValue(r: Readout, res: AmpResult, input: number): string {
  if (r === 'input') return formatSigned(input, 3);
  if (r === 'plus') return formatSigned(res.plus, 3);
  if (r === 'minus') return formatSigned(res.minus, 3);
  if (r === 'diff') return formatTiny(res.diff);
  if (r === 'out') return formatSigned(res.out);
  if (r === 'gain') return Math.abs(res.gain) >= 1000 ? plain(res.gain) : `${res.gain < 0 ? '−' : ''}${plain(Math.abs(res.gain), 2)}`;
  return 'about 0 A';
}

function Readouts({ items, highlight = [] }: { items: { key: string; name: string; value: string }[]; highlight?: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="mx-auto mt-1 grid w-full max-w-sm gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(4, items.length)}, minmax(0, 1fr))` }}>
      {items.map((it) => {
        const lit = highlight.includes(it.key);
        return (
          <div key={it.key} className={`rounded-lg border px-1.5 py-1 text-center ${lit ? 'border-ink' : 'border-mist'}`} style={lit ? { boxShadow: `0 0 0 1.5px ${INK}` } : undefined}>
            <span className="block text-xs leading-tight text-ink-soft">{it.name}</span>
            <strong className="block text-sm" style={lit ? { color: RED } : undefined}>
              {it.value}
            </strong>
          </div>
        );
      })}
    </div>
  );
}

// ---------- The op-amp picture ----------

/** Where the triangle sits in each drawing. */
const X0 = 172;

/** The status sentence about the output's limits, or '' when the output is where the rules say. */
function limitSentence(res: AmpResult, limits: OpAmpLimits, mode: string): string {
  const [lo, hi] = outputRange(limits);
  if (res.outOfRange) {
    const range = limits.inputRange ?? [lo, hi];
    return `An input is outside the op-amp's input range (${formatSigned(range[0])} to ${formatSigned(range[1])}). The rules no longer hold, and the output has jumped the wrong way, to ${formatSigned(res.out)}.`;
  }
  if (!res.clipped || mode === 'open') return '';
  const low = res.wanted < lo;
  const reach = low ? lo : hi;
  const why =
    low && limits.low === 0 && limits.margin === 0
      ? 'With a single supply it cannot go below 0 V.'
      : limits.margin > 0
        ? `It stops ${plain(limits.margin)} V short of the ${railText(low ? limits.low : limits.high)} rail.`
        : `It cannot go past the ${railText(low ? limits.low : limits.high)} rail.`;
  return `The output should be ${formatSigned(res.wanted)}, but it can only reach ${formatSigned(reach)}. ${why} The two inputs no longer match.`;
}

function openSentence(res: AmpResult, limits: OpAmpLimits): string {
  if (res.outOfRange) return '';
  const [lo, hi] = outputRange(limits);
  if (res.diff === 0) return `The inputs are exactly equal, so there is nothing to amplify. The output sits at ${formatSigned(res.out)}.`;
  const sum = `${plain(limits.gain)} × ${formatTiny(res.diff)} = ${formatSigned(res.wanted)}.`;
  if (!res.clipped) return `${sum} The output follows.`;
  const end = res.wanted > 0 ? hi : lo;
  return `${sum} The output can't go past ${formatSigned(end)}, so it slams there: ${res.wanted > 0 ? '+ is higher' : '− is higher'}.`;
}

/**
 * An op-amp: a triangle with its + (non-inverting) and − (inverting) inputs on the left, its output at the tip,
 * and two supply pins, top and bottom, drawn and labeled as power. Each mode wires it differently.
 *
 * Model (see sim/opamp.ts): with no feedback, output = 100,000 × (V+ − V−), stopped at the output limits.
 * With feedback, the output is the ideal formula, stopped at the limits; the tiny leftover difference between
 * the inputs is shown as output ÷ 100,000. No current flows into the inputs.
 *
 * Config:
 *   mode        open (default): no feedback, a comparator. + on top.
 *               follower: output wired straight back to −. + on top.
 *               noninverting: Rf from the output to −, Rg from − to 0 V; gain = 1 + Rf/Rg. + on top.
 *               inverting: Rin from the input to −, Rf from the output to −, + to 0 V; gain = −Rf/Rin.
 *                 − on top, labeled "virtual ground", with input and output wave panels below.
 *               steps: a follower (or a non-inverting amplifier with rf and rg) walked through one
 *                 "Next step" at a time, as its input jumps from 0 V to `inputs`.
 *   rails       [low, high] supply voltages (default [-9, 9]; a single supply is [0, 9])
 *   plus, minus open: each input's voltage, or a list (lowest first) for a slider. A fixed input is drawn
 *               as a "reference"; one with a slider as an "input".
 *   inputs      the input voltage, or a list for a slider (follower without divider, noninverting, inverting;
 *               steps: one value, default 2)
 *   rf, rg, rin resistances in ohms, or lists for sliders (rf with rg: noninverting and steps; rf with rin: inverting)
 *   start       where sliders start: { plus, minus, input, rf, rg, rin } (default: first in each list)
 *   gain        the open-loop gain (default 100,000)
 *   limits      true: real limits. The output stops `margin` short of each rail (default 1.5 V), and the
 *               inputs must stay inside `inputRange` (default: the low rail to 1.5 V below the high rail),
 *               or the output jumps to the wrong end of its range.
 *   margin      how far short of each rail the output stops (0 for rail-to-rail; default 1.5 with limits, else 0)
 *   inputRange  with limits: [lowest, highest] voltages the inputs work at
 *   names       true labels every pin: + input / non-inverting, − input / inverting, output, power +V, power −V
 *   tap         true lets the learner tap each pin; a sentence says what it is
 *   led         open: an LED (with its resistor) from the output to the low rail, lit when the output is 2 V or
 *               more above that rail
 *   divider     follower: { top, bottom, load, supply? } ohms (supply default 9 V). Draws the loaded divider from
 *               lesson 3.3.4 with an "Add the buffer" / "Remove the buffer" button. Without the buffer the load
 *               sits on the divider's middle point; with it the op-amp copies that voltage and feeds the load.
 *   buffer      with divider: true starts with the buffer in place
 *   show        readouts to print, from: input, plus, minus, diff, out, gain, current ("Into the inputs: about 0 A").
 *               Defaults: open [plus, minus, diff, out]; follower [plus, out]; noninverting [plus, minus, out, gain];
 *               inverting [input, minus, out, gain]; with a divider [current].
 *   hide        true: no readouts, values or sentences (for questions); or a list of readouts to leave out
 *   still       true leaves out the sliders and buttons
 *   expect      one entry or a list: { plus?, minus?, input?, rf?, rg?, rin?, buffer?, out?, gain?, diff?,
 *               vminus? (the − input in a feedback circuit), divider?, load? (with a divider), clipped? }.
 *               Settings not given are at their starting values.
 *
 * Events: `slide` with `plus-<v>`, `minus-<v>`, `in-<v>`, `rf-<ohms>`, `rg-<ohms>` or `rin-<ohms>`;
 * then after every change (open) `out-high`, `out-low` or `out-mid` (mid only when the output is between its
 * limits, which in practice means the inputs are exactly equal on a split supply), and in any mode `clipped`
 * and `out-of-range` when they apply. `buffer-on`, `buffer-off`. Steps: `step-<n>` (1 to 6; `step-0` on
 * "Start again") and `settled` on the last step. Taps: `pin-plus`, `pin-minus`, `pin-out`, `pin-vpos`, `pin-vneg`.
 */
export function OpAmpFigure({ config, interactive, onEvent }: FigureProps) {
  const setup = opAmpSetup(config ?? {});
  const hide = setup.hideAll;
  const names = config?.names === true;
  const controlsOn = interactive && config?.still !== true && !hide;
  const canTap = interactive && config?.tap === true;
  const [values, setValues] = useState<OpAmpValues>(setup.start);
  const [buffered, setBuffered] = useState(setup.buffer);
  const [picked, setPicked] = useState<Pin | null>(null);
  const [step, setStep] = useState(0);

  const res = solveOpAmp(setup, values, buffered);
  const { limits, mode } = setup;
  const onPin = canTap
    ? (pin: Pin) => {
        setPicked(pin);
        onEvent?.(`pin-${pin}`);
      }
    : undefined;

  function report(next: OpAmpValues, nextBuffered = buffered) {
    const r = solveOpAmp(setup, next, nextBuffered);
    if (mode === 'open') onEvent?.(`out-${r.state}`);
    if (r.clipped) onEvent?.('clipped');
    if (r.outOfRange) onEvent?.('out-of-range');
  }
  function slide(key: keyof OpAmpValues, v: number) {
    const next = { ...values, [key]: v };
    setValues(next);
    onEvent?.('slide');
    onEvent?.(`${key === 'input' ? 'in' : key}-${eventNumber(v)}`);
    report(next);
  }
  function toggleBuffer() {
    setBuffered(!buffered);
    onEvent?.(buffered ? 'buffer-off' : 'buffer-on');
    report(values, !buffered);
  }

  const back = stepsBack(setup);
  const story = mode === 'steps' ? feedbackSteps(setup.start.input, back, limits) : [];
  const now = story[step];
  function nextStep() {
    const n = step + 1 >= story.length ? 0 : step + 1;
    setStep(n);
    onEvent?.(`step-${n}`);
    if (n === story.length - 1) onEvent?.('settled');
  }

  // What the drawing shows at each point (steps mode: the story's numbers).
  const shown = now ? { plus: now.plus, minus: now.minus, out: now.out, diff: now.diff } : res;
  const v = (n: number) => (hide ? '?' : formatSigned(n));
  const outInk = now && now.focus === 'out' ? RED : INK;
  const backInk = now && (now.focus === 'back' || now.focus === 'shrink') ? RED : INK;
  const inInk = now && now.focus === 'input' ? RED : INK;

  let drawing: ReactNode;
  let height = 170;
  let label = '';
  const railWords = `It is powered from ${railText(limits.high)} and ${railText(limits.low)}.`;

  if (mode === 'open') {
    const cy = 85;
    const plusFixed = setup.lists.plus.length <= 1;
    const minusFixed = setup.lists.minus.length <= 1;
    const word = (fixed: boolean, other: boolean) => (fixed && !other ? 'reference' : 'input');
    const led = config?.led === true;
    const lit = !hide && res.out - limits.low >= 2;
    height = led ? 210 : 170;
    drawing = (
      <>
        <SourceBox x={12} y={cy - 20} word={word(plusFixed, minusFixed)} volts={values.plus} hide={hide} />
        <SourceBox x={12} y={cy + 20} word={word(minusFixed, plusFixed)} volts={values.minus} hide={hide} wordBelow />
        {wire(`M86 ${cy - 20} H${X0 - 14} M86 ${cy + 20} H${X0 - 14}`)}
        <OpAmpSymbol x={X0} y={cy} plusTop limits={limits} names={names} picked={picked} onPin={onPin} />
        {wire(`M${X0 + TRI_W + 14} ${cy} H${led ? 340 : 300}`)}
        {led ? (
          <>
            <Down x={340} y={cy}>
              <SymbolShape kind="resistor" length={50} />
            </Down>
            <Down x={340} y={cy + 50}>
              <SymbolShape kind="led" length={48} glow={lit ? 1 : 0} color="red" />
            </Down>
            <Ground x={340} y={cy + 98} />
            <text x={352} y={cy + 30} fontSize={11} fill={INK}>
              1 kΩ
            </text>
            <text x={300} y={cy - 9} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
              {v(res.out)}
            </text>
          </>
        ) : (
          <text x={306} y={cy + 5} fontSize={15} fontWeight={700} fill={INK}>
            {v(res.out)}
          </text>
        )}
      </>
    );
    label = `An op-amp with no feedback. Its + input is fed ${hide ? 'one voltage' : formatSigned(values.plus, 3)} and its − input ${hide ? 'another' : formatSigned(values.minus, 3)}. ${railWords}${led ? ' An LED hangs from its output.' : ''}${hide ? '' : ` The output is ${formatSigned(res.out)}.`}`;
  } else if (mode === 'follower' && setup.divider) {
    const d = setup.divider;
    const loaded = loadedDivider(d, buffered, limits);
    const cy = 132;
    const loadTop = buffered ? cy : 112;
    height = 222;
    drawing = (
      <>
        {wire('M30 30 H100 M30 200 H340')}
        <Down x={30} y={30}>
          <SymbolShape kind="battery" length={170} />
        </Down>
        <text x={52} y={108} fontSize={12} fill={INK}>{`${plain(d.supply)} V`}</text>
        <Down x={100} y={30}>
          <SymbolShape kind="resistor" length={82} />
        </Down>
        <Down x={100} y={112}>
          <SymbolShape kind="resistor" length={88} />
        </Down>
        <text x={112} y={64} fontSize={11} fill={INK}>
          {formatOhms(d.top)}
        </text>
        <text x={112} y={168} fontSize={11} fill={INK}>
          {formatOhms(d.bottom)}
        </text>
        {dot(100, 112)}
        {dot(100, 200)}
        <text x={108} y={104} fontSize={13} fontWeight={700} fill={INK}>
          {v(loaded.divider)}
        </text>
        {buffered ? (
          <>
            {wire(`M100 112 H${X0 - 14} M${X0 + TRI_W + 14} ${cy} H340 M280 ${cy} V186 H150 V${cy + 20} H${X0 - 14}`)}
            {dot(280, cy)}
            <OpAmpSymbol x={X0} y={cy} plusTop limits={limits} names={names} picked={picked} onPin={onPin} />
          </>
        ) : (
          wire('M100 112 H340')
        )}
        <Down x={340} y={loadTop}>
          <SymbolShape kind="resistor" length={200 - loadTop} />
        </Down>
        <text x={352} y={loadTop + (200 - loadTop) / 2 - 4} fontSize={11} fill={INK}>
          load
        </text>
        <text x={352} y={loadTop + (200 - loadTop) / 2 + 10} fontSize={11} fill={INK}>
          {formatOhms(d.load)}
        </text>
        <text x={346} y={loadTop - 8} fontSize={13} fontWeight={700} fill={INK}>
          {v(loaded.load)}
        </text>
      </>
    );
    label = `A ${plain(d.supply)} V battery feeds a divider of ${formatOhms(d.top)} over ${formatOhms(d.bottom)}. ${buffered ? `Its middle point feeds the + input of an op-amp wired as a follower, and the op-amp's output feeds a ${formatOhms(d.load)} load.` : `A ${formatOhms(d.load)} load is joined straight to its middle point.`}${hide ? '' : ` The divider's middle point is at ${formatSigned(loaded.divider)}, and the load gets ${formatSigned(loaded.load)}.`}`;
  } else if (mode === 'follower' || (mode === 'steps' && setup.lists.rf.length === 0)) {
    const cy = 80;
    height = 160;
    drawing = (
      <>
        <SourceBox x={12} y={cy - 20} word="input" volts={shown.plus} hide={hide} />
        {wire(`M86 ${cy - 20} H${X0 - 14}`, inInk)}
        {wire(`M${X0 + TRI_W + 14} ${cy} H300`, outInk)}
        {wire(`M280 ${cy} V138 H150 V${cy + 20} H${X0 - 14}`, backInk)}
        {dot(280, cy)}
        <OpAmpSymbol x={X0} y={cy} plusTop limits={limits} names={names} picked={picked} onPin={onPin} />
        <text x={306} y={cy + 5} fontSize={15} fontWeight={700} fill={outInk}>
          {v(shown.out)}
        </text>
        {mode === 'steps' && (
          <text x={144} y={cy + 34} textAnchor="end" fontSize={12} fontWeight={700} fill={backInk}>
            {formatSigned(shown.minus)}
          </text>
        )}
      </>
    );
    label = `An op-amp wired as a follower: its output is joined straight back to its − input, and the input voltage goes to +. ${railWords}${hide ? '' : ` The input is ${formatSigned(shown.plus)} and the output ${formatSigned(shown.out)}.`}`;
  } else if (mode === 'noninverting' || mode === 'steps') {
    const cy = 75;
    const rf = mode === 'steps' ? setup.start.rf : values.rf;
    const rg = mode === 'steps' ? setup.start.rg : values.rg;
    height = 212;
    drawing = (
      <>
        <SourceBox x={12} y={cy - 20} word="input" volts={shown.plus} hide={hide} />
        {wire(`M86 ${cy - 20} H${X0 - 14}`, inInk)}
        {wire(`M${X0 + TRI_W + 14} ${cy} H300`, outInk)}
        {wire(`M290 ${cy} V140 H270 M170 140 H150 V${cy + 20} H${X0 - 14} M150 140 V150`, backInk)}
        {dot(290, cy)}
        {dot(150, 140)}
        <Along x={170} y={140}>
          <SymbolShape kind="resistor" length={100} ink={backInk} />
        </Along>
        <Down x={150} y={150}>
          <SymbolShape kind="resistor" length={44} />
        </Down>
        <Ground x={150} y={194} />
        <text x={220} y={164} textAnchor="middle" fontSize={12} fill={INK}>{`Rf ${formatOhms(rf)}`}</text>
        <text x={162} y={176} fontSize={12} fill={INK}>{`Rg ${formatOhms(rg)}`}</text>
        <OpAmpSymbol x={X0} y={cy} plusTop limits={limits} names={names} picked={picked} onPin={onPin} />
        <text x={306} y={cy + 5} fontSize={15} fontWeight={700} fill={outInk}>
          {v(shown.out)}
        </text>
        {!hide && (
          <text x={142} y={134} textAnchor="end" fontSize={12} fontWeight={700} fill={backInk}>
            {formatSigned(shown.minus)}
          </text>
        )}
      </>
    );
    label = `A non-inverting amplifier. The input goes to the op-amp's + input. Rf, ${formatOhms(rf)}, runs from the output back to the − input, and Rg, ${formatOhms(rg)}, from the − input to 0 V. ${railWords}${hide ? '' : ` The input is ${formatSigned(shown.plus)} and the output ${formatSigned(shown.out)}.`}`;
  } else {
    // Inverting.
    const cy = 110;
    const inMid = values.input;
    height = 272;
    const waveY = 182;
    const [lo, hi] = outputRange(limits);
    const scale = Math.max(Math.abs(inMid), res.clipped ? Math.max(Math.abs(lo), Math.abs(hi)) : Math.abs(res.out), 0.1) * 1.15;
    const half = 26;
    const panel = (x0: number, word: string, peak: number, f: (t: number) => number) => {
      const mid = waveY + 46;
      let d = '';
      for (let i = 0; i <= 60; i++) {
        const t = i / 60;
        const yv = mid - (f(t) / scale) * half;
        d += `${i === 0 ? 'M' : 'L'}${(x0 + 8 + t * 164).toFixed(1)} ${yv.toFixed(1)}`;
      }
      return (
        <g key={word}>
          <rect x={x0} y={waveY} width={180} height={80} rx={8} fill={FACE} stroke={INK} strokeWidth={1.5} />
          <line x1={x0 + 8} y1={mid} x2={x0 + 172} y2={mid} stroke={INK} strokeWidth={1} opacity={0.3} />
          {!hide && <path d={d} fill="none" stroke={word === 'input' ? BLUE : RED} strokeWidth={2.5} strokeLinejoin="round" />}
          <text x={x0 + 8} y={waveY + 14} fontSize={11} fill={INK}>
            {word}
          </text>
          {!hide && (
            <text x={x0 + 172} y={waveY + 74} textAnchor="end" fontSize={11} fontWeight={700} fill={INK}>
              {`peak ${formatSigned(peak)}`}
            </text>
          )}
        </g>
      );
    };
    const wave = (t: number) => Math.sin(2 * Math.PI * t);
    drawing = (
      <>
        <SourceBox x={12} y={cy - 20} word="input" volts={values.input} hide={hide} />
        <Along x={90} y={cy - 20}>
          <SymbolShape kind="resistor" length={60} />
        </Along>
        <text x={120} y={cy + 4} textAnchor="middle" fontSize={11} fill={INK}>{`Rin ${formatOhms(values.rin)}`}</text>
        {wire(`M86 ${cy - 20} H90 M150 ${cy - 20} H${X0 - 14} M150 ${cy - 20} V40 H180 M280 40 H290 V${cy} M${X0 + TRI_W + 14} ${cy} H300 M${X0 - 14} ${cy + 20} H150 V${cy + 36}`)}
        <Along x={180} y={40}>
          <SymbolShape kind="resistor" length={100} />
        </Along>
        <text x={230} y={26} textAnchor="middle" fontSize={12} fill={INK}>{`Rf ${formatOhms(values.rf)}`}</text>
        {dot(150, cy - 20)}
        {dot(290, cy)}
        <Ground x={150} y={cy + 36} />
        <text x={144} y={56} textAnchor="end" fontSize={11} fill={INK}>
          virtual ground
        </text>
        {!hide && (
          <text x={144} y={69} textAnchor="end" fontSize={11} fontWeight={700} fill={Math.abs(res.minus) >= 0.005 ? RED : INK}>
            {formatSigned(res.minus)}
          </text>
        )}
        <OpAmpSymbol x={X0} y={cy} plusTop={false} limits={limits} names={names} picked={picked} onPin={onPin} />
        <text x={306} y={cy + 5} fontSize={15} fontWeight={700} fill={INK}>
          {v(res.out)}
        </text>
        {panel(10, 'input', inMid, (t) => inMid * wave(t))}
        {panel(210, 'output (upside down)', res.out, (t) => Math.min(hi, Math.max(lo, res.gain * inMid * wave(t))))}
      </>
    );
    label = `An inverting amplifier. The input reaches the op-amp's − input through Rin, ${formatOhms(values.rin)}. Rf, ${formatOhms(values.rf)}, runs from the output back to the − input, and the + input goes to 0 V, so the − input is held at 0 V: a virtual ground. ${railWords} Below, the input and output as waves.${hide ? '' : ` With ${formatSigned(values.input)} in, the output is ${formatSigned(res.out)}.`}`;
  }

  // Sentences and readouts.
  const pickedLine = picked ? PIN_SAYS[picked] : '';
  let status = '';
  if (!hide && mode !== 'steps') {
    const limit = limitSentence(res, limits, mode);
    if (mode === 'open') status = limit || openSentence(res, limits);
    else if (setup.divider) {
      const loaded = loadedDivider(setup.divider, buffered, limits);
      status = buffered
        ? `With the buffer: the divider gives ${formatSigned(loaded.divider)}, and the op-amp copies it to the load. The op-amp's input takes about no current, so the divider does not sag. ${limit}`.trim()
        : `Without the buffer: the load draws ${plain(loaded.loadMilliamps, 2)} mA from the divider's middle point, and the output sags to ${formatSigned(loaded.divider)}.`;
    } else if (limit) status = limit;
    else if (mode === 'follower') status = `The output copies the input: ${formatSigned(res.out)}.`;
    else if (mode === 'noninverting') status = `Gain = 1 + ${formatOhms(values.rf)} ÷ ${formatOhms(values.rg)} = ${plain(res.gain, 2)}. The − input sits at ${formatSigned(res.minus)}, the same as the + input.`;
    else status = `Gain = −${formatOhms(values.rf)} ÷ ${formatOhms(values.rin)} = ${formatSigned(res.gain).replace(' V', '')}. The output is ${plain(Math.abs(res.gain), 2)} times the input, upside down.`;
  }
  const items = setup.readouts.filter((r) => !(r === 'current' && setup.divider && !buffered)).map((r) => ({ key: r, name: READOUT_NAMES[r], value: readoutValue(r, res, values.input) }));
  const stepItems = now
    ? [
        { key: 'plus', name: '+ input', value: formatSigned(now.plus) },
        { key: 'minus', name: '− input', value: formatSigned(now.minus) },
        { key: 'diff', name: 'Difference', value: formatTiny(now.diff) },
        { key: 'out', name: 'Output', value: formatSigned(now.out) },
      ]
    : [];
  const focusKeys: Record<string, string[]> = { rest: [], input: ['plus'], diff: ['diff'], out: ['out'], back: ['minus'], shrink: ['diff', 'out', 'minus'], settled: ['out', 'diff'] };
  const sliders: { key: keyof OpAmpValues; label: string; show: (n: number) => string }[] =
    mode === 'open'
      ? [
          { key: 'plus', label: '+ input', show: (n) => formatSigned(n, 3) },
          { key: 'minus', label: '− input', show: (n) => formatSigned(n, 3) },
        ]
      : mode === 'steps' || setup.divider
        ? []
        : [
            { key: 'input', label: 'Input', show: (n) => formatSigned(n, 3) },
            { key: 'rf', label: 'Rf', show: formatOhms },
            { key: 'rg', label: 'Rg', show: formatOhms },
            { key: 'rin', label: 'Rin', show: formatOhms },
          ];

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox={`0 0 400 ${height}`} className="mx-auto block w-full" role={canTap ? 'group' : 'img'} aria-label={label}>
        {drawing}
      </svg>
      {now ? <Readouts items={stepItems} highlight={focusKeys[now.focus]} /> : <Readouts items={items} />}
      {now && (
        <div className="mt-2 text-center text-sm" role="status">
          <p className="mt-0 mb-0 font-semibold">{`Step ${step} of ${story.length - 1}: ${now.title}`}</p>
          <p className="mt-0.5 mb-0">{now.says}</p>
        </div>
      )}
      {(pickedLine || status) && (
        <p className="mt-1 mb-0 text-center text-sm" role="status" style={!pickedLine && (res.clipped || res.outOfRange) && mode !== 'open' ? { color: RED } : undefined}>
          {pickedLine || status}
        </p>
      )}
      {canTap && !picked && <p className="mt-1 mb-0 text-center text-sm text-ink-soft">Tap a pin to name it.</p>}
      {controlsOn && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {now && <Button onClick={nextStep} strong>{step >= story.length - 1 ? 'Start again' : 'Next step'}</Button>}
          {setup.divider && <Button onClick={toggleBuffer} strong>{buffered ? 'Remove the buffer' : 'Add the buffer'}</Button>}
          {sliders.map((s) => setup.lists[s.key].length > 1 && <Steps key={s.key} label={s.label} values={setup.lists[s.key]} value={values[s.key]} show={s.show} onChange={(n) => slide(s.key, n)} />)}
        </div>
      )}
    </div>
  );
}

// ---------- Sensors ----------

const LEVEL_WORDS: Record<string, string> = { dark: 'dark', dim: 'dim', room: 'room light', bright: 'bright', sun: 'sunlight' };

function levelWord(kind: SensorKind, level: string | number): string {
  return kind === 'ldr' ? (LEVEL_WORDS[String(level)] ?? String(level)) : `${plain(Number(level))} °C`;
}

/** An LDR (a resistor in a circle with light arrows) or a thermistor (a resistor with a slanted line), along 0 to `length`. */
function SensorShape({ kind, length, r = 24 }: { kind: SensorKind; length: number; r?: number }) {
  const c = length / 2;
  return (
    <>
      <SymbolShape kind="resistor" length={length} />
      {kind === 'ldr' ? (
        <>
          <circle cx={c} cy={0} r={r} fill="none" stroke={INK} strokeWidth={2} />
          {/* Two arrows of light pointing in (they come from the right of the page once turned down). */}
          <path d={`M${c - 4} ${-r - 18} l6 13 m0 0 l-5 -2 m5 2 l1 -5 M${c + 8} ${-r - 18} l6 13 m0 0 l-5 -2 m5 2 l1 -5`} fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        </>
      ) : (
        <path d={`M${c - 18} 16 L${c + 14} -16 H${c + 22}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      )}
    </>
  );
}

/** A sun whose size and rays follow the light level, a moon in the dark, or a thermometer. */
function Weather({ kind, x, y, at }: { kind: SensorKind; x: number; y: number; at: number }) {
  if (kind === 'ntc') {
    const fill = Math.min(1, Math.max(0, at / 80));
    return (
      <g>
        <rect x={x - 5} y={y - 26} width={10} height={42} rx={5} fill={FACE} stroke={INK} strokeWidth={1.8} />
        <rect x={x - 2.5} y={y + 12 - 34 * fill} width={5} height={34 * fill + 4} fill={RED} />
        <circle cx={x} cy={y + 20} r={7} fill={RED} stroke={INK} strokeWidth={1.8} />
      </g>
    );
  }
  if (at <= 0)
    return <path d={`M${x + 4} ${y - 12} A12 12 0 1 0 ${x + 6} ${y + 11} A9 9 0 1 1 ${x + 4} ${y - 12} Z`} fill={FACE} stroke={INK} strokeWidth={1.8} />;
  const r = 6 + 6 * (at / 100);
  const rays = Math.round(4 + 8 * (at / 100));
  return (
    <g>
      {Array.from({ length: rays }, (_, i) => {
        const a = (2 * Math.PI * i) / rays;
        return <line key={i} x1={x + Math.cos(a) * (r + 3)} y1={y + Math.sin(a) * (r + 3)} x2={x + Math.cos(a) * (r + 8)} y2={y + Math.sin(a) * (r + 8)} stroke={AMBER} strokeWidth={2} strokeLinecap="round" />;
      })}
      <circle cx={x} cy={y} r={r} fill={AMBER} fillOpacity={0.35 + 0.65 * (at / 100)} stroke={INK} strokeWidth={1.5} />
    </g>
  );
}

type Stage = 'sense' | 'decide' | 'drive';
const STAGE_SAYS: Record<Stage, string> = {
  sense: 'Sense: the sensor and a fixed resistor make a divider. Its middle point turns the light level into a voltage.',
  decide: 'Decide: the comparator checks that voltage against the threshold from the reference divider. Its output is high or low, nothing in between.',
  drive: 'Drive: the comparator can only give a small current, so a transistor switches the LED for it.',
};
const STAGE_SPAN: Record<Stage, [number, number]> = { sense: [4, 112], decide: [116, 262], drive: [266, 394] };

interface SwitchDrawing {
  s: SensorSetup;
  level: string | number;
  volts: number;
  high: boolean;
  /** The LED (or lamp) glow, 0 to 1. */
  glow: number;
  hide: boolean;
  picked: Stage | null;
  onStage?: (stage: Stage) => void;
  points: { on: number; off: number };
}

/** The whole light-activated switch: sense (sensor divider), decide (comparator and reference), drive (transistor and LED). */
function SwitchCircuit({ s, level, volts, high, glow, hide, picked, onStage, points }: SwitchDrawing) {
  const sensorTop = s.position === 'top';
  const split = points.on !== points.off;
  const flat: OpAmpLimits = { low: 0, high: s.supply, margin: 0, inputRange: null, gain: 100_000 };
  const lamp = s.direct;
  return (
    <>
      {picked && <rect x={STAGE_SPAN[picked][0]} y={4} width={STAGE_SPAN[picked][1] - STAGE_SPAN[picked][0]} height={226} rx={10} fill={INK} fillOpacity={0.06} stroke={INK} strokeWidth={1.5} strokeDasharray="5 4" />}
      {/* Sense. */}
      <Supply x={50} y={22} volts={s.supply} />
      {wire('M50 22 V28')}
      <Down x={50} y={28}>{sensorTop ? <SensorShape kind={s.kind} length={72} r={21} /> : <SymbolShape kind="resistor" length={72} />}</Down>
      <Down x={50} y={100}>{sensorTop ? <SymbolShape kind="resistor" length={72} /> : <SensorShape kind={s.kind} length={72} r={21} />}</Down>
      <Ground x={50} y={172} />
      {dot(50, 100)}
      <text x={14} y={sensorTop ? 68 : 140} textAnchor="middle" fontSize={11} fill={INK}>
        {s.kind === 'ldr' ? 'LDR' : 'NTC'}
      </text>
      <text x={22} y={sensorTop ? 140 : 68} textAnchor="middle" fontSize={11} fill={INK}>
        {formatOhms(s.fixed)}
      </text>
      <Weather kind={s.kind} x={102} y={sensorTop ? 58 : 142} at={levelX(s.kind, level)} />
      {!hide && (
        <text x={62} y={94} fontSize={12} fontWeight={700} fill={INK}>
          {formatSigned(volts)}
        </text>
      )}
      {wire(`M50 100 H${X0_S - 14}`)}
      {/* Decide: the reference divider and the comparator. */}
      <Supply x={130} y={128} volts={s.supply} />
      {wire('M130 128 V132')}
      <Down x={130} y={132}>
        <SymbolShape kind="resistor" length={42} />
      </Down>
      <Down x={130} y={174}>
        <SymbolShape kind="resistor" length={42} />
      </Down>
      <Ground x={130} y={216} />
      {dot(130, 174)}
      {wire(`M130 174 H150 V140 H${X0_S - 14}`)}
      <text x={114} y={196} textAnchor="end" fontSize={11} fill={INK}>
        {split ? `on ${plain(points.on, 2)} V` : 'threshold'}
      </text>
      <text x={114} y={209} textAnchor="end" fontSize={11} fill={INK}>
        {split ? `off ${plain(points.off, 2)} V` : `${plain(s.threshold, 2)} V`}
      </text>
      <OpAmpSymbol x={X0_S} y={120} plusTop limits={flat} names={false} picked={null} />
      {!hide && (
        <text x={266} y={106} fontSize={11} fontWeight={700} fill={INK}>
          {high ? `${plain(s.supply)} V` : '0 V'}
        </text>
      )}
      {/* Drive. */}
      {lamp ? (
        <>
          {wire(`M${X0_S + TRI_W + 14} 120 H348`)}
          <Down x={348} y={120}>
            <SymbolShape kind="lamp" length={60} glow={0} />
          </Down>
          {glow > 0 && <circle cx={348} cy={150} r={11} fill={AMBER} opacity={0.12 + glow} />}
          <Ground x={348} y={180} />
          <text x={366} y={154} fontSize={11} fill={INK}>
            lamp
          </text>
        </>
      ) : (
        <>
          <Along x={X0_S + TRI_W + 14} y={120}>
            <SymbolShape kind="resistor" length={56} />
          </Along>
          {wire(`M${X0_S + TRI_W + 70} 120 H331`)}
          <text x={X0_S + TRI_W + 42} y={142} textAnchor="middle" fontSize={11} fill={INK}>
            10 kΩ
          </text>
          <Supply x={348} y={22} volts={s.supply} />
          <Down x={348} y={22}>
            <SymbolShape kind="resistor" length={40} />
          </Down>
          <Down x={348} y={62}>
            <SymbolShape kind="led" length={38} glow={glow} color="red" />
          </Down>
          <text x={336} y={46} textAnchor="end" fontSize={11} fill={INK}>
            470 Ω
          </text>
          <text x={334} y={86} textAnchor="end" fontSize={11} fill={INK}>
            LED
          </text>
          {/* An NPN transistor: base bar, collector up to the LED, emitter down to 0 V. */}
          <circle cx={340} cy={120} r={22} fill={FACE} stroke={INK} strokeWidth={SW} />
          <line x1={331} y1={108} x2={331} y2={132} stroke={INK} strokeWidth={SW * 1.6} strokeLinecap="round" />
          {wire('M331 114 L348 102 V100 M331 126 L348 138 V190')}
          <path d="M5 0 L-5 -5 L-5 5 Z" fill={INK} transform="translate(343 134.5) rotate(35)" />
          <Ground x={348} y={190} />
        </>
      )}
      {/* The three stages. */}
      {(['sense', 'decide', 'drive'] as Stage[]).map((st) => {
        const [a, b] = STAGE_SPAN[st];
        const on = picked === st;
        const pill = (
          <>
            <rect x={a} y={236} width={b - a} height={22} rx={11} fill={on ? INK : FACE} stroke={INK} strokeWidth={1.5} />
            <text x={(a + b) / 2} y={251} textAnchor="middle" fontSize={12} fontWeight={700} fill={on ? 'var(--fig-on-ink)' : INK} style={{ pointerEvents: 'none' }}>
              {st}
            </text>
          </>
        );
        return onStage ? (
          <g
            key={st}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`the ${st} stage`}
            style={{ cursor: 'pointer' }}
            onClick={() => onStage(st)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onStage(st);
              }
            }}
          >
            {pill}
          </g>
        ) : (
          <g key={st}>{pill}</g>
        );
      })}
    </>
  );
}

const X0_S = 175;
const SAMPLES_PER_SECOND = 20;

/** The hysteresis graph: the sensor voltage so far, the switching points, and a strip showing when the LED was on. */
function DriftGraph({ seq, upTo, states, points }: { seq: number[]; upTo: number; states: boolean[]; points: { on: number; off: number } }) {
  const X = 44;
  const W = 340;
  const Y = 12;
  const H = 96;
  const mid = (points.on + points.off) / 2;
  const lo = mid - 1.1;
  const hi = mid + 1.1;
  const gx = (i: number) => X + (i / (seq.length - 1)) * W;
  const gy = (v: number) => Y + H - ((v - lo) / (hi - lo)) * H;
  let d = '';
  for (let i = 0; i <= upTo && i < seq.length; i++) d += `${i === 0 ? 'M' : 'L'}${gx(i).toFixed(1)} ${gy(seq[i]).toFixed(1)}`;
  const split = points.on !== points.off;
  return (
    <svg viewBox="0 0 400 150" className="mx-auto block w-full" role="img" aria-label={`A graph of the sensor voltage over time, wobbling as it drifts slowly through the switching point${split ? `s: on above ${plain(points.on)} V, off below ${plain(points.off)} V` : ` at ${plain(points.on)} V`}. A strip underneath shows when the LED was on.`}>
      <rect x={X} y={Y} width={W} height={H} fill={FACE} stroke={INK} strokeWidth={1.2} />
      <text x={X - 4} y={Y + 10} textAnchor="end" fontSize={11} fill={INK}>{`${plain(hi, 1)} V`}</text>
      <text x={X - 4} y={Y + H} textAnchor="end" fontSize={11} fill={INK}>{`${plain(lo, 1)} V`}</text>
      <line x1={X} y1={gy(points.on)} x2={X + W} y2={gy(points.on)} stroke={RED} strokeWidth={1.5} strokeDasharray="6 4" />
      {split && <line x1={X} y1={gy(points.off)} x2={X + W} y2={gy(points.off)} stroke={BLUE} strokeWidth={1.5} strokeDasharray="6 4" />}
      <text x={X + 4} y={gy(points.on) - 4} fontSize={11} fill={INK}>
        {split ? `on above ${plain(points.on, 2)} V` : `switch at ${plain(points.on, 2)} V`}
      </text>
      {split && (
        <text x={X + W - 4} y={gy(points.off) + 13} textAnchor="end" fontSize={11} fill={INK}>
          {`off below ${plain(points.off, 2)} V`}
        </text>
      )}
      {d && <path d={d} fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" />}
      <text x={X - 4} y={133} textAnchor="end" fontSize={11} fill={INK}>
        LED
      </text>
      <rect x={X} y={122} width={W} height={14} fill={FACE} stroke={INK} strokeWidth={1.2} />
      {states.slice(0, upTo + 1).map((on, i) => (on && i < seq.length - 1 ? <rect key={i} x={gx(i)} y={123} width={gx(i + 1) - gx(i) + 0.5} height={12} fill="#ef4444" /> : null))}
      <text x={X} y={147} fontSize={11} fill={INK}>
        time
      </text>
    </svg>
  );
}

/**
 * A light or temperature sensor, from a plain divider up to a complete light-activated switch.
 *
 * Model (see sim/opamp.ts): the LDR follows a rounded table: dark 100 kΩ, dim 20 kΩ, room light 5 kΩ,
 * bright 1 kΩ, sunlight 200 Ω. The thermistor (NTC) is 10 kΩ at 25 °C: 0 °C 33 kΩ, 10 °C 20 kΩ, 40 °C 5 kΩ,
 * 60 °C 2.5 kΩ, 80 °C 1.2 kΩ. The divider output is supply × bottom ÷ (top + bottom). The comparator is ideal:
 * its output is the supply when the sensor voltage (on +) is above the threshold (on −), else 0 V. The
 * transistor is simply on or off with it.
 *
 * Config:
 *   stage      divider (default): the sensor and a fixed resistor across a battery, with a voltmeter on the
 *                middle point, and a light (or temperature) slider
 *              switch: sensor divider → comparator with a reference divider → transistor with a 10 kΩ base
 *                resistor → LED with a 470 Ω resistor. Three tappable stage labels: sense, decide, drive.
 *              hysteresis: the switch, plus a graph of a slowly drifting, wobbling sensor voltage played with
 *                "Play", a hysteresis slider, and a count of the LED's changes
 *   sensor     ldr (default) or ntc
 *   fixedOhms  the fixed resistor (default 10 kΩ)
 *   supply     the battery (default 9 V)
 *   position   top: the sensor above the fixed resistor (the voltage rises with light or heat)
 *              bottom: below it (the voltage rises in the dark or the cold).
 *              Default top for stage: divider, bottom otherwise (so the LED lights in the dark).
 *   levels     slider choices, in order: ldr names from dark, dim, room, bright, sun; ntc temperatures from
 *              0, 10, 25, 40, 60, 80 (default all)
 *   start      the starting level (default the first)
 *   threshold  switch and hysteresis: the reference voltage (default half the supply)
 *   hyst       hysteresis: the hysteresis in volts, or a list for the slider (default [0, 0.1, 0.4]). The on point
 *              is threshold + hyst/2 and the off point threshold − hyst/2. With the fixed drift these give
 *              7, 5 and 1 LED changes.
 *   direct     switch: the comparator drives a lamp directly, with no transistor; a status line says it can't
 *              supply enough current (about 20 mA, where the lamp needs about 300 mA)
 *   hide       true for questions: no readouts or sentences, the LED drawn dark
 *   still      true leaves out the slider and buttons (hysteresis: the whole run is drawn at once)
 *   expect     a list of { level, sensorOhms?, volts?, led? (switch only) }; hysteresis: { hyst, flips }
 *
 * Events: `slide`, `level-<name or °C>`, then (switch) `led-on` or `led-off` after every change.
 * Taps on the stage labels: `stage-sense`, `stage-decide`, `stage-drive`. Hysteresis: `hyst-<volts>`, and on
 * "Play" `play` followed at once by `flicker` (the LED will change more than once) or `steady` (once).
 */
export function SensorFigure({ config, interactive, onEvent }: FigureProps) {
  const s = sensorSetup(config ?? {});
  const hide = config?.hide === true;
  const still = config?.still === true;
  const controlsOn = interactive && !still && !hide;
  const [level, setLevel] = useState<string | number>(s.start);
  const [picked, setPicked] = useState<Stage | null>(null);
  const [hyst, setHyst] = useState(s.hyst[0]);
  const seq = driftSequence(s.threshold);
  const points = switchPoints(s.threshold, s.stage === 'hysteresis' ? hyst : 0);
  const run = runLed(seq, points);
  const [upTo, setUpTo] = useState(still ? seq.length - 1 : -1);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const reading = sensorReading(s, level);
  const playing = s.stage === 'hysteresis';
  const volts = playing ? seq[Math.max(0, upTo)] : reading.volts;
  const high = playing ? upTo >= 0 && run.states[upTo] : reading.high;
  const glow = hide || !high ? 0 : s.direct ? COMPARATOR_MILLIAMPS / ((s.supply / LAMP_OHMS) * 1000) : 1;

  function slide(next: string | number) {
    setLevel(next);
    onEvent?.('slide');
    onEvent?.(`level-${typeof next === 'number' ? eventNumber(next) : next}`);
    if (s.stage === 'switch') onEvent?.(sensorReading(s, next).high ? 'led-on' : 'led-off');
  }
  function pickStage(st: Stage) {
    setPicked(st);
    onEvent?.(`stage-${st}`);
  }
  function play() {
    cancelAnimationFrame(frame.current);
    onEvent?.('play');
    onEvent?.(run.flips > 1 ? 'flicker' : 'steady');
    let last = performance.now();
    let t = 0;
    setUpTo(0);
    const tick = (now: number) => {
      t += Math.min(0.1, (now - last) / 1000);
      last = now;
      const i = Math.min(seq.length - 1, Math.floor(t * SAMPLES_PER_SECOND));
      setUpTo(i);
      if (i < seq.length - 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }
  function changeHyst(h: number) {
    cancelAnimationFrame(frame.current);
    setHyst(h);
    setUpTo(still ? seq.length - 1 : -1);
    onEvent?.(`hyst-${eventNumber(h)}`);
  }

  const name = s.kind === 'ldr' ? 'light-dependent resistor (LDR)' : 'thermistor';
  const word = levelWord(s.kind, level);
  let drawing: ReactNode;
  let height = 262;
  let label: string;
  if (s.stage === 'divider') {
    height = 222;
    const top = s.position === 'top';
    drawing = (
      <>
        {wire('M40 30 H170 M40 200 H290')}
        <Down x={40} y={30}>
          <SymbolShape kind="battery" length={170} />
        </Down>
        <text x={62} y={108} fontSize={12} fill={INK}>{`${plain(s.supply)} V`}</text>
        <Down x={170} y={30}>{top ? <SensorShape kind={s.kind} length={85} /> : <SymbolShape kind="resistor" length={85} />}</Down>
        <Down x={170} y={115}>{top ? <SymbolShape kind="resistor" length={85} /> : <SensorShape kind={s.kind} length={85} />}</Down>
        {dot(170, 115)}
        {dot(170, 200)}
        <text x={136} y={top ? 68 : 153} textAnchor="end" fontSize={12} fill={INK}>
          {s.kind === 'ldr' ? 'LDR' : 'thermistor'}
        </text>
        {!hide && (
          <text x={136} y={top ? 82 : 167} textAnchor="end" fontSize={12} fontWeight={700} fill={INK}>
            {formatOhms(Number(reading.sensorOhms.toPrecision(3)))}
          </text>
        )}
        <text x={156} y={top ? 162 : 77} textAnchor="end" fontSize={12} fill={INK}>
          {formatOhms(s.fixed)}
        </text>
        <Weather kind={s.kind} x={232} y={top ? 66 : 156} at={levelX(s.kind, level)} />
        {wire('M170 115 H290')}
        <Down x={290} y={115}>
          <SymbolShape kind="voltmeter" length={85} />
        </Down>
        <text x={290} y={162} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
          V
        </text>
        <text x={312} y={162} fontSize={15} fontWeight={700} fill={INK}>
          {hide ? '? V' : formatSigned(reading.volts)}
        </text>
      </>
    );
    label = `A ${plain(s.supply)} V battery across a ${name} and a ${formatOhms(s.fixed)} resistor in series, with the ${name} ${top ? 'on top' : 'underneath'}. A voltmeter reads the point between them. It is ${word}.${hide ? '' : ` The sensor is ${formatOhms(Number(reading.sensorOhms.toPrecision(3)))} and the voltmeter reads ${formatSigned(reading.volts)}.`}`;
  } else {
    drawing = <SwitchCircuit s={s} level={level} volts={volts} high={high} glow={glow} hide={hide} picked={picked} onStage={interactive ? pickStage : undefined} points={points} />;
    label = `A light-activated switch in three stages. Sense: a ${name} and a ${formatOhms(s.fixed)} resistor make a divider. Decide: an op-amp comparator checks the divider's voltage, on its + input, against a reference on its − input. Drive: ${s.direct ? 'the comparator feeds a lamp directly' : 'the comparator turns on a transistor through a 10 kΩ resistor, and the transistor lights an LED'}.${hide ? '' : ` The ${s.direct ? 'lamp' : 'LED'} is ${high ? 'on' : 'off'}.`}`;
  }

  let status = '';
  if (!hide) {
    if (picked) status = STAGE_SAYS[picked];
    else if (s.stage === 'divider') status = `${word[0].toUpperCase()}${word.slice(1)}: the sensor is ${formatOhms(Number(reading.sensorOhms.toPrecision(3)))}, and the middle point is at ${formatSigned(reading.volts)}.`;
    else if (s.stage === 'switch')
      status = s.direct
        ? high
          ? `The comparator's output is high, but it can give only about ${COMPARATOR_MILLIAMPS} mA. The lamp needs about ${plain((s.supply / LAMP_OHMS) * 1000, 0)} mA, so it barely glows.`
          : 'The divider is below the threshold, so the comparator\'s output is low and the lamp is off.'
        : `${word[0].toUpperCase()}${word.slice(1)}: ${formatSigned(reading.volts)} is ${reading.high ? 'above' : 'below'} the ${plain(s.threshold, 2)} V threshold, so the comparator's output is ${reading.high ? 'high, the transistor is on and the LED lights' : 'low, the transistor is off and the LED is dark'}.`;
  }
  const changes = upTo < 0 ? 0 : run.states.slice(0, upTo + 1).reduce((n, on, i, all) => n + (on !== (i === 0 ? false : all[i - 1]) ? 1 : 0), 0);
  const done = upTo >= seq.length - 1;
  const countLine = !playing || hide ? '' : upTo < 0 ? 'Tap Play to let the evening light drift past the switching point.' : done ? (run.flips > 1 ? `The LED flickered: it changed ${run.flips} times.` : `The LED changed ${run.flips === 1 ? 'once' : `${run.flips} times`} and stayed that way: no flicker.`) : `LED changes so far: ${changes}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox={`0 0 400 ${height}`} className="mx-auto block w-full" role={interactive && s.stage !== 'divider' ? 'group' : 'img'} aria-label={label}>
        {drawing}
      </svg>
      {playing && <DriftGraph seq={seq} upTo={hide ? -1 : upTo} states={run.states} points={points} />}
      {!hide && (status || countLine) && (
        <p className="mt-1 mb-0 text-center text-sm" role="status" style={s.direct && high && !picked ? { color: RED } : undefined}>
          {countLine && <span className="block font-medium">{countLine}</span>}
          {!playing || picked ? status : null}
        </p>
      )}
      {controlsOn && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {playing ? (
            <>
              <Button onClick={play} strong>
                Play
              </Button>
              {s.hyst.length > 1 && <Steps label="Hysteresis" values={s.hyst} value={hyst} show={(h) => (h === 0 ? 'none' : `${plain(h, 2)} V`)} onChange={changeHyst} />}
            </>
          ) : (
            s.levels.length > 1 && <Steps label={s.kind === 'ldr' ? 'Light' : 'Temperature'} values={s.levels} value={level} show={(l) => levelWord(s.kind, l)} onChange={slide} />
          )}
        </div>
      )}
    </div>
  );
}

