import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useStore } from '../state/store';
import { RichText } from './RichText';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'quiet' };

export function Button({ variant = 'primary', className = '', ...rest }: ButtonProps) {
  const styles = {
    primary: 'bg-ink text-on-ink shadow-sm active:translate-y-px disabled:bg-mist disabled:text-ink-soft disabled:shadow-none',
    secondary: 'bg-card text-ink border border-mist active:translate-y-px disabled:opacity-50',
    quiet: 'text-ink-soft underline underline-offset-4 decoration-mist',
  }[variant];
  const size = variant === 'quiet' ? 'px-1 py-1 text-sm' : 'px-5 py-3 rounded-2xl font-semibold';
  return <button {...rest} className={`${size} ${styles} transition ${className}`} />;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-3xl border border-mist bg-card p-5 ${className}`}>{children}</div>;
}

/** A tinted panel for an extra explanation ("simpler", "deeper", a hint...). */
export function Panel({ title, tone = 'sky', children }: { title: string; tone?: 'sky' | 'glow' | 'leaf' | 'clay' | 'plain'; children: ReactNode }) {
  const tones = {
    sky: 'bg-sky-soft',
    glow: 'bg-glow-soft',
    leaf: 'bg-leaf-soft',
    clay: 'bg-clay-soft',
    plain: 'bg-paper border border-mist',
  }[tone];
  return (
    <div className={`rise-in rounded-2xl p-4 ${tones}`}>
      <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">{title}</div>
      {children}
    </div>
  );
}

/**
 * The "Explain more simply" / "Go deeper" / "Show me another way" buttons,
 * with the panels they open. Every explanation in the app has these.
 */
export function DepthControls({ simpler, deeper, another }: { simpler: string; deeper: string; another?: string }) {
  const defaultDepth = useStore((s) => s.progress.settings.defaultDepth);
  const [open, setOpen] = useState<{ simpler: boolean; deeper: boolean; another: boolean }>({ simpler: defaultDepth === 'simpler', deeper: false, another: false });
  const toggle = (k: keyof typeof open) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const chip = (k: keyof typeof open, label: string) => (
    <button
      key={k}
      onClick={() => toggle(k)}
      aria-expanded={open[k]}
      className={`rounded-full border px-3.5 py-2 text-sm font-medium transition ${open[k] ? 'border-ink bg-ink text-on-ink' : 'border-mist bg-card text-ink'}`}
    >
      {label}
    </button>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {chip('simpler', 'Explain more simply')}
        {chip('deeper', 'Go deeper')}
        {another && chip('another', 'Show me another way')}
      </div>
      {open.simpler && (
        <Panel title="More simply" tone="glow">
          <RichText text={simpler} />
        </Panel>
      )}
      {open.another && another && (
        <Panel title="Another way to see it" tone="leaf">
          <RichText text={another} />
        </Panel>
      )}
      {open.deeper && (
        <Panel title="Going deeper (optional)" tone="sky">
          <RichText text={deeper} />
        </Panel>
      )}
    </div>
  );
}

/** "Still confused": saves a note to the Confusion Notebook. */
export function ConfusedButton({ lessonId, where }: { lessonId: string; where: string }) {
  const update = useStore((s) => s.update);
  const [state, setState] = useState<'closed' | 'open' | 'saved'>('closed');
  const [note, setNote] = useState('');

  if (state === 'saved') return <p className="text-sm text-ink-soft">Saved to your Confusion Notebook (see Settings).</p>;
  if (state === 'closed') {
    return (
      <Button variant="quiet" onClick={() => setState('open')}>
        Still confused?
      </Button>
    );
  }
  return (
    <div className="rise-in space-y-2 rounded-2xl border border-mist bg-paper p-3">
      <label className="block text-sm font-medium" htmlFor="confused-note">
        What doesn't make sense? (A few words is plenty.)
      </label>
      <textarea id="confused-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="w-full rounded-xl border border-mist bg-card p-2 text-sm" />
      <div className="flex gap-2">
        <Button
          variant="secondary"
          className="!px-4 !py-2 text-sm"
          onClick={() => {
            update((p) => ({ ...p, notebook: [...p.notebook, { at: new Date().toISOString(), lessonId, where, note: note.trim() }] }));
            setState('saved');
          }}
        >
          Save to notebook
        </Button>
        <Button variant="quiet" onClick={() => setState('closed')}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
