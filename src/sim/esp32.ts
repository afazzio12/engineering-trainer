/**
 * The facts behind the Embedded Systems Chapter 1 pictures: the pins of an original-ESP32
 * dev board (the 38-pin DevKitC V4 layout), which pin suits which job, the ways to power
 * the board, what a pin makes of a voltage wired to it, and the everyday gadgets that are
 * split into input, decision, output and power blocks.
 *
 * Everything here is data and plain rules, so lessons can check their claims against it.
 * It is a teaching model, not a datasheet: see the notes on each part.
 */
import { plain } from './power';

// ---------- The pins ----------

export type PinKind = 'power-3v3' | 'power-5v' | 'ground' | 'enable' | 'gpio';

/**
 * Things worth knowing about a GPIO pin.
 * flash: wired to the module's flash memory (GPIO 6 to 11): never use.
 * strapping: read by the chip at power-up (GPIO 0, 2, 5, 12, 15).
 * inputOnly: GPIO 34, 35, 36 and 39: can read but not drive, and have no internal pull resistors.
 * serial: GPIO 1 and 3, the USB serial link to the computer.
 * adc1 / adc2: can measure a voltage; ADC2 stops working while Wi-Fi runs.
 */
export type PinFlag = 'flash' | 'strapping' | 'inputOnly' | 'serial' | 'adc1' | 'adc2';

export interface PinNote {
  flag: PinFlag;
  text: string;
}

export interface BoardPin {
  /** The name lessons use: "GPIO 25", "3V3", "GND", "EN" or "5V". */
  label: string;
  /** The short text drawn beside the pin: "25", "36 (VP)", "1 (TX)", "GND". */
  printed: string;
  /** The board's other name for the pin, if it has one: "VP", "TX", "SD2". */
  alias: string | null;
  gpio: number | null;
  kind: PinKind;
  /** With the USB socket at the bottom and the antenna at the top. */
  side: 'left' | 'right';
  /** 0 is the pin nearest the antenna; 18 the one nearest the USB socket. */
  row: number;
  flags: PinFlag[];
  notes: PinNote[];
  /** One sentence on what the pin is. */
  about: string;
}

type PinSpec = number | '3V3' | 'EN' | 'GND' | '5V';

/** The left row, antenna end first. Espressif's DevKitC V4 header J2. */
const LEFT: PinSpec[] = ['3V3', 'EN', 36, 39, 34, 35, 32, 33, 25, 26, 27, 14, 12, 'GND', 13, 9, 10, 11, '5V'];
/** The right row, antenna end first. Espressif's DevKitC V4 header J3. */
const RIGHT: PinSpec[] = ['GND', 23, 22, 1, 3, 21, 'GND', 19, 18, 5, 17, 16, 4, 0, 2, 15, 8, 7, 6];

const ALIAS: Record<number, string> = { 36: 'VP', 39: 'VN', 1: 'TX', 3: 'RX', 9: 'SD2', 10: 'SD3', 11: 'CMD', 8: 'SD1', 7: 'SD0', 6: 'CLK' };

export const FLASH_PINS = [6, 7, 8, 9, 10, 11];
export const STRAPPING_PINS = [0, 2, 5, 12, 15];
export const INPUT_ONLY_PINS = [34, 35, 36, 39];
export const SERIAL_PINS = [1, 3];
export const ADC1_PINS = [32, 33, 34, 35, 36, 39];
export const ADC2_PINS = [0, 2, 4, 12, 13, 14, 15, 25, 26, 27];

/** What each strapping pin does at power-up. */
const STRAP_TEXT: Record<number, string> = {
  0: 'Strapping pin, also wired to the BOOT button: held low at power-up, the board waits for a new program instead of running yours.',
  2: 'Strapping pin: if it is held high at power-up, uploading a new program can fail.',
  5: 'Strapping pin: it is read at power-up, so don\'t hold it low while the board starts.',
  12: 'Strapping pin: held high at power-up, it sets the wrong flash voltage and the board may not start.',
  15: 'Strapping pin: held low at power-up, it silences the start-up messages. Usually harmless.',
};

function noteText(flag: PinFlag, n: number): string {
  switch (flag) {
    case 'flash':
      return 'Wired to the flash memory that holds your program. Never use it.';
    case 'strapping':
      return STRAP_TEXT[n];
    case 'inputOnly':
      return 'Input only: it can read a signal but can\'t drive an LED, and it has no built-in pull-up or pull-down resistor.';
    case 'serial':
      return `Part of the USB serial link to the computer (${n === 1 ? 'TX, sending' : 'RX, receiving'}): uploads and the Serial Monitor use it, so leave it free.`;
    case 'adc1':
      return 'Can measure a voltage (ADC1), even while Wi-Fi is on.';
    case 'adc2':
      return 'Can measure a voltage (ADC2), but not while Wi-Fi is running.';
  }
}

function flagsOf(n: number): PinFlag[] {
  const out: PinFlag[] = [];
  if (FLASH_PINS.includes(n)) out.push('flash');
  if (STRAPPING_PINS.includes(n)) out.push('strapping');
  if (INPUT_ONLY_PINS.includes(n)) out.push('inputOnly');
  if (SERIAL_PINS.includes(n)) out.push('serial');
  if (ADC1_PINS.includes(n)) out.push('adc1');
  if (ADC2_PINS.includes(n)) out.push('adc2');
  return out;
}

const NAMED: Record<Exclude<PinSpec, number>, { kind: PinKind; about: string }> = {
  '3V3': { kind: 'power-3v3', about: 'Power out from the board\'s 3.3 V regulator: small sensors can run from it. Never feed power into it while USB is plugged in.' },
  '5V': { kind: 'power-5v', about: 'Joined to the regulator\'s input: about 5 V comes out when USB powers the board, or you can feed about 5 V in instead of USB. Some boards call it VIN.' },
  GND: { kind: 'ground', about: 'Ground: 0 V, the point every voltage on the board is measured from.' },
  EN: { kind: 'enable', about: 'Enable: pulling it low restarts the chip, which is what the EN button does. It isn\'t a GPIO.' },
};

function makePin(spec: PinSpec, side: 'left' | 'right', row: number): BoardPin {
  if (typeof spec === 'number') {
    const flags = flagsOf(spec);
    const alias = ALIAS[spec] ?? null;
    return {
      label: `GPIO ${spec}`,
      printed: alias ? `${spec} (${alias})` : String(spec),
      alias,
      gpio: spec,
      kind: 'gpio',
      side,
      row,
      flags,
      notes: flags.map((flag) => ({ flag, text: noteText(flag, spec) })),
      about: `A general-purpose input/output pin. In code it is number ${spec}.`,
    };
  }
  return { label: spec, printed: spec, alias: null, gpio: null, kind: NAMED[spec].kind, side, row, flags: [], notes: [], about: NAMED[spec].about };
}

/** All 38 pins: the left row antenna end first, then the right row antenna end first. */
export const PINS: BoardPin[] = [...LEFT.map((s, i) => makePin(s, 'left', i)), ...RIGHT.map((s, i) => makePin(s, 'right', i))];

/** A short id for a pin, for event names: "25", "gnd", "3v3", "en", "5v". */
export function pinKey(pin: BoardPin): string {
  return pin.gpio !== null ? String(pin.gpio) : pin.label.toLowerCase();
}

const ALIAS_KEYS: Record<string, string> = {
  VP: '36', SVP: '36', VN: '39', SVN: '39',
  TX: '1', TXD: '1', TX0: '1', TXD0: '1', RX: '3', RXD: '3', RX0: '3', RXD0: '3',
  SD2: '9', D2: '9', SD3: '10', D3: '10', CMD: '11', SD1: '8', D1: '8', SD0: '7', D0: '7', CLK: '6', SCK: '6',
  '3V3': '3v3', '3.3V': '3v3', GND: 'gnd', '5V': '5v', VIN: '5v', EN: 'en',
};

/**
 * The pin key a lesson's pin name stands for, or null if it names no pin on this board.
 * Accepts "GPIO 25", "GPIO25", "IO25", "25", "VP", "TX", "SD2", "3V3", "GND", "5V", "VIN", "EN".
 * ("D2" and the like mean the flash pins, as printed on this board, not GPIO 2.)
 */
export function keyOfName(name: string): string | null {
  const s = name.replace(/\s+/g, '').toUpperCase();
  if (ALIAS_KEYS[s]) return ALIAS_KEYS[s];
  const m = /^(?:GPIO|IO)?(\d+)$/.exec(s);
  if (m && PINS.some((p) => p.gpio === Number(m[1]))) return String(Number(m[1]));
  return null;
}

/** Every pin a name matches: "GND" matches all three ground pins. */
export function pinsNamed(name: string): BoardPin[] {
  const key = keyOfName(name);
  return key === null ? [] : PINS.filter((p) => pinKey(p) === key);
}

/** The pin for a GPIO number, if the board has it. */
export function gpioPin(n: number): BoardPin | undefined {
  return PINS.find((p) => p.gpio === n);
}

// ---------- Which pin for which job ----------

export type PinJob = 'led' | 'button' | 'analog' | 'analog-wifi';
export const PIN_JOBS: PinJob[] = ['led', 'button', 'analog', 'analog-wifi'];
export const JOB_NAMES: Record<PinJob, string> = { led: 'an LED', button: 'a button', analog: 'an analog sensor', 'analog-wifi': 'an analog sensor while Wi-Fi is on' };

export type Verdict = 'good' | 'caution' | 'bad';

export interface PinVerdict {
  verdict: Verdict;
  /** One sentence saying why. */
  reason: string;
}

const NOT_GPIO: Record<Exclude<PinKind, 'gpio'>, string> = {
  'power-3v3': '3V3 is a power pin that always sits at 3.3 V: your code can\'t switch it or read it.',
  'power-5v': '5V is a power pin, not a GPIO: your code can\'t switch it or read it, and 5 V would harm a GPIO.',
  ground: 'GND is ground, not a GPIO: your code can\'t switch it or read it.',
  enable: 'EN restarts the chip when it is pulled low: it isn\'t a GPIO your code can use.',
};

/** Whether a pin suits a job, with a one-sentence reason. */
export function pinVerdict(pin: BoardPin, job: PinJob): PinVerdict {
  if (pin.kind !== 'gpio' || pin.gpio === null) return { verdict: 'bad', reason: NOT_GPIO[pin.kind as Exclude<PinKind, 'gpio'>] };
  const n = pin.gpio;
  const has = (f: PinFlag) => pin.flags.includes(f);
  const g = `GPIO ${n}`;
  if (has('flash')) return { verdict: 'bad', reason: `${g} is wired to the flash memory that holds the program: using it crashes the board.` };
  const strapping: PinVerdict = { verdict: 'caution', reason: `${g} is a strapping pin, read at power-up, so what you attach can stop the board starting or taking a new program.` };
  const adc = has('adc1') || has('adc2');
  switch (job) {
    case 'led':
      if (has('inputOnly')) return { verdict: 'bad', reason: `${g} is input only: it can't drive an LED.` };
      if (has('serial')) return { verdict: 'caution', reason: `${g} carries the USB serial link, so the LED would flicker with every message and can upset uploads.` };
      if (has('strapping')) return strapping;
      return { verdict: 'good', reason: `${g} is an ordinary pin that can drive an LED.` };
    case 'button':
      if (has('serial')) return { verdict: 'caution', reason: `${g} carries the USB serial link, so a button there can break uploads and the Serial Monitor.` };
      if (has('strapping')) return strapping;
      if (has('inputOnly')) return { verdict: 'caution', reason: `${g} can read a button, but it has no built-in pull resistor, so you must add your own.` };
      return { verdict: 'good', reason: `${g} is an ordinary pin with built-in pull resistors: fine for a button.` };
    case 'analog':
      if (!adc) return { verdict: 'bad', reason: `${g} has no ADC, so it can't measure a voltage.` };
      if (has('strapping')) return strapping;
      if (has('adc1')) return { verdict: 'good', reason: `${g} is on ADC1: it can measure a voltage, even with Wi-Fi on.` };
      return { verdict: 'good', reason: `${g} is on ADC2: fine for measuring, as long as Wi-Fi is off.` };
    case 'analog-wifi':
      if (!adc) return { verdict: 'bad', reason: `${g} has no ADC, so it can't measure a voltage.` };
      if (has('adc2')) return { verdict: 'bad', reason: `${g} is on ADC2, which stops working while Wi-Fi runs.` };
      return { verdict: 'good', reason: `${g} is on ADC1, which keeps working while Wi-Fi runs.` };
  }
}

// ---------- The board's parts ----------

export type BoardPart = 'antenna' | 'module' | 'usb' | 'serial' | 'regulator' | 'en' | 'boot' | 'led' | 'pins';
export const BOARD_PARTS: BoardPart[] = ['antenna', 'module', 'usb', 'serial', 'regulator', 'en', 'boot', 'led', 'pins'];

export const PART_INFO: Record<BoardPart, { name: string; job: string }> = {
  antenna: { name: 'Antenna', job: 'The wavy trace at the top sends and receives Wi-Fi and Bluetooth. Keep metal and fingers off it when you need a good signal.' },
  module: { name: 'Module (the metal can)', job: 'The ESP32 chip and its flash memory sit under this metal shield. That chip is the microcontroller; the rest of the board helps you use it.' },
  usb: { name: 'USB socket', job: 'Brings in 5 V power from the cable, and carries programs and messages between the computer and the board.' },
  serial: { name: 'USB-to-serial chip', job: 'Translates between the computer\'s USB and the simple serial link the ESP32 understands, so you can upload programs and read messages.' },
  regulator: { name: '3.3 V regulator', job: 'Turns the 5 V from USB into the steady 3.3 V the ESP32 needs.' },
  en: { name: 'EN button', job: 'Restarts the ESP32: your program starts again from the beginning.' },
  boot: { name: 'BOOT button', job: 'Held down while the board restarts, it makes the ESP32 wait for a new program instead of running the old one. It is wired to GPIO 0.' },
  led: { name: 'Power LED', job: 'Lights whenever the board has power. Your program can\'t switch it.' },
  pins: { name: 'Pin rows', job: 'The board\'s connections to the outside world: GPIO pins your program uses, plus power (3V3 and 5V) and ground (GND).' },
};

// ---------- Powering the board ----------

export type PowerVerdict = 'fine' | 'caution' | 'never';
export const POWER_VERDICT_NAMES: Record<PowerVerdict, string> = { fine: 'Fine', caution: 'Take care', never: 'Never' };

/**
 * Stretches of the power path. `pin5-in` is power fed in at the 5V pin, `pin5-out` power taken out of it,
 * and the same for `pin3-...` at the 3V3 pin.
 */
export type PowerSegment = 'usb' | 'rail5' | 'pin5-in' | 'pin5-out' | 'reg' | 'rail3' | 'chip' | 'pin3-in' | 'pin3-out';

/** What is plugged into the USB socket, the 5V pin and the 3V3 pin. */
export type UsbThing = 'laptop' | 'charger' | null;
export type PinThing = 'supply5' | 'battery9' | 'module5' | 'supply3' | 'sensor' | 'motor' | null;

export interface PowerSetup {
  id: string;
  /** The button's words. */
  button: string;
  verdict: PowerVerdict;
  /** One sentence. */
  reason: string;
  flows: PowerSegment[];
  /** Stretches carrying too much, or fighting: drawn in red. */
  danger: PowerSegment[];
  usb: UsbThing;
  at5: PinThing;
  at3: PinThing;
}

const USB_PATH: PowerSegment[] = ['usb', 'rail5', 'reg', 'rail3', 'chip'];
const PIN5_PATH: PowerSegment[] = ['pin5-in', 'rail5', 'reg', 'rail3', 'chip'];

export const POWER_SETUPS: PowerSetup[] = [
  { id: 'usb', button: 'USB from a computer', verdict: 'fine', reason: 'The cable brings 5 V, and the regulator turns it into the 3.3 V the chip needs.', flows: USB_PATH, danger: [], usb: 'laptop', at5: null, at3: null },
  { id: 'usb-charger', button: 'USB phone charger', verdict: 'fine', reason: 'A USB charger gives the same 5 V as a computer, so the board runs just the same; it only can\'t talk to a computer.', flows: USB_PATH, danger: [], usb: 'charger', at5: null, at3: null },
  { id: '5v-pin', button: '5 V into the 5V pin', verdict: 'caution', reason: 'It works, but nothing protects this input: it must be a steady 5 V, the right way round, with USB unplugged.', flows: PIN5_PATH, danger: [], usb: null, at5: 'supply5', at3: null },
  { id: 'battery-9v-5v-pin', button: '9 V battery on the 5V pin', verdict: 'never', reason: 'The 5V pin is built for about 5 V: 9 V overheats the regulator and can damage the parts on the 5 V line.', flows: PIN5_PATH, danger: ['pin5-in', 'rail5', 'reg'], usb: null, at5: 'battery9', at3: null },
  { id: 'usb-plus-3v3-feed', button: 'USB, plus power fed into 3V3', verdict: 'never', reason: 'Two supplies now push against each other on the 3.3 V line, and the regulator, your supply or the chip can be damaged.', flows: [...USB_PATH, 'pin3-in'], danger: ['reg', 'rail3', 'pin3-in'], usb: 'laptop', at5: null, at3: 'supply3' },
  { id: '3v3-sensor-load', button: 'USB, with a sensor on 3V3', verdict: 'fine', reason: 'A small sensor takes only a few milliamps from 3V3, well within what the regulator can spare.', flows: [...USB_PATH, 'pin3-out'], danger: [], usb: 'laptop', at5: null, at3: 'sensor' },
  { id: 'usb-plus-5v-feed', button: 'USB, plus 5 V on the 5V pin', verdict: 'caution', reason: 'Two 5 V supplies are now joined: some boards cope, but unless you know your board\'s design, use one at a time.', flows: [...USB_PATH, 'pin5-in'], danger: ['pin5-in'], usb: 'laptop', at5: 'supply5', at3: null },
  { id: '3v3-pin-feed', button: '3.3 V into the 3V3 pin', verdict: 'caution', reason: 'This skips the regulator, so the supply must be a steady 3.0 to 3.6 V, with USB unplugged.', flows: ['pin3-in', 'rail3', 'chip'], danger: [], usb: null, at5: null, at3: 'supply3' },
  { id: '5v-module-load', button: 'USB, with a 5 V module on 5V', verdict: 'fine', reason: 'With USB plugged in, the 5V pin can power a small 5 V module; just keep that module\'s 5 V signals off the GPIO pins.', flows: [...USB_PATH, 'pin5-out'], danger: [], usb: 'laptop', at5: 'module5', at3: null },
  { id: '3v3-motor-load', button: 'USB, with a motor on 3V3', verdict: 'never', reason: 'A motor wants far more current than the regulator can spare: the 3.3 V sags, the chip keeps restarting and the regulator overheats.', flows: [...USB_PATH, 'pin3-out'], danger: ['reg', 'rail3', 'pin3-out'], usb: 'laptop', at5: null, at3: 'motor' },
];

/** The setups a power picture offers when its config lists none. */
export const DEFAULT_POWER_SETUPS = ['usb', 'usb-charger', '5v-pin', 'battery-9v-5v-pin', 'usb-plus-3v3-feed', '3v3-sensor-load'];

export function powerSetup(id: string): PowerSetup | undefined {
  return POWER_SETUPS.find((s) => s.id === id);
}

// ---------- A voltage wired to a pin ----------

/** The most a pin can take: about 3.6 V. Above it the pin can be damaged. */
export const PIN_MAX_VOLTS = 3.6;

export interface WireSource {
  id: string;
  /** The button's words. */
  button: string;
  /** What it is, for the status line. */
  what: string;
  volts: number;
}

export const WIRE_SOURCES: WireSource[] = [
  { id: 'signal-3v3', button: 'A 3.3 V part', what: 'the output of another 3.3 V part', volts: 3.3 },
  { id: 'divider-5v', button: '5 V through a divider', what: '5 V brought down to about 3.3 V by two resistors', volts: 3.3 },
  { id: 'usb-5v', button: '5 V from USB', what: 'the 5 V from USB', volts: 5 },
  { id: 'comparator-6v', button: 'Night-light comparator', what: 'the night-light\'s comparator output, on its 6 V supply', volts: 6 },
  { id: 'battery-9v', button: '9 V battery', what: 'a 9 V battery', volts: 9 },
];

export function wireSource(id: string): WireSource | undefined {
  return WIRE_SOURCES.find((s) => s.id === id);
}

export type PinState = 'safe' | 'damaged' | 'unreliable';

export interface PinOutcome {
  state: PinState;
  reason: string;
}

/** What a pin makes of a voltage wired to it. Without a shared ground the reading is not reliable. */
export function wireOutcome(volts: number, sharedGround: boolean): PinOutcome {
  const v = `${plain(volts, 1)} V`;
  if (!sharedGround)
    return {
      state: 'unreliable',
      reason: `With no shared ground, the pin has nothing to measure the ${v} against, so it reads HIGH or LOW at random.${volts > PIN_MAX_VOLTS ? ` Join the grounds and ${v} would damage the pin.` : ''}`,
    };
  if (volts > PIN_MAX_VOLTS) return { state: 'damaged', reason: `${v} is more than the ${plain(PIN_MAX_VOLTS, 1)} V a pin can take, so the pin is damaged.` };
  return { state: 'safe', reason: `${v} is within the pin's 3.3 V range, so it reads HIGH and comes to no harm.` };
}

// ---------- Blinking on its own ----------

export type BlinkPower = 'laptop' | 'unplugged' | 'power-bank';
export const BLINK_POWERS: BlinkPower[] = ['laptop', 'unplugged', 'power-bank'];
export const BLINK_POWER_BUTTONS: Record<BlinkPower, string> = { laptop: 'Laptop', unplugged: 'Unplugged', 'power-bank': 'Power bank' };

/** The event a power button sends: power-laptop, power-unplugged, power-bank. */
export function blinkPowerEvent(p: BlinkPower): string {
  return p === 'power-bank' ? 'power-bank' : `power-${p}`;
}

/** Whether the program restarts when the power changes: any change that ends with the board powered. */
export function restartsOn(from: BlinkPower, to: BlinkPower): boolean {
  return from !== to && to !== 'unplugged';
}

/** Where a blinking program is after `seconds` of running, with the LED on for `halfSeconds` and off for as long. */
export function blinkAt(seconds: number, halfSeconds: number): { on: boolean; blinks: number } {
  const period = halfSeconds * 2;
  const t = Math.max(0, seconds);
  return { on: t % period < halfSeconds, blinks: Math.floor(t / period) + 1 };
}

// ---------- Gadgets in blocks ----------

export type Block = 'input' | 'decision' | 'output' | 'power';
export const BLOCKS: Block[] = ['input', 'decision', 'output', 'power'];
export const BLOCK_NAMES: Record<Block, string> = { input: 'Input', decision: 'Decision', output: 'Output', power: 'Power' };

export interface GadgetPart {
  id: string;
  /** The name shown under its drawing. */
  name: string;
  block: Block;
  /** What it does, for the feedback: "switches the heater". */
  does: string;
  /** Feedback that replaces the general wording for a particular wrong block. */
  why?: Partial<Record<Block, string>>;
}

export type Device = 'thermostat' | 'porch-light' | 'kettle' | 'night-light';
export const DEVICES: Device[] = ['thermostat', 'porch-light', 'kettle', 'night-light'];

export interface Gadget {
  name: string;
  parts: GadgetPart[];
  /** Something drawn for context that is not labeled, such as the heater a thermostat switches. */
  scenery: string | null;
}

export const GADGETS: Record<Device, Gadget> = {
  thermostat: {
    name: 'A room thermostat',
    scenery: 'heater',
    parts: [
      { id: 'sensor', name: 'temperature sensor', block: 'input', does: 'measures how warm the room is' },
      { id: 'dial', name: 'setting dial', block: 'input', does: 'lets you choose the temperature you want', why: { decision: 'The dial doesn\'t decide anything: it only tells the controller the temperature you want.' } },
      { id: 'controller', name: 'controller', block: 'decision', does: 'compares the room with the setting' },
      { id: 'relay', name: 'heater relay', block: 'output', does: 'switches the heater' },
      { id: 'battery', name: 'battery', block: 'power', does: 'supplies the energy' },
    ],
  },
  'porch-light': {
    name: 'A porch light that turns on when someone walks up',
    scenery: 'lamp',
    parts: [
      { id: 'motion', name: 'motion sensor', block: 'input', does: 'notices warm bodies moving' },
      { id: 'controller', name: 'controller', block: 'decision', does: 'decides when to turn the lamp on and for how long' },
      { id: 'switch', name: 'lamp switch', block: 'output', does: 'switches the lamp' },
      { id: 'supply', name: 'power supply', block: 'power', does: 'supplies the energy' },
    ],
  },
  kettle: {
    name: 'An electric kettle',
    scenery: null,
    parts: [
      { id: 'button', name: 'on button', block: 'input', does: 'tells the controller you want hot water' },
      { id: 'sensor', name: 'temperature sensor', block: 'input', does: 'measures how hot the water is' },
      { id: 'controller', name: 'controller', block: 'decision', does: 'decides when the water has boiled' },
      { id: 'element', name: 'heating element', block: 'output', does: 'heats the water' },
      { id: 'supply', name: 'mains lead', block: 'power', does: 'supplies the energy' },
    ],
  },
  'night-light': {
    name: 'The Electronics night-light',
    scenery: null,
    parts: [
      { id: 'divider', name: 'light sensor and resistor', block: 'input', does: 'turns the light level into a voltage' },
      { id: 'comparator', name: 'comparator', block: 'decision', does: 'compares that voltage with a set level' },
      { id: 'transistor', name: 'transistor', block: 'output', does: 'switches the LED' },
      { id: 'led', name: 'LED', block: 'output', does: 'gives the light' },
      { id: 'battery', name: '9 V battery', block: 'power', does: 'supplies the energy' },
    ],
  },
};

/** One line saying why a part does not belong in the block the learner chose. */
export function wrongReason(part: GadgetPart, chose: Block): string {
  if (part.why?.[chose]) return part.why[chose] as string;
  const the = `The ${part.name}`;
  switch (part.block) {
    case 'input':
      if (chose === 'decision') return `${the} doesn't decide anything: it ${part.does} and leaves the choosing to the controller.`;
      if (chose === 'output') return `${the} doesn't act on the world: it ${part.does}.`;
      return `${the} doesn't supply energy: it ${part.does}.`;
    case 'decision':
      if (chose === 'input') return `${the} doesn't sense anything itself: it reads the inputs and ${part.does}.`;
      if (chose === 'output') return `${the} doesn't do the work itself: it ${part.does}, then tells the output what to do.`;
      return `${the} uses energy; it doesn't supply it: its job is to decide.`;
    case 'output':
      if (chose === 'input') return `${the} doesn't sense anything: it ${part.does} when told to.`;
      if (chose === 'decision') return `${the} doesn't decide anything: it ${part.does} when told to.`;
      return `${the} uses energy to do its job; it doesn't supply it.`;
    case 'power':
      if (chose === 'input') return `${the} doesn't sense anything: it supplies the energy every other part runs on.`;
      if (chose === 'decision') return `${the} doesn't decide anything: it supplies the energy every other part runs on.`;
      return `${the} isn't the part that acts: it supplies the energy every other part runs on.`;
  }
}

// ---------- Checking a lesson's picture ----------

type Config = Record<string, unknown>;

const isFlag = (v: unknown) => v === undefined || typeof v === 'boolean';
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isList = (v: unknown): v is unknown[] => Array.isArray(v) && v.length > 0;

function unknownFields(config: Config, allowed: string[], out: string[]) {
  for (const key of Object.keys(config)) if (!allowed.includes(key)) out.push(`"${key}" is not a setting this picture understands`);
}

function flags(config: Config, names: string[], out: string[]) {
  for (const name of names) if (!isFlag(config[name])) out.push(`"${name}" must be true or false`);
}

function noRepeats(list: unknown[], what: string, out: string[]) {
  if (new Set(list.map(String)).size !== list.length) out.push(`${what} lists something twice`);
}

export type BoardMode = 'tour' | 'pins' | 'power' | 'wire' | 'blink';
export const BOARD_MODES: BoardMode[] = ['tour', 'pins', 'power', 'wire', 'blink'];

const MODE_FIELDS: Record<BoardMode, string[]> = {
  tour: ['parts'],
  pins: ['find', 'job', 'expect'],
  power: ['setups', 'start', 'expect'],
  wire: ['sources', 'start', 'pin', 'sharedGround', 'groundToggle', 'expect'],
  blink: ['pin', 'powers', 'start', 'ms'],
};
const COMMON_FIELDS = ['mode', 'highlight', 'hide', 'still'];

export const DEFAULT_BOARD_PIN = 'GPIO 23';

/** The pin a blink or wire picture uses: a right-row GPIO pin. Falls back to GPIO 23. */
export function boardPinOf(config: Config = {}): BoardPin {
  const named = typeof config.pin === 'string' ? pinsNamed(config.pin) : [];
  const pin = named.length === 1 ? named[0] : undefined;
  const usable = pin && pin.side === 'right' && pin.kind === 'gpio' && !pin.flags.includes('flash') && !pin.flags.includes('serial');
  return usable ? pin : (pinsNamed(DEFAULT_BOARD_PIN)[0] as BoardPin);
}

/**
 * The ground pin on the right row that a blink or wire picture runs its ground wire to:
 * the nearest one at least four rows away, so the parts between them have room.
 */
export function groundFor(pin: BoardPin): BoardPin {
  const grounds = PINS.filter((p) => p.side === 'right' && p.kind === 'ground' && Math.abs(p.row - pin.row) >= 4);
  return grounds.reduce((best, g) => (Math.abs(g.row - pin.row) < Math.abs(best.row - pin.row) ? g : best));
}

/** Problems with a `devboard` picture's settings, in plain words. An empty list means it is fine. */
export function checkDevBoard(config: Config = {}): string[] {
  const out: string[] = [];
  const mode = (config.mode ?? 'tour') as BoardMode;
  if (!BOARD_MODES.includes(mode)) return [`"mode" must be one of ${BOARD_MODES.join(', ')}`];
  unknownFields(config, [...COMMON_FIELDS, ...BOARD_MODES.flatMap((m) => MODE_FIELDS[m])], out);
  for (const m of BOARD_MODES)
    if (m !== mode) for (const f of MODE_FIELDS[m]) if (!MODE_FIELDS[mode].includes(f) && config[f] !== undefined) out.push(`"${f}" only applies in mode ${m}`);
  flags(config, ['hide', 'still', 'sharedGround', 'groundToggle'], out);

  if (config.highlight !== undefined) {
    if (!isList(config.highlight) || !config.highlight.every((h) => typeof h === 'string')) out.push('"highlight" must be a list of pin names (such as "GPIO 25" or "GND") or board parts');
    else for (const h of config.highlight as string[]) if (!BOARD_PARTS.includes(h as BoardPart) && keyOfName(h) === null) out.push(`"${h}" in "highlight" is neither a pin on this board nor a part (${BOARD_PARTS.join(', ')})`);
  }

  if (mode === 'tour' && config.parts !== undefined) {
    if (!isList(config.parts) || !config.parts.every((p) => BOARD_PARTS.includes(p as BoardPart))) out.push(`"parts" must be a list from: ${BOARD_PARTS.join(', ')}`);
    else noRepeats(config.parts, '"parts"', out);
  }

  if (mode === 'pins') {
    if (config.find !== undefined && config.job !== undefined) out.push('use "find" or "job", not both');
    if (config.find !== undefined) {
      if (!isList(config.find) || !config.find.every((f) => typeof f === 'string')) out.push('"find" must be a list of pin names, such as "GPIO 25" or "GND"');
      else {
        for (const f of config.find as string[]) if (keyOfName(f) === null) out.push(`"${f}" in "find" is not a pin on this board`);
        noRepeats((config.find as string[]).map((f) => keyOfName(f) ?? f), '"find"', out);
      }
    }
    if (config.job !== undefined && !PIN_JOBS.includes(config.job as PinJob)) out.push(`"job" must be one of ${PIN_JOBS.join(', ')}`);
    if (config.expect !== undefined) {
      const claimed = config.expect as Record<string, unknown>;
      if (config.job === undefined) out.push('"expect" in mode pins needs a "job" to judge the pins against');
      else if (typeof claimed !== 'object' || claimed === null || Array.isArray(claimed)) out.push('"expect" must map pin names to good, caution or bad');
      else if (PIN_JOBS.includes(config.job as PinJob))
        for (const [name, want] of Object.entries(claimed)) {
          const pins = pinsNamed(name);
          if (pins.length === 0) out.push(`"${name}" in "expect" is not a pin on this board`);
          else if (want !== 'good' && want !== 'caution' && want !== 'bad') out.push(`"expect" for ${name} must be good, caution or bad`);
          else {
            const got = pinVerdict(pins[0], config.job as PinJob).verdict;
            if (got !== want) out.push(`${name} for ${JOB_NAMES[config.job as PinJob]} is "${got}", but the lesson expects "${String(want)}"`);
          }
        }
    }
  }

  if (mode === 'power') {
    const ids = config.setups ?? DEFAULT_POWER_SETUPS;
    if (!isList(ids) || !ids.every((id) => typeof id === 'string' && powerSetup(id))) out.push(`"setups" must be a list from: ${POWER_SETUPS.map((s) => s.id).join(', ')}`);
    else {
      noRepeats(ids, '"setups"', out);
      if (config.start !== undefined && !ids.includes(config.start)) out.push(`the starting setup "${String(config.start)}" is not one of the setups`);
      if (config.expect !== undefined) {
        const claimed = config.expect as Record<string, unknown>;
        if (typeof claimed !== 'object' || claimed === null || Array.isArray(claimed)) out.push('"expect" must map setups to fine, caution or never');
        else
          for (const [id, want] of Object.entries(claimed)) {
            const s = powerSetup(id);
            if (!s || !ids.includes(id)) out.push(`"${id}" in "expect" is not one of the setups`);
            else if (s.verdict !== want) out.push(`the setup "${id}" is "${s.verdict}", but the lesson expects "${String(want)}"`);
          }
      }
    }
  }

  if (mode === 'wire' || mode === 'blink') {
    if (config.pin !== undefined) {
      const pins = typeof config.pin === 'string' ? pinsNamed(config.pin) : [];
      if (pins.length !== 1 || pins[0].kind !== 'gpio') out.push('"pin" must name one GPIO pin, such as "GPIO 23"');
      else if (pins[0].side !== 'right') out.push(`"pin" must be on the right-hand row (GPIO 23, 22, 21, 19, 18, 5, 17, 16, 4, 0, 2 or 15), so the drawing has room for the wiring`);
      else if (pins[0].flags.includes('flash')) out.push(`${pins[0].label} is a flash pin: pick one a lesson would really use`);
      else if (pins[0].flags.includes('serial')) out.push(`${pins[0].label} is a USB serial pin: pick one a lesson would really use`);
    }
  }

  if (mode === 'wire') {
    const ids = config.sources;
    if (!isList(ids) || !ids.every((id) => typeof id === 'string' && wireSource(id))) out.push(`"sources" must be a list from: ${WIRE_SOURCES.map((s) => s.id).join(', ')}`);
    else {
      noRepeats(ids, '"sources"', out);
      if (config.start !== undefined && !ids.includes(config.start)) out.push(`the starting source "${String(config.start)}" is not one of the sources`);
      if (config.expect !== undefined) {
        const claimed = config.expect as Record<string, unknown>;
        const shared = config.sharedGround !== false;
        if (typeof claimed !== 'object' || claimed === null || Array.isArray(claimed)) out.push('"expect" must map sources to safe, damaged or unreliable');
        else
          for (const [id, want] of Object.entries(claimed)) {
            const s = wireSource(id);
            if (!s || !ids.includes(id)) out.push(`"${id}" in "expect" is not one of the sources`);
            else {
              const got = wireOutcome(s.volts, shared).state;
              if (got !== want) out.push(`${s.button} on a pin is "${got}"${shared ? '' : ' with no shared ground'}, but the lesson expects "${String(want)}"`);
            }
          }
      }
    }
  }

  if (mode === 'blink') {
    const ids = config.powers ?? BLINK_POWERS;
    if (!isList(ids) || !ids.every((id) => BLINK_POWERS.includes(id as BlinkPower))) out.push(`"powers" must be a list from: ${BLINK_POWERS.join(', ')}`);
    else {
      noRepeats(ids, '"powers"', out);
      if (config.start !== undefined && !ids.includes(config.start)) out.push(`the starting power "${String(config.start)}" is not one of the choices`);
    }
    if (config.ms !== undefined && (!isNumber(config.ms) || config.ms < 150 || config.ms > 2000)) out.push('"ms" (how long the LED stays on, and then off) must be from 150 to 2000');
  }

  if (config.still === true && config.hide === true && mode === 'tour') out.push('"still" and "hide" together leave a tour with nothing to do: drop one');
  return out;
}

/** Problems with a `gadget` picture's settings, in plain words. An empty list means it is fine. */
export function checkGadget(config: Config = {}): string[] {
  const out: string[] = [];
  unknownFields(config, ['device', 'labeled', 'hide', 'still', 'expect'], out);
  flags(config, ['labeled', 'hide', 'still'], out);
  if (!DEVICES.includes(config.device as Device)) return [...out, `"device" must be one of ${DEVICES.join(', ')}`];
  const gadget = GADGETS[config.device as Device];
  if (config.labeled === true && config.hide === true) out.push('"labeled" shows the answers and "hide" hides them: use one');
  if (config.expect !== undefined) {
    const claimed = config.expect as Record<string, unknown>;
    if (typeof claimed !== 'object' || claimed === null || Array.isArray(claimed)) out.push('"expect" must map parts to input, decision, output or power');
    else
      for (const [id, want] of Object.entries(claimed)) {
        const part = gadget.parts.find((p) => p.id === id);
        if (!part) out.push(`"${id}" in "expect" is not a part of the ${config.device} (${gadget.parts.map((p) => p.id).join(', ')})`);
        else if (part.block !== want) out.push(`the ${part.name} is "${part.block}", but the lesson expects "${String(want)}"`);
      }
  }
  return out;
}

/** Every event the dev board picture can send. */
export const DEVBOARD_EVENTS: RegExp[] = [
  /^named-(antenna|module|usb|serial|regulator|en|boot|led|pins|all)$/,
  /^(found|picked|pin)-(\d+|3v3|5v|gnd|en)$/,
  /^found-all$/,
  /^chose-(good|caution|bad)$/,
  /^setup-[\w-]+$/,
  /^verdict-(fine|caution|never)$/,
  /^source-[\w-]+$/,
  /^pin-(safe|damaged|unreliable)$/,
  /^ground-(shared|missing)$/,
  /^(reset|restarted|power-laptop|power-unplugged|power-bank)$/,
];

/** Every event the gadget picture can send. */
export const GADGET_EVENTS: RegExp[] = [/^block-(input|decision|output|power)$/, /^(labeled|wrong)-\w+$/, /^labeled-all$/];
