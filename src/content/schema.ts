/**
 * The shape of a lesson file.
 *
 * Lessons are plain text files (YAML) in content/. This file describes what
 * a lesson is allowed to contain. Every lesson is checked against it when
 * the app starts and when the tests run, so a typo in a lesson file is
 * reported clearly instead of breaking a screen.
 */
import { z } from 'zod';

const text = z.string().min(1);

// ---------- Figures and simulations ----------

export const loopPartSchema = z
  .object({
    id: z.string(),
    /** `wire` is a plain piece of wire: a place where a part can be clipped in later. */
    kind: z.enum(['bulb', 'motor', 'buzzer', 'heater', 'resistor', 'wire', 'switch', 'gap']),
    label: z.string().optional(),
    /** Resistance in ohms. Needed for everything except a switch, a gap or a plain wire. */
    ohms: z.number().positive().optional(),
    /** Resistor only: draw it with blank bands and a "?" for its value, for questions that ask what it is. */
    hideValue: z.boolean().optional(),
    /** Bulb only: the most current it can take. Above this the picture warns that it would burn out. */
    maxAmps: z.number().positive().optional(),
    /** Switch only: does it start closed? */
    closed: z.boolean().optional(),
    /** A part that has failed inside: it looks as it always did, but nothing can pass through it. */
    broken: z.boolean().optional(),
    /** Bulb only: a second bulb the learner can swap in. */
    alt: z.object({ label: z.string(), ohms: z.number().positive() }).optional(),
    /** Gap only: the material clipped in at the start (a key from MATERIALS), if any. */
    material: z.string().optional(),
    /**
     * Loads the learner can clip in, in place of this part. The first one must be
     * the part as it starts out (same kind and ohms).
     */
    choices: z
      .array(z.object({ id: z.string(), label: z.string(), kind: z.enum(['bulb', 'motor', 'buzzer', 'heater', 'resistor', 'wire']), ohms: z.number().positive().optional() }).strict())
      .min(2)
      .optional(),
  })
  .strict();

export const loopConfigSchema = z
  .object({
    /** Battery voltage. Hidden from the learner unless `showVolts` is set. */
    volts: z.number().positive(),
    /** Print the battery's voltage on the picture (from section 1.3 on). */
    showVolts: z.boolean().optional(),
    /** Parts in order, starting from the battery's + end. */
    parts: z.array(loopPartSchema).min(1),
    /** Fixed meters. `segment` 0 is the wire leaving the battery, 1 is after the first part, and so on. */
    meters: z
      .array(z.object({ id: z.string(), label: z.string(), segment: z.number().int().min(0), hidden: z.boolean().optional() }).strict())
      .optional(),
    /** A meter the learner can move from spot to spot. */
    movableMeter: z.object({ label: z.string() }).strict().optional(),
    /** Wire segments that are missing from the start. */
    cut: z.array(z.number().int().min(0)).optional(),
    /** Interactive extras: let the learner cut wires, switch the flow view, change battery strength. */
    controls: z.array(z.enum(['cut', 'direction', 'strength', 'ground', 'resistance', 'short'])).optional(),
    /**
     * Settings for the resistance slider: which part it changes, and over what range (in ohms).
     * Give either min, max and step, or a list of `values` to step through.
     */
    resistance: z
      .object({ part: z.string(), label: z.string(), min: z.number().positive().optional(), max: z.number().positive().optional(), step: z.number().positive().optional(), values: z.array(z.number().positive()).min(2).optional() })
      .strict()
      .optional(),
    /** A wire the learner can clip straight across one part (a short circuit). `on`: it is already there. `as: meter` calls it an ammeter. */
    short: z.object({ part: z.string(), on: z.boolean().optional(), as: z.enum(['wire', 'meter']).optional() }).strict().optional(),
    /** For circuits with kilohms in them: meters read in milliamps, and the dots are scaled up so they still move. */
    milli: z.boolean().optional(),
    /** Show Ohm's law worked out under the picture with the loop's own numbers: I = V ÷ R. */
    formula: z.boolean().optional(),
    /**
     * A voltmeter. `red` and `black` say which wire segment each probe starts on
     * (numbered like meters: 0 is the wire from the battery's + end). Leave one out
     * and the learner places it. `fixed` stops the learner moving them.
     */
    voltmeter: z
      .object({
        red: z.number().int().min(0).optional(),
        black: z.number().int().min(0).optional(),
        fixed: z.boolean().optional(),
        /** Where on their wires the probes are drawn: next to the battery (the default) or next to the parts. */
        near: z.enum(['battery', 'parts']).optional(),
      })
      .strict()
      .optional(),
    /** The wire segment chosen as ground (0 V). Every wire is then labeled with its voltage measured from there. */
    ground: z.number().int().min(0).optional(),
    strength: z.object({ label: z.string(), min: z.number(), max: z.number(), step: z.number() }).strict().optional(),
    /** Which way the moving dots go, or 'none' to hide them. Default: conventional. */
    dots: z.enum(['conventional', 'electron', 'none']).optional(),
    /** Show a counter on this segment that counts charges passing each second. */
    gate: z.number().int().min(0).optional(),
    /** Hide the "loop is open" note, for questions that ask whether anything flows. */
    quiet: z.boolean().optional(),
    /** The current the lesson text claims for this circuit. The tests check it against the solver. */
    expectCurrent: z.number().optional(),
    /** The voltmeter reading the lesson text claims at the start. Checked the same way. */
    expectVolts: z.number().optional(),
  })
  .strict();

export const figureSchema = z
  .object({
    scene: z.enum(['loop', 'chain', 'marbles', 'charges', 'lanes', 'seats', 'ladder', 'resistor', 'pump', 'heights', 'wire', 'straws', 'symbols', 'colors', 'tolerance', 'series', 'ohmlab', 'graph', 'family', 'schematic', 'legend', 'breadboard', 'multimeter', 'ohms', 'sort', 'pot', 'cells', 'energy', 'power', 'ratings', 'runtime', 'packs', 'heat', 'split', 'bucket', 'capsum', 'ripple', 'capcode', 'capfit', 'rc', 'curves', 'ivcurve', 'diodeparts', 'valve', 'datasheet', 'stdvalues', 'bjtswitch', 'tap', 'mosswitch', 'transparts', 'flyback', 'relay', 'pull', 'signalkind', 'amp', 'reactance', 'coil', 'filter', 'transformer', 'rectifier', 'regulator', 'mains', 'sheet', 'blocks', 'budget', 'nightlight', 'acdc', 'wave', 'scope', 'opamp', 'sensor', 'devboard', 'gadget']),
    config: z.record(z.string(), z.unknown()).optional(),
    caption: z.string().optional(),
  })
  .strict();

// ---------- Questions ----------

const extras = {
  /** Up to three hints, from a nudge to the first step. */
  hints: z.array(text).max(3).optional(),
  /** The explanation in its barest form. */
  simpler: text,
  /** What is underneath, and where the idea leads. Always optional reading. */
  deeper: text,
  figure: figureSchema.optional(),
  prompt: text,
};

const choiceSchema = z
  .object({
    kind: z.literal('choice'),
    ...extras,
    options: z
      .array(
        z
          .object({
            id: z.string(),
            text,
            correct: z.boolean().optional(),
            /** Shown when the learner picks this option. For wrong options: what is tempting, and where it goes wrong. */
            feedback: text,
            /** One or two lines for the "why the others are wrong" list. */
            short: text,
            /** A short tag naming the misunderstanding behind a wrong option. */
            misconception: z.string().optional(),
          })
          .strict(),
      )
      .min(2)
      .max(5),
  })
  .strict()
  .refine((q) => q.options.filter((o) => o.correct).length === 1, { message: 'A choice question needs exactly one option marked correct.' });

const numericSchema = z
  .object({
    kind: z.literal('numeric'),
    ...extras,
    /** The sentence to complete, with each blank written as {id}. */
    template: text,
    blanks: z.array(z.object({ id: z.string(), answer: z.number(), tolerance: z.number().optional(), unit: z.string().optional() }).strict()).min(1),
    /** Feedback when every blank is right. */
    correct: text,
    /** Likely wrong answers, each with its own feedback. A value can be a number or a comparison such as ">0.15". */
    recognized: z
      .array(z.object({ when: z.record(z.string(), z.union([z.number(), z.string()])), feedback: text, misconception: z.string().optional() }).strict())
      .optional(),
    /** A worked solution, shown for any other wrong answer. */
    fallback: text,
  })
  .strict();

const orderSchema = z
  .object({
    kind: z.literal('order'),
    ...extras,
    items: z.array(z.object({ id: z.string(), text }).strict()).min(3).max(6),
    /** Item ids in the correct order, top to bottom. */
    answer: z.array(z.string()).min(3),
    topLabel: z.string(),
    bottomLabel: z.string(),
    correct: text,
    recognized: z.array(z.object({ order: z.array(z.string()), feedback: text, misconception: z.string().optional() }).strict()).optional(),
    fallback: text,
  })
  .strict();

const bandsSchema = z
  .object({
    kind: z.literal('bands'),
    ...extras,
    /** Four band colors, left to right. The value is worked out from these by the app. */
    bands: z.array(z.string()).length(4),
  })
  .strict();

/** The other direction: given a value, the learner picks the first three band colors. */
const paintSchema = z
  .object({
    kind: z.literal('paint'),
    ...extras,
    /** The value to show with bands. Must be one that two digits and a multiplier can make. */
    ohms: z.number().positive(),
    /** The fourth band, already painted on. Default: gold. */
    tolerance: z.enum(['silver', 'gold', 'red', 'brown']).optional(),
  })
  .strict();

export const questionBodySchema = z.union([choiceSchema, numericSchema, orderSchema, bandsSchema, paintSchema]);

// ---------- Screens ----------

const predictSchema = z
  .object({
    type: z.literal('predict'),
    figure: figureSchema.optional(),
    prompt: text,
    options: z.array(z.object({ id: z.string(), text }).strict()).min(2).max(5),
  })
  .strict();

const experimentSchema = z
  .object({
    type: z.literal('experiment'),
    figure: figureSchema,
    intro: text,
    tasks: z
      .array(
        z
          .object({
            id: z.string(),
            text,
            /** The simulation event that ticks this task. */
            event: z.string(),
            /** How many different times (or places) it must happen. Default 1. */
            count: z.number().int().positive().optional(),
            /** One line shown when the task is ticked. */
            caption: text,
          })
          .strict(),
      )
      .min(1),
    /** The reply to each possible prediction, keyed by the predict option's id. */
    responses: z.record(z.string(), text),
  })
  .strict();

const teachSchema = z
  .object({
    type: z.literal('teach'),
    title: text,
    figure: figureSchema.optional(),
    body: text,
    /** "Where this picture breaks": the limit of the analogy. */
    breaks: text.optional(),
    simpler: text,
    deeper: text,
    /** "Show me another way": the same idea through a different picture. */
    another: text.optional(),
  })
  .strict();

const questionScreenSchema = z
  .object({
    type: z.literal('question'),
    id: z.string(),
    /** Marks a question that asks for a step beyond what was shown. */
    stretch: z.boolean().optional(),
    /**
     * Held back: not asked during the lesson, but placed straight into the
     * next day's review. Keeps lessons short without dropping the question.
     */
    held: z.boolean().optional(),
    question: questionBodySchema,
    /** The same idea in a different setting. Used for the second look and for review. At least one. */
    variants: z.array(questionBodySchema).min(1),
  })
  .strict();

const recapSchema = z
  .object({
    type: z.literal('recap'),
    takeaway: text,
    points: z.array(text).min(2).max(4),
    bench: z.object({ text, unlocksAfter: z.string().optional() }).strict().optional(),
  })
  .strict();

export const screenSchema = z.discriminatedUnion('type', [predictSchema, experimentSchema, teachSchema, questionScreenSchema, recapSchema]);

export const lessonSchema = z
  .object({
    /** "1.1.1" for Electronics; other subjects start with their prefix, such as "es-1.1.1". */
    id: z.string().regex(/^(?:[a-z]+-)?\d+\.\d+\.\d+$/),
    title: text,
    minutes: z.number().positive(),
    goal: text,
    screens: z.array(screenSchema).min(3),
  })
  .strict();

export const courseSchema = z
  .object({
    subject: text,
    /** Put in front of every lesson id in this subject, such as "es-", so ids never clash between subjects. Electronics has none. */
    prefix: z.string().regex(/^[a-z]+-$/).optional(),
    chapters: z.array(
      z
        .object({
          id: z.number().int(),
          title: text,
          sections: z.array(z.object({ id: z.string(), title: text, lessons: z.array(z.string()) }).strict()),
        })
        .strict(),
    ),
    /** Shown under the last available section. */
    comingNext: z.string().optional(),
  })
  .strict();

// ---------- Types ----------

export type LoopPart = z.infer<typeof loopPartSchema>;
export type LoopConfig = z.infer<typeof loopConfigSchema>;
export type Figure = z.infer<typeof figureSchema>;
export type QuestionBody = z.infer<typeof questionBodySchema>;
export type ChoiceQuestion = z.infer<typeof choiceSchema>;
export type NumericQuestion = z.infer<typeof numericSchema>;
export type OrderQuestion = z.infer<typeof orderSchema>;
export type BandsQuestion = z.infer<typeof bandsSchema>;
export type PaintQuestion = z.infer<typeof paintSchema>;
export type Screen = z.infer<typeof screenSchema>;
export type PredictScreen = z.infer<typeof predictSchema>;
export type ExperimentScreen = z.infer<typeof experimentSchema>;
export type TeachScreen = z.infer<typeof teachSchema>;
export type QuestionScreen = z.infer<typeof questionScreenSchema>;
export type RecapScreen = z.infer<typeof recapSchema>;
export type Lesson = z.infer<typeof lessonSchema>;
export type Course = z.infer<typeof courseSchema>;
