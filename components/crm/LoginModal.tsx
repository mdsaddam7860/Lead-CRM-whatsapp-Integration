'use client';

import React, { useState } from 'react';
import { X, Lock, Mail, ShieldCheck, UserCheck, PhoneCall, Loader2, Sparkles } from 'lucide-react';
import { UserSession } from '@/lib/auth';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserSession) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        onLoginSuccess(data.user);
        onClose();
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const quickFill = (quickEmail: string, quickPass: string) => {
    setEmail(quickEmail);
    setPassword(quickPass);
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-md rounded-2xl border border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">CRM & Calling Login</h3>
              <p className="text-xs text-slate-400">Select role or enter your credentials</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Demo Login Chips */}
        <div className="p-5 bg-slate-900/40 border-b border-slate-800/80 space-y-2.5">
          <p className="text-[11px] font-semibold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> 1-Click Quick Demo Logins:
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => quickFill('owner@radar.com', 'owner123')}
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-indigo-600/20 border border-slate-700/80 text-left transition-all group"
            >
              <div className="text-xs font-bold text-white flex items-center gap-1.5 group-hover:text-indigo-300">
                <span>👑 Owner</span>
              </div>
              <p className="text-[10px] text-slate-400">Full control & analytics</p>
            </button>

            <button
              type="button"
              onClick={() => quickFill('manager@radar.com', 'manager123')}
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-purple-600/20 border border-slate-700/80 text-left transition-all group"
            >
              <div className="text-xs font-bold text-white flex items-center gap-1.5 group-hover:text-purple-300">
                <span>👔 Manager</span>
              </div>
              <p className="text-[10px] text-slate-400">Assign leads & monitor</p>
            </button>

            <button
              type="button"
              onClick={() => quickFill('caller1@radar.com', 'caller123')}
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-emerald-600/20 border border-slate-700/80 text-left transition-all group"
            >
              <div className="text-xs font-bold text-white flex items-center gap-1.5 group-hover:text-emerald-300">
                <span>📞 Caller Priya</span>
              </div>
              <p className="text-[10px] text-slate-400">Calling agent 1</p>
            </button>

            <button
              type="button"
              onClick={() => quickFill('caller2@radar.com', 'caller123')}
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-emerald-600/20 border border-slate-700/80 text-left transition-all group"
            >
              <div className="text-xs font-bold text-white flex items-center gap-1.5 group-hover:text-emerald-300">
                <span>📞 Caller Rahul</span>
              </div>
              <p className="text-[10px] text-slate-400">Calling agent 2</p>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-indigo-400" /> Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. owner@radar.com"
              required
              className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-indigo-400" /> Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold rounded-xl py-2.5 text-xs shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Authenticating...</span>
              </>
            ) : (
              <span>Sign In to CRM</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
