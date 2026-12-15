/**
 * Plays one lesson from start to finish:
 * predict → experiment → explain → practice → second look → recap.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { lessons, nextLessonId, questionScreens, shortId } from '../content/load';
import type { ExperimentScreen, Lesson, PredictScreen, QuestionScreen, RecapScreen, TeachScreen } from '../content/schema';
import { FigureView } from '../scenes/FigureView';
import { completeLesson, type Outcome, type QuestionResult as StoredResult } from '../state/progress';
import { today, useStore } from '../state/store';
import { Blink } from '../ui/Blink';
import { Button, Card, ConfusedButton, DepthControls, Panel } from '../ui/common';
import { RichText } from '../ui/RichText';
import { QuestionCard, type QuestionResult } from './QuestionCard';

type Step =
  | { kind: 'screen'; index: number }
  | { kind: 'secondLook'; question: QuestionScreen; position: number; of: number }
  | { kind: 'recap' };

export function LessonPlayer({ lessonId, onExit, onOpenLesson }: { lessonId: string; onExit: () => void; onOpenLesson: (id: string) => void }) {
  const lesson = lessons[lessonId];
  const recap = lesson.screens.find((s): s is RecapScreen => s.type === 'recap');
  // Questions marked "held" are not asked here; they go straight into tomorrow's review.
  const mainScreens = useMemo(() => lesson.screens.filter((s) => s.type !== 'recap' && !(s.type === 'question' && s.held)), [lesson]);
  const questions = useMemo(() => questionScreens(lesson).filter((q) => !q.held), [lesson]);

  const [stepIndex, setStepIndex] = useState(0);
  const [prediction, setPrediction] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, QuestionResult>>({});
  const [secondLooks, setSecondLooks] = useState<QuestionScreen[] | null>(null);
  const [secondLookWrong, setSecondLookWrong] = useState(false);

  const steps: Step[] = [
    ...mainScreens.map((_, index): Step => ({ kind: 'screen', index })),
    ...(secondLooks ?? []).map((question, i, all): Step => ({ kind: 'secondLook', question, position: i + 1, of: all.length })),
    { kind: 'recap' },
  ];
  const step = steps[Math.min(stepIndex, steps.length - 1)];

  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: 'start' });
  }, [stepIndex]);

  const next = (latest?: Record<string, QuestionResult>) => {
    // Leaving the last main screen: work out which questions deserve a second look.
    if (step.kind === 'screen' && step.index === mainScreens.length - 1 && secondLooks === null) {
      const all = latest ?? results;
      setSecondLooks(questions.filter((q) => all[q.id] && all[q.id].outcome !== 'clean'));
    }
    setStepIndex((i) => i + 1);
  };

  const questionNumber = (q: QuestionScreen) => questions.indexOf(q) + 1;

  return (
    <div className="mx-auto flex min-h-full max-w-2xl flex-col px-4 pb-10">
      <div ref={topRef} />
      <header className="sticky top-[var(--safe-top)] z-10 -mx-4 flex items-center gap-3 bg-paper/95 px-4 py-3 backdrop-blur">
        <button onClick={onExit} aria-label="Leave the lesson" className="flex h-9 w-9 items-center justify-center rounded-full border border-mist bg-card text-lg">
          ×
        </button>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={stepIndex}>
          <div className="h-full rounded-full bg-glow transition-all duration-300" style={{ width: `${(stepIndex / (steps.length - 1)) * 100}%` }} />
        </div>
        <span className="text-xs font-semibold text-ink-soft">{shortId(lesson.id)}</span>
      </header>

      <main key={stepIndex} className="rise-in flex-1 pt-2">
        {step.kind === 'screen' &&
          (() => {
            const screen = mainScreens[step.index];
            const where = `${lesson.title}, screen ${step.index + 1}`;
            if (screen.type === 'predict') return <Predict screen={screen} onDone={(id) => { setPrediction(id); next(); }} />;
            if (screen.type === 'experiment') return <Experiment screen={screen} prediction={prediction} onDone={() => next()} />;
            if (screen.type === 'teach') return <Teach screen={screen} lessonId={lesson.id} where={where} onDone={() => next()} />;
            if (screen.type === 'question') {
              return (
                <QuestionCard
                  question={screen.question}
                  lessonId={lesson.id}
                  where={where}
                  heading={`${screen.stretch ? 'A stretch · ' : ''}Question ${questionNumber(screen)} of ${questions.length}`}
                  onDone={(r) => {
                    const all = { ...results, [screen.id]: r };
                    setResults(all);
                    next(all);
                  }}
                />
              );
            }
            return null;
          })()}

        {step.kind === 'secondLook' && (
          <QuestionCard
            question={step.question.variants[0]}
            lessonId={lesson.id}
            where={`${lesson.title}, second look`}
            heading={`One more look${step.of > 1 ? ` · ${step.position} of ${step.of}` : ''}`}
            onDone={(r) => {
              if (!r.correct) setSecondLookWrong(true);
              next();
            }}
          />
        )}

        {step.kind === 'recap' && recap && (
          <Recap lesson={lesson} screen={recap} results={results} hadSecondLook={(secondLooks ?? []).map((q) => q.id)} rereadSuggested={secondLookWrong} onExit={onExit} onOpenLesson={onOpenLesson} />
        )}
      </main>
    </div>
  );
}

// ---------- Predict ----------

function Predict({ screen, onDone }: { screen: PredictScreen; onDone: (optionId: string) => void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Blink size={40} glow={0.4} />
        <div className="text-xs font-bold uppercase tracking-wide text-ink-soft">Quick guess first</div>
      </div>
      {screen.figure && <FigureView figure={screen.figure} />}
      <RichText text={screen.prompt} className="text-[1.05rem]" />
      <div className="space-y-2" role="radiogroup">
        {screen.options.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={chosen === o.id}
            onClick={() => setChosen(o.id)}
            className={`w-full rounded-2xl border-2 p-3.5 text-left leading-snug transition ${chosen === o.id ? 'border-ink bg-glow-soft' : 'border-mist bg-card'}`}
          >
            {o.text}
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-soft">This is a prediction. No points at stake, and a wrong guess is useful: it shows us what to look at.</p>
      <Button className="w-full" disabled={!chosen} onClick={() => chosen && onDone(chosen)}>
        Lock in my guess
      </Button>
    </div>
  );
}

// ---------- Experiment ----------

function Experiment({ screen, prediction, onDone }: { screen: ExperimentScreen; prediction: string | null; onDone: () => void }) {
  // For each task: the different things the learner has done toward it.
  const [seen, setSeen] = useState<Record<string, string[]>>({});
  const counter = useRef(0);

  const onEvent = (event: string, key?: string) => {
    setSeen((prev) => {
      const nextSeen = { ...prev };
      for (const task of screen.tasks) {
        if (task.event !== event) continue;
        const k = key ?? `#${counter.current++}`;
        const had = nextSeen[task.id] ?? [];
        if (!had.includes(k)) nextSeen[task.id] = [...had, k];
      }
      return nextSeen;
    });
  };

  const done = (taskId: string, count = 1) => (seen[taskId]?.length ?? 0) >= count;
  const allDone = screen.tasks.every((t) => done(t.id, t.count));
  const response = prediction ? screen.responses[prediction] : undefined;

  return (
    <div className="space-y-4">
      <div className="text-xs font-bold uppercase tracking-wide text-ink-soft">Find out for yourself</div>
      <RichText text={screen.intro} className="text-[1.05rem]" />
      <FigureView figure={screen.figure} interactive onEvent={onEvent} />
      <ul className="space-y-2">
        {screen.tasks.map((t) => {
          const isDone = done(t.id, t.count);
          const progress = t.count && t.count > 1 && !isDone ? ` (${seen[t.id]?.length ?? 0} of ${t.count})` : '';
          return (
            <li key={t.id} className={`rounded-2xl border p-3 transition ${isDone ? 'border-leaf bg-leaf-soft' : 'border-mist bg-card'}`}>
              <div className="flex items-start gap-2.5">
                <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 text-xs font-bold ${isDone ? 'border-leaf bg-leaf text-on-leaf' : 'border-ink-soft'}`}>{isDone ? '✓' : ''}</span>
                <div className="leading-snug">
                  <div className={isDone ? 'text-ink-soft' : 'font-medium'}>
                    {t.text}
                    {progress}
                  </div>
                  {isDone && <div className="rise-in mt-1 font-medium">{t.caption}</div>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {allDone && response && (
        <Panel title="About your guess" tone="glow">
          <RichText text={response} />
        </Panel>
      )}
      <Button className="w-full" disabled={!allDone} onClick={onDone}>
        {allDone ? 'Continue' : 'Try everything on the list to continue'}
      </Button>
    </div>
  );
}

// ---------- Teach ----------

function Teach({ screen, lessonId, where, onDone }: { screen: TeachScreen; lessonId: string; where: string; onDone?: () => void }) {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold leading-tight">{screen.title}</h2>
      {screen.figure && <FigureView figure={screen.figure} interactive={screen.figure.scene !== 'loop'} />}
      <RichText text={screen.body} className="text-[1.05rem]" />
      {screen.breaks && (
        <Panel title="Where this picture breaks" tone="plain">
          <RichText text={screen.breaks} />
        </Panel>
      )}
      <DepthControls simpler={screen.simpler} deeper={screen.deeper} another={screen.another} />
      <ConfusedButton lessonId={lessonId} where={where} />
      {onDone && (
        <Button className="w-full" onClick={onDone}>
          Continue
        </Button>
      )}
    </div>
  );
}

// ---------- Recap ----------

const OUTCOME_NOTE: Record<Exclude<Outcome, 'clean'>, string> = {
  missed: 'Back tomorrow.',
  assisted: 'You used a hint. Back tomorrow.',
  guessed: 'You said you guessed. Back tomorrow.',
};

function Recap({
  lesson,
  screen,
  results,
  hadSecondLook,
  rereadSuggested,
  onExit,
  onOpenLesson,
}: {
  lesson: Lesson;
  screen: RecapScreen;
  results: Record<string, QuestionResult>;
  hadSecondLook: string[];
  rereadSuggested: boolean;
  onExit: () => void;
  onOpenLesson: (id: string) => void;
}) {
  const [earned, setEarned] = useState<number | null>(null);
  const [rereading, setRereading] = useState(false);
  const recorded = useRef(false);
  const questions = questionScreens(lesson).filter((q) => !q.held);
  const held = questionScreens(lesson).filter((q) => q.held);

  // Record the finished lesson exactly once.
  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    const stored: StoredResult[] = questions
      .filter((q) => results[q.id])
      .map((q) => ({ questionId: q.id, outcome: results[q.id].outcome, misconception: results[q.id].misconception, secondLook: hadSecondLook.includes(q.id) }));
    const done = completeLesson(
      useStore.getState().progress,
      lesson.id,
      stored,
      today(),
      held.map((q) => ({ questionId: q.id, variantCount: q.variants.length })),
    );
    useStore.getState().replace(done.progress);
    setEarned(done.earned);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const clean = questions.filter((q) => results[q.id]?.outcome === 'clean').length;
  const toReview = questions.filter((q) => results[q.id] && results[q.id].outcome !== 'clean');
  const nextId = nextLessonId(lesson.id);
  const teachScreens = lesson.screens.filter((s): s is TeachScreen => s.type === 'teach');

  if (rereading) {
    return (
      <div className="space-y-8">
        {teachScreens.map((t, i) => (
          <Teach key={i} screen={t} lessonId={lesson.id} where={`${lesson.title}, re-reading`} />
        ))}
        <Button className="w-full" onClick={() => setRereading(false)}>
          Back to the summary
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center pt-2 text-center">
        <Blink size={84} glow={0.5 + 0.5 * (questions.length ? clean / questions.length : 1)} />
        <div className="mt-1 text-xs font-bold uppercase tracking-wide text-ink-soft">Lesson complete</div>
      </div>

      <Card className="!border-glow !bg-glow-soft">
        <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">The one thing to remember</div>
        <RichText text={screen.takeaway} className="text-lg font-semibold" />
      </Card>

      <Card>
        <div className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-soft">Things you can now say</div>
        <ul className="list-disc space-y-1.5 pl-5 leading-snug">
          {screen.points.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </Card>

      <Card>
        <div className="flex items-baseline justify-between">
          <span className="text-xl font-bold">{earned === null ? '' : `+${earned} XP`}</span>
          <span className="text-sm text-ink-soft">
            {clean} of {questions.length} right first time
          </span>
        </div>
        {toReview.length > 0 ? (
          <div className="mt-3">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-ink-soft">Coming back for review</div>
            <ul className="space-y-1 text-sm">
              {toReview.map((q) => (
                <li key={q.id}>
                  Question {questions.indexOf(q) + 1}. <span className="text-ink-soft">{OUTCOME_NOTE[results[q.id].outcome as Exclude<Outcome, 'clean'>]}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">Nothing to review from this lesson.</p>
        )}
        {held.length > 0 && (
          <p className="mt-3 text-sm text-ink-soft">
            Plus {held.length === 1 ? 'one question' : `${held.length} questions`} saved from this lesson for tomorrow's review, to keep today short.
          </p>
        )}
        {rereadSuggested && <p className="mt-3 text-sm">The explanation is worth another read. The button is just below.</p>}
      </Card>

      {screen.bench && (
        <Card className="border-dashed">
          <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">🔧 Bench task (optional)</div>
          <RichText text={screen.bench.text} />
          <p className="mt-2 text-sm text-ink-soft">
            {screen.bench.unlocksAfter ? `Unlocks after lesson ${screen.bench.unlocksAfter}, which is not in this prototype yet. ` : ''}
            You will be able to do it in the app or with real parts.
          </p>
        </Card>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <Button variant="quiet" onClick={() => setRereading(true)}>
          Read the explanation again
        </Button>
        <ConfusedButton lessonId={lesson.id} where={`${lesson.title}, recap`} />
      </div>

      <div className="space-y-2 pt-1">
        {nextId && (
          <Button className="w-full" onClick={() => onOpenLesson(nextId)}>
            Next: {lessons[nextId].title}
          </Button>
        )}
        <Button variant={nextId ? 'secondary' : 'primary'} className="w-full" onClick={onExit}>
          Back to home
        </Button>
      </div>
    </div>
  );
}
