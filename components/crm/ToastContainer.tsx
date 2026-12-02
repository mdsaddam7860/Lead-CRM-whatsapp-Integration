'use client';

import React, { useEffect, useState } from 'react';
import { toastEmitter, ToastItem } from '@/lib/toast';
import { CheckCircle2, AlertTriangle, Info, X, AlertCircle } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const unsubscribe = toastEmitter.subscribe((toast) => {
      setToasts((prev) => [...prev, toast]);

      const duration = toast.duration || 3500;
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id));
      }, duration);
    });

    return unsubscribe;
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-3 sm:px-0">
      {toasts.map((t) => {
        let borderColor = 'border-slate-700';
        let bgColor = 'bg-slate-900/95';
        let icon = <Info className="w-5 h-5 text-indigo-400 shrink-0" />;
        let textColor = 'text-white';

        if (t.type === 'success') {
          borderColor = 'border-emerald-500/40';
          bgColor = 'bg-slate-900/95 shadow-emerald-500/10';
          icon = <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />;
        } else if (t.type === 'error') {
          borderColor = 'border-red-500/40';
          bgColor = 'bg-slate-900/95 shadow-red-500/10';
          icon = <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />;
        } else if (t.type === 'warning') {
          borderColor = 'border-amber-500/40';
          bgColor = 'bg-slate-900/95 shadow-amber-500/10';
          icon = <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />;
        }

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border ${borderColor} ${bgColor} backdrop-blur-xl shadow-2xl transition-all animate-in slide-in-from-top-3 fade-in duration-200`}
          >
            {icon}
            <div className="flex-1 min-w-0 pr-1">
              {t.title && (
                <h5 className="text-xs font-bold text-white mb-0.5 leading-tight">
                  {t.title}
                </h5>
              )}
              <p className={`text-xs ${textColor} leading-snug break-words font-medium`}>
                {t.message}
              </p>
            </div>
            <button
              onClick={() => removeToast(t.id)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
