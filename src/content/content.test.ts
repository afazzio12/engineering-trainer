/**
 * The lesson checker. Runs over every lesson file and fails if a lesson
 * disagrees with the simulator or is put together wrongly.
 */
import { describe, expect, it } from 'vitest';
import { bandsFor, readBands } from '../sim/bands';
import { JUMPER_OHMS, solveLoop, type LoopPartInput } from '../sim/loop';
import { MATERIALS } from '../sim/materials';
import { analyze, blownFuses, checkDiodeSetup, checkDiodeState, drawingsOf, flippedOf, hotParts, litParts, settle, type Changes, type DiodeCheck } from '../sim/schematic';
import { analyzeBoard, netOf, parseHole, type BoardPart } from '../sim/breadboard';
import { efficiency, joules, runHours, wattHours, wireHeat, type TimeUnit } from '../sim/power';
import { CAPS_EVENTS, checkBucket, checkCapSum, checkRipple } from '../sim/caps';
import { CAPPARTS_EVENTS, checkCapCode, checkCapFit } from '../sim/capcode';
import { RC_EVENTS, checkCurves, checkRc } from '../sim/rc';
import { DIODE_EVENTS, checkDiodeParts, checkIvCurve } from '../sim/diode';
import { LEDPARTS_EVENTS, checkDatasheet, checkStdValues, checkValve } from '../sim/ledparts';
import { BJT_EVENTS, checkBjtSwitch, checkTap } from '../sim/bjt';
import { MOSFET_EVENTS, checkMosSwitch, checkTransParts } from '../sim/mosfet';
import { LOADS_EVENTS, checkFlyback, checkPull, checkRelay } from '../sim/loads';
import { OPAMP_EVENTS, checkOpAmp, checkSensor } from '../sim/opamp';
import { DEVBOARD_EVENTS, GADGET_EVENTS, checkDevBoard, checkGadget } from '../sim/esp32';
import { WAVES_EVENTS, checkAcDc, checkScope, checkWave } from '../sim/waves';
import { AMPS_EVENTS, checkAmp, checkSignalKind } from '../sim/amps';
import { FILTERS_EVENTS, checkCoil, checkFilter, checkReactance } from '../sim/filters';
import { SUPPLY_EVENTS, checkMains, checkRectifier, checkRegulator, checkTransformer } from '../sim/supply';
import { PROJECT_EVENTS, checkBlocks, checkBudget, checkNightLight, checkSheet } from '../sim/project';
import { allFigures, lessonFolder, lessonOrder, lessons, loopConfigOf, questionScreens, subjects } from './load';
import type { Figure, LoopConfig, QuestionBody } from './schema';

/** The current in a loop figure as it first appears, before the learner touches anything. */
function startingCurrent(config: LoopConfig): number {
  const inputs: LoopPartInput[] = config.parts.map((p) => {
    if (p.broken) return { id: p.id, ohms: 0, open: true };
    if (p.kind === 'switch') return { id: p.id, ohms: 0, open: p.closed === false };
    if (p.kind === 'gap') return p.material ? { id: p.id, ohms: MATERIALS[p.material].ohms } : { id: p.id, ohms: 0, open: true };
    if (config.short?.on && config.short.part === p.id) return { id: p.id, ohms: JUMPER_OHMS };
    return { id: p.id, ohms: p.kind === 'wire' ? 0 : (p.ohms as number) };
  });
  if (config.cut?.length) inputs.push({ id: '_break', ohms: 0, open: true });
  return solveLoop(config.volts, inputs).current;
}

const KNOWN_EVENTS = [
  'meterMoved', 'switchOpened', 'switchClosed', 'swapped', 'swappedBack', 'conductor', 'insulator', 'cut', 'mended',
  'view-electron', 'view-conventional', 'strength', 'pushed', 'same', 'opposite', 'zone-A', 'zone-mA', 'zone-uA',
  'probes-placed', 'probes-same-wire', 'across-battery', 'across-battery-flipped', 'measured', 'locked', 'short-on', 'short-off',
  'slide', 'turn', 'cell-flipped', 'shorted', 'revealed-all',
  'hole', 'hole-row', 'hole-rail', 'xray-on', 'xray-off', 'placed', 'mismatch', 'unsafe', 'ohms-live', 'ohms-safe', 'beep', 'no-beep', 'found', 'sorted',
];
const EVENT_PATTERNS = [/^material-\w+$/, /^reads-\d+\.\d\d$/, /^pair-.+$/, /^volts-\d+\.\d$/, /^across-\w+(-flipped)?$/, /^load-\w+$/, /^ground-\d+$/, /^ohms-\d+$/, /^length-\d$/, /^thick-\w+$/, /^band-\d$/, /^tolerance-\d+$/, /^set-\d+(\.\d+)?-\d+(\.\d+)?$/, /^find-[vir]$/, /^node(-\w+)?$/, /^switch-\w+-(closed|open)$/, /^button-\w+$/, /^(lit|dark)-\w+$/, /^drawing-\d$/, /^symbol(-\w+)?$/, /^board-(short|same-row|over|lit|backward)$/, /^dial-(off|volts|ohms|beep|amps)$/, /^lead-[va]$/, /^ready-(volts|ohms|beep|amps)$/, /^slide-\w+-\d+(\.\d+)?$/, /^fault-\w+-(open|short|off)$/, /^reading-\w+-\d+(\.\d+)?$/, /^step-\d$/, /^turn-\d+$/, /^pack-\d+(\.\d+)?$/, /^cells-\d$/, /^mode-(series|parallel)$/, /^watts-\w+-\d+(\.\d+)?$/, /^(hot|cool|blown|replaced)-\w+$/, /^joules-\w+-\d+$/, /^pv-\d+(\.\d+)?-\d+(\.\d+)?$/, /^power-\d+(\.\d+)?$/, /^hours-\d+(\.\d+)?$/, /^drain-\d+-\d+(\.\d+)?$/, /^reveal-\w+$/, /^wire-\d+(\.\d+)?-\d+(\.\d+)?$/, /^temp-(cool|warm|hot|danger)$/, /^device-\w+$/, ...CAPS_EVENTS, ...CAPPARTS_EVENTS, ...RC_EVENTS, ...DIODE_EVENTS, ...LEDPARTS_EVENTS, ...BJT_EVENTS, ...MOSFET_EVENTS, ...LOADS_EVENTS, ...AMPS_EVENTS, ...FILTERS_EVENTS, ...SUPPLY_EVENTS, ...PROJECT_EVENTS, ...WAVES_EVENTS, ...OPAMP_EVENTS, ...DEVBOARD_EVENTS, ...GADGET_EVENTS, /^(flip|conducts|blocks|burnt|glow)-\w+$/];

/** What the voltmeter in a loop figure reads at the start (red probe compared with black). */
function startingVolts(config: LoopConfig): number | undefined {
  const vm = config.voltmeter;
  if (!vm || vm.red === undefined || vm.black === undefined) return undefined;
  const inputs: LoopPartInput[] = config.parts.map((p) => (p.broken ? { id: p.id, ohms: 0, open: true } : p.kind === 'switch' ? { id: p.id, ohms: 0, open: p.closed === false } : { id: p.id, ohms: p.kind === 'wire' ? 0 : (p.ohms as number) }));
  const volts = solveLoop(config.volts, inputs).volts;
  return volts[vm.red] - volts[vm.black];
}

const written = lessonOrder.filter((id) => lessons[id]);

describe('course outline', () => {
  it('lists every lesson file, and every lesson file is listed', () => {
    expect(Object.keys(lessons).sort()).toEqual([...written].sort());
    expect(new Set(lessonOrder).size).toBe(lessonOrder.length);
    expect(subjects[0].key, 'Electronics comes first').toBe('electronics');
  });

  it.each(subjects.map((s) => [s.key, s] as const))('keeps %s lessons in their own folder, with their own prefix', (_key, subject) => {
    expect(subject.course.chapters.length).toBeGreaterThan(0);
    const prefix = subject.course.prefix ?? '';
    for (const id of subject.order) {
      expect(id.startsWith(prefix) && /^\d/.test(id.slice(prefix.length)), `${id} should start with "${prefix}" and then a number`).toBe(true);
      if (lessons[id]) expect(lessonFolder[id], `${id} is listed in ${subject.key} but its file is in another folder`).toBe(subject.key);
    }
    expect(new Set(subjects.map((s) => s.course.prefix ?? '')).size, 'every subject needs its own prefix').toBe(subjects.length);
  });
});

describe.each(written)('lesson %s', (id) => {
  const lesson = lessons[id];
  const questions = questionScreens(lesson);
  const bodies: QuestionBody[] = questions.flatMap((q) => [q.question, ...q.variants]);

  it('follows the lesson shape: predict, experiment, explain, practice, recap', () => {
    const types = lesson.screens.map((s) => s.type);
    expect(types[0]).toBe('predict');
    expect(types[1]).toBe('experiment');
    expect(types.filter((t) => t === 'teach').length).toBeGreaterThanOrEqual(1);
    expect(types[types.length - 1]).toBe('recap');
    expect(types.filter((t) => t === 'recap')).toHaveLength(1);
    const asked = questions.filter((q) => !q.held).length;
    expect(asked, 'three practice questions keeps a lesson near five minutes').toBe(3);
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
  });

  it('answers every possible prediction', () => {
    const predict = lesson.screens[0];
    const experiment = lesson.screens[1];
    if (predict.type !== 'predict' || experiment.type !== 'experiment') throw new Error('unexpected screen order');
    expect(Object.keys(experiment.responses).sort()).toEqual(predict.options.map((o) => o.id).sort());
  });

  it('uses only events the simulations can send', () => {
    for (const s of lesson.screens) {
      if (s.type !== 'experiment') continue;
      for (const task of s.tasks) {
        const ok = KNOWN_EVENTS.includes(task.event) || EVENT_PATTERNS.some((p) => p.test(task.event));
        expect(ok, `task "${task.id}" waits for an event called "${task.event}", which no simulation sends`).toBe(true);
      }
    }
  });

  it('has circuits that are built properly and match the numbers in the text', () => {
    const check = (figure: Figure, text?: string) => {
      if (figure.scene !== 'loop') return;
      const config = loopConfigOf(figure);
      for (const p of config.parts) {
        if (p.kind !== 'switch' && p.kind !== 'gap' && p.kind !== 'wire') expect(p.ohms, `part "${p.id}" needs a resistance`).toBeGreaterThan(0);
        for (const c of p.choices ?? []) if (c.kind !== 'wire') expect(c.ohms, `choice "${c.id}" needs a resistance`).toBeGreaterThan(0);
        if (p.kind === 'gap' && p.material) expect(MATERIALS[p.material], `unknown material "${p.material}"`).toBeDefined();
      }
      for (const m of config.meters ?? []) expect(m.segment).toBeLessThanOrEqual(config.parts.length);
      for (const c of config.cut ?? []) expect(c).toBeLessThanOrEqual(config.parts.length);
      if (config.gate !== undefined) expect(config.gate).toBeLessThanOrEqual(config.parts.length);
      if (config.controls?.includes('strength')) expect(config.strength, 'a strength control needs its settings').toBeDefined();
      if (config.controls?.includes('resistance')) {
        expect(config.resistance, 'a resistance slider needs its settings').toBeDefined();
        const target = config.parts.find((p) => p.id === config.resistance?.part && p.kind === 'resistor');
        expect(target, 'the resistance slider must point at a resistor in the loop').toBeDefined();
        const r = config.resistance;
        if (r?.values) expect(r.values, 'the slider\'s values must include the resistor\'s starting value').toContain(target?.ohms);
        else expect([r?.min, r?.max, r?.step].every((n) => n !== undefined), 'a resistance slider needs min, max and step, or a list of values').toBe(true);
      }
      if (config.controls?.includes('short')) expect(config.short, 'a short-circuit control needs to know which part the wire goes across').toBeDefined();
      if (config.short) expect(config.parts.some((p) => p.id === config.short?.part), 'the short-circuit wire must go across a part in the loop').toBe(true);
      for (const p of config.parts) {
        if (!p.choices) continue;
        expect({ kind: p.choices[0].kind, ohms: p.choices[0].ohms }, `the first choice for "${p.id}" must be the part as it starts`).toEqual({ kind: p.kind, ohms: p.ohms });
      }
      for (const probe of [config.voltmeter?.red, config.voltmeter?.black]) if (probe !== undefined) expect(probe).toBeLessThanOrEqual(config.parts.length);
      if (config.ground !== undefined) expect(config.ground).toBeLessThanOrEqual(config.parts.length);
      if (config.controls?.includes('ground')) expect(config.ground, 'a movable ground needs a starting wire').toBeDefined();
      if (config.expectVolts !== undefined) {
        expect(startingVolts(config), 'expectVolts needs a voltmeter with both probes placed').toBeDefined();
        expect(startingVolts(config) as number).toBeCloseTo(config.expectVolts, 4);
        if (text !== undefined) {
          const forms = [config.expectVolts.toFixed(2), String(config.expectVolts)];
          expect(forms.some((f) => text.includes(f)), `the text beside this circuit should mention ${forms[1]} V`).toBe(true);
        }
      }
      if (config.expectCurrent !== undefined) {
        // The solver decides the truth; the lesson must agree with it.
        expect(startingCurrent(config)).toBeCloseTo(config.expectCurrent, 4);
        if (text !== undefined) {
          const forms = [config.expectCurrent.toFixed(2), String(config.expectCurrent)];
          expect(forms.some((f) => text.includes(f)), `the text beside this circuit should mention ${forms[0]} A`).toBe(true);
        }
      }
    };
    for (const s of lesson.screens) {
      if (s.type === 'predict' && s.figure) check(s.figure, s.prompt);
      if (s.type === 'experiment') check(s.figure);
      if (s.type === 'teach' && s.figure) check(s.figure);
    }
    for (const q of bodies) if (q.figure) check(q.figure, q.prompt);
    expect(allFigures(lesson).length).toBeGreaterThan(0);
  });

  it('has circuit diagrams that are drawn on the grid and behave as the text says', () => {
    for (const figure of allFigures(lesson)) {
      if (figure.scene !== 'schematic') continue;
      const config = figure.config ?? {};
      const drawings = drawingsOf(config);
      for (const d of drawings) {
        for (const [x1, y1, x2, y2] of d.wires) {
          expect(x1 === x2 || y1 === y2, 'wires run straight across or straight up and down').toBe(true);
          for (const [x, y] of [[x1, y1], [x2, y2]]) expect(x >= 0 && x <= d.cols && y >= 0 && y <= d.rows, `wire end ${x},${y} is off the grid`).toBe(true);
        }
        for (const p of d.parts) for (const [x, y] of [[p.at[0], p.at[1]], [p.at[2], p.at[3]]]) expect(x >= 0 && x <= d.cols && y >= 0 && y <= d.rows, `part "${p.id}" is off the grid`).toBe(true);
        expect(new Set(d.parts.map((p) => p.id)).size, 'part ids must be different').toBe(d.parts.length);
        expect(checkDiodeSetup(d, config), 'diodes and LEDs in the drawing').toEqual([]);
        expect(() => analyze(d)).not.toThrow();
        for (const p of d.parts) {
          // Power ratings belong to the parts that get hot; current limits belong to fuses.
          if (p.maxWatts !== undefined) {
            expect(p.kind === 'resistor' || p.kind === 'lamp', `"${p.id}" has a power rating, but only resistors and lamps can have one`).toBe(true);
            expect(p.maxWatts, `the power rating of "${p.id}"`).toBeGreaterThan(0);
          }
          if (p.maxAmps !== undefined) expect(['fuse', 'diode', 'zener', 'led'], `"${p.id}" has a current limit, but only fuses, diodes and LEDs can have one`).toContain(p.kind);
          if (p.kind === 'fuse') expect(p.maxAmps, `fuse "${p.id}" needs the current it blows at (maxAmps)`).toBeGreaterThan(0);
        }
      }
      if (config.power === true) expect(drawings.every((d) => d.parts.some((p) => p.kind === 'battery')), 'a power chart needs a battery to measure against').toBe(true);
      if (config.powerMax !== undefined) expect(config.powerMax as number, 'powerMax is the power a full bar stands for').toBeGreaterThan(0);
      if (config.expectLit !== undefined) expect(litParts(drawings[0], {}, { fault: config.fault as Changes['fault'] }), 'the lamps lit at the start').toEqual([...(config.expectLit as string[])].sort());

      // A tag has to sit on a wire or at the end of a part, or tapping there never reports the tag.
      for (const d of drawings) {
        const nets = analyze(d);
        for (const t of d.tags ?? []) expect(nets.netAt(t.at[0], t.at[1]), `tag "${t.text}" at ${t.at.join(', ')} is not on a wire or a part's end`).toBeDefined();
      }

      // Sliders must be able to return to where they started, and faults must name real parts.
      const ids = drawings[0].parts.map((p) => p.id);
      for (const sl of (config.sliders as { part: string; values: number[] }[] | undefined) ?? []) {
        const part = drawings[0].parts.find((p) => p.id === sl.part);
        expect(part, `slider for "${sl.part}", which is not in the drawing`).toBeDefined();
        // A slider on a battery sets its voltage; on anything else, its resistance.
        expect(sl.values, `the slider for "${sl.part}" must include its starting value`).toContain(part?.kind === 'battery' ? (part.volts ?? 9) : part?.ohms);
      }
      for (const f of (config.faults as { part: string }[] | undefined) ?? []) expect(ids, `fault for "${f.part}", which is not in the drawing`).toContain(f.part);
      for (const id of Object.keys((config.fault as object | undefined) ?? {})) expect(ids, `"${id}" has failed, but is not in the drawing`).toContain(id);
      for (const id of (config.blank as string[] | undefined) ?? []) expect(ids).toContain(id);

      /**
       * Readings the lesson quotes. Each check may first change things (`set` a resistance or a battery's
       * voltage, open or close a switch, `fault` a part, or look at a later `drawing`), then lists what the
       * meters must show: `amps`, `volts` and `watts` by part, the lamps `lit`, the parts too `hot`, the fuses
       * `blown`, and whether the battery is `short`ed. Fuses blow before anything is read.
       */
      interface Check { drawing?: number; set?: Record<string, number>; closed?: Record<string, boolean>; fault?: Record<string, 'open' | 'short'>; amps?: Record<string, number>; volts?: Record<string, number>; watts?: Record<string, number>; lit?: string[]; hot?: string[]; blown?: string[]; short?: boolean }
      for (const c of (config.checks as Check[] | undefined) ?? []) {
        const d = drawings[(c.drawing ?? 1) - 1];
        expect(d, 'a check names a drawing that is not there').toBeDefined();
        const isBattery = (id: string) => d.parts.some((p) => p.id === id && p.kind === 'battery');
        for (const id of Object.keys(c.set ?? {})) expect(d.parts.some((p) => p.id === id), `a check sets "${id}", which is not in the drawing`).toBe(true);
        const asked: Changes = {
          ohms: Object.fromEntries(Object.entries(c.set ?? {}).filter(([id]) => !isBattery(id))),
          volts: Object.fromEntries(Object.entries(c.set ?? {}).filter(([id]) => isBattery(id))),
          fault: { ...(config.fault as Changes['fault']), ...c.fault },
          flipped: flippedOf(c as DiodeCheck),
        };
        // Any fuse over its limit blows first, as it does on screen.
        const { result, changes } = settle(d, c.closed ?? {}, asked);
        const near = (got: number, want: number, what: string) => expect(Math.abs(got - want) <= Math.abs(want) * 0.005 + 1e-6, `${what}: the lesson says ${want}, the solver says ${Number(got.toPrecision(5))}`).toBe(true);
        for (const [id, want] of Object.entries(c.amps ?? {})) {
          expect(result.amps[id], `no part called "${id}"`).toBeDefined();
          near(result.amps[id], want, `current through "${id}"`);
        }
        for (const [id, want] of Object.entries(c.volts ?? {})) {
          expect(result.across[id], `no part called "${id}"`).toBeDefined();
          near(result.across[id], want, `voltage across "${id}"`);
        }
        for (const [id, want] of Object.entries(c.watts ?? {})) {
          expect(result.watts[id], `no part called "${id}"`).toBeDefined();
          near(result.watts[id], want, `power of "${id}"`);
        }
        if (c.lit !== undefined) expect(litParts(d, c.closed ?? {}, changes), 'the lamps lit').toEqual([...c.lit].sort());
        if (c.hot !== undefined) expect(hotParts(d, result), 'the parts that overheat').toEqual([...c.hot].sort());
        if (c.blown !== undefined) expect(blownFuses(d, changes), 'the fuses that have blown').toEqual([...c.blown].sort());
        if (c.short !== undefined) expect(result.short).toBe(c.short);
        expect(checkDiodeState(d, c as DiodeCheck, { result, changes }), 'which diodes conduct, block or have burned out').toEqual([]);
      }
      if (config.sameTotal === true) {
        // Every stage of a simplification must look the same to the battery.
        const totals = drawings.map((d) => analyze(d).amps[d.parts.find((p) => p.kind === 'battery')?.id ?? '']);
        for (const t of totals) expect(Math.abs(t - totals[0]) <= totals[0] * 0.005, `the stages draw different currents: ${totals.map((x) => Number(x.toPrecision(4))).join(', ')}`).toBe(true);
      }
      if (config.equivalent === true) {
        // Drawings said to be the same circuit must give every part the same current.
        const currents = drawings.map((d) => {
          const { amps } = analyze(d);
          return d.parts.filter((p) => p.kind !== 'battery' && p.kind !== 'ground').map((p) => `${p.id}=${amps[p.id].toFixed(3)}`).sort();
        });
        for (const c of currents) expect(c).toEqual(currents[0]);
      }
    }
  });

  it('has breadboards, meters and sorting cards that are set up properly', () => {
    for (const figure of allFigures(lesson)) {
      const config = figure.config ?? {};
      if (figure.scene === 'breadboard') {
        const rows = (config.rows as number | undefined) ?? 10;
        const parts = (config.parts as BoardPart[] | undefined) ?? [];
        const build = (config.build as string[] | undefined) ?? [];
        const onBoard = (hole: string) => expect((parseHole(hole)?.row ?? 99) <= rows && (parseHole(hole)?.row ?? 0) >= 1, `"${hole}" is not a hole on a board with ${rows} rows`).toBe(true);
        const used: string[] = config.battery ? ['L+1', 'L-1'] : [];
        for (const p of parts) {
          if (build.includes(p.id)) continue;
          expect(p.from !== undefined && p.to !== undefined, `part "${p.id}" needs a hole for each leg`).toBe(true);
          for (const hole of [p.from as string, p.to as string]) {
            onBoard(hole);
            expect(used, `two legs share hole ${hole}`).not.toContain(hole);
            used.push(hole);
          }
        }
        for (const id of build) expect(parts.some((p) => p.id === id), `"${id}" is to be plugged in, but is not in the parts list`).toBe(true);
        for (const m of (config.marks as { hole: string }[] | undefined) ?? []) onBoard(m.hole);
        for (const hole of (config.highlight as string[] | undefined) ?? []) expect(() => netOf(hole)).not.toThrow();
        const volts = config.battery === true ? 9 : typeof config.battery === 'number' ? config.battery : null;
        const start = parts.map((p) => (build.includes(p.id) ? { ...p, from: undefined, to: undefined } : p));
        if (config.expect !== undefined) expect(analyzeBoard(start, volts).verdict, 'what the circuit on the board does').toBe(config.expect);
        if (config.solution !== undefined) {
          // A worked answer for a build: the holes the lesson suggests must really light the LED.
          const answer = config.solution as Record<string, [string, string]>;
          const solved = parts.map((p) => (answer[p.id] ? { ...p, from: answer[p.id][0], to: answer[p.id][1] } : p));
          expect(analyzeBoard(solved, volts).verdict, 'the suggested build').toBe('lit');
        }
      }
      if (figure.scene === 'sort') {
        const buckets = (config.buckets as { id: string }[] | undefined) ?? [];
        const items = (config.items as { id: string; bucket: string; why: string; figure?: Record<string, unknown> }[] | undefined) ?? [];
        for (const i of items) if (i.figure) for (const d of drawingsOf(i.figure)) expect(() => analyze(d), `the drawing on card "${i.id}"`).not.toThrow();
        expect(buckets.length).toBeGreaterThan(1);
        expect(items.length).toBeGreaterThan(2);
        expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
        for (const i of items) {
          expect(buckets.some((b) => b.id === i.bucket), `card "${i.id}" belongs to a group that is not listed`).toBe(true);
          expect(i.why, `card "${i.id}" needs its reason`).toBeTruthy();
        }
      }
      if (figure.scene === 'multimeter') {
        if (config.dial !== undefined) expect(['off', 'volts', 'ohms', 'beep', 'amps']).toContain(config.dial);
        if (config.red !== undefined) expect(['v', 'a']).toContain(config.red);
      }
      if (figure.scene === 'ohms' && config.mode === 'hunt') {
        const points = (config.points as number | undefined) ?? 5;
        expect((config.broken as number | undefined) ?? 3).toBeLessThan(points);
      }
    }
  });

  it('has power, energy and battery pictures whose numbers match the text', () => {
    const list = (setting: unknown): number[] => (Array.isArray(setting) ? (setting as number[]) : [setting as number]);
    const start = (setting: unknown, chosen: unknown, what: string): number => {
      const values = list(setting);
      expect(values.length > 0 && values.every((v) => typeof v === 'number' && v > 0), `${what} must be a positive number, or a list of them`).toBe(true);
      if (chosen !== undefined) expect(values, `${what}: the starting value ${chosen} is not one of the choices`).toContain(chosen);
      return (chosen as number | undefined) ?? values[0];
    };
    const near = (got: number, claimed: unknown, what: string) => {
      expect(typeof claimed, `${what}: add an "expect" entry, so the checker can confirm the number in the text`).toBe('number');
      expect(Math.abs(got - (claimed as number)) <= Math.abs(got) * 0.005 + 1e-9, `${what}: the picture gives ${got}, but the lesson expects ${claimed}`).toBe(true);
    };
    for (const figure of allFigures(lesson)) {
      const config = figure.config ?? {};
      if (figure.scene === 'energy') {
        const rows = (config.rows as { id: string; label: string; watts: unknown; time: unknown; unit?: TimeUnit; startWatts?: number; startTime?: number }[] | undefined) ?? [];
        expect(rows.length, 'an energy picture needs at least one device').toBeGreaterThan(0);
        expect(new Set(rows.map((r) => r.id)).size, 'two devices share an id').toBe(rows.length);
        const claimed = (config.expect as Record<string, number> | undefined) ?? {};
        for (const row of rows) {
          expect(['s', 'min', 'h'], `device "${row.id}" has an unknown unit of time`).toContain(row.unit ?? 's');
          const energy = joules(start(row.watts, row.startWatts, `watts of "${row.id}"`), start(row.time, row.startTime, `time of "${row.id}"`), row.unit ?? 's');
          near(energy, claimed[row.id], `energy of "${row.id}"`);
        }
      }
      if (figure.scene === 'power') {
        near(start(config.volts, config.startVolts, 'volts') * start(config.amps, config.startAmps, 'amps'), config.expect, 'power');
      }
      if (figure.scene === 'runtime') {
        near(runHours(start(config.capacity, config.startCapacity, 'capacity'), start(config.current, config.startCurrent, 'current')), config.expect, 'run time in hours');
        if (config.margin !== undefined) expect((config.margin as number) > 0 && (config.margin as number) <= 1, 'margin must be a fraction such as 0.8').toBe(true);
      }
      if (figure.scene === 'packs') {
        const packs = (config.packs as { id: string; label: string; volts: number; mah: number }[] | undefined) ?? [];
        expect(packs.length, 'a battery comparison needs at least two batteries').toBeGreaterThan(1);
        expect(new Set(packs.map((p) => p.id)).size, 'two batteries share an id').toBe(packs.length);
        const claimed = (config.expect as Record<string, number> | undefined) ?? {};
        for (const pack of packs) near(config.show === 'mah' ? pack.mah : wattHours(pack.volts, pack.mah), claimed[pack.id], `battery "${pack.id}"`);
      }
      if (figure.scene === 'heat') {
        const heat = wireHeat(start(config.amps, config.startAmps, 'amps'), start(config.areas, config.startArea, 'wire size'));
        const claimed = (config.expect as { watts?: number; band?: string } | undefined) ?? {};
        near(heat.watts, claimed.watts, 'heat in each meter');
        expect(heat.band, 'how warm the wire gets').toBe(claimed.band);
      }
      if (figure.scene === 'split') {
        const devices = (config.devices as { id: string; label: string; input: number; useful: number; as: string }[] | undefined) ?? [];
        expect(devices.length, 'an efficiency picture needs at least one device').toBeGreaterThan(0);
        expect(new Set(devices.map((d) => d.id)).size, 'two devices share an id').toBe(devices.length);
        const claimed = (config.expect as Record<string, number> | undefined) ?? {};
        for (const d of devices) {
          expect(d.useful > 0 && d.useful <= d.input, `device "${d.id}": the useful part must be no more than what goes in`).toBe(true);
          expect(typeof d.as, `device "${d.id}" needs "as": what its useful output is`).toBe('string');
          expect(Math.abs(efficiency(d.input, d.useful) - (claimed[d.id] ?? NaN)) <= 0.06, `device "${d.id}": the picture gives ${efficiency(d.input, d.useful).toFixed(2)}%, but the lesson expects ${claimed[d.id]}`).toBe(true);
        }
      }
      if (figure.scene === 'ratings') {
        const ratings = (config.watts as number[] | undefined) ?? [0.125, 0.25, 0.5, 1, 2];
        expect(ratings.length >= 2 && ratings.length <= 5, 'a ratings picture shows two to five resistors').toBe(true);
        expect([...ratings].sort((a, b) => a - b), 'ratings go smallest first').toEqual(ratings);
        if (config.highlight !== undefined) expect(ratings, 'the highlighted rating is not one of those drawn').toContain(config.highlight);
      }
    }
  });

  it('has capacitor pictures that are set up properly and match the text', () => {
    const checkers: Record<string, (config: Record<string, unknown>) => string[]> = {
      bucket: checkBucket,
      capsum: checkCapSum,
      ripple: checkRipple,
      capcode: checkCapCode,
      capfit: checkCapFit,
      rc: checkRc,
      curves: checkCurves,
      ivcurve: checkIvCurve,
      diodeparts: checkDiodeParts,
      valve: checkValve,
      datasheet: checkDatasheet,
      stdvalues: checkStdValues,
      bjtswitch: checkBjtSwitch,
      tap: checkTap,
      mosswitch: checkMosSwitch,
      transparts: checkTransParts,
      flyback: checkFlyback,
      relay: checkRelay,
      pull: checkPull,
      signalkind: checkSignalKind,
      amp: checkAmp,
      reactance: checkReactance,
      coil: checkCoil,
      filter: checkFilter,
      transformer: checkTransformer,
      rectifier: checkRectifier,
      regulator: checkRegulator,
      mains: checkMains,
      sheet: checkSheet,
      blocks: checkBlocks,
      budget: checkBudget,
      nightlight: checkNightLight,
      acdc: checkAcDc,
      wave: checkWave,
      scope: checkScope,
      opamp: checkOpAmp,
      sensor: checkSensor,
      devboard: checkDevBoard,
      gadget: checkGadget,
    };
    for (const figure of allFigures(lesson)) {
      const check = checkers[figure.scene];
      if (check) expect(check((figure.config ?? {}) as Record<string, unknown>), `${figure.scene} picture`).toEqual([]);
    }
  });

  it('has well-formed questions', () => {
    for (const q of bodies) {
      if (q.kind === 'choice') {
        expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length);
        for (const o of q.options) if (!o.correct) expect(o.misconception, `wrong option "${o.id}" should name the misunderstanding behind it`).toBeTruthy();
      }
      if (q.kind === 'numeric') {
        const inTemplate = [...q.template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
        expect(inTemplate).toEqual(q.blanks.map((b) => b.id).sort());
        for (const r of q.recognized ?? []) for (const key of Object.keys(r.when)) expect(q.blanks.some((b) => b.id === key)).toBe(true);
      }
      if (q.kind === 'order') {
        expect([...q.answer].sort()).toEqual(q.items.map((i) => i.id).sort());
        expect(q.items.map((i) => i.id), 'the starting order must not already be the answer').not.toEqual(q.answer);
      }
      if (q.kind === 'bands') expect(() => readBands(q.bands)).not.toThrow();
      if (q.kind === 'paint') expect(bandsFor(q.ohms), `${q.ohms} Ω cannot be shown with two digits and a multiplier`).not.toBeNull();
    }
  });
});
