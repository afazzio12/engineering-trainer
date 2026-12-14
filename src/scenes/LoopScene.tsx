/**
 * The animated single-loop circuit: a battery, parts, meters and moving
 * charges. Every reading shown here is calculated by the solver.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { LoopConfig, LoopPart } from '../content/schema';
import { COLOR_HEX, bandsFor, formatOhms } from '../sim/bands';
import { JUMPER_OHMS, formatAmps, formatVolts, labelVolts, solveLoop, type LoopPartInput } from '../sim/loop';
import { MATERIALS } from '../sim/materials';

export type SceneEvent = (event: string, key?: string) => void;

// ---------- Geometry: the wire runs round a rectangle, starting at the battery's + end ----------

type Pt = [number, number];
const LFT = 60;
const RGT = 340;
const TOP = 50;
const BOT = 230;
const PLUS_Y = 112;
const MINUS_Y = 168;

const LEGS: { from: Pt; to: Pt }[] = [
  { from: [LFT, PLUS_Y], to: [LFT, TOP] },
  { from: [LFT, TOP], to: [RGT, TOP] },
  { from: [RGT, TOP], to: [RGT, BOT] },
  { from: [RGT, BOT], to: [LFT, BOT] },
  { from: [LFT, BOT], to: [LFT, MINUS_Y] },
  { from: [LFT, MINUS_Y], to: [LFT, PLUS_Y] }, // inside the battery
];
const LEG_LEN = LEGS.map((l) => Math.abs(l.to[0] - l.from[0]) + Math.abs(l.to[1] - l.from[1]));
/** Length of wire outside the battery. */
const EXT = LEG_LEN.slice(0, 5).reduce((a, b) => a + b, 0);
const TOTAL = EXT + LEG_LEN[5];
const CORNERS = [LEG_LEN[0], LEG_LEN[0] + LEG_LEN[1], LEG_LEN[0] + LEG_LEN[1] + LEG_LEN[2], LEG_LEN[0] + LEG_LEN[1] + LEG_LEN[2] + LEG_LEN[3]];
/** For each leg: which way is "into the middle of the loop", and how a part should be turned. */
const INWARD: Pt[] = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 0], [1, 0]];
const ANGLE = [-90, 0, 90, 180, -90, -90];

function pointAt(d: number): { x: number; y: number; leg: number } {
  let rest = ((d % TOTAL) + TOTAL) % TOTAL;
  for (let i = 0; i < LEGS.length; i++) {
    if (rest <= LEG_LEN[i] || i === LEGS.length - 1) {
      const t = rest / LEG_LEN[i];
      const { from, to } = LEGS[i];
      return { x: from[0] + (to[0] - from[0]) * t, y: from[1] + (to[1] - from[1]) * t, leg: i };
    }
    rest -= LEG_LEN[i];
  }
  return { x: LFT, y: PLUS_Y, leg: 0 };
}

function wirePath(d1: number, d2: number): string {
  const ds = [d1, ...CORNERS.filter((c) => c > d1 && c < d2), d2];
  return 'M' + ds.map((d) => pointAt(d)).map((p) => `${p.x},${p.y}`).join(' L');
}

const HALF_WIDTH: Record<LoopPart['kind'], number> = { bulb: 20, motor: 20, buzzer: 20, heater: 28, resistor: 23, wire: 0, switch: 22, gap: 26 };

/** Where the parts sit along the wire (distance from the battery's + end). */
function partPositions(parts: LoopPart[]): number[] {
  const byCount: Record<number, number[]> = { 1: [432], 2: [242, 622], 3: [222, 432, 642] };
  const loads = (m: number): number[] | undefined => byCount[m];
  const leadingSwitch = parts[0].kind === 'switch' && parts.slice(1).every((p) => p.kind !== 'switch');
  const noSwitch = parts.every((p) => p.kind !== 'switch');
  if (leadingSwitch) {
    const rest = loads(parts.length - 1);
    if (rest) return [parts.length === 2 ? 150 : 110, ...rest];
  } else if (noSwitch) {
    const all = loads(parts.length);
    if (all) return all;
  }
  return parts.map((_, i) => (EXT * (i + 1)) / (parts.length + 1));
}

/** A wire clipped across a part leaves the loop this far either side of it, and bows out this far. */
const BYPASS_REACH = 38;
const BYPASS_HEIGHT = 34;

/** A point on the bowed wire that goes round a part instead of through it. */
function bypassPoint(d: number, lo: number, hi: number): { x: number; y: number } {
  const p = pointAt(d);
  const n = INWARD[p.leg];
  const out = BYPASS_HEIGHT * Math.sin((Math.PI * (d - lo)) / (hi - lo));
  return { x: p.x - n[0] * out, y: p.y - n[1] * out };
}

const SPOT_CANDIDATES = Array.from({ length: 12 }, (_, k) => 36 + 72 * k);
const DOT_SPACING = 23;
const DOT_COUNT = Math.floor(TOTAL / DOT_SPACING);
/** Chosen so that 10 dots pass a point each second for every amp. */
const DOT_SPEED_PER_AMP = 230;
const MAX_DOT_SPEED = 300;

// Most colors come from the theme (see index.css), so the drawing follows light and dark mode.
const PROBE_RED = '#d62828';
const COLORS = { ink: 'var(--fig-ink)', wire: 'var(--fig-wire)', electron: 'var(--fig-blue)', conventional: '#f59e0b', meter: 'var(--fig-face)', red: 'var(--fig-red)' };

// ---------- The scene ----------

export function LoopScene({ config, interactive = false, onEvent }: { config: LoopConfig; interactive?: boolean; onEvent?: SceneEvent }) {
  const uid = useId().replace(/:/g, '');
  const emit: SceneEvent = (e, k) => onEvent?.(e, k);
  const controls = config.controls ?? [];

  // What the learner has changed.
  const [closed, setClosed] = useState<Record<string, boolean>>(() => Object.fromEntries(config.parts.filter((p) => p.kind === 'switch').map((p) => [p.id, p.closed ?? true])));
  const [swapped, setSwapped] = useState<Record<string, boolean>>({});
  const [material, setMaterial] = useState<Record<string, string | undefined>>(() => Object.fromEntries(config.parts.filter((p) => p.kind === 'gap').map((p) => [p.id, p.material])));
  const [cuts, setCuts] = useState<number[]>([]);
  const [view, setView] = useState<'conventional' | 'electron'>(config.dots === 'electron' ? 'electron' : 'conventional');
  const [volts, setVolts] = useState(config.volts);
  const [spot, setSpot] = useState<number | null>(null);
  /** Which of a part's swappable loads is clipped in (see `choices` in the lesson file). */
  const [choice, setChoice] = useState<Record<string, number>>({});
  /** The resistance slider's setting, once the learner has moved it. */
  const [slid, setSlid] = useState<number | undefined>(undefined);
  /** Is there a wire clipped straight across one of the parts? */
  const [shorted, setShorted] = useState(config.short?.on ?? false);

  // Layout.
  const positions = useMemo(() => partPositions(config.parts), [config.parts]);
  const bounds = [0, ...positions, EXT];
  const segmentMid = (s: number) => (bounds[Math.min(s, bounds.length - 2)] + bounds[Math.min(s, bounds.length - 2) + 1]) / 2;
  const lastSegment = config.parts.length;
  /** Which stretch of wire a point is on: 0 is the wire from the battery's + end. */
  const segmentAt = (d: number) => positions.filter((p) => p < d).length;

  // Each part as it stands now, with any swapped-in load.
  const parts: LoopPart[] = config.parts.map((p) => {
    const c = p.choices?.[choice[p.id] ?? 0];
    const now: LoopPart = c ? { ...p, kind: c.kind, label: c.label.toLowerCase(), ohms: c.ohms } : { ...p };
    if (slid !== undefined && config.resistance?.part === p.id) now.ohms = slid;
    // A resistor is always labeled with its value, and a plain wire says what it is.
    if (now.kind === 'resistor') now.label = p.hideValue ? 'resistor: ? Ω' : `${formatOhms(now.ohms ?? 0)} resistor`;
    if (now.kind === 'wire') now.label = p.choices ? 'no resistor' : undefined;
    return now;
  });

  // Voltmeter probes, as distances along the wire. A probe set by the lesson sits near the battery end of its wire.
  const vm = config.voltmeter;
  const probeHome = (segment: number) => {
    if (segment > 0 && segment < lastSegment) return segmentMid(segment);
    if (vm?.near === 'parts') return segment === 0 ? positions[0] - 50 : positions[positions.length - 1] + 50;
    return segment === 0 ? 26 : EXT - 26;
  };
  const [probes, setProbes] = useState<{ red: number | null; black: number | null }>(() => ({
    red: vm?.red === undefined ? null : probeHome(vm.red),
    black: vm?.black === undefined ? null : probeHome(vm.black),
  }));
  const [placing, setPlacing] = useState<'red' | 'black'>(vm?.red !== undefined && vm?.black === undefined ? 'black' : 'red');

  // Ground: the wire chosen as 0 V.
  const [ground, setGround] = useState(config.ground);
  // The voltage label and the ground mark sit either side of the middle of a wire, further apart if a current meter is there too.
  const spread = (segment: number) => ((config.meters ?? []).some((m) => m.segment === segment) ? 48 : 34);
  const labelD = (segment: number) => segmentMid(segment) - spread(segment);
  const groundD = (segment: number) => segmentMid(segment) + spread(segment);
  const fixedMeters = (config.meters ?? []).map((m) => ({ ...m, d: segmentMid(m.segment) }));
  const gateD = config.gate === undefined ? undefined : segmentMid(config.gate) + (fixedMeters.some((m) => m.segment === config.gate) ? 70 : 0);
  const missing: [number, number][] = (config.cut ?? []).map((s) => {
    const lo = s === 0 ? 0 : bounds[s] + HALF_WIDTH[config.parts[s - 1].kind];
    const hi = s >= config.parts.length ? EXT : bounds[s + 1] - HALF_WIDTH[config.parts[s].kind];
    return [lo, hi];
  });
  const inMissing = (d: number) => missing.some(([lo, hi]) => d > lo - 6 && d < hi + 6);
  const spots = SPOT_CANDIDATES.filter(
    (d) =>
      positions.every((p, i) => Math.abs(d - p) >= HALF_WIDTH[config.parts[i].kind] + 28) &&
      fixedMeters.every((m) => Math.abs(d - m.d) >= 62) &&
      (gateD === undefined || Math.abs(d - gateD) >= 50) &&
      !inMissing(d),
  );
  const cutSpots = controls.includes('cut') ? spots.filter((_, i) => i % 2 === 1).slice(0, 4) : [];
  // Places a probe can touch: every other free spot, and at least one on every wire.
  const probeSpots = (() => {
    if (!vm || vm.fixed) return [];
    const chosen = spots.filter((_, i) => i % 2 === 0);
    for (let s = 0; s <= lastSegment; s++) {
      if (chosen.some((d) => segmentAt(d) === s)) continue;
      const here = spots.filter((d) => segmentAt(d) === s);
      const mid = segmentMid(s);
      chosen.push(here.length > 0 ? here.reduce((best, d) => (Math.abs(d - mid) < Math.abs(best - mid) ? d : best)) : mid);
    }
    return chosen.sort((x, y) => x - y);
  })();

  // Solve the circuit as it currently stands.
  const inputs: LoopPartInput[] = parts.map((p) => {
    if (p.broken) return { id: p.id, ohms: 0, open: true };
    if (p.kind === 'switch') return { id: p.id, ohms: 0, open: !closed[p.id] };
    if (p.kind === 'gap') {
      const m = material[p.id] ? MATERIALS[material[p.id] as string] : undefined;
      return m ? { id: p.id, ohms: m.ohms } : { id: p.id, ohms: 0, open: true };
    }
    if (p.kind === 'wire') return { id: p.id, ohms: 0 };
    // With a wire across it, the part is skipped: the current takes the wire, which has next to no resistance.
    if (shorted && config.short?.part === p.id) return { id: p.id, ohms: JUMPER_OHMS };
    return { id: p.id, ohms: swapped[p.id] && p.alt ? p.alt.ohms : (p.ohms ?? 1) };
  });
  if (cuts.length > 0 || missing.length > 0) inputs.push({ id: '_break', ohms: 0, open: true });
  const result = solveLoop(volts, inputs);
  const amps = result.current;
  const reading = config.milli ? `${Number((amps * 1000).toFixed(2))} mA` : formatAmps(amps);
  const bypassAt = shorted && config.short ? positions[config.parts.findIndex((p) => p.id === config.short?.part)] : undefined;
  const bypass: [number, number] | null = bypassAt === undefined ? null : [bypassAt - BYPASS_REACH, bypassAt + BYPASS_REACH];
  /** A short with nothing else in the loop to hold the current back. */
  const shortCircuit = shorted && Math.abs(amps) > 5;
  /** Everything in the loop that resists, added up (for the formula line). */
  const totalOhms = inputs.reduce((sum, i) => sum + (i.open ? 0 : i.ohms), 0);

  // Moving charges. Positions are written straight to the page each frame, which keeps the animation smooth.
  const dotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const live = useRef({ speed: 0, hidden: [] as [number, number][], bypass: null as [number, number] | null });
  // In a milliamp circuit the dots are scaled up a hundred times, or they would seem not to move at all.
  live.current.speed = Math.min(MAX_DOT_SPEED, Math.abs(amps) * DOT_SPEED_PER_AMP * (config.milli ? 100 : 1)) * (view === 'electron' ? -1 : 1);
  live.current.hidden = [...missing, ...cuts.map((d): [number, number] => [d - 9, d + 9])];
  live.current.bypass = bypass;
  const showDots = config.dots !== 'none';

  useEffect(() => {
    if (!showDots) return;
    let frame = 0;
    let last = performance.now();
    let offset = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      offset = (offset + live.current.speed * dt + TOTAL) % TOTAL;
      for (let i = 0; i < DOT_COUNT; i++) {
        const el = dotRefs.current[i];
        if (!el) continue;
        const d = (offset + i * DOT_SPACING) % TOTAL;
        const by = live.current.bypass;
        const p = by && d > by[0] && d < by[1] ? bypassPoint(d, by[0], by[1]) : pointAt(d);
        el.setAttribute('cx', p.x.toFixed(1));
        el.setAttribute('cy', p.y.toFixed(1));
        const hide = d > EXT || live.current.hidden.some(([lo, hi]) => d > lo && d < hi);
        el.setAttribute('opacity', hide ? '0' : '1');
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [showDots]);

  // Wire, with holes where parts sit, where it has been cut, and where it is missing.
  const holes: [number, number][] = [
    ...positions.map((p, i): [number, number] => [p - HALF_WIDTH[parts[i].kind], p + HALF_WIDTH[parts[i].kind]]),
    ...cuts.map((d): [number, number] => [d - 9, d + 9]),
    ...missing,
  ].sort((a, b) => a[0] - b[0]);
  const wires: [number, number][] = [];
  let cursor = 0;
  for (const [lo, hi] of holes) {
    if (lo > cursor) wires.push([cursor, lo]);
    cursor = Math.max(cursor, hi);
  }
  if (cursor < EXT) wires.push([cursor, EXT]);

  const refPower = 0.2 * config.volts;
  const dotColor = view === 'electron' ? COLORS.electron : COLORS.conventional;
  const swappable = config.parts.find((p) => p.alt);
  const gap = config.parts.find((p) => p.kind === 'gap');
  const chooser = config.parts.find((p) => p.choices);
  /** A bulb being pushed past the current it is built for. */
  const overdriven = parts.filter((p) => p.kind === 'bulb' && p.maxAmps !== undefined && Math.abs(amps) > p.maxAmps * 1.05).map((p) => p.id);

  // Voltmeter: the reading is red compared with black.
  const bothPlaced = probes.red !== null && probes.black !== null;
  const vmReading = bothPlaced ? result.volts[segmentAt(probes.red as number)] - result.volts[segmentAt(probes.black as number)] : null;

  /** Tell the lesson what the probes are now measuring, so it can tick off its tasks. */
  const announceProbes = (next: { red: number | null; black: number | null }) => {
    if (next.red === null || next.black === null) return;
    const r = segmentAt(next.red);
    const b = segmentAt(next.black);
    const key = `${next.red}-${next.black}`;
    emit('probes-placed', key);
    if (r === b) emit('probes-same-wire', key);
    if (r === 0 && b === lastSegment) emit('across-battery');
    if (r === lastSegment && b === 0) emit('across-battery-flipped');
    if (b === r + 1) emit(`across-${config.parts[r].id}`);
    if (r === b + 1) emit(`across-${config.parts[b].id}-flipped`);
  };

  const placeProbe = (d: number) => {
    const other = placing === 'red' ? 'black' : 'red';
    const next = { ...probes, [placing]: d };
    // Putting a probe where the other one sits lifts that one off, ready to be placed again.
    if (probes[other] === d) next[other] = null;
    setProbes(next);
    // While the other probe is in the hand, the next tap places it.
    if (next[other] === null) setPlacing(other);
    announceProbes(next);
  };

  const toggleSwitch = (id: string) => {
    if (!interactive) return;
    const next = !closed[id];
    setClosed({ ...closed, [id]: next });
    emit(next ? 'switchClosed' : 'switchOpened');
  };

  const meterBadge = (d: number, label: string, text: string, movable: boolean) => {
    const p = pointAt(d);
    const n = INWARD[p.leg];
    // The letter sits just outside the loop: above or below the box, or beside it on an upright wire (the box is wider than it is tall).
    const bx = p.x - n[0] * 43;
    const by = p.y - n[1] * 26;
    return (
      <g key={label}>
        <rect x={p.x - 30} y={p.y - 13} width={60} height={26} rx={8} fill={COLORS.meter} stroke={movable ? COLORS.electron : COLORS.ink} strokeWidth={2} strokeDasharray={movable ? '5 3' : undefined} />
        <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={COLORS.ink} style={{ fontVariantNumeric: 'tabular-nums' }}>
          {text}
        </text>
        <circle cx={bx} cy={by} r={10} fill={movable ? COLORS.electron : COLORS.ink} />
        <text x={bx} y={by + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--fig-on-ink)">
          {label}
        </text>
      </g>
    );
  };

  return (
    <div className="mx-auto w-full max-w-md select-none">
      <svg viewBox="0 0 400 280" className="w-full" role="img" aria-label={`A circuit: a ${config.showVolts ? `${labelVolts(volts)} ` : ''}battery and ${parts.map((p) => p.label ?? p.kind).join(', ')} in one loop. Current: ${reading}.${vmReading === null ? '' : ` Voltmeter: ${formatVolts(vmReading)}.`}`}>
        <defs>
          <radialGradient id={`glow-${uid}`}>
            <stop offset="0%" stopColor="#ffe066" />
            <stop offset="100%" stopColor="#ffe066" stopOpacity={0} />
          </radialGradient>
        </defs>

        {wires.map(([a, b]) => (
          <path key={`${a}-${b}`} d={wirePath(a, b)} fill="none" stroke={COLORS.wire} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={0.28} />
        ))}

        {/* A wire clipped across a part: the current goes round the part instead of through it */}
        {bypass && (
          <g>
            <path d={'M' + Array.from({ length: 25 }, (_, k) => bypassPoint(bypass[0] + ((bypass[1] - bypass[0]) * k) / 24, bypass[0], bypass[1])).map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' L')} fill="none" stroke="#c97b3d" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} />
            {bypass.map((d) => (
              <circle key={d} cx={pointAt(d).x} cy={pointAt(d).y} r={5} fill="#c97b3d" stroke={COLORS.ink} strokeWidth={1.25} />
            ))}
          </g>
        )}

        {showDots && Array.from({ length: DOT_COUNT }, (_, i) => <circle key={i} ref={(el) => void (dotRefs.current[i] = el)} r={3.6} fill={dotColor} />)}

        {/* Battery */}
        <rect x={LFT - 8} y={PLUS_Y - 9} width={16} height={8} rx={3} fill="var(--fig-battery)" stroke="var(--fig-battery-edge)" strokeWidth={1.5} />
        <rect x={LFT - 17} y={PLUS_Y - 3} width={34} height={MINUS_Y - PLUS_Y + 6} rx={7} fill="var(--fig-battery)" stroke="var(--fig-battery-edge)" strokeWidth={1.5} />
        <text x={LFT} y={PLUS_Y + 15} textAnchor="middle" fontSize={15} fontWeight={700} fill="#ffc300">+</text>
        <text x={LFT} y={MINUS_Y - 4} textAnchor="middle" fontSize={17} fontWeight={700} fill="#fff">−</text>
        {config.showVolts ? (
          <>
            <text x={LFT + 24} y={(PLUS_Y + MINUS_Y) / 2 - 3} fontSize={11} fill={COLORS.ink} opacity={0.7}>battery</text>
            <text x={LFT + 24} y={(PLUS_Y + MINUS_Y) / 2 + 12} fontSize={13} fontWeight={700} fill={COLORS.ink}>{labelVolts(volts)}</text>
          </>
        ) : (
          <text x={LFT + 24} y={(PLUS_Y + MINUS_Y) / 2 + 4} fontSize={11} fill={COLORS.ink} opacity={0.7}>battery</text>
        )}

        {/* Parts */}
        {parts.map((part, i) => {
          const p = pointAt(positions[i]);
          const n = INWARD[p.leg];
          const skipped = shorted && config.short?.part === part.id;
          const power = skipped ? 0 : (result.power[part.id] ?? 0);
          const level = Math.max(0, Math.min(1, Math.sqrt(power / refPower)));
          const label = part.kind === 'gap' ? undefined : swapped[part.id] && part.alt ? part.alt.label : part.label;
          return (
            <g key={part.id}>
              <g transform={`translate(${p.x} ${p.y}) rotate(${ANGLE[p.leg]})`}>
                {part.kind === 'bulb' && <Bulb level={overdriven.includes(part.id) ? 1 : level} glowId={`glow-${uid}`} over={overdriven.includes(part.id)} />}
                {part.kind === 'resistor' && <Resistor ohms={part.ohms ?? 0} blank={config.parts[i].hideValue === true} />}
                {part.kind === 'heater' && <Heater level={level} />}
                {part.kind === 'motor' && <Motor amps={skipped ? 0 : amps} />}
                {part.kind === 'buzzer' && <Buzzer on={!skipped && amps > 0} />}
                {part.kind === 'switch' && <Switch closed={closed[part.id]} interactive={interactive} onToggle={() => toggleSwitch(part.id)} />}
                {part.kind === 'gap' && <Gap color={material[part.id] ? MATERIALS[material[part.id] as string].color : undefined} />}
              </g>
              {label && (
                <text x={p.x + n[0] * 34} y={p.y + n[1] * 34 + 4} textAnchor={n[0] > 0 ? 'start' : n[0] < 0 ? 'end' : 'middle'} fontSize={11.5} fill={COLORS.ink} opacity={0.75}>
                  {label}
                </text>
              )}
              {skipped && (
                <text x={p.x + n[0] * 34} y={p.y + n[1] * 34 + 4 + (n[1] < 0 ? -14 : 14)} textAnchor={n[0] > 0 ? 'start' : n[0] < 0 ? 'end' : 'middle'} fontSize={11.5} fontWeight={600} fill="var(--fig-amber-text)">
                  {config.short?.as === 'meter' ? 'ammeter across it' : 'wire across it'}
                </text>
              )}
              {part.kind === 'switch' && interactive && (
                <text x={p.x + n[0] * 30} y={p.y + n[1] * 30 + 4} textAnchor="middle" fontSize={10.5} fill={COLORS.electron} fontWeight={600}>
                  tap the switch
                </text>
              )}
              {part.kind === 'gap' && (
                <text x={p.x + n[0] * 30} y={p.y + n[1] * 30 + 4} textAnchor="middle" fontSize={11} fill={COLORS.ink} opacity={0.75}>
                  {material[part.id] ? MATERIALS[material[part.id] as string].name : 'empty clips'}
                </text>
              )}
            </g>
          );
        })}

        {/* Counting gate */}
        {gateD !== undefined &&
          (() => {
            const p = pointAt(gateD);
            const n = INWARD[p.leg];
            const perSecond = Math.abs(amps) * (DOT_SPEED_PER_AMP / DOT_SPACING);
            return (
              <g>
                <line x1={p.x - n[0] * 12} y1={p.y - n[1] * 12} x2={p.x + n[0] * 12} y2={p.y + n[1] * 12} stroke={COLORS.conventional} strokeWidth={3} strokeLinecap="round" strokeDasharray="3 4" />
                <text x={p.x + n[0] * 28} y={p.y + n[1] * 28 + 4} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={COLORS.ink}>
                  {Number(perSecond.toFixed(1)) === 1 ? '1 dot passes each second' : `${Number(perSecond.toFixed(1))} dots pass each second`}
                </text>
              </g>
            );
          })()}

        {/* Places to cut the wire */}
        {interactive &&
          cutSpots.map((d) => {
            const p = pointAt(d);
            const isCut = cuts.includes(d);
            return (
              <g
                key={`cut-${d}`}
                role="button"
                aria-label={isCut ? 'Mend the wire here' : 'Cut the wire here'}
                tabIndex={0}
                style={{ cursor: 'pointer' }}
                onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as unknown as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }))}
                onClick={() => {
                  setCuts(isCut ? cuts.filter((c) => c !== d) : [...cuts, d]);
                  emit(isCut ? 'mended' : 'cut', String(d));
                }}
              >
                <circle cx={p.x} cy={p.y} r={22} fill="transparent" />
                <circle cx={p.x} cy={p.y} r={11} fill={COLORS.meter} stroke={isCut ? COLORS.red : COLORS.ink} strokeWidth={1.5} />
                <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={12}>
                  {isCut ? '🔧' : '✂️'}
                </text>
              </g>
            );
          })}

        {/* Meters */}
        {fixedMeters.map((m) => meterBadge(m.d, m.label, m.hidden ? '?' : reading, false))}

        {config.movableMeter && interactive && cutSpots.length === 0 &&
          spots.map((d, i) => {
            if (spot === i) return null;
            const p = pointAt(d);
            return (
              <g key={`spot-${d}`} role="button" tabIndex={0} aria-label={`Move meter ${config.movableMeter?.label} here`} style={{ cursor: 'pointer' }} onClick={() => { setSpot(i); emit('meterMoved', String(d)); }} onKeyDown={(e) => { if (e.key === 'Enter') { setSpot(i); emit('meterMoved', String(d)); } }}>
                <circle cx={p.x} cy={p.y} r={20} fill="transparent" />
                <circle className="hotspot" cx={p.x} cy={p.y} r={7} fill="none" stroke={COLORS.electron} strokeWidth={2.5} />
              </g>
            );
          })}
        {config.movableMeter && spot !== null && meterBadge(spots[spot], config.movableMeter.label, reading, true)}
        {config.movableMeter && spot === null && interactive && (
          <g>
            <rect x={170} y={125} width={60} height={26} rx={8} fill={COLORS.meter} stroke={COLORS.electron} strokeWidth={2} strokeDasharray="5 3" />
            <text x={200} y={142.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={COLORS.ink}>
              Meter {config.movableMeter.label}
            </text>
            <text x={200} y={170} textAnchor="middle" fontSize={11} fill={COLORS.electron} fontWeight={600}>
              Tap a blue ring to place it
            </text>
          </g>
        )}

        {/* Voltmeter: a box in the middle of the loop with a lead out to each probe */}
        {vm &&
          (() => {
            // With three or more parts one sits on the right-hand wire, and its label needs the room.
            const box = { x: config.parts.length >= 3 ? 182 : 200, y: 138 };
            const tip = (d: number | null, color: string, name: string) => {
              if (d === null) return null;
              const p = pointAt(d);
              return (
                <g key={name}>
                  <line x1={box.x} y1={box.y} x2={p.x} y2={p.y} stroke={color} strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
                  <circle cx={p.x} cy={p.y} r={6.5} fill={color} stroke="var(--fig-face)" strokeWidth={2} />
                </g>
              );
            };
            return (
              <g>
                {tip(probes.black, 'var(--fig-probe-black)', 'black')}
                {tip(probes.red, PROBE_RED, 'red')}
                <rect x={box.x - 44} y={box.y - 16} width={88} height={32} rx={9} fill={COLORS.meter} stroke={COLORS.ink} strokeWidth={2} />
                <text x={box.x} y={box.y + 5.5} textAnchor="middle" fontSize={15} fontWeight={700} fill={COLORS.ink} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {vmReading === null ? '– – –' : formatVolts(vmReading)}
                </text>
                <text x={box.x} y={box.y - 22} textAnchor="middle" fontSize={10.5} fill={COLORS.ink} stroke="var(--color-paper)" strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">
                  voltmeter
                </text>
                {interactive && !vm.fixed && !bothPlaced && (
                  <text x={box.x} y={box.y + 34} textAnchor="middle" fontSize={11} fill={COLORS.electron} fontWeight={600}>
                    Tap a ring to place the {placing} probe
                  </text>
                )}
              </g>
            );
          })()}

        {/* Places a probe can touch */}
        {interactive &&
          probeSpots.map((d) => {
            if (probes[placing] === d) return null;
            const p = pointAt(d);
            return (
              <g key={`probe-${d}`} role="button" tabIndex={0} aria-label={`Touch the ${placing} probe here, on wire ${segmentAt(d) + 1}`} style={{ cursor: 'pointer' }} onClick={() => placeProbe(d)} onKeyDown={(e) => e.key === 'Enter' && placeProbe(d)}>
                <circle cx={p.x} cy={p.y} r={20} fill="transparent" />
                <circle className="hotspot" cx={p.x} cy={p.y} r={7} fill="none" stroke={placing === 'red' ? PROBE_RED : COLORS.ink} strokeWidth={2.5} />
              </g>
            );
          })}

        {/* Ground: every wire labeled with its voltage, measured from the wire marked as ground */}
        {ground !== undefined &&
          Array.from({ length: lastSegment + 1 }, (_, s) => {
            const p = pointAt(labelD(s));
            const out: Pt = [-INWARD[p.leg][0], -INWARD[p.leg][1]];
            return (
              <text key={`volts-${s}`} x={p.x + out[0] * 14} y={p.y + out[1] * 17 + 5} textAnchor={out[0] > 0 ? 'start' : out[0] < 0 ? 'end' : 'middle'} fontSize={14} fontWeight={700} fill={COLORS.ink} style={{ fontVariantNumeric: 'tabular-nums' }}>
                {labelVolts(result.volts[s] - result.volts[ground])}
              </text>
            );
          })}
        {ground !== undefined &&
          (() => {
            const p = pointAt(groundD(ground));
            // The symbol always points down. On the bottom wire it hangs below; elsewhere it sits just inside the loop.
            const stem: Pt = p.leg === 3 ? [0, 14] : p.leg === 1 ? [0, 14] : [INWARD[p.leg][0] * 16, 0];
            const x = p.x + stem[0];
            const y = p.y + stem[1] + (stem[1] === 0 ? 8 : 0);
            return (
              <g stroke={COLORS.ink} strokeWidth={2.2} strokeLinecap="round">
                <path d={stem[1] === 0 ? `M${p.x} ${p.y} H${x} V${y}` : `M${p.x} ${p.y} V${y}`} fill="none" />
                <path d={`M${x - 10} ${y} H${x + 10} M${x - 6} ${y + 5} H${x + 6} M${x - 2.5} ${y + 10} H${x + 2.5}`} />
                <text x={p.leg === 2 ? x - 14 : x + 14} y={y + 9} textAnchor={p.leg === 2 ? 'end' : 'start'} fontSize={10.5} stroke="none" fill={COLORS.ink} opacity={0.75}>
                  ground
                </text>
              </g>
            );
          })()}
        {interactive &&
          controls.includes('ground') &&
          ground !== undefined &&
          Array.from({ length: lastSegment + 1 }, (_, s) => {
            if (s === ground) return null;
            const p = pointAt(groundD(s));
            const move = () => {
              setGround(s);
              emit(`ground-${s}`);
            };
            return (
              <g key={`ground-${s}`} role="button" tabIndex={0} aria-label={`Move ground to wire ${s + 1}`} style={{ cursor: 'pointer' }} onClick={move} onKeyDown={(e) => e.key === 'Enter' && move()}>
                <circle cx={p.x} cy={p.y} r={20} fill="transparent" />
                <circle className="hotspot" cx={p.x} cy={p.y} r={7} fill="none" stroke={COLORS.electron} strokeWidth={2.5} />
              </g>
            );
          })}

        {/* A warning when a bulb is getting more current than it is built for */}
        {overdriven.length > 0 && !vm && (
          <g fill={COLORS.red} fontSize={12.5} fontWeight={700} textAnchor="middle">
            <text x={228} y={128}>Too much current for this bulb.</text>
            <text x={228} y={146}>It would soon burn out.</text>
          </g>
        )}

        {/* A warning when a short has nothing left to hold the current back */}
        {shortCircuit && !vm && (
          <g fill={COLORS.red} fontSize={12.5} fontWeight={700} textAnchor="middle">
            <text x={200} y={190}>{config.short?.as === 'meter' ? 'A short circuit through the meter:' : 'Short circuit: a huge current.'}</text>
            <text x={200} y={208}>{config.short?.as === 'meter' ? 'a huge current. Its fuse blows.' : 'Wire and battery overheat.'}</text>
          </g>
        )}

        {/* A plain-language note when nothing flows */}
        {result.open && !config.quiet && !vm && !(config.movableMeter && spot === null && interactive) && (
          <text x={200} y={config.parts.length >= 3 ? 176 : 204} textAnchor="middle" fontSize={12} fill={COLORS.red} fontWeight={600}>
            The loop is open: nothing flows
          </text>
        )}
      </svg>

      {config.formula && (
        <p className="mt-0 mb-2 text-center text-[1.05rem]" role="status">
          {result.open ? (
            'The loop is open, so no current flows.'
          ) : (
            <>
              I = V ÷ R = {labelVolts(volts).replace(' V', '')} ÷ {Number(totalOhms.toFixed(2)).toLocaleString('en-US')} = {config.milli && `${Number(amps.toPrecision(3))} A = `}
              <strong>{reading}</strong>
            </>
          )}
        </p>
      )}

      {interactive && (swappable || gap || chooser || (vm && !vm.fixed) || controls.includes('short') || controls.includes('resistance') || controls.includes('strength') || controls.includes('direction') || controls.includes('ground')) && (
        <div className="mt-1 mb-4 flex flex-col items-center gap-2">
          {vm && !vm.fixed && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-ink-soft">Next tap places:</span>
              <div className="flex overflow-hidden rounded-full border border-mist font-medium" role="radiogroup" aria-label="Which probe to place">
                {(['red', 'black'] as const).map((name) => (
                  <button key={name} role="radio" aria-checked={placing === name} className={`flex items-center gap-1.5 px-3 py-1.5 ${placing === name ? 'bg-ink text-on-ink' : 'bg-card'}`} onClick={() => setPlacing(name)}>
                    <span className="inline-block h-2.5 w-2.5 rounded-full border border-mist" style={{ background: name === 'red' ? PROBE_RED : 'var(--fig-probe-black)' }} />
                    {name === 'red' ? 'Red probe' : 'Black probe'}
                  </button>
                ))}
              </div>
            </div>
          )}
          {controls.includes('ground') && <p className="text-sm text-ink-soft">Tap a blue ring to move ground to that wire.</p>}
          {chooser?.choices && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm">
              <span className="text-ink-soft">Connect:</span>
              {chooser.choices.map((c, i) => (
                <button
                  key={c.id}
                  className={`rounded-full border px-3 py-1.5 ${(choice[chooser.id] ?? 0) === i ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card'}`}
                  onClick={() => {
                    setChoice({ ...choice, [chooser.id]: i });
                    emit(`load-${c.id}`);
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
          {swappable && (
            <button
              className="rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium"
              onClick={() => {
                const next = !swapped[swappable.id];
                setSwapped({ ...swapped, [swappable.id]: next });
                emit(next ? 'swapped' : 'swappedBack');
              }}
            >
              {swapped[swappable.id] ? 'Put the first bulb back' : `Swap in the ${swappable.alt?.label}`}
            </button>
          )}
          {gap && (
            <div className="flex flex-wrap justify-center gap-1.5">
              {Object.entries(MATERIALS).map(([key, m]) => (
                <button
                  key={key}
                  className={`rounded-full border px-3 py-1.5 text-sm ${material[gap.id] === key ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card'}`}
                  onClick={() => {
                    setMaterial({ ...material, [gap.id]: key });
                    emit(m.conducts ? 'conductor' : 'insulator', key);
                    emit(`material-${key}`);
                  }}
                >
                  {m.name}
                </button>
              ))}
            </div>
          )}
          {controls.includes('short') &&
            config.short &&
            (() => {
              const target = parts.find((p) => p.id === config.short?.part);
              return (
                <button
                  className={`rounded-full border px-4 py-2 text-sm font-medium ${shorted ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card'}`}
                  aria-pressed={shorted}
                  onClick={() => {
                    setShorted(!shorted);
                    emit(shorted ? 'short-off' : 'short-on');
                  }}
                >
                  {config.short.as === 'meter' ? (shorted ? 'Take the second meter away' : `Clip a second ammeter across the ${target?.label ?? target?.kind ?? 'part'}`) : shorted ? 'Take the extra wire away' : `Clip a wire across the ${target?.label ?? target?.kind ?? 'part'}`}
                </button>
              );
            })()}
          {controls.includes('strength') && config.strength && (
            <label className="flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
              {config.showVolts ? `${config.strength.label}: ${labelVolts(volts)}` : config.strength.label}
              <input
                type="range"
                className="w-full accent-ink"
                min={config.strength.min}
                max={config.strength.max}
                step={config.strength.step}
                value={volts}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolts(v);
                  emit('strength', String(v));
                  emit(`volts-${v.toFixed(1)}`);
                  const r = config.resistance && parts.find((p) => p.id === config.resistance?.part)?.ohms;
                  if (r !== undefined) emit(`set-${v}-${r}`);
                  const now = solveLoop(v, inputs).current;
                  emit(`reads-${now.toFixed(2)}`);
                }}
              />
            </label>
          )}
          {controls.includes('resistance') &&
            config.resistance &&
            (() => {
              const setting = config.resistance;
              const target = parts.find((p) => p.id === setting.part);
              // With a list of values, the slider steps through the list instead of counting evenly.
              const list = setting.values;
              return (
                <label className="flex w-full max-w-xs flex-col items-center gap-1 text-sm font-medium">
                  {`${setting.label}: ${formatOhms(target?.ohms ?? 0)}`}
                  <input
                    type="range"
                    className="w-full accent-ink"
                    min={list ? 0 : setting.min}
                    max={list ? list.length - 1 : setting.max}
                    step={list ? 1 : setting.step}
                    value={list ? Math.max(0, list.indexOf(target?.ohms ?? -1)) : (target?.ohms ?? setting.min)}
                    onChange={(e) => {
                      const v = list ? list[Number(e.target.value)] : Number(e.target.value);
                      setSlid(v);
                      emit(`ohms-${v}`);
                      emit(`set-${volts}-${v}`);
                      const now = solveLoop(volts, inputs.map((i) => (i.id === setting.part ? { ...i, ohms: v } : i))).current;
                      emit(`reads-${now.toFixed(2)}`);
                    }}
                  />
                </label>
              );
            })()}
          {controls.includes('direction') && (
            <div className="flex overflow-hidden rounded-full border border-mist text-sm font-medium">
              {(['electron', 'conventional'] as const).map((v) => (
                <button
                  key={v}
                  className={`px-4 py-2 ${view === v ? 'bg-ink text-on-ink' : 'bg-card'}`}
                  onClick={() => {
                    setView(v);
                    emit(`view-${v}`);
                  }}
                >
                  {v === 'electron' ? 'Electron flow' : 'Conventional current'}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Part drawings (each is drawn lying along a horizontal wire, then turned to fit) ----------

/** A small resistor lying along the wire. Its bands show its real value where two digits can. */
function Resistor({ ohms, blank = false }: { ohms: number; blank?: boolean }) {
  const bands = bandsFor(ohms) ?? ['brown', 'black', 'black'];
  return (
    <g>
      <rect x={-23} y={-9} width={46} height={18} rx={8} fill="#e9d8b4" stroke={COLORS.ink} strokeWidth={2} />
      {/* Blank: the value is what the question asks for, so the bands that would give it away are left off. */}
      {blank ? null : (
        <>
          {bands.map((color, i) => (
            <rect key={i} x={-15 + i * 8} y={-8} width={5} height={16} fill={COLOR_HEX[color]} />
          ))}
          <rect x={11} y={-8} width={4.5} height={16} fill={COLOR_HEX.gold} />
        </>
      )}
    </g>
  );
}

function Bulb({ level, glowId, over = false }: { level: number; glowId: string; over?: boolean }) {
  return (
    <g>
      {over && <circle r={46} fill={`url(#${glowId})`} />}
      {over && <circle r={24} fill="none" stroke={COLORS.red} strokeWidth={2.5} strokeDasharray="4 4" />}
      {level > 0.02 && <circle r={20 + 22 * level} fill={`url(#${glowId})`} opacity={0.25 + 0.75 * level} />}
      <circle r={18} fill={level > 0.02 ? `rgba(255, ${240 - 30 * level}, ${170 - 90 * level}, 1)` : 'var(--fig-part)'} stroke={COLORS.ink} strokeWidth={2} />
      <path d="M-18 0 H-9 L-5 -7 L0 6 L5 -7 L9 0 H18" fill="none" stroke={level > 0.02 ? '#b45309' : COLORS.ink} strokeWidth={1.8} strokeLinejoin="round" />
    </g>
  );
}

function Heater({ level }: { level: number }) {
  const hot = `rgb(${Math.round(120 + 135 * level)}, ${Math.round(110 - 20 * level)}, ${Math.round(110 - 70 * level)})`;
  return (
    <g>
      {level > 0.05 && <rect x={-32} y={-18} width={64} height={36} rx={14} fill="#ff7b00" opacity={0.25 * level} />}
      <rect x={-26} y={-11} width={52} height={22} rx={6} fill="var(--fig-part)" stroke={COLORS.ink} strokeWidth={2} />
      <path d="M-26 0 H-20 L-16 -6 L-8 6 L0 -6 L8 6 L16 -6 L20 0 H26" fill="none" stroke={hot} strokeWidth={2.6} strokeLinejoin="round" />
    </g>
  );
}

function Motor({ amps }: { amps: number }) {
  const seconds = amps > 0 ? Math.max(0.25, Math.min(4, 0.4 / amps)) : 0;
  return (
    <g>
      <circle r={18} fill="var(--fig-part-blue)" stroke={COLORS.ink} strokeWidth={2} />
      <g className={seconds ? 'spin' : undefined} style={seconds ? { animationDuration: `${seconds}s` } : undefined}>
        <path d="M0 0 L0 -13 M0 0 L11.3 6.5 M0 0 L-11.3 6.5" stroke={COLORS.ink} strokeWidth={3.2} strokeLinecap="round" />
      </g>
      <circle r={3} fill={COLORS.ink} />
    </g>
  );
}

function Buzzer({ on }: { on: boolean }) {
  return (
    <g>
      <rect x={-18} y={-14} width={36} height={28} rx={8} fill="var(--fig-part-tan)" stroke={COLORS.ink} strokeWidth={2} />
      <circle r={5} fill={COLORS.ink} />
      {on && (
        <g fill="none" stroke={COLORS.conventional} strokeWidth={2} strokeLinecap="round" style={{ animation: 'blink-glow 0.5s ease-in-out infinite' }}>
          <path d="M-9 -21 Q0 -27 9 -21" />
          <path d="M-14 -27 Q0 -36 14 -27" />
        </g>
      )}
    </g>
  );
}

function Switch({ closed, interactive, onToggle }: { closed: boolean; interactive: boolean; onToggle: () => void }) {
  return (
    <g onClick={onToggle} onKeyDown={(e) => e.key === 'Enter' && onToggle()} tabIndex={interactive ? 0 : undefined} role={interactive ? 'button' : undefined} aria-label={interactive ? (closed ? 'Open the switch' : 'Close the switch') : undefined} style={{ cursor: interactive ? 'pointer' : undefined }}>
      <rect x={-30} y={-30} width={60} height={46} fill="transparent" />
      <line x1={-18} y1={0} x2={closed ? 18 : 13} y2={closed ? 0 : -17} stroke={COLORS.ink} strokeWidth={4} strokeLinecap="round" style={{ transition: 'all 0.15s' }} />
      <circle cx={-18} cy={0} r={5} fill={COLORS.meter} stroke={COLORS.ink} strokeWidth={2} />
      <circle cx={18} cy={0} r={5} fill={COLORS.meter} stroke={COLORS.ink} strokeWidth={2} />
    </g>
  );
}

function Gap({ color }: { color?: string }) {
  return (
    <g>
      {color && <rect x={-19} y={-5} width={38} height={10} rx={4} fill={color} stroke={COLORS.ink} strokeWidth={1} />}
      <path d="M-26 0 H-20 M-20 -7 V7" stroke={COLORS.ink} strokeWidth={3} strokeLinecap="round" />
      <path d="M26 0 H20 M20 -7 V7" stroke={COLORS.ink} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}
