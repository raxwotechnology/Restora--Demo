import React, { createContext, useContext, useEffect, useLayoutEffect, useState, useCallback } from 'react';
import { Chart as ChartJS } from 'chart.js';
import axios from 'axios';
import API_BASE_URL from '../api';
import { DEFAULT_PALETTE, normalizePalette, validColor, paletteTokens, mixColor } from '../utils/palette';
export { DEFAULT_PALETTE } from '../utils/palette';
export const DEFAULT_ACCENT = DEFAULT_PALETTE.accentColor;
export const validAccent = validColor;
const STORAGE_KEY = 'restora-theme';
const ThemeContext = createContext({ theme: 'light', ...DEFAULT_PALETTE });
const readTheme = () => {
  try { const saved = localStorage.getItem(STORAGE_KEY); if (['light', 'dark'].includes(saved)) return saved; } catch {}
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};
const readPalette = () => {
  try { return normalizePalette(JSON.parse(localStorage.getItem('restora-palette')) || { accentColor: localStorage.getItem('restora-accent') }); } catch { return DEFAULT_PALETTE; }
};
export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(readTheme);
  const [palette, setPaletteState] = useState(readPalette);
  const setPalette = useCallback(value => {
    const next = normalizePalette(value); setPaletteState(next);
    try { localStorage.setItem('restora-palette', JSON.stringify(next)); localStorage.setItem('restora-accent', next.accentColor); } catch {}
  }, []);
  const setAccentColor = useCallback(color => { if (validColor(color)) setPalette({ ...palette, accentColor: color }); }, [palette, setPalette]);
  useEffect(() => {
    let active = true; let sequence = 0;
    const refresh = async () => {
      const request = ++sequence;
      try { const { data } = await axios.get(`${API_BASE_URL}/api/auth/settings/restaurant`); if (active && request === sequence) setPalette(data); } catch {}
    };
    const sync = event => { if (event.key === 'restora-palette') setPaletteState(readPalette()); };
    refresh(); window.addEventListener('restaurantSettingsUpdated', refresh); window.addEventListener('focus', refresh); window.addEventListener('storage', sync);
    return () => { active = false; window.removeEventListener('restaurantSettingsUpdated', refresh); window.removeEventListener('focus', refresh); window.removeEventListener('storage', sync); };
  }, [setPalette]);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme); root.setAttribute('data-bs-theme', theme); root.style.colorScheme = theme;
    Object.entries(paletteTokens(palette, theme)).forEach(([name, value]) => root.style.setProperty(`--${name}`, value));
    const styles = getComputedStyle(root);
    ChartJS.defaults.color = styles.getPropertyValue('--text-secondary').trim() || '#475569';
    ChartJS.defaults.borderColor = styles.getPropertyValue('--border-light').trim() || '#e2e8f0';
    ChartJS.defaults.font.family = 'Poppins, sans-serif';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0f172a' : palette.accentColor);
  }, [theme, palette]);
  const setTheme = useCallback(next => { setThemeState(next); try { localStorage.setItem(STORAGE_KEY, next); } catch {} }, []);
  const toggleTheme = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme]);
  const chartColors = [palette.accentColor, palette.secondaryColor, palette.tertiaryColor, mixColor(palette.secondaryColor, 255, .38), mixColor(palette.accentColor, theme === 'dark' ? 255 : 0, .3), mixColor(palette.tertiaryColor, theme === 'dark' ? 255 : 0, .3)];
  return <ThemeContext.Provider value={{ theme, toggleTheme, setTheme, ...palette, primaryColor: palette.accentColor, setAccentColor, setPalette, chartColors }}>{children}</ThemeContext.Provider>;
};
export const useTheme = () => useContext(ThemeContext);
export default ThemeContext;
