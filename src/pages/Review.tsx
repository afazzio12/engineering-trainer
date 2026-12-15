import { useRef, useState } from 'react';
import { findQuestion, lessonLabel } from '../content/load';
import { QuestionCard } from '../player/QuestionCard';
import { answerReview, BOX_DAYS, completeReviewSession, dueItems, pickVariant, XP, type ReviewItem } from '../state/progress';
import { today, useStore } from '../state/store';
import { Blink } from '../ui/Blink';
import { Button, Card } from '../ui/common';

/** A short review session: up to ten due questions, each shown as a variant of the original. */
export function Review({ go }: { go: (path: string) => void }) {
  const update = useStore((s) => s.update);
  // The session's questions are fixed when it opens, so answering one does not reshuffle the rest.
  const [items] = useState<ReviewItem[]>(() => dueItems(useStore.getState().progress, today()).filter((item) => findQuestion(item.key)));
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const finished = useRef(false);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-10 text-center">
        <Blink size={80} glow={0.8} className="mx-auto" />
        <p className="text-lg font-semibold">Nothing is due for review.</p>
        <p className="text-sm text-ink-soft">Questions you miss, guess, or need a hint for will show up here the next day.</p>
        <Button onClick={() => go('/')}>Back to home</Button>
      </div>
    );
  }

  if (index >= items.length) {
    if (!finished.current) {
      finished.current = true;
      update((p) => completeReviewSession(p, today()));
    }
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-10 text-center">
        <Blink size={84} glow={0.5 + (0.5 * right) / items.length} className="mx-auto" />
        <p className="text-xl font-bold">Review done. +{XP.reviewSession} XP</p>
        <Card className="text-left">
          <p>
            {right} of {items.length} right.
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            The ones you got right move further apart (after {BOX_DAYS.join(', ')} days). The others come back tomorrow, in a different form.
          </p>
        </Card>
        <Button className="w-full" onClick={() => go('/')}>
          Back to home
        </Button>
      </div>
    );
  }

  const item = items[index];
  const found = findQuestion(item.key);
  if (!found) return null;
  const question = pickVariant(found.screen.question, found.screen.variants, item.seen);

  return (
    <div className="mx-auto flex min-h-full max-w-2xl flex-col px-4 pb-10">
      <header className="sticky top-[var(--safe-top)] z-10 -mx-4 flex items-center gap-3 bg-paper/95 px-4 py-3 backdrop-blur">
        <button onClick={() => go('/')} aria-label="Leave review" className="flex h-9 w-9 items-center justify-center rounded-full border border-mist bg-card text-lg">
          ×
        </button>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-mist">
          <div className="h-full rounded-full bg-sky transition-all duration-300" style={{ width: `${(index / items.length) * 100}%` }} />
        </div>
        <span className="text-xs font-semibold text-ink-soft">
          {index + 1}/{items.length}
        </span>
      </header>
      <main key={index} className="rise-in pt-2">
        <QuestionCard
          question={question}
          lessonId={found.lesson.id}
          where={`Review of ${found.lesson.title}`}
          heading={`Review · from ${lessonLabel(found.lesson.id)}, ${found.lesson.title}`}
          continueLabel={index === items.length - 1 ? 'Finish review' : 'Next question'}
          footer={
            <Button variant="quiet" onClick={() => go(`/lesson/${found.lesson.id}`)}>
              Revisit the lesson
            </Button>
          }
          onDone={(r) => {
            // In review, "right" means right without a hint and without guessing.
            const correct = r.outcome === 'clean';
            update((p) => answerReview(p, item.key, correct, today(), r.misconception));
            if (correct) setRight((n) => n + 1);
            setIndex((i) => i + 1);
          }}
        />
      </main>
    </div>
  );
}
