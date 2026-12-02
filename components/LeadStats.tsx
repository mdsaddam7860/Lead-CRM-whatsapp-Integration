'use client';

import React from 'react';
import { Target, AlertTriangle, Globe, Sparkles, TrendingUp, ShieldAlert } from 'lucide-react';
import { Lead } from '@/lib/types';

interface LeadStatsProps {
  leads: Lead[];
  isLoading?: boolean;
}

export const LeadStats: React.FC<LeadStatsProps> = ({ leads, isLoading }) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="glass-panel p-4 rounded-xl border border-slate-800/80 bg-slate-900/40 flex items-center justify-between animate-pulse"
          >
            <div className="space-y-2">
              <div className="h-3 w-24 bg-slate-800 rounded"></div>
              <div className="h-6 w-16 bg-slate-700 rounded"></div>
              <div className="h-2.5 w-28 bg-slate-800/60 rounded"></div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-slate-800/60"></div>
          </div>
        ))}
      </div>
    );
  }

  const total = leads.length;
  if (total === 0) return null;

  const noWebsiteCount = leads.filter((l) => l.audit.leadType === 'NO_WEBSITE').length;
  const brokenCount = leads.filter((l) => l.audit.leadType === 'BROKEN_WEBSITE').length;
  const expiredCount = leads.filter((l) => l.audit.leadType === 'EXPIRED_DOMAIN').length;
  const poorSeoCount = leads.filter((l) => l.audit.leadType === 'POOR_SEO').length;
  const healthyCount = leads.filter((l) => l.audit.leadType === 'HEALTHY').length;

  const totalOpportunities = noWebsiteCount + brokenCount + expiredCount + poorSeoCount;
  const opportunityRate = total > 0 ? ((totalOpportunities / total) * 100).toFixed(1) : '0';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {/* Total Scraped */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-300 dark:border-slate-800 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Total Scraped Leads</p>
          <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{total}</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold mt-0.5">Deduplicated Profiles</p>
        </div>
        <div className="p-3 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30">
          <Target className="w-5 h-5" />
        </div>
      </div>

      {/* No Website (🔴 Highest) */}
      <div className="glass-panel p-4 rounded-2xl border border-red-300 dark:border-red-900/40 bg-red-50/50 dark:bg-red-950/20 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-sm font-bold text-red-700 dark:text-red-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            No Website Listed
          </p>
          <h3 className="text-3xl font-extrabold text-red-800 dark:text-red-300 mt-1">{noWebsiteCount}</h3>
          <p className="text-xs text-red-700 dark:text-red-400 font-bold mt-0.5">Hot Lead Target (100% Need)</p>
        </div>
        <div className="p-3 rounded-xl bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30">
          <Globe className="w-5 h-5" />
        </div>
      </div>

      {/* Broken / Expired (🟠 High) */}
      <div className="glass-panel p-4 rounded-2xl border border-amber-300 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/20 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-sm font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            Broken / Parked Site
          </p>
          <h3 className="text-3xl font-extrabold text-amber-800 dark:text-amber-300 mt-1">{brokenCount + expiredCount}</h3>
          <p className="text-xs text-amber-700 dark:text-amber-400 font-bold mt-0.5">404s & Expired Domains</p>
        </div>
        <div className="p-3 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
          <ShieldAlert className="w-5 h-5" />
        </div>
      </div>

      {/* Poor SEO (🟡 Medium) */}
      <div className="glass-panel p-4 rounded-2xl border border-yellow-300 dark:border-yellow-900/40 bg-yellow-50/50 dark:bg-yellow-950/20 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-sm font-bold text-yellow-800 dark:text-yellow-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
            Poor SEO (&lt;50/100)
          </p>
          <h3 className="text-3xl font-extrabold text-yellow-900 dark:text-yellow-300 mt-1">{poorSeoCount}</h3>
          <p className="text-xs text-yellow-800 dark:text-yellow-400 font-bold mt-0.5">SEO Redesign Prospects</p>
        </div>
        <div className="p-3 rounded-xl bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border border-yellow-500/30">
          <AlertTriangle className="w-5 h-5" />
        </div>
      </div>

      {/* Agency Opportunity Rate */}
      <div className="glass-panel p-4 rounded-2xl border border-emerald-300 dark:border-emerald-900/40 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">Qualified Lead Rate</p>
          <h3 className="text-3xl font-extrabold text-emerald-800 dark:text-emerald-300 mt-1">{opportunityRate}%</h3>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 font-bold mt-0.5">{totalOpportunities} convertible leads</p>
        </div>
        <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
          <TrendingUp className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
