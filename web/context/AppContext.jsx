'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useConsent, hasConsent } from '@/lib/consent';

const AppContext = createContext({});

export function AppProvider({ children }) {
  // Saved preferences are only read and written with the visitor's "functional" consent;
  // without it the choices still work for the current visit but are forgotten on reload.
  const { functional } = useConsent();
  // Server render can't read localStorage, so saved prefs load after mount.
  const [loaded, setLoaded] = useState(false);

  /* ── THEME ── */
  const [theme, setTheme] = useState('light');
  useEffect(() => {
    if (!loaded) return;
    document.documentElement.setAttribute('data-theme', theme);
    if (functional) localStorage.setItem('ntcpwc-theme', theme);
  }, [theme, loaded, functional]);
  const toggleTheme = () => setTheme(t => t === 'light' ? 'dark' : 'light');

  /* ── FONT SIZE ── */
  const [fontSize, setFontSize] = useState(16);
  useEffect(() => {
    if (!loaded) return;
    document.documentElement.style.setProperty('--fs-base', fontSize + 'px');
    document.documentElement.style.fontSize = fontSize + 'px';
    if (functional) localStorage.setItem('ntcpwc-fontsize', fontSize);
  }, [fontSize, loaded, functional]);
  const changeFontSize = (delta) => {
    if (delta === 'reset') { setFontSize(16); return; }
    setFontSize(fs => Math.min(Math.max(fs + delta, 12), 24));
  };

  useEffect(() => {
    if (hasConsent('functional')) {
      setTheme(localStorage.getItem('ntcpwc-theme') || 'light');
      setFontSize(parseInt(localStorage.getItem('ntcpwc-fontsize') || '16', 10));
    }
    setLoaded(true);
  }, []);

  return (
    <AppContext.Provider value={{ theme, toggleTheme, fontSize, changeFontSize }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
