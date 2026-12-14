/**
 * The lesson checker. Runs over every lesson file and fails if a lesson
 * disagrees with the simulator or is put together wrongly.
 */
import { describe, expect, it } from 'vitest';
import { bandsFor, readBands } from '../sim/bands';
import { JUMPER_OHMS, solveLoop, type LoopPartInput } from '../sim/loop';
import { MATERIALS } from '../sim/materials';
import { allFigures, course, lessonOrder, lessons, loopConfigOf, questionScreens } from './load';
import type { Figure, LoopConfig, QuestionBody } from './schema';

/** The current in a loop figure as it first appears, before the learner touches anything. */
function startingCurrent(config: LoopConfig): number {
  const inputs: LoopPartInput[] = config.parts.map((p) => {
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
];
const EVENT_PATTERNS = [/^material-\w+$/, /^reads-\d+\.\d\d$/, /^pair-.+$/, /^volts-\d+\.\d$/, /^across-\w+(-flipped)?$/, /^load-\w+$/, /^ground-\d+$/, /^ohms-\d+$/, /^length-\d$/, /^thick-\w+$/, /^band-\d$/, /^tolerance-\d+$/, /^set-\d+(\.\d+)?-\d+(\.\d+)?$/, /^find-[vir]$/];

/** What the voltmeter in a loop figure reads at the start (red probe compared with black). */
function startingVolts(config: LoopConfig): number | undefined {
  const vm = config.voltmeter;
  if (!vm || vm.red === undefined || vm.black === undefined) return undefined;
  const inputs: LoopPartInput[] = config.parts.map((p) => (p.kind === 'switch' ? { id: p.id, ohms: 0, open: p.closed === false } : { id: p.id, ohms: p.kind === 'wire' ? 0 : (p.ohms as number) }));
  const volts = solveLoop(config.volts, inputs).volts;
  return volts[vm.red] - volts[vm.black];
}

const written = lessonOrder.filter((id) => lessons[id]);

describe('course outline', () => {
  it('lists every lesson file, and every lesson file is listed', () => {
    expect(Object.keys(lessons).sort()).toEqual([...written].sort());
    expect(new Set(lessonOrder).size).toBe(lessonOrder.length);
    expect(course.chapters.length).toBeGreaterThan(0);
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
