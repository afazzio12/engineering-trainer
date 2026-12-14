import { useState, type ReactNode } from 'react';
import type { SceneEvent } from './LoopScene';
import { SymbolShape } from './schematic';
import { formatOhms } from '../sim/bands';
import {
  STATE_WORDS,
  bjtOutcome,
  burntResult,
  bjtSetup,
  formatBaseAmps,
  formatLoadAmps,
  formatMilliwatts,
  saturationAmps,
  tapSetup,
  tapState,
  tapWaste,
  type BjtCircuit,
  type BjtDrive,
  type BjtLoad,
  type BjtResult,
  type BjtSetup,
  type BjtType,
} from '../sim/bjt';
import { eventNumber, plain } from '../sim/power';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const RED = 'var(--fig-red)';
const BLUE = 'var(--fig-blue)';
const WATER = 'var(--fig-water)';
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

// ---------- The transistor switch ----------

const TOP = 20;
const BOT = 206;
const COL = 240; // the column the collector and emitter sit on
const BAR = 222; // the base bar
const LEFT = 40; // the control side's column
const SUPPLY_X = 350;
const SW = 2.5;

const LED_NAMES = ['red', 'yellow', 'green', 'blue', 'white'] as const;
type LedName = (typeof LED_NAMES)[number];

const wire = (d: string) => <path d={d} fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />;

/** A symbol from the schematic drawings, turned to run down the page from (x, y). */
function Down({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) rotate(90)`}>{children}</g>;
}

/** A symbol running left to right from (x, y). */
function Along({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y})`}>{children}</g>;
}

interface CircuitProps {
  type: BjtType;
  setup: BjtSetup;
  circuit: BjtCircuit;
  drive: BjtDrive;
  result: BjtResult;
  burnt: boolean;
  hot: boolean;
  hide: boolean;
  names: boolean;
  label: string;
}

function loadName(load: BjtLoad): string {
  return load.label ?? (load.kind === 'led' ? 'LED' : load.kind);
}

/** One transistor switch, drawn as a schematic with two loops: the control side on the left, the load side on the right. */
function Circuit({ type, setup, circuit, drive, result, burnt, hot, hide, names, label }: CircuitProps) {
  const load = setup.load;
  const below = type === 'pnp' || circuit.follower; // the load hangs below the transistor
  const cy = below ? 86 : 140;
  const y0 = below ? cy + 22 : TOP; // where the load's stretch of wire starts
  const loadLength = below ? BOT - y0 : cy - 22 - TOP;
  const loadMid = y0 + loadLength / 2;
  const supplyMid = (TOP + BOT) / 2;
  const most = saturationAmps(circuit);
  const drawn = hide ? 0 : most > 0 ? Math.min(1, result.ic / (circuit.follower ? (circuit.supply - 0.2) / circuit.loadOhms : most)) : 0;
  const showBase = !hide && setup.show.includes('base');
  const showCollector = !hide && setup.show.includes('collector');
  const ink = hot && !hide ? RED : INK;
  const mode = drive.mode;
  const hasBattery = mode === 'voltage' || (mode === 'button' && type === 'npn');
  const leftMid = (cy + BOT) / 2;

  // The emitter is the bottom leg of an NPN and (as drawn here, emitter up) the top leg of a PNP.
  const emitterDy = type === 'npn' ? 1 : -1;
  const legFrom = { x: BAR, y: cy + 7 * emitterDy };
  const legTo = { x: COL, y: cy + 22 * emitterDy };
  const along = type === 'npn' ? 0.72 : 0.38; // where the arrowhead sits
  const ax = legFrom.x + (legTo.x - legFrom.x) * along;
  const ay = legFrom.y + (legTo.y - legFrom.y) * along;
  const turn = (Math.atan2(legTo.y - legFrom.y, legTo.x - legFrom.x) * 180) / Math.PI + (type === 'npn' ? 0 : 180);

  return (
    <svg viewBox="0 0 400 226" className="mx-auto block w-full" role="img" aria-label={label}>
      {/* The load side: supply battery, rails, and the stretch of wire without the load on it. */}
      {wire(`M${COL} ${TOP} H${SUPPLY_X} M${mode === 'current' ? 60 : LEFT} ${BOT} H${SUPPLY_X}`)}
      {below ? wire(`M${COL} ${TOP} V${cy - 22}`) : wire(`M${COL} ${cy + 22} V${BOT}`)}
      <Down x={SUPPLY_X} y={TOP}>
        <SymbolShape kind="battery" length={BOT - TOP} />
      </Down>
      <text x={329} y={supplyMid - 10} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
        +
      </text>
      <text x={332} y={supplyMid + 16} textAnchor="end" fontSize={13} fill={INK}>{`${plain(circuit.supply)} V`}</text>

      {/* The load. */}
      {load.kind === 'led' ? (
        <>
          <Down x={COL} y={y0}>
            <SymbolShape kind="resistor" length={52} />
          </Down>
          <Down x={COL} y={y0 + 52}>
            <SymbolShape kind="led" length={loadLength - 52} glow={drawn} color={LED_NAMES.includes(load.color as LedName) ? (load.color as LedName) : undefined} />
          </Down>
          <text x={258} y={y0 + 30} fontSize={12} fill={INK}>
            {formatOhms(load.ohms)}
          </text>
          <text x={270} y={y0 + 52 + (loadLength - 52) / 2 + 20} fontSize={12} fill={INK}>
            {loadName(load)}
          </text>
        </>
      ) : load.kind === 'motor' ? (
        <>
          {wire(`M${COL} ${y0} V${loadMid - 15} M${COL} ${loadMid + 15} V${y0 + loadLength}`)}
          {drawn > 0 && (
            <circle cx={COL} cy={loadMid} r={20.5} fill="none" stroke={BLUE} strokeWidth={3.5} strokeDasharray="14 18.2" strokeLinecap="round">
              <animateTransform attributeName="transform" type="rotate" from={`0 ${COL} ${loadMid}`} to={`360 ${COL} ${loadMid}`} dur={`${(0.7 / Math.max(0.15, drawn)).toFixed(2)}s`} repeatCount="indefinite" />
            </circle>
          )}
          <circle cx={COL} cy={loadMid} r={15} fill={FACE} stroke={INK} strokeWidth={SW} />
          <text x={COL} y={loadMid + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
            M
          </text>
          <text x={268} y={loadMid + 4} fontSize={12} fill={INK}>
            {loadName(load)}
          </text>
        </>
      ) : (
        <>
          <Down x={COL} y={y0}>
            <SymbolShape kind={load.kind} length={loadLength} glow={drawn} />
          </Down>
          <text x={load.kind === 'lamp' ? 268 : 258} y={loadMid + 4} fontSize={12} fill={INK}>
            {load.kind === 'resistor' && !load.label ? formatOhms(load.ohms) : loadName(load)}
          </text>
        </>
      )}
      {showCollector && (
        <text x={224} y={loadMid + 4} textAnchor="end" fontSize={13} fontWeight={700} fill={INK}>
          {formatLoadAmps(result.ic)}
        </text>
      )}

      {/* The control side. */}
      {mode === 'current' ? (
        <>
          <rect x={22} y={cy - 16} width={76} height={32} rx={7} fill={FACE} stroke={INK} strokeWidth={SW} />
          <text x={60} y={cy + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>
            control
          </text>
          {wire(`M60 ${cy + 16} V${BOT} M98 ${cy} H${BAR}`)}
        </>
      ) : (
        <>
          {hasBattery ? (
            <>
              <Down x={LEFT} y={cy}>
                <SymbolShape kind="battery" length={BOT - cy} />
              </Down>
              <text x={61} y={leftMid - 9} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
                +
              </text>
              <text x={56} y={leftMid + 17} fontSize={12} fill={INK}>{`${plain(drive.control)} V`}</text>
            </>
          ) : (
            wire(`M${LEFT} ${cy} V${BOT}`)
          )}
          {mode === 'button' ? (
            <>
              {wire(`M${LEFT} ${cy} H48`)}
              <Along x={48} y={cy}>
                <SymbolShape kind="button" length={52} closed={drive.pressed && !hide} />
              </Along>
              {wire(`M100 ${cy} H104`)}
            </>
          ) : (
            wire(`M${LEFT} ${cy} H104`)
          )}
          {drive.baseOhms === null ? (
            wire(`M104 ${cy} H${BAR}`)
          ) : (
            <>
              <Along x={104} y={cy}>
                <SymbolShape kind="resistor" length={76} />
              </Along>
              {wire(`M180 ${cy} H${BAR}`)}
              <text x={142} y={cy + 24} textAnchor="middle" fontSize={12} fill={INK}>
                {formatOhms(drive.baseOhms)}
              </text>
            </>
          )}
        </>
      )}
      {showBase && (
        <text x={mode === 'current' ? 160 : 142} y={cy - 15} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
          {burnt ? '' : formatBaseAmps(result.ib)}
        </text>
      )}

      {/* The transistor: a circle, the base bar, and two legs. The arrow is on the emitter. */}
      <circle cx={230} cy={cy} r={25} fill={FACE} stroke={ink} strokeWidth={SW} />
      <line x1={BAR} y1={cy - 14} x2={BAR} y2={cy + 14} stroke={ink} strokeWidth={SW * 1.6} strokeLinecap="round" />
      <path d={`M${BAR} ${cy - 7} L${COL} ${cy - 22} M${BAR} ${cy + 7} L${COL} ${cy + 22}`} fill="none" stroke={ink} strokeWidth={SW} strokeLinecap="round" />
      <path d="M5 0 L-5 -5 L-5 5 Z" fill={ink} transform={`translate(${ax.toFixed(1)} ${ay.toFixed(1)}) rotate(${turn.toFixed(1)})`} />
      {burnt && !hide && <path d={`M222 ${cy - 9} L240 ${cy + 9} M240 ${cy - 9} L222 ${cy + 9} M231 ${cy - 12} L231 ${cy + 12}`} fill="none" stroke={RED} strokeWidth={3} strokeLinecap="round" />}
      {names && (
        <>
          <text x={250} y={cy - 27} fontSize={12} fill={INK}>
            {type === 'npn' ? 'collector' : 'emitter'}
          </text>
          <text x={250} y={cy + 35} fontSize={12} fill={INK}>
            {type === 'npn' ? 'emitter' : 'collector'}
          </text>
          <text x={202} y={cy + 17} textAnchor="end" fontSize={12} fill={INK}>
            base
          </text>
        </>
      )}
    </svg>
  );
}

function describeCircuit(type: BjtType, setup: BjtSetup, circuit: BjtCircuit, drive: BjtDrive): string {
  const load = `${setup.load.kind === 'led' ? 'an LED with its resistor' : `a ${loadName(setup.load)}`}`;
  const where = circuit.follower
    ? `Its collector goes straight to the supply's + side, and ${load} sits between its emitter and the bottom rail.`
    : type === 'npn'
      ? `${load[0].toUpperCase()}${load.slice(1)} sits between the supply's + side and the collector. The emitter goes to the bottom rail.`
      : `Its emitter goes to the supply's + side, and ${load} sits between the collector and the bottom rail.`;
  const control =
    drive.mode === 'current'
      ? 'A control box feeds a small current into the base.'
      : drive.mode === 'button'
        ? `A push button and ${drive.baseOhms === null ? 'a plain wire' : `a ${formatOhms(drive.baseOhms)} resistor`} lead to the base.`
        : `A control signal reaches the base through ${drive.baseOhms === null ? 'a plain wire, with no resistor' : `a ${formatOhms(drive.baseOhms)} resistor`}.`;
  return `A circuit with ${type === 'npn' ? 'an NPN' : 'a PNP'} transistor and a ${plain(circuit.supply)} V supply. ${where} ${control}`;
}

function stateSentence(result: BjtResult, burnt: boolean): string {
  if (burnt) return 'The transistor has burned out. Nothing flows.';
  return `The transistor is ${STATE_WORDS[result.state]}.`;
}

/**
 * A transistor used as a switch, drawn as a schematic: a control loop on the left that feeds the base,
 * and a load loop on the right that the transistor switches.
 *
 * Config:
 *   type           'npn' (default) or 'pnp'. NPN: load between supply + and the collector, emitter to the bottom rail.
 *                  PNP: emitter to supply +, load from the collector to the bottom rail; it turns on when its
 *                  base is pulled low.
 *   pair           true draws an NPN circuit above a PNP one, both fed the same control voltage (drive: voltage only)
 *   layout         'emitter-load': the wrong layout, with the load under an NPN's emitter. The load then
 *                  never gets more than the control voltage minus 0.7 V. (NPN, not an LED load, not drive: current.)
 *   supply         the supply voltage (required)
 *   load           { kind: lamp | motor | led | resistor, ohms, label?, vf?, color? } (required).
 *                  For an LED, `ohms` is its series resistor and `color` (red, yellow, green, blue, white) or `vf`
 *                  sets its forward voltage (default 2 V).
 *   gain           collector current ÷ base current while partly on (default 100)
 *   drive          'voltage' (default): a control voltage and a base resistor
 *                  'current': a box that feeds a set base current (no resistor shown)
 *                  'button': a push button in the base's path. NPN: it joins the control battery to the base
 *                  resistor. PNP: it joins the base resistor to the bottom rail.
 *   control        the control voltage (default: first of `controls`; for a button, the supply voltage)
 *   controls       drive: voltage: a list of control voltages for a slider, lowest first.
 *                  In a pair with exactly two, two buttons are shown instead ("Signal low", "Signal high").
 *   baseResistor   ohms, or `none`: the base wired straight to the control. With `none` the transistor burns
 *                  out as soon as it is driven, and a "Fit a new transistor" button appears.
 *   baseResistors  a list of base resistors for a slider, lowest first
 *   baseMicroamps  drive: current: the base current in µA (default: first of `baseCurrents`)
 *   baseCurrents   drive: current: a list of base currents in µA for a slider, lowest first
 *   pressed        drive: button: true starts with the button held down
 *   show           which readings to print, from: base, collector (both on the drawing), vce, power (heat in the
 *                  transistor, as a bar), loadPower (a bar), state ("off", "partly on", "fully on").
 *                  Default: [collector, state].
 *   names          true labels the collector, base and emitter
 *   hotMilliwatts  heat in the transistor above this turns it red, says so, and sends `hot`
 *   maxBaseMilliamps  the base current that burns the transistor out (default 50 with baseResistor: none, else no limit)
 *   hide           true for questions: no readings, no status, the load drawn off
 *   still          true leaves out the sliders and buttons
 *   expect         one set of readings, or a list, that the checker verifies:
 *                  { control?, baseResistor?, baseMicroamps?, pressed?, type? (pair only),
 *                    base (mA), collector (mA), vce (V), loadVolts (V), power (mW), loadPower (mW),
 *                    state: off | active | saturated, burnt, hot }
 *
 * Events: `slide` with `control-<volts>`, `rb-<ohms>` or `ib-<microamps>`; `press` and `release`;
 * then after every change `on` or `off`, plus `saturated` (fully on) or `active` (partly on), `hot`,
 * and `burnt`. `replaced` when a new transistor is fitted. In a pair the state events are
 * `npn-on`, `npn-off`, `npn-saturated`, `npn-active` and the same with `pnp-`.
 */
export function BjtSwitchFigure({ config, interactive, onEvent }: FigureProps) {
  const setup = bjtSetup(config ?? {});
  const hide = config?.hide === true;
  const names = config?.names === true;
  const controlsOn = interactive && config?.still !== true && !hide;
  const [drive, setDrive] = useState<BjtDrive>(setup.drive);
  const types: BjtType[] = setup.pair ? ['npn', 'pnp'] : [setup.circuit.type];
  const circuitOf = (type: BjtType): BjtCircuit => ({ ...setup.circuit, type });
  const [fitted, setFitted] = useState(0); // counts replacements, so a fresh transistor can burn again
  const [dead, setDead] = useState(() => bjtOutcome(setup, setup.circuit, setup.drive).burnt);

  const outcomes = types.map((type) => {
    const circuit = circuitOf(type);
    const o = bjtOutcome(setup, circuit, drive);
    const burnt = !setup.pair && (dead || o.burnt);
    const result = burnt ? burntResult(circuit) : o.result;
    const hot = setup.hotMilliwatts !== null && result.transistorWatts * 1000 > setup.hotMilliwatts;
    return { type, circuit, result, burnt, hot };
  });

  function report(next: BjtDrive, wasDead: boolean) {
    let nowDead = wasDead;
    for (const type of types) {
      const o = bjtOutcome(setup, circuitOf(type), next);
      const burnt = !setup.pair && (wasDead || o.burnt);
      if (burnt) nowDead = true;
      const r = burnt ? null : o.result;
      const prefix = setup.pair ? `${type}-` : '';
      onEvent?.(`${prefix}${r && r.ic > 0 ? 'on' : 'off'}`);
      if (r && r.state !== 'off') onEvent?.(`${prefix}${r.state}`);
      if (r && setup.hotMilliwatts !== null && r.transistorWatts * 1000 > setup.hotMilliwatts) onEvent?.('hot');
      if (burnt && !wasDead) onEvent?.('burnt');
    }
    if (nowDead !== dead) setDead(nowDead);
  }
  function change(next: BjtDrive, event: string) {
    setDrive(next);
    onEvent?.('slide');
    onEvent?.(event);
    report(next, dead);
  }
  function press() {
    const next = { ...drive, pressed: !drive.pressed };
    setDrive(next);
    onEvent?.(next.pressed ? 'press' : 'release');
    report(next, dead);
  }
  function replace() {
    setFitted(fitted + 1);
    setDead(false);
    onEvent?.('replaced');
    report(drive, false);
  }

  const single = outcomes[0];
  const fullPower = setup.circuit.supply * (setup.circuit.follower ? (setup.circuit.supply - 0.2) / setup.circuit.loadOhms : saturationAmps(setup.circuit));
  const scale = Math.max(fullPower, ((setup.hotMilliwatts ?? 0) / 1000) * 1.25, 1e-9);
  const shows = (what: (typeof setup.show)[number]) => !hide && setup.show.includes(what);
  const reRuined = single.burnt && fitted > 0;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {outcomes.map((o) => (
        <div key={o.type}>
          {setup.pair && <p className="mt-1 mb-0 text-center text-sm font-semibold">{o.type === 'npn' ? 'NPN' : 'PNP'}</p>}
          <Circuit type={o.type} setup={setup} circuit={o.circuit} drive={drive} result={o.result} burnt={o.burnt} hot={o.hot} hide={hide} names={names} label={`${describeCircuit(o.type, setup, o.circuit, drive)}${hide ? '' : ` ${stateSentence(o.result, o.burnt)}`}`} />
          {shows('vce') && !o.burnt && (
            <p className="mt-0 mb-0 text-center text-sm">
              {'Voltage across the transistor: '}
              <strong>{`${plain(o.result.vce, 2)} V`}</strong>
            </p>
          )}
          {shows('power') && <Bar label="Heat in the transistor" value={formatMilliwatts(o.result.transistorWatts)} fraction={o.result.transistorWatts / scale} hot={o.hot} />}
          {shows('loadPower') && <Bar label={`Power in the ${loadName(setup.load)}`} value={formatMilliwatts(o.result.loadWatts)} fraction={o.result.loadWatts / scale} hot={false} />}
          {shows('state') && !o.burnt && (
            <p className="mt-1 mb-0 text-center text-sm" role="status">
              {stateSentence(o.result, false)}
            </p>
          )}
          {!hide && o.hot && (
            <p className="mt-1 mb-0 text-center text-sm font-medium" style={{ color: RED }} role="status">
              {`The transistor is running hot: ${formatMilliwatts(o.result.transistorWatts)} is above its ${plain(setup.hotMilliwatts ?? 0)} mW limit.`}
            </p>
          )}
          {!hide && o.burnt && (
            <p className="mt-1 mb-0 text-center text-sm font-medium" style={{ color: RED }} role="status">
              {drive.baseOhms === null
                ? `The transistor has burned out${reRuined ? ' again' : ''}: with no resistor to limit it, the base current shot far above its ${plain(setup.maxBaseMilliamps ?? 0)} mA limit.`
                : `The transistor has burned out${reRuined ? ' again' : ''}: its base current went above its ${plain(setup.maxBaseMilliamps ?? 0)} mA limit.`}
            </p>
          )}
        </div>
      ))}
      {controlsOn && single.burnt && (
        <div className="mt-2 flex justify-center">
          <button type="button" className="rounded-full border border-ink bg-ink px-4 py-2 text-sm font-medium text-on-ink" onClick={replace}>
            Fit a new transistor
          </button>
        </div>
      )}
      {controlsOn && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {drive.mode === 'button' && (
            <button type="button" aria-pressed={drive.pressed} onClick={press} className={`rounded-full border px-4 py-2 text-sm font-medium ${drive.pressed ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card text-ink'}`}>
              {drive.pressed ? 'Let go of the button' : 'Press the button'}
            </button>
          )}
          {setup.controls.length === 2 && setup.pair ? (
            <div className="flex flex-wrap justify-center gap-2">
              {setup.controls.map((v, i) => (
                <Choice key={v} chosen={drive.control === v} onClick={() => change({ ...drive, control: v }, `control-${eventNumber(v)}`)}>
                  {`Signal ${i === 0 ? 'low' : 'high'} (${plain(v)} V)`}
                </Choice>
              ))}
            </div>
          ) : (
            setup.controls.length > 1 && <Steps label="Control voltage" values={setup.controls} value={drive.control} show={(n) => `${plain(n)} V`} onChange={(v) => change({ ...drive, control: v }, `control-${eventNumber(v)}`)} />
          )}
          {setup.baseResistors.length > 1 && drive.baseOhms !== null && <Steps label="Base resistor" values={setup.baseResistors} value={drive.baseOhms} show={formatOhms} onChange={(v) => change({ ...drive, baseOhms: v }, `rb-${eventNumber(v)}`)} />}
          {setup.baseCurrents.length > 1 && <Steps label="Base current" values={setup.baseCurrents} value={drive.baseMicroamps} show={(n) => formatBaseAmps(n / 1e6)} onChange={(v) => change({ ...drive, baseMicroamps: v }, `ib-${eventNumber(v)}`)} />}
        </div>
      )}
    </div>
  );
}

// ---------- The tap: the water picture of a transistor ----------

type TapPart = 'inlet' | 'handle' | 'outlet';
const TERMINAL: Record<TapPart, string> = { inlet: 'collector', handle: 'base', outlet: 'emitter' };
const PART_SAYS: Record<TapPart, string> = {
  inlet: 'The inlet: water arrives here from the supply.',
  handle: 'The handle: a small turn here controls the whole flow.',
  outlet: 'The outlet: the water that got through leaves here.',
};

/**
 * A water tap in a pipe: the analogy for a transistor. Water comes in at the top (the collector),
 * leaves at the bottom (the emitter), and a small handle on the side (the base) sets how much gets through.
 *
 * Config:
 *   levels     handle positions for the slider, from 0 (shut) to 100 (wide open), lowest first
 *              (default [0, 25, 50, 75, 100])
 *   start      where the handle starts (default: first of `levels`)
 *   names      true labels the inlet, handle and outlet
 *   terminals  true (with names or tap) adds the transistor's words: collector, base, emitter
 *   tap        true lets the learner tap the three parts; each tap names the part
 *   heat       true shows how much the tap itself wastes: nothing when shut or wide open,
 *              most at half open, where it hisses
 *   hide       true for questions: the handle is drawn as set, but with no water moving and no status
 *   still      true leaves out the slider
 *   expect     shut | partway | open: what the tap is doing at the start
 *
 * Events: `slide`, `level-<n>`, then after every change `shut`, `partway` or `open`,
 * and `hiss` whenever the tap is partway (with or without heat: true). Taps send
 * `part-inlet`, `part-handle` or `part-outlet`.
 */
export function TapFigure({ config, interactive, onEvent }: FigureProps) {
  const { levels, start } = tapSetup(config ?? {});
  const hide = config?.hide === true;
  const names = config?.names === true;
  const terminals = config?.terminals === true;
  const heat = config?.heat === true && !hide;
  const canTap = config?.tap === true && interactive;
  const [level, setLevel] = useState(start);
  const [picked, setPicked] = useState<TapPart | null>(null);

  const f = Math.min(100, Math.max(0, level)) / 100;
  const state = tapState(level);
  const waste = tapWaste(level);
  const flowing = f > 0 && !hide;
  const stream = 4 + 24 * f; // how wide the water is below the tap
  const angle = -90 * f; // the plug's channel: across the pipe when shut, in line with it when open

  function slide(next: number) {
    setLevel(next);
    onEvent?.('slide');
    onEvent?.(`level-${eventNumber(next)}`);
    const s = tapState(next);
    onEvent?.(s);
    if (s === 'partway') onEvent?.('hiss');
  }
  function pick(part: TapPart) {
    setPicked(part);
    onEvent?.(`part-${part}`);
  }

  const word = (part: TapPart) => (terminals ? `${part} (${TERMINAL[part]})` : part);
  let status: string;
  if (state === 'shut') status = 'Handle shut: no water gets through.';
  else if (state === 'open') status = `Handle wide open: full flow.${heat ? ' The tap hardly holds anything back, so it wastes almost nothing.' : ''}`;
  else status = `Handle ${plain(level)}% open: ${f < 0.5 ? 'a little water' : f > 0.5 ? 'most of the water' : 'about half the water'} gets through.${heat ? ' The tap is holding back pressure while water rushes through it, so it hisses.' : ''}`;
  const pickedLine = picked ? `${PART_SAYS[picked]}${terminals ? ` In a transistor, this is the ${TERMINAL[picked]}.` : ''}` : '';
  const label = `A tap in a pipe that runs down the page. Water comes in at the top, and a handle on the side sets how much leaves at the bottom.${hide ? '' : ` ${status}`}`;

  const hit = (part: TapPart, x: number, y: number, w: number, h: number) =>
    canTap ? (
      <rect
        key={part}
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill="transparent"
        stroke={picked === part ? INK : 'none'}
        strokeWidth={2}
        strokeDasharray="5 4"
        role="button"
        tabIndex={0}
        aria-pressed={picked === part}
        aria-label={`the ${part}`}
        style={{ cursor: 'pointer' }}
        onClick={() => pick(part)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            pick(part);
          }
        }}
      />
    ) : null;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 210" className="mx-auto block w-full" role={canTap ? 'group' : 'img'} aria-label={label}>
        {/* Inlet pipe: always full, the supply is waiting behind the tap. */}
        <rect x={184} y={8} width={32} height={74} fill={WATER} opacity={0.6} />
        <path d="M184 8 V82 M216 8 V82" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        {/* Outlet pipe, with as much water as the tap lets through. */}
        <path d="M184 122 V202 M216 122 V202" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        {flowing && (
          <>
            <rect x={200 - stream / 2} y={122} width={stream} height={80} fill={WATER} opacity={0.75} style={{ transition: 'all 200ms' }} />
            {[0, 1, 2].map((i) => (
              <circle key={`${i}-${level}`} cx={200} r={Math.min(3.5, stream / 3)} fill={BLUE} cy={126}>
                <animate attributeName="cy" from={126} to={198} dur={`${(2.2 - 1.4 * f).toFixed(2)}s`} begin={`-${((i * (2.2 - 1.4 * f)) / 3).toFixed(2)}s`} repeatCount="indefinite" />
              </circle>
            ))}
          </>
        )}
        {!hide && [22, 44, 66].map((y) => <circle key={y} cx={200} cy={y} r={3.5} fill={BLUE} opacity={flowing ? 0.9 : 0.55} />)}

        {/* The tap's body, with the plug inside turned by the handle. */}
        <circle cx={200} cy={102} r={27} fill={TAN} stroke={INK} strokeWidth={3} />
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: '200px 102px', transition: 'transform 250ms' }}>
          {/* The channel through the plug: water passes only when it lines up with the pipe. */}
          <rect x={175} y={94} width={50} height={16} rx={3} fill={WATER} stroke={INK} strokeWidth={2} />
          {/* The handle: a lever with a round grip, fixed to the plug at a slant so it never covers the pipe. */}
          <g transform="rotate(45 200 102)">
            <line x1={227} y1={102} x2={282} y2={102} stroke={RED} strokeWidth={7} strokeLinecap="round" />
            <circle cx={286} cy={102} r={9} fill={RED} stroke={INK} strokeWidth={2} />
          </g>
        </g>
        <circle cx={200} cy={102} r={4.5} fill={FACE} stroke={INK} strokeWidth={2} />

        {/* Hiss marks: the tap wasting energy while it is only partly open. */}
        {heat && waste > 0 && (
          <g opacity={0.35 + 0.65 * waste} stroke={RED} strokeWidth={2.2} fill="none" strokeLinecap="round">
            <path d="M160 92 q-7 -5 0 -10 q7 -5 0 -10" />
            <path d="M146 104 q-7 -5 0 -10 q7 -5 0 -10" />
            <path d="M160 126 q-7 -5 0 -10" />
          </g>
        )}

        {(names || picked) && (
          <>
            {(names || picked === 'inlet') && (
              <text x={174} y={40} textAnchor="end" fontSize={13} fontWeight={picked === 'inlet' ? 700 : 400} fill={INK}>
                {word('inlet')}
              </text>
            )}
            {(names || picked === 'outlet') && (
              <text x={174} y={176} textAnchor="end" fontSize={13} fontWeight={picked === 'outlet' ? 700 : 400} fill={INK}>
                {word('outlet')}
              </text>
            )}
            {(names || picked === 'handle') && (
              <text x={346} y={106} textAnchor="middle" fontSize={13} fontWeight={picked === 'handle' ? 700 : 400} fill={INK}>
                {word('handle')}
              </text>
            )}
          </>
        )}

        {hit('inlet', 172, 4, 56, 68)}
        {hit('outlet', 172, 134, 56, 72)}
        {hit('handle', 230, 26, 72, 152)}
      </svg>
      {heat && <Bar label="Wasted at the tap" value={waste === 0 ? 'none' : waste >= 0.99 ? 'the most' : waste >= 0.5 ? 'a lot' : 'some'} fraction={waste} hot={waste >= 0.5} />}
      {!hide && (
        <p className="mt-1 mb-0 text-center text-sm" role="status">
          {pickedLine || status}
        </p>
      )}
      {canTap && !picked && !hide && <p className="mt-1 mb-0 text-center text-sm text-ink-soft">Tap a part of the tap to name it.</p>}
      {interactive && !hide && config?.still !== true && levels.length > 1 && <Steps label="Handle" values={levels} value={level} show={(n) => (n <= 0 ? 'shut' : n >= 100 ? 'wide open' : `${plain(n)}% open`)} onChange={slide} />}
    </div>
  );
}
