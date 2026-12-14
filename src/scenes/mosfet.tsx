import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { SceneEvent } from './LoopScene';
import { SymbolShape } from './schematic';
import { formatOhms } from '../sim/bands';
import { eventNumber, plain } from '../sim/power';
import {
  STATE_WORDS,
  TRANS_NAMES,
  baseMilliamps,
  fingerVolts,
  formatAmps,
  formatChannel,
  formatHeat,
  formatVolts,
  mosConfig,
  mosSwitch,
  terminalNote,
  terminalsOf,
  worstWatts,
  type Readout,
  type Terminal,
  type TransItem,
  type TransKind,
} from '../sim/mosfet';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const BLUE = 'var(--fig-blue)';
const RED = 'var(--fig-red)';
const AMBER = 'var(--fig-amber-text)';
const GLOW = '#f59e0b';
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

function Press({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full border border-mist bg-card px-3 py-1.5 text-sm font-medium text-ink">
      {children}
    </button>
  );
}

/** How often a floating gate's stray voltage jumps while a finger is near, in milliseconds. */
const FLICKER_MS = 450;

// ---------- A MOSFET switching a load ----------

/** The MOSFET symbol used in both pictures: a gate plate beside a channel bar, with the drain above and the source below. */
function MosSymbol({ x, y, ink = INK, k = 1 }: { x: number; y: number; ink?: string; k?: number }) {
  // (x, y) is where the channel bar's middle sits. The gate lead arrives from the left at (x - 8, y).
  return (
    <g fill="none" stroke={ink} strokeWidth={2.5 * k} strokeLinecap="round" strokeLinejoin="round">
      <line x1={x - 8} y1={y - 19} x2={x - 8} y2={y + 19} />
      <line x1={x} y1={y - 23} x2={x} y2={y + 23} strokeWidth={3.2 * k} />
      <path d={`M ${x} ${y - 17} H ${x + 16}`} />
      <path d={`M ${x} ${y + 17} H ${x + 16}`} />
    </g>
  );
}

/**
 * An N-channel MOSFET switching a load: the load hangs from the battery's + end, the MOSFET sits
 * underneath it and connects it to the battery's − end. The gate is on the left.
 *
 * config.supply: the battery's voltage (default 12).
 * config.load: `{ kind: lamp | motor | led | resistor, ohms, label }` (default a 6 Ω lamp).
 *   An "led" stands for an LED with its resistor: give the pair's ohms.
 * config.vth: threshold voltage (default 2). config.vFull: the gate voltage for fully on (default 4.5).
 * config.ron: resistance when fully on, in ohms (default 0.1).
 * The gate is driven in one of these ways:
 *   config.gate: a list of gate voltages, lowest first: the learner gets a slider. `startGate` picks one.
 *   config.control: a control voltage (such as 5) joined to the gate through a push button.
 *     `switch: true` draws a switch in place of the button. Let go and, with no pull-down, the gate keeps its charge.
 *   config.floating: true leaves the gate joined to nothing. `startGate` is the stray voltage it starts with (default 0).
 *   none of these: a still picture with `startGate` volts on the gate.
 * config.finger: true adds a "Bring a finger near the gate" button (with `floating` or `control`). While the finger
 *   is near an unconnected gate, the gate voltage jumps about twice a second through a fixed made-up run
 *   (off, partly on, fully on in no tidy order); taken away, the gate keeps whatever it had.
 * config.pulldown: true fits a pull-down resistor from the gate to the battery's − end; "add" gives the learner a
 *   button to fit it. Fitted, an undriven gate sits at 0 V and the finger does nothing.
 * config.maxWatts: the heat the MOSFET can stand. Above it the symbol turns red and a warning shows.
 * config.show: which readings to print, from gate, gateCurrent, current, vds, power (a bar), state, ohms.
 *   Default [gate, current, state].
 * config.compare: `{ baseOhms }` adds two lines setting the gate's current (about 0) against what a bipolar
 *   transistor's base would take from the same control voltage through that resistor.
 * config.names: true prints "gate", "drain" and "source" by the symbol.
 * config.hide: true leaves every reading out and shows the load unlit (for questions). The gate voltage of a
 *   slider or still picture stays printed by the gate, because it is part of the question.
 * config.expect: `{ at, state, amps, vds, watts, ohms, hot, baseMilliamps }` or a list of them, checked by the lesson checker.
 *
 * Events: `gate-<volts>` when the slider moves; `press` and `release` for the button or switch;
 * `finger-near`, `finger-away`; `flicker` each time the stray voltage jumps; `steady` when the finger comes near
 * and nothing happens (pull-down fitted, or the button held); `stuck-on` when the button is let go and the load
 * stays on; `pulldown-added`, `pulldown-removed`. After every change one of `off`, `partly`, `on`, and `hot`
 * when the heat is above `maxWatts`.
 */
export function MosSwitchFigure({ config, interactive, onEvent }: FigureProps) {
  const c = mosConfig(config ?? {});
  const [gate, setGate] = useState(c.pulldown === 'fitted' && c.drive !== 'control' ? 0 : c.startGate);
  const [pressed, setPressed] = useState(false);
  const [near, setNear] = useState(false);
  const [fitted, setFitted] = useState(c.pulldown === 'fitted');
  const step = useRef(0);
  const send = useRef(onEvent);
  send.current = onEvent;

  const result = mosSwitch(c, gate);
  const hot = c.maxWatts !== null && result.watts > c.maxWatts;
  const canFloat = c.drive === 'floating' || c.drive === 'control';
  const driven = c.drive === 'slider' || c.drive === 'fixed' || (c.drive === 'control' && pressed);
  const drifting = near && !fitted && !driven;

  /** Set the gate voltage and say what the MOSFET is now doing. */
  const apply = (volts: number, first: string[] = []) => {
    setGate(volts);
    for (const e of first) send.current?.(e);
    const now = mosSwitch(c, volts);
    send.current?.(now.state);
    if (c.maxWatts !== null && now.watts > c.maxWatts) send.current?.('hot');
  };

  useEffect(() => {
    if (!drifting) return;
    const timer = setInterval(() => {
      const volts = fingerVolts(c, step.current);
      step.current += 1;
      apply(volts, ['flicker']);
    }, FLICKER_MS);
    return () => clearInterval(timer);
    // The part's figures are fixed for the life of the picture, so only `drifting` matters here.
  }, [drifting]);

  const slide = (volts: number) => apply(volts, [`gate-${eventNumber(volts)}`]);
  const press = () => {
    if (pressed) {
      setPressed(false);
      // With no pull-down, the charge on the gate has nowhere to go: it stays where it was.
      const volts = fitted ? 0 : gate;
      apply(volts, mosSwitch(c, volts).state !== 'off' ? ['release', 'stuck-on'] : ['release']);
    } else {
      setPressed(true);
      apply(c.control, ['press']);
    }
  };
  const finger = () => {
    if (near) {
      setNear(false);
      apply(gate, ['finger-away']);
    } else {
      setNear(true);
      apply(gate, fitted || driven ? ['finger-near', 'steady'] : ['finger-near']);
    }
  };
  const pulldown = () => {
    if (fitted) {
      setFitted(false);
      apply(gate, ['pulldown-removed']);
    } else {
      setFitted(true);
      apply(pressed ? gate : 0, ['pulldown-added']);
    }
  };

  const shows = (what: Readout) => !c.hide && c.show.includes(what);
  const share = c.hide ? 0 : Math.min(1, result.share);
  const mosInk = hot && !c.hide ? RED : INK;
  const showPulldown = fitted;
  const loadX = 250;
  const gateY = 155;
  const leftEnd = c.drive === 'control' ? 120 : c.drive === 'floating' ? 130 : 70;
  const gateWord = drifting ? 'jumping about' : formatVolts(gate);
  const stateLine = `The MOSFET is ${STATE_WORDS[result.state]}`;
  const label =
    `A ${plain(c.supply)} V battery, a ${c.loadLabel} and a MOSFET in one loop. The MOSFET's gate ` +
    (c.drive === 'control' ? `is joined to ${plain(c.control)} V through a ${c.toggle ? 'switch' : 'push button'}, which is ${pressed ? 'closed' : 'open'}` : c.drive === 'floating' ? 'is joined to nothing' : `has ${formatVolts(gate)} on it`) +
    (showPulldown ? ', with a pull-down resistor from the gate to the battery\'s negative end' : '') +
    (near ? '. A finger is near the gate' : '') +
    (c.hide ? '.' : `. ${stateLine}.`);

  const barMax = worstWatts(c);

  return (
    <div className="space-y-2">
      <svg viewBox="0 0 400 250" className="mx-auto block w-full max-w-md" role="img" aria-label={label}>
        {/* The battery, on the right, + end at the top. */}
        <g transform="translate(350 40) rotate(90)">
          <SymbolShape kind="battery" length={180} />
        </g>
        <path d="M 362 116 h 8 m -4 -4 v 8" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        <text x={364} y={152} fontSize={12} fill={INK}>{`${plain(c.supply)} V`}</text>

        {/* Top and bottom wires. */}
        <g fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
          <path d={`M ${loadX} 40 H 350`} />
          <path d={`M ${showPulldown ? 150 : loadX} 220 H 350`} />
          {/* Drain up to the load, source down to the bottom wire. */}
          <path d={`M ${loadX} 120 V 138 H ${loadX - 16}`} stroke={mosInk} />
          <path d={`M ${loadX - 16} 172 H ${loadX} V 220`} stroke={mosInk} />
          {/* The gate lead. */}
          <path d={`M ${loadX - 24} ${gateY} H ${leftEnd}`} />
        </g>
        {showPulldown && <circle cx={loadX} cy={220} r={3.5} fill={INK} />}

        {/* The load. */}
        {c.loadKind === 'motor' ? (
          <g>
            <line x1={loadX} y1={40} x2={loadX} y2={66} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
            <line x1={loadX} y1={94} x2={loadX} y2={120} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
            <circle cx={loadX} cy={80} r={14} fill={FACE} stroke={INK} strokeWidth={2.5} />
            <text x={loadX} y={85} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
              M
            </text>
            {share > 0 && (
              <path d={`M ${loadX + 19} 68 a 22 22 0 0 1 0 24 m 0 0 l 1 -7 m -1 7 l -6 -3`} fill="none" stroke={AMBER} strokeWidth={2} strokeLinecap="round" opacity={0.35 + 0.65 * share} />
            )}
          </g>
        ) : (
          <g transform={`translate(${loadX} 40) rotate(90)`}>
            <SymbolShape kind={c.loadKind} length={80} glow={c.loadKind === 'resistor' ? 0 : share} />
          </g>
        )}
        <text x={loadX - 22} y={84} textAnchor="end" fontSize={12} fill={INK}>
          {c.loadLabel}
        </text>

        {/* The MOSFET. */}
        <MosSymbol x={loadX - 16} y={gateY} ink={mosInk} />
        {c.names && !c.hide && (
          <g fontSize={10.5} fill={INK}>
            <text x={loadX - 34} y={gateY + 15} textAnchor="end">
              gate
            </text>
            <text x={loadX + 8} y={136}>
              drain
            </text>
            <text x={loadX + 8} y={182}>
              source
            </text>
          </g>
        )}

        {/* What drives the gate. */}
        {(c.drive === 'slider' || c.drive === 'fixed') && (
          <g>
            <circle cx={66} cy={gateY} r={4.5} fill={FACE} stroke={INK} strokeWidth={2} />
            <text x={66} y={gateY - 14} textAnchor="middle" fontSize={11} fill={INK}>
              gate voltage
            </text>
            <text x={66} y={gateY + 22} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
              {formatVolts(gate)}
            </text>
          </g>
        )}
        {c.drive === 'control' && (
          <g>
            <line x1={36} y1={gateY} x2={50} y2={gateY} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
            <g transform={`translate(50 ${gateY})`}>
              <SymbolShape kind={c.toggle ? 'switch' : 'button'} length={70} closed={pressed} />
            </g>
            <circle cx={32} cy={gateY} r={4.5} fill={FACE} stroke={INK} strokeWidth={2} />
            <text x={32} y={gateY + 20} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
              {`${plain(c.control)} V`}
            </text>
            <text x={32} y={gateY + 33} textAnchor="middle" fontSize={10} fill={INK}>
              control
            </text>
          </g>
        )}
        {c.drive === 'floating' && (
          <g>
            <circle cx={126} cy={gateY} r={4.5} fill={FACE} stroke={INK} strokeWidth={2} />
            <text x={112} y={gateY + 4} textAnchor="end" fontSize={11} fill={INK}>
              {showPulldown ? '' : 'not connected'}
            </text>
          </g>
        )}
        {showPulldown && (
          <g>
            <g transform={`translate(150 ${gateY}) rotate(90)`}>
              <SymbolShape kind="resistor" length={65} />
            </g>
            <circle cx={150} cy={gateY} r={3.5} fill={INK} />
            <text x={138} y={gateY + 30} textAnchor="end" fontSize={11} fill={INK}>
              pull-down
            </text>
            <text x={138} y={gateY + 43} textAnchor="end" fontSize={11} fill={INK}>
              10 kΩ
            </text>
          </g>
        )}

        {/* A fingertip hovering over the gate wire. */}
        {near && (
          <g>
            <g transform={`rotate(-24 190 ${gateY - 14})`}>
              <path d={`M 179 ${gateY - 96} V ${gateY - 25} a 11 11 0 0 0 22 0 V ${gateY - 96}`} fill={TAN} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
              <path d={`M 183 ${gateY - 44} v 14 a 7 7 0 0 0 14 0 v -14`} fill={PART} stroke={INK} strokeWidth={1.5} />
            </g>
            {drifting && <path d={`M 184 ${gateY - 9} l 3 4 l -4 2 M 194 ${gateY - 11} l 0 5 l 4 1 M 203 ${gateY - 8} l -2 4 l 4 2`} fill="none" stroke={AMBER} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        )}
      </svg>

      {!c.hide && (
        <div className="space-y-0.5 text-center text-sm" role="status">
          {shows('gate') && (
            <p>
              {'Gate voltage: '}
              <strong>{gateWord}</strong>
              {!driven && !drifting && !fitted && canFloat && gate > 0 ? <span className="text-ink-soft"> (charge left on the gate)</span> : null}
            </p>
          )}
          {shows('gateCurrent') && (
            <p>
              {'Current into the gate: '}
              <strong>about 0</strong>
            </p>
          )}
          {shows('ohms') && (
            <p>
              {'The MOSFET\'s resistance: '}
              <strong>{result.state === 'off' ? 'no path through it' : formatChannel(result.ohms)}</strong>
            </p>
          )}
          {shows('current') && (
            <p>
              {`Current through the ${c.loadLabel}: `}
              <strong>{formatAmps(result.amps)}</strong>
            </p>
          )}
          {shows('vds') && (
            <p>
              {'Voltage across the MOSFET: '}
              <strong>{formatVolts(result.vds)}</strong>
            </p>
          )}
          {shows('state') && (
            <p>
              {'The MOSFET is '}
              <strong>{STATE_WORDS[result.state]}</strong>
              {'.'}
            </p>
          )}
          {shows('power') && (
            <div className="mx-auto mt-1 grid w-full max-w-xs grid-cols-[auto_minmax(5rem,1fr)_auto] items-center gap-x-2 text-sm" aria-label={`Heat in the MOSFET: ${formatHeat(result.watts)}`}>
              <span>Heat in the MOSFET</span>
              <span className="block h-3 overflow-hidden rounded-full border border-mist bg-card" aria-hidden="true">
                <span className="block h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.min(1, result.watts / barMax) * 100}%`, background: hot ? RED : GLOW }} />
              </span>
              <span className="text-right font-semibold tabular-nums">{formatHeat(result.watts)}</span>
            </div>
          )}
          {hot && <p style={{ color: RED }}>{`The MOSFET is overheating: ${formatHeat(result.watts)} is more than the ${formatHeat(c.maxWatts ?? 0)} it can stand.`}</p>}
          {c.baseOhms !== null && (
            <div className="mx-auto mt-2 max-w-xs rounded-xl border border-mist bg-card px-3 py-2 text-left">
              <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">Current the control has to supply</p>
              <p>
                {'Into this MOSFET\'s gate: '}
                <strong>about 0</strong>
              </p>
              <p>
                {`Into a bipolar transistor's base, through ${formatOhms(c.baseOhms)}: `}
                <strong>{formatAmps(baseMilliamps(driven ? gate : 0, c.baseOhms) / 1000)}</strong>
              </p>
            </div>
          )}
        </div>
      )}

      {interactive && c.drive === 'slider' && c.gateValues.length > 1 && <Steps label="Gate voltage" values={c.gateValues} value={gate} show={(n) => `${plain(n)} V`} onChange={slide} />}
      {interactive && (c.drive === 'control' || (canFloat && (c.finger || c.pulldown === 'add'))) && (
        <div className="flex flex-wrap justify-center gap-2">
          {c.drive === 'control' && <Press onClick={press}>{c.toggle ? (pressed ? 'Open the switch' : 'Close the switch') : pressed ? 'Let go of the button' : 'Press the button'}</Press>}
          {c.finger && <Press onClick={finger}>{near ? 'Take the finger away' : 'Bring a finger near the gate'}</Press>}
          {c.pulldown === 'add' && <Press onClick={pulldown}>{fitted ? 'Take the pull-down resistor out' : 'Add a pull-down resistor'}</Press>}
        </div>
      )}
    </div>
  );
}

// ---------- Transistor symbols and packages ----------

const UP = -1;

/** Where a symbol's three terminals end, for names and tap areas: the control on the left, one above, one below. */
function upperTerminal(kind: TransKind): Terminal {
  // A PNP is drawn the usual way for its job: emitter at the top, toward the supply's + side.
  return kind === 'nmos' ? 'drain' : kind === 'pnp' ? 'emitter' : 'collector';
}
function lowerTerminal(kind: TransKind): Terminal {
  return kind === 'nmos' ? 'source' : kind === 'pnp' ? 'collector' : 'emitter';
}

/** An NPN or PNP symbol: a bar for the base, two slanted lines, and an arrow on the emitter. */
function BjtSymbol({ cx, cy, kind, arrowInk }: { cx: number; cy: number; kind: 'npn' | 'pnp'; arrowInk: string }) {
  const s = kind === 'pnp' ? UP : 1; // which side the emitter is on: below for NPN, above for PNP
  const bx = cx - 8;
  const from = { x: bx, y: cy + s * 7 };
  const to = { x: cx + 14, y: cy + s * 22 };
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const ux = (to.x - from.x) / len;
  const uy = (to.y - from.y) / len;
  // NPN: the arrowhead sits at the outer end, pointing out. PNP: it sits near the bar, pointing in.
  const out = kind === 'npn';
  const tip = out ? { x: from.x + ux * len * 0.92, y: from.y + uy * len * 0.92 } : { x: from.x + ux * len * 0.22, y: from.y + uy * len * 0.22 };
  const dx = out ? ux : -ux;
  const dy = out ? uy : -uy;
  const back = { x: tip.x - dx * 11, y: tip.y - dy * 11 };
  const head = `M ${tip.x} ${tip.y} L ${back.x - dy * 5.5} ${back.y + dx * 5.5} L ${back.x + dy * 5.5} ${back.y - dx * 5.5} Z`;
  return (
    <g fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <circle cx={cx + 2} cy={cy} r={30} fill={FACE} strokeWidth={1.8} />
      <line x1={cx - 46} y1={cy} x2={bx} y2={cy} />
      <line x1={bx} y1={cy - 17} x2={bx} y2={cy + 17} strokeWidth={3.4} />
      <path d={`M ${bx} ${cy - s * 7} L ${cx + 14} ${cy - s * 22} V ${cy - s * 48}`} />
      <path d={`M ${from.x} ${from.y} L ${to.x} ${to.y} V ${cy + s * 48}`} />
      <path d={head} fill={arrowInk} stroke={arrowInk} strokeWidth={1.5} />
    </g>
  );
}

function NmosSymbol({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <circle cx={cx + 2} cy={cy} r={30} fill={FACE} strokeWidth={1.8} />
      <line x1={cx - 46} y1={cy} x2={cx - 12} y2={cy} />
      <MosSymbol x={cx - 4} y={cy} />
      <path d={`M ${cx + 12} ${cy - 17} H ${cx + 14} V ${cy - 48}`} />
      <path d={`M ${cx + 12} ${cy + 17} H ${cx + 14} V ${cy + 48}`} />
    </g>
  );
}

/** A small plastic transistor seen from its flat side: a rounded-top body on three legs. */
function Package({ cx, top }: { cx: number; top: number }) {
  return (
    <g stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      {[-14, 0, 14].map((dx) => (
        <line key={dx} x1={cx + dx} y1={top + 34} x2={cx + dx} y2={top + 68} />
      ))}
      <path d={`M ${cx - 22} ${top + 36} V ${top + 9} a 9 9 0 0 1 9 -9 H ${cx + 13} a 9 9 0 0 1 9 9 V ${top + 36} Z`} fill={TAN} />
      <path d={`M ${cx - 15} ${top + 8} H ${cx + 15}`} strokeWidth={1.2} opacity={0.5} />
    </g>
  );
}

/**
 * Transistor symbols, and the small three-legged plastic part they stand for.
 *
 * config.items: one to three transistors, each `{ id, kind: npn | pnp | nmos, label?, legs? }`.
 *   An NPN and an N-channel MOSFET are drawn with the control terminal on the left, the terminal the main current
 *   enters at the top and the one it leaves by at the bottom. A PNP is drawn emitter-up, the way it is used.
 *   `legs` names the package's legs left to right facing the flat side, such as [emitter, base, collector].
 *   Real parts differ, so the picture names legs only when the lesson supplies them.
 * config.symbol: false leaves the schematic symbols out (default: shown).
 * config.package: true draws the plastic part under each symbol.
 * config.names: true prints the terminal names (base, collector, emitter, or gate, drain, source).
 * config.arrow: true colors the emitter arrow and adds a line saying which way it points.
 * config.hide: true leaves out the names, the arrow note and the kind of transistor (for questions).
 * config.tap: true makes each transistor tappable (two or three of them).
 * config.pins: true (one transistor) makes its three terminals tappable.
 *
 * Events: `part-<id>` when a transistor is tapped; `pin-base`, `pin-collector`, `pin-emitter`, `pin-gate`,
 * `pin-drain` or `pin-source` when a terminal is tapped.
 */
export function TransPartsFigure({ config, interactive, onEvent }: FigureProps) {
  const items = ((config?.items as TransItem[] | undefined) ?? [{ id: 't', kind: 'npn' as TransKind }]).slice(0, 3);
  const hide = config?.hide === true;
  const symbol = config?.symbol !== false;
  const pack = config?.package === true;
  const names = config?.names === true && !hide;
  const arrow = config?.arrow === true && !hide && symbol;
  const tap = config?.tap === true && interactive && items.length > 1;
  const pins = config?.pins === true && interactive && items.length === 1;
  const [picked, setPicked] = useState<string | null>(null);
  const [pin, setPin] = useState<Terminal | null>(null);

  const centers = items.length === 1 ? [200] : items.length === 2 ? [110, 290] : [70, 200, 330];
  const legNames = pack && names && items.some((i) => i.legs);
  let y = 6;
  const symbolY = symbol ? y + 54 : 0;
  if (symbol) y += 112;
  const packTop = pack ? y + 2 : 0;
  if (pack) y += 74 + (legNames ? 52 : 0);
  const shownLabel = (item: TransItem) => item.label ?? (hide ? undefined : TRANS_NAMES[item.kind]);
  const anyLabel = items.some((i) => shownLabel(i));
  const labelY = anyLabel ? (y += 18) : 0;
  const height = y + 10;

  const describe = (item: TransItem) => (hide ? 'a transistor' : TRANS_NAMES[item.kind]);
  const label = `${items.length === 1 ? 'A transistor' : `${items.length} transistors`}${symbol ? ' as schematic symbols' : ''}${pack ? `${symbol ? ', each with' : ' as'} a small three-legged plastic part` : ''}: ${items.map(describe).join('; ')}.`;

  const pickPin = (which: Terminal) => {
    setPin(which);
    onEvent?.(`pin-${which}`);
  };
  const keys = (go: () => void) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      go();
    }
  };
  const only = items[0];
  const placeOf = (t: Terminal): string => {
    if (symbol) return t === terminalsOf(only.kind)[0] ? 'left' : t === upperTerminal(only.kind) ? 'top' : 'bottom';
    const at = only.legs?.indexOf(t) ?? 0;
    return ['left leg', 'middle leg', 'right leg'][at];
  };

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 400 ${height}`} className="mx-auto block w-full" role={tap || pins ? 'group' : 'img'} aria-label={label}>
        {items.map((item, i) => {
          const cx = centers[i];
          const chosen = picked === item.id;
          const [control] = terminalsOf(item.kind);
          const upper = upperTerminal(item.kind);
          const lower = lowerTerminal(item.kind);
          const body = (
            <g>
              {symbol && (item.kind === 'nmos' ? <NmosSymbol cx={cx} cy={symbolY} /> : <BjtSymbol cx={cx} cy={symbolY} kind={item.kind} arrowInk={arrow ? AMBER : INK} />)}
              {symbol && names && (
                <g fontSize={10.5} fill={INK}>
                  <text x={cx - 44} y={symbolY - 7} textAnchor="middle">
                    {control}
                  </text>
                  <text x={cx + 20} y={symbolY - 40}>
                    {upper}
                  </text>
                  <text x={cx + 20} y={symbolY + 46}>
                    {lower}
                  </text>
                </g>
              )}
              {pack && <Package cx={cx} top={packTop} />}
              {pack &&
                names &&
                item.legs?.map((leg, n) => (
                  <text key={leg} transform={`translate(${cx + (n - 1) * 14 + 3.5} ${packTop + 74}) rotate(90)`} fontSize={10} fill={INK}>
                    {leg}
                  </text>
                ))}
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
              <g key={item.id} role="button" tabIndex={0} aria-pressed={chosen} aria-label={`${shownLabel(item) ?? `Transistor ${i + 1}`}${hide ? '' : `: ${describe(item)}`}`} onClick={press} onKeyDown={keys(press)} style={{ cursor: 'pointer' }}>
                <rect x={cx - 62} y={2} width={124} height={height - 4} rx={10} fill="transparent" stroke={INK} strokeWidth={chosen ? 2 : 1} strokeDasharray={chosen ? '6 4' : undefined} opacity={chosen ? 1 : 0.25} />
                {body}
              </g>
            );
          }
          if (pins) {
            const zone = (which: Terminal, x: number, top: number, w: number, h: number) => {
              const on = pin === which;
              return (
                <g key={which} role="button" tabIndex={0} aria-pressed={on} aria-label={`The ${placeOf(which)} ${symbol ? 'terminal' : ''}`.trim()} onClick={() => pickPin(which)} onKeyDown={keys(() => pickPin(which))} style={{ cursor: 'pointer' }}>
                  <rect x={x} y={top} width={w} height={h} rx={8} fill={on ? BLUE : 'transparent'} fillOpacity={on ? 0.14 : 0} stroke={INK} strokeWidth={on ? 2 : 1} strokeDasharray={on ? '6 4' : undefined} opacity={on ? 1 : 0.25} />
                </g>
              );
            };
            return (
              <g key={item.id}>
                {body}
                {symbol
                  ? [zone(control, cx - 78, symbolY - 22, 68, 44), zone(upper, cx - 8, symbolY - 52, 86, 50), zone(lower, cx - 8, symbolY + 2, 86, 50)]
                  : (item.legs ?? []).map((leg, n) => zone(leg, cx + (n - 1) * 14 - 6.5, packTop + 38, 13, 34))}
              </g>
            );
          }
          return <g key={item.id}>{body}</g>;
        })}
      </svg>

      {arrow && <p className="text-center text-xs text-ink-soft">The arrow is always on the emitter. It points the way conventional current flows: out of an NPN, into a PNP.</p>}
      {pack && !hide && !items.some((i) => i.legs) && <p className="text-center text-xs text-ink-soft">Which leg is which differs from part to part: the datasheet says.</p>}
      {pins && (
        <p className="text-center text-sm" role="status">
          {pin === null ? `Tap one of the three ${symbol ? 'terminals' : 'legs'}.` : hide ? `You tapped the ${placeOf(pin)}${symbol ? ' terminal' : ''}.` : terminalNote(only.kind, pin)}
        </p>
      )}
    </div>
  );
}
