'use client';

import React, { useState, useEffect } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface FontSizeControllerProps {
  className?: string;
  showLabels?: boolean;
}

const DEFAULT_FONT_SIZE = 15;
const MIN_FONT_SIZE = 13;
const MAX_FONT_SIZE = 18;

export const FontSizeController: React.FC<FontSizeControllerProps> = ({
  className = '',
  showLabels = false,
}) => {
  const [fontSize, setFontSize] = useState<number>(DEFAULT_FONT_SIZE);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem('lead_font_size');
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed >= MIN_FONT_SIZE && parsed <= MAX_FONT_SIZE) {
        setFontSize(parsed);
        document.documentElement.style.fontSize = `${parsed}px`;
      }
    }
  }, []);

  const updateSize = (newSize: number) => {
    const clamped = Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, newSize));
    setFontSize(clamped);
    document.documentElement.style.fontSize = `${clamped}px`;
    localStorage.setItem('lead_font_size', String(clamped));
  };

  const handleDecrease = () => updateSize(fontSize - 1);
  const handleIncrease = () => updateSize(fontSize + 1);
  const handleReset = () => updateSize(DEFAULT_FONT_SIZE);

  if (!mounted) {
    return (
      <div className={`h-8 w-24 rounded-xl bg-slate-800/40 animate-pulse ${className}`} />
    );
  }

  return (
    <div
      className={`inline-flex items-center rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-0.5 shadow-sm text-xs ${className}`}
      title="Adjust Font Size / Zoom (A- Smaller, A+ Larger, Click Center to Reset)"
    >
      {/* Decrease Font Button */}
      <button
        type="button"
        onClick={handleDecrease}
        disabled={fontSize <= MIN_FONT_SIZE}
        title="Decrease Font Size (A-)"
        className="px-2 py-1 rounded-lg font-bold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-95 cursor-pointer flex items-center gap-0.5"
      >
        <span className="text-[13px] font-black">A</span>
        <span className="text-[10px] font-bold text-slate-400">-</span>
      </button>

      {/* Current Size Indicator & Reset Button */}
      <button
        type="button"
        onClick={handleReset}
        title="Reset to Default Size (15px)"
        className="px-1.5 py-0.5 text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 rounded transition-all cursor-pointer"
      >
        {fontSize}px
      </button>

      {/* Increase Font Button */}
      <button
        type="button"
        onClick={handleIncrease}
        disabled={fontSize >= MAX_FONT_SIZE}
        title="Increase Font Size (A+)"
        className="px-2 py-1 rounded-lg font-bold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-95 cursor-pointer flex items-center gap-0.5"
      >
        <span className="text-[14px] font-black">A</span>
        <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">+</span>
      </button>
    </div>
  );
};
