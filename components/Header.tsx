'use client';

import React from 'react';
import { Radar, Zap, ShieldCheck, Sparkles, Database, ShieldAlert, PhoneCall, LogIn, LogOut, User } from 'lucide-react';
import { UserSession } from '@/lib/auth';
import { ThemeToggle } from './ThemeToggle';
import { FontSizeController } from './FontSizeController';

interface HeaderProps {
  totalLeads: number;
  isMock: boolean;
  currentView: 'radar' | 'crm';
  onViewChange: (view: 'radar' | 'crm') => void;
  currentUser: UserSession | null;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  totalLeads,
  isMock,
  currentView,
  onViewChange,
  currentUser,
  onOpenLogin,
  onLogout,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 shadow-lg shadow-indigo-500/20">
            <Radar className="w-6 h-6 text-white animate-spin-slow" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                LocalLead<span className="text-indigo-400">Radar</span>
              </h1>
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                v2.5 Pro + CRM
              </span>
            </div>
            <p className="text-xs text-slate-400">
              GMB Scraper, Deep Grid Auditor & Telecalling Lead Engine
            </p>
          </div>
        </div>

        {/* View Switcher Tabs (Radar vs CRM) */}
        <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => onViewChange('radar')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              currentView === 'radar'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Radar className="w-3.5 h-3.5" />
            <span>Lead Radar</span>
          </button>

          <button
            onClick={() => onViewChange('crm')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              currentView === 'crm'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Calling CRM</span>
            {currentUser && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse ml-0.5"></span>
            )}
          </button>
        </div>

        {/* Right Section: Status Indicators & Auth Profile */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Places API status */}
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>API:</span>
            {!isMock ? (
              <span className="font-semibold text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Live Key
              </span>
            ) : (
              <span className="font-semibold text-amber-400 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" /> Demo Mode
              </span>
            )}
          </div>

          {/* Font Size Adjuster for Eye-Care Ergonomics */}
          <FontSizeController />

          {/* Theme Toggle Button */}
          <ThemeToggle />

          {/* User Auth Profile or Login Button */}
          {currentUser ? (
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl p-1 pl-2.5">
              <div className="flex items-center gap-1.5 text-xs">
                <User className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-semibold text-white truncate max-w-[100px]">
                  {currentUser.name}
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono">
                  {currentUser.role}
                </span>
              </div>
              <button
                onClick={onLogout}
                className="p-1 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-all"
                title="Log Out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenLogin}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-md transition-all active:scale-95"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>CRM Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
