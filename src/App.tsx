import { useEffect, useSyncExternalStore } from 'react';
import { lessons } from './content/load';
import { Home } from './pages/Home';
import { Review } from './pages/Review';
import { Settings } from './pages/Settings';
import { LessonPlayer } from './player/LessonPlayer';
import { useStore } from './state/store';
import { applyTheme } from './ui/theme';

/** The address after the "#" decides which page is showing, so the browser's back button works. */
function usePath(): string {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('hashchange', onChange);
      return () => window.removeEventListener('hashchange', onChange);
    },
    () => window.location.hash.replace(/^#/, '') || '/',
  );
}

function go(path: string) {
  window.location.hash = path;
}

export function App() {
  const ready = useStore((s) => s.ready);
  const path = usePath();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  // Light or dark mode. Waits for saved progress, so a saved choice is never overwritten by the default.
  const theme = useStore((s) => s.progress.settings.theme);
  useEffect(() => (ready ? applyTheme(theme) : undefined), [ready, theme]);

  if (!ready) return null;

  const lessonMatch = /^\/lesson\/(.+)$/.exec(path);
  if (lessonMatch && lessons[lessonMatch[1]]) {
    return <LessonPlayer key={lessonMatch[1]} lessonId={lessonMatch[1]} onExit={() => go('/')} onOpenLesson={(id) => go(`/lesson/${id}`)} />;
  }
  if (path === '/review') return <Review go={go} />;
  if (path === '/settings') return <Settings go={go} />;
  return <Home go={go} />;
}
