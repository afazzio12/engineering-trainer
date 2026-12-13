import { useRef, useState } from 'react';
import { lessons } from '../content/load';
import { merge, sameData } from '../state/merge';
import { emptyProgress, type Progress } from '../state/progress';
import { backupText, parseBackup, today, useStore } from '../state/store';
import { Button, Card } from '../ui/common';

/** "3 lessons done · 45 XP · 2 questions in review" */
function summary(p: Progress): string {
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const inReview = Object.values(p.review).filter((item) => !item.retired).length;
  return [count(Object.keys(p.lessons).length, 'lesson done', 'lessons done'), `${p.xp} XP`, count(inReview, 'question in review', 'questions in review')].join(' · ');
}

export function Settings({ go }: { go: (path: string) => void }) {
  const progress = useStore((s) => s.progress);
  const update = useStore((s) => s.update);
  const startOver = useStore((s) => s.startOver);
  const combineWith = useStore((s) => s.combineWith);
  const dayOffset = useStore((s) => s.dayOffset);
  const skipDays = useStore((s) => s.skipDays);
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  /** Progress read from a file, waiting for the learner to choose what to do with it. */
  const [incoming, setIncoming] = useState<Progress | null>(null);

  const progressFile = () => new File([backupText()], `engineering-trainer-progress-${today()}.json`, { type: 'application/json' });

  const saveFile = () => {
    const url = URL.createObjectURL(progressFile());
    const link = document.createElement('a');
    link.href = url;
    link.download = progressFile().name;
    link.click();
    URL.revokeObjectURL(url);
  };

  /** Open the device's share menu (AirDrop, Messages, Mail...) with the progress file attached. */
  const send = async () => {
    const file = progressFile();
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Engineering Trainer progress' });
        setMessage('Sent. On the other device, open Settings here and tap "Bring in from a file".');
      } catch (err) {
        // "AbortError" means the share menu was closed without choosing anything. Anything else: fall back to a plain file.
        if ((err as Error).name !== 'AbortError') {
          saveFile();
          setMessage('The share menu did not work, so the file was saved to your downloads instead.');
        }
      }
    } else {
      saveFile();
      setMessage('This browser has no share menu, so the file was saved to your downloads. Send it to your other device (AirDrop, Messages or email), then tap "Bring in from a file" there.');
    }
  };

  const readFile = async (file: File) => {
    try {
      setIncoming(parseBackup(await file.text()));
      setMessage(null);
    } catch (err) {
      setIncoming(null);
      setMessage((err as Error).message);
    }
  };

  const combine = () => {
    if (!incoming) return;
    combineWith(incoming);
    setIncoming(null);
    setMessage(`Combined. This device now has: ${summary(useStore.getState().progress)}.`);
  };

  const replaceWithFile = () => {
    if (!incoming) return;
    if (!window.confirm("Throw away this device's progress and use the file's instead? This cannot be undone.")) return;
    startOver(incoming);
    setIncoming(null);
    setMessage("Replaced. This device now has the file's progress.");
  };

  const exportNotebook = () => {
    const lines = ['# Confusion Notebook', '', ...progress.notebook.flatMap((n) => [`## ${n.where}`, `Lesson ${n.lessonId} · ${n.at.slice(0, 10)}`, '', n.note || '(no note written)', ''])];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `confusion-notebook-${today()}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 pb-12 pt-5">
      <header className="flex items-center gap-3">
        <button onClick={() => go('/')} aria-label="Back to home" className="flex h-10 w-10 items-center justify-center rounded-full border border-mist bg-card text-lg">
          ←
        </button>
        <h1 className="text-xl font-bold">Settings</h1>
      </header>

      {message && (
        <Card className="!bg-glow-soft text-sm" >
          <div role="status">{message}</div>
        </Card>
      )}

      <Card className="space-y-3">
        <h2 className="font-bold">Appearance</h2>
        <p className="text-sm text-ink-soft">"Match device" follows your phone or computer, including when it switches at night.</p>
        <div className="flex overflow-hidden rounded-2xl border border-mist text-sm font-medium" role="radiogroup" aria-label="Light or dark mode">
          {(['system', 'light', 'dark'] as const).map((theme) => (
            <button
              key={theme}
              role="radio"
              aria-checked={progress.settings.theme === theme}
              onClick={() => update((p) => ({ ...p, settings: { ...p.settings, theme } }))}
              className={`flex-1 px-3 py-2.5 ${progress.settings.theme === theme ? 'bg-ink text-on-ink' : 'bg-card'}`}
            >
              {theme === 'system' ? 'Match device' : theme === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-bold">Explanations</h2>
        <p className="text-sm text-ink-soft">Which version opens first. The other levels are always one tap away.</p>
        <div className="flex overflow-hidden rounded-2xl border border-mist text-sm font-medium" role="radiogroup" aria-label="Default explanation depth">
          {(['standard', 'simpler'] as const).map((depth) => (
            <button
              key={depth}
              role="radio"
              aria-checked={progress.settings.defaultDepth === depth}
              onClick={() => update((p) => ({ ...p, settings: { ...p.settings, defaultDepth: depth } }))}
              className={`flex-1 px-3 py-2.5 ${progress.settings.defaultDepth === depth ? 'bg-ink text-on-ink' : 'bg-card'}`}
            >
              {depth === 'standard' ? 'Standard' : 'Also open the simpler version'}
            </button>
          ))}
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-bold">Move progress between devices</h2>
        <p className="text-sm text-ink-soft">
          Progress is kept on each device separately. To bring another device up to date, send it your progress from here, then tap "Bring in from a file" there. Nothing is overwritten: progress from both devices is combined.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void send()}>Send to another device</Button>
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>
            Bring in from a file
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void readFile(file);
              e.target.value = '';
            }}
          />
        </div>
        {incoming && (
          <div className="rise-in space-y-3 rounded-2xl border border-mist bg-paper p-4 text-sm" role="group" aria-label="What to do with the file">
            <dl className="space-y-2">
              <div>
                <dt className="font-semibold">In the file</dt>
                <dd className="text-ink-soft">{summary(incoming)}</dd>
              </div>
              <div>
                <dt className="font-semibold">On this device</dt>
                <dd className="text-ink-soft">{summary(progress)}</dd>
              </div>
            </dl>
            {sameData(merge(progress, incoming), progress) ? (
              <>
                <p>This device already has everything in the file, so there is nothing to bring in.</p>
                <Button variant="secondary" onClick={() => setIncoming(null)}>
                  OK
                </Button>
              </>
            ) : (
              <>
                <div className="space-y-1">
                  <Button onClick={combine}>Combine them</Button>
                  <p className="text-ink-soft">Keeps everything from both. Lessons done on either count as done, and XP is added up without counting anything twice.</p>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <Button variant="quiet" onClick={replaceWithFile}>
                    Replace this device's progress instead
                  </Button>
                  <Button variant="quiet" onClick={() => setIncoming(null)}>
                    Cancel
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
        <Button
          variant="quiet"
          onClick={() => {
            saveFile();
            setMessage('Backup file saved to your downloads.');
          }}
        >
          Save a backup file to keep
        </Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-bold">Confusion Notebook</h2>
        {progress.notebook.length === 0 ? (
          <p className="text-sm text-ink-soft">Empty. When an explanation doesn't land, tap "Still confused?" and it is saved here, so the explanation can be rewritten.</p>
        ) : (
          <>
            <ul className="space-y-2">
              {progress.notebook.map((n, i) => (
                <li key={i} className="rounded-2xl border border-mist bg-paper p-3 text-sm">
                  <div className="font-semibold">{n.where}</div>
                  <div className="text-xs text-ink-soft">
                    Lesson {n.lessonId}
                    {lessons[n.lessonId] ? '' : ' (no longer in the app)'} · {n.at.slice(0, 10)}
                  </div>
                  <div className="mt-1">{n.note || <span className="text-ink-soft">(no note written)</span>}</div>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={exportNotebook}>
                Save notebook as a file
              </Button>
              <Button
                variant="quiet"
                onClick={() => {
                  if (window.confirm('Clear every note in the notebook?')) update((p) => ({ ...p, notebook: [] }));
                }}
              >
                Clear
              </Button>
            </div>
          </>
        )}
      </Card>

      <Card className="space-y-3 border-dashed">
        <h2 className="font-bold">Testing tools</h2>
        <p className="text-sm text-ink-soft">
          For trying out the prototype. "Jump ahead" pretends a day has passed, so you can see reviews come due and the streak change without waiting. It resets when you reload the app.
        </p>
        <p className="text-sm">
          The app thinks today is <strong>{today()}</strong>
          {dayOffset > 0 ? ` (${dayOffset} day${dayOffset > 1 ? 's' : ''} ahead of the real date)` : ''}.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => skipDays(1)}>
            Jump ahead one day
          </Button>
          {dayOffset > 0 && (
            <Button variant="secondary" onClick={() => skipDays(0)}>
              Back to the real date
            </Button>
          )}
          <Button
            variant="quiet"
            onClick={() => {
              if (window.confirm('Erase all progress on this device and start again? This cannot be undone.')) {
                // Lessons, XP and reviews go. Preferences such as dark mode stay.
                startOver({ ...emptyProgress(), settings: progress.settings });
                setMessage('Progress erased.');
              }
            }}
          >
            Erase all progress
          </Button>
        </div>
      </Card>
    </div>
  );
}
