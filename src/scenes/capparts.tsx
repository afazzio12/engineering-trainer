/**
 * Pictures of real capacitors for Chapter 5: the markings on a ceramic disc and an electrolytic can,
 * and an electrolytic fitted across a supply the right or the wrong way.
 */
import { useState } from 'react';
import { decodeWorking, fitStartVolts, fitStatus, fitVerdict, fitVolts, formatCap, formatPlain, picofaradsOf, printedOn, type CapItem, type FitVerdict } from '../sim/capcode';
import type { SceneEvent } from './LoopScene';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const TAN = 'var(--fig-part-tan)';
const BLUE = 'var(--fig-part-blue)';
const RED = 'var(--fig-red)';
const WIRE = 'var(--fig-wire)';
const LEAD = '#9aa5b1';

type Config = Record<string, unknown> | undefined;
interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

const LETTERS = ['P', 'Q', 'R'];

/** A small ceramic disc on two equal leads, with its code printed on it. Drawn around x = 0. */
function CeramicDisc({ code }: { code: string }) {
  return (
    <>
      <line x1={-11} y1={84} x2={-11} y2={150} stroke={LEAD} strokeWidth={3} strokeLinecap="round" />
      <line x1={11} y1={84} x2={11} y2={150} stroke={LEAD} strokeWidth={3} strokeLinecap="round" />
      <path d="M-17 96 L-11 84 L11 84 L17 96 Z" fill={TAN} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={0} cy={60} r={34} fill={TAN} stroke={INK} strokeWidth={2} />
      <text x={0} y={67} textAnchor="middle" fontSize={21} fontWeight={700} fill={INK} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {code}
      </text>
    </>
  );
}

/**
 * An electrolytic can, drawn around x = 0 with its top at `top`. The stripe of minus signs runs down
 * the negative side: the right, unless `reversed`. `failed` draws it bulging, with its top split open.
 */
function ElectrolyticCan({ lines, top = 16, height = 84, reversed = false, failed = false, small = false }: { lines: string[]; top?: number; height?: number; reversed?: boolean; failed?: boolean; small?: boolean }) {
  const half = 38;
  const bottom = top + height;
  const side = reversed ? -1 : 1;
  const bow = failed ? 7 : 0;
  const dome = failed ? 15 : 0;
  // The stripe hugs the negative side of the can.
  const stripeX = side === 1 ? half - 17 : -half + 3;
  const textX = -side * 8;
  const fontSize = small ? 12 : 13;
  const first = top + height / 2 - (lines.length - 1) * 8 + 4.5;
  return (
    <>
      <path
        d={`M${-half} ${top + 6} Q${-half} ${top} ${-half + 6} ${top} Q0 ${top - dome * 2} ${half - 6} ${top} Q${half} ${top} ${half} ${top + 6} Q${half + bow * 2} ${top + height / 2} ${half} ${bottom - 5} Q${half} ${bottom} ${half - 5} ${bottom} L${-half + 5} ${bottom} Q${-half} ${bottom} ${-half} ${bottom - 5} Q${-half - bow * 2} ${top + height / 2} ${-half} ${top + 6} Z`}
        fill={BLUE}
        stroke={failed ? RED : INK}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <rect x={stripeX} y={top + 9} width={14} height={height - 18} rx={3} fill={FACE} stroke={INK} strokeWidth={1} />
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={stripeX + 3.5} y1={top + 9 + (height - 18) * f} x2={stripeX + 10.5} y2={top + 9 + (height - 18) * f} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      ))}
      {lines.map((text, i) => (
        <text key={i} x={textX} y={first + i * 17} textAnchor="middle" fontSize={fontSize} fontWeight={700} fill={INK}>
          {text}
        </text>
      ))}
      {failed && (
        <>
          {/* the split in the top, and what comes out of it */}
          <path d={`M-12 ${top - dome + 3} l7 -5 l5 6 l6 -6 l6 5`} fill="none" stroke={RED} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          {[-14, 0, 14].map((x) => (
            <path key={x} d={`M${x} ${top - dome - 6} q4 -4 0 -8 t0 -8`} fill="none" stroke={RED} strokeWidth={1.8} strokeLinecap="round" />
          ))}
        </>
      )}
    </>
  );
}

// ---------- Reading the markings ----------

/**
 * One to three real capacitors side by side, with what is printed on them.
 *
 * config.items: the capacitors ({ id, kind, code, microfarads, rating, label }).
 *   A `ceramic` is a small disc with a three-digit `code` on it, such as "104".
 *   An `electrolytic` is a can with `microfarads` and its voltage `rating` printed on it, a stripe of
 *   minus signs down its negative side, and a longer positive lead.
 * config.letters: true names them P, Q, R instead of by their labels.
 * config.decode: true writes out the working for each code under the picture.
 * config.hide: true leaves out the values, the working and the + and − marks (for questions).
 * config.tap: true lets the learner pick one.
 *
 * Events: "cap-<id>" when one is tapped.
 */
export function CapCodeFigure({ config, interactive, onEvent }: FigureProps) {
  const items = (config?.items as CapItem[] | undefined) ?? [];
  const hide = config?.hide === true;
  const letters = config?.letters === true;
  const decode = config?.decode === true && !hide;
  const tap = config?.tap === true && interactive;
  const [picked, setPicked] = useState<string | null>(null);
  const slot = 400 / Math.max(items.length, 1);
  const nameOf = (item: CapItem, i: number) => (letters ? LETTERS[i] : item.label);
  const spoken = (item: CapItem, i: number) => {
    const name = nameOf(item, i);
    const what = item.kind === 'ceramic' ? `a ceramic disc capacitor marked ${item.code}` : `an electrolytic capacitor marked ${printedOn(item).join(', ')}, with a stripe of minus signs down one side and one lead longer than the other`;
    return `${name ? `${name}: ` : ''}${what}`;
  };
  const worked = items.filter((item) => item.kind === 'ceramic' && item.code !== undefined);

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 218" className="mx-auto block w-full" role="img" aria-label={items.map(spoken).join('. ')}>
        {items.map((item, i) => {
          const cx = slot * (i + 0.5);
          const name = nameOf(item, i);
          const pf = picofaradsOf(item);
          const choose = () => {
            setPicked(item.id);
            onEvent?.(`cap-${item.id}`);
          };
          const body = (
            <>
              {picked === item.id && <rect x={-58} y={4} width={116} height={208} rx={12} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="6 5" />}
              {item.kind === 'ceramic' ? (
                <CeramicDisc code={String(item.code ?? '')} />
              ) : (
                <>
                  {/* the positive lead is the longer one, on the side away from the stripe */}
                  <line x1={-16} y1={100} x2={-16} y2={164} stroke={LEAD} strokeWidth={3} strokeLinecap="round" />
                  <line x1={16} y1={100} x2={16} y2={148} stroke={LEAD} strokeWidth={3} strokeLinecap="round" />
                  <ElectrolyticCan lines={printedOn(item)} />
                  {!hide && (
                    <>
                      <text x={-30} y={162} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
                        +
                      </text>
                      <text x={30} y={150} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
                        −
                      </text>
                    </>
                  )}
                </>
              )}
              {name && (
                <text x={0} y={188} textAnchor="middle" fontSize={letters ? 16 : 13} fontWeight={700} fill={INK}>
                  {name}
                </text>
              )}
              {!hide && pf !== undefined && (
                <text x={0} y={name ? 206 : 190} textAnchor="middle" fontSize={13} fill={INK}>
                  {formatCap(pf)}
                </text>
              )}
              {tap && <rect x={-58} y={4} width={116} height={208} rx={12} fill="transparent" />}
            </>
          );
          return tap ? (
            <g key={item.id} transform={`translate(${cx} 0)`} role="button" tabIndex={0} aria-label={`Choose ${spoken(item, i)}`} aria-pressed={picked === item.id} style={{ cursor: 'pointer' }} onClick={choose} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && choose()}>
              {body}
            </g>
          ) : (
            <g key={item.id} transform={`translate(${cx} 0)`}>
              {body}
            </g>
          );
        })}
      </svg>
      {decode &&
        worked.map((item) => (
          <p key={item.id} className="mt-1 mb-0 text-center text-sm">
            <span className="font-semibold">{item.code}</span>
            {`: ${decodeWorking(String(item.code)) ?? ''}`}
          </p>
        ))}
    </div>
  );
}

// ---------- Fitting an electrolytic ----------

/**
 * An electrolytic capacitor across a supply. The learner can turn it round and step the supply voltage.
 * The right way round and at or under its rating, it is fine. Backward, or over its rating, it fails:
 * it is drawn bulging with its top split open, and stays that way until a new one is fitted.
 *
 * config.rating: the capacitor's voltage rating, in volts.
 * config.volts: the supply voltage, or a list (lowest first) the learner can step through.
 * config.startVolts: where the slider begins (default: the first in the list).
 * config.reversed: true starts with the capacitor fitted backward.
 * config.still: true leaves out the button and the slider, for a fixed picture.
 * config.hideVerdict: true never draws the damage or says what happened (for questions).
 *
 * Events: "turned", "slide", then one of "ok", "failed-reversed" or "failed-overvoltage" after each
 * change; and "replaced" when a new one is fitted (the right way round, at the lowest voltage).
 */
export function CapFitFigure({ config, interactive, onEvent }: FigureProps) {
  const rating = typeof config?.rating === 'number' ? config.rating : 16;
  const list = fitVolts(config);
  const hideVerdict = config?.hideVerdict === true;
  const live = interactive && config?.still !== true;
  const [reversed, setReversed] = useState(config?.reversed === true);
  const [volts, setVolts] = useState(() => fitStartVolts(config));
  /** How this capacitor was ruined, and at what voltage. Once ruined it stays ruined. */
  const [failure, setFailure] = useState<{ why: Exclude<FitVerdict, 'ok'>; volts: number } | null>(() => {
    const verdict = fitVerdict(rating, fitStartVolts(config), config?.reversed === true);
    return verdict === 'ok' ? null : { why: verdict, volts: fitStartVolts(config) };
  });
  const failed = failure !== null && !hideVerdict;

  /** The learner has changed something: see whether the capacitor survives it. */
  const settle = (nextReversed: boolean, nextVolts: number) => {
    setReversed(nextReversed);
    setVolts(nextVolts);
    if (failure) return;
    const verdict = fitVerdict(rating, nextVolts, nextReversed);
    if (verdict === 'ok') onEvent?.('ok');
    else {
      setFailure({ why: verdict, volts: nextVolts });
      onEvent?.(`failed-${verdict}`);
    }
  };
  const replace = () => {
    setReversed(false);
    setVolts(list[0]);
    setFailure(null);
    onEvent?.('replaced');
  };

  const status = failure ? fitStatus(failure.why, rating, failure.volts) : fitStatus('ok', rating, volts);
  const way = reversed ? 'backward, with its negative stripe on the supply’s + side' : 'the right way round, with its negative stripe on the supply’s − side';
  const label = `An electrolytic capacitor rated ${formatPlain(rating)} V, fitted ${way}, across a ${formatPlain(volts)} V supply.${failed ? ' It has failed: the can is bulging and its top has split open.' : ''}`;
  // The supply's + terminal is on the left and its − terminal on the right.
  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 236" className="mx-auto block w-full" role="img" aria-label={label}>
        {/* the wires from the supply up to the capacitor's leads */}
        <path d="M150 190 V150 H184 V122" fill="none" stroke={WIRE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M250 190 V150 H216 V122" fill="none" stroke={WIRE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <g transform="translate(200 0)">
          <line x1={-16} y1={116} x2={-16} y2={128} stroke={LEAD} strokeWidth={3} strokeLinecap="round" />
          <line x1={16} y1={116} x2={16} y2={128} stroke={LEAD} strokeWidth={3} strokeLinecap="round" />
          <ElectrolyticCan lines={['rated', `${formatPlain(rating)} V`]} top={40} height={78} reversed={reversed} failed={failed} />
        </g>
        <circle cx={184} cy={126} r={3.5} fill={INK} />
        <circle cx={216} cy={126} r={3.5} fill={INK} />
        {/* the supply */}
        <rect x={110} y={186} width={180} height={42} rx={8} fill={TAN} stroke={INK} strokeWidth={2} />
        <text x={132} y={213} textAnchor="middle" fontSize={19} fontWeight={700} fill={INK}>
          +
        </text>
        <text x={268} y={213} textAnchor="middle" fontSize={19} fontWeight={700} fill={INK}>
          −
        </text>
        <text x={200} y={212} textAnchor="middle" fontSize={14} fontWeight={600} fill={INK}>
          {`Supply: ${formatPlain(volts)} V`}
        </text>
        {/* which side of the can is which */}
        <text x={reversed ? 132 : 268} y={84} textAnchor="middle" fontSize={11.5} fill={INK}>
          <tspan x={reversed ? 132 : 268}>stripe:</tspan>
          <tspan x={reversed ? 132 : 268} dy={14}>
            − side
          </tspan>
        </text>
      </svg>
      {!hideVerdict && (
        <p className="mt-0 mb-0 text-center text-sm" role="status">
          {status}
        </p>
      )}
      {live && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {list.length > 1 && (
            <label className="mx-auto flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
              {`Supply voltage: ${formatPlain(volts)} V`}
              <input
                type="range"
                className="w-full accent-ink"
                min={0}
                max={list.length - 1}
                step={1}
                value={Math.max(0, list.indexOf(volts))}
                disabled={failed}
                onChange={(e) => {
                  onEvent?.('slide');
                  settle(reversed, list[Number(e.target.value)]);
                }}
              />
            </label>
          )}
          {failed ? (
            <button type="button" className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium" onClick={replace}>
              Fit a new one
            </button>
          ) : (
            <button
              type="button"
              className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium"
              onClick={() => {
                onEvent?.('turned');
                settle(!reversed, volts);
              }}
            >
              Turn it round
            </button>
          )}
        </div>
      )}
    </div>
  );
}
