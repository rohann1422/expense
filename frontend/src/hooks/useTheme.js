import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setTheme } from '../redux/slices/uiSlice.js';

export function useTheme() {
  const theme = useSelector((s) => s.ui.theme);
  const dispatch = useDispatch();

  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode) => {
      if (mode === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches ? 'dark' : 'light');
      const listener = (e) => apply(e.matches ? 'dark' : 'light');
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    }
    apply(theme);
  }, [theme]);

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    dispatch(setTheme(isDark ? 'light' : 'dark'));
  };

  return {
    theme,
    setTheme: (mode) => dispatch(setTheme(mode)),
    toggleTheme,
  };
}
