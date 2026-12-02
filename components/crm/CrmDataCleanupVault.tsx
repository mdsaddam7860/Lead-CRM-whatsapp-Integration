'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Database,
  Trash2,
  Archive,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  RotateCcw,
  Clock,
  Lock,
  Loader2,
  CheckCircle2,
  Flame,
  Check,
  Ban,
  Pause,
} from 'lucide-react';

interface VaultData {
  status: 'ACTIVE' | 'NONE';
  trashedCount: number;
  trashedAt: string | null;
  expiresAt: string | null;
  forcePurgeRequestedAt: string | null;
  forcePurgeDeadline: string | null;
}

interface CleanupData {
  deadLeadsCount: number;
  unassignedCount: number;
  totalActiveLeads: number;
}

export const CrmDataCleanupVault: React.FC = () => {
  const [vault, setVault] = useState<VaultData>({
    status: 'NONE',
    trashedCount: 0,
    trashedAt: null,
    expiresAt: null,
    forcePurgeRequestedAt: null,
    forcePurgeDeadline: null,
  });

  const [cleanup, setCleanup] = useState<CleanupData>({
    deadLeadsCount: 0,
    unassignedCount: 0,
    totalActiveLeads: 0,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Password confirmation modal state
  const [passwordModalAction, setPasswordModalAction] = useState<
    'FACTORY_RESET_TO_VAULT' | 'REQUEST_FORCE_DELETE' | 'EXECUTE_FINAL_PURGE' | null
  >(null);
  const [ownerPassword, setOwnerPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // General Confirmation Popup state for all clean/delete/restore actions
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    subtitle: string;
    description: string;
    affectedCount?: number;
    actionType: string;
    confirmButtonText: string;
    isDestructive?: boolean;
  } | null>(null);

  // Time remaining strings
  const [vaultTimeLeft, setVaultTimeLeft] = useState<string>('');
  const [cooldownTimeLeft, setCooldownTimeLeft] = useState<string>('');
  const isAutoPurgingRef = useRef(false);

  const fetchVaultAndCleanup = useCallback(async () => {
    try {
      const res = await fetch('/api/crm/settings/cleanup');
      const data = await res.json();
      if (data.success) {
        setVault(data.vault);
        setCleanup(data.cleanup);
      }
    } catch (err) {
      console.error('Failed to load cleanup settings:', err);
    }
  }, []);

  useEffect(() => {
    fetchVaultAndCleanup();
  }, [fetchVaultAndCleanup]);

  // Auto Purge handler when timer runs out (00:00:00)
  const handleAutoPurge = useCallback(async () => {
    if (isAutoPurgingRef.current) return;
    isAutoPurgingRef.current = true;
    try {
      const res = await fetch('/api/crm/settings/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'AUTO_PURGE_EXPIRED' }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification('success', data.message || 'Timer expired: Data has been automatically and permanently deleted!');
        await fetchVaultAndCleanup();
      }
    } catch (err: any) {
      console.error('Auto-purge error:', err);
    } finally {
      isAutoPurgingRef.current = false;
    }
  }, [fetchVaultAndCleanup]);

  // Timer loop for 11-Day Vault and Cooldown with automatic deletion trigger
  useEffect(() => {
    const timer = setInterval(() => {
      // 1. Calculate 11-day vault countdown
      if (vault.status === 'ACTIVE' && vault.expiresAt) {
        const diff = new Date(vault.expiresAt).getTime() - Date.now();
        if (diff > 0) {
          const days = Math.floor(diff / (1000 * 60 * 60 * 24));
          const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
          const minutes = Math.floor((diff / (1000 * 60)) % 60);
          const seconds = Math.floor((diff / 1000) % 60);
          setVaultTimeLeft(`${days}d : ${hours}h : ${minutes}m : ${seconds}s`);
        } else {
          setVaultTimeLeft('Expired - Auto-Deleting Data...');
          handleAutoPurge();
        }
      }

      // 2. Calculate cooling off countdown
      if (vault.forcePurgeDeadline) {
        const diff = new Date(vault.forcePurgeDeadline).getTime() - Date.now();
        if (diff > 0) {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff / (1000 * 60)) % 60);
          const seconds = Math.floor((diff / 1000) % 60);
          setCooldownTimeLeft(
            `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
          );
        } else {
          setCooldownTimeLeft('00:00:00 - Auto-Deleting Data...');
          handleAutoPurge();
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [vault.status, vault.expiresAt, vault.forcePurgeDeadline, handleAutoPurge]);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  // Perform generic cleanup action
  const handleAction = async (action: string, password?: string) => {
    setIsLoading(true);
    setNotification(null);
    try {
      const res = await fetch('/api/crm/settings/cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, password }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification('success', data.message);
        setPasswordModalAction(null);
        setOwnerPassword('');
        fetchVaultAndCleanup();
      } else {
        if (password) {
          setPasswordError(data.error || 'Authorization failed');
        } else {
          showNotification('error', data.error || 'Action failed');
        }
      }
    } catch (err: any) {
      showNotification('error', err.message || 'Network error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between shadow-xl transition-all animate-fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
              : 'bg-red-950/80 border-red-500/40 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-400" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-slate-400 hover:text-white text-xs cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ================= SECTION 1: 24-HOUR EMERGENCY COOLING-OFF BANNER ================= */}
      {vault.forcePurgeDeadline && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-red-950/90 via-rose-950/80 to-red-950/90 border-2 border-red-500/60 shadow-2xl shadow-red-950/50 space-y-4 animate-pulse-glow">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-red-400 font-extrabold text-sm uppercase tracking-wider">
                <span className="w-3 h-3 rounded-full bg-red-500 animate-ping"></span>
                <span>🚨 24-Hour Emergency Cooling-Off Window Active</span>
              </div>
              <h3 className="text-xl font-extrabold text-white tracking-tight">
                Permanent Database Destruction In Progress
              </h3>
              <p className="text-xs text-rose-200/80 max-w-xl leading-relaxed">
                A force purge was requested. The system is enforcing an emergency cooling-off delay so anger,
                disputes, or accidental clicks can be reversed. <strong>Your data is still 100% intact!</strong>
              </p>
              <div className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5 pt-1">
                <span>⚡ <strong>Automatic Deletion:</strong> As soon as the timer reaches 00:00:00, data will be permanently deleted automatically without any additional confirmation.</span>
              </div>
            </div>

            {/* Countdown Badge */}
            <div className="p-4 rounded-2xl bg-black/50 border border-red-500/40 text-center shrink-0">
              <span className="text-[10px] font-mono uppercase tracking-wider text-rose-300 block mb-1">
                24h Cooling Timer Remaining
              </span>
              <span className="text-2xl sm:text-3xl font-mono font-extrabold text-white tracking-widest">
                {cooldownTimeLeft || '24:00:00'}
              </span>
            </div>
          </div>

          {/* Action Row */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-red-500/20">
            <button
              onClick={() => {
                setConfirmDialog({
                  isOpen: true,
                  title: 'Cancel Emergency Purge?',
                  subtitle: 'Keep data safely in the 11-day recovery vault',
                  description: 'Are you sure you want to stop permanent deletion? Your data will remain safe and secure in the recovery vault.',
                  actionType: 'CANCEL_FORCE_DELETE',
                  confirmButtonText: 'Yes, Cancel Deletion',
                  isDestructive: false,
                });
              }}
              disabled={isLoading}
              className="py-3 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-xl shadow-emerald-600/30 flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>🛑 CANCEL DELETION & KEEP DATA SAFE IN VAULT</span>
            </button>

            <button
              onClick={() => setPasswordModalAction('EXECUTE_FINAL_PURGE')}
              className="text-xs text-red-400 hover:text-red-300 underline font-semibold transition-colors cursor-pointer"
            >
              Skip Cooling Period & Purge Now (Requires Password)
            </button>
          </div>
        </div>
      )}

      {/* ================= SECTION 2: 11-DAY RECOVERY VAULT (WHEN ACTIVE) ================= */}
      {vault.status === 'ACTIVE' && !vault.forcePurgeDeadline && (
        <div className="glass-panel p-6 rounded-3xl border border-amber-500/40 bg-amber-950/15 shadow-2xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>11-Day Auto-Recovery Vault Protected</span>
              </div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                {vault.trashedCount} Leads In Vault • Screen Is Clean & Fresh
              </h3>
              <p className="text-xs text-slate-300 max-w-xl">
                The entire pipeline is archived in the safety vault. Telecallers currently see 0 leads. You have 11 days
                to restore everything in 1 click before automatic data expiry.
              </p>
            </div>

            {/* Countdown Badge */}
            <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-amber-500/30 text-center shrink-0">
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 block mb-0.5">
                Auto-Wipe Countdown
              </span>
              <span className="text-lg sm:text-xl font-mono font-bold text-white">
                {vaultTimeLeft || '11d : 00h : 00m : 00s'}
              </span>
            </div>
          </div>

          {/* Vault Controls */}
          <div className="pt-2 flex flex-wrap items-center gap-3 border-t border-slate-800">
            <button
              onClick={() => {
                setConfirmDialog({
                  isOpen: true,
                  title: 'Restore All Leads From Vault?',
                  subtitle: `${vault.trashedCount} leads will return to the active calling list`,
                  description: 'Do you want to restore the entire pipeline from the 11-day recovery vault back to the active CRM? All telecallers will be able to see their assigned leads again.',
                  affectedCount: vault.trashedCount,
                  actionType: 'RESTORE_FROM_VAULT',
                  confirmButtonText: 'Yes, Restore All Data',
                  isDestructive: false,
                });
              }}
              disabled={isLoading}
              className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/25 active:scale-95 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>🔄 Restore All Data (1-Click Recovery)</span>
            </button>

            <button
              onClick={() => {
                setPasswordModalAction('REQUEST_FORCE_DELETE');
                setPasswordError(null);
                setOwnerPassword('');
              }}
              disabled={isLoading}
              className="py-2.5 px-4 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-500/30 text-xs font-semibold flex items-center gap-2 active:scale-95 transition-all cursor-pointer"
            >
              <Flame className="w-4 h-4 text-red-400" />
              <span>Force Delete Now (Starts 24-Hour Cooldown)</span>
            </button>
          </div>
        </div>
      )}

      {/* ================= SECTION 3: SELECTIVE CLEANUP & DANGER ZONE ================= */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-5">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-400" />
            Smart Selective Data Cleanup Hub
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Clean unwanted test data, prune dead phone numbers, or clear scraped unassigned pools without losing active clients.
          </p>
        </div>

        {/* Visual 3-Layer Security Pipeline Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/30 to-slate-900 border border-indigo-500/30 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              3-Layer Bulletproof Data Protection System (Pachtawe Se Bachav)
            </span>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Active Security Guard
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-xs shrink-0 border border-amber-500/30">
                1
              </div>
              <div>
                <span className="text-white font-bold block text-xs">11-Day Auto-Recovery Vault</span>
                <span className="text-slate-400 text-[11px]">On reset, all data is preserved for 11 days with 1-click recovery.</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-red-500/20 text-red-300 flex items-center justify-center font-bold text-xs shrink-0 border border-red-500/30">
                2
              </div>
              <div>
                <span className="text-white font-bold block text-xs">24-Hour Cooling Force Lock</span>
                <span className="text-slate-400 text-[11px]">Force delete enforces a 24h countdown timer with instant cancel option.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: Clean Dead Leads */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Ban className="w-4 h-4 text-rose-400" />
                  1. Clean Dead & Invalid Numbers
                </span>
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20">
                  {cleanup.deadLeadsCount} Dead Numbers
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Deletes only leads tagged as <strong>Wrong Number</strong> or <strong>DND Blacklist</strong>. All active and genuine leads remain 100% safe.
              </p>
            </div>
            <button
              onClick={() => {
                setConfirmDialog({
                  isOpen: true,
                  title: 'Delete Dead & Invalid Leads?',
                  subtitle: `${cleanup.deadLeadsCount} invalid or blacklisted numbers will be cleaned`,
                  description: 'Are you sure you want to delete leads marked as Wrong Number or DND? All other fresh and valid leads will remain untouched.',
                  affectedCount: cleanup.deadLeadsCount,
                  actionType: 'CLEAN_DEAD',
                  confirmButtonText: 'Yes, Delete Dead Leads',
                  isDestructive: true,
                });
              }}
              disabled={isLoading || cleanup.deadLeadsCount === 0}
              className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>Clean Dead Leads ({cleanup.deadLeadsCount})</span>
            </button>
          </div>

          {/* Card 2: Reset Unassigned Pool */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 text-indigo-400" />
                  2. Clear Unassigned Leads Pool
                </span>
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                  {cleanup.unassignedCount} Unassigned
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Clears fresh leads scraped from Google Maps that have not yet been assigned to any telecaller. <strong>Staff-assigned leads remain 100% untouched.</strong>
              </p>
            </div>
            <button
              onClick={() => {
                setConfirmDialog({
                  isOpen: true,
                  title: 'Clear Unassigned Leads Pool?',
                  subtitle: `${cleanup.unassignedCount} unassigned leads will be removed from the database`,
                  description: 'Are you sure you want to clear unassigned leads fetched from Google Maps? Note: Assigned leads for team members will not be affected.',
                  affectedCount: cleanup.unassignedCount,
                  actionType: 'RESET_UNASSIGNED',
                  confirmButtonText: 'Yes, Clear Unassigned Pool',
                  isDestructive: true,
                });
              }}
              disabled={isLoading || cleanup.unassignedCount === 0}
              className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
              <span>Clear Unassigned Leads ({cleanup.unassignedCount})</span>
            </button>
          </div>

          {/* Card 3: Cold Archive Inactive */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Archive className="w-4 h-4 text-sky-400" />
                  3. Cold Archive Inactive Leads (&gt;60 Days)
                </span>
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20">
                  &gt;60 Days Inactive
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Archives inactive leads older than 60 days to cold storage instead of deleting, keeping the calling screen clean and fast.
              </p>
            </div>
            <button
              onClick={() => {
                setConfirmDialog({
                  isOpen: true,
                  title: 'Cold Archive Inactive Leads?',
                  subtitle: 'Inactive leads older than 60 days will be moved to the archive',
                  description: 'Do you want to archive leads older than 60 days? They will NOT be deleted; they will simply be hidden from the active calling screen to keep the CRM fast and focused.',
                  actionType: 'ARCHIVE_OLD',
                  confirmButtonText: 'Yes, Move to Cold Archive',
                  isDestructive: false,
                });
              }}
              disabled={isLoading}
              className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Archive className="w-3.5 h-3.5 text-sky-400" />
              <span>Archive Inactive Leads</span>
            </button>
          </div>

          {/* Card 4: Factory Reset to 11-Day Vault (Danger Zone) */}
          <div className="p-4 rounded-2xl bg-red-950/20 border border-red-500/30 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-xs font-bold text-red-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-red-400" />
                  4. Reset Pipeline to 11-Day Vault
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-200 border border-red-500/30">
                  🔒 11d Vault + 24h Force Lock
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Instantly clears the calling pipeline ({cleanup.totalActiveLeads} leads) and protects everything inside the <strong>11-Day Recovery Vault</strong>. Even if a <strong>Force Delete</strong> is initiated, a <strong>24-Hour</strong> emergency cooling timer allows you to cancel at any time!
              </p>
            </div>
            <button
              onClick={() => {
                setPasswordModalAction('FACTORY_RESET_TO_VAULT');
                setPasswordError(null);
                setOwnerPassword('');
              }}
              disabled={isLoading || cleanup.totalActiveLeads === 0}
              className="w-full py-2 px-3 rounded-xl bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold shadow-lg shadow-red-600/20 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Reset Entire CRM (11-Day Vault & 24h Lock)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= PASSWORD CONFIRMATION MODAL ================= */}
      {passwordModalAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-md rounded-3xl border border-red-500/40 shadow-2xl overflow-hidden animate-scale-up">
            <div className="p-5 border-b border-slate-800 bg-red-950/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-red-600/20 text-red-400 border border-red-500/30">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Owner Authorization Required</h3>
                  <p className="text-xs text-red-300/80">Confirm high-security data destruction action</p>
                </div>
              </div>
              <button
                onClick={() => setPasswordModalAction(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAction(passwordModalAction, ownerPassword);
              }}
              className="p-6 space-y-4"
            >
              {passwordError && (
                <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-red-300 text-xs">
                  {passwordError}
                </div>
              )}

              <p className="text-xs text-slate-300 leading-relaxed">
                {passwordModalAction === 'FACTORY_RESET_TO_VAULT' &&
                  'This will immediately clear all active leads from telecallers and store them in the 11-Day Recovery Vault. Enter your Owner password to proceed.'}
                {passwordModalAction === 'REQUEST_FORCE_DELETE' &&
                  'This will initiate the 90-Minute Emergency Cooling-Off Timer. Once the 90 minutes pass without cancellation, all vaulted data will be permanently destroyed.'}
                {passwordModalAction === 'EXECUTE_FINAL_PURGE' &&
                  'WARNING: This will permanently and irreversibly delete all vaulted leads and call records right now without waiting.'}
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Owner Account Password</label>
                <input
                  type="password"
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Enter your login password (e.g. owner123)"
                  required
                  autoFocus
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPasswordModalAction(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !ownerPassword.trim()}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-lg shadow-red-600/30 flex items-center gap-2 active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <span>Authorize & Execute</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= GENERAL CONFIRMATION POPUP MODAL ================= */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-md rounded-3xl border border-slate-700 shadow-2xl overflow-hidden animate-scale-up">
            {/* Header */}
            <div
              className={`p-5 border-b border-slate-800 flex items-center justify-between ${
                confirmDialog.isDestructive ? 'bg-red-950/30' : 'bg-indigo-950/30'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-xl border ${
                    confirmDialog.isDestructive
                      ? 'bg-red-600/20 text-red-400 border-red-500/30'
                      : 'bg-indigo-600/20 text-indigo-400 border-indigo-500/30'
                  }`}
                >
                  {confirmDialog.isDestructive ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : (
                    <ShieldAlert className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">{confirmDialog.title}</h3>
                  <p className="text-xs text-slate-400">{confirmDialog.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => setConfirmDialog(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                {confirmDialog.description}
              </p>

              {confirmDialog.affectedCount !== undefined && confirmDialog.affectedCount > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Total Affected Leads:</span>
                  <span
                    className={`font-mono font-bold ${
                      confirmDialog.isDestructive ? 'text-red-400' : 'text-emerald-400'
                    }`}
                  >
                    {confirmDialog.affectedCount} leads
                  </span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDialog(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    const action = confirmDialog.actionType;
                    setConfirmDialog(null);
                    handleAction(action);
                  }}
                  className={`px-5 py-2.5 rounded-xl text-white font-bold text-xs shadow-lg flex items-center gap-2 active:scale-95 transition-all cursor-pointer ${
                    confirmDialog.isDestructive
                      ? 'bg-red-600 hover:bg-red-500 shadow-red-600/30'
                      : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30'
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <span>{confirmDialog.confirmButtonText}</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
