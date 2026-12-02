'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  PhoneCall,
  MessageSquare,
  Award,
  Download,
  Search,
  X,
  Phone,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  PhoneOff,
  User,
  Loader2,
  RefreshCw,
  ExternalLink,
  Filter,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { toast } from '@/lib/toast';
import { LeadStatusBadge } from './LeadStatusBadge';

export type AnalyticsPeriod = 'today' | 'yesterday' | 'week' | 'month' | 'all';

interface CallerSummary {
  caller_id: number;
  caller_name: string;
  caller_email: string;
  total_calls: number;
  interested_count: number;
  callback_count: number;
  converted_count: number;
  not_interested_count: number;
  wrong_number_count: number;
  called_count: number;
  last_call_at: string | null;
}

interface CallRecord {
  id: number;
  lead_id: number;
  caller_id: number;
  status: string;
  notes: string;
  follow_up_date: string | null;
  created_at: string;
  caller_name: string;
  caller_email: string;
  lead_name: string;
  lead_phone: string;
  lead_city: string;
  lead_category: string;
  deal_value: number;
  lead_website?: string | null;
}

interface OwnerCallingAnalyticsDeskProps {
  isOwnerOrManager: boolean;
  onRefreshParent?: () => void;
}

export const OwnerCallingAnalyticsDesk: React.FC<OwnerCallingAnalyticsDeskProps> = ({
  isOwnerOrManager,
}) => {
  const [period, setPeriod] = useState<AnalyticsPeriod>('today');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [summaries, setSummaries] = useState<CallerSummary[]>([]);
  const [callLogs, setCallLogs] = useState<CallRecord[]>([]);
  const [stats, setStats] = useState({
    totalCalls: 0,
    interestedTotal: 0,
    callbackTotal: 0,
    convertedTotal: 0,
    notInterestedTotal: 0,
  });

  // 4 Cards Per Row / Page
  const [callerPage, setCallerPage] = useState<number>(1);
  const callersPerPage = 4;
  const totalCallerPages = Math.ceil(summaries.length / callersPerPage) || 1;
  const visibleSummaries = summaries.slice((callerPage - 1) * callersPerPage, callerPage * callersPerPage);

  // Modal / Drawer state for inspecting individual caller discussions
  const [selectedCaller, setSelectedCaller] = useState<CallerSummary | null>(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);
  const [inspectorSearch, setInspectorSearch] = useState<string>('');
  const [inspectorStatusFilter, setInspectorStatusFilter] = useState<string>('ALL');

  const fetchAnalytics = useCallback(async (selectedPeriod: AnalyticsPeriod) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/crm/call?period=${selectedPeriod}`);
      const data = await res.json();
      if (data.success) {
        setSummaries(data.callerSummaries || []);
        setCallLogs(data.calls || []);
        setStats(data.stats || {
          totalCalls: 0,
          interestedTotal: 0,
          callbackTotal: 0,
          convertedTotal: 0,
          notInterestedTotal: 0,
        });
      } else {
        toast.error(data.error || 'Failed to fetch call analytics');
      }
    } catch (err: any) {
      console.error('Call analytics error:', err);
      toast.error('Network error loading call analytics');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics(period);
  }, [period, fetchAnalytics]);

  const handlePeriodChange = (newPeriod: AnalyticsPeriod) => {
    setPeriod(newPeriod);
  };

  const handleDownloadEodCsv = () => {
    window.open(`/api/crm/call?period=${period}&format=csv`, '_blank');
    toast.success(`Calling Report (${period.toUpperCase()}) downloading...`);
  };

  const openInspector = (caller: CallerSummary | null) => {
    setSelectedCaller(caller);
    setInspectorSearch('');
    setInspectorStatusFilter('ALL');
    setIsInspectorOpen(true);
  };

  // Filter calls inside the inspector
  const filteredInspectorCalls = callLogs.filter((c) => {
    if (selectedCaller && c.caller_id !== selectedCaller.caller_id) {
      return false;
    }
    if (inspectorStatusFilter !== 'ALL' && c.status !== inspectorStatusFilter) {
      return false;
    }
    if (inspectorSearch.trim()) {
      const q = inspectorSearch.toLowerCase();
      const matchName = (c.lead_name || '').toLowerCase().includes(q);
      const matchPhone = (c.lead_phone || '').includes(q);
      const matchNotes = (c.notes || '').toLowerCase().includes(q);
      const matchCity = (c.lead_city || '').toLowerCase().includes(q);
      return matchName || matchPhone || matchNotes || matchCity;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Header & Date-wise Filter Bar */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-950/80 shadow-2xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <PhoneCall className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  {isOwnerOrManager ? 'Owner Telecalling Analytics Desk' : 'My Telecalling Activity & Notes Desk'}
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Live Performance
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  {isOwnerOrManager
                    ? 'Caller-wise daily calling volume, conversation notes, and sales conversions.'
                    : 'Review outreach history, past conversation notes, and client discussion records.'}
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons: 1-Click EOD Export & Refresh */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchAnalytics(period)}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-indigo-400' : ''}`} />
            </button>

            <button
              onClick={handleDownloadEodCsv}
              className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
              title="Download detailed Excel/CSV with all discussion notes"
            >
              <Download className="w-4 h-4" />
              <span>{isOwnerOrManager ? 'Download EOD Calling Report (CSV)' : 'Download My Calling Report (CSV)'}</span>
            </button>
          </div>
        </div>

        {/* Date Period Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-900/90 border border-slate-800">
            <button
              onClick={() => handlePeriodChange('today')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                period === 'today'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Today</span>
            </button>

            <button
              onClick={() => handlePeriodChange('yesterday')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                period === 'yesterday'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Yesterday</span>
            </button>

            <button
              onClick={() => handlePeriodChange('week')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                period === 'week'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>This Week (7 Days)</span>
            </button>

            <button
              onClick={() => handlePeriodChange('month')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                period === 'month'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>This Month (30 Days)</span>
            </button>

            <button
              onClick={() => handlePeriodChange('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                period === 'all'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>All History</span>
            </button>
          </div>

          {/* Quick View All Recent Discussions Button (Management Only) */}
          {isOwnerOrManager && (
            <button
              onClick={() => openInspector(null)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-700 hover:border-indigo-500/50 text-indigo-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
              <span>View All {callLogs.length} Calls & Notes &rarr;</span>
            </button>
          )}
        </div>

        {/* Selected Period Quick KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
          <div className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Calls</span>
            <span className="text-xl font-bold text-white">{stats.totalCalls}</span>
            <span className="text-[10px] text-slate-500 block">Outreach logged</span>
          </div>

          <div className="p-3 rounded-2xl bg-purple-950/30 border border-purple-800/40 text-center">
            <span className="text-[10px] uppercase font-bold text-purple-300 block">Interested</span>
            <span className="text-xl font-bold text-purple-300">{stats.interestedTotal}</span>
            <span className="text-[10px] text-purple-400/80 block">Warm pipeline</span>
          </div>

          <div className="p-3 rounded-2xl bg-amber-950/30 border border-amber-800/40 text-center">
            <span className="text-[10px] uppercase font-bold text-amber-300 block">Callbacks</span>
            <span className="text-xl font-bold text-amber-300">{stats.callbackTotal}</span>
            <span className="text-[10px] text-amber-400/80 block">Follow-ups set</span>
          </div>

          <div className="p-3 rounded-2xl bg-emerald-950/30 border border-emerald-800/40 text-center">
            <span className="text-[10px] uppercase font-bold text-emerald-300 block">Converted</span>
            <span className="text-xl font-bold text-emerald-300">{stats.convertedTotal}</span>
            <span className="text-[10px] text-emerald-400/80 block">Deals won</span>
          </div>

          <div className="p-3 rounded-2xl bg-red-950/20 border border-red-900/30 text-center col-span-2 sm:col-span-1">
            <span className="text-[10px] uppercase font-bold text-red-400 block">Not Interested</span>
            <span className="text-xl font-bold text-red-300">{stats.notInterestedTotal}</span>
            <span className="text-[10px] text-red-400/70 block">Closed/cold</span>
          </div>
        </div>
      </div>

      {/* 1. Telecallers Activity Breakdown Grid (Only for Owner & Manager) */}
      {isOwnerOrManager && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-indigo-400" />
              <span>Telecallers Activity Breakdown ({summaries.length} Staff Active)</span>
            </h4>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500 hidden sm:inline">
                Click on any caller to see exact client discussion notes
              </span>
              {totalCallerPages > 1 && (
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <span className="font-mono text-[11px]">
                    {callerPage} / {totalCallerPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCallerPage((p) => Math.max(1, p - 1))}
                    disabled={callerPage === 1}
                    className="p-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Previous Callers"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCallerPage((p) => Math.min(totalCallerPages, p + 1))}
                    disabled={callerPage === totalCallerPages}
                    className="p-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Next Callers"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className="glass-panel p-12 rounded-3xl border border-slate-800 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
              <p className="text-xs text-slate-400">Loading period call history and notes...</p>
            </div>
          ) : summaries.length === 0 ? (
            <div className="glass-panel p-8 rounded-3xl border border-slate-800 text-center space-y-2">
              <PhoneCall className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-white">No calls logged for this period yet</p>
              <p className="text-xs text-slate-400">
                When telecallers call clients and submit status, their detailed cards and notes will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {visibleSummaries.map((caller) => {
                const hasCalls = caller.total_calls > 0;
                return (
                  <div
                    key={caller.caller_id}
                    className="glass-panel p-4 rounded-2xl sm:rounded-3xl border border-slate-800 hover:border-indigo-500/50 transition-all space-y-3.5 group bg-slate-900/60"
                  >
                    {/* Caller Profile Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform shrink-0">
                          {caller.caller_name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-white text-xs sm:text-sm group-hover:text-indigo-300 transition-colors truncate">
                            {caller.caller_name}
                          </h4>
                          <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                            {caller.caller_email}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-lg sm:text-xl font-mono font-bold text-white block leading-tight">
                          {caller.total_calls}
                        </span>
                        <span className="text-[9px] sm:text-[10px] text-slate-400 uppercase font-semibold block">
                          Calls {period === 'today' ? 'Today' : period}
                        </span>
                      </div>
                    </div>

                    {/* Outcome Breakdown Pills */}
                    <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-800/80">
                      <div className="p-2 rounded-xl bg-purple-950/30 border border-purple-900/30">
                        <span className="text-xs font-bold text-purple-300 block">
                          {caller.interested_count}
                        </span>
                        <span className="text-[10px] text-purple-400">Interested</span>
                      </div>

                      <div className="p-2 rounded-xl bg-amber-950/30 border border-amber-900/30">
                        <span className="text-xs font-bold text-amber-300 block">
                          {caller.callback_count}
                        </span>
                        <span className="text-[10px] text-amber-400">Callbacks</span>
                      </div>

                      <div className="p-2 rounded-xl bg-emerald-950/30 border border-emerald-900/30">
                        <span className="text-xs font-bold text-emerald-300 block">
                          {caller.converted_count}
                        </span>
                        <span className="text-[10px] text-emerald-400">Converted</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span>
                        Not Interested: <strong className="text-red-400">{caller.not_interested_count}</strong>
                      </span>
                      <span>
                        Wrong No: <strong className="text-slate-300">{caller.wrong_number_count}</strong>
                      </span>
                    </div>

                    {/* Action: Open Discussion Notes Inspector */}
                    <button
                      onClick={() => openInspector(caller)}
                      className="w-full py-2.5 px-3 rounded-2xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 hover:border-transparent font-semibold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>View Discussion Notes ({caller.total_calls} Calls) &rarr;</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. Direct Inline Call History & Discussion Notes (Only for Caller!) */}
      {!isOwnerOrManager && (
        <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-indigo-400" />
                <span>Client Discussion Notes & Calling History</span>
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {period === 'today' ? 'Today' : period === 'yesterday' ? 'Yesterday' : period === 'week' ? 'This Week' : period === 'month' ? 'This Month' : 'All Calls'}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                &ldquo;Client Feedback & Notes&rdquo; — Review previous client interactions, discussion outcomes, and next action steps.
              </p>
            </div>

            {/* Total calls in period */}
            <span className="text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 self-start sm:self-auto">
              Total {filteredInspectorCalls.length} Calls in {period}
            </span>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search client name, phone number, or notes..."
                value={inspectorSearch}
                onChange={(e) => setInspectorSearch(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {[
                { id: 'ALL', label: 'All Calls' },
                { id: 'INTERESTED', label: '⭐ Interested' },
                { id: 'CALLBACK', label: '⏰ Callback' },
                { id: 'CONVERTED', label: '🎉 Converted' },
                { id: 'CALLED', label: '📞 Dialed' },
                { id: 'NOT_INTERESTED', label: '❌ Not Interested' },
                { id: 'WRONG_NUMBER', label: '🚫 Wrong No' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setInspectorStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    inspectorStatusFilter === st.id
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Call Logs Cards List */}
          {isLoading ? (
            <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
              <p className="text-xs">Loading calls and discussion notes...</p>
            </div>
          ) : filteredInspectorCalls.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2 border border-slate-800/80 rounded-2xl bg-slate-900/40">
              <PhoneOff className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-white">No calls found for this filter or timeframe</p>
              <p className="text-xs text-slate-400">
                Try switching the date period (e.g. Today, Yesterday, All Time) or clear the search query.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredInspectorCalls.map((call) => (
                <div
                  key={call.id}
                  className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all space-y-3 shadow-md"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-white text-sm sm:text-base">
                          {call.lead_name || 'Business Client'}
                        </h4>
                        <LeadStatusBadge status={call.status} />
                        {call.deal_value > 0 && (
                          <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                            💰 ₹{call.deal_value.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-1 font-mono">
                        <a
                          href={`tel:${call.lead_phone}`}
                          className="hover:text-indigo-400 flex items-center gap-1 text-slate-300 font-semibold"
                        >
                          <Phone className="w-3.5 h-3.5 text-indigo-400" />
                          <span>{call.lead_phone}</span>
                        </a>
                        {call.lead_city && <span>• 📍 {call.lead_city}</span>}
                        {call.lead_category && <span>• {call.lead_category}</span>}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono text-slate-400 block">
                        {new Date(call.created_at).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Follow-up date if callback */}
                  {call.follow_up_date && (
                    <div className="text-xs font-medium text-amber-300 bg-amber-950/30 border border-amber-500/30 px-3 py-1.5 rounded-xl flex items-center gap-2 w-fit">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Scheduled Callback: {new Date(call.follow_up_date).toLocaleDateString('en-IN')}</span>
                    </div>
                  )}

                  {/* DISCUSSION NOTES */}
                  <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Client Discussion Notes:</span>
                    </span>
                    <p className="text-xs text-slate-200 leading-relaxed font-sans pl-5 border-l-2 border-indigo-500/40 italic">
                      {call.notes && call.notes.trim() ? call.notes : 'No discussion notes logged.'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== CALL & DISCUSSION INSPECTOR MODAL (FOR OWNER & MANAGER) ===================== */}
      {isOwnerOrManager && isInspectorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-4xl max-h-[90vh] rounded-3xl border border-slate-700 bg-slate-950 shadow-2xl flex flex-col overflow-hidden animate-scale-in">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0 bg-slate-900/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    {isOwnerOrManager
                      ? (selectedCaller
                          ? `${selectedCaller.caller_name}'s Call History & Notes`
                          : 'All Telecallers Discussion Notes')
                      : 'My Call History & Discussion Notes'}
                    <span className="text-xs font-mono font-normal px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      {period.toUpperCase()}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Exact client objections, interest level &amp; discussion details
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsInspectorOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter & Search Bar inside modal */}
            <div className="p-4 border-b border-slate-800 bg-slate-900/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search client name, phone, discussion note content..."
                  value={inspectorSearch}
                  onChange={(e) => setInspectorSearch(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {['ALL', 'INTERESTED', 'CALLBACK', 'CONVERTED', 'NOT_INTERESTED', 'WRONG_NUMBER'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setInspectorStatusFilter(st)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      inspectorStatusFilter === st
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {st === 'ALL' ? 'All Status' : st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Call Logs List Scroll Area */}
            <div className="p-5 overflow-y-auto space-y-3.5 flex-1">
              {filteredInspectorCalls.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <PhoneOff className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-sm font-semibold text-white">No call logs match this filter</p>
                  <p className="text-xs text-slate-400">
                    Try clearing the search query or selecting a different status filter.
                  </p>
                </div>
              ) : (
                filteredInspectorCalls.map((call) => (
                  <div
                    key={call.id}
                    className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-white text-sm">{call.lead_name || 'Business Client'}</h4>
                          <LeadStatusBadge status={call.status} />
                          {call.deal_value > 0 && (
                            <span className="text-[11px] font-mono font-bold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                              ₹{call.deal_value.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-1 font-mono">
                          <a
                            href={`tel:${call.lead_phone}`}
                            className="hover:text-indigo-400 flex items-center gap-1"
                          >
                            <Phone className="w-3.5 h-3.5 text-indigo-400" />
                            <span>{call.lead_phone}</span>
                          </a>
                          {call.lead_city && <span>• {call.lead_city}</span>}
                          {call.lead_category && <span>• {call.lead_category}</span>}
                        </div>
                      </div>

                      {/* Caller Tag & Timestamp */}
                      <div className="text-right shrink-0">
                        <span className="text-xs font-semibold text-indigo-300 block">
                          Caller: {call.caller_name}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {new Date(call.created_at).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Follow-up date if callback */}
                    {call.follow_up_date && (
                      <div className="text-xs font-medium text-amber-300 bg-amber-950/30 border border-amber-500/30 px-3 py-1.5 rounded-xl flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Scheduled Callback: {new Date(call.follow_up_date).toLocaleDateString('en-IN')}</span>
                      </div>
                    )}

                    {/* DISCUSSION NOTES (CLIENT NE KYA KAHA) */}
                    <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-400">
                        <MessageSquare className="w-3 h-3" />
                        <span>Client Discussion Notes:</span>
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed italic whitespace-pre-wrap font-sans">
                        {call.notes && call.notes.trim() ? (
                          `“${call.notes.trim()}”`
                        ) : (
                          <span className="text-slate-500 not-italic">No discussion notes entered during call submission.</span>
                        )}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer with quick export */}
            <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs text-slate-400">
                Showing {filteredInspectorCalls.length} of {callLogs.length} logged calls
              </span>
              <button
                onClick={handleDownloadEodCsv}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export This Call Log (CSV)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
