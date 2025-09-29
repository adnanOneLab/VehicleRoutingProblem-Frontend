import { useEffect } from 'react';

export const useThemeFavicon = () => {
  useEffect(() => {
    const updateFavicon = (isDark) => {
      const favicon = document.querySelector("link[rel='icon']");
      if (favicon) {
        favicon.href = isDark ? '/logo-white.png' : '/logo-blue.png';
      }
    };

    // Check initial theme
    const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    updateFavicon(darkModeQuery.matches);

    // Listen for theme changes
    const handleChange = (e) => updateFavicon(e.matches);
    darkModeQuery.addEventListener('change', handleChange);

    return () => darkModeQuery.removeEventListener('change', handleChange);
  }, []);
};