import { describe, expect, it } from 'vitest';
import {
  ADC1_PINS,
  ADC2_PINS,
  BLINK_POWERS,
  BLOCKS,
  DEFAULT_POWER_SETUPS,
  DEVBOARD_EVENTS,
  DEVICES,
  GADGETS,
  GADGET_EVENTS,
  PINS,
  PIN_JOBS,
  POWER_SETUPS,
  WIRE_SOURCES,
  blinkAt,
  blinkPowerEvent,
  boardPinOf,
  checkDevBoard,
  checkGadget,
  gpioPin,
  groundFor,
  keyOfName,
  pinKey,
  pinVerdict,
  pinsNamed,
  powerSetup,
  restartsOn,
  wireOutcome,
  wrongReason,
} from './esp32';

const gp = (n: number) => {
  const pin = gpioPin(n);
  if (!pin) throw new Error(`no GPIO ${n}`);
  return pin;
};
const named = (name: string) => pinsNamed(name)[0];
const column = (side: 'left' | 'right') => PINS.filter((p) => p.side === side).map((p) => p.printed);

describe('the DevKitC V4 pin layout', () => {
  it('has 38 pins, 19 a side, in the documented order', () => {
    expect(PINS).toHaveLength(38);
    expect(column('left')).toEqual(['3V3', 'EN', '36 (VP)', '39 (VN)', '34', '35', '32', '33', '25', '26', '27', '14', '12', 'GND', '13', '9 (SD2)', '10 (SD3)', '11 (CMD)', '5V']);
    expect(column('right')).toEqual(['GND', '23', '22', '1 (TX)', '3 (RX)', '21', 'GND', '19', '18', '5', '17', '16', '4', '0', '2', '15', '8 (SD1)', '7 (SD0)', '6 (CLK)']);
  });

  it('numbers rows from the antenna end', () => {
    expect(named('3V3')).toMatchObject({ side: 'left', row: 0, kind: 'power-3v3', gpio: null });
    expect(named('5V')).toMatchObject({ side: 'left', row: 18, kind: 'power-5v' });
    expect(named('EN')).toMatchObject({ kind: 'enable' });
    expect(gp(6)).toMatchObject({ side: 'right', row: 18 });
  });

  it('has three ground pins and each GPIO once', () => {
    expect(pinsNamed('GND')).toHaveLength(3);
    const numbers = PINS.filter((p) => p.gpio !== null).map((p) => p.gpio);
    expect(new Set(numbers).size).toBe(numbers.length);
    expect(numbers).toHaveLength(32);
  });

  it('flags the awkward pins', () => {
    for (const n of [6, 7, 8, 9, 10, 11]) expect(gp(n).flags).toContain('flash');
    for (const n of [0, 2, 5, 12, 15]) expect(gp(n).flags).toContain('strapping');
    for (const n of [34, 35, 36, 39]) expect(gp(n).flags).toContain('inputOnly');
    for (const n of [1, 3]) expect(gp(n).flags).toContain('serial');
    for (const n of ADC1_PINS) expect(gp(n).flags).toContain('adc1');
    for (const n of ADC2_PINS) expect(gp(n).flags).toContain('adc2');
    expect(gp(23).flags).toEqual([]);
    expect(gp(4).flags).toEqual(['adc2']);
    expect(gp(12).flags).toEqual(['strapping', 'adc2']);
  });

  it('gives every flag a plain note', () => {
    for (const pin of PINS) {
      expect(pin.notes.map((n) => n.flag)).toEqual(pin.flags);
      for (const n of pin.notes) expect(n.text.length).toBeGreaterThan(10);
      expect(pin.about.length).toBeGreaterThan(10);
    }
    expect(gp(25).notes.find((n) => n.flag === 'adc2')?.text).toMatch(/Wi-Fi/);
    expect(gp(0).notes[0].text).toMatch(/BOOT/);
  });

  it('reads the many ways a pin is named', () => {
    for (const name of ['GPIO 25', 'GPIO25', 'gpio 25', 'IO25', '25']) expect(keyOfName(name)).toBe('25');
    expect(keyOfName('VP')).toBe('36');
    expect(keyOfName('TX')).toBe('1');
    expect(keyOfName('SD2')).toBe('9');
    expect(keyOfName('VIN')).toBe('5v');
    expect(keyOfName('3V3')).toBe('3v3');
    expect(keyOfName('gnd')).toBe('gnd');
    expect(keyOfName('GPIO 24')).toBeNull();
    expect(keyOfName('GPIO 37')).toBeNull();
    expect(keyOfName('A')).toBeNull();
    expect(pinKey(gp(25))).toBe('25');
    expect(pinKey(named('3V3'))).toBe('3v3');
  });
});

describe('pinVerdict', () => {
  it('matches the examples in the plan', () => {
    expect(pinVerdict(gp(34), 'led').verdict).toBe('bad');
    expect(pinVerdict(gp(34), 'led').reason).toMatch(/input only/);
    expect(pinVerdict(gp(12), 'button').verdict).toBe('caution');
    expect(pinVerdict(gp(12), 'button').reason).toMatch(/strapping/);
    expect(pinVerdict(gp(25), 'analog-wifi').verdict).toBe('bad');
    expect(pinVerdict(gp(25), 'analog-wifi').reason).toMatch(/ADC2/);
  });

  it('never lets you use a flash pin or a power pin', () => {
    for (const job of PIN_JOBS) {
      for (const n of [6, 7, 8, 9, 10, 11]) expect(pinVerdict(gp(n), job).verdict).toBe('bad');
      for (const name of ['3V3', '5V', 'GND', 'EN']) expect(pinVerdict(named(name), job).verdict).toBe('bad');
    }
  });

  it('judges LEDs', () => {
    for (const n of [4, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33]) expect(pinVerdict(gp(n), 'led').verdict).toBe('good');
    for (const n of [0, 2, 5, 12, 15, 1, 3]) expect(pinVerdict(gp(n), 'led').verdict).toBe('caution');
    for (const n of [34, 35, 36, 39]) expect(pinVerdict(gp(n), 'led').verdict).toBe('bad');
  });

  it('judges buttons', () => {
    expect(pinVerdict(gp(23), 'button').verdict).toBe('good');
    expect(pinVerdict(gp(34), 'button').verdict).toBe('caution');
    expect(pinVerdict(gp(34), 'button').reason).toMatch(/pull/);
    expect(pinVerdict(gp(3), 'button').verdict).toBe('caution');
    expect(pinVerdict(gp(0), 'button').verdict).toBe('caution');
  });

  it('judges analog pins with and without Wi-Fi', () => {
    for (const n of ADC1_PINS) {
      expect(pinVerdict(gp(n), 'analog').verdict).toBe('good');
      expect(pinVerdict(gp(n), 'analog-wifi').verdict).toBe('good');
    }
    for (const n of [4, 13, 14, 25, 26, 27]) {
      expect(pinVerdict(gp(n), 'analog').verdict).toBe('good');
      expect(pinVerdict(gp(n), 'analog-wifi').verdict).toBe('bad');
    }
    for (const n of [0, 2, 12, 15]) {
      expect(pinVerdict(gp(n), 'analog').verdict).toBe('caution');
      expect(pinVerdict(gp(n), 'analog-wifi').verdict).toBe('bad');
    }
    for (const n of [1, 3, 5, 16, 17, 18, 19, 21, 22, 23]) {
      expect(pinVerdict(gp(n), 'analog').verdict).toBe('bad');
      expect(pinVerdict(gp(n), 'analog').reason).toMatch(/no ADC/);
    }
  });

  it('gives a one-sentence reason every time', () => {
    for (const pin of PINS)
      for (const job of PIN_JOBS) {
        const { reason } = pinVerdict(pin, job);
        expect(reason).toMatch(/\.$/);
        expect(reason.slice(0, -1)).not.toMatch(/\. /);
      }
  });
});

describe('power setups', () => {
  it('has the six built-in setups with the right verdicts', () => {
    const verdicts = Object.fromEntries(DEFAULT_POWER_SETUPS.map((id) => [id, powerSetup(id)?.verdict]));
    expect(verdicts).toEqual({ usb: 'fine', 'usb-charger': 'fine', '5v-pin': 'caution', 'battery-9v-5v-pin': 'never', 'usb-plus-3v3-feed': 'never', '3v3-sensor-load': 'fine' });
  });

  it('draws power reaching the chip in every setup, and danger only where it is not fine', () => {
    for (const s of POWER_SETUPS) {
      expect(s.flows).toContain('chip');
      for (const d of s.danger) expect(s.flows).toContain(d);
      if (s.verdict === 'fine') expect(s.danger).toEqual([]);
      if (s.verdict === 'never') expect(s.danger.length).toBeGreaterThan(0);
    }
    expect(powerSetup('5v-pin')?.flows).not.toContain('usb');
    expect(powerSetup('3v3-pin-feed')?.flows).not.toContain('reg');
  });

  it('has unique ids and buttons', () => {
    expect(new Set(POWER_SETUPS.map((s) => s.id)).size).toBe(POWER_SETUPS.length);
    expect(new Set(POWER_SETUPS.map((s) => s.button)).size).toBe(POWER_SETUPS.length);
  });
});

describe('a voltage on a pin', () => {
  it('is safe at 3.3 V and damaging above about 3.6 V', () => {
    expect(wireOutcome(3.3, true).state).toBe('safe');
    expect(wireOutcome(3.6, true).state).toBe('safe');
    expect(wireOutcome(5, true).state).toBe('damaged');
    expect(wireOutcome(6, true).state).toBe('damaged');
    expect(wireOutcome(9, true).reason).toMatch(/9 V is more than the 3.6 V/);
  });

  it('is not reliably read without a shared ground', () => {
    expect(wireOutcome(3.3, false).state).toBe('unreliable');
    expect(wireOutcome(9, false).reason).toMatch(/would damage/);
    expect(wireOutcome(3.3, false).reason).not.toMatch(/damage/);
  });

  it('knows its sources', () => {
    const states = Object.fromEntries(WIRE_SOURCES.map((s) => [s.id, wireOutcome(s.volts, true).state]));
    expect(states).toEqual({ 'signal-3v3': 'safe', 'divider-5v': 'safe', 'usb-5v': 'damaged', 'comparator-6v': 'damaged', 'battery-9v': 'damaged' });
  });

  it('picks a ground far enough from the pin for the wiring', () => {
    for (const pin of PINS.filter((p) => p.side === 'right' && p.kind === 'gpio' && !p.flags.includes('flash') && !p.flags.includes('serial'))) {
      const g = groundFor(pin);
      expect(g.kind).toBe('ground');
      expect(g.side).toBe('right');
      expect(Math.abs(g.row - pin.row)).toBeGreaterThanOrEqual(4);
    }
    expect(boardPinOf({}).label).toBe('GPIO 23');
    expect(boardPinOf({ pin: 'GPIO 4' }).label).toBe('GPIO 4');
    expect(boardPinOf({ pin: 'GPIO 25' }).label).toBe('GPIO 23');
    expect(boardPinOf({ pin: 'TX' }).label).toBe('GPIO 23');
  });
});

describe('blinking', () => {
  it('toggles every half period and counts blinks from the start', () => {
    expect(blinkAt(0, 0.5)).toEqual({ on: true, blinks: 1 });
    expect(blinkAt(0.6, 0.5)).toEqual({ on: false, blinks: 1 });
    expect(blinkAt(1.0, 0.5)).toEqual({ on: true, blinks: 2 });
    expect(blinkAt(10.2, 0.5)).toEqual({ on: true, blinks: 11 });
  });

  it('restarts when power returns', () => {
    expect(restartsOn('unplugged', 'laptop')).toBe(true);
    expect(restartsOn('laptop', 'power-bank')).toBe(true);
    expect(restartsOn('laptop', 'unplugged')).toBe(false);
    expect(restartsOn('laptop', 'laptop')).toBe(false);
    expect(BLINK_POWERS.map(blinkPowerEvent)).toEqual(['power-laptop', 'power-unplugged', 'power-bank']);
  });
});

describe('gadgets', () => {
  it('give every device at least one part in each block', () => {
    for (const d of DEVICES) for (const b of BLOCKS) expect(GADGETS[d].parts.some((p) => p.block === b)).toBe(true);
  });

  it('makes the night-light comparator the decision', () => {
    const parts = GADGETS['night-light'].parts;
    expect(parts.find((p) => p.id === 'comparator')?.block).toBe('decision');
    expect(parts.filter((p) => p.block === 'output').map((p) => p.id)).toEqual(['transistor', 'led']);
  });

  it('explains wrong labels in one line', () => {
    const relay = GADGETS.thermostat.parts.find((p) => p.id === 'relay');
    if (!relay) throw new Error('no relay');
    expect(wrongReason(relay, 'decision')).toBe("The heater relay doesn't decide anything: it switches the heater when told to.");
    for (const d of DEVICES)
      for (const part of GADGETS[d].parts)
        for (const b of BLOCKS)
          if (b !== part.block) {
            const why = wrongReason(part, b);
            expect(why).toMatch(/^The .+\.$/);
            expect(why).not.toMatch(/undefined/);
          }
  });
});

describe('checkDevBoard', () => {
  it('accepts sensible pictures', () => {
    expect(checkDevBoard({})).toEqual([]);
    expect(checkDevBoard({ mode: 'tour', parts: ['usb', 'regulator', 'module'], highlight: ['antenna', 'GPIO 25'] })).toEqual([]);
    expect(checkDevBoard({ mode: 'pins', find: ['GPIO 2', 'GPIO 4', 'GPIO 21', 'GPIO 22', 'GPIO 25', 'GPIO 34', 'GND', '3V3', '5V'] })).toEqual([]);
    expect(checkDevBoard({ mode: 'pins', job: 'analog-wifi', expect: { 'GPIO 34': 'good', 'GPIO 25': 'bad', 'GPIO 12': 'bad' } })).toEqual([]);
    expect(checkDevBoard({ mode: 'power', setups: ['usb', 'battery-9v-5v-pin'], start: 'usb', expect: { 'battery-9v-5v-pin': 'never' } })).toEqual([]);
    expect(checkDevBoard({ mode: 'wire', sources: ['signal-3v3', 'comparator-6v'], pin: 'GPIO 4', groundToggle: true, expect: { 'comparator-6v': 'damaged', 'signal-3v3': 'safe' } })).toEqual([]);
    expect(checkDevBoard({ mode: 'wire', sources: ['signal-3v3'], sharedGround: false, expect: { 'signal-3v3': 'unreliable' } })).toEqual([]);
    expect(checkDevBoard({ mode: 'blink', powers: ['laptop', 'unplugged', 'power-bank'], start: 'laptop', ms: 500, still: true })).toEqual([]);
  });

  it('rejects unknown and misplaced settings', () => {
    expect(checkDevBoard({ mode: 'fly' })).toEqual(['"mode" must be one of tour, pins, power, wire, blink']);
    expect(checkDevBoard({ colour: 'red' })[0]).toMatch(/"colour" is not a setting/);
    expect(checkDevBoard({ mode: 'tour', find: ['GPIO 2'] })[0]).toMatch(/"find" only applies in mode pins/);
    expect(checkDevBoard({ mode: 'blink', sources: ['usb-5v'] }).join()).toMatch(/"sources" only applies in mode wire/);
    expect(checkDevBoard({ hide: 'yes' })[0]).toMatch(/true or false/);
  });

  it('rejects bad names and lists', () => {
    expect(checkDevBoard({ highlight: ['GPIO 24'] })[0]).toMatch(/neither a pin/);
    expect(checkDevBoard({ highlight: ['A'] })[0]).toMatch(/neither a pin/);
    expect(checkDevBoard({ mode: 'tour', parts: ['usb', 'usb'] })[0]).toMatch(/twice/);
    expect(checkDevBoard({ mode: 'tour', parts: ['speaker'] })[0]).toMatch(/"parts" must be/);
    expect(checkDevBoard({ mode: 'pins', find: ['GPIO 99'] })[0]).toMatch(/not a pin/);
    expect(checkDevBoard({ mode: 'pins', find: ['GPIO 25', '25'] })[0]).toMatch(/twice/);
    expect(checkDevBoard({ mode: 'pins', find: ['GND'], job: 'led' })[0]).toMatch(/not both/);
    expect(checkDevBoard({ mode: 'pins', job: 'motor' })[0]).toMatch(/"job" must be/);
    expect(checkDevBoard({ mode: 'power', setups: ['usb', 'mains'] })[0]).toMatch(/"setups" must be/);
    expect(checkDevBoard({ mode: 'power', setups: ['usb'], start: '5v-pin' })[0]).toMatch(/starting setup/);
    expect(checkDevBoard({ mode: 'wire' })[0]).toMatch(/"sources" must be/);
    expect(checkDevBoard({ mode: 'wire', sources: ['usb-5v'], start: 'battery-9v' })[0]).toMatch(/starting source/);
    expect(checkDevBoard({ mode: 'wire', sources: ['usb-5v'], pin: 'GPIO 25' })[0]).toMatch(/right-hand row/);
    expect(checkDevBoard({ mode: 'wire', sources: ['usb-5v'], pin: 'GPIO 7' })[0]).toMatch(/flash/);
    expect(checkDevBoard({ mode: 'blink', pin: 'TX' })[0]).toMatch(/serial/);
    expect(checkDevBoard({ mode: 'blink', pin: 'GND' })[0]).toMatch(/one GPIO pin/);
    expect(checkDevBoard({ mode: 'blink', powers: ['laptop', 'mains'] })[0]).toMatch(/"powers" must be/);
    expect(checkDevBoard({ mode: 'blink', powers: ['laptop'], start: 'power-bank' })[0]).toMatch(/starting power/);
    expect(checkDevBoard({ mode: 'blink', ms: 20 })[0]).toMatch(/"ms"/);
    expect(checkDevBoard({ mode: 'tour', still: true, hide: true })[0]).toMatch(/nothing to do/);
  });

  it('catches wrong expectations', () => {
    expect(checkDevBoard({ mode: 'pins', job: 'led', expect: { 'GPIO 34': 'good' } })).toEqual(['GPIO 34 for an LED is "bad", but the lesson expects "good"']);
    expect(checkDevBoard({ mode: 'pins', expect: { 'GPIO 34': 'good' } })[0]).toMatch(/needs a "job"/);
    expect(checkDevBoard({ mode: 'pins', job: 'led', expect: { 'GPIO 99': 'good' } })[0]).toMatch(/not a pin/);
    expect(checkDevBoard({ mode: 'pins', job: 'led', expect: { 'GPIO 4': 'fine' } })[0]).toMatch(/good, caution or bad/);
    expect(checkDevBoard({ mode: 'power', expect: { '5v-pin': 'fine' } })).toEqual(['the setup "5v-pin" is "caution", but the lesson expects "fine"']);
    expect(checkDevBoard({ mode: 'power', setups: ['usb'], expect: { '5v-pin': 'caution' } })[0]).toMatch(/not one of the setups/);
    expect(checkDevBoard({ mode: 'wire', sources: ['usb-5v'], expect: { 'usb-5v': 'safe' } })[0]).toMatch(/is "damaged", but the lesson expects "safe"/);
    expect(checkDevBoard({ mode: 'wire', sources: ['usb-5v'], sharedGround: false, expect: { 'usb-5v': 'damaged' } })[0]).toMatch(/"unreliable" with no shared ground/);
  });
});

describe('checkGadget', () => {
  it('accepts every device', () => {
    for (const device of DEVICES) expect(checkGadget({ device })).toEqual([]);
    expect(checkGadget({ device: 'thermostat', expect: { relay: 'output', controller: 'decision', dial: 'input', battery: 'power' } })).toEqual([]);
    expect(checkGadget({ device: 'night-light', labeled: true, still: true })).toEqual([]);
  });

  it('rejects bad settings', () => {
    expect(checkGadget({})[0]).toMatch(/"device" must be/);
    expect(checkGadget({ device: 'toaster' })[0]).toMatch(/"device" must be/);
    expect(checkGadget({ device: 'kettle', size: 2 })[0]).toMatch(/not a setting/);
    expect(checkGadget({ device: 'kettle', labeled: true, hide: true })[0]).toMatch(/use one/);
    expect(checkGadget({ device: 'kettle', expect: { relay: 'output' } })[0]).toMatch(/not a part of the kettle/);
    expect(checkGadget({ device: 'night-light', expect: { transistor: 'decision' } })).toEqual(['the transistor is "output", but the lesson expects "decision"']);
  });
});

describe('events', () => {
  const ok = (list: RegExp[], e: string) => list.some((r) => r.test(e));
  it('lists every event the board can send', () => {
    for (const e of ['named-usb', 'named-all', 'pin-25', 'pin-gnd', 'found-3v3', 'found-all', 'picked-34', 'chose-caution', 'setup-battery-9v-5v-pin', 'verdict-never', 'source-comparator-6v', 'pin-damaged', 'pin-unreliable', 'ground-missing', 'reset', 'power-laptop', 'power-bank', 'restarted'])
      expect(ok(DEVBOARD_EVENTS, e)).toBe(true);
    for (const e of ['named-speaker', 'chose-ok', 'verdict-ok']) expect(ok(DEVBOARD_EVENTS, e)).toBe(false);
  });

  it('lists every event the gadget can send', () => {
    for (const e of ['block-input', 'labeled-relay', 'wrong-led', 'labeled-all']) expect(ok(GADGET_EVENTS, e)).toBe(true);
    expect(ok(GADGET_EVENTS, 'block-magic')).toBe(false);
  });
});
