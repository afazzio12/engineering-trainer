/**
 * Reads every lesson file in content/, checks it, and makes it available to the app.
 */
import { parse } from 'yaml';
import { z } from 'zod';
import { courseSchema, lessonSchema, loopConfigSchema, type Course, type Figure, type Lesson, type LoopConfig, type QuestionBody, type QuestionScreen } from './schema';
import courseRaw from '../../content/electronics/course.yaml?raw';

const lessonFiles = import.meta.glob('../../content/electronics/lessons/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

function readFile<T>(name: string, raw: string, schema: z.ZodType<T>): T {
  let data: unknown;
  try {
    data = parse(raw);
  } catch (err) {
    throw new Error(`${name} is not valid YAML: ${(err as Error).message}`);
  }
  const result = schema.safeParse(data);
  if (!result.success) throw new Error(`${name} has a problem:\n${z.prettifyError(result.error)}`);
  return result.data;
}

export const course: Course = readFile('course.yaml', courseRaw, courseSchema);

export const lessons: Record<string, Lesson> = {};
for (const [path, raw] of Object.entries(lessonFiles)) {
  const name = path.split('/').pop() ?? path;
  const lesson = readFile(name, raw, lessonSchema);
  lessons[lesson.id] = lesson;
}

/** Every lesson id in course order, including ones not written yet. */
export const lessonOrder: string[] = course.chapters.flatMap((c) => c.sections.flatMap((s) => s.lessons));

export function nextLessonId(id: string): string | undefined {
  const i = lessonOrder.indexOf(id);
  for (let j = i + 1; j < lessonOrder.length; j++) if (lessons[lessonOrder[j]]) return lessonOrder[j];
  return undefined;
}

export function questionScreens(lesson: Lesson): QuestionScreen[] {
  return lesson.screens.filter((s): s is QuestionScreen => s.type === 'question');
}

/** Find a question by its review key, "lessonId/questionId". */
export function findQuestion(key: string): { lesson: Lesson; screen: QuestionScreen } | undefined {
  const [lessonId, questionId] = key.split('/');
  const lesson = lessons[lessonId];
  const screen = lesson && questionScreens(lesson).find((q) => q.id === questionId);
  return lesson && screen ? { lesson, screen } : undefined;
}

/** Check a loop figure's settings. Throws a readable error if they are wrong. */
export function loopConfigOf(figure: Figure): LoopConfig {
  const result = loopConfigSchema.safeParse(figure.config);
  if (!result.success) throw new Error(`A "loop" figure has a problem:\n${z.prettifyError(result.error)}`);
  return result.data;
}

/** Every figure used anywhere in a lesson, for the content checks. */
export function allFigures(lesson: Lesson): Figure[] {
  const figures: Figure[] = [];
  const fromQuestion = (q: QuestionBody) => q.figure && figures.push(q.figure);
  for (const s of lesson.screens) {
    if (s.type === 'question') {
      fromQuestion(s.question);
      s.variants.forEach(fromQuestion);
    } else if (s.type !== 'recap' && s.figure) {
      figures.push(s.figure);
    }
  }
  return figures;
}
