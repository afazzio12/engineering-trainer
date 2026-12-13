/**
 * Light and dark mode.
 *
 * The learner's choice is "system" (follow the device), "light" or "dark".
 * Whichever it works out to is written onto the page as data-theme="light" or
 * data-theme="dark", and the colors in index.css follow from that.
 *
 * The choice is also kept in the browser's small local store, so the right
 * colors are in place the instant the page opens (see the script in index.html),
 * before saved progress has finished loading.
 */
export type ThemeChoice = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'trainer-theme';
const BAR_COLOR = { light: '#14213d', dark: '#0f1626' };

const deviceQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

/** Which of the two looks a choice comes out as, right now, on this device. */
export function resolveTheme(choice: ThemeChoice, deviceIsDark: boolean): 'light' | 'dark' {
  if (choice === 'system') return deviceIsDark ? 'dark' : 'light';
  return choice;
}

/** Put a choice into effect. Returns a function that stops following the device. */
export function applyTheme(choice: ThemeChoice): () => void {
  const query = deviceQuery();
  const paint = () => {
    const theme = resolveTheme(choice, query.matches);
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[theme]);
  };
  paint();
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Private browsing can refuse this. The theme still works; it just settles a moment later on the next visit.
  }
  if (choice !== 'system') return () => {};
  // Following the device: switch along with it, for example at sunset.
  query.addEventListener('change', paint);
  return () => query.removeEventListener('change', paint);
}
