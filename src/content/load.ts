/**
 * Reads every lesson file in content/, checks it, and makes it available to the app.
 */
import { parse } from 'yaml';
import { z } from 'zod';
import { courseSchema, lessonSchema, loopConfigSchema, type Course, type Figure, type Lesson, type LoopConfig, type QuestionBody, type QuestionScreen } from './schema';

/** Each subject is a folder in content/: a course.yaml outline and a lessons/ folder. */
const courseFiles = import.meta.glob('../../content/*/course.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const lessonFiles = import.meta.glob('../../content/*/lessons/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** The order subjects appear on the home screen. A folder not listed here goes after these. */
const SUBJECT_ORDER = ['electronics', 'embedded'];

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

const folderOf = (path: string) => path.split('/').slice(-3)[0];
const rank = (key: string) => (SUBJECT_ORDER.includes(key) ? SUBJECT_ORDER.indexOf(key) : SUBJECT_ORDER.length);

export interface Subject {
  /** The folder name, such as "electronics". */
  key: string;
  course: Course;
  /** This subject's lesson ids in course order, including ones not written yet. */
  order: string[];
}

export const subjects: Subject[] = Object.entries(courseFiles)
  .map(([path, raw]) => {
    const key = path.split('/').slice(-2)[0];
    const course = readFile(`${key}/course.yaml`, raw, courseSchema);
    return { key, course, order: course.chapters.flatMap((c) => c.sections.flatMap((s) => s.lessons)) };
  })
  .sort((a, b) => rank(a.key) - rank(b.key) || a.key.localeCompare(b.key));

export const lessons: Record<string, Lesson> = {};
/** Which subject folder each lesson file sits in. */
export const lessonFolder: Record<string, string> = {};
for (const [path, raw] of Object.entries(lessonFiles)) {
  const name = path.split('/').pop() ?? path;
  const lesson = readFile(name, raw, lessonSchema);
  if (lessons[lesson.id]) throw new Error(`Two lesson files use the id ${lesson.id}`);
  lessons[lesson.id] = lesson;
  lessonFolder[lesson.id] = folderOf(path);
}

/** Every lesson id of every subject, in course order, including ones not written yet. */
export const lessonOrder: string[] = subjects.flatMap((s) => s.order);

/** The subject a lesson id belongs to (by its place in an outline). */
export function subjectOf(id: string): Subject | undefined {
  return subjects.find((s) => s.order.includes(id));
}

/** A lesson's number as the learner sees it: "es-1.1.1" shows as "1.1.1", inside its subject. */
export function shortId(id: string): string {
  return id.replace(/^[a-z]+-/, '');
}

/** A lesson named with its subject, for places outside the lesson list: "Electronics 9.2.2". */
export function lessonLabel(id: string): string {
  const subject = subjectOf(id);
  return subject ? `${subject.course.subject} ${shortId(id)}` : shortId(id);
}

/** The next written lesson in the same subject. */
export function nextLessonId(id: string): string | undefined {
  const order = subjectOf(id)?.order ?? [];
  const i = order.indexOf(id);
  for (let j = i + 1; j < order.length; j++) if (lessons[order[j]]) return order[j];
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
