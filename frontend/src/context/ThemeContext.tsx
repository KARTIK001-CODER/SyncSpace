import React, { createContext, useState, useEffect, useContext } from 'react';

export type Theme = 'dark' | 'light' | 'cyberpunk';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    return (localStorage.getItem('syncspace-theme') as Theme) || 'dark';
  });

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('syncspace-theme', newTheme);
  };

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark', 'cyberpunk');
    root.classList.add(theme);
    
    // Custom body class updates
    if (theme === 'cyberpunk') {
      root.style.setProperty('--color-dark-bg', '#05050c');
      root.style.setProperty('--color-dark-panel', '#090916');
      root.style.setProperty('--color-dark-border', '#2c1e4a');
      root.style.setProperty('--color-brand-cyan', '#f43f5e'); // neon rose
      root.style.setProperty('--color-brand-purple', '#a855f7'); // neon purple
    } else if (theme === 'light') {
      root.style.setProperty('--color-dark-bg', '#f8fafc');
      root.style.setProperty('--color-dark-panel', '#ffffff');
      root.style.setProperty('--color-dark-border', '#e2e8f0');
      root.style.setProperty('--color-brand-cyan', '#0ea5e9');
      root.style.setProperty('--color-brand-purple', '#6366f1');
    } else {
      // standard dark
      root.style.setProperty('--color-dark-bg', '#090d16');
      root.style.setProperty('--color-dark-panel', '#0f172a');
      root.style.setProperty('--color-dark-border', '#1e293b');
      root.style.setProperty('--color-brand-cyan', '#06b6d4');
      root.style.setProperty('--color-brand-purple', '#8b5cf6');
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};
