'use client';

import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className = '',
  showLabel = false,
}) => {
  const [isDark, setIsDark] = useState<boolean>(true);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'light') {
      setIsDark(false);
      document.documentElement.classList.remove('dark');
    } else if (savedTheme === 'dark') {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    } else {
      // Default to dark theme as base
      setIsDark(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  if (!mounted) {
    return (
      <div className={`w-8 h-8 rounded-xl bg-slate-800/60 ${className}`} />
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`relative inline-flex items-center gap-1.5 p-1.5 rounded-xl border transition-all active:scale-95 cursor-pointer ${
        isDark
          ? 'bg-slate-900/90 border-slate-800 text-amber-400 hover:text-amber-300 hover:bg-slate-800'
          : 'bg-white border-slate-200 text-indigo-600 hover:bg-slate-100 shadow-sm'
      } ${className}`}
    >
      <div className="relative flex items-center justify-center w-5 h-5">
        {isDark ? (
          <Moon className="w-4 h-4 transition-transform rotate-0" />
        ) : (
          <Sun className="w-4 h-4 transition-transform rotate-0" />
        )}
      </div>

      {showLabel && (
        <span className="text-xs font-semibold pr-1.5 text-slate-300 dark:text-slate-300">
          {isDark ? 'Dark' : 'Light'}
        </span>
      )}
    </button>
  );
};
