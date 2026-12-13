import { course, lessons, lessonOrder } from '../content/load';
import { countDue, viewStreak } from '../state/progress';
import { today, useStore } from '../state/store';
import { Blink } from '../ui/Blink';
import { Button, Card } from '../ui/common';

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

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 pb-12 pt-5">
      <header className="flex items-center gap-3">
        <Blink size={60} glow={streak.doneToday ? 1 : 0.45} />
        <div className="flex-1">
          <h1 className="text-xl font-bold leading-tight">Engineering Trainer</h1>
          <p className="text-sm text-ink-soft">{course.subject}</p>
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

      {course.chapters.map((chapter) => (
        <section key={chapter.id} className="space-y-3">
          <h2 className="text-lg font-bold">
            Chapter {chapter.id}: {chapter.title}
          </h2>
          {chapter.sections.map((section) => (
            <div key={section.id}>
              <h3 className="mb-1.5 text-sm font-semibold text-ink-soft">
                {section.id} {section.title}
              </h3>
              <ul className="overflow-hidden rounded-2xl border border-mist bg-card">
                {section.lessons.map((id, i) => {
                  const lesson = lessons[id];
                  const done = progress.lessons[id];
                  return (
                    <li key={id} className={i > 0 ? 'border-t border-mist' : ''}>
                      <button disabled={!lesson} onClick={() => go(`/lesson/${id}`)} className="flex w-full items-center gap-3 p-3 text-left disabled:opacity-50">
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
            </div>
          ))}
        </section>
      ))}
      {course.comingNext && <p className="text-center text-sm text-ink-soft">{course.comingNext}</p>}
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
