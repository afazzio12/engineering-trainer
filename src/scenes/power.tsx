/**
 * Pictures for Chapter 4, Power and Energy: energy against time, power as voltage times current,
 * resistor sizes, battery run time, battery packs side by side, a wire warming up, and
 * where a device's power goes.
 */
import { useState } from 'react';
import { alsoDays, efficiency, eventNumber, formatHours, formatTime, joules, plain, runHours, wattHours, wireHeat, type HeatBand, type TimeUnit } from '../sim/power';
import type { SceneEvent } from './LoopScene';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const TAN = 'var(--fig-part-tan)';
const AMBER = '#f59e0b';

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

/** A setting given as one number is fixed; given as a list, the learner can step through it. */
function choices(setting: unknown): number[] {
  return Array.isArray(setting) ? (setting as number[]) : [setting as number];
}
function startOf(setting: unknown, start: unknown): number {
  const list = choices(setting);
  return typeof start === 'number' ? start : list[0];
}

// ---------- Energy = power × time ----------

interface EnergyRow {
  id: string;
  label: string;
  watts: number | number[];
  time: number | number[];
  unit?: TimeUnit;
  startWatts?: number;
  startTime?: number;
}

/**
 * One or more devices, each running at some power for some time, with a bar for the energy it has used.
 *
 * config.rows: the devices ({ id, label, watts, time, unit }). `watts` and `time` are each one number,
 *   or a list the learner can step through (`startWatts` and `startTime` pick where the slider begins).
 *   `unit` is s, min or h (default s).
 * config.hide: true shows "? J" and leaves the bars empty (for questions).
 *
 * Events: "slide", and "joules-<id>-<n>" each time a device's energy changes.
 */
export function EnergyFigure({ config, interactive, onEvent }: FigureProps) {
  const rows = (config?.rows as EnergyRow[] | undefined) ?? [];
  const hide = config?.hide === true;
  const [watts, setWatts] = useState<Record<string, number>>(() => Object.fromEntries(rows.map((r) => [r.id, startOf(r.watts, r.startWatts)])));
  const [time, setTime] = useState<Record<string, number>>(() => Object.fromEntries(rows.map((r) => [r.id, startOf(r.time, r.startTime)])));
  const most = Math.max(...rows.map((r) => joules(Math.max(...choices(r.watts)), Math.max(...choices(r.time)), r.unit ?? 's')));

  return (
    <div className="mx-auto mb-3 w-full max-w-md space-y-2">
      {rows.map((row) => {
        const unit = row.unit ?? 's';
        const w = watts[row.id];
        const t = time[row.id];
        const energy = joules(w, t, unit);
        const change = (nextWatts: number, nextTime: number) => {
          setWatts((old) => ({ ...old, [row.id]: nextWatts }));
          setTime((old) => ({ ...old, [row.id]: nextTime }));
          onEvent?.('slide');
          onEvent?.(`joules-${row.id}-${eventNumber(joules(nextWatts, nextTime, unit))}`);
        };
        return (
          <div key={row.id} className="rounded-xl border border-mist p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{row.label}</span>
              <span className="text-sm text-ink-soft">
                {plain(w)} W for {formatTime(t, unit)}
              </span>
            </div>
            <div className="mt-2 h-4 overflow-hidden rounded-full bg-mist" aria-hidden>
              <div className="h-full rounded-full bg-glow" style={{ width: hide ? 0 : `${(100 * energy) / most}%`, transition: 'width 200ms' }} />
            </div>
            <p className="mt-1 mb-0 text-sm" role="status">
              Energy used: <strong>{hide ? '? J' : `${plain(energy, 0)} J`}</strong>
              {!hide && (
                <span className="text-ink-soft">
                  {' '}
                  ({plain(w)} J each second × {plain(t * (unit === 's' ? 1 : unit === 'min' ? 60 : 3600), 0)} s)
                </span>
              )}
            </p>
            {interactive && (Array.isArray(row.watts) || Array.isArray(row.time)) && (
              <div className="mt-2 flex flex-col gap-2">
                {Array.isArray(row.watts) && <Steps label="Power" values={row.watts} value={w} show={(n) => `${plain(n)} W`} onChange={(n) => change(n, t)} />}
                {Array.isArray(row.time) && <Steps label="Time" values={row.time} value={t} show={(n) => formatTime(n, unit)} onChange={(n) => change(w, n)} />}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Power = voltage × current ----------

/**
 * Power drawn as an area: a rectangle as tall as the voltage and as wide as the current.
 *
 * config.volts and config.amps: each one number, or a list the learner can step through
 *   (`startVolts` and `startAmps` pick where the sliders begin).
 * config.hide: true shows "? W" in place of the power (for questions).
 *
 * Events: "slide", "pv-<volts>-<amps>" and "power-<watts>" on every change.
 */
export function PowerFigure({ config, interactive, onEvent }: FigureProps) {
  const hide = config?.hide === true;
  const voltList = choices(config?.volts);
  const ampList = choices(config?.amps);
  const [volts, setVolts] = useState(startOf(config?.volts, config?.startVolts));
  const [amps, setAmps] = useState(startOf(config?.amps, config?.startAmps));
  const maxVolts = Math.max(...voltList);
  const maxAmps = Math.max(...ampList);
  const watts = volts * amps;

  const LEFT = 78;
  const BASE = 176;
  const WIDE = 250;
  const TALL = 140;
  const w = (WIDE * amps) / maxAmps;
  const h = (TALL * volts) / maxVolts;
  const change = (nextVolts: number, nextAmps: number) => {
    setVolts(nextVolts);
    setAmps(nextAmps);
    onEvent?.('slide');
    onEvent?.(`pv-${eventNumber(nextVolts)}-${eventNumber(nextAmps)}`);
    onEvent?.(`power-${eventNumber(nextVolts * nextAmps)}`);
  };

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 214" className="mx-auto block w-full" role="img" aria-label={`A rectangle ${plain(volts)} volts tall and ${plain(amps)} amps wide. Its area stands for the power${hide ? '' : `, ${plain(watts)} watts`}.`}>
        {/* the two axes */}
        <path d={`M${LEFT} ${BASE - TALL - 14} V${BASE} H${LEFT + WIDE + 16}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M${LEFT - 5} ${BASE - TALL - 8} L${LEFT} ${BASE - TALL - 16} L${LEFT + 5} ${BASE - TALL - 8}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M${LEFT + WIDE + 10} ${BASE - 5} L${LEFT + WIDE + 18} ${BASE} L${LEFT + WIDE + 10} ${BASE + 5}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        {/* the area */}
        <rect x={LEFT} y={BASE - h} width={w} height={h} fill={AMBER} fillOpacity={0.55} stroke={INK} strokeWidth={2} style={{ transition: 'all 200ms' }} />
        {w > 84 && h > 30 && (
          <text x={LEFT + w / 2} y={BASE - h / 2 + 6} textAnchor="middle" fontSize={18} fontWeight={700} fill={INK}>
            {hide ? '? W' : `${plain(watts)} W`}
          </text>
        )}
        <text x={LEFT - 10} y={BASE - h + 5} textAnchor="end" fontSize={14} fontWeight={700} fill={INK}>
          {plain(volts)} V
        </text>
        <text x={LEFT + w} y={BASE + 18} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK}>
          {plain(amps)} A
        </text>
        <text x={LEFT - 10} y={BASE - TALL - 18} textAnchor="end" fontSize={12} fill={INK} opacity={0.75}>
          voltage
        </text>
        <text x={LEFT + WIDE + 16} y={BASE + 34} textAnchor="end" fontSize={12} fill={INK} opacity={0.75}>
          current
        </text>
      </svg>
      <p className="mt-0 mb-0 text-center text-sm" role="status">
        {plain(volts)} V × {plain(amps)} A = <strong>{hide ? '? W' : `${plain(watts)} W`}</strong>
      </p>
      {interactive && (voltList.length > 1 || ampList.length > 1) && (
        <div className="mt-2 flex flex-col gap-2">
          {voltList.length > 1 && <Steps label="Voltage" values={voltList} value={volts} show={(n) => `${plain(n)} V`} onChange={(n) => change(n, amps)} />}
          {ampList.length > 1 && <Steps label="Current" values={ampList} value={amps} show={(n) => `${plain(n)} A`} onChange={(n) => change(volts, n)} />}
        </div>
      )}
    </div>
  );
}

// ---------- Resistor sizes ----------

const RATING_NAMES: Record<string, string> = { '0.125': '⅛ W', '0.25': '¼ W', '0.5': '½ W' };
const ratingName = (watts: number) => RATING_NAMES[String(watts)] ?? `${plain(watts)} W`;

/**
 * A row of resistors of the same resistance and growing size, each labeled with the power it can handle.
 *
 * config.watts: the ratings to draw, smallest first (default ⅛, ¼, ½, 1 and 2 W; up to five).
 * config.highlight: one rating to pick out.
 * config.letters: true labels them P, Q, R… in place of their ratings (for questions).
 */
export function RatingsFigure({ config }: FigureProps) {
  const ratings = ((config?.watts as number[] | undefined) ?? [0.125, 0.25, 0.5, 1, 2]).slice(0, 5);
  const highlight = config?.highlight as number | undefined;
  const letters = config?.letters === true;
  const slot = 380 / ratings.length;
  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 112" className="mx-auto block w-full" role="img" aria-label={`${ratings.length} resistors of growing size${letters ? '' : `, rated ${ratings.map(ratingName).join(', ')}`}. A bigger body can get rid of more heat.`}>
        {ratings.map((watts, i) => {
          // Sizes grow with the square root of the rating, the way real parts roughly do.
          const size = Math.sqrt(watts / 0.125);
          const long = Math.min(slot - 18, 18 * size);
          const tall = 7 * size;
          const cx = 10 + slot * (i + 0.5);
          const cy = 46;
          const picked = highlight === watts;
          return (
            <g key={watts}>
              <line x1={cx - slot / 2 + 4} y1={cy} x2={cx + slot / 2 - 4} y2={cy} stroke={INK} strokeWidth={1.5 + 0.35 * size} strokeLinecap="round" />
              <rect x={cx - long / 2} y={cy - tall / 2} width={long} height={tall} rx={tall / 3} fill={TAN} stroke={INK} strokeWidth={picked ? 3 : 1.8} />
              {[0.26, 0.42, 0.58].map((f) => (
                <line key={f} x1={cx - long / 2 + long * f} y1={cy - tall / 2 + 1} x2={cx - long / 2 + long * f} y2={cy + tall / 2 - 1} stroke={INK} strokeWidth={Math.max(1.2, long / 18)} opacity={0.55} />
              ))}
              <text x={cx} y={98} textAnchor="middle" fontSize={15} fontWeight={picked ? 800 : 600} fill={INK}>
                {letters ? 'PQRST'[i] : ratingName(watts)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ---------- Battery run time ----------

/**
 * A battery, the current being drawn from it, and how long it will last.
 *
 * config.capacity (mAh) and config.current (mA): each one number, or a list the learner can step through
 *   (`startCapacity` and `startCurrent` pick where the sliders begin).
 * config.label: what the battery is (default "Battery").  config.load: what it is running (default "circuit").
 * config.margin: a fraction such as 0.8. Adds a second line with the run time a careful designer would count on.
 * config.hide: true shows "?" in place of the run time (for questions).
 *
 * Events: "slide", "drain-<mAh>-<mA>" and "hours-<n>" on every change.
 */
export function RuntimeFigure({ config, interactive, onEvent }: FigureProps) {
  const hide = config?.hide === true;
  const label = (config?.label as string | undefined) ?? 'Battery';
  const load = (config?.load as string | undefined) ?? 'circuit';
  const margin = config?.margin as number | undefined;
  const capacityList = choices(config?.capacity);
  const currentList = choices(config?.current);
  const [capacity, setCapacity] = useState(startOf(config?.capacity, config?.startCapacity));
  const [current, setCurrent] = useState(startOf(config?.current, config?.startCurrent));
  const hours = runHours(capacity, current);
  const days = alsoDays(hours);
  const full = capacity / Math.max(...capacityList);
  const flow = current / Math.max(...currentList);
  const change = (nextCapacity: number, nextCurrent: number) => {
    setCapacity(nextCapacity);
    setCurrent(nextCurrent);
    onEvent?.('slide');
    onEvent?.(`drain-${eventNumber(nextCapacity)}-${eventNumber(nextCurrent)}`);
    onEvent?.(`hours-${eventNumber(runHours(nextCapacity, nextCurrent))}`);
  };

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 128" className="mx-auto block w-full" role="img" aria-label={`${label} holding ${plain(capacity)} milliamp-hours, supplying ${plain(current)} milliamps to a ${load}${hide ? '' : `. It lasts ${formatHours(hours)}`}.`}>
        {/* the battery, filled in proportion to its capacity */}
        <rect x={24} y={34} width={132} height={64} rx={9} fill={FACE} stroke={INK} strokeWidth={2.5} />
        <rect x={156} y={52} width={9} height={28} rx={3} fill={INK} />
        <rect x={29} y={39} width={122 * full} height={54} rx={5} fill={AMBER} fillOpacity={0.35} style={{ transition: 'width 200ms' }} />
        <text x={90} y={24} textAnchor="middle" fontSize={13} fontWeight={600} fill={INK}>
          {label}
        </text>
        <text x={90} y={72} textAnchor="middle" fontSize={17} fontWeight={700} fill={INK}>
          {plain(capacity)} mAh
        </text>
        {/* the current, drawn thicker the more is taken */}
        <line x1={176} y1={66} x2={262} y2={66} stroke={INK} strokeWidth={2 + 7 * flow} style={{ transition: 'stroke-width 200ms' }} />
        <path d="M260 52 L282 66 L260 80 Z" fill={INK} />
        <text x={226} y={42} textAnchor="middle" fontSize={15} fontWeight={700} fill={INK}>
          {plain(current)} mA
        </text>
        {/* what it runs */}
        <rect x={292} y={40} width={86} height={52} rx={9} fill={TAN} stroke={INK} strokeWidth={2.5} />
        <text x={335} y={71} textAnchor="middle" fontSize={14} fontWeight={600} fill={INK}>
          {load}
        </text>
      </svg>
      <p className="mt-0 mb-0 text-center text-sm" role="status">
        {plain(capacity)} mAh ÷ {plain(current)} mA = <strong>{hide ? '? hours' : formatHours(hours)}</strong>
        {!hide && days ? ` (${days})` : ''}
      </p>
      {!hide && margin !== undefined && (
        <p className="mt-1 mb-0 text-center text-sm text-ink-soft">
          Counting on {plain(margin * 100, 0)}% of that: about <strong>{formatHours(hours * margin)}</strong>
        </p>
      )}
      {interactive && (capacityList.length > 1 || currentList.length > 1) && (
        <div className="mt-2 flex flex-col gap-2">
          {capacityList.length > 1 && <Steps label="Capacity" values={capacityList} value={capacity} show={(n) => `${plain(n)} mAh`} onChange={(n) => change(n, current)} />}
          {currentList.length > 1 && <Steps label="Current drawn" values={currentList} value={current} show={(n) => `${plain(n)} mA`} onChange={(n) => change(capacity, n)} />}
        </div>
      )}
    </div>
  );
}

// ---------- Batteries side by side ----------

interface Pack {
  id: string;
  label: string;
  volts: number;
  mah: number;
}

/**
 * Batteries compared by what they hold.
 *
 * config.packs: the batteries ({ id, label, volts, mah }).
 * config.show: 'wh' (default) compares energy in watt-hours; 'mah' compares capacity only.
 * config.tap: true starts with each battery's energy covered, and a button uncovers it.
 * config.hide: true shows "? Wh" and leaves the bars empty (for questions).
 *
 * Events: "reveal-<id>" when a battery's energy is uncovered, and "revealed-all" once they all are.
 */
export function PacksFigure({ config, interactive, onEvent }: FigureProps) {
  const packs = (config?.packs as Pack[] | undefined) ?? [];
  const byCapacity = config?.show === 'mah';
  const hide = config?.hide === true;
  const tap = config?.tap === true && interactive;
  const [seen, setSeen] = useState<string[]>([]);
  const size = (p: Pack) => (byCapacity ? p.mah : wattHours(p.volts, p.mah));
  const most = Math.max(...packs.map(size));

  return (
    <div className="mx-auto mb-3 w-full max-w-md space-y-2">
      {packs.map((pack) => {
        const covered = hide || (tap && !seen.includes(pack.id));
        return (
          <div key={pack.id} className="rounded-xl border border-mist p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{pack.label}</span>
              <span className="text-sm text-ink-soft">
                {plain(pack.volts)} V · {plain(pack.mah)} mAh
              </span>
            </div>
            <div className="mt-2 h-4 overflow-hidden rounded-full bg-mist" aria-hidden>
              <div className="h-full rounded-full bg-leaf" style={{ width: covered ? 0 : `${(100 * size(pack)) / most}%`, transition: 'width 250ms' }} />
            </div>
            {!byCapacity && (
              <p className="mt-1 mb-0 text-sm" role="status">
                Energy: {plain(pack.volts)} V × {plain(pack.mah / 1000, 3)} Ah = <strong>{covered ? '? Wh' : `${plain(wattHours(pack.volts, pack.mah))} Wh`}</strong>
              </p>
            )}
            {tap && !seen.includes(pack.id) && (
              <button
                className="mt-2 rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium"
                onClick={() => {
                  const next = [...seen, pack.id];
                  setSeen(next);
                  onEvent?.(`reveal-${pack.id}`);
                  if (next.length === packs.length) onEvent?.('revealed-all');
                }}
              >
                Work out its energy
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------- A wire warming up ----------

const BAND_WORDS: Record<HeatBand, string> = {
  cool: 'It stays cool.',
  warm: 'It feels warm.',
  hot: 'It is hot to the touch.',
  danger: 'Too hot. Ordinary insulation softens and can melt.',
};

/** Copper at room temperature, shading toward red as it heats. */
function wireColor(celsius: number): string {
  const t = Math.max(0, Math.min(1, (celsius - 30) / 90));
  const mix = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `rgb(${mix(201, 255)}, ${mix(123, 59)}, ${mix(61, 31)})`;
}

/**
 * One meter of copper wire carrying a current, with the heat it makes and roughly how warm it gets.
 *
 * config.amps: the currents the learner can choose.  config.areas: the wire sizes, in mm² of cross-section.
 * config.startAmps, config.startArea: where the sliders begin. Either list may be a single number.
 * config.hide: true hides the heat and the temperature (for questions).
 *
 * Events: "slide", "wire-<amps>-<area>" and "temp-<cool|warm|hot|danger>" on every change.
 */
export function HeatFigure({ config, interactive, onEvent }: FigureProps) {
  const hide = config?.hide === true;
  const ampList = choices(config?.amps);
  const areaList = choices(config?.areas);
  const [amps, setAmps] = useState(startOf(config?.amps, config?.startAmps));
  const [area, setArea] = useState(startOf(config?.areas, config?.startArea));
  const heat = wireHeat(amps, area);
  const thick = 8 * Math.sqrt(area / 0.5);
  const waves = hide ? 0 : heat.band === 'danger' ? 5 : heat.band === 'hot' ? 3 : heat.band === 'warm' ? 1 : 0;
  const change = (nextAmps: number, nextArea: number) => {
    setAmps(nextAmps);
    setArea(nextArea);
    onEvent?.('slide');
    onEvent?.(`wire-${eventNumber(nextAmps)}-${eventNumber(nextArea)}`);
    onEvent?.(`temp-${wireHeat(nextAmps, nextArea).band}`);
  };

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 112" className="mx-auto block w-full" role="img" aria-label={`A copper wire ${plain(area)} square millimeters in cross-section, carrying ${plain(amps)} amps${hide ? '' : `. ${BAND_WORDS[heat.band]}`}`}>
        {!hide && heat.band !== 'cool' && <line x1={48} y1={66} x2={352} y2={66} stroke={heat.band === 'warm' ? AMBER : '#ef4444'} strokeWidth={thick + 18} strokeLinecap="round" opacity={heat.band === 'danger' ? 0.4 : 0.22} />}
        <line x1={48} y1={66} x2={352} y2={66} stroke={INK} strokeWidth={thick + 3} strokeLinecap="round" />
        <line x1={48} y1={66} x2={352} y2={66} stroke={hide ? wireColor(20) : wireColor(heat.celsius)} strokeWidth={thick} strokeLinecap="round" style={{ transition: 'stroke 200ms' }} />
        {Array.from({ length: waves }, (_, i) => {
          const x = 200 + (i - (waves - 1) / 2) * 52;
          return <path key={i} d={`M${x} ${48 - thick / 2} q6 -6 0 -12 q-6 -6 0 -12`} fill="none" stroke="#ef4444" strokeWidth={2.5} strokeLinecap="round" />;
        })}
        <text x={48} y={102} fontSize={14} fontWeight={700} fill={INK}>
          {plain(amps)} A →
        </text>
        <text x={352} y={102} textAnchor="end" fontSize={14} fontWeight={700} fill={INK}>
          {plain(area)} mm² copper
        </text>
      </svg>
      <div className="mx-auto max-w-xs text-sm" role="status">
        <p className="mt-0 mb-0">
          Resistance of each meter: <strong>{plain(heat.ohms, 3)} Ω</strong>
        </p>
        <p className="mt-0.5 mb-0">
          Heat made in each meter: <strong>{hide ? '? W' : `${plain(heat.watts)} W`}</strong>
        </p>
        {!hide && (
          <p className="mt-0.5 mb-0">
            Settles at roughly <strong>{plain(Math.round(heat.celsius), 0)} °C</strong>. {BAND_WORDS[heat.band]}
          </p>
        )}
      </div>
      {interactive && (ampList.length > 1 || areaList.length > 1) && (
        <div className="mt-2 flex flex-col gap-2">
          {ampList.length > 1 && <Steps label="Current" values={ampList} value={amps} show={(n) => `${plain(n)} A`} onChange={(n) => change(n, area)} />}
          {areaList.length > 1 && <Steps label="Wire thickness" values={areaList} value={area} show={(n) => `${plain(n)} mm²`} onChange={(n) => change(amps, n)} />}
        </div>
      )}
    </div>
  );
}

// ---------- Where a device's power goes ----------

interface Device {
  id: string;
  label: string;
  /** Power going in, in watts. */
  input: number;
  /** The part of it that does the job, in watts. */
  useful: number;
  /** What the useful part is: "light", "motion", "sound"… */
  as: string;
}

/**
 * Devices drawn as bars: the whole bar is the power going in, split into the useful part and the heat.
 *
 * config.devices: ({ id, label, input, useful, as }), in watts. `as` names the useful output ("light").
 * config.tap: true starts with each split covered, and a button uncovers it.
 * config.hide: true shows "?" in place of each efficiency (for questions).
 *
 * Events: "device-<id>" when a device's split is uncovered.
 */
export function SplitFigure({ config, interactive, onEvent }: FigureProps) {
  const devices = (config?.devices as Device[] | undefined) ?? [];
  const hide = config?.hide === true;
  const tap = config?.tap === true && interactive;
  const [seen, setSeen] = useState<string[]>([]);
  const most = Math.max(...devices.map((d) => d.input));

  return (
    <div className="mx-auto mb-3 w-full max-w-md space-y-2">
      {devices.map((d) => {
        const covered = tap && !seen.includes(d.id);
        const heat = d.input - d.useful;
        return (
          <div key={d.id} className="rounded-xl border border-mist p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{d.label}</span>
              <span className="text-sm text-ink-soft">{plain(d.input)} W going in</span>
            </div>
            <div className="mt-2 flex h-4 overflow-hidden rounded-full bg-mist" style={{ width: `${Math.max(12, (100 * d.input) / most)}%` }} aria-hidden>
              {!covered && <div className="h-full bg-leaf" style={{ width: `${(100 * d.useful) / d.input}%` }} />}
              {!covered && <div className="h-full flex-1 bg-clay" />}
            </div>
            {!covered && (
              <p className="mt-1 mb-0 text-sm" role="status">
                <span className="font-semibold text-leaf">
                  {plain(d.useful)} W of {d.as}
                </span>
                {' + '}
                <span className="font-semibold text-clay">{plain(heat)} W of heat</span>
                <br />
                Efficiency: {plain(d.useful)} ÷ {plain(d.input)} = <strong>{hide ? '?' : `${plain(efficiency(d.input, d.useful), 1)}%`}</strong>
              </p>
            )}
            {covered && (
              <button
                className="mt-2 rounded-full border border-mist bg-card px-4 py-2 text-sm font-medium"
                onClick={() => {
                  setSeen([...seen, d.id]);
                  onEvent?.(`device-${d.id}`);
                }}
              >
                See where it goes
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
