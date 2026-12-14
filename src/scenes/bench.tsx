/**
 * Bench tools: the multimeter on its own, measuring resistance, hunting a
 * broken wire with the continuity beeper, and a card-sorting activity.
 */
import { useEffect, useState, type ReactNode } from 'react';
import type { SceneEvent } from './LoopScene';
import { SchematicFigure, SymbolShape } from './schematic';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const RED = 'var(--fig-red)';
const CASE = '#f2b632';
const LCD = '#cfdac8';
const LCD_INK = '#1b2420';
const PROBE_RED = '#d62828';
const PROBE_BLACK = 'var(--fig-probe-black)';

type Config = Record<string, unknown> | undefined;
interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

// ---------- The multimeter ----------

type Dial = 'off' | 'volts' | 'ohms' | 'beep' | 'amps';
type Socket = 'v' | 'a';

const DIAL: { id: Dial; text: string; name: string; angle: number }[] = [
  { id: 'off', text: 'OFF', name: 'off', angle: -90 },
  { id: 'volts', text: 'V', name: 'volts', angle: -18 },
  { id: 'ohms', text: 'Ω', name: 'ohms', angle: 54 },
  { id: 'beep', text: '•)))', name: 'continuity', angle: 126 },
  { id: 'amps', text: 'A', name: 'amps', angle: 198 },
];
const SCREEN: Record<Dial, string> = { off: '', volts: '0.00 V', ohms: 'OL  Ω', beep: 'OL  •)))', amps: '0.00 A' };

/**
 * config.dial: where the dial starts ('off', 'volts', 'ohms', 'beep', 'amps').
 * config.red: which socket the red lead starts in ('v' for the V Ω socket, 'a' for the A socket).
 * config.display: text for the screen, in place of the usual resting reading.
 * config.status: false hides the sentence underneath (for questions).
 */
export function MultimeterFigure({ config, interactive, onEvent }: FigureProps) {
  const [dial, setDial] = useState<Dial>((config?.dial as Dial | undefined) ?? 'off');
  const [red, setRed] = useState<Socket>((config?.red as Socket | undefined) ?? 'v');

  const announce = (d: Dial, r: Socket) => {
    if (d === 'off') return;
    if (d === 'amps') onEvent?.(r === 'a' ? 'ready-amps' : 'mismatch');
    else onEvent?.(r === 'v' ? `ready-${d}` : 'unsafe');
  };
  const turn = (d: Dial) => {
    setDial(d);
    onEvent?.(`dial-${d}`);
    announce(d, red);
  };
  const plug = (r: Socket) => {
    setRed(r);
    onEvent?.(`lead-${r}`);
    announce(dial, r);
  };

  let note: ReactNode;
  if (dial === 'off') note = 'Off. Nothing is measured, and the battery inside the meter is saved.';
  else if (dial === 'amps' && red === 'a')
    note = (
      <>
        Ready to measure <strong>current</strong>. The current has to flow through the meter: in at one lead and out at the other.
      </>
    );
  else if (dial === 'amps') note = <span style={{ color: RED }}>The dial says current, but the red lead is still in the V Ω socket. The meter can't read current this way. Move the red lead to the A socket.</span>;
  else if (red === 'a') note = <span style={{ color: RED }}>Careful: the red lead is in the A socket, where the meter is close to a plain piece of wire. Touch the probes across a battery now and you short it. Move the red lead back to V Ω.</span>;
  else if (dial === 'volts')
    note = (
      <>
        Ready to measure <strong>voltage</strong>: the difference between the two points the probes touch.
      </>
    );
  else if (dial === 'ohms')
    note = (
      <>
        Ready to measure <strong>resistance</strong>. The meter sends a tiny current of its own through whatever is between the probes. OL means "over limit": nothing is connected yet.
      </>
    );
  else
    note = (
      <>
        <strong>Continuity.</strong> The meter beeps when there is an unbroken path from one probe to the other.
      </>
    );

  const cx = 200;
  const cy = 168;
  const pointer = DIAL.find((d) => d.id === dial) as (typeof DIAL)[number];
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const sockets: { id: Socket | 'com'; x: number; text: string }[] = [
    { id: 'a', x: 138, text: 'A' },
    { id: 'com', x: 200, text: 'COM' },
    { id: 'v', x: 262, text: 'V Ω' },
  ];
  const redX = red === 'a' ? 138 : 262;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 372" className="mx-auto block w-full max-w-[21rem]" role="img" aria-label={`A multimeter. Dial on ${pointer.name}. Red lead in the ${red === 'a' ? 'A' : 'V ohm'} socket, black lead in COM.`}>
        <rect x={84} y={6} width={232} height={322} rx={22} fill={CASE} stroke={INK} strokeWidth={2} />
        <rect x={104} y={22} width={192} height={52} rx={6} fill={LCD} stroke={INK} strokeWidth={1.5} />
        <text x={286} y={58} textAnchor="end" fontSize={26} fontWeight={700} fill={LCD_INK} style={{ fontVariantNumeric: 'tabular-nums' }}>
          {(config?.display as string | undefined) ?? SCREEN[dial]}
        </text>

        {/* the dial */}
        <circle cx={cx} cy={cy} r={44} fill="#2b3245" stroke={INK} strokeWidth={2} />
        <g transform={`rotate(${pointer.angle} ${cx} ${cy})`}>
          <rect x={cx - 8} y={cy - 7} width={50} height={14} rx={7} fill="#e8ecf4" />
          <circle cx={cx + 33} cy={cy} r={3.2} fill={PROBE_RED} />
        </g>
        {DIAL.map((d) => {
          const x = cx + Math.cos(rad(d.angle)) * 68;
          const y = cy + Math.sin(rad(d.angle)) * 68;
          const on = d.id === dial;
          return (
            <g key={d.id} role={interactive ? 'button' : undefined} tabIndex={interactive ? 0 : undefined} aria-label={interactive ? `Turn the dial to ${d.name}` : undefined} style={interactive ? { cursor: 'pointer' } : undefined} onClick={interactive ? () => turn(d.id) : undefined} onKeyDown={interactive ? (e) => e.key === 'Enter' && turn(d.id) : undefined}>
              <rect x={x - 25} y={y - 15} width={50} height={30} rx={15} fill={on ? '#14213d' : '#ffffff'} fillOpacity={on ? 1 : 0.55} stroke="#14213d" strokeWidth={on ? 0 : 1} />
              <text x={x} y={y + 5.5} textAnchor="middle" fontSize={d.id === 'beep' ? 14 : 16} fontWeight={700} fill={on ? '#ffffff' : '#14213d'}>
                {d.text}
              </text>
            </g>
          );
        })}

        {/* the sockets, and the leads plugged into them */}
        {sockets.map((s) => (
          <g key={s.id}>
            <text x={s.x} y={277} textAnchor="middle" fontSize={14} fontWeight={700} fill="#14213d">
              {s.text}
            </text>
            <circle cx={s.x} cy={300} r={13} fill="#1b2130" stroke={s.id === 'com' ? '#1b2130' : PROBE_RED} strokeWidth={3} />
          </g>
        ))}
        <path d="M200 300 C 200 346, 176 350, 170 370" fill="none" stroke={PROBE_BLACK} strokeWidth={7} strokeLinecap="round" />
        <circle cx={200} cy={300} r={8} fill={PROBE_BLACK} />
        <path d={`M${redX} 300 C ${redX} 346, ${redX + (red === 'a' ? -24 : 24)} 350, ${redX + (red === 'a' ? -30 : 30)} 370`} fill="none" stroke={PROBE_RED} strokeWidth={7} strokeLinecap="round" />
        <circle cx={redX} cy={300} r={8} fill={PROBE_RED} />
        {interactive &&
          (['a', 'v'] as const).map((s) => (
            <circle key={s} cx={s === 'a' ? 138 : 262} cy={296} r={28} fill="transparent" role="button" tabIndex={0} aria-label={`Plug the red lead into the ${s === 'a' ? 'A' : 'V ohm'} socket`} style={{ cursor: 'pointer' }} onClick={() => plug(s)} onKeyDown={(e) => e.key === 'Enter' && plug(s)} />
          ))}
      </svg>
      {config?.status !== false && (
        <p className="mt-1 mb-2 min-h-[3.9rem] text-center text-sm" role="status">
          {note}
        </p>
      )}
    </div>
  );
}

// ---------- Measuring resistance, and hunting a break ----------

const NONSENSE = ['1.26 kΩ', '−0.83 kΩ', 'OL', '2.07 kΩ', '0.41 kΩ'];

function ResistanceTest({ config, interactive, onEvent }: FigureProps) {
  const [powered, setPowered] = useState(config?.powered !== false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!powered) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 700);
    return () => window.clearInterval(id);
  }, [powered]);
  const reads = (config?.reads as string | undefined) ?? '468 Ω';
  const flip = () => {
    setPowered(!powered);
    onEvent?.(powered ? 'ohms-safe' : 'ohms-live');
  };
  const L = 46;
  const R = 312;
  const T = 38;
  const B = 214;
  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 240" className="mx-auto block w-full" role="img" aria-label={`A battery, a switch, a lamp and a resistor in a loop. A meter set to ohms has its probes across the resistor. The switch is ${powered ? 'closed, so the circuit is running' : 'open, so the power is off'}. The meter reads ${powered ? 'nonsense' : reads}.`}>
        <g transform={`translate(${L} ${T}) rotate(90)`}>
          <SymbolShape kind="battery" length={B - T} />
        </g>
        <text x={L + 20} y={(T + B) / 2 - 12} fontSize={15} fontWeight={700} fill={INK}>
          +
        </text>
        <g transform={`translate(${L} ${T})`}>
          <SymbolShape kind="switch" length={133} closed={powered} />
        </g>
        <g transform={`translate(${L + 133} ${T})`}>
          <SymbolShape kind="lamp" length={133} glow={powered ? 0.8 : 0} />
        </g>
        <g transform={`translate(${R} ${T}) rotate(90)`}>
          <SymbolShape kind="resistor" length={B - T} />
        </g>
        <line x1={R} y1={B} x2={L} y2={B} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        <text x={L + 66} y={T + 30} textAnchor="middle" fontSize={13} fill={INK}>
          power switch
        </text>
        <text x={R + 18} y={(T + B) / 2 + 4} fontSize={13} fill={INK}>
          resistor
        </text>

        {/* the meter, with a probe on each end of the resistor */}
        <path d={`M236 112 C 268 112, 276 84, ${R} 84`} fill="none" stroke={PROBE_RED} strokeWidth={4} strokeLinecap="round" />
        <path d={`M236 158 C 268 158, 276 170, ${R} 170`} fill="none" stroke={PROBE_BLACK} strokeWidth={4} strokeLinecap="round" />
        <circle cx={R} cy={84} r={5.5} fill={PROBE_RED} />
        <circle cx={R} cy={170} r={5.5} fill={PROBE_BLACK} />
        <rect x={100} y={90} width={138} height={90} rx={12} fill={CASE} stroke={INK} strokeWidth={1.8} />
        <rect x={110} y={100} width={118} height={38} rx={5} fill={LCD} stroke={INK} strokeWidth={1.2} />
        <text x={220} y={127} textAnchor="end" fontSize={21} fontWeight={700} fill={powered ? '#b3261e' : LCD_INK} style={{ fontVariantNumeric: 'tabular-nums' }}>
          {powered ? NONSENSE[tick % NONSENSE.length] : reads}
        </text>
        <text x={169} y={164} textAnchor="middle" fontSize={13} fontWeight={600} fill="#14213d">
          dial on Ω
        </text>

        {interactive && <circle cx={L + 66} cy={T} r={30} fill="transparent" role="button" tabIndex={0} aria-label={`Power switch, ${powered ? 'on: tap to switch the circuit off' : 'off: tap to switch the circuit on'}`} style={{ cursor: 'pointer' }} onClick={flip} onKeyDown={(e) => e.key === 'Enter' && flip()} />}
      </svg>
      <p className="mt-1 mb-2 min-h-[3.9rem] text-center text-sm" role="status">
        {powered ? (
          <span style={{ color: RED }}>The circuit is running. Its own current is mixed up with the meter's test current, so the reading jumps about and means nothing. A meter can be damaged this way.</span>
        ) : (
          <>
            <strong>Power off.</strong> The only current in the resistor now is the meter's own, so the reading can be trusted: {reads}.
          </>
        )}
      </p>
      {interactive && (
        <div className="mb-2 flex justify-center">
          <button className={`rounded-full border px-4 py-2 text-sm font-medium ${powered ? 'border-mist bg-card' : 'border-ink bg-ink text-on-ink'}`} aria-pressed={!powered} onClick={flip}>
            {powered ? 'Switch the power off' : 'Switch the power back on'}
          </button>
        </div>
      )}
    </div>
  );
}

function BreakHunt({ config, interactive, onEvent }: FigureProps) {
  const count = (config?.points as number | undefined) ?? 5;
  /** The broken wire: 1 is the wire between the first two points. */
  const broken = (config?.broken as number | undefined) ?? 3;
  const start = config?.probes as [number, number] | undefined;
  const [red, setRed] = useState<number | null>(start ? start[0] - 1 : null);
  const [black, setBlack] = useState<number | null>(start ? start[1] - 1 : null);
  const [turn, setTurn] = useState<'red' | 'black'>('red');
  const [found, setFound] = useState(config?.reveal === true);
  /* Not A to D: the answer buttons under a question are badged with those letters. */
  const letters = 'PQRSTUV';
  const x = (i: number) => 44 + (i * 312) / (count - 1);
  const Y = 64;

  const joined = (a: number, b: number) => !(Math.min(a, b) < broken && Math.max(a, b) >= broken);
  const both = red !== null && black !== null;
  const beep = both && joined(red, black);

  const touch = (i: number) => {
    const r = turn === 'red' ? i : red;
    const b = turn === 'black' ? i : black;
    setRed(r);
    setBlack(b);
    setTurn(turn === 'red' ? 'black' : 'red');
    if (r === null || b === null || r === b) return;
    const key = `${Math.min(r, b)}-${Math.max(r, b)}`;
    if (joined(r, b)) onEvent?.('beep', key);
    else {
      onEvent?.('no-beep', key);
      if (Math.abs(r - b) === 1) {
        setFound(true);
        onEvent?.('found');
      }
    }
  };

  let note: ReactNode = 'Tap a point to touch a probe to it: red first, then black.';
  if (both && red === black) note = 'Both probes are on the same point, so of course it beeps. Put them on two different points.';
  else if (both && beep)
    note = (
      <>
        <strong>Beep.</strong> There is an unbroken path from {letters[Math.min(red, black)]} to {letters[Math.max(red, black)]}, so every wire between them is good.
      </>
    );
  else if (both && Math.abs(red - black) === 1)
    note = (
      <>
        <strong>Silence across a single wire.</strong> The break is inside the wire from {letters[Math.min(red, black)]} to {letters[Math.max(red, black)]}. From the outside it looked perfect.
      </>
    );
  else if (both)
    note = (
      <>
        <strong>Silence.</strong> Somewhere between {letters[Math.min(red, black)]} and {letters[Math.max(red, black)]} the path is broken. Narrow it down.
      </>
    );

  const colors = ['#2a9d4b', '#2563eb', '#f77f00', '#8b5cf6', '#2a9d4b', '#2563eb'];
  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 236" className="mx-auto block w-full" role="img" aria-label={`${count} test points in a row, joined by ${count - 1} wires. A meter set to continuity${both ? (beep ? ' is beeping' : ' is silent') : ''}.`}>
        {Array.from({ length: count - 1 }, (_, i) => {
          const a = x(i);
          const b = x(i + 1);
          const shown = found && i + 1 === broken;
          return (
            <g key={i}>
              <path d={`M${a} ${Y} Q ${(a + b) / 2} ${Y + 34} ${b} ${Y}`} fill="none" stroke={colors[i]} strokeWidth={7} strokeLinecap="round" opacity={shown ? 0.45 : 1} />
              {shown && (
                <path d={`M${(a + b) / 2 - 7} ${Y + 10} l14 14 m0 -14 l-14 14`} stroke={RED} strokeWidth={3.5} strokeLinecap="round" />
              )}
            </g>
          );
        })}
        {Array.from({ length: count }, (_, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={Y} r={9} fill="#9aa5b1" stroke={INK} strokeWidth={1.6} />
            <text x={x(i)} y={Y - 22} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
              {letters[i]}
            </text>
          </g>
        ))}

        {/* meter and leads */}
        {red !== null && <path d={`M168 150 C 150 120, ${x(red) - 10} 120, ${x(red) - 4} ${Y + 6}`} fill="none" stroke={PROBE_RED} strokeWidth={4} strokeLinecap="round" />}
        {black !== null && <path d={`M232 150 C 250 120, ${x(black) + 10} 120, ${x(black) + 4} ${Y + 6}`} fill="none" stroke={PROBE_BLACK} strokeWidth={4} strokeLinecap="round" />}
        {red !== null && <circle cx={x(red) - 4} cy={Y + 4} r={6} fill={PROBE_RED} stroke={FACE} strokeWidth={1.2} />}
        {black !== null && <circle cx={x(black) + 4} cy={Y + 4} r={6} fill={PROBE_BLACK} stroke={FACE} strokeWidth={1.2} />}
        {/* drawn after the leads, which may run across it */}
        {found && (
          <text x={(x(broken - 1) + x(broken)) / 2} y={Y + 44} textAnchor="middle" fontSize={13} fontWeight={700} fill={RED} stroke="var(--color-paper)" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">
            broken inside
          </text>
        )}
        <rect x={126} y={146} width={148} height={84} rx={12} fill={CASE} stroke={INK} strokeWidth={1.8} />
        <rect x={136} y={156} width={128} height={38} rx={5} fill={LCD} stroke={INK} strokeWidth={1.2} />
        <text x={200} y={183} textAnchor="middle" fontSize={20} fontWeight={700} fill={LCD_INK}>
          {!both ? '– –' : beep ? '0.2 Ω  •)))' : 'OL'}
        </text>
        <text x={200} y={217} textAnchor="middle" fontSize={13} fontWeight={600} fill="#14213d">
          dial on •)))
        </text>
        {both && beep && (
          <text x={300} y={176} fontSize={16} fontWeight={800} fill="var(--fig-amber-text)">
            BEEP
          </text>
        )}

        {interactive && Array.from({ length: count }, (_, i) => <circle key={i} cx={x(i)} cy={Y} r={24} fill="transparent" role="button" tabIndex={0} aria-label={`Point ${letters[i]}: touch the ${turn} probe here`} style={{ cursor: 'pointer' }} onClick={() => touch(i)} onKeyDown={(e) => e.key === 'Enter' && touch(i)} />)}
      </svg>
      {interactive && (
        <p className="mt-1 mb-2 min-h-[3.9rem] text-center text-sm" role="status">
          {note}
        </p>
      )}
      {interactive && (
        <div className="mb-2 flex items-center justify-center gap-2 text-sm">
          <span className="text-ink-soft">Next tap places:</span>
          <div className="flex overflow-hidden rounded-full border border-mist font-medium" role="radiogroup" aria-label="Which probe to place">
            {(['red', 'black'] as const).map((name) => (
              <button key={name} role="radio" aria-checked={turn === name} className={`px-3.5 py-1.5 ${turn === name ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => setTurn(name)}>
                {name} probe
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * config.mode: 'resistor' (a meter across a resistor in a circuit that can be switched on and off)
 * or 'hunt' (find the broken wire with the continuity beeper).
 * resistor: config.powered (default true), config.reads (what the meter shows with the power off).
 * hunt: config.points, config.broken (which wire), config.probes ([red, black] to start on), config.reveal.
 */
export function OhmsFigure(props: FigureProps) {
  return props.config?.mode === 'hunt' ? <BreakHunt {...props} /> : <ResistanceTest {...props} />;
}

// ---------- Sorting cards into groups ----------

interface Bucket {
  id: string;
  label: string;
  tone?: 'leaf' | 'glow' | 'clay';
}
interface Card {
  id: string;
  text: string;
  bucket: string;
  why: string;
  /** A circuit diagram shown on the card (the settings of a `schematic` figure). */
  figure?: Record<string, unknown>;
}
const TONE: Record<string, string> = { leaf: 'border-leaf bg-leaf-soft', glow: 'border-glow bg-glow-soft', clay: 'border-clay bg-clay-soft' };

/**
 * config.buckets: the groups ({ id, label, tone }).
 * config.items: the cards ({ id, text, bucket, why, figure }). A card's `figure` is a circuit diagram drawn on it.
 * The learner takes one card at a time and picks its group; the reason is shown either way.
 * config.summary: true shows every card already in its group (for explanations).
 */
export function SortFigure({ config, interactive, onEvent }: FigureProps) {
  const buckets = (config?.buckets as Bucket[] | undefined) ?? [];
  const items = (config?.items as Card[] | undefined) ?? [];
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const done = index >= items.length;
  const card = items[index];
  const tone = (id: string) => TONE[buckets.find((b) => b.id === id)?.tone ?? 'leaf'];
  const nameOf = (id: string) => buckets.find((b) => b.id === id)?.label ?? id;

  if (!interactive || done || config?.summary === true)
    return (
      <div className="mx-auto mb-3 grid w-full max-w-md gap-2">
        {done && (
          <p className="m-0 text-center text-sm" role="status">
            All sorted: {score} of {items.length} right first time. Here is the whole picture.
          </p>
        )}
        {buckets.map((b) => (
          <div key={b.id} className={`rounded-2xl border px-3 py-2 ${TONE[b.tone ?? 'leaf']}`}>
            <p className="m-0 text-sm font-bold">{b.label}</p>
            <ul className="m-0 list-disc pl-5 text-sm">
              {items
                .filter((i) => i.bucket === b.id)
                .map((i) => (
                  <li key={i.id}>{i.text}</li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    );

  const choose = (id: string) => {
    if (picked) return;
    setPicked(id);
    if (id === card.bucket) setScore(score + 1);
    onEvent?.('sorted', card.id);
  };
  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <p className="mt-0 mb-1 text-center text-sm text-ink-soft">
        Card {index + 1} of {items.length}
      </p>
      <div className="rounded-2xl border border-mist bg-card px-4 py-4 text-center text-[1.05rem] font-medium">
        {card.figure && <SchematicFigure key={card.id} config={card.figure} interactive={false} />}
        {card.text}
      </div>
      <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }}>
        {buckets.map((b) => (
          <button key={b.id} disabled={picked !== null} aria-pressed={picked === b.id} className={`rounded-2xl border px-2 py-2.5 text-sm font-semibold ${picked === null ? 'border-mist bg-card' : b.id === card.bucket ? TONE[b.tone ?? 'leaf'] : picked === b.id ? 'border-mist bg-card line-through opacity-60' : 'border-mist bg-card opacity-50'}`} onClick={() => choose(b.id)}>
            {b.label}
          </button>
        ))}
      </div>
      {picked && (
        <div className={`mt-2 rounded-2xl border px-3 py-2 text-sm ${tone(card.bucket)}`} role="status">
          <p className="m-0">
            <strong>{picked === card.bucket ? 'Right' : 'Not quite'}: {nameOf(card.bucket).toLowerCase()}.</strong> {card.why}
          </p>
          <div className="mt-2 flex justify-center">
            <button
              className="rounded-full border border-ink bg-ink px-4 py-1.5 text-sm font-medium text-on-ink"
              onClick={() => {
                setIndex(index + 1);
                setPicked(null);
              }}
            >
              {index + 1 < items.length ? 'Next card' : 'See them all'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
