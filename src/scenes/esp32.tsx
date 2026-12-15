import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SceneEvent } from './LoopScene';
import { SymbolShape } from './schematic';
import {
  BLINK_POWERS,
  BLINK_POWER_BUTTONS,
  BLOCKS,
  BLOCK_NAMES,
  BOARD_PARTS,
  DEFAULT_POWER_SETUPS,
  GADGETS,
  JOB_NAMES,
  PART_INFO,
  PINS,
  PIN_JOBS,
  POWER_VERDICT_NAMES,
  blinkAt,
  blinkPowerEvent,
  boardPinOf,
  groundFor,
  keyOfName,
  pinKey,
  pinVerdict,
  powerSetup,
  restartsOn,
  wireOutcome,
  wireSource,
  wrongReason,
  DEVICES,
  type BlinkPower,
  type Block,
  type BoardMode,
  type BoardPart,
  type BoardPin,
  type Device,
  type GadgetPart,
  type PinJob,
  type PowerSegment,
  type PowerSetup,
  type Verdict,
  type WireSource,
} from '../sim/esp32';

const INK = 'var(--fig-ink)';
const FACE = 'var(--fig-face)';
const PART = 'var(--fig-part)';
const TAN = 'var(--fig-part-tan)';
const BLUE = 'var(--fig-blue)';
const RED = 'var(--fig-red)';
const GREEN = 'var(--color-leaf)';
const AMBER = '#f59e0b';
const AMBER_TEXT = 'var(--fig-amber-text)';

type Config = Record<string, unknown> | undefined;

interface FigureProps {
  config: Config;
  interactive: boolean;
  onEvent?: SceneEvent;
}

/** One of a group of buttons where exactly one is chosen. */
function Choice({ chosen, onClick, children }: { chosen: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-pressed={chosen} onClick={onClick} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${chosen ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card text-ink'}`}>
      {children}
    </button>
  );
}

/** A plain button that does something once. */
function Action({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full border border-mist bg-card px-4 py-1.5 text-sm font-medium text-ink">
      {children}
    </button>
  );
}

/** Makes an SVG group act as a button for mouse, touch and keyboard. */
function tappable(onTap: () => void, label: string, pressed?: boolean) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    'aria-pressed': pressed,
    style: { cursor: 'pointer' },
    onClick: onTap,
    onKeyDown: (e: { key: string; preventDefault: () => void }) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onTap();
      }
    },
  } as const;
}

/** Dashes that march along a path, to show which way power is going. */
function Flow({ d, color = BLUE }: { d: string; color?: string }) {
  return (
    <path d={d} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="6 9" opacity={0.9}>
      <animate attributeName="stroke-dashoffset" from={15} to={0} dur="0.5s" repeatCount="indefinite" />
    </path>
  );
}

// ---------- The board drawing ----------

const PIN_TOP = 74;
const PITCH = 20;
const LEFT_X = 112;
const RIGHT_X = 288;
const BOARD_HEIGHT = 494;
const WITH_SOURCE_HEIGHT = 560;

const pinY = (pin: BoardPin) => PIN_TOP + pin.row * PITCH;
const pinX = (pin: BoardPin) => (pin.side === 'left' ? LEFT_X : RIGHT_X);

/** Each part's outline, used for drawing emphasis and for tap areas. */
const PART_BOX: Record<BoardPart, [number, number, number, number]> = {
  antenna: [130, 8, 140, 58],
  module: [130, 66, 140, 160],
  serial: [174, 258, 52, 52],
  regulator: [132, 316, 46, 46],
  led: [226, 326, 34, 26],
  en: [132, 384, 36, 46],
  boot: [228, 384, 46, 46],
  usb: [176, 434, 48, 54],
  pins: [20, 62, 104, 384],
};

type PinLook = 'selected' | 'found' | 'good' | 'caution' | 'bad' | 'damaged' | 'used';
const LOOK_FILL: Record<PinLook, string> = { selected: INK, found: GREEN, good: GREEN, caution: AMBER, bad: RED, damaged: RED, used: BLUE };

interface BoardProps {
  /** Pin names and part ids to draw emphasized. */
  highlight: string[];
  /** Parts that can be tapped, and what a tap does. */
  onPart?: (part: BoardPart) => void;
  tapParts?: BoardPart[];
  doneParts?: BoardPart[];
  onPin?: (pin: BoardPin) => void;
  pinLook?: (pin: BoardPin) => PinLook | undefined;
  /** Pins with a wire leaving to the right: their name is drawn above the wire. */
  wired?: BoardPin[];
  /** [top, bottom]: right-row labels between these heights are left off, to make room for wiring. */
  clearRight?: [number, number];
  powered: boolean;
  height: number;
  /** Moves the view to the right, for drawings with wiring beside the board: the left edge has spare room. */
  shiftX?: number;
  label: string;
  /** Drawn on the board, under its parts: power traces. */
  under?: ReactNode;
  /** Drawn on top: things wired to the board. */
  over?: ReactNode;
}

/** A pad: a ring with a hole, colored by its look. */
function Pad({ pin, look, lit }: { pin: BoardPin; look?: PinLook; lit: boolean }) {
  const x = pinX(pin);
  const y = pinY(pin);
  const fill = look ? LOOK_FILL[look] : lit ? AMBER : FACE;
  return (
    <g>
      {look === 'selected' && <circle cx={x} cy={y} r={10} fill="none" stroke={INK} strokeWidth={2.2} />}
      <circle cx={x} cy={y} r={6.5} fill={fill} stroke={INK} strokeWidth={1.8} />
      {look === 'damaged' ? (
        <path d={`M${x - 4} ${y - 4} L${x + 4} ${y + 4} M${x + 4} ${y - 4} L${x - 4} ${y + 4}`} stroke={FACE} strokeWidth={2.2} strokeLinecap="round" />
      ) : (
        <circle cx={x} cy={y} r={2.2} fill={look || lit ? FACE : INK} opacity={0.8} />
      )}
    </g>
  );
}

/** The ESP32 dev board, seen from above with the antenna at the top and the USB socket at the bottom. */
function Board({ highlight, onPart, tapParts = [], doneParts = [], onPin, pinLook, wired = [], clearRight, powered, height, shiftX = 0, label, under, over }: BoardProps) {
  const litPart = (p: BoardPart) => highlight.includes(p);
  const litKeys = highlight.map((h) => keyOfName(h)).filter((k): k is string => k !== null);
  const litPin = (pin: BoardPin) => litKeys.includes(pinKey(pin));
  const showLabel = (pin: BoardPin) => pin.side === 'left' || wired.includes(pin) || !clearRight || pinY(pin) < clearRight[0] || pinY(pin) > clearRight[1];

  return (
    <svg viewBox={`${shiftX} 0 400 ${height}`} className="mx-auto block w-full" role="group" aria-label={label}>
      {/* The circuit board. */}
      <rect x={100} y={26} width={200} height={448} rx={10} fill={PART} stroke={INK} strokeWidth={2.2} />
      {/* Mounting holes. */}
      {[
        [110, 36],
        [290, 36],
        [110, 464],
        [290, 464],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={3.5} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.5} />
      ))}
      {under}

      {/* The module: printed antenna on top, metal can below. */}
      <rect x={130} y={8} width={140} height={218} rx={4} fill={TAN} stroke={INK} strokeWidth={2} />
      <path d="M144 56 V20 H164 V48 H180 V20 H196 V48 H212 V20 H228 V48 H244 V20 H256" fill="none" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" opacity={0.75} />
      <rect x={138} y={70} width={124} height={148} rx={5} fill={FACE} stroke={INK} strokeWidth={2} />
      <path d="M146 80 H254 M146 208 H254" stroke={INK} strokeWidth={1} opacity={0.3} />

      {/* The USB-to-serial chip. */}
      <rect x={180} y={264} width={40} height={40} rx={3} fill={INK} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${186 + i * 9} 260 V264 M${186 + i * 9} 304 V308 M176 ${270 + i * 9} H180 M220 ${270 + i * 9} H224`} stroke={INK} strokeWidth={1.6} />
      ))}

      {/* The 3.3 V regulator: a body with a metal tab and three legs. */}
      <rect x={142} y={320} width={26} height={9} fill={TAN} stroke={INK} strokeWidth={1.6} />
      <rect x={138} y={329} width={34} height={23} rx={2} fill={INK} />
      <path d="M145 352 V358 M155 352 V358 M165 352 V358" stroke={INK} strokeWidth={2} />

      {/* The power LED. */}
      {powered && <circle cx={243} cy={339} r={12} fill={RED} opacity={0.25} />}
      <rect x={236} y={334} width={14} height={10} rx={2} fill={powered ? RED : FACE} stroke={INK} strokeWidth={1.6} />

      {/* EN and BOOT buttons. */}
      {[
        [150, 'EN'],
        [250, 'BOOT'],
      ].map(([x, name]) => (
        <g key={name}>
          <text x={x} y={394} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK}>
            {name}
          </text>
          <rect x={(x as number) - 14} y={400} width={28} height={26} rx={3} fill={FACE} stroke={INK} strokeWidth={1.8} />
          <circle cx={x} cy={413} r={7.5} fill={TAN} stroke={INK} strokeWidth={1.6} />
        </g>
      ))}

      {/* The USB socket, sticking out past the bottom edge. */}
      <rect x={178} y={436} width={44} height={50} rx={4} fill={FACE} stroke={INK} strokeWidth={2.2} />
      <rect x={188} y={470} width={24} height={9} rx={2} fill={INK} opacity={0.75} />

      {/* Emphasis on parts the lesson points at. */}
      {BOARD_PARTS.filter((p) => litPart(p) || doneParts.includes(p)).map((p) => {
        const [x, y, w, h] = PART_BOX[p];
        if (p === 'pins')
          return (
            <g key={p}>
              <rect x={104} y={62} width={16} height={384} rx={8} fill="none" stroke={doneParts.includes(p) ? GREEN : AMBER} strokeWidth={3} />
              <rect x={280} y={62} width={16} height={384} rx={8} fill="none" stroke={doneParts.includes(p) ? GREEN : AMBER} strokeWidth={3} />
            </g>
          );
        return <rect key={p} x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={7} fill="none" stroke={doneParts.includes(p) ? GREEN : AMBER} strokeWidth={3} />;
      })}

      {/* The pins and their labels. */}
      {PINS.map((pin) => (
        <Pad key={`${pin.side}-${pin.row}`} pin={pin} look={pinLook?.(pin)} lit={litPin(pin)} />
      ))}
      {PINS.filter(showLabel).map((pin) => {
        const onWire = wired.includes(pin);
        return (
          <text
            key={`t-${pin.side}-${pin.row}`}
            x={pin.side === 'left' ? 96 : 304}
            y={pinY(pin) + (onWire ? -5 : 4)}
            textAnchor={pin.side === 'left' ? 'end' : 'start'}
            fontSize={onWire ? 11 : 12}
            fontWeight={litPin(pin) || pinLook?.(pin) || pin.kind !== 'gpio' ? 700 : 500}
            fill={INK}
          >
            {onWire && pin.gpio !== null ? pin.label : pin.printed}
          </text>
        );
      })}

      {over}

      {/* Tap areas, on top of everything. */}
      {onPart &&
        tapParts.map((p) => {
          const info = PART_INFO[p];
          if (p === 'pins')
            return (
              <g key={p} {...tappable(() => onPart(p), info.name)}>
                <rect x={20} y={62} width={104} height={384} fill="transparent" />
                <rect x={276} y={62} width={104} height={384} fill="transparent" />
              </g>
            );
          const [x, y, w, h] = PART_BOX[p];
          return (
            <g key={p} {...tappable(() => onPart(p), info.name)}>
              <rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} fill="transparent" />
            </g>
          );
        })}
      {onPin &&
        PINS.map((pin) => (
          <g key={`h-${pin.side}-${pin.row}`} {...tappable(() => onPin(pin), pin.label === 'GND' ? 'GND pin' : `Pin ${pin.printed}`)}>
            <rect x={pin.side === 'left' ? 24 : 278} y={pinY(pin) - PITCH / 2} width={98} height={PITCH} fill="transparent" />
          </g>
        ))}
    </svg>
  );
}

/** A small labeled box: something wired to the board. */
function Thing({ x, y, w, h, lines, color = INK }: { x: number; y: number; w: number; h: number; lines: string[]; color?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={FACE} stroke={color} strokeWidth={2} />
      {lines.map((t, i) => (
        <text key={t} x={x + w / 2} y={y + h / 2 + 4 + (i - (lines.length - 1) / 2) * 14} textAnchor="middle" fontSize={11} fontWeight={i === 0 ? 700 : 400} fill={color}>
          {t}
        </text>
      ))}
    </g>
  );
}

/** A laptop, a charger or a power bank under the board, with its USB cable; or a cable lying unplugged. */
function UsbSource({ what }: { what: 'laptop' | 'charger' | 'power-bank' | 'none' }) {
  const cable = <path d="M200 486 V504" stroke={INK} strokeWidth={4} strokeLinecap="round" />;
  if (what === 'none')
    return (
      <g>
        <rect x={190} y={510} width={20} height={14} rx={2} fill={FACE} stroke={INK} strokeWidth={1.8} />
        <path d="M200 524 C200 540 240 536 262 548" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <text x={270} y={524} fontSize={11} fill={INK}>
          cable unplugged
        </text>
      </g>
    );
  if (what === 'laptop')
    return (
      <g>
        {cable}
        <rect x={168} y={504} width={64} height={36} rx={3} fill={FACE} stroke={INK} strokeWidth={2} />
        <rect x={174} y={509} width={52} height={26} rx={1} fill={BLUE} opacity={0.25} />
        <path d="M156 540 H244 L238 550 H162 Z" fill={TAN} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <text x={252} y={530} fontSize={11} fill={INK}>
          laptop
        </text>
      </g>
    );
  if (what === 'charger')
    return (
      <g>
        {cable}
        <rect x={180} y={504} width={40} height={34} rx={5} fill={FACE} stroke={INK} strokeWidth={2} />
        <path d="M192 538 V550 M208 538 V550" stroke={INK} strokeWidth={3.2} strokeLinecap="round" />
        <text x={228} y={526} fontSize={11} fill={INK}>
          USB charger
        </text>
      </g>
    );
  return (
    <g>
      {cable}
      <rect x={164} y={504} width={72} height={34} rx={8} fill={FACE} stroke={INK} strokeWidth={2} />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={184 + i * 11} cy={530} r={3} fill={GREEN} />
      ))}
      <text x={244} y={526} fontSize={11} fill={INK}>
        power bank
      </text>
    </g>
  );
}

// ---------- The power paths ----------

const SEGMENT_PATH: Record<PowerSegment, string> = {
  usb: 'M200 438 V380',
  rail5: 'M200 380 H124',
  'pin5-in': 'M118 434 H124 V380',
  'pin5-out': 'M124 380 V434 H118',
  reg: 'M155 380 V322',
  rail3: 'M155 322 V244 H124',
  chip: 'M155 244 H200 V228',
  'pin3-in': 'M118 74 H124 V244',
  'pin3-out': 'M124 244 V74 H118',
};

/** The traces on the board, faint, so the lit path has something to follow. */
function Traces() {
  return <path d="M200 438 V380 H124 V434 H118 M155 380 V322 M155 358 V380 M155 322 V244 H124 V74 H118 M155 244 H200 V228" fill="none" stroke={INK} strokeWidth={2} opacity={0.25} strokeLinejoin="round" />;
}

const PIN_THING: Record<string, string[]> = {
  supply5: ['5 V', 'supply'],
  battery9: ['9 V', 'battery'],
  module5: ['5 V', 'module'],
  supply3: ['3.3 V', 'supply'],
  sensor: ['small', 'sensor'],
  motor: ['motor'],
};

const VERDICT_COLOR: Record<string, string> = { fine: GREEN, caution: AMBER_TEXT, never: RED, good: GREEN, bad: RED, safe: GREEN, damaged: RED, unreliable: AMBER_TEXT };

// ---------- 1. Tour ----------

function TourBoard({ config, interactive, onEvent, highlight }: FigureProps & { highlight: string[] }) {
  const parts = (Array.isArray(config?.parts) ? config.parts : BOARD_PARTS) as BoardPart[];
  const hide = config?.hide === true;
  const live = interactive && config?.still !== true;
  const [seen, setSeen] = useState<BoardPart[]>([]);
  const [last, setLast] = useState<BoardPart | null>(null);

  function tap(p: BoardPart) {
    setLast(p);
    onEvent?.(`named-${p}`);
    if (!seen.includes(p)) {
      const next = [...seen, p];
      setSeen(next);
      if (parts.every((q) => next.includes(q))) onEvent?.('named-all');
    }
  }

  const label = `An ESP32 dev board seen from above: the metal-can module with its printed antenna at the top, two rows of pins down the sides, the USB-to-serial chip, the 3.3 V regulator, the power LED, the EN and BOOT buttons, and the USB socket at the bottom.`;
  return (
    <>
      <Board highlight={highlight} onPart={live ? tap : undefined} tapParts={parts} doneParts={hide ? [] : seen} powered={false} height={BOARD_HEIGHT} label={label} />
      {live && (
        <div className="mx-auto mt-2 w-full max-w-xs rounded-xl border border-mist bg-card p-3 text-sm" role="status">
          {last && !hide ? (
            <>
              <strong className="block">{PART_INFO[last].name}</strong>
              {PART_INFO[last].job}
            </>
          ) : (
            <span className="text-ink-soft">{`Tap a part of the board to see its name and job. ${parts.length > 1 ? `Found ${seen.length} of ${parts.length}.` : ''}`}</span>
          )}
        </div>
      )}
    </>
  );
}

// ---------- 2. Pins ----------

const VERDICT_WORD: Record<Verdict, string> = { good: 'Good choice', caution: 'Works, with care', bad: 'Bad choice' };

function PinsBoard({ config, interactive, onEvent, highlight }: FigureProps & { highlight: string[] }) {
  const find = Array.isArray(config?.find) ? (config.find as string[]) : [];
  const findKeys = find.map((f) => keyOfName(f) ?? f);
  const job = PIN_JOBS.includes(config?.job as PinJob) ? (config?.job as PinJob) : null;
  const hide = config?.hide === true;
  const live = interactive && config?.still !== true;
  const [picked, setPicked] = useState<BoardPin | null>(null);
  const [found, setFound] = useState<string[]>([]);

  function tap(pin: BoardPin) {
    const key = pinKey(pin);
    setPicked(pin);
    onEvent?.(`pin-${key}`);
    if (job) {
      onEvent?.(`picked-${key}`);
      onEvent?.(`chose-${pinVerdict(pin, job).verdict}`);
    }
    if (findKeys.includes(key) && !found.includes(key)) {
      const next = [...found, key];
      setFound(next);
      onEvent?.(`found-${key}`);
      if (findKeys.every((k) => next.includes(k))) onEvent?.('found-all');
    }
  }

  const look = (pin: BoardPin): PinLook | undefined => {
    if (picked === pin) return job && !hide ? pinVerdict(pin, job).verdict : 'selected';
    if (findKeys.length > 0 && found.includes(pinKey(pin)) && !hide) return 'found';
    return undefined;
  };

  const verdict = picked && job ? pinVerdict(picked, job) : null;
  const label = `The pins of an ESP32 dev board. Left row, from the antenna end: ${PINS.filter((p) => p.side === 'left').map((p) => p.printed).join(', ')}. Right row: ${PINS.filter((p) => p.side === 'right').map((p) => p.printed).join(', ')}.`;

  return (
    <>
      {job && <p className="mt-0 mb-1 text-center text-sm font-semibold">{`Choose a pin for ${JOB_NAMES[job]}.`}</p>}
      {find.length > 0 && (
        <ul className="m-0 mb-1 flex list-none flex-wrap justify-center gap-1.5 p-0 text-sm" aria-label="Pins to find">
          {find.map((name, i) => {
            const done = found.includes(findKeys[i]);
            return (
              <li key={name} className={`rounded-full border px-2.5 py-0.5 ${done && !hide ? 'border-leaf bg-leaf-soft' : 'border-mist'}`}>
                {done && !hide ? `✓ ${name}` : `Find ${name}`}
              </li>
            );
          })}
        </ul>
      )}
      <Board highlight={highlight} onPin={live ? tap : undefined} pinLook={look} powered={false} height={BOARD_HEIGHT} label={label} />
      {live && !hide && (
        <div className="mx-auto mt-2 w-full max-w-xs rounded-xl border border-mist bg-card p-3 text-sm" role="status">
          {picked ? (
            <>
              <strong className="block">{picked.gpio !== null ? `${picked.label}${picked.alias ? ` (${picked.alias})` : ''}` : picked.label}</strong>
              {picked.gpio !== null && <span className="block text-ink-soft">{`In code: ${picked.gpio}`}</span>}
              {verdict && (
                <span className="mt-1 block font-semibold" style={{ color: VERDICT_COLOR[verdict.verdict] }}>
                  {`${VERDICT_WORD[verdict.verdict]}: `}
                  <span className="font-normal text-ink">{verdict.reason}</span>
                </span>
              )}
              <span className="mt-1 block">{picked.about}</span>
              {picked.notes.length > 0 && (
                <ul className="m-0 mt-1 pl-4">
                  {picked.notes.map((n) => (
                    <li key={n.flag}>{n.text}</li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <span className="text-ink-soft">Tap a pin to read about it.</span>
          )}
        </div>
      )}
    </>
  );
}

// ---------- 3. Power ----------

function PowerBoard({ config, interactive, onEvent, highlight }: FigureProps & { highlight: string[] }) {
  const ids = (Array.isArray(config?.setups) ? config.setups : DEFAULT_POWER_SETUPS) as string[];
  const setups = ids.map(powerSetup).filter((s): s is PowerSetup => s !== undefined);
  const hide = config?.hide === true;
  const live = interactive && config?.still !== true;
  const [id, setId] = useState<string>(typeof config?.start === 'string' ? config.start : (setups[0]?.id ?? 'usb'));
  const setup = powerSetup(id) ?? setups[0];

  function choose(s: PowerSetup) {
    setId(s.id);
    onEvent?.(`setup-${s.id}`);
    onEvent?.(`verdict-${s.verdict}`);
  }

  if (!setup) return null;
  const segColor = (seg: PowerSegment) => (setup.danger.includes(seg) ? RED : BLUE);
  const chipOn = setup.flows.includes('chip');
  const regHot = setup.danger.includes('reg');
  const thing5 = setup.at5 ? PIN_THING[setup.at5] : null;
  const thing3 = setup.at3 ? PIN_THING[setup.at3] : null;
  const pin5Danger = setup.danger.includes('pin5-in') || setup.danger.includes('pin5-out');
  const pin3Danger = setup.danger.includes('pin3-in') || setup.danger.includes('pin3-out');

  const under = (
    <>
      <Traces />
      {!hide && setup.flows.map((seg) => <Flow key={seg} d={SEGMENT_PATH[seg]} color={segColor(seg)} />)}
    </>
  );
  const over = (
    <>
      {setup.usb && <UsbSource what={setup.usb} />}
      {!setup.usb && <UsbSource what="none" />}
      {thing5 && (
        <>
          <path d="M74 470 H112 V441" fill="none" stroke={pin5Danger ? RED : INK} strokeWidth={2.6} strokeLinejoin="round" />
          <Thing x={6} y={452} w={68} h={36} lines={thing5} color={pin5Danger ? RED : INK} />
        </>
      )}
      {thing3 && (
        <>
          <path d="M74 24 H112 V67" fill="none" stroke={pin3Danger ? RED : INK} strokeWidth={2.6} strokeLinejoin="round" />
          <Thing x={6} y={6} w={68} h={36} lines={thing3} color={pin3Danger ? RED : INK} />
        </>
      )}
      {!hide && chipOn && <rect x={135} y={67} width={130} height={154} rx={7} fill="none" stroke={BLUE} strokeWidth={3} />}
      {!hide && regHot && <rect x={133} y={315} width={44} height={46} rx={6} fill="none" stroke={RED} strokeWidth={3} />}
    </>
  );

  const words = `${POWER_VERDICT_NAMES[setup.verdict]}: ${setup.reason}`;
  const label = `An ESP32 dev board. Power setup: ${setup.button}.${hide ? '' : ` ${words}`}`;
  return (
    <>
      <Board highlight={highlight} under={under} over={over} powered={chipOn} height={WITH_SOURCE_HEIGHT} label={label} />
      {!hide && (
        <p className="mt-1 mb-0 text-center text-sm" role="status">
          <strong style={{ color: VERDICT_COLOR[setup.verdict] }}>{`${POWER_VERDICT_NAMES[setup.verdict]}: `}</strong>
          {setup.reason}
        </p>
      )}
      {live && setups.length > 1 && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {setups.map((s) => (
            <Choice key={s.id} chosen={s.id === setup.id} onClick={() => choose(s)}>
              {s.button}
            </Choice>
          ))}
        </div>
      )}
    </>
  );
}

// ---------- 4. Wire ----------

function WireBoard({ config, interactive, onEvent, highlight }: FigureProps & { highlight: string[] }) {
  const sources = (Array.isArray(config?.sources) ? (config.sources as string[]) : []).map(wireSource).filter((s): s is WireSource => s !== undefined);
  const pin = boardPinOf(config ?? {});
  const ground = groundFor(pin);
  const hide = config?.hide === true;
  const live = interactive && config?.still !== true;
  const canToggle = config?.groundToggle === true;
  const [source, setSource] = useState<WireSource | null>(typeof config?.start === 'string' ? (wireSource(config.start) ?? null) : null);
  const [shared, setShared] = useState(config?.sharedGround !== false);
  const [damaged, setDamaged] = useState(() => (source ? wireOutcome(source.volts, shared).state === 'damaged' : false));

  function settle(s: WireSource | null, sharedNow: boolean) {
    if (!s) return;
    const got = wireOutcome(s.volts, sharedNow).state;
    if (got === 'damaged') setDamaged(true);
    onEvent?.(damaged || got === 'damaged' ? 'pin-damaged' : `pin-${got}`);
  }
  function pick(s: WireSource) {
    setSource(s);
    onEvent?.(`source-${s.id}`);
    settle(s, shared);
  }
  function toggle() {
    setShared(!shared);
    onEvent?.(shared ? 'ground-missing' : 'ground-shared');
    settle(source, !shared);
  }
  function reset() {
    setDamaged(false);
    setSource(null);
    onEvent?.('reset');
  }

  const outcome = source ? wireOutcome(source.volts, shared) : null;
  const y = pinY(pin);
  const gy = pinY(ground);
  const top = Math.min(y, gy) - 16;
  const bottom = Math.max(y, gy) + 16;
  const showDamage = damaged && !hide;

  let status: string;
  if (!source) status = damaged ? 'The pin is damaged. Reset to try again on a new board.' : 'Nothing is wired to the pin yet. Pick a source.';
  else if (damaged && outcome?.state !== 'damaged') status = `Now wired to ${source.what}. Too late: the pin was already damaged.`;
  else status = `Wired to ${source.what}. ${outcome?.reason ?? ''}`;

  const over = (
    <>
      {/* The signal wire, and the ground wire (or its loose end). */}
      <path d={`M${RIGHT_X + 6} ${y} H${BOX_X}`} fill="none" stroke={INK} strokeWidth={2.6} opacity={source ? 1 : 0.35} strokeDasharray={source ? undefined : '5 5'} />
      {shared ? (
        <path d={`M${RIGHT_X + 6} ${gy} H${BOX_X}`} fill="none" stroke={INK} strokeWidth={2.6} />
      ) : (
        <>
          <path d={`M${BOX_X} ${gy} H324`} fill="none" stroke={INK} strokeWidth={2.6} />
          <circle cx={322} cy={gy} r={3} fill={FACE} stroke={INK} strokeWidth={1.6} />
        </>
      )}
      <rect x={BOX_X} y={top} width={422 - BOX_X} height={bottom - top} rx={7} fill={FACE} stroke={source && source.volts > 3.6 ? RED : INK} strokeWidth={2} />
      <text x={BOX_X + 5} y={y + 4} fontSize={12} fontWeight={700} fill={INK}>
        +
      </text>
      <text x={BOX_X + 5} y={gy + 4} fontSize={12} fontWeight={700} fill={INK}>
        −
      </text>
      <text x={(BOX_X + 422) / 2 + 3} y={(y + gy) / 2 - 3} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
        {source ? `${source.volts} V` : '?'}
      </text>
      <text x={(BOX_X + 422) / 2 + 3} y={(y + gy) / 2 + 12} textAnchor="middle" fontSize={11} fill={INK}>
        source
      </text>
      {showDamage && (
        <g>
          <path d={`M${RIGHT_X - 14} ${y - 12} l6 6 m8 -8 l-2 8 m10 -2 l-7 5 M${RIGHT_X - 14} ${y + 12} l6 -6 m10 8 l-4 -7`} stroke={RED} strokeWidth={2} strokeLinecap="round" />
          <text x={RIGHT_X + 12} y={y + 18} fontSize={12} fontWeight={700} fill={RED}>
            damaged
          </text>
        </g>
      )}
    </>
  );

  const look = (p: BoardPin): PinLook | undefined => (p === pin ? (showDamage ? 'damaged' : 'used') : p === ground && shared ? 'used' : undefined);
  const label = `An ESP32 dev board with a voltage source wired to ${pin.label}${shared ? ', and the source’s ground joined to the board’s GND' : ', with no ground wire between them'}.${hide ? '' : ` ${status}`}`;
  return (
    <>
      <Board highlight={highlight} over={over} pinLook={look} wired={[pin, ground]} clearRight={[top - 10, bottom + 10]} powered height={BOARD_HEIGHT} shiftX={28} label={label} />
      {!hide && (
        <p className="mt-1 mb-0 text-center text-sm" role="status">
          {outcome && !damaged && <strong style={{ color: VERDICT_COLOR[outcome.state] }}>{outcome.state === 'safe' ? 'Safe. ' : 'Not reliably read. '}</strong>}
          {damaged && <strong style={{ color: RED }}>Damaged. </strong>}
          {status}
        </p>
      )}
      {live && (
        <div className="mt-2 flex flex-col items-center gap-2">
          <div className="flex flex-wrap justify-center gap-2">
            {sources.map((s) => (
              <Choice key={s.id} chosen={source?.id === s.id} onClick={() => pick(s)}>
                {s.button}
              </Choice>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {canToggle && <Action onClick={toggle}>{shared ? 'Remove the ground wire' : 'Join the grounds'}</Action>}
            {damaged && <Action onClick={reset}>Reset with a new board</Action>}
          </div>
        </div>
      )}
    </>
  );
}

// ---------- 5. Blink ----------

function BlinkBoard({ config, interactive, onEvent, highlight }: FigureProps & { highlight: string[] }) {
  const powers = (Array.isArray(config?.powers) ? config.powers : BLINK_POWERS) as BlinkPower[];
  const start = BLINK_POWERS.includes(config?.start as BlinkPower) ? (config?.start as BlinkPower) : powers[0];
  const half = (typeof config?.ms === 'number' ? config.ms : 500) / 1000;
  const pin = boardPinOf(config ?? {});
  const ground = groundFor(pin);
  const hide = config?.hide === true;
  const live = interactive && config?.still !== true;
  const [power, setPower] = useState<BlinkPower>(start);
  const [restarted, setRestarted] = useState(false);
  const [view, setView] = useState(() => blinkAt(0, half));
  const clock = useRef(0);
  const on = power !== 'unplugged';

  useEffect(() => {
    if (!on) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      clock.current += Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const b = blinkAt(clock.current, half);
      setView((v) => (v.on === b.on && v.blinks === b.blinks ? v : b));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [on, half, power]);

  function choose(p: BlinkPower) {
    if (p === power) {
      onEvent?.(blinkPowerEvent(p));
      return;
    }
    const again = restartsOn(power, p);
    clock.current = 0;
    setView(blinkAt(0, half));
    setPower(p);
    setRestarted(again);
    onEvent?.(blinkPowerEvent(p));
    if (again) onEvent?.('restarted');
  }

  const lit = on && view.on;
  const y = pinY(pin);
  const gy = pinY(ground);
  const down = gy > y;
  const span = Math.abs(gy - y);
  const resistorLength = Math.round(span * 0.5);
  const X = 372;
  const midR = y + (down ? 1 : -1) * (resistorLength / 2);
  const midL = y + (down ? 1 : -1) * (resistorLength + (span - resistorLength) / 2);

  const over = (
    <>
      <path d={`M${RIGHT_X + 6} ${y} H${X} M${X} ${gy} H${RIGHT_X + 6}`} fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <g transform={`translate(${X} ${y}) rotate(${down ? 90 : -90})`}>
        <SymbolShape kind="resistor" length={resistorLength} />
        <g transform={`translate(${resistorLength} 0)`}>
          <SymbolShape kind="led" length={span - resistorLength} glow={lit ? 1 : 0} color="red" />
        </g>
      </g>
      <text x={X - 14} y={midR + 4} textAnchor="end" fontSize={11} fill={INK}>
        220 Ω
      </text>
      <text x={X - 16} y={midL + 4} textAnchor="end" fontSize={11} fill={INK}>
        LED
      </text>
      <UsbSource what={power === 'unplugged' ? 'none' : power} />
    </>
  );

  const label = `An ESP32 dev board with an LED and resistor on ${pin.label}. ${power === 'unplugged' ? 'The USB cable is unplugged: no power, and the LED is dark.' : `Powered by ${power === 'laptop' ? 'a laptop' : 'a power bank'}, and the program is blinking the LED.`}`;
  return (
    <>
      <Board highlight={highlight} over={over} pinLook={(p) => (p === pin || p === ground ? 'used' : undefined)} wired={[pin, ground]} clearRight={[Math.min(y, gy) - 20, Math.max(y, gy) + 10]} powered={on} height={WITH_SOURCE_HEIGHT} shiftX={28} label={label} />
      {!hide && (
        <p className="mt-1 mb-0 text-center text-sm" role="status">
          {on ? (
            <>
              {restarted && <strong>Program restarted. </strong>}
              {`Blinks since the program started: ${view.blinks}`}
            </>
          ) : (
            'No power: the program has stopped, and the LED and power LED are dark.'
          )}
        </p>
      )}
      {live && powers.length > 1 && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {powers.map((p) => (
            <Choice key={p} chosen={p === power} onClick={() => choose(p)}>
              {BLINK_POWER_BUTTONS[p]}
            </Choice>
          ))}
        </div>
      )}
    </>
  );
}

/**
 * A generic ESP32 dev board (the original ESP32, 38-pin DevKitC V4 pin layout), drawn from above
 * in a tall portrait: the module with its printed antenna at the top, a row of 19 pins down
 * each side, the USB-to-serial chip, the 3.3 V regulator, the power LED, the EN and BOOT
 * buttons, and the USB socket at the bottom. Pin facts come from `PINS` in src/sim/esp32.ts.
 *
 * Config:
 *   mode       'tour' (default) | 'pins' | 'power' | 'wire' | 'blink'
 *   highlight  pin names ("GPIO 25", "25", "GND", "3V3", "5V", "VP", "TX"...) and part ids
 *              (antenna, module, usb, serial, regulator, en, boot, led, pins) to draw emphasized
 *   hide       true for questions: no names, verdicts or status lines
 *   still      true: no taps and no buttons (a plain labeled picture)
 *
 *   tour:   parts   which parts can be tapped (default all nine). A tap shows its name and job below.
 *   pins:   find    a list of pin names to find, shown as a checklist ("Find GPIO 25")
 *           job     'led' | 'button' | 'analog' | 'analog-wifi': "Choose a pin for ...";
 *                   a tap shows the pin's verdict (good, caution, bad) and why. Use find or job, not both.
 *           expect  with job: { "<pin name>": good | caution | bad }, checked against `pinVerdict`
 *   power:  setups  ids from POWER_SETUPS (default usb, usb-charger, 5v-pin, battery-9v-5v-pin,
 *                   usb-plus-3v3-feed, 3v3-sensor-load); one button each
 *           start   the setup shown first (default the first)
 *           expect  { "<setup id>": fine | caution | never }
 *   wire:   sources ids from WIRE_SOURCES: signal-3v3, divider-5v, usb-5v, comparator-6v, battery-9v
 *           start   a source wired at the start (default none)
 *           pin     a right-row GPIO (default GPIO 23)
 *           sharedGround  false: start with no ground wire between source and board (default true)
 *           groundToggle  true: a button removes or joins the ground wire
 *           expect  { "<source id>": safe | damaged | unreliable }, judged with the starting sharedGround
 *   blink:  pin     a right-row GPIO for the LED (default GPIO 23)
 *           powers  which of laptop, unplugged, power-bank to offer (default all three)
 *           start   the power at the start (default the first)
 *           ms      how long the LED stays on, then off, in milliseconds (default 500)
 *
 * Events:
 *   tour:  `named-<part>` on every tap; `named-all` once every listed part has been tapped.
 *   pins:  `pin-<key>` on every tap (key: the GPIO number, or 3v3, 5v, gnd, en);
 *          with find, `found-<key>` for a new target and `found-all`;
 *          with job, `picked-<key>` and `chose-good` | `chose-caution` | `chose-bad`.
 *   power: `setup-<id>` then `verdict-fine` | `verdict-caution` | `verdict-never`.
 *   wire:  `source-<id>`, `ground-shared`, `ground-missing`, then (when a source is wired)
 *          `pin-safe` | `pin-damaged` | `pin-unreliable`; `reset`. A damaged pin stays damaged until reset.
 *   blink: `power-laptop` | `power-unplugged` | `power-bank` on every tap, and `restarted`
 *          when the change leaves the board powered. Nothing is sent per blink.
 */
export function DevBoardFigure({ config, interactive, onEvent }: FigureProps) {
  const mode = (config?.mode ?? 'tour') as BoardMode;
  const highlight = (Array.isArray(config?.highlight) ? config.highlight : []).filter((h): h is string => typeof h === 'string');
  const props = { config, interactive, onEvent, highlight };
  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      {mode === 'pins' && <PinsBoard {...props} />}
      {mode === 'power' && <PowerBoard {...props} />}
      {mode === 'wire' && <WireBoard {...props} />}
      {mode === 'blink' && <BlinkBoard {...props} />}
      {mode === 'tour' && <TourBoard {...props} />}
    </div>
  );
}

// ---------- Gadgets: input, decision, output, power ----------

const BLOCK_COLOR: Record<Block, string> = { input: BLUE, decision: AMBER, output: GREEN, power: RED };
const BLOCK_TEXT: Record<Block, string> = { input: BLUE, decision: AMBER_TEXT, output: GREEN, power: RED };

const BOX_X = 364;

const TILE_W = 120;
const TILE_H = 100;
const tileX = (col: number) => 8 + col * 132;
const tileY = (row: number) => 8 + row * 116;

/** Where each part sits (column, row), and which parts are joined by wires. */
const LAYOUT: Record<Device, { at: Record<string, [number, number]>; links: [string, string][] }> = {
  thermostat: {
    at: { sensor: [0, 0], dial: [0, 1], controller: [1, 0], relay: [2, 0], battery: [1, 1], heater: [2, 1] },
    links: [
      ['sensor', 'controller'],
      ['dial', 'controller'],
      ['controller', 'relay'],
      ['relay', 'heater'],
      ['battery', 'controller'],
    ],
  },
  'porch-light': {
    at: { motion: [0, 0], controller: [1, 0], switch: [2, 0], supply: [1, 1], lamp: [2, 1] },
    links: [
      ['motion', 'controller'],
      ['controller', 'switch'],
      ['switch', 'lamp'],
      ['supply', 'controller'],
    ],
  },
  kettle: {
    at: { button: [0, 0], sensor: [0, 1], controller: [1, 0], element: [2, 0], supply: [1, 1] },
    links: [
      ['button', 'controller'],
      ['sensor', 'controller'],
      ['controller', 'element'],
      ['supply', 'controller'],
    ],
  },
  'night-light': {
    at: { divider: [0, 0], comparator: [1, 0], transistor: [2, 0], led: [2, 1], battery: [0, 1] },
    links: [
      ['divider', 'comparator'],
      ['comparator', 'transistor'],
      ['transistor', 'led'],
      ['battery', 'divider'],
      ['battery', 'comparator'],
    ],
  },
};

const SCENERY_NAME: Record<string, string> = { heater: 'the heater', lamp: 'the porch lamp' };

/** A small original drawing of one part, centered on (cx, cy), about 60 wide and 44 tall. */
function Icon({ device, id, cx, cy }: { device: Device; id: string; cx: number; cy: number }) {
  const s = { fill: 'none', stroke: INK, strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const kind = device === 'night-light' && id === 'battery' ? 'battery9' : id === 'sensor' ? 'thermometer' : id;
  switch (kind) {
    case 'thermometer':
      return (
        <g>
          <rect x={cx - 5} y={cy - 22} width={10} height={32} rx={5} fill={FACE} stroke={INK} strokeWidth={2.2} />
          <circle cx={cx} cy={cy + 14} r={8} fill={RED} stroke={INK} strokeWidth={2.2} />
          <path d={`M${cx} ${cy + 8} V${cy - 8}`} stroke={RED} strokeWidth={4} strokeLinecap="round" />
          <path d={`M${cx + 9} ${cy - 16} h5 M${cx + 9} ${cy - 8} h5 M${cx + 9} ${cy} h5`} {...s} strokeWidth={1.6} />
        </g>
      );
    case 'dial':
      return (
        <g>
          <circle cx={cx} cy={cy} r={20} fill={FACE} stroke={INK} strokeWidth={2.2} />
          {[-120, -60, 0, 60, 120].map((a) => {
            const r = (a * Math.PI) / 180;
            return <line key={a} x1={cx + 15 * Math.sin(r)} y1={cy - 15 * Math.cos(r)} x2={cx + 19 * Math.sin(r)} y2={cy - 19 * Math.cos(r)} stroke={INK} strokeWidth={1.6} />;
          })}
          <path d={`M${cx} ${cy} L${cx + 9} ${cy - 10}`} {...s} strokeWidth={3} />
          <circle cx={cx} cy={cy} r={3} fill={INK} />
        </g>
      );
    case 'controller':
      return (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${cx - 14 + i * 9} ${cy - 20} v-5 M${cx - 14 + i * 9} ${cy + 20} v5`} {...s} strokeWidth={2} />
          ))}
          <rect x={cx - 22} y={cy - 20} width={44} height={40} rx={4} fill={INK} />
          <circle cx={cx - 14} cy={cy - 12} r={2.5} fill={FACE} />
        </g>
      );
    case 'relay':
    case 'switch':
      return (
        <g>
          <rect x={cx - 26} y={cy - 20} width={52} height={40} rx={4} fill={FACE} stroke={INK} strokeWidth={2.2} />
          {kind === 'relay' && <path d={`M${cx - 18} ${cy - 10} a4 4 0 0 1 0 8 a4 4 0 0 1 0 8`} {...s} strokeWidth={1.8} transform={`translate(0 -3)`} />}
          <circle cx={kind === 'relay' ? cx - 2 : cx - 14} cy={cy + 8} r={3} fill={FACE} stroke={INK} strokeWidth={1.8} />
          <circle cx={cx + 16} cy={cy + 8} r={3} fill={FACE} stroke={INK} strokeWidth={1.8} />
          <path d={`M${kind === 'relay' ? cx - 2 : cx - 14} ${cy + 8} L${cx + 14} ${cy - 6}`} {...s} strokeWidth={2.4} />
        </g>
      );
    case 'battery':
    case 'battery9':
      return (
        <g>
          <rect x={cx - 24} y={cy - 13} width={44} height={26} rx={4} fill={FACE} stroke={INK} strokeWidth={2.2} />
          <rect x={cx + 20} y={cy - 6} width={5} height={12} rx={1} fill={INK} />
          <text x={cx - 2} y={cy + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill={INK}>
            {kind === 'battery9' ? '9 V' : '+  −'}
          </text>
        </g>
      );
    case 'heater':
      return (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={cx - 24 + i * 12} y={cy - 14} width={9} height={32} rx={4} fill={FACE} stroke={INK} strokeWidth={2} />
          ))}
          <path d={`M${cx - 14} ${cy - 18} q4 -4 0 -8 M${cx + 2} ${cy - 18} q4 -4 0 -8 M${cx + 18} ${cy - 18} q4 -4 0 -8`} fill="none" stroke={RED} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      );
    case 'motion':
      return (
        <g>
          <rect x={cx - 18} y={cy + 2} width={36} height={16} rx={3} fill={FACE} stroke={INK} strokeWidth={2.2} />
          <path d={`M${cx - 14} ${cy + 2} A14 14 0 0 1 ${cx + 14} ${cy + 2} Z`} fill={TAN} stroke={INK} strokeWidth={2.2} />
          <path d={`M${cx - 5} ${cy - 11} V${cy + 2} M${cx + 5} ${cy - 11} V${cy + 2}`} stroke={INK} strokeWidth={1.2} />
          <path d={`M${cx + 20} ${cy - 16} a12 12 0 0 1 6 10 M${cx + 24} ${cy - 22} a20 20 0 0 1 8 16`} {...s} strokeWidth={1.8} />
        </g>
      );
    case 'supply':
      return device === 'kettle' ? (
        <g>
          <rect x={cx - 26} y={cy - 10} width={22} height={24} rx={4} fill={FACE} stroke={INK} strokeWidth={2.2} />
          <path d={`M${cx - 20} ${cy - 10} v-8 M${cx - 10} ${cy - 10} v-8`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <path d={`M${cx - 4} ${cy + 2} C${cx + 10} ${cy + 2} ${cx + 8} ${cy + 18} ${cx + 26} ${cy + 14}`} {...s} strokeWidth={3} />
        </g>
      ) : (
        <g>
          <rect x={cx - 18} y={cy - 12} width={36} height={30} rx={5} fill={FACE} stroke={INK} strokeWidth={2.2} />
          <path d={`M${cx - 8} ${cy - 12} v-9 M${cx + 8} ${cy - 12} v-9`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <path d={`M${cx - 7} ${cy + 3} l5 -6 v5 l5 -6`} {...s} strokeWidth={1.8} />
        </g>
      );
    case 'lamp':
      return (
        <g>
          <circle cx={cx} cy={cy - 4} r={15} fill={AMBER} fillOpacity={0.35} stroke={INK} strokeWidth={2.2} />
          <rect x={cx - 7} y={cy + 10} width={14} height={10} rx={2} fill={TAN} stroke={INK} strokeWidth={2} />
          <path d={`M${cx - 5} ${cy + 2} l3 -8 l4 8 l3 -8`} {...s} strokeWidth={1.4} />
        </g>
      );
    case 'button':
      return (
        <g>
          <rect x={cx - 22} y={cy - 14} width={44} height={28} rx={8} fill={FACE} stroke={INK} strokeWidth={2.2} />
          <rect x={cx - 12} y={cy - 8} width={24} height={16} rx={5} fill={TAN} stroke={INK} strokeWidth={1.8} />
          <path d={`M${cx - 8} ${cy - 22} l-4 -4 M${cx} ${cy - 23} v-5 M${cx + 8} ${cy - 22} l4 -4`} {...s} strokeWidth={1.6} />
        </g>
      );
    case 'element':
      return (
        <g>
          <path d={`M${cx - 26} ${cy + 14} V${cy - 6} q6 -12 12 0 q6 12 12 0 q6 -12 12 0 q6 12 12 0 V${cy + 14}`} fill="none" stroke={RED} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M${cx - 30} ${cy + 14} H${cx + 30}`} {...s} />
        </g>
      );
    case 'divider':
      return (
        <g>
          <circle cx={cx + 4} cy={cy - 6} r={14} fill={FACE} stroke={INK} strokeWidth={2} />
          <path d={`M${cx - 6} ${cy - 6} l3 -5 l4 10 l4 -10 l4 10 l3 -5`} {...s} strokeWidth={1.6} />
          <path d={`M${cx - 26} ${cy - 24} l10 7 m0 0 l-5 0 m5 0 l-2 -5 M${cx - 28} ${cy - 12} l10 6 m0 0 l-5 0 m5 0 l-2 -5`} fill="none" stroke={AMBER} strokeWidth={1.8} strokeLinecap="round" />
          <rect x={cx - 2} y={cy + 12} width={12} height={10} rx={1} fill={TAN} stroke={INK} strokeWidth={1.6} />
          <path d={`M${cx + 4} ${cy + 8} v4 M${cx + 4} ${cy + 22} v4`} stroke={INK} strokeWidth={1.6} />
        </g>
      );
    case 'comparator':
      return (
        <g>
          <path d={`M${cx - 18} ${cy - 20} V${cy + 20} L${cx + 20} ${cy} Z`} fill={FACE} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
          <text x={cx - 13} y={cy - 4} fontSize={12} fontWeight={700} fill={INK}>
            +
          </text>
          <text x={cx - 12} y={cy + 14} fontSize={12} fontWeight={700} fill={INK}>
            −
          </text>
        </g>
      );
    case 'transistor':
      return (
        <g>
          <circle cx={cx} cy={cy} r={18} fill={FACE} stroke={INK} strokeWidth={2.2} />
          <path d={`M${cx - 24} ${cy} H${cx - 6} M${cx - 6} ${cy - 11} V${cy + 11} M${cx - 6} ${cy - 5} L${cx + 8} ${cy - 16} M${cx - 6} ${cy + 5} L${cx + 8} ${cy + 16}`} {...s} />
          <path d={`M${cx + 8} ${cy + 16} l-7 -1 m7 1 l-3 -6`} {...s} strokeWidth={1.8} />
        </g>
      );
    case 'led':
      return (
        <g transform={`translate(${cx - 26} ${cy + 4})`}>
          <SymbolShape kind="led" length={52} glow={0.6} color="red" />
        </g>
      );
    default:
      return null;
  }
}

/** Splits a caption over two lines at the middle space when it is long. */
function captionLines(text: string): string[] {
  if (text.length <= 16) return [text];
  const spaces = [...text.matchAll(/ /g)].map((m) => m.index ?? 0);
  const at = spaces.reduce((best, i) => (Math.abs(i - text.length / 2) < Math.abs(best - text.length / 2) ? i : best), spaces[0] ?? text.length);
  return [text.slice(0, at), text.slice(at + 1)];
}

/**
 * One everyday device drawn as its parts, joined by wires, for splitting it into the four blocks:
 * Input, Decision, Output and Power. The learner picks a block from the buttons, then taps a part.
 * A right label sticks to the part; a wrong one gets a one-line reason.
 *
 * Devices (part ids in brackets):
 *   thermostat   temperature sensor [sensor], setting dial [dial] (inputs), controller [controller]
 *                (decision), heater relay [relay] (output), battery [battery] (power). The heater it
 *                switches is drawn for context and is not labeled.
 *   porch-light  motion sensor [motion], controller [controller], lamp switch [switch], power supply
 *                [supply]. The lamp is drawn for context.
 *   kettle       on button [button], temperature sensor [sensor], controller [controller],
 *                heating element [element], mains lead [supply]
 *   night-light  the Electronics night-light: light sensor and resistor [divider] (input), comparator
 *                [comparator] (decision, in hardware), transistor [transistor] and LED [led] (outputs),
 *                9 V battery [battery]. Lessons can point out that an ESP32 would replace the
 *                comparator block with a program, which can be changed without rewiring.
 *
 * Config:
 *   device   'thermostat' | 'porch-light' | 'kettle' | 'night-light'
 *   labeled  true: every part carries its block from the start (an answer picture); no buttons
 *   hide     true for questions: a wrong tap says only "Not that block", with no reason
 *   still    true: the drawing only, with no buttons
 *   expect   { <part id>: input | decision | output | power }, checked against the device's data
 *
 * Events: `block-<block>` when a block button is chosen; `labeled-<part>` for a right label,
 * `wrong-<part>` for a wrong one; `labeled-all` once every part is labeled.
 */
export function GadgetFigure({ config, interactive, onEvent }: FigureProps) {
  const device: Device = DEVICES.includes(config?.device as Device) ? (config?.device as Device) : 'thermostat';
  const gadget = GADGETS[device];
  const layout = LAYOUT[device];
  const answers = config?.labeled === true;
  const hide = config?.hide === true;
  const live = interactive && config?.still !== true && !answers;
  const [block, setBlock] = useState<Block | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [message, setMessage] = useState<{ text: string; wrong: boolean } | null>(null);

  function choose(b: Block) {
    setBlock(b);
    onEvent?.(`block-${b}`);
  }
  function tap(part: GadgetPart) {
    if (done.includes(part.id)) {
      setMessage({ text: `The ${part.name} is already labeled: it ${part.does}.`, wrong: false });
      return;
    }
    if (!block) {
      setMessage({ text: 'Choose a block first: Input, Decision, Output or Power.', wrong: false });
      return;
    }
    if (part.block === block) {
      const next = [...done, part.id];
      setDone(next);
      setMessage({ text: `Yes: the ${part.name} ${part.does}. That makes it ${block === 'input' || block === 'output' ? 'an' : 'a'} ${BLOCK_NAMES[block].toLowerCase()} part.`, wrong: false });
      onEvent?.(`labeled-${part.id}`);
      if (next.length === gadget.parts.length) onEvent?.('labeled-all');
    } else {
      setMessage({ text: hide ? 'Not that block. Try another part, or another block.' : wrongReason(part, block), wrong: true });
      onEvent?.(`wrong-${part.id}`);
    }
  }

  const center = (id: string): [number, number] => {
    const [c, r] = layout.at[id];
    return [tileX(c) + TILE_W / 2, tileY(r) + TILE_H / 2 - 8];
  };
  const shownBlock = (part: GadgetPart): Block | null => (answers || done.includes(part.id) ? part.block : null);
  const label = `${gadget.name}, drawn as its parts: ${gadget.parts.map((p) => p.name).join(', ')}${gadget.scenery ? `, and ${SCENERY_NAME[gadget.scenery]}` : ''}.${answers ? ` ${gadget.parts.map((p) => `${p.name}: ${BLOCK_NAMES[p.block]}`).join('; ')}.` : ''}`;

  return (
    <div className="mx-auto mb-3 w-full max-w-md">
      <svg viewBox="0 0 400 232" className="mx-auto block w-full" role="group" aria-label={label}>
        {layout.links.map(([a, b]) => {
          const [x1, y1] = center(a);
          const [x2, y2] = center(b);
          return <path key={`${a}-${b}`} d={x1 === x2 || y1 === y2 ? `M${x1} ${y1} L${x2} ${y2}` : `M${x1} ${y1} H${x2} V${y2}`} fill="none" stroke={INK} strokeWidth={2.5} opacity={0.45} strokeLinejoin="round" />;
        })}
        {gadget.scenery && (
          <g>
            <rect x={tileX(layout.at[gadget.scenery][0])} y={tileY(layout.at[gadget.scenery][1])} width={TILE_W} height={TILE_H} rx={10} fill={FACE} stroke={INK} strokeWidth={1.5} strokeDasharray="5 5" />
            <Icon device={device} id={gadget.scenery} cx={center(gadget.scenery)[0]} cy={center(gadget.scenery)[1] + 4} />
            <text x={center(gadget.scenery)[0]} y={tileY(layout.at[gadget.scenery][1]) + 88} textAnchor="middle" fontSize={12} fontStyle="italic" fill={INK} opacity={0.8}>
              {SCENERY_NAME[gadget.scenery]}
            </text>
          </g>
        )}
        {gadget.parts.map((part) => {
          const [c, r] = layout.at[part.id];
          const x = tileX(c);
          const y = tileY(r);
          const b = shownBlock(part);
          const lines = captionLines(part.name);
          const body = (
            <>
              <rect x={x} y={y} width={TILE_W} height={TILE_H} rx={10} fill={FACE} stroke={b ? BLOCK_COLOR[b] : INK} strokeWidth={b ? 3 : 1.8} />
              {b && (
                <>
                  <rect x={x + 6} y={y + 5} width={62} height={17} rx={8.5} fill={BLOCK_COLOR[b]} opacity={0.18} />
                  <text x={x + 37} y={y + 17.5} textAnchor="middle" fontSize={11} fontWeight={700} fill={BLOCK_TEXT[b]}>
                    {BLOCK_NAMES[b]}
                  </text>
                </>
              )}
              <Icon device={device} id={part.id} cx={x + TILE_W / 2} cy={y + (lines.length > 1 ? 43 : 46)} />
              {lines.map((t, i) => (
                <text key={t} x={x + TILE_W / 2} y={y + (lines.length === 1 ? 88 : 81 + i * 13)} textAnchor="middle" fontSize={12} fontWeight={600} fill={INK}>
                  {t}
                </text>
              ))}
            </>
          );
          return live ? (
            <g key={part.id} {...tappable(() => tap(part), `${part.name}${b ? `, labeled ${BLOCK_NAMES[b]}` : ''}`)}>
              {body}
            </g>
          ) : (
            <g key={part.id}>{body}</g>
          );
        })}
      </svg>
      {live && (
        <>
          <p className={`mt-1 mb-0 text-center text-sm ${message?.wrong ? 'text-clay' : ''}`} role="status">
            {done.length === gadget.parts.length ? 'Every part is labeled.' : (message?.text ?? 'Choose a block, then tap the part that belongs in it.')}
            {done.length === gadget.parts.length && message && !message.wrong ? ` ${message.text}` : ''}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {BLOCKS.map((b) => (
              <Choice key={b} chosen={block === b} onClick={() => choose(b)}>
                {BLOCK_NAMES[b]}
              </Choice>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
