'use client';

import { useTheme } from './ThemeProvider';

/**
 * Day sheet / night chart. No `mounted` guard needed: ThemeProvider reads the saved theme
 * through useSyncExternalStore, so the label is the default during hydration and correct after.
 */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'golden-hour-dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}
    >
      {dark ? 'Day' : 'Night'}
    </button>
  );
}
