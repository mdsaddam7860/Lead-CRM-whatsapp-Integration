'use client';

import React, { useState } from 'react';
import { Database, Download, Loader2, CheckCircle2, ShieldAlert, HardDrive, FileCode } from 'lucide-react';
import { toast } from '@/lib/toast';

interface CrmDatabaseBackupCardProps {
  totalLeadsCount?: number;
}

export const CrmDatabaseBackupCard: React.FC<CrmDatabaseBackupCardProps> = ({ totalLeadsCount = 0 }) => {
  const [isExporting, setIsExporting] = useState(false);

  const handleDownloadBackup = async () => {
    try {
      setIsExporting(true);
      toast.info('Preparing complete database backup (.sql)...', 'Export Started');

      const response = await fetch('/api/crm/database/backup');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to download backup');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const dateStr = new Date().toISOString().slice(0, 10);
      a.download = `lead_radar_full_backup_${dateStr}.sql`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success('Full database backup (.sql) downloaded successfully!', 'Backup Complete');
    } catch (err: any) {
      console.error('Backup error:', err);
      toast.error(err.message || 'Error creating database backup', 'Backup Failed');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="glass-panel p-5 sm:p-6 rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-slate-900/90 via-indigo-950/20 to-slate-900/90 shadow-xl space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 shrink-0 shadow-lg shadow-indigo-500/10">
            <Database className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                Complete Database Backup (.SQL)
              </h3>
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Live Data Safe
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              1-Click download of complete MySQL database dump including all active leads, call disposition logs, employee records, and configuration. Compatible with phpMyAdmin, CloudPanel & command-line import.
            </p>
          </div>
        </div>

        {/* 1-Click Download Button */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleDownloadBackup}
            disabled={isExporting}
            className="w-full sm:w-auto bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold px-5 py-3 rounded-xl shadow-lg shadow-indigo-600/30 text-xs sm:text-sm flex items-center justify-center gap-2.5 active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Exporting SQL Dump...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download Database (.sql)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Feature Badges */}
      <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <FileCode className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>Includes: <strong className="text-slate-300">users, leads, call_logs</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Format: <strong className="text-slate-300">Standard MySQL 8/9 UTF-8 Dump</strong></span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Access: <strong className="text-slate-300">Owner & Manager Only</strong></span>
        </div>
      </div>
    </div>
  );
};
