import { useState, type ReactNode } from 'react';
import { course, lessons, lessonOrder } from '../content/load';
import { countDue, viewStreak } from '../state/progress';
import { today, useStore } from '../state/store';
import { Blink } from '../ui/Blink';
import { Button, Card } from '../ui/common';

/** Which folders the learner has opened or closed by hand. Kept until the tab is closed, so coming back from a lesson finds the list as it was left. */
const FOLDERS_KEY = 'blink-folders';
function readFolders(): Record<string, boolean> {
  try {
    return JSON.parse(sessionStorage.getItem(FOLDERS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function Home({ go }: { go: (path: string) => void }) {
  const progress = useStore((s) => s.progress);
  const saving = useStore((s) => s.saving);
  useStore((s) => s.dayOffset); // re-draw when the testing clock moves
  const day = today();
  const due = countDue(progress, day);
  const streak = viewStreak(progress.streak, day);
  const nextId = lessonOrder.find((id) => lessons[id] && !progress.lessons[id]);
  const allDone = !nextId && lessonOrder.some((id) => lessons[id]);
  const returning = progress.streak.lastActive !== null && streak.current === 0;

  // Folders: the ones leading to the next lesson start open, and the rest start closed. A tap overrides that.
  const [chosen, setChosen] = useState(readFolders);
  const nextChapter = course.chapters.find((c) => c.sections.some((sec) => nextId !== undefined && sec.lessons.includes(nextId)));
  const nextSection = nextChapter?.sections.find((sec) => nextId !== undefined && sec.lessons.includes(nextId));
  const startsOpen = (key: string) => key === 'subject' || key === `c${nextChapter?.id}` || key === `s${nextSection?.id}`;
  const isOpen = (key: string) => chosen[key] ?? startsOpen(key);
  const toggle = (key: string) => {
    const next = { ...chosen, [key]: !isOpen(key) };
    setChosen(next);
    try {
      sessionStorage.setItem(FOLDERS_KEY, JSON.stringify(next));
    } catch {
      // Nothing to do: the folders still work, they just won't be remembered.
    }
  };
  const doneIn = (ids: string[]) => ids.filter((id) => progress.lessons[id]).length;
  const chapterLessons = (chapter: (typeof course.chapters)[number]) => chapter.sections.flatMap((sec) => sec.lessons);

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 pb-12 pt-5">
      <header className="flex items-center gap-3">
        <Blink size={60} glow={streak.doneToday ? 1 : 0.45} />
        <div className="flex-1">
          <h1 className="text-xl font-bold leading-tight">Blink</h1>
          <p className="text-sm text-ink-soft">Short lessons that explain why</p>
        </div>
        <button onClick={() => go('/settings')} aria-label="Settings" className="flex h-10 w-10 items-center justify-center rounded-full border border-mist bg-card text-lg">
          ⚙
        </button>
      </header>

      {!saving && (
        <Card className="!border-clay !bg-clay-soft text-sm">
          This browser is not letting the app save. Your progress will last only until you close this tab. (Private browsing often causes this.)
        </Card>
      )}

      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat value={String(progress.xp)} label="XP" />
        <Stat value={`${streak.current}`} label={streak.doneToday ? 'day streak · done today' : 'day streak'} />
        <Stat value={String(progress.streak.totalDays)} label="days learned" />
      </div>
      <p className="-mt-2 text-center text-xs text-ink-soft">
        {streak.resting > 0
          ? `${streak.resting} rest day${streak.resting > 1 ? 's' : ''} covering your break. ${streak.restDaysLeft} left.`
          : `${streak.restDaysLeft} rest day${streak.restDaysLeft === 1 ? '' : 's'} in hand. A missed day spends one and the streak carries on.`}
        {progress.streak.best > streak.current ? ` Best streak: ${progress.streak.best}.` : ''}
      </p>

      {returning && (
        <Card className="!bg-glow-soft">
          <p className="font-semibold">Welcome back.</p>
          <p className="text-sm text-ink-soft">Everything you earned is still here. {due > 0 ? 'A short review is a good way back in.' : 'Pick up where you left off.'}</p>
        </Card>
      )}

      {due > 0 && (
        <Card className="!border-sky !bg-sky-soft">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="font-semibold">
                Review: {Math.min(due, 10)} question{Math.min(due, 10) === 1 ? '' : 's'} ready
              </p>
              <p className="text-sm text-ink-soft">{due <= 3 ? 'About a minute.' : `About ${Math.round(Math.min(due, 10) * 0.4)} minutes.`} Suggested before a new lesson, never required.</p>
            </div>
            <Button onClick={() => go('/review')}>Start</Button>
          </div>
        </Card>
      )}

      {nextId && (
        <Card>
          <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{progress.lessons[lessonOrder[0]] ? 'Next lesson' : 'Start here'}</p>
          <p className="mt-1 text-lg font-bold leading-snug">
            {nextId} · {lessons[nextId].title}
          </p>
          <p className="mb-3 text-sm text-ink-soft">
            {lessons[nextId].goal} About {lessons[nextId].minutes} minutes.
          </p>
          <Button className="w-full" onClick={() => go(`/lesson/${nextId}`)}>
            Start lesson
          </Button>
        </Card>
      )}
      {allDone && (
        <Card className="!bg-leaf-soft">
          <p className="font-semibold">You have finished every lesson in this prototype.</p>
          <p className="text-sm text-ink-soft">Reviews will keep arriving. Any lesson below can be repeated.</p>
        </Card>
      )}

      <section className="overflow-hidden rounded-2xl border border-mist bg-card">
        <Folder level={0} label="Subject" title={course.subject} done={doneIn(lessonOrder)} total={lessonOrder.length} bar open={isOpen('subject')} onToggle={() => toggle('subject')}>
          {course.chapters.map((chapter) => (
            <div key={chapter.id} className="border-t border-mist">
              <Folder
                level={1}
                label={`Chapter ${chapter.id}`}
                title={chapter.title}
                done={doneIn(chapterLessons(chapter))}
                total={chapterLessons(chapter).length}
                current={chapter === nextChapter}
                open={isOpen(`c${chapter.id}`)}
                onToggle={() => toggle(`c${chapter.id}`)}
              >
                {chapter.sections.map((section) => (
                  <div key={section.id} className="border-t border-mist">
                    <Folder
                      level={2}
                      title={`${section.id} ${section.title}`}
                      done={doneIn(section.lessons)}
                      total={section.lessons.length}
                      current={section === nextSection}
                      open={isOpen(`s${section.id}`)}
                      onToggle={() => toggle(`s${section.id}`)}
                    >
                      <ul>
                        {section.lessons.map((id, i) => {
                          const lesson = lessons[id];
                          const done = progress.lessons[id];
                          return (
                            <li key={id} className="border-t border-mist">
                              <button disabled={!lesson} onClick={() => go(`/lesson/${id}`)} className="flex w-full items-center gap-3 py-2.5 pl-12 pr-4 text-left disabled:opacity-50">
                                <span
                                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-leaf text-on-leaf' : id === nextId ? 'bg-glow text-on-glow' : 'bg-mist text-ink-soft'}`}
                                >
                                  {done ? '✓' : i + 1}
                                </span>
                                <span className="flex-1 leading-snug">{lesson ? lesson.title : `Lesson ${id} (not written yet)`}</span>
                                {lesson && <span className="text-xs text-ink-soft">{lesson.minutes} min</span>}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </Folder>
                  </div>
                ))}
              </Folder>
            </div>
          ))}
          {course.comingNext && <p className="border-t border-mist px-4 py-3 text-center text-sm text-ink-soft">{course.comingNext}</p>}
        </Folder>
      </section>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-mist bg-card px-2 py-3">
      <div className="text-2xl font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </div>
      <div className="text-xs leading-tight text-ink-soft">{label}</div>
    </div>
  );
}

/** One row that opens and closes: a subject, a chapter or a section. What is inside shows only while it is open. */
function Folder({
  level,
  label,
  title,
  done,
  total,
  current = false,
  bar = false,
  open,
  onToggle,
  children,
}: {
  level: 0 | 1 | 2;
  label?: string;
  title: string;
  done: number;
  total: number;
  current?: boolean;
  bar?: boolean;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const complete = total > 0 && done === total;
  const space = level === 0 ? 'p-4' : level === 1 ? 'py-3 pl-4 pr-4' : 'py-2.5 pl-8 pr-4';
  const weight = level === 0 ? 'text-lg font-bold' : level === 1 ? 'font-bold' : 'text-[0.95rem] font-semibold';
  return (
    <>
      <button aria-expanded={open} onClick={onToggle} className={`flex w-full items-center gap-2.5 text-left ${space}`}>
        <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden className="shrink-0 text-ink-soft" style={{ transform: open ? 'rotate(90deg)' : undefined, transition: 'transform 150ms' }}>
          <path d="M5.5 2.5 L11 8 L5.5 13.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="min-w-0 flex-1">
          {label && <span className="block text-[0.68rem] font-bold uppercase tracking-wide text-ink-soft">{label}</span>}
          <span className={`block leading-snug ${weight}`}>{title}</span>
          {bar && (
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-mist">
              <span className="block h-full rounded-full bg-leaf" style={{ width: `${total > 0 ? (100 * done) / total : 0}%` }} />
            </span>
          )}
        </span>
        {complete ? (
          <span aria-label="All done" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf text-xs font-bold text-on-leaf">
            ✓
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1.5 text-xs text-ink-soft" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {current && <span aria-label="You are here" className="h-2 w-2 rounded-full bg-glow" />}
            {done} of {total}
          </span>
        )}
      </button>
      {open && children}
    </>
  );
}
