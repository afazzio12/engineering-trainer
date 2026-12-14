/**
 * The smaller pictures and mini-simulations used by lessons:
 * the bicycle chain, the tube of marbles, the two charges, and so on.
 */
import { useEffect, useId, useState, type ReactNode } from 'react';
import { COLOR_HEX, DIGIT_COLORS, MULTIPLIER_COLORS, TOLERANCE_COLORS, formatOhms, multiplierOf, readBands, toleranceOf } from '../sim/bands';
import { WIRE_METALS, WIRE_THICKNESS, formatWireOhms, wireOhms, type WireSpec } from '../sim/wire';
import type { SceneEvent } from './LoopScene';

// Theme colors (see index.css), so the pictures follow light and dark mode.
const INK = 'var(--fig-ink)';
const BLUE = 'var(--fig-blue)';
const AMBER = '#f59e0b';
const FACE = 'var(--fig-face)';
const RED = 'var(--fig-red)';
// The two charged balls keep fixed colors, because white signs are drawn on them.
const BALL_POSITIVE = '#c8553d';
const BALL_NEGATIVE = '#2f6fde';

type Config = Record<string, unknown> | undefined;
interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

// ---------- Bicycle chain ----------

/** config.counter: show "links per second" tags.  config.energy: show where the energy goes.  config.broken: one link missing, nothing moves. */
export function ChainFigure({ config }: FigureProps) {
  const broken = config?.broken === true;
  const chain = 'M110 86 L300 102 A18 18 0 0 1 300 138 Q205 162 110 154 A34 34 0 0 1 110 86';
  const run = broken ? undefined : { animation: 'chain-run 0.7s linear infinite' };
  return (
    <svg viewBox="0 0 400 236" className="mx-auto w-full max-w-md" role="img" aria-label="A bicycle chain running between the pedals and the back wheel">
      {/* back wheel */}
      <g className={broken ? undefined : 'spin'} style={broken ? undefined : { animationDuration: '2.4s' }}>
        <circle cx={300} cy={120} r={62} fill="none" stroke={INK} strokeWidth={5} opacity={0.85} />
        {[0, 45, 90, 135].map((a) => (
          <line key={a} x1={300 - 60} y1={120} x2={300 + 60} y2={120} stroke={INK} strokeWidth={1} opacity={0.35} transform={`rotate(${a} 300 120)`} />
        ))}
      </g>
      <circle cx={300} cy={120} r={18} fill={FACE} stroke={INK} strokeWidth={2} />
      {/* chainring and pedals */}
      <circle cx={110} cy={120} r={34} fill={FACE} stroke={INK} strokeWidth={2} />
      <g className={broken ? undefined : 'spin'} style={broken ? undefined : { animationDuration: '2.4s', transformOrigin: '110px 120px', transformBox: 'view-box' }}>
        <line x1={110} y1={120} x2={110} y2={70} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <rect x={98} y={62} width={24} height={9} rx={3} fill={INK} />
        <line x1={110} y1={120} x2={110} y2={170} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <rect x={98} y={169} width={24} height={9} rx={3} fill={INK} />
      </g>
      <circle cx={110} cy={120} r={5} fill={INK} />
      {/* chain */}
      <path d={chain} fill="none" stroke={BLUE} strokeWidth={6} strokeDasharray="7 7" strokeLinecap="round" style={run} />
      {broken && (
        <g>
          <rect x={196} y={84} width={20} height={20} fill="var(--color-paper)" />
          <text x={206} y={78} textAnchor="middle" fontSize={12} fontWeight={600} fill={RED}>one link missing</text>
        </g>
      )}
      {config?.counter === true &&
        [
          [205, 72],
          [300, 120],
          [205, 180],
          [42, 120],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x - 27} y={y - 10} width={54} height={20} rx={10} fill={FACE} stroke={BLUE} strokeWidth={1.5} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={INK}>12 links/s</text>
          </g>
        ))}
      {config?.energy === true && (
        <g>
          <path d="M120 34 H282" stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
          <path d="M276 26 L290 34 L276 42" fill="none" stroke={AMBER} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <text x={205} y={24} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>energy: one way, legs to wheel</text>
          <text x={205} y={230} textAnchor="middle" fontSize={12} fontWeight={700} fill={BLUE}>chain: round and round</text>
        </g>
      )}
      <text x={110} y={206} textAnchor="middle" fontSize={11.5} fill={INK} opacity={0.75}>pedals = battery</text>
      <text x={300} y={206} textAnchor="middle" fontSize={11.5} fill={INK} opacity={0.75}>back wheel = bulb</text>
    </svg>
  );
}

// ---------- Tube full of marbles ----------

/** A tube already packed with marbles: push one in and one pops out the far end at once. */
export function MarblesFigure({ interactive, onEvent }: FigureProps) {
  const [pushes, setPushes] = useState(0);
  const count = 11;
  const step = 26;
  return (
    <div className="mx-auto w-full max-w-md">
      <svg viewBox="0 0 400 120" className="w-full" role="img" aria-label="A tube packed full of marbles">
        <rect x={58} y={40} width={count * step + 4} height={34} rx={6} fill="var(--fig-part-blue)" stroke={INK} strokeWidth={2} />
        <g style={{ transform: `translateX(${pushes * step}px)`, transition: 'transform 0.25s ease-out' }}>
          {Array.from({ length: count + pushes + 1 }, (_, i) => {
            const index = i - pushes; // new marbles enter from the left
            const x = 73 + index * step;
            const shownX = x + pushes * step;
            const out = shownX > 58 + count * step;
            return <circle key={index} cx={x} cy={57} r={11} fill={out ? AMBER : BLUE} opacity={shownX < 50 ? 0 : 1} style={{ transition: 'fill 0.2s' }} />;
          })}
        </g>
        <text x={44} y={30} textAnchor="middle" fontSize={11} fill={INK}>in →</text>
        <text x={362} y={30} textAnchor="middle" fontSize={11} fill={INK}>→ out</text>
        <text x={200} y={104} textAnchor="middle" fontSize={12} fill={INK} opacity={0.8}>
          {pushes === 0 ? 'The tube is already full.' : `Pushed in: ${pushes}.  Popped out the far end: ${pushes}.`}
        </text>
      </svg>
      {interactive && (
        <div className="flex justify-center">
          <button
            className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium"
            onClick={() => {
              setPushes((p) => Math.min(p + 1, 3));
              onEvent?.('pushed', String(pushes));
            }}
            disabled={pushes >= 3}
          >
            Push a marble in
          </button>
        </div>
      )}
    </div>
  );
}

// ---------- Two charges ----------

/** Two charged balls. Choose each one's sign, let go, and watch them push apart or pull together. */
export function ChargesFigure({ config, interactive, onEvent }: FigureProps) {
  // Lesson files may write a plain hyphen for negative; on screen it is shown as a proper minus sign.
  const initial = ((config?.signs as string[] | undefined) ?? ['+', '+']).map((x) => (x === '+' ? '+' : '−'));
  const [signs, setSigns] = useState<[string, string]>([initial[0], initial[1]]);
  const [released, setReleased] = useState(config?.released === true);
  const same = signs[0] === signs[1];
  const shift = released ? (same ? 62 : -20) : 0; // opposite kinds end up just touching
  const fill = (s: string) => (s === '+' ? BALL_POSITIVE : BALL_NEGATIVE);
  const flip = (i: 0 | 1) => {
    if (!interactive) return;
    setSigns((now) => {
      const next: [string, string] = [...now];
      next[i] = next[i] === '+' ? '−' : '+';
      return next;
    });
    setReleased(false);
  };
  const ball = (i: 0 | 1, x: number) => (
    <g style={{ transform: `translateX(${i === 0 ? -shift : shift}px)`, transition: 'transform 0.7s ease-out', cursor: interactive ? 'pointer' : undefined }} onClick={() => flip(i)} role={interactive ? 'button' : undefined} aria-label={`Charge ${i + 1}: ${signs[i] === '+' ? 'positive' : 'negative'}. Tap to flip.`}>
      <circle cx={x} cy={70} r={24} fill={fill(signs[i])} />
      <text x={x} y={79} textAnchor="middle" fontSize={28} fontWeight={700} fill="#fff">{signs[i]}</text>
    </g>
  );
  const arrow = (x: number, dir: 1 | -1) => (
    <path d={`M${x} 70 h${dir * 26} m${-dir * 8} -7 l${dir * 8} 7 l${-dir * 8} 7`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  );
  return (
    <div className="mx-auto w-full max-w-md">
      <svg viewBox="0 0 400 140" className="w-full" role="img" aria-label={`Two charges: ${signs.join(' and ')}. They ${same ? 'repel' : 'attract'}.`}>
        {config?.arrows === true && !released && (same ? [arrow(120, -1), arrow(280, 1)] : [arrow(186, 1), arrow(214, -1)]).map((a, i) => <g key={i} opacity={0.55}>{a}</g>)}
        {ball(0, 155)}
        {ball(1, 245)}
        <text x={200} y={128} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={INK}>
          {released ? (same ? 'Same kind: they push apart.' : 'Opposite kinds: they pull together.') : interactive ? 'Tap a ball to flip its charge, then let go.' : 'Held in place, close together'}
        </text>
      </svg>
      {interactive && (
        <div className="flex justify-center gap-2">
          <button
            className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium"
            onClick={() => {
              setReleased(true);
              onEvent?.(same ? 'same' : 'opposite', signs.join(''));
              // pair-pp, pair-nn or pair-np: which combination was just tried.
              onEvent?.(`pair-${signs.map((x) => (x === '+' ? 'p' : 'n')).sort().join('')}`);
            }}
            disabled={released}
          >
            Let go
          </button>
          <button className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium" onClick={() => setReleased(false)} disabled={!released}>
            Hold them again
          </button>
        </div>
      )}
    </div>
  );
}

// ---------- Thin wire and thick wire ----------

/** Same current through a thin wire and a thick one: the thin wire's charges must move faster. */
export function LanesFigure(_: FigureProps) {
  const row = (y: number, seconds: number, key: string) => (
    <g key={key} style={{ animation: `slide-row ${seconds}s linear infinite`, ['--slide' as string]: '30px' }}>
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={40 + i * 30} cy={y} r={4.5} fill={BLUE} />
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 400 210" className="mx-auto w-full max-w-md" role="img" aria-label="A thin wire with fast charges and a thick wire with slow charges, both carrying the same current">
      <defs>
        <clipPath id="lane-thin"><rect x={50} y={36} width={300} height={22} rx={4} /></clipPath>
        <clipPath id="lane-thick"><rect x={50} y={116} width={300} height={62} rx={4} /></clipPath>
      </defs>
      <text x={50} y={26} fontSize={12} fontWeight={700} fill={INK}>Thin wire: one lane, moving fast</text>
      <rect x={50} y={36} width={300} height={22} rx={4} fill="var(--fig-part-blue)" stroke={INK} strokeWidth={1.5} />
      <g clipPath="url(#lane-thin)">{row(47, 0.5, 'a')}</g>
      <text x={50} y={106} fontSize={12} fontWeight={700} fill={INK}>Thick wire: three lanes, moving slowly</text>
      <rect x={50} y={116} width={300} height={62} rx={4} fill="var(--fig-part-blue)" stroke={INK} strokeWidth={1.5} />
      <g clipPath="url(#lane-thick)">{[130, 147, 164].map((y, i) => row(y, 1.5, `b${i}`))}</g>
      {[47, 147].map((y) => (
        <g key={y}>
          <line x1={250} y1={y - (y === 47 ? 16 : 36)} x2={250} y2={y + (y === 47 ? 16 : 36)} stroke={AMBER} strokeWidth={3} strokeDasharray="3 4" strokeLinecap="round" />
        </g>
      ))}
      <text x={356} y={51} fontSize={11.5} fontWeight={700} fill={INK}>2 /s</text>
      <text x={356} y={151} fontSize={11.5} fontWeight={700} fill={INK}>2 /s</text>
      <text x={200} y={200} textAnchor="middle" fontSize={12} fill={INK} opacity={0.8}>Same number crossing the line each second: same current.</text>
    </svg>
  );
}

// ---------- A row of seats with one empty ----------

/** People shuffle one seat to the left; the empty seat appears to travel right. */
export function SeatsFigure(_: FigureProps) {
  const seats = 8;
  const [gap, setGap] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setGap((g) => (g + 1) % seats), 900);
    return () => clearInterval(timer);
  }, []);
  const seatX = (i: number) => 60 + i * 40;
  // Person k sits in seat k, unless the gap has already passed them, in which case they have moved one seat left.
  const people = Array.from({ length: seats - 1 }, (_, k) => (k + 1 <= gap ? k : k + 1));
  return (
    <svg viewBox="0 0 400 150" className="mx-auto w-full max-w-md" role="img" aria-label="A row of seats with one empty seat. As people move left, the empty seat moves right.">
      {Array.from({ length: seats }, (_, i) => (
        <rect key={i} x={seatX(i) - 15} y={70} width={30} height={10} rx={3} fill={i === gap ? AMBER : 'var(--fig-part-tan)'} />
      ))}
      {people.map((seat, k) => (
        <circle key={k} cx={seatX(seat)} cy={56} r={12} fill={BLUE} style={{ transition: gap === 0 ? undefined : 'cx 0.35s ease-in-out' }} />
      ))}
      <circle cx={seatX(gap)} cy={56} r={12} fill="none" stroke={AMBER} strokeWidth={2.5} strokeDasharray="4 3" style={{ transition: gap === 0 ? undefined : 'cx 0.35s ease-in-out' }} />
      <path d="M150 22 H80 m9 -7 l-9 7 l9 7" fill="none" stroke={BLUE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <text x={160} y={26} fontSize={11.5} fontWeight={700} fill={BLUE}>each person moves left</text>
      <path d="M250 112 H320 m-9 -7 l9 7 l-9 7" fill="none" stroke={AMBER} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      <text x={240} y={116} textAnchor="end" fontSize={11.5} fontWeight={700} fill="var(--fig-amber-text)">the empty seat moves right</text>
      <text x={200} y={142} textAnchor="middle" fontSize={11.5} fill={INK} opacity={0.75}>One event, two ways to describe it.</text>
    </svg>
  );
}

// ---------- The size ladder for current ----------

const LADDER_EXAMPLES: { amps: number; text: string }[] = [
  { amps: 0.000001, text: 'a digital watch' },
  { amps: 0.001, text: 'a hearing aid' },
  { amps: 0.02, text: 'an indicator LED' },
  { amps: 0.25, text: 'a small flashlight bulb' },
  { amps: 1.5, text: 'a phone charging' },
  { amps: 10, text: 'an electric kettle' },
];

const trim = (n: number) => Number(n.toPrecision(3)).toLocaleString('en-US', { maximumFractionDigits: 7 });

/** A slider from one microamp to twenty amps, showing the same current in A, mA and µA. */
export function LadderFigure({ interactive, onEvent }: FigureProps) {
  const min = Math.log10(0.000001);
  const max = Math.log10(20);
  const [pos, setPos] = useState(Math.log10(0.02));
  const amps = Number(Math.pow(10, pos).toPrecision(2));
  const nearest = LADDER_EXAMPLES.reduce((best, e) => (Math.abs(Math.log10(e.amps) - pos) < Math.abs(Math.log10(best.amps) - pos) ? e : best));
  const natural = amps >= 1 ? 'A' : amps >= 0.001 ? 'mA' : 'µA';
  const cell = (unit: string, value: string) => (
    <div className={`flex-1 rounded-2xl border px-2 py-2 text-center ${natural === unit ? 'border-ink bg-glow-soft' : 'border-mist bg-card'}`}>
      <div className="text-base font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      <div className="text-xs text-ink-soft">{unit}</div>
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-md space-y-3">
      <div className="flex gap-2">
        {cell('A', trim(amps))}
        {cell('mA', trim(amps * 1000))}
        {cell('µA', trim(amps * 1_000_000))}
      </div>
      <input
        type="range"
        aria-label="Current"
        className="w-full accent-ink"
        min={min}
        max={max}
        step={0.01}
        value={pos}
        disabled={!interactive}
        onChange={(e) => {
          const p = Number(e.target.value);
          setPos(p);
          const a = Math.pow(10, p);
          onEvent?.(a >= 1 ? 'zone-A' : a >= 0.001 ? 'zone-mA' : 'zone-uA');
        }}
      />
      <div className="flex justify-between text-xs text-ink-soft">
        <span>tiny</span>
        <span>huge</span>
      </div>
      <p className="text-center text-sm">
        About what <strong>{nearest.text}</strong> uses. The highlighted box is the unit people would normally pick.
      </p>
    </div>
  );
}

// ---------- A resistor with color bands ----------

/** The resistor drawing itself. A band of null is an empty slot, still to be chosen. */
function ResistorDrawing({ bands, names = true, selected, onSelect, editable, flipped = false }: { bands: (string | null)[]; names?: boolean; selected?: number; onSelect?: (i: number) => void; editable?: number[]; flipped?: boolean }) {
  // Flipped: the resistor lies the other way round, so the band that sits apart comes first.
  const xs = flipped ? [122, 196, 226, 256] : [128, 158, 188, 262];
  return (
    <svg viewBox="0 0 400 130" className="mx-auto w-full max-w-md" role="img" aria-label={`A resistor with bands: ${bands.map((b) => b ?? 'not chosen yet').join(', ')}`}>
      <line x1={20} y1={55} x2={380} y2={55} stroke="#9aa5b1" strokeWidth={5} strokeLinecap="round" />
      <rect x={100} y={25} width={200} height={60} rx={26} fill="#e9d8b4" stroke={INK} strokeWidth={2} />
      {bands.map((color, i) => {
        const pick = onSelect && (!editable || editable.includes(i)) ? () => onSelect(i) : undefined;
        return (
          <g key={i} onClick={pick} onKeyDown={pick ? (e) => e.key === 'Enter' && pick() : undefined} role={pick ? 'button' : undefined} tabIndex={pick ? 0 : undefined} aria-label={pick ? `Band ${i + 1}: ${color ?? 'not chosen yet'}. Tap to change it.` : undefined} style={{ cursor: pick ? 'pointer' : undefined }}>
            {pick && <rect x={xs[i] - 7} y={4} width={30} height={122} fill="transparent" />}
            <rect x={xs[i]} y={26} width={16} height={58} fill={color ? (COLOR_HEX[color] ?? '#000') : '#f4ead2'} stroke={color ? INK : '#5b6472'} strokeWidth={color ? 0.75 : 1.5} strokeDasharray={color ? undefined : '4 3'} />
            {!color && (
              <text x={xs[i] + 8} y={60} textAnchor="middle" fontSize={13} fontWeight={700} fill="#5b6472">
                ?
              </text>
            )}
            {selected === i && <path d={`M${xs[i] + 8} 21 l-7 -11 h14 z`} fill={BLUE} />}
            {names && color && (
              <text x={xs[i] + 8} y={104 + (i % 2) * 14} textAnchor="middle" fontSize={12.5} fontWeight={selected === i ? 700 : 400} fill={INK}>
                {color}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

const BAND_JOBS = ['first digit', 'second digit', 'multiplier', 'tolerance'];

/** What a color means in a given band: "4", "× 100" or "± 5%". */
function bandMeaning(slot: number, color: string): string {
  if (slot < 2) return String(DIGIT_COLORS.indexOf(color as (typeof DIGIT_COLORS)[number]));
  if (slot === 2) {
    const m = multiplierOf(color) as number;
    return `× ${m >= 1_000_000 ? `${m / 1_000_000}M` : m >= 1_000 ? `${m / 1_000}k` : m}`;
  }
  return `± ${toleranceOf(color)}%`;
}

/**
 * A resistor whose bands can be chosen: tap a band, then tap a color.
 * Used by the band explorer and by "choose the bands" questions.
 * `showMeaning` prints what each color stands for (left off in questions).
 */
export function BandPicker({ bands, slot, editable, onSlot, onPick, locked = false, showMeaning = false, children }: { bands: (string | null)[]; slot: number; editable: number[]; onSlot: (i: number) => void; onPick: (color: string) => void; locked?: boolean; showMeaning?: boolean; children?: ReactNode }) {
  // Multipliers are offered from × 1 upward, with the two fractions (gold, silver) last.
  const palette: readonly string[] = slot < 2 ? DIGIT_COLORS : slot === 2 ? [...MULTIPLIER_COLORS.slice(2), 'gold', 'silver'] : [...TOLERANCE_COLORS].reverse();
  return (
    <div className="mx-auto w-full max-w-md">
      <ResistorDrawing bands={bands} selected={locked ? undefined : slot} onSelect={locked ? undefined : onSlot} editable={editable} />
      {children}
      {!locked && (
        <div className="mt-2 rounded-2xl border border-mist bg-card p-3">
          <div className="mb-2 text-center text-sm font-semibold">
            Band {slot + 1}: {BAND_JOBS[slot]}
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {palette.map((color) => (
              <button key={color} onClick={() => onPick(color)} aria-pressed={bands[slot] === color} aria-label={`${color}${showMeaning ? `, ${bandMeaning(slot, color)}` : ''}`} className={`flex flex-col items-center rounded-xl border-2 p-1 text-[11px] leading-tight ${bands[slot] === color ? 'border-ink' : 'border-transparent'}`}>
                <span className="mb-0.5 block h-7 w-full rounded-md border border-mist" style={{ background: COLOR_HEX[color] }} />
                <span>{color}</span>
                {showMeaning && <span className="font-bold">{bandMeaning(slot, color)}</span>}
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-xs text-ink-soft">Tap a band on the resistor to change a different one.</p>
        </div>
      )}
    </div>
  );
}

/**
 * config.bands: the four colors, left to right.  config.names: false hides the color names.
 * config.flipped: drawn the other way round, with the band that sits apart on the left.
 * config.explore: the learner can change every band and see what the resistor then reads.
 */
export function ResistorFigure({ config, onEvent }: FigureProps) {
  const start = (config?.bands as string[] | undefined) ?? [];
  const [bands, setBands] = useState<string[]>(start);
  const [slot, setSlot] = useState(0);
  if (config?.explore !== true) return <ResistorDrawing bands={start} names={config?.names !== false} flipped={config?.flipped === true} />;

  const r = readBands(bands);
  const pick = (color: string) => {
    const next = bands.map((b, i) => (i === slot ? color : b));
    setBands(next);
    onEvent?.(`band-${slot + 1}`, `${slot}-${color}`);
    onEvent?.(`ohms-${Math.round(readBands(next).ohms)}`);
  };
  return (
    <BandPicker bands={bands} slot={slot} editable={[0, 1, 2, 3]} onSlot={setSlot} onPick={pick} showMeaning>
      <p className="text-center text-[1.05rem]" role="status">
        {r.digits[0]}
        {r.digits[1]} × {r.multiplier.toLocaleString('en-US')} = <strong>{formatOhms(r.ohms)}</strong>
        <span className="text-ink-soft">, give or take {r.tolerancePercent}%</span>
      </p>
    </BandPicker>
  );
}

// ---------- The color code as a chart ----------

/** config.multipliers: also show what each color means as a third band. */
export function ColorsFigure({ config }: FigureProps) {
  const multipliers = config?.multipliers === true;
  const rowHeight = multipliers ? 92 : 74;
  // Two rows of five, so the names stay readable on a phone.
  return (
    <svg viewBox={`0 0 400 ${rowHeight * 2 + (multipliers ? 22 : 0)}`} className="mx-auto w-full max-w-md" role="img" aria-label={`The color code: ${DIGIT_COLORS.map((c, i) => `${c} is ${i}`).join(', ')}.${multipliers ? ' As a third band, each color means that many zeros.' : ''}`}>
      {DIGIT_COLORS.map((color, i) => {
        const x = 6 + (i % 5) * 78;
        const y = Math.floor(i / 5) * rowHeight;
        return (
          <g key={color}>
            <text x={x + 38} y={y + 20} textAnchor="middle" fontSize={19} fontWeight={700} fill={INK}>
              {i}
            </text>
            <rect x={x + 6} y={y + 27} width={64} height={24} rx={6} fill={COLOR_HEX[color]} stroke={INK} strokeWidth={1} />
            <text x={x + 38} y={y + 66} textAnchor="middle" fontSize={13} fill={INK}>
              {color}
            </text>
            {multipliers && i <= 6 && (
              <text x={x + 38} y={y + 83} textAnchor="middle" fontSize={13} fontWeight={700} fill={BLUE}>
                {bandMeaning(2, color)}
              </text>
            )}
          </g>
        );
      })}
      {multipliers && (
        <text x={200} y={rowHeight * 2 + 12} textAnchor="middle" fontSize={12.5} fill={INK} opacity={0.8}>
          <tspan fontWeight={700} fill={BLUE}>× …</tspan> is what the color means as a third band
        </text>
      )}
    </svg>
  );
}

// ---------- A resistor and its two schematic symbols ----------

export function SymbolsFigure(_: FigureProps) {
  const label = (x: number, top: string, bottom: string) => (
    <>
      <text x={x} y={84} textAnchor="middle" fontSize={13.5} fontWeight={700} fill={INK}>
        {top}
      </text>
      <text x={x} y={100} textAnchor="middle" fontSize={11} fill={INK} opacity={0.75}>
        {bottom}
      </text>
    </>
  );
  return (
    <svg viewBox="0 0 400 110" className="mx-auto w-full max-w-md" role="img" aria-label="A resistor as a real part, and its two symbols in circuit diagrams: a zigzag line and a plain box.">
      {/* the real part */}
      <line x1={20} y1={40} x2={120} y2={40} stroke="#9aa5b1" strokeWidth={3.5} strokeLinecap="round" />
      <rect x={42} y={28} width={56} height={24} rx={10} fill="#e9d8b4" stroke={INK} strokeWidth={1.75} />
      {['yellow', 'violet', 'brown'].map((c, i) => (
        <rect key={c} x={52 + i * 9} y={29} width={5.5} height={22} fill={COLOR_HEX[c]} />
      ))}
      <rect x={84} y={29} width={5} height={22} fill={COLOR_HEX.gold} />
      {label(70, 'The part', 'as it looks')}
      {/* zigzag */}
      <path d="M150 40 H172 L177 28 L187 52 L197 28 L207 52 L217 28 L223 40 H250" fill="none" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {label(200, 'Symbol: zigzag', 'usual in North America')}
      {/* box */}
      <path d="M280 40 H304 M356 40 H380" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <rect x={304} y={30} width={52} height={20} fill="none" stroke={INK} strokeWidth={2.5} />
      {label(330, 'Symbol: box', 'usual in Europe')}
    </svg>
  );
}

// ---------- A wire whose length, thickness and metal can be changed ----------

const TUBE_HEIGHT: Record<string, number> = { thin: 8, medium: 15, thick: 26 };
const TUBE_LANES: Record<string, number> = { thin: 1, medium: 2, thick: 4 };
const TUBE_X = 44;
const TUBE_PER_METRE = 78;

/**
 * One tube with dots drifting along it: a wire, or a drinking straw.
 * More lanes for a thicker tube; a slower drift for a longer one or a poorer conductor.
 */
function Tube({ x = TUBE_X, y, width, thickness, color, seconds, dot = '#14213d' }: { x?: number; y: number; width: number; thickness: string; color: string; seconds: number; dot?: string }) {
  const id = useId().replace(/:/g, '');
  const h = TUBE_HEIGHT[thickness];
  const lanes = TUBE_LANES[thickness];
  return (
    <g>
      <defs>
        <clipPath id={`tube-${id}`}>
          <rect x={x} y={y - h / 2} width={width} height={h} rx={Math.min(4, h / 2)} />
        </clipPath>
      </defs>
      <rect x={x} y={y - h / 2} width={width} height={h} rx={Math.min(4, h / 2)} fill={color} stroke={INK} strokeWidth={1.5} style={{ transition: 'all 0.2s' }} />
      <g clipPath={`url(#tube-${id})`}>
        {Array.from({ length: lanes }, (_, lane) => (
          <g key={`${lane}-${seconds}`} style={{ animation: `slide-row ${seconds}s linear infinite`, ['--slide' as string]: '24px' }}>
            {Array.from({ length: Math.ceil(width / 24) + 2 }, (_, i) => (
              <circle key={i} cx={x - 24 + i * 24 + (lane % 2) * 12} cy={y - h / 2 + (h * (lane + 0.5)) / lanes} r={Math.min(2.2, h / lanes / 2 - 0.8)} fill={dot} opacity={0.85} />
            ))}
          </g>
        ))}
      </g>
    </g>
  );
}

/** How long a dot takes to drift one step: slower in a longer wire or a poorer conductor. */
function driftSeconds(wire: WireSpec): number {
  const metal: Record<string, number> = { copper: 0.3, iron: 0.55, nichrome: 1.2 };
  return (metal[wire.metal] ?? 0.5) * wire.length;
}

function describeWire(wire: WireSpec): string {
  return `${WIRE_METALS[wire.metal].name.toLowerCase()}, ${WIRE_THICKNESS[wire.thickness].name.toLowerCase()}, ${wire.length} m`;
}

/**
 * config.length / thickness / metal: the wire to start with (the learner can change all three).
 * config.wires: instead, a fixed list of wires to compare, each with a `label`.
 * config.showOhms: false hides the resistance (for questions that ask about it).
 */
export function WireFigure({ config, interactive, onEvent }: FigureProps) {
  const [wire, setWire] = useState<WireSpec>({ length: (config?.length as number | undefined) ?? 2, thickness: (config?.thickness as string | undefined) ?? 'thin', metal: (config?.metal as string | undefined) ?? 'copper' });
  const showOhms = config?.showOhms !== false;
  const list = config?.wires as (WireSpec & { label: string })[] | undefined;

  if (list) {
    const rowHeight = 62;
    // The longest wire fills the width, so two short wires aren't drawn tiny.
    const perMetre = 312 / Math.max(...list.map((w) => w.length));
    return (
      <svg viewBox={`0 0 400 ${list.length * rowHeight + 6}`} className="mx-auto w-full max-w-md" role="img" aria-label={`Wires to compare. ${list.map((w) => `${w.label}: ${describeWire(w)}${showOhms ? `, ${formatWireOhms(wireOhms(w))}` : ''}`).join('. ')}.`}>
        {list.map((w, i) => {
          const y = i * rowHeight + 42;
          return (
            <g key={w.label}>
              <text x={TUBE_X} y={y - 22} fontSize={14} fill={INK}>
                <tspan fontWeight={700}>{w.label}</tspan>: {describeWire(w)}
                {showOhms && <tspan fontWeight={700}> = {formatWireOhms(wireOhms(w))}</tspan>}
              </text>
              <Tube y={y} width={w.length * perMetre} thickness={w.thickness} color={WIRE_METALS[w.metal].color} seconds={driftSeconds(w)} />
            </g>
          );
        })}
      </svg>
    );
  }

  const change = (next: WireSpec, event: string) => {
    setWire(next);
    onEvent?.(event);
  };
  const segmented = (label: string, options: [string, string][], current: string, pick: (key: string) => void) => (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-20 text-right text-ink-soft">{label}</span>
      <div className="flex overflow-hidden rounded-full border border-mist font-medium" role="radiogroup" aria-label={label}>
        {options.map(([key, name]) => (
          <button key={key} role="radio" aria-checked={current === key} className={`px-3 py-1.5 ${current === key ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => pick(key)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-md">
      <svg viewBox="0 0 400 128" className="w-full" role="img" aria-label={`A wire: ${describeWire(wire)}.${showOhms ? ` Resistance: ${formatWireOhms(wireOhms(wire))}.` : ''}`}>
        {showOhms && (
          <text x={200} y={26} textAnchor="middle" fontSize={15} fill={INK}>
            Resistance: <tspan fontWeight={700} fontSize={19}>{formatWireOhms(wireOhms(wire))}</tspan>
          </text>
        )}
        <Tube y={68} width={wire.length * TUBE_PER_METRE} thickness={wire.thickness} color={WIRE_METALS[wire.metal].color} seconds={driftSeconds(wire)} />
        <line x1={TUBE_X} y1={98} x2={TUBE_X + 4 * TUBE_PER_METRE} y2={98} stroke={INK} strokeWidth={1} opacity={0.5} />
        {[0, 1, 2, 3, 4].map((m) => (
          <g key={m}>
            <line x1={TUBE_X + m * TUBE_PER_METRE} y1={94} x2={TUBE_X + m * TUBE_PER_METRE} y2={102} stroke={INK} strokeWidth={1} opacity={0.5} />
            <text x={TUBE_X + m * TUBE_PER_METRE} y={116} textAnchor="middle" fontSize={10.5} fill={INK} opacity={0.75}>
              {m} m
            </text>
          </g>
        ))}
      </svg>
      {interactive && (
        <div className="mt-1 mb-3 flex flex-col items-center gap-2">
          <label className="flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
            Length: {wire.length} m
            <input type="range" className="w-full accent-ink" min={1} max={4} step={1} value={wire.length} onChange={(e) => change({ ...wire, length: Number(e.target.value) }, `length-${e.target.value}`)} />
          </label>
          {segmented('Thickness', Object.entries(WIRE_THICKNESS).map(([k, t]) => [k, t.name]), wire.thickness, (k) => change({ ...wire, thickness: k }, `thick-${k}`))}
          {segmented('Metal', Object.entries(WIRE_METALS).map(([k, m]) => [k, m.name]), wire.metal, (k) => change({ ...wire, metal: k }, `material-${k}`))}
        </div>
      )}
    </div>
  );
}

// ---------- Two drinking straws ----------

export function StrawsFigure(_: FigureProps) {
  return (
    <svg viewBox="0 0 400 132" className="mx-auto w-full max-w-md" role="img" aria-label="Two drinking straws. A long thin one, which is hard to drink through, and a short fat one, which is easy.">
      <text x={TUBE_X} y={20} fontSize={14} fontWeight={700} fill={INK}>
        Long and thin: hard work
      </text>
      <Tube y={38} width={312} thickness="thin" color="#f2a7a5" seconds={2.4} dot="#1d4ed8" />
      <text x={TUBE_X} y={84} fontSize={14} fontWeight={700} fill={INK}>
        Short and fat: easy
      </text>
      <Tube y={108} width={120} thickness="thick" color="#f2a7a5" seconds={0.45} dot="#1d4ed8" />
    </svg>
  );
}

// ---------- Tolerance: a bag of resistors that all measure a little differently ----------

/** How far each resistor in the bag is from its marked value, as a share of the tolerance. */
const BAG = [-0.21, 0.47, -0.72, 0.08, 0.85, -0.45, 0.3, -0.04, 0.62, -0.88, 0.17, -0.58];

/**
 * config.ohms: the marked value.  config.percent: the tolerance.
 * config.options: other tolerances the learner can switch to, e.g. [5, 1].
 * config.shown: how many resistors have already been measured when the picture first appears.
 */
export function ToleranceFigure({ config, interactive, onEvent }: FigureProps) {
  const ohms = (config?.ohms as number | undefined) ?? 470;
  const options = (config?.options as number[] | undefined) ?? [];
  const [percent, setPercent] = useState((config?.percent as number | undefined) ?? 5);
  const [count, setCount] = useState((config?.shown as number | undefined) ?? 0);

  const widest = Math.max(percent, ...options, (config?.percent as number | undefined) ?? 5);
  const span = (ohms * widest * 1.5) / 100;
  const x = (value: number) => 200 + ((value - ohms) / span) * 170;
  const low = ohms * (1 - percent / 100);
  const high = ohms * (1 + percent / 100);
  const measured = BAG.slice(0, count).map((share) => Math.round(ohms * (1 + (share * percent) / 100)));
  const latest = measured[measured.length - 1];
  const show = (value: number) => `${Number(value.toFixed(1)).toLocaleString('en-US')} Ω`;
  const bandColor: Record<number, string> = { 1: 'brown', 2: 'red', 5: 'gold', 10: 'silver' };
  const narrow = x(high) - x(low) < 190;

  return (
    <div className="mx-auto w-full max-w-md">
      <svg viewBox="0 0 400 150" className="w-full" role="img" aria-label={`Resistors marked ${show(ohms)}, give or take ${percent}%. Anything from ${show(low)} to ${show(high)} is within tolerance.${measured.length ? ` Measured so far: ${measured.map(show).join(', ')}.` : ''}`}>
        <text x={200} y={20} textAnchor="middle" fontSize={15} fill={INK}>
          Marked <tspan fontWeight={700}>{show(ohms)}</tspan>, give or take <tspan fontWeight={700}>{percent}%</tspan>
        </text>
        <rect x={x(low)} y={58} width={x(high) - x(low)} height={40} rx={6} fill="var(--color-leaf-soft)" stroke="var(--color-leaf)" strokeWidth={1.5} style={{ transition: 'all 0.2s' }} />
        <text x={200} y={51} textAnchor="middle" fontSize={12.5} fontWeight={600} fill="var(--color-leaf)">
          within tolerance
        </text>
        <line x1={24} y1={78} x2={376} y2={78} stroke={INK} strokeWidth={1.5} opacity={0.6} />
        {[low, ohms, high].map((value, i) => (
          <g key={i}>
            <line x1={x(value)} y1={i === 1 ? 62 : 70} x2={x(value)} y2={i === 1 ? 94 : 86} stroke={INK} strokeWidth={i === 1 ? 2 : 1.5} />
            {/* When the zone is narrow, the two limits are written outside it so the three labels don't collide. */}
            <text x={x(value) + (narrow ? (i - 1) * 8 : 0)} y={116} textAnchor={narrow && i !== 1 ? (i === 0 ? 'end' : 'start') : 'middle'} fontSize={13} fontWeight={i === 1 ? 700 : 400} fill={INK}>
              {show(value)}
            </text>
          </g>
        ))}
        {measured.map((value, i) => (
          <circle key={`${percent}-${i}`} cx={x(value)} cy={78} r={i === measured.length - 1 ? 6 : 4.5} fill={i === measured.length - 1 ? AMBER : BLUE} stroke={FACE} strokeWidth={1.5} />
        ))}
        <text x={200} y={143} textAnchor="middle" fontSize={15} fill={INK}>
          {latest === undefined ? 'Nothing measured yet.' : (
            <>
              This one measures <tspan fontWeight={700}>{show(latest)}</tspan>
            </>
          )}
        </text>
      </svg>
      {interactive && (
        <div className="mt-1 mb-3 flex flex-col items-center gap-2">
          <button className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium disabled:opacity-50" disabled={count >= BAG.length} onClick={() => { setCount(count + 1); onEvent?.('measured', `${percent}-${count}`); }}>
            {count >= BAG.length ? 'The bag is empty' : count === 0 ? 'Take one from the bag and measure it' : 'Measure another one'}
          </button>
          {options.length > 0 && (
            <div className="flex overflow-hidden rounded-full border border-mist text-sm font-medium" role="radiogroup" aria-label="Tolerance">
              {[...new Set([(config?.percent as number | undefined) ?? 5, ...options])].map((pc) => (
                <button key={pc} role="radio" aria-checked={percent === pc} className={`px-4 py-2 ${percent === pc ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => { setPercent(pc); setCount(0); onEvent?.(`tolerance-${pc}`); }}>
                  ± {pc}% ({bandColor[pc] ?? 'other'} band)
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- The standard values, and how their tolerance ranges meet ----------

const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];

export function SeriesFigure(_: FigureProps) {
  const x = (value: number) => 16 + (368 * Math.log10(value / 8.8)) / Math.log10(112 / 8.8);
  return (
    <svg viewBox="0 0 400 104" className="mx-auto w-full max-w-md" role="img" aria-label={`The twelve standard values: ${E12.join(', ')}, and then 100. Each one's 10% range reaches the ranges of its neighbors.`}>
      <text x={16} y={16} fontSize={12} fill={INK}>
        Each bar is one value, give or take 10%
      </text>
      {[...E12, 100].map((value, i) => (
        <g key={value} opacity={value === 100 ? 0.45 : 1}>
          <rect x={x(value * 0.9)} y={i % 2 ? 46 : 30} width={x(value * 1.1) - x(value * 0.9)} height={12} rx={3} fill="var(--color-leaf-soft)" stroke="var(--color-leaf)" strokeWidth={1.25} />
          <line x1={x(value)} y1={i % 2 ? 46 : 30} x2={x(value)} y2={70} stroke={INK} strokeWidth={1} opacity={0.5} />
          <text x={x(value)} y={86} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={INK}>
            {value}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ---------- Water loop: a pump pushing water round a closed, already-full pipe ----------

/**
 * config.push: 'high' makes the pump push harder (faster flow).
 * config.compare: adds a narrow pipe / wide pipe switch. The pressure gauges stay put; the flow changes.
 * config.pinch: the same switch, worded as a hose that is pinched or let go. The flow drops all the way round.
 */
export function PumpFigure({ config }: FigureProps) {
  const pinch = config?.pinch === true;
  const compare = config?.compare === true || pinch;
  const [wide, setWide] = useState(pinch);
  const seconds = compare ? (wide ? 3 : 9) : config?.push === 'high' ? 3 : 6;
  // The pipe runs clockwise: up the left side from the pump, along the top, down through the narrow part, back along the bottom.
  const main = 'M330 132 V150 Q330 170 310 170 H90 Q70 170 70 150 V70 Q70 50 90 50 H310 Q330 50 330 70 V88';
  const narrow = 'M330 88 V132';
  const squeeze = compare && wide ? 13 : 7;
  const drops = 14;
  const gauge = (x: number, y: number, high: boolean) => (
    <g>
      <circle cx={x} cy={y} r={13} fill={FACE} stroke={INK} strokeWidth={2} />
      <line x1={x} y1={y} x2={x + (high ? 8 : -8)} y2={y - 6} stroke={RED} strokeWidth={2.2} strokeLinecap="round" />
      <circle cx={x} cy={y} r={2} fill={INK} />
    </g>
  );
  return (
    <div className="mx-auto w-full max-w-md">
      <svg viewBox="0 0 400 218" className="w-full" role="img" aria-label="A pump pushing water round a closed loop of pipe, with a narrow section. A gauge shows high pressure after the pump and low pressure before it.">
        <path d={main} fill="none" stroke={INK} strokeWidth={20} />
        <path d={main} fill="none" stroke="var(--fig-water)" strokeWidth={16} />
        <path d={narrow} fill="none" stroke={INK} strokeWidth={squeeze + 4} />
        <path d="M319 88 H341 M319 132 H341" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
        <path d="M330 86 V134" fill="none" stroke="var(--fig-water)" strokeWidth={squeeze} />
        <g key={seconds}>
          {Array.from({ length: drops }, (_, i) => (
            <circle key={i} r={2.5} fill={BLUE}>
              <animateMotion dur={`${seconds}s`} begin={`${(-(i / drops) * seconds).toFixed(2)}s`} repeatCount="indefinite" path={`${main} V132`} />
            </circle>
          ))}
        </g>
        {/* pump */}
        <circle cx={70} cy={110} r={21} fill={FACE} stroke={INK} strokeWidth={2.5} />
        <g className="spin" style={{ animationDuration: `${seconds / 3}s`, transformOrigin: '70px 110px', transformBox: 'view-box' }}>
          <path d="M70 110 L70 95 M70 110 L83 117.5 M70 110 L57 117.5" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        </g>
        <circle cx={70} cy={110} r={3} fill={INK} />
        <text x={100} y={96} fontSize={11.5} fill={INK} opacity={0.8}>pump</text>
        <text x={100} y={110} fontSize={11.5} fill={INK} opacity={0.8}>= battery</text>
        <text x={312} y={96} textAnchor="end" fontSize={11.5} fill={INK} opacity={0.8}>{pinch ? (wide ? 'open hose' : 'pinched here') : compare && wide ? 'wide pipe' : 'narrow pipe'}</text>
        <text x={312} y={110} textAnchor="end" fontSize={11.5} fill={INK} opacity={0.8}>{pinch ? (wide ? 'low resistance' : 'high resistance') : compare ? '= what you connect' : '= bulb'}</text>
        {gauge(200, 26, true)}
        {gauge(200, 194, false)}
        <text x={220} y={30} fontSize={11.5} fontWeight={600} fill={INK}>high pressure</text>
        <text x={220} y={198} fontSize={11.5} fontWeight={600} fill={INK}>low pressure</text>
        <text x={200} y={137} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>{pinch ? 'same pump, same push' : compare ? 'same pressure difference' : 'pressure difference = voltage'}</text>
        <text x={200} y={153} textAnchor="middle" fontSize={12} fontWeight={700} fill={BLUE}>{pinch ? (wide ? 'flow: a lot' : 'flow: a trickle, all the way round') : compare ? (wide ? 'flow: a lot' : 'flow: a trickle') : 'flow = current'}</text>
      </svg>
      {compare && (
        <div className="mt-1 flex justify-center">
          <div className="flex overflow-hidden rounded-full border border-mist text-sm font-medium" role="radiogroup" aria-label="Which pipe is connected">
            {(pinch ? [true, false] : [false, true]).map((w) => (
              <button key={String(w)} role="radio" aria-checked={wide === w} className={`px-4 py-2 ${wide === w ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => setWide(w)}>
                {pinch ? (w ? 'Hose open' : 'Pinch the hose') : w ? 'Wide pipe' : 'Narrow pipe'}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Heights: a difference needs two places, and zero is a choice ----------

/**
 * config.mode 'ledges' (default): three levels with the height differences between them.
 * config.mode 'zero': a hillside where the learner chooses which level counts as zero.
 */
export function HeightsFigure({ config }: FigureProps) {
  const [zero, setZero] = useState<'beach' | 'hut'>('beach');
  const arrow = (x: number, y1: number, y2: number) => (
    <g stroke={AMBER} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <line x1={x} y1={y1 + 3} x2={x} y2={y2 - 3} />
      <path d={`M${x - 5} ${y1 + 9} L${x} ${y1 + 3} L${x + 5} ${y1 + 9}`} />
      <path d={`M${x - 5} ${y2 - 9} L${x} ${y2 - 3} L${x + 5} ${y2 - 9}`} />
    </g>
  );

  if (config?.mode === 'zero') {
    const meters = { summit: 600, hut: 300, beach: 0 };
    const shown = (place: keyof typeof meters) => `${String(meters[place] - meters[zero]).replace('-', '−')} m`;
    const zeroY = zero === 'beach' ? 180 : 120;
    return (
      <div className="mx-auto w-full max-w-md">
        <svg viewBox="0 0 400 232" className="w-full" role="img" aria-label={`A hillside with a beach, a hut and a summit. Measured from the ${zero}: summit ${shown('summit')}, hut ${shown('hut')}, beach ${shown('beach')}.`}>
          <rect x={0} y={180} width={140} height={34} fill="var(--fig-sea)" />
          <path d="M130 180 L210 120 H240 L320 60 L400 130 V214 H110 Z" fill="var(--fig-land)" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <line x1={0} y1={zeroY} x2={400} y2={zeroY} stroke={BLUE} strokeWidth={2} strokeDasharray="6 5" />
          <text x={8} y={zeroY - 6} fontSize={11.5} fontWeight={700} fill={BLUE}>zero is here</text>
          <circle cx={320} cy={60} r={4.5} fill={INK} />
          <circle cx={225} cy={120} r={4.5} fill={INK} />
          <circle cx={132} cy={180} r={4.5} fill={INK} />
          <text x={320} y={42} textAnchor="middle" fontSize={12.5} fill={INK}>summit: <tspan fontWeight={700}>{shown('summit')}</tspan></text>
          <text x={204} y={108} textAnchor="end" fontSize={12.5} fill={INK}>hut: <tspan fontWeight={700}>{shown('hut')}</tspan></text>
          <text x={122} y={156} textAnchor="end" fontSize={12.5} fill={INK}>beach: <tspan fontWeight={700}>{shown('beach')}</tspan></text>
          <text x={200} y={228} textAnchor="middle" fontSize={12} fill={INK} opacity={0.85}>The summit is 300 m above the hut, whichever zero you pick.</text>
        </svg>
        <div className="mt-1 flex justify-center">
          <div className="flex overflow-hidden rounded-full border border-mist text-sm font-medium" role="radiogroup" aria-label="Where heights are measured from">
            {(['beach', 'hut'] as const).map((place) => (
              <button key={place} role="radio" aria-checked={zero === place} className={`px-4 py-2 ${zero === place ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => setZero(place)}>
                {place === 'beach' ? 'From the beach' : 'From the hut'}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <svg viewBox="0 0 400 220" className="mx-auto w-full max-w-md" role="img" aria-label="Three levels: a valley floor, ledge B two meters above it, and ledge A five meters above it. Ledge A is three meters above ledge B.">
      <path d="M0 190 H150 V130 H260 V70 H400 V216 H0 Z" fill="var(--fig-land)" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <line x1={100} y1={70} x2={260} y2={70} stroke={INK} strokeWidth={1.2} strokeDasharray="4 4" opacity={0.6} />
      <line x1={48} y1={130} x2={150} y2={130} stroke={INK} strokeWidth={1.2} strokeDasharray="4 4" opacity={0.6} />
      {arrow(110, 70, 190)}
      {arrow(60, 130, 190)}
      {arrow(232, 70, 130)}
      <text x={117} y={112} fontSize={13} fontWeight={700} fill={INK}>5 m</text>
      <text x={53} y={166} textAnchor="end" fontSize={13} fontWeight={700} fill={INK}>2 m</text>
      <text x={225} y={105} textAnchor="end" fontSize={13} fontWeight={700} fill={INK}>3 m</text>
      <text x={330} y={92} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={INK}>ledge A</text>
      <text x={205} y={152} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={INK}>ledge B</text>
      <text x={75} y={208} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={INK}>valley floor</text>
      <text x={10} y={24} fontSize={13} fontWeight={700} fill={INK}>How high is ledge A?</text>
      <text x={10} y={42} fontSize={12} fill={INK} opacity={0.85}>5 m above the floor. 3 m above ledge B.</text>
    </svg>
  );
}

// ---------- Current against voltage: the graph used for Ohm's law ----------

interface PlotSeries {
  color: string;
  /** The current (in the plot's own unit) at a given voltage. */
  at: (volts: number) => number;
}

/** Steps for an axis: a few round numbers that cover the range. */
function axisTicks(max: number, step: number): number[] {
  return Array.from({ length: Math.floor(max / step + 1e-9) + 1 }, (_, k) => Number((k * step).toFixed(6)));
}

/**
 * A graph of current (up) against voltage (across).
 * `mark` puts a dot on every line at that voltage, with dashed guides to the axes when `guides` is set.
 */
function IVPlot({ maxVolts, maxAmps, xStep, yStep, unit = 'A', series, mark, guides = false, label }: { maxVolts: number; maxAmps: number; xStep: number; yStep: number; unit?: string; series: PlotSeries[]; mark?: number; guides?: boolean; label: string }) {
  const X0 = 46;
  const X1 = 384;
  const Y0 = 176;
  const Y1 = 30;
  const x = (v: number) => X0 + ((X1 - X0) * v) / maxVolts;
  const y = (i: number) => Y0 - ((Y0 - Y1) * Math.min(i, maxAmps * 1.04)) / maxAmps;
  return (
    <svg viewBox="0 0 400 214" className="w-full" role="img" aria-label={label}>
      {axisTicks(maxAmps, yStep).map((t) => (
        <g key={`y${t}`}>
          <line x1={X0} y1={y(t)} x2={X1} y2={y(t)} stroke={INK} strokeWidth={1} opacity={t === 0 ? 0 : 0.12} />
          <text x={X0 - 7} y={y(t) + 4} textAnchor="end" fontSize={12} fill={INK} opacity={0.8}>
            {t}
          </text>
        </g>
      ))}
      {axisTicks(maxVolts, xStep).map((t) => (
        <g key={`x${t}`}>
          <line x1={x(t)} y1={Y0} x2={x(t)} y2={Y0 + 5} stroke={INK} strokeWidth={1.25} />
          <text x={x(t)} y={Y0 + 19} textAnchor="middle" fontSize={12} fill={INK} opacity={0.8}>
            {t}
          </text>
        </g>
      ))}
      <path d={`M${X0} ${Y1 - 8} V${Y0} H${X1 + 6}`} fill="none" stroke={INK} strokeWidth={1.75} strokeLinecap="round" />
      <text x={X0 - 36} y={12} fontSize={12.5} fontWeight={600} fill={INK}>
        current ({unit})
      </text>
      <text x={X1 + 6} y={Y0 + 35} textAnchor="end" fontSize={12.5} fontWeight={600} fill={INK}>
        voltage (V)
      </text>
      {series.map((line, k) => (
        <polyline key={k} points={Array.from({ length: 61 }, (_, j) => (maxVolts * j) / 60).filter((v) => line.at(v) <= maxAmps * 1.04).map((v) => `${x(v).toFixed(1)},${y(line.at(v)).toFixed(1)}`).join(' ')} fill="none" stroke={line.color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" style={{ transition: 'all 0.15s' }} />
      ))}
      {mark !== undefined && (
        <g>
          {guides ? (
            series.slice(0, 1).map((line, k) => <path key={k} d={`M${x(mark)} ${Y0} V${y(line.at(mark))} H${X0}`} fill="none" stroke={INK} strokeWidth={1.25} strokeDasharray="4 4" opacity={0.6} />)
          ) : (
            <line x1={x(mark)} y1={Y0} x2={x(mark)} y2={Y1} stroke={INK} strokeWidth={1.25} strokeDasharray="4 4" opacity={0.6} />
          )}
          {series.map((line, k) => (
            <circle key={k} cx={x(mark)} cy={y(line.at(mark))} r={6.5} fill={line.color} stroke={FACE} strokeWidth={2} />
          ))}
        </g>
      )}
    </svg>
  );
}

/** A current the way these pictures print it: two decimal places, or three when two would hide something. */
function tidyAmps(amps: number): string {
  return `${Math.abs(amps * 100 - Math.round(amps * 100)) < 1e-6 ? amps.toFixed(2) : amps.toFixed(3)} A`;
}

// ---------- Three dials: set the voltage and the resistance, and the current follows ----------

interface DialSetting {
  value: number;
  values: number[];
}

/**
 * config.volts / config.ohms: { value, values }: where each dial starts, and the settings its slider steps through.
 * config.kilo: the resistance is in kilohms and the current in milliamps.
 * config.formula: show Ohm's law worked out with the dials' numbers.
 * config.graph: false leaves the graph out.
 */
export function OhmLabFigure({ config, interactive, onEvent }: FigureProps) {
  const voltsDial = (config?.volts as DialSetting | undefined) ?? { value: 6, values: [3, 6, 9, 12] };
  const ohmsDial = (config?.ohms as DialSetting | undefined) ?? { value: 10, values: [10, 20, 30, 60] };
  const kilo = config?.kilo === true;
  const [volts, setVolts] = useState(voltsDial.value);
  const [ohms, setOhms] = useState(ohmsDial.value);
  const [nudged, setNudged] = useState(false);

  // In kilohm mode the current comes out in milliamps: volts ÷ kilohms = milliamps.
  const current = volts / ohms;
  const unit = kilo ? 'mA' : 'A';
  const shownCurrent = kilo ? `${Number(current.toFixed(2))} mA` : tidyAmps(current);
  const shownOhms = `${ohms} ${kilo ? 'kΩ' : 'Ω'}`;
  const maxVolts = Math.max(...voltsDial.values);
  const maxCurrent = maxVolts / Math.min(...ohmsDial.values);

  const change = (v: number, r: number) => {
    setVolts(v);
    setOhms(r);
    if (v !== volts) onEvent?.(`volts-${v.toFixed(1)}`);
    if (r !== ohms) onEvent?.(`ohms-${r}`);
    onEvent?.(`set-${v}-${r}`);
    onEvent?.(`reads-${(v / r).toFixed(2)}`);
  };
  const dial = 'flex flex-col items-center rounded-2xl border px-1 py-2 text-center';
  const slider = (name: string, shown: string, setting: DialSetting, now: number, pick: (value: number) => void) => (
    <label className="flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
      {name}: {shown}
      <input type="range" className="w-full accent-ink" min={0} max={setting.values.length - 1} step={1} value={Math.max(0, setting.values.indexOf(now))} onChange={(e) => pick(setting.values[Number(e.target.value)])} />
    </label>
  );

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-3 grid grid-cols-3 gap-2" role="group" aria-label={`Voltage ${volts} V, resistance ${shownOhms}, current ${shownCurrent}`}>
        <div className={`${dial} border-mist bg-card`}>
          <span className="text-xs text-ink-soft">Voltage</span>
          <span className="text-xl font-bold tabular-nums">{volts} V</span>
          <span className="text-xs text-ink-soft">you set</span>
        </div>
        <div className={`${dial} border-mist bg-card`}>
          <span className="text-xs text-ink-soft">Resistance</span>
          <span className="text-xl font-bold tabular-nums">{shownOhms}</span>
          <span className="text-xs text-ink-soft">you set</span>
        </div>
        <button
          className={`${dial} border-glow bg-glow-soft`}
          disabled={!interactive}
          aria-label={`Current: ${shownCurrent}. This dial has no knob: it follows the other two.`}
          onClick={() => {
            setNudged(true);
            onEvent?.('locked');
          }}
        >
          <span className="text-xs text-ink-soft">Current</span>
          <span className="text-xl font-bold tabular-nums">{shownCurrent}</span>
          <span className="text-xs text-ink-soft">follows</span>
        </button>
      </div>
      {nudged && (
        <p className="mt-2 mb-0 rounded-xl bg-glow-soft px-3 py-2 text-center text-sm" role="status">
          The current dial has no knob. It shows whatever the voltage and the resistance produce between them.
        </p>
      )}
      {config?.formula === true && (
        <p className="mt-2 mb-0 text-center text-[1.05rem]" role="status">
          {kilo ? (
            <>
              {volts} V ÷ {ohms} kΩ = <strong>{shownCurrent}</strong>
              <span className="block text-sm text-ink-soft">
                the long way: {volts} V ÷ {(ohms * 1000).toLocaleString('en-US')} Ω = {Number((volts / (ohms * 1000)).toPrecision(3))} A
              </span>
            </>
          ) : (
            <>
              I = V ÷ R = {volts} ÷ {ohms} = <strong>{shownCurrent}</strong>
            </>
          )}
        </p>
      )}
      {config?.graph !== false && (
        <div className="mt-2">
          <IVPlot maxVolts={maxVolts} maxAmps={maxCurrent} xStep={maxVolts / 4} yStep={maxCurrent / 4} unit={unit} series={[{ color: BLUE, at: (v) => v / ohms }]} mark={volts} guides label={`A graph of current against voltage for a ${shownOhms} resistor: a straight line through zero. At ${volts} V the current is ${shownCurrent}.`} />
        </div>
      )}
      {interactive && (
        <div className="mt-1 mb-3 flex flex-col items-center gap-2">
          {slider('Voltage', `${volts} V`, voltsDial, volts, (v) => change(v, ohms))}
          {slider('Resistance', shownOhms, ohmsDial, ohms, (r) => change(volts, r))}
        </div>
      )}
    </div>
  );
}

// ---------- A graph of current against voltage for one or more parts ----------

interface GraphSeries {
  label: string;
  /** A fixed resistance: a straight line. */
  ohms?: number;
  /** Or measured points, [volts, amps], joined up: for parts that don't keep to one resistance. */
  points?: [number, number][];
}

function seriesCurrent(line: GraphSeries, volts: number): number {
  if (line.ohms !== undefined) return volts / line.ohms;
  const pts = line.points ?? [];
  // The slope at each measured point, taken from its neighbors, so the line bends smoothly through the points.
  const slope = (k: number) => {
    const lo = pts[Math.max(0, k - 1)];
    const hi = pts[Math.min(pts.length - 1, k + 1)];
    return (hi[1] - lo[1]) / (hi[0] - lo[0]);
  };
  for (let k = 1; k < pts.length; k++) {
    if (volts <= pts[k][0]) {
      const [v0, i0] = pts[k - 1];
      const [v1, i1] = pts[k];
      const h = v1 - v0;
      const t = (volts - v0) / h;
      return (2 * t ** 3 - 3 * t ** 2 + 1) * i0 + (t ** 3 - 2 * t ** 2 + t) * h * slope(k - 1) + (-2 * t ** 3 + 3 * t ** 2) * i1 + (t ** 3 - t ** 2) * h * slope(k);
    }
  }
  return pts.length ? pts[pts.length - 1][1] : 0;
}

const SERIES_COLORS = [BLUE, AMBER, 'var(--color-leaf)'];

/**
 * config.maxVolts, config.maxAmps, config.xStep, config.yStep: the axes.
 * config.series: the lines to draw (see GraphSeries).
 * config.probe: { value, min, max, step }: a voltage the learner can slide, with each line's current read off.
 * config.ratio: also show voltage ÷ current for each line at that voltage.
 */
export function GraphFigure({ config, interactive, onEvent }: FigureProps) {
  const lines = (config?.series as GraphSeries[] | undefined) ?? [];
  const probe = config?.probe as { value: number; min: number; max: number; step: number } | undefined;
  const [volts, setVolts] = useState(probe?.value);
  const maxVolts = (config?.maxVolts as number | undefined) ?? 6;
  const maxAmps = (config?.maxAmps as number | undefined) ?? 0.3;
  const ratio = config?.ratio === true;
  return (
    <div className="mx-auto w-full max-w-md">
      <IVPlot
        maxVolts={maxVolts}
        maxAmps={maxAmps}
        xStep={(config?.xStep as number | undefined) ?? maxVolts / 6}
        yStep={(config?.yStep as number | undefined) ?? maxAmps / 3}
        series={lines.map((line, k) => ({ color: SERIES_COLORS[k % SERIES_COLORS.length], at: (v) => seriesCurrent(line, v) }))}
        mark={volts}
        label={`A graph of current against voltage. ${lines.map((line) => `${line.label}: ${line.ohms !== undefined ? 'a straight line through zero' : 'a line that bends, rising more slowly as the voltage goes up'}`).join('. ')}.`}
      />
      <ul className="m-0 mt-1 mb-3 flex list-none flex-col gap-1 p-0 text-sm">
        {lines.map((line, k) => {
          const amps = volts === undefined ? undefined : seriesCurrent(line, volts);
          return (
            <li key={line.label} className="flex items-baseline gap-2">
              <span className="inline-block h-1.5 w-6 shrink-0 translate-y-[-3px] rounded-full" style={{ background: SERIES_COLORS[k % SERIES_COLORS.length] }} />
              <span>
                <strong>{line.label}</strong>
                {amps !== undefined && volts !== undefined && (
                  <span role="status">
                    : at {volts} V it carries <strong>{amps.toFixed(2)} A</strong>
                    {ratio && amps > 0 && (
                      <>
                        . {volts} ÷ {amps.toFixed(2)} = <strong>{Number((volts / amps).toFixed(1))} Ω</strong>
                      </>
                    )}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {interactive && probe && volts !== undefined && (
        <div className="mt-2 mb-3 flex flex-col items-center">
          <label className="flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
            Voltage: {volts} V
            <input
              type="range"
              className="w-full accent-ink"
              min={probe.min}
              max={probe.max}
              step={probe.step}
              value={volts}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolts(v);
                onEvent?.(`volts-${v.toFixed(1)}`);
              }}
            />
          </label>
        </div>
      )}
    </div>
  );
}

// ---------- One fact, three ways round: V = I × R ----------

/**
 * config.volts, config.amps, config.ohms: three numbers that fit together (volts = amps × ohms).
 * The learner covers one card, and the picture shows how the other two give it back.
 */
export function FamilyFigure({ config, interactive, onEvent }: FigureProps) {
  const volts = (config?.volts as number | undefined) ?? 12;
  const amps = (config?.amps as number | undefined) ?? 3;
  const ohms = (config?.ohms as number | undefined) ?? 4;
  const [hidden, setHidden] = useState<'v' | 'i' | 'r' | null>(null);
  const cards = [
    { key: 'v' as const, letter: 'V', name: 'voltage', value: `${volts} V` },
    { key: 'i' as const, letter: 'I', name: 'current', value: `${amps} A` },
    { key: 'r' as const, letter: 'R', name: 'resistance', value: `${ohms} Ω` },
  ];
  const working = {
    v: { rule: 'V = I × R', sum: `${amps} A × ${ohms} Ω`, result: `${volts} V` },
    i: { rule: 'I = V ÷ R', sum: `${volts} V ÷ ${ohms} Ω`, result: `${amps} A` },
    r: { rule: 'R = V ÷ I', sum: `${volts} V ÷ ${amps} A`, result: `${ohms} Ω` },
  };
  const card = (c: (typeof cards)[number]) => {
    const covered = hidden === c.key;
    return (
      <button
        key={c.key}
        disabled={!interactive}
        aria-pressed={covered}
        aria-label={covered ? `${c.name}: covered. Tap to show it again.` : `${c.name}: ${c.value}. Tap to cover it.`}
        className={`flex min-w-0 flex-1 flex-col items-center rounded-2xl border-2 px-1 py-2 ${covered ? 'border-dashed border-ink bg-glow-soft' : 'border-mist bg-card'}`}
        onClick={() => {
          setHidden(covered ? null : c.key);
          if (!covered) onEvent?.(`find-${c.key}`);
        }}
      >
        <span className="text-xs text-ink-soft">{c.name}</span>
        <span className="text-2xl font-bold tabular-nums">{covered ? '?' : c.value}</span>
        <span className="text-sm font-semibold">{c.letter}</span>
      </button>
    );
  };
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="flex items-center gap-1.5">
        {card(cards[0])}
        <span className="text-xl font-bold">=</span>
        {card(cards[1])}
        <span className="text-xl font-bold">×</span>
        {card(cards[2])}
      </div>
      <p className="mt-3 mb-3 rounded-xl border border-mist bg-card px-3 py-2 text-center" role="status">
        {hidden === null ? (
          interactive ? (
            'Tap a card to cover it, as if you didn’t know that number.'
          ) : (
            <>
              <strong>V = I × R</strong>
            </>
          )
        ) : (
          <>
            <span className="block text-sm text-ink-soft">The other two give it back:</span>
            <strong>{working[hidden].rule}</strong>
            <span className="block text-[1.05rem]">
              {working[hidden].sum} = <strong>{working[hidden].result}</strong>
            </span>
          </>
        )}
      </p>
    </div>
  );
}
