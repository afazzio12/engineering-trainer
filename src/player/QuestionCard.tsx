/**
 * One question: the prompt, the answer controls, hints, and the feedback
 * panel. Used in lessons, in the "second look", and in review.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ChoiceQuestion, NumericQuestion, OrderQuestion, PaintQuestion, QuestionBody } from '../content/schema';
import { FigureView } from '../scenes/FigureView';
import { BandPicker, ResistorFigure } from '../scenes/figures';
import { OHM_UNITS, bandsFor } from '../sim/bands';
import type { Outcome } from '../state/progress';
import { Button, ConfusedButton, DepthControls, Panel } from '../ui/common';
import { RichText } from '../ui/RichText';
import { evaluateBands, evaluateChoice, evaluateNumeric, evaluateOrder, evaluatePaint, parseNumber, shuffled, type Verdict } from './evaluate';

export interface QuestionResult {
  correct: boolean;
  outcome: Outcome;
  misconception?: string;
}

interface Props {
  question: QuestionBody;
  lessonId: string;
  /** A short label above the question, such as "Question 2 of 3" or "One more look". */
  heading: string;
  /** Text for the Confusion Notebook, saying where the learner was. */
  where: string;
  continueLabel?: string;
  /** Extra content under the feedback, such as a "revisit the lesson" link. */
  footer?: ReactNode;
  onDone: (result: QuestionResult) => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function QuestionCard({ question: asked, lessonId, heading, where, continueLabel = 'Continue', footer, onDone }: Props) {
  // Multiple-choice options are mixed up once, when the question first appears, and then stay put.
  const [q] = useState<QuestionBody>(() => (asked.kind === 'choice' ? { ...asked, options: shuffled(asked.options) } : asked));
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [hints, setHints] = useState(0);
  const [guessed, setGuessed] = useState(false);
  const [showOthers, setShowOthers] = useState(false);

  // The answer being built, one piece of state per question kind.
  const [choice, setChoice] = useState<string | null>(null);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [order, setOrder] = useState<string[]>(q.kind === 'order' ? q.items.map((i) => i.id) : []);
  const [unit, setUnit] = useState(1);
  const [painted, setPainted] = useState<(string | null)[]>([null, null, null]);
  const [slot, setSlot] = useState(0);

  const answered = verdict !== null;

  // Bring the explanation into view as soon as an answer is checked.
  const feedbackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (verdict) feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [verdict]);

  const ready =
    q.kind === 'choice' ? choice !== null : q.kind === 'numeric' ? q.blanks.every((b) => parseNumber(typed[b.id] ?? '') !== null) : q.kind === 'bands' ? parseNumber(typed.value ?? '') !== null : q.kind === 'paint' ? painted.every((c) => c !== null) : true;

  const check = () => {
    if (!ready) return;
    if (q.kind === 'choice') setVerdict(evaluateChoice(q, choice as string));
    else if (q.kind === 'numeric') setVerdict(evaluateNumeric(q, Object.fromEntries(q.blanks.map((b) => [b.id, parseNumber(typed[b.id]) as number]))));
    else if (q.kind === 'order') setVerdict(evaluateOrder(q, order));
    else if (q.kind === 'paint') setVerdict(evaluatePaint(q, painted as string[]));
    else setVerdict(evaluateBands(q, (parseNumber(typed.value) as number) * unit));
  };

  const finish = () => {
    if (!verdict) return;
    const outcome: Outcome = !verdict.correct ? 'missed' : guessed ? 'guessed' : hints > 0 ? 'assisted' : 'clean';
    onDone({ correct: verdict.correct, outcome, misconception: verdict.misconception });
  };

  return (
    <div className="space-y-4">
      <div className="text-xs font-bold uppercase tracking-wide text-ink-soft">{heading}</div>
      {q.figure && <FigureView figure={q.figure} />}
      {q.kind === 'bands' && <ResistorFigure config={{ bands: q.bands }} interactive={false} />}
      <RichText text={q.prompt} className="text-[1.05rem]" />

      {q.kind === 'choice' && <ChoiceAnswer q={q} chosen={choice} onChoose={setChoice} locked={answered} />}
      {q.kind === 'numeric' && <NumericAnswer q={q} typed={typed} onType={setTyped} locked={answered} onEnter={check} />}
      {q.kind === 'order' && <OrderAnswer q={q} order={order} onOrder={setOrder} locked={answered} verdict={verdict} />}
      {q.kind === 'paint' && (
        <PaintAnswer
          q={q}
          painted={painted}
          slot={slot}
          onSlot={setSlot}
          locked={answered}
          wrong={verdict !== null && !verdict.correct}
          onPick={(color) => {
            setPainted(painted.map((c, i) => (i === slot ? color : c)));
            // Move on to the next empty band, so three taps fill the resistor.
            const nextEmpty = painted.findIndex((c, i) => c === null && i !== slot);
            if (nextEmpty >= 0) setSlot(nextEmpty);
          }}
        />
      )}
      {q.kind === 'bands' && <BandsAnswer typed={typed.value ?? ''} unit={unit} onType={(v) => setTyped({ value: v })} onUnit={setUnit} locked={answered} onEnter={check} />}

      {!answered && q.hints && hints > 0 && (
        <div className="space-y-2">
          {q.hints.slice(0, hints).map((h, i) => (
            <Panel key={i} title={`Hint ${i + 1}`} tone="glow">
              <RichText text={h} />
            </Panel>
          ))}
        </div>
      )}

      {!answered && (
        <div className="flex items-center gap-3 pt-1">
          <Button onClick={check} disabled={!ready} className="flex-1">
            Check
          </Button>
          {q.hints && hints < q.hints.length && (
            <Button variant="secondary" onClick={() => setHints(hints + 1)}>
              {hints === 0 ? 'Hint' : 'Another hint'}
            </Button>
          )}
        </div>
      )}

      {verdict && (
        <div className="scroll-mt-16 space-y-4" ref={feedbackRef}>
          <div className={`rise-in rounded-3xl p-5 ${verdict.correct ? 'bg-leaf-soft' : 'bg-clay-soft'}`} role="status">
            <div className={`mb-2 text-sm font-bold uppercase tracking-wide ${verdict.correct ? 'text-leaf' : 'text-clay'}`}>{verdict.correct ? 'Correct' : 'Not quite'}</div>
            <RichText text={verdict.feedback} />
            {verdict.correct && !guessed && (
              <div className="mt-3">
                <Button variant="quiet" onClick={() => setGuessed(true)}>
                  I guessed
                </Button>
              </div>
            )}
            {guessed && <p className="mt-3 text-sm text-ink-soft">Thanks for saying so. This one will come back in review.</p>}
          </div>

          {verdict.others && (
            <div>
              <button className="text-sm font-semibold underline decoration-mist underline-offset-4" onClick={() => setShowOthers(!showOthers)} aria-expanded={showOthers}>
                {verdict.correct ? 'Why the others are wrong' : 'About the other options'} {showOthers ? '▴' : '▾'}
              </button>
              {showOthers && (
                <div className="rise-in mt-2 space-y-2">
                  {verdict.others.map((o) => (
                    <div key={o.label} className="flex gap-3 rounded-2xl border border-mist bg-card p-3 text-sm">
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${o.isCorrect ? 'bg-leaf text-on-leaf' : 'bg-mist'}`}>{o.label}</span>
                      <RichText text={o.text} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <DepthControls simpler={q.simpler} deeper={q.deeper} />
          {footer}
          <ConfusedButton lessonId={lessonId} where={where} />
          <Button onClick={finish} className="w-full">
            {continueLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

// ---------- Answer controls ----------

function ChoiceAnswer({ q, chosen, onChoose, locked }: { q: ChoiceQuestion; chosen: string | null; onChoose: (id: string) => void; locked: boolean }) {
  return (
    <div className="space-y-2" role="radiogroup">
      {q.options.map((o, i) => {
        const isChosen = chosen === o.id;
        let look = 'border-mist bg-card';
        if (locked && o.correct) look = 'border-leaf bg-leaf-soft';
        else if (locked && isChosen) look = 'border-clay bg-clay-soft';
        else if (isChosen) look = 'border-ink bg-glow-soft';
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={isChosen}
            disabled={locked}
            onClick={() => onChoose(o.id)}
            className={`flex w-full items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition ${look}`}
          >
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${isChosen ? 'bg-ink text-on-ink' : 'bg-mist'}`}>{LETTERS[i]}</span>
            <span className="pt-0.5 leading-snug">{o.text}</span>
          </button>
        );
      })}
    </div>
  );
}

const inputLook = 'w-20 rounded-xl border-2 border-mist bg-card px-2 py-1.5 text-center text-lg font-semibold focus:border-ink focus:outline-none disabled:bg-paper';

function NumericAnswer({ q, typed, onType, locked, onEnter }: { q: NumericQuestion; typed: Record<string, string>; onType: (v: Record<string, string>) => void; locked: boolean; onEnter: () => void }) {
  const pieces = q.template.split(/(\{\w+\})/g);
  return (
    <div className="rounded-2xl border border-mist bg-card p-4 text-[1.05rem] leading-[2.6] whitespace-pre-line">
      {pieces.map((piece, i) => {
        const m = /^\{(\w+)\}$/.exec(piece);
        if (!m) return <span key={i}>{piece}</span>;
        const blank = q.blanks.find((b) => b.id === m[1]);
        if (!blank) throw new Error(`The sentence uses {${m[1]}} but there is no blank with that id.`);
        return (
          <span key={i} className="mx-1 inline-flex items-center gap-1 whitespace-nowrap">
            <input
              className={inputLook}
              inputMode="decimal"
              aria-label={`Answer ${q.blanks.indexOf(blank) + 1}${blank.unit ? ` in ${blank.unit}` : ''}`}
              value={typed[blank.id] ?? ''}
              disabled={locked}
              onChange={(e) => onType({ ...typed, [blank.id]: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && onEnter()}
            />
            {blank.unit && <span className="font-semibold">{blank.unit}</span>}
          </span>
        );
      })}
    </div>
  );
}

function OrderAnswer({ q, order, onOrder, locked, verdict }: { q: OrderQuestion; order: string[]; onOrder: (o: string[]) => void; locked: boolean; verdict: Verdict | null }) {
  const move = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    onOrder(next);
  };
  const shown = verdict && !verdict.correct ? q.answer : order;
  return (
    <div>
      {verdict && !verdict.correct && <div className="mb-1 text-sm font-semibold text-leaf">The correct order:</div>}
      <div className="mb-1 text-center text-xs font-bold uppercase tracking-wide text-ink-soft">▲ {q.topLabel}</div>
      <ol className="space-y-2">
        {shown.map((id, i) => {
          const item = q.items.find((it) => it.id === id);
          return (
            <li key={id} className={`flex items-center gap-2 rounded-2xl border-2 p-2.5 pl-4 ${verdict ? 'border-leaf bg-leaf-soft' : 'border-mist bg-card'}`}>
              <span className="flex-1 leading-snug">{item?.text}</span>
              {!locked && (
                <span className="flex gap-1">
                  <button aria-label={`Move "${item?.text}" up`} disabled={i === 0} onClick={() => move(i, -1)} className="h-10 w-10 rounded-xl border border-mist bg-paper text-lg disabled:opacity-30">
                    ↑
                  </button>
                  <button aria-label={`Move "${item?.text}" down`} disabled={i === order.length - 1} onClick={() => move(i, 1)} className="h-10 w-10 rounded-xl border border-mist bg-paper text-lg disabled:opacity-30">
                    ↓
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className="mt-1 text-center text-xs font-bold uppercase tracking-wide text-ink-soft">▼ {q.bottomLabel}</div>
    </div>
  );
}

function PaintAnswer({ q, painted, slot, onSlot, onPick, locked, wrong }: { q: PaintQuestion; painted: (string | null)[]; slot: number; onSlot: (i: number) => void; onPick: (color: string) => void; locked: boolean; wrong: boolean }) {
  const tolerance = q.tolerance ?? 'gold';
  return (
    <div>
      <BandPicker bands={[...painted, tolerance]} slot={slot} editable={[0, 1, 2]} onSlot={onSlot} onPick={onPick} locked={locked} />
      {wrong && (
        <div className="mt-2">
          <div className="text-center text-sm font-semibold text-ink-soft">The bands it should have:</div>
          <ResistorFigure config={{ bands: [...(bandsFor(q.ohms) ?? []), tolerance] }} interactive={false} />
        </div>
      )}
    </div>
  );
}

function BandsAnswer({ typed, unit, onType, onUnit, locked, onEnter }: { typed: string; unit: number; onType: (v: string) => void; onUnit: (f: number) => void; locked: boolean; onEnter: () => void }) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-2xl border border-mist bg-card p-4">
      <input className={`${inputLook} !w-28`} inputMode="decimal" aria-label="Resistance value" value={typed} disabled={locked} onChange={(e) => onType(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onEnter()} />
      <div className="flex overflow-hidden rounded-xl border-2 border-mist" role="radiogroup" aria-label="Unit">
        {OHM_UNITS.map((u) => (
          <button key={u.label} role="radio" aria-checked={unit === u.factor} disabled={locked} onClick={() => onUnit(u.factor)} className={`px-3 py-2 font-semibold ${unit === u.factor ? 'bg-ink text-on-ink' : 'bg-card'}`}>
            {u.label}
          </button>
        ))}
      </div>
    </div>
  );
}
