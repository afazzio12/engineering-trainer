/**
 * The breadboard: a top view with its hidden metal strips, parts plugged
 * into it, and a mode where the learner plugs the parts in.
 * What is joined to what is worked out in sim/breadboard.ts.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { COLOR_HEX, bandsFor } from '../sim/bands';
import { LEFT, RAILS, RIGHT, analyzeBoard, holesOf, netOf, parseHole, type BoardPart, type Verdict } from '../sim/breadboard';
import type { SceneEvent } from './LoopScene';

const INK = 'var(--fig-ink)';
const ON_INK = 'var(--fig-on-ink)';
const RED = 'var(--fig-red)';
const BLUE = 'var(--fig-blue)';
const AMBER = '#f59e0b';
const METAL = '#9aa5b1';

type Config = Record<string, unknown> | undefined;
interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

const X: Record<string, number> = { 'L+': 30, 'L-': 52, a: 96, b: 118, c: 140, d: 162, e: 184, f: 228, g: 250, h: 272, i: 294, j: 316, 'R+': 360, 'R-': 382 };
const COLUMNS = ['L+', 'L-', ...LEFT, ...RIGHT, 'R+', 'R-'];
const PITCH = 24;
const WIDTH = 412;

const LEG_NAMES: Record<BoardPart['kind'], [string, string]> = { resistor: ['one end', 'other end'], led: ['long leg (+)', 'short leg (−)'], wire: ['one end', 'other end'] };
const PART_NAMES: Record<BoardPart['kind'], string> = { resistor: 'resistor', led: 'LED', wire: 'wire' };

/** Which strip a hole is on, in words. */
function stripName(net: string): string {
  if (RAILS.includes(net)) return `the ${net[1] === '+' ? '+' : '−'} rail on the ${net[0] === 'L' ? 'left' : 'right'}`;
  return `row ${net.slice(1)}, holes ${net[0] === 'A' ? 'a to e' : 'f to j'}`;
}

/**
 * config.rows: how many rows to draw (default 10).
 * config.battery: true plugs a 9 V battery into the left-hand rails.
 * config.xray: true shows the metal strips underneath; 'toggle' gives the learner a button for it.
 * config.tap: true lets the learner tap a hole to light up everything joined to it.
 * config.marks: lettered holes, for questions.
 * config.highlight: holes whose strips are lit from the start.
 * config.parts: resistors, LEDs and wires, each with the two holes its legs are in.
 * config.build: ids of the parts the learner plugs in (they start unplugged).
 * config.status: say under the picture what the circuit does.
 * config.expect: what the lesson says the circuit as drawn does (checked by the tests).
 */
export function BreadboardFigure({ config, interactive, onEvent }: FigureProps) {
  const rows = (config?.rows as number | undefined) ?? 10;
  const volts = config?.battery === true ? 9 : typeof config?.battery === 'number' ? config.battery : null;
  const given = useMemo(() => (config?.parts as BoardPart[] | undefined) ?? [], [config]);
  const buildIds = useMemo(() => (interactive ? ((config?.build as string[] | undefined) ?? []) : []), [config, interactive]);
  const building = buildIds.length > 0;
  const tapping = interactive && config?.tap === true && !building;
  const marks = (config?.marks as { hole: string; text: string }[] | undefined) ?? [];

  const legs = useMemo(() => buildIds.flatMap((id) => (['from', 'to'] as const).map((end) => ({ id, end, key: `${id}.${end}` }))), [buildIds]);
  const [where, setWhere] = useState<Record<string, string>>({});
  const [next, setNext] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [xray, setXray] = useState(config?.xray === true);
  const [taken, setTaken] = useState<string | null>(null);

  const parts: BoardPart[] = given.map((p) => (buildIds.includes(p.id) ? { ...p, from: where[`${p.id}.from`], to: where[`${p.id}.to`] } : p));
  const state = analyzeBoard(parts, volts);
  const allPlaced = legs.every((l) => where[l.key] !== undefined);

  const top = volts !== null ? 98 : 42;
  const y = (row: number) => top + (row - 1) * PITCH;
  const bottom = y(rows);
  const at = (hole: string) => {
    const h = parseHole(hole) as { column: string; row: number };
    return { x: X[h.column], y: y(h.row) };
  };
  const height = bottom + 24;

  const occupied = new Set<string>(volts !== null ? ['L+1', 'L-1'] : []);
  for (const p of parts) for (const h of [p.from, p.to]) if (h) occupied.add(h);

  const lit = new Set<string>((config?.highlight as string[] | undefined)?.map(netOf) ?? []);
  if (selected) lit.add(selected);

  const tapHole = (hole: string) => {
    if (building) {
      const leg = legs[next];
      if (!leg) return;
      if (occupied.has(hole) && where[leg.key] !== hole) {
        setTaken(hole);
        return;
      }
      setTaken(null);
      const now = { ...where, [leg.key]: hole };
      setWhere(now);
      onEvent?.('placed', leg.key);
      // Move on to the next leg that still needs a hole.
      const order = legs.map((_, i) => (next + 1 + i) % legs.length);
      const waiting = order.find((i) => now[legs[i].key] === undefined);
      if (waiting !== undefined) setNext(waiting);
      const after = analyzeBoard(given.map((p) => (buildIds.includes(p.id) ? { ...p, from: now[`${p.id}.from`], to: now[`${p.id}.to`] } : p)), volts);
      if (after.verdict !== 'open') onEvent?.(`board-${after.verdict}`);
      return;
    }
    if (tapping) {
      const net = netOf(hole);
      setSelected(net);
      onEvent?.('hole', net);
      onEvent?.(RAILS.includes(net) ? 'hole-rail' : 'hole-row', net);
    }
  };

  // ---------- What to say underneath ----------
  const partOf = (id?: string) => parts.find((p) => p.id === id);
  const milliamps = (id?: string) => Math.round((state.amps[id ?? ''] ?? 0) * 1000);
  const verdictText: Record<Verdict, ReactNode> = {
    short: <span style={{ color: RED }}>Short circuit: the + rail is joined straight to the − rail. A real battery would get hot. Move a wire.</span>,
    'same-row': (
      <>
        Both legs of the {PART_NAMES[partOf(state.part)?.kind ?? 'resistor']} are on <strong>the same strip</strong>, so they are joined to each other. Current goes round the part, not through it. Move one leg to another row.
      </>
    ),
    over: (
      <span style={{ color: RED }}>
        The LED lights, but nothing is holding the current back: about {milliamps(state.part)} mA, when it is built for 20. It would burn out. The path must go through the resistor.
      </span>
    ),
    lit: (
      <>
        <strong>The LED is lit.</strong> About {milliamps(state.part)} mA flows round the loop.
      </>
    ),
    backward: (
      <>
        The loop is complete, but <strong>the LED is in backward</strong>. Its long leg must be on the side nearer the + rail.
      </>
    ),
    open: 'No complete loop yet. Start at the + rail and follow the path, strip by strip. Where does it stop?',
  };
  let note: ReactNode = null;
  if (building) {
    if (taken) note = `Hole ${taken} already has something in it. Any other hole on the same strip is joined to it.`;
    else if (!allPlaced && state.verdict === 'open') {
      const leg = legs[next];
      const part = partOf(leg.id);
      note = (
        <>
          Tap a hole for the {part?.label ?? PART_NAMES[part?.kind ?? 'wire']}: <strong>{LEG_NAMES[part?.kind ?? 'wire'][leg.end === 'from' ? 0 : 1]}</strong>.
        </>
      );
    } else note = verdictText[state.verdict];
  } else if (tapping) {
    note = selected ? (
      <>
        You tapped {stripName(selected)}. {RAILS.includes(selected) ? 'Every hole in this column is joined, top to bottom.' : 'These five holes are joined underneath. Nothing else is.'}
      </>
    ) : (
      'Tap any hole to light up the ones joined to it.'
    );
  } else if (config?.status === true) note = verdictText[state.verdict];

  // ---------- Drawing ----------
  const strip = (net: string, fill: string, opacity: number) => {
    if (RAILS.includes(net)) return <rect key={net} x={X[net] - 7.5} y={top - 9} width={15} height={bottom - top + 18} rx={7.5} fill={fill} opacity={opacity} />;
    const cols = net[0] === 'A' ? LEFT : RIGHT;
    return <rect key={net} x={X[cols[0]] - 9} y={y(Number(net.slice(1))) - 7.5} width={X[cols[4]] - X[cols[0]] + 18} height={15} rx={7.5} fill={fill} opacity={opacity} />;
  };
  const allNets = [...RAILS, ...Array.from({ length: rows }, (_, i) => [`A${i + 1}`, `B${i + 1}`]).flat()];
  const litHoles = new Set([...lit].flatMap((net) => holesOf(net, rows)));

  const drawPart = (p: BoardPart) => {
    if (!p.from || !p.to) {
      const only = p.from ?? p.to;
      if (!only) return null;
      const q = at(only);
      return <circle key={p.id} cx={q.x} cy={q.y} r={7.5} fill="none" stroke={AMBER} strokeWidth={3} />;
    }
    const a = at(p.from);
    const b = at(p.to);
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    if (p.kind === 'wire') {
      const color = p.color ?? '#2a9d4b';
      return (
        <g key={p.id}>
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={5} strokeLinecap="round" />
          <circle cx={a.x} cy={a.y} r={3} fill={ON_INK} opacity={0.7} />
          <circle cx={b.x} cy={b.y} r={3} fill={ON_INK} opacity={0.7} />
        </g>
      );
    }
    const ends = (
      <>
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={METAL} strokeWidth={2.8} strokeLinecap="round" />
        <circle cx={a.x} cy={a.y} r={3.4} fill={METAL} stroke={INK} strokeWidth={0.8} />
        <circle cx={b.x} cy={b.y} r={3.4} fill={METAL} stroke={INK} strokeWidth={0.8} />
      </>
    );
    if (p.kind === 'resistor') {
      const bands = [...(bandsFor(p.ohms ?? 470) ?? ['yellow', 'violet', 'brown']), 'gold'];
      return (
        <g key={p.id}>
          {ends}
          <g transform={`translate(${mid.x} ${mid.y}) rotate(${angle})`}>
            <rect x={-16} y={-7} width={32} height={14} rx={5.5} fill="#e9d8b4" stroke={INK} strokeWidth={1.2} />
            {bands.map((c, i) => (
              <rect key={i} x={[-11, -6, -1, 7.5][i]} y={-6.4} width={3.4} height={12.8} fill={COLOR_HEX[c]} />
            ))}
          </g>
        </g>
      );
    }
    const glowing = state.lit.includes(p.id);
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const sign = { x: a.x + ((a.x - b.x) / length) * 2 + 11, y: a.y + ((a.y - b.y) / length) * 2 - 7 };
    return (
      <g key={p.id}>
        {ends}
        {glowing && <circle cx={mid.x} cy={mid.y} r={20} fill="#ff5a47" opacity={0.35} />}
        <circle cx={mid.x} cy={mid.y} r={10.5} fill={glowing ? '#ff5a47' : '#b0584c'} stroke={INK} strokeWidth={1.2} />
        <circle cx={mid.x - 3} cy={mid.y - 3} r={3} fill="#ffffff" opacity={glowing ? 0.7 : 0.3} />
        <text x={sign.x} y={sign.y} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--fig-amber-text)">
          +
        </text>
      </g>
    );
  };

  const label = `A breadboard with ${rows} rows${volts !== null ? `, a ${volts} volt battery on its left-hand rails` : ''}${parts.filter((p) => p.from && p.to).length > 0 ? `, and ${parts.filter((p) => p.from && p.to).map((p) => `a ${PART_NAMES[p.kind]} from ${p.from} to ${p.to}`).join(', ')}` : ''}.`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox={`0 0 ${WIDTH} ${height}`} className="mx-auto block w-full" role="img" aria-label={label}>
        <rect x={8} y={top - 34} width={WIDTH - 16} height={bottom - top + 52} rx={10} fill="var(--fig-part)" stroke={INK} strokeWidth={1.5} />
        <rect x={200} y={top - 12} width={12} height={bottom - top + 24} rx={3} fill="var(--fig-part-tan)" />
        {/* the printed guide lines beside the rails */}
        {[
          [19, RED],
          [63, BLUE],
          [349, RED],
          [393, BLUE],
        ].map(([x, color]) => (
          <line key={x} x1={x} y1={top - 8} x2={x} y2={bottom + 8} stroke={color as string} strokeWidth={1.6} opacity={0.75} />
        ))}
        {COLUMNS.map((c) => (
          <text key={c} x={X[c]} y={top - 15} textAnchor="middle" fontSize={RAILS.includes(c) ? 15 : 12.5} fontWeight={RAILS.includes(c) ? 700 : 500} fill={c[1] === '+' ? RED : c[1] === '-' ? BLUE : INK} opacity={RAILS.includes(c) ? 1 : 0.75}>
            {c[1] === '+' ? '+' : c[1] === '-' ? '−' : c}
          </text>
        ))}
        {Array.from({ length: rows }, (_, i) => (
          <g key={i} fontSize={11.5} fill={INK} opacity={0.7} textAnchor="middle">
            <text x={74} y={y(i + 1) + 4}>
              {i + 1}
            </text>
            <text x={338} y={y(i + 1) + 4}>
              {i + 1}
            </text>
          </g>
        ))}

        {xray && allNets.map((net) => strip(net, METAL, 0.6))}
        {[...lit].map((net) => strip(net, AMBER, 0.85))}

        {Array.from({ length: rows }, (_, i) => COLUMNS.map((c) => <circle key={`${c}${i + 1}`} cx={X[c]} cy={y(i + 1)} r={litHoles.has(`${c}${i + 1}`) ? 4.8 : 4.2} fill={INK} opacity={0.85} />))}

        {volts !== null && (
          <g>
            <path d={`M134 22 C 70 22, 30 40, 30 ${top}`} fill="none" stroke="#d62828" strokeWidth={4} strokeLinecap="round" />
            <path d={`M134 40 C 90 40, 52 52, 52 ${top}`} fill="none" stroke="var(--fig-probe-black)" strokeWidth={4} strokeLinecap="round" />
            <rect x={132} y={8} width={104} height={46} rx={7} fill="var(--fig-battery)" stroke="var(--fig-battery-edge)" strokeWidth={1.5} />
            <text x={186} y={37} textAnchor="middle" fontSize={15} fontWeight={700} fill="#ffffff">
              {volts} V battery
            </text>
            <text x={122} y={17} textAnchor="middle" fontSize={14} fontWeight={700} fill={RED}>
              +
            </text>
            <text x={122} y={58} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
              −
            </text>
          </g>
        )}

        {/* the battery's leads run over the left-hand rail signs, so print those again on top */}
        {volts !== null &&
          ['L+', 'L-'].map((c) => (
            <g key={c}>
              <circle cx={X[c]} cy={top - 20} r={8.5} fill="var(--fig-part)" />
              <text x={X[c]} y={top - 15} textAnchor="middle" fontSize={15} fontWeight={700} fill={c[1] === '+' ? RED : BLUE}>
                {c[1] === '+' ? '+' : '−'}
              </text>
            </g>
          ))}

        {parts.map(drawPart)}

        {marks.map((m) => {
          const q = at(m.hole);
          return (
            <g key={m.text}>
              <circle cx={q.x} cy={q.y} r={10} fill={INK} stroke={ON_INK} strokeWidth={1.2} />
              <text x={q.x} y={q.y + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={ON_INK}>
                {m.text}
              </text>
            </g>
          );
        })}

        {(building || tapping) &&
          Array.from({ length: rows }, (_, i) =>
            COLUMNS.map((c) => {
              const hole = `${c}${i + 1}`;
              return <rect key={hole} x={X[c] - 11} y={y(i + 1) - 12} width={22} height={24} fill="transparent" role="button" tabIndex={0} aria-label={`Hole ${hole}`} style={{ cursor: 'pointer' }} onClick={() => tapHole(hole)} onKeyDown={(e) => e.key === 'Enter' && tapHole(hole)} />;
            }),
          )}
      </svg>

      {note && (
        <p className="mt-1 mb-2 min-h-[2.6rem] text-center text-sm" role="status">
          {note}
        </p>
      )}

      {interactive && (building || config?.xray === 'toggle') && (
        <div className="mb-2 flex flex-col items-center gap-2">
          {building &&
            buildIds.map((id) => {
              const part = partOf(id);
              if (!part) return null;
              return (
                <div key={id} className="flex flex-wrap items-center justify-center gap-1.5 text-sm">
                  <span className="text-ink-soft">{part.label ?? PART_NAMES[part.kind]}:</span>
                  {(['from', 'to'] as const).map((end, i) => {
                    const index = legs.findIndex((l) => l.id === id && l.end === end);
                    const hole = where[`${id}.${end}`];
                    return (
                      <button key={end} className={`rounded-full border px-3 py-1.5 font-medium ${next === index ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card'}`} aria-pressed={next === index} onClick={() => { setNext(index); setTaken(null); }}>
                        {LEG_NAMES[part.kind][i]}
                        {hole ? ` · ${hole}` : ''}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          <div className="flex flex-wrap justify-center gap-2">
            {config?.xray === 'toggle' && (
              <button
                className={`rounded-full border px-4 py-2 text-sm font-medium ${xray ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card'}`}
                aria-pressed={xray}
                onClick={() => {
                  setXray(!xray);
                  onEvent?.(xray ? 'xray-off' : 'xray-on');
                }}
              >
                {xray ? 'Hide the metal strips' : 'X-ray: show the metal strips'}
              </button>
            )}
            {building && Object.keys(where).length > 0 && (
              <button
                className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium"
                onClick={() => {
                  setWhere({});
                  setNext(0);
                  setTaken(null);
                }}
              >
                Pull everything out
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
