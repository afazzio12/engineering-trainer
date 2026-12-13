/**
 * The smaller pictures and mini-simulations used by lessons:
 * the bicycle chain, the tube of marbles, the two charges, and so on.
 */
import { useEffect, useState } from 'react';
import { COLOR_HEX } from '../sim/bands';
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

export function ResistorFigure({ config }: FigureProps) {
  const bands = (config?.bands as string[] | undefined) ?? [];
  const showNames = config?.names !== false;
  const xs = [128, 158, 188, 262];
  return (
    <svg viewBox="0 0 400 130" className="mx-auto w-full max-w-md" role="img" aria-label={`A resistor with bands: ${bands.join(', ')}`}>
      <line x1={20} y1={55} x2={380} y2={55} stroke="#9aa5b1" strokeWidth={5} strokeLinecap="round" />
      <rect x={100} y={25} width={200} height={60} rx={26} fill="#e9d8b4" stroke={INK} strokeWidth={2} />
      {bands.map((color, i) => (
        <g key={i}>
          <rect x={xs[i]} y={26} width={16} height={58} fill={COLOR_HEX[color] ?? '#000'} stroke={INK} strokeWidth={0.75} />
          {showNames && (
            <text x={xs[i] + 8} y={104 + (i % 2) * 13} textAnchor="middle" fontSize={11} fill={INK}>{color}</text>
          )}
        </g>
      ))}
    </svg>
  );
}

// ---------- Water loop: a pump pushing water round a closed, already-full pipe ----------

/**
 * config.push: 'high' makes the pump push harder (faster flow).
 * config.compare: adds a narrow pipe / wide pipe switch. The pressure gauges stay put; the flow changes.
 */
export function PumpFigure({ config }: FigureProps) {
  const compare = config?.compare === true;
  const [wide, setWide] = useState(false);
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
        <text x={312} y={96} textAnchor="end" fontSize={11.5} fill={INK} opacity={0.8}>{compare && wide ? 'wide pipe' : 'narrow pipe'}</text>
        <text x={312} y={110} textAnchor="end" fontSize={11.5} fill={INK} opacity={0.8}>{compare ? '= what you connect' : '= bulb'}</text>
        {gauge(200, 26, true)}
        {gauge(200, 194, false)}
        <text x={220} y={30} fontSize={11.5} fontWeight={600} fill={INK}>high pressure</text>
        <text x={220} y={198} fontSize={11.5} fontWeight={600} fill={INK}>low pressure</text>
        <text x={200} y={137} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK}>{compare ? 'same pressure difference' : 'pressure difference = voltage'}</text>
        <text x={200} y={153} textAnchor="middle" fontSize={12} fontWeight={700} fill={BLUE}>{compare ? (wide ? 'flow: a lot' : 'flow: a trickle') : 'flow = current'}</text>
      </svg>
      {compare && (
        <div className="mt-1 flex justify-center">
          <div className="flex overflow-hidden rounded-full border border-mist text-sm font-medium" role="radiogroup" aria-label="Which pipe is connected">
            {[false, true].map((w) => (
              <button key={String(w)} role="radio" aria-checked={wide === w} className={`px-4 py-2 ${wide === w ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => setWide(w)}>
                {w ? 'Wide pipe' : 'Narrow pipe'}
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
    const metres = { summit: 600, hut: 300, beach: 0 };
    const shown = (place: keyof typeof metres) => `${String(metres[place] - metres[zero]).replace('-', '−')} m`;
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
    <svg viewBox="0 0 400 220" className="mx-auto w-full max-w-md" role="img" aria-label="Three levels: a valley floor, ledge B two metres above it, and ledge A five metres above it. Ledge A is three metres above ledge B.">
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
