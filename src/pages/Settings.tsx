import { useRef, useState } from 'react';
import { lessons } from '../content/load';
import { emptyProgress } from '../state/progress';
import { backupText, parseBackup, today, useStore } from '../state/store';
import { Button, Card } from '../ui/common';

export function Settings({ go }: { go: (path: string) => void }) {
  const progress = useStore((s) => s.progress);
  const update = useStore((s) => s.update);
  const replace = useStore((s) => s.replace);
  const dayOffset = useStore((s) => s.dayOffset);
  const skipDays = useStore((s) => s.skipDays);
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  const exportBackup = () => {
    const blob = new Blob([backupText()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `engineering-trainer-backup-${today()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage('Backup file saved to your downloads.');
  };

  const importBackup = async (file: File) => {
    try {
      const imported = parseBackup(await file.text());
      if (!window.confirm('Replace the progress on this device with the backup file? This cannot be undone.')) return;
      replace(imported);
      setMessage('Backup restored.');
    } catch (err) {
      setMessage((err as Error).message);
    }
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
        <h2 className="font-bold">Backup</h2>
        <p className="text-sm text-ink-soft">Your progress is stored only on this device. A backup file lets you keep a copy, or move your progress to another device.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exportBackup}>
            Save a backup file
          </Button>
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>
            Restore from a file
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importBackup(file);
              e.target.value = '';
            }}
          />
        </div>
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
                replace({ ...emptyProgress(), settings: progress.settings });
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
