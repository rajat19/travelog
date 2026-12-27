'use client';

import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

type Theme = 'golden-hour-light' | 'golden-hour-dark';
const DEFAULT_THEME: Theme = 'golden-hour-light';
const STORAGE_KEY = 'travelog-theme';

// localStorage is read as an external store: the server render and hydration use
// DEFAULT_THEME, and React switches to the saved theme right after without a setState in an
// effect. The <html data-theme> attribute itself is set before first paint by the inline
// script in the root layout, and by setTheme below from then on.
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};
const getSavedTheme = () => (localStorage.getItem(STORAGE_KEY) as Theme | null) || DEFAULT_THEME;
const getServerTheme = () => DEFAULT_THEME;

interface ThemeContextValue {
    theme: Theme;
    toggleTheme: () => void;
    setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const theme = useSyncExternalStore(subscribe, getSavedTheme, getServerTheme);

    const setTheme = (newTheme: Theme) => {
        localStorage.setItem(STORAGE_KEY, newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
        listeners.forEach((listener) => listener());
    };

    const toggleTheme = () => {
        setTheme(theme === 'golden-hour-light' ? 'golden-hour-dark' : 'golden-hour-light');
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>{children}</ThemeContext.Provider>
    );
}

export function useTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
    return ctx;
}
