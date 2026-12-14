/**
 * Circuit diagrams: the symbols, and whole schematics drawn on a grid.
 * What is joined to what is worked out in sim/schematic.ts.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { analyze, drawingsOf, type SchematicKind, type SchematicPart, type SchematicSpec } from '../sim/schematic';
import type { SceneEvent } from './LoopScene';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const ON_INK = 'var(--fig-on-ink)';
const RED = 'var(--fig-red)';
const AMBER = '#f59e0b';

type Config = Record<string, unknown> | undefined;
interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

/** One grid square, in drawing units. */
const U = 56;
const PAD_X = 42;
const PAD_Y = 34;
/** How much of a part's length its symbol takes up; the rest is plain lead. */
const BODY = 40;

// ---------- The symbols ----------

/**
 * One symbol, drawn along a horizontal line from 0 to `length`.
 * `k` thickens the lines for small drawings.
 */
/** A part's label for a spoken name, unless the label only repeats what kind of part it is. */
function nameIfOwn(p: { label?: string; id: string }, kind: string): string {
  const name = p.label ?? p.id;
  return name.toLowerCase() === kind ? '' : ` ${name}`;
}

export function SymbolShape({ kind, length, closed = false, glow = 0, k = 1 }: { kind: SchematicKind; length: number; closed?: boolean; glow?: number; k?: number }) {
  const c = length / 2;
  const sw = 2.5 * k;
  const line = (x1: number, y1: number, x2: number, y2: number, width = sw) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={width} strokeLinecap="round" />;
  const leads = (gap: number) => (
    <>
      {line(0, 0, c - gap, 0)}
      {line(c + gap, 0, length, 0)}
    </>
  );
  if (kind === 'battery')
    return (
      <>
        {leads(5)}
        <line x1={c - 5} y1={-15} x2={c - 5} y2={15} stroke={INK} strokeWidth={sw} />
        <line x1={c + 5} y1={-8} x2={c + 5} y2={8} stroke={INK} strokeWidth={sw * 2.2} />
      </>
    );
  if (kind === 'resistor')
    return (
      <>
        {leads(20)}
        <path d={`M${c - 20} 0 L${c - 16} -8 L${c - 8} 8 L${c} -8 L${c + 8} 8 L${c + 16} -8 L${c + 20} 0`} fill="none" stroke={INK} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" />
      </>
    );
  if (kind === 'lamp')
    return (
      <>
        {leads(13)}
        {glow > 0 && <circle cx={c} cy={0} r={24} fill={AMBER} opacity={0.3 * glow} />}
        <circle cx={c} cy={0} r={13} fill={glow > 0 ? AMBER : FACE} fillOpacity={glow > 0 ? 0.45 + 0.55 * glow : 1} stroke={INK} strokeWidth={sw} />
        {line(c - 9, -9, c + 9, 9, sw * 0.8)}
        {line(c - 9, 9, c + 9, -9, sw * 0.8)}
      </>
    );
  if (kind === 'led')
    return (
      <>
        {leads(9)}
        {glow > 0 && <circle cx={c} cy={0} r={24} fill={AMBER} opacity={0.3 * glow} />}
        <path d={`M${c - 9} -11 L${c - 9} 11 L${c + 9} 0 Z`} fill={glow > 0 ? AMBER : FACE} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
        {line(c + 9, -11, c + 9, 11)}
        {/* two little arrows: light leaving */}
        <path d={`M${c - 1} -15 l7 -8 m0 0 l-1 5 m1 -5 l-5 1 M${c + 8} -15 l7 -8 m0 0 l-1 5 m1 -5 l-5 1`} fill="none" stroke={INK} strokeWidth={sw * 0.65} strokeLinecap="round" />
      </>
    );
  if (kind === 'switch')
    return (
      <>
        {leads(14)}
        {closed ? line(c - 14, 0, c + 14, 0) : line(c - 14, 0, c + 11, -14)}
        <circle cx={c - 14} cy={0} r={3.4 * k} fill={FACE} stroke={INK} strokeWidth={sw * 0.8} />
        <circle cx={c + 14} cy={0} r={3.4 * k} fill={FACE} stroke={INK} strokeWidth={sw * 0.8} />
      </>
    );
  if (kind === 'button') {
    const bar = closed ? -5 : -13;
    return (
      <>
        {leads(12)}
        {line(c - 16, bar, c + 16, bar)}
        {line(c, bar, c, bar - 9)}
        {line(c - 5, bar - 9, c + 5, bar - 9)}
        <circle cx={c - 12} cy={0} r={3.4 * k} fill={FACE} stroke={INK} strokeWidth={sw * 0.8} />
        <circle cx={c + 12} cy={0} r={3.4 * k} fill={FACE} stroke={INK} strokeWidth={sw * 0.8} />
      </>
    );
  }
  if (kind === 'meter')
    return (
      <>
        {leads(13)}
        <circle cx={c} cy={0} r={13} fill={FACE} stroke={INK} strokeWidth={sw} />
      </>
    );
  // ground: a short stub and three shrinking lines, hanging from the left end
  return (
    <>
      {line(c, -14, c, 0)}
      {line(c - 14, 0, c + 14, 0)}
      {line(c - 9, 7, c + 9, 7)}
      {line(c - 4, 14, c + 4, 14)}
    </>
  );
}

// ---------- A whole schematic ----------

interface DrawingProps {
  spec: SchematicSpec;
  closed: Record<string, boolean>;
  selected: number | null;
  /** Called with a net number when the learner taps a wire. */
  onNet?: (net: number) => void;
  /** Called when the learner taps a switch or a push-button. */
  onPart?: (part: SchematicPart) => void;
  dense?: boolean;
  /** Draw every lamp dark, so a picture doesn't answer the question printed under it. */
  unlit?: boolean;
  label: string;
}

function Drawing({ spec, closed, selected, onNet, onPart, dense = false, unlit = false, label }: DrawingProps) {
  const result = useMemo(() => analyze(spec, closed), [spec, closed]);
  const k = dense ? 1.35 : 1;
  const sw = 2.5 * k;
  const px = (x: number) => PAD_X + x * U;
  const py = (y: number) => PAD_Y + y * U;
  const width = spec.cols * U + PAD_X * 2;
  const height = spec.rows * U + PAD_Y * 2;
  const font = 13 * (dense ? 1.3 : 1);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto block w-full" style={{ maxWidth: dense ? undefined : width * 1.05 }} role="img" aria-label={label}>
      {/* highlight under the wires of the chosen net */}
      {selected !== null && spec.wires.map(([x1, y1, x2, y2], i) => result.wireNets[i] === selected && <line key={`h${i}`} x1={px(x1)} y1={py(y1)} x2={px(x2)} y2={py(y2)} stroke={AMBER} strokeWidth={sw * 4.2} strokeLinecap="round" opacity={0.75} />)}
      {selected !== null &&
        spec.parts.map((p) => {
          if (p.kind === 'ground') return null;
          const [x1, y1, x2, y2] = p.at;
          const length = Math.hypot(px(x2) - px(x1), py(y2) - py(y1));
          const lead = (length - BODY) / 2;
          const ux = (px(x2) - px(x1)) / length;
          const uy = (py(y2) - py(y1)) / length;
          return (
            <g key={`hp${p.id}`} stroke={AMBER} strokeWidth={sw * 4.2} strokeLinecap="round" opacity={0.75}>
              {result.netAt(x1, y1) === selected && <line x1={px(x1)} y1={py(y1)} x2={px(x1) + ux * lead} y2={py(y1) + uy * lead} />}
              {result.netAt(x2, y2) === selected && <line x1={px(x2)} y1={py(y2)} x2={px(x2) - ux * lead} y2={py(y2) - uy * lead} />}
            </g>
          );
        })}

      {spec.wires.map(([x1, y1, x2, y2], i) => (
        <g key={`w${i}`}>
          <line x1={px(x1)} y1={py(y1)} x2={px(x2)} y2={py(y2)} stroke={INK} strokeWidth={sw} strokeLinecap="round" />
          {onNet && (
            <line
              x1={px(x1)}
              y1={py(y1)}
              x2={px(x2)}
              y2={py(y2)}
              stroke="transparent"
              strokeWidth={24}
              role="button"
              tabIndex={0}
              aria-label={`Wire ${i + 1}: tap to light up everything joined to it`}
              style={{ cursor: 'pointer' }}
              onClick={() => onNet(result.wireNets[i])}
              onKeyDown={(e) => e.key === 'Enter' && onNet(result.wireNets[i])}
            />
          )}
        </g>
      ))}
      {(spec.dots ?? []).map(([x, y]) => (
        <circle key={`d${x},${y}`} cx={px(x)} cy={py(y)} r={4.6 * k} fill={INK} />
      ))}

      {spec.parts.map((p) => {
        const [x1, y1, x2, y2] = p.at;
        if (p.kind === 'ground')
          return (
            <g key={p.id} transform={`translate(${px(x1) - 20} ${py(y1) + 14})`}>
              <SymbolShape kind="ground" length={40} k={k} />
            </g>
          );
        const ax = px(x1);
        const ay = py(y1);
        const length = Math.hypot(px(x2) - ax, py(y2) - ay);
        const angle = Math.atan2(py(y2) - ay, px(x2) - ax);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        /** A point given along and across the part, as a place on the page. */
        const at = (along: number, across: number) => ({ x: ax + along * cos - across * sin, y: ay + along * sin + across * cos });
        const isClosed = closed[p.id] ?? p.closed ?? false;
        const tappable = onPart && (p.kind === 'switch' || p.kind === 'button');
        // The label goes on whichever side of the part faces the middle of the drawing, unless the lesson flips it.
        const reach = p.kind === 'lamp' || p.kind === 'meter' || p.kind === 'led' ? 30 : 26;
        const far = (q: { x: number; y: number }) => Math.hypot(q.x - width / 2, q.y - height / 2);
        const inner = far(at(length / 2, reach)) <= far(at(length / 2, -reach)) ? 1 : -1;
        const spot = at(length / 2, (p.flip ? -inner : inner) * reach);
        const upright = Math.abs(cos) < 0.5;
        const text = p.kind === 'meter' ? `${result.amps[p.id].toFixed(2)} A` : p.label;
        const plus = at(length / 2 - 16, -16);
        const middle = at(length / 2, 0);
        return (
          <g key={p.id}>
            <g transform={`translate(${ax} ${ay}) rotate(${(angle * 180) / Math.PI})`}>
              <SymbolShape kind={p.kind} length={length} closed={isClosed} glow={unlit ? 0 : (result.glow[p.id] ?? 0)} k={k} />
            </g>
            {p.kind === 'battery' && (
              <text x={plus.x} y={plus.y + 5} textAnchor="middle" fontSize={font * 1.15} fontWeight={700} fill={INK}>
                +
              </text>
            )}
            {p.kind === 'meter' && (
              <text x={middle.x} y={middle.y + 5} textAnchor="middle" fontSize={font} fontWeight={700} fill={INK}>
                A
              </text>
            )}
            {text && (
              <text x={spot.x} y={spot.y + (upright ? 4 : spot.y > middle.y ? 9 : 0)} textAnchor={upright ? (spot.x > middle.x ? 'start' : 'end') : 'middle'} fontSize={font} fontWeight={p.kind === 'meter' ? 700 : 500} fill={INK}>
                {text}
              </text>
            )}
            {tappable && (
              <circle
                cx={middle.x}
                cy={middle.y}
                r={26}
                fill="transparent"
                role="button"
                tabIndex={0}
                aria-label={p.kind === 'button' ? `Push-button${nameIfOwn(p, 'button')}: tap to press it` : `Switch${nameIfOwn(p, 'switch')}, ${isClosed ? 'closed' : 'open'}: tap to ${isClosed ? 'open' : 'close'} it`}
                style={{ cursor: 'pointer' }}
                onClick={() => onPart(p)}
                onKeyDown={(e) => e.key === 'Enter' && onPart(p)}
              />
            )}
          </g>
        );
      })}

      {(spec.tags ?? []).map((t) => {
        const x = px(t.at[0]) + (t.dx ?? -15);
        const y = py(t.at[1]) + (t.dy ?? -15);
        return (
          <g key={t.text}>
            <circle cx={px(t.at[0])} cy={py(t.at[1])} r={3.2 * k} fill={INK} />
            <circle cx={x} cy={y} r={10.5 * k} fill={INK} />
            <text x={x} y={y + 4.5 * k} textAnchor="middle" fontSize={font} fontWeight={700} fill={ON_INK}>
              {t.text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const NAMES: Record<SchematicKind, string> = { battery: 'battery', resistor: 'resistor', lamp: 'lamp', switch: 'switch', button: 'push-button', led: 'LED', ground: 'ground', meter: 'ammeter' };

/** A sentence describing a drawing, for screen readers. */
function describe(spec: SchematicSpec): string {
  const parts = spec.parts.map((p) => (p.label ? `${NAMES[p.kind]} ${p.label}` : NAMES[p.kind]));
  if (parts.length === 0) return `${spec.label ? `${spec.label}: ` : ''}Wires on a circuit diagram${spec.dots?.length ? ', some joined with a dot' : ''}.`;
  return `${spec.label ? `${spec.label}: a` : 'A'} circuit diagram with ${parts.join(', ')}.`;
}

/**
 * config: one drawing (cols, rows, wires, dots, parts, tags), or `drawings`: a list of them.
 * config.view: 'tabs' shows one drawing at a time with buttons to switch; 'all' shows them side by side.
 * config.tap: 'nodes' lets the learner tap a wire to light up everything joined to it.
 * config.showVolts: say what voltage the tapped wire is at.
 * config.status: list which lamps are lit under the drawing.
 * config.expectLit: the lamps the lesson says are lit at the start (checked by the tests).
 * config.unlit: draw every lamp dark, for a question that asks which lamps are lit.
 */
export function SchematicFigure({ config, interactive, onEvent }: FigureProps) {
  const drawings = useMemo<SchematicSpec[]>(() => drawingsOf(config), [config]);
  const view = (config?.view as string | undefined) ?? (drawings.length > 1 ? 'all' : 'one');
  const tapNodes = interactive && config?.tap === 'nodes';
  const unlit = config?.unlit === true;
  const [shown, setShown] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const spec = drawings[view === 'tabs' ? shown : 0];
  const result = useMemo(() => analyze(spec, closed), [spec, closed]);

  /** Tell the lesson which lamps are lit with the switches set this way. */
  const report = (next: Record<string, boolean>) => {
    const { glow } = analyze(spec, next);
    for (const id of Object.keys(glow)) onEvent?.(glow[id] > 0 ? `lit-${id}` : `dark-${id}`);
  };
  const pressPart = (p: SchematicPart) => {
    if (p.kind === 'button') {
      const down = { ...closed, [p.id]: true };
      setClosed(down);
      onEvent?.(`button-${p.id}`);
      report(down);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setClosed((now) => ({ ...now, [p.id]: false })), 1500);
      return;
    }
    const now = !(closed[p.id] ?? p.closed ?? false);
    const next = { ...closed, [p.id]: now };
    setClosed(next);
    onEvent?.(`switch-${p.id}-${now ? 'closed' : 'open'}`);
    report(next);
  };
  const pickNet = (net: number) => {
    setSelected(net);
    onEvent?.('node', String(net));
    for (const t of spec.tags ?? []) if (result.netAt(t.at[0], t.at[1]) === net) onEvent?.(`node-${t.text}`);
  };

  const lamps = spec.parts.filter((p) => p.kind === 'lamp' || p.kind === 'led');
  let note: ReactNode = null;
  if (result.short) note = <span style={{ color: RED }}>Short circuit: the battery's + end is joined straight to its − end.</span>;
  else if (tapNodes && selected !== null)
    note = (
      <>
        Everything lit up is joined by plain wire, so the circuit treats it as <strong>one point</strong>.{config?.showVolts === true && <> All of it is at {Number(result.volts[selected].toFixed(1))} V.</>}
      </>
    );
  else if (tapNodes) note = 'Tap any wire to light up everything joined to it.';
  else if (config?.status === true && lamps.length > 0) note = lamps.map((p) => `${p.label ?? 'Lamp'}: ${result.glow[p.id] > 0 ? 'lit' : 'dark'}`).join(' · ');

  if (view === 'all')
    return (
      <div className={`mx-auto mb-3 grid w-full max-w-md gap-2 ${drawings.length > 1 ? 'grid-cols-2' : ''}`}>
        {drawings.map((d, i) => (
          <div key={i} className="rounded-2xl border border-mist bg-card px-1 pt-1.5 pb-1">
            {d.label && <p className="m-0 text-center text-sm font-semibold">{d.label}</p>}
            <Drawing spec={d} closed={closed} selected={null} dense unlit={unlit} label={describe(d)} />
          </div>
        ))}
      </div>
    );

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {view === 'tabs' && (
        <div className="mb-1 flex justify-center">
          <div className="inline-flex overflow-hidden rounded-full border border-mist text-sm font-medium" role="radiogroup" aria-label="Which drawing to show">
            {drawings.map((d, i) => (
              <button
                key={i}
                role="radio"
                aria-checked={shown === i}
                disabled={!interactive}
                className={`px-3.5 py-1.5 ${shown === i ? 'bg-ink text-on-ink' : 'bg-card'}`}
                onClick={() => {
                  setShown(i);
                  setSelected(null);
                  onEvent?.(`drawing-${i + 1}`);
                }}
              >
                {d.label ?? `Drawing ${i + 1}`}
              </button>
            ))}
          </div>
        </div>
      )}
      <Drawing spec={spec} closed={closed} selected={selected} onNet={tapNodes ? pickNet : undefined} onPart={interactive ? pressPart : undefined} unlit={unlit} label={describe(spec)} />
      {note && (
        <p className="mt-0 mb-0 text-center text-sm" role="status">
          {note}
        </p>
      )}
    </div>
  );
}

// ---------- The symbols one by one, with the real parts they stand for ----------

const JOBS: Record<SchematicKind, { name: string; job: string }> = {
  battery: { name: 'Battery', job: 'Pushes current round the loop. The long line is the + end, and the short thick line is the − end.' },
  resistor: { name: 'Resistor', job: 'Holds the current back by a set amount. The zigzag suggests a path that is harder to get along.' },
  lamp: { name: 'Lamp', job: 'Glows when current passes through it. The cross stands for the glowing filament.' },
  switch: { name: 'Switch', job: 'Opens or closes the path. Drawn open here, like a raised drawbridge.' },
  button: { name: 'Push-button', job: 'A switch that is closed only while you press it. The bar on top is the part you push down.' },
  led: { name: 'LED', job: 'Gives out light, and passes current one way only. The triangle points the way the current can go.' },
  ground: { name: 'Ground', job: 'Marks the point the circuit calls 0 V. No part to hold: it is a label on the wire.' },
  meter: { name: 'Ammeter', job: 'Measures the current passing through it.' },
};

/** A small sketch of the real part. */
function Pictorial({ kind }: { kind: SchematicKind }) {
  const lead = '#9aa5b1';
  return (
    <svg viewBox="0 0 120 60" className="h-14 w-28 shrink-0" aria-hidden="true">
      {kind === 'battery' && (
        <>
          <rect x={22} y={16} width={70} height={28} rx={5} fill="var(--fig-battery)" stroke="var(--fig-battery-edge)" strokeWidth={1.5} />
          <rect x={92} y={24} width={7} height={12} rx={2} fill="var(--fig-battery-edge)" />
          <text x={78} y={35} fontSize={15} fontWeight={700} fill={AMBER}>
            +
          </text>
          <text x={30} y={35} fontSize={15} fontWeight={700} fill="#ffffff">
            −
          </text>
        </>
      )}
      {kind === 'resistor' && (
        <>
          <line x1={8} y1={30} x2={112} y2={30} stroke={lead} strokeWidth={3} strokeLinecap="round" />
          <rect x={34} y={19} width={52} height={22} rx={9} fill="#e9d8b4" stroke={INK} strokeWidth={1.5} />
          {['#c0392b', '#c0392b', '#7b4a2a'].map((c, i) => (
            <rect key={i} x={43 + i * 9} y={20} width={5} height={20} fill={c} />
          ))}
          <rect x={73} y={20} width={5} height={20} fill="#c9a227" />
        </>
      )}
      {kind === 'lamp' && (
        <>
          <circle cx={60} cy={24} r={17} fill="#fde68a" stroke={INK} strokeWidth={1.5} />
          <path d="M53 28 q3.5 -10 7 0 q3.5 -10 7 0" fill="none" stroke={INK} strokeWidth={1.3} />
          <rect x={52} y={40} width={16} height={13} rx={2} fill={lead} stroke={INK} strokeWidth={1.5} />
        </>
      )}
      {kind === 'switch' && (
        <>
          <rect x={30} y={34} width={60} height={16} rx={3} fill="var(--fig-part-tan)" stroke={INK} strokeWidth={1.5} />
          <line x1={60} y1={36} x2={74} y2={14} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <circle cx={75} cy={12} r={5} fill={INK} />
        </>
      )}
      {kind === 'button' && (
        <>
          <rect x={36} y={30} width={48} height={20} rx={3} fill="var(--fig-part-tan)" stroke={INK} strokeWidth={1.5} />
          <rect x={49} y={17} width={22} height={14} rx={5} fill={RED} stroke={INK} strokeWidth={1.5} />
        </>
      )}
      {kind === 'led' && (
        <>
          <path d="M46 34 V20 a14 14 0 0 1 28 0 V34 Z" fill="#ef6f5e" stroke={INK} strokeWidth={1.5} />
          <rect x={43} y={33} width={34} height={5} rx={1.5} fill="#ef6f5e" stroke={INK} strokeWidth={1.5} />
          <line x1={53} y1={38} x2={53} y2={58} stroke={lead} strokeWidth={2.5} />
          <line x1={67} y1={38} x2={67} y2={52} stroke={lead} strokeWidth={2.5} />
        </>
      )}
      {kind === 'meter' && (
        <>
          <rect x={34} y={8} width={52} height={44} rx={6} fill={AMBER} stroke={INK} strokeWidth={1.5} />
          <rect x={41} y={14} width={38} height={15} rx={2} fill={FACE} stroke={INK} strokeWidth={1.2} />
          <circle cx={60} cy={40} r={6} fill={INK} />
        </>
      )}
      {kind === 'ground' && (
        <text x={60} y={35} textAnchor="middle" fontSize={22} fontWeight={700} fill={INK}>
          0 V
        </text>
      )}
    </svg>
  );
}

/**
 * config.kinds: which symbols to show, in order.
 * config.names: false hides the names (for questions that ask what a symbol is).
 * config.reveal: the names start hidden, and tapping a symbol shows its name, the real part and its job.
 */
export function LegendFigure({ config, interactive, onEvent }: FigureProps) {
  const kinds = (config?.kinds as SchematicKind[] | undefined) ?? ['battery', 'resistor', 'lamp', 'switch', 'led', 'ground'];
  const reveal = config?.reveal === true && interactive;
  const named = config?.names !== false;
  const [seen, setSeen] = useState<SchematicKind[]>([]);
  const [open, setOpen] = useState<SchematicKind | null>(null);
  const card = (kind: SchematicKind) => {
    const known = named && (!reveal || seen.includes(kind));
    const body = (
      <>
        <svg viewBox="0 0 100 62" className="w-full" role="img" aria-label={known ? `The symbol for ${JOBS[kind].name}` : 'A circuit symbol'}>
          <g transform={kind === 'ground' ? 'translate(30 30)' : 'translate(8 36)'}>
            <SymbolShape kind={kind} length={kind === 'ground' ? 40 : 84} k={1.15} />
          </g>
        </svg>
        <span className="block pb-1 text-center text-sm font-semibold">{known ? JOBS[kind].name : reveal ? 'Tap' : '?'}</span>
      </>
    );
    const frame = `rounded-2xl border bg-card px-1 ${open === kind ? 'border-ink' : 'border-mist'}`;
    if (!reveal)
      return (
        <div key={kind} className={frame}>
          {body}
        </div>
      );
    return (
      <button
        key={kind}
        className={frame}
        aria-pressed={open === kind}
        onClick={() => {
          setOpen(kind);
          if (!seen.includes(kind)) setSeen([...seen, kind]);
          onEvent?.('symbol', kind);
          onEvent?.(`symbol-${kind}`);
        }}
      >
        {body}
      </button>
    );
  };
  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <div className={`grid gap-2 ${kinds.length === 1 ? 'mx-auto max-w-[9rem] grid-cols-1' : kinds.length === 2 ? 'mx-auto max-w-[18rem] grid-cols-2' : 'grid-cols-3'}`}>{kinds.map(card)}</div>
      {reveal && (
        <div className="mt-2 flex min-h-[4.5rem] items-center gap-3 rounded-2xl border border-mist bg-card px-3 py-2 text-sm" role="status">
          {open === null ? (
            <span className="w-full text-center">Tap a symbol to see what it stands for.</span>
          ) : (
            <>
              <Pictorial kind={open} />
              <span>
                <strong>{JOBS[open].name}.</strong> {JOBS[open].job}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
