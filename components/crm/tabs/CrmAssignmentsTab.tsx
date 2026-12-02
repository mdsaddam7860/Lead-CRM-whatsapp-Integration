'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserCheck,
  Phone,
  Search,
  RefreshCw,
  Download,
  AlertCircle,
  Clock,
  Sparkles,
  CheckCircle2,
  PhoneOff,
  Filter,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Check,
  Undo2,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { toast } from '@/lib/toast';
import { validateIndianPhone, getWhatsAppUrl } from '@/lib/whatsapp-pitch';
import { LeadStatusBadge } from '../LeadStatusBadge';

interface CallerDistribution {
  caller_id: number;
  caller_name: string;
  caller_email: string;
  total_assigned: number;
  pending_calls: string | number;
  completed_calls: string | number;
  interested_count: string | number;
  converted_count: string | number;
  callback_count: string | number;
  not_interested_count: string | number;
  wrong_number_count: string | number;
}

interface AssignedLead {
  id: number;
  name: string;
  owner_name?: string | null;
  phone: string;
  city: string;
  sub_area?: string | null;
  category: string;
  website_url?: string | null;
  status: string;
  deal_value: string | number;
  assigned_at: string;
  assigned_to: number;
  caller_name: string;
  caller_email: string;
}

interface CrmAssignmentsTabProps {
  onGoToUnassignedPool: () => void;
  onOpenAssignModal?: (leadIds: number[]) => void;
  callers: any[];
  initialCallerFilter?: string;
}

export const CrmAssignmentsTab: React.FC<CrmAssignmentsTabProps> = ({
  onGoToUnassignedPool,
  onOpenAssignModal,
  callers,
  initialCallerFilter = 'ALL',
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [distributions, setDistributions] = useState<CallerDistribution[]>([]);
  const [assignedLeads, setAssignedLeads] = useState<AssignedLead[]>([]);
  const [totalAssigned, setTotalAssigned] = useState<number>(0);

  // Filters
  const [selectedCallerFilter, setSelectedCallerFilter] = useState<string>(initialCallerFilter);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selected for bulk actions
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);

  // Caller Cards Pagination (4 per row / page)
  const [callerPage, setCallerPage] = useState<number>(1);
  const callersPerPage = 4;
  const totalCallerPages = Math.ceil(distributions.length / callersPerPage) || 1;
  const visibleCallers = distributions.slice((callerPage - 1) * callersPerPage, callerPage * callersPerPage);

  // Assigned Leads Table Pagination
  const [tablePage, setTablePage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const totalTablePages = Math.ceil(assignedLeads.length / pageSize) || 1;
  const paginatedLeads = assignedLeads.slice((tablePage - 1) * pageSize, tablePage * pageSize);

  const fetchAssignments = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCallerFilter !== 'ALL') params.set('callerId', selectedCallerFilter);
      if (selectedStatusFilter !== 'ALL') params.set('status', selectedStatusFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await fetch(`/api/crm/assign?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setDistributions(data.callerDistributions || []);
        setAssignedLeads(data.assignedLeads || []);
        setTotalAssigned(data.totalAssigned || 0);
      } else {
        toast.error(data.error || 'Failed to load assigned leads');
      }
    } catch (err: any) {
      console.error('Fetch assignments error:', err);
      toast.error('Network error loading assignment data');
    } finally {
      setIsLoading(false);
    }
  }, [selectedCallerFilter, selectedStatusFilter, searchQuery]);

  useEffect(() => {
    setTablePage(1);
  }, [selectedCallerFilter, selectedStatusFilter, searchQuery]);

  useEffect(() => {
    if (initialCallerFilter) {
      setSelectedCallerFilter(initialCallerFilter);
    }
  }, [initialCallerFilter]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  const handleDownloadCsv = () => {
    const params = new URLSearchParams();
    if (selectedCallerFilter !== 'ALL') params.set('callerId', selectedCallerFilter);
    if (selectedStatusFilter !== 'ALL') params.set('status', selectedStatusFilter);
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    params.set('format', 'csv');
    window.open(`/api/crm/assign?${params.toString()}`, '_blank');
    toast.success('Assigned Work Report downloading...');
  };

  // Bulk or Single Unassign (Revert back to unassigned fresh pool)
  const handleUnassignLeads = async (leadIds: number[]) => {
    if (leadIds.length === 0) return;
    if (!confirm(`Are you sure you want to unassign ${leadIds.length} lead(s) and move them back to the Fresh Unassigned Pool?`)) {
      return;
    }

    setIsActionLoading(true);
    try {
      const res = await fetch('/api/crm/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadIds, callerId: null }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Leads unassigned and returned to pool');
        // Instantly remove from local list
        setAssignedLeads((prev) => prev.filter((l) => !leadIds.includes(l.id)));
        setSelectedIds([]);
        fetchAssignments();
      } else {
        toast.error(data.error || 'Failed to unassign leads');
      }
    } catch {
      toast.error('Error during unassigning');
    } finally {
      setIsActionLoading(false);
    }
  };

  const toggleSelectLead = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    const pageIds = paginatedLeads.map((l) => l.id);
    const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner & Header */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-slate-950/80 shadow-2xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-xl shadow-indigo-500/20 shrink-0">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">All Assigned Work &amp; Distribution Desk</h3>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {totalAssigned} Leads Assigned
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Review assigned leads, team workload distribution, live calling progress, and allocation status.
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2">

            <button
              onClick={handleDownloadCsv}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-200 font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer"
              title="Download Assigned Leads CSV"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Export Assigned List (CSV)</span>
            </button>

            <button
              onClick={onGoToUnassignedPool}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <AlertCircle className="w-4 h-4" />
              <span>Assign More From Unassigned Pool &rarr;</span>
            </button>
          </div>
        </div>

        {/* Caller Work Distribution Cards */}
        <div className="pt-2">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-400" />
              <span>Telecallers Work Volume &amp; Live Progress</span>
              <span className="text-[10px] text-slate-500 font-mono">({distributions.length} Callers)</span>
            </h4>

            {totalCallerPages > 1 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400 text-[11px] font-mono">
                  Page {callerPage} of {totalCallerPages}
                </span>
                <div className="flex items-center gap-1">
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
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {visibleCallers.map((caller) => {
              const total = Number(caller.total_assigned || 0);
              const completed = Number(caller.completed_calls || 0);
              const pending = Number(caller.pending_calls || 0);
              const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
              const isSelected = selectedCallerFilter === String(caller.caller_id);

              return (
                <div
                  key={caller.caller_id}
                  onClick={() =>
                    setSelectedCallerFilter(isSelected ? 'ALL' : String(caller.caller_id))
                  }
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                    isSelected
                      ? 'bg-indigo-950/40 border-indigo-500 ring-2 ring-indigo-500/30'
                      : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow shrink-0">
                        {caller.caller_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h5 className="font-bold text-white text-xs sm:text-sm flex items-center gap-1.5 truncate">
                          <span className="truncate">{caller.caller_name}</span>
                          {isSelected && (
                            <span className="text-[9px] bg-indigo-500 text-white px-1 py-0.2 rounded font-mono shrink-0">
                              ACTIVE
                            </span>
                          )}
                        </h5>
                        <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                          {caller.caller_email}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-lg sm:text-xl font-mono font-bold text-white block leading-tight">
                        {total}
                      </span>
                      <span className="text-[9px] sm:text-[10px] text-slate-400 uppercase font-semibold block">
                        Assigned
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Calling Progress</span>
                      <span className="font-mono font-bold text-slate-300">
                        {completed} / {total} calls ({percent}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                      <div
                        style={{ width: `${percent}%` }}
                        className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all"
                      />
                    </div>
                  </div>

                  {/* Quick stats pills */}
                  <div className="grid grid-cols-4 gap-1.5 text-center pt-1 border-t border-slate-800/80 text-[10px]">
                    <div className="p-1 rounded bg-slate-950">
                      <span className="font-bold text-amber-400 block">{pending}</span>
                      <span className="text-slate-500">Pending</span>
                    </div>
                    <div className="p-1 rounded bg-slate-950">
                      <span className="font-bold text-purple-300 block">{caller.interested_count}</span>
                      <span className="text-slate-500">Warm</span>
                    </div>
                    <div className="p-1 rounded bg-slate-950">
                      <span className="font-bold text-amber-300 block">{caller.callback_count}</span>
                      <span className="text-slate-500">Callbacks</span>
                    </div>
                    <div className="p-1 rounded bg-slate-950">
                      <span className="font-bold text-emerald-400 block">{caller.converted_count}</span>
                      <span className="text-slate-500">Won</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Assigned Leads Table Controls */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search */}
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search business name, phone, city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Caller Filter */}
          <select
            value={selectedCallerFilter}
            onChange={(e) => setSelectedCallerFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
          >
            <option value="ALL">All Callers ({totalAssigned} Leads)</option>
            {callers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.email})
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatusFilter}
            onChange={(e) => setSelectedStatusFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
          >
            <option value="ALL">All Call Statuses</option>
            <option value="NEW">⚡ Pending Call (Not Dialed Yet)</option>
            <option value="INTERESTED">⭐ Interested</option>
            <option value="CALLBACK">⏰ Callback Scheduled</option>
            <option value="CONVERTED">🎉 Converted / Deals Won</option>
            <option value="CALLED">📞 Contacted / Called</option>
            <option value="NOT_INTERESTED">❌ Not Interested</option>
            <option value="WRONG_NUMBER">🚫 Wrong Number</option>
          </select>
        </div>

        {/* Bulk Action Controls */}
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 shrink-0 animate-fade-in">
            <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950/60 px-2.5 py-1.5 rounded-xl border border-indigo-500/30">
              {selectedIds.length} Selected
            </span>

            {onOpenAssignModal && (
              <button
                onClick={() => onOpenAssignModal(selectedIds)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Reassign to Other Caller</span>
              </button>
            )}

            <button
              onClick={() => handleUnassignLeads(selectedIds)}
              disabled={isActionLoading}
              className="px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600 border border-rose-500/30 text-rose-300 hover:text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Unassign (Move to Pool)</span>
            </button>
          </div>
        )}
      </div>

      {/* Assigned Leads Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th className="p-3.5 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={paginatedLeads.length > 0 && paginatedLeads.every((l) => selectedIds.includes(l.id))}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-0 cursor-pointer"
                  />
                </th>
                <th className="p-3.5">Business / Client Name</th>
                <th className="p-3.5">Phone &amp; WhatsApp</th>
                <th className="p-3.5">City &amp; Category</th>
                <th className="p-3.5">Assigned Caller</th>
                <th className="p-3.5">Calling Status</th>
                <th className="p-3.5">Assigned Date</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-500 mx-auto mb-2" />
                    <span>Loading assigned work records...</span>
                  </td>
                </tr>
              ) : assignedLeads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-400 space-y-3">
                    <UserCheck className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-sm font-semibold text-white">No assigned leads found</p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Go to the Unassigned Fresh Pool to assign leads to your telecallers.
                    </p>
                    <button
                      onClick={onGoToUnassignedPool}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>Go to Unassigned Pool</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ) : (
                paginatedLeads.map((lead) => {
                  const phoneVal = validateIndianPhone(lead.phone);
                  const isChecked = selectedIds.includes(lead.id);

                  return (
                    <tr
                      key={lead.id}
                      className={`hover:bg-slate-900/60 transition-colors ${
                        isChecked ? 'bg-indigo-950/20' : ''
                      }`}
                    >
                      <td className="p-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectLead(lead.id)}
                          className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-0 cursor-pointer"
                        />
                      </td>

                      {/* Business Name */}
                      <td className="p-3.5 font-medium text-white max-w-xs">
                        <div className="space-y-0.5">
                          <p className="font-bold text-white text-xs truncate">{lead.name}</p>
                          {lead.website_url ? (
                            <a
                              href={lead.website_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-indigo-400 hover:underline flex items-center gap-1 truncate"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {lead.website_url.replace(/^https?:\/\//, '').split('/')[0]}
                              </span>
                            </a>
                          ) : (
                            <span className="text-[10px] text-red-400 font-mono">No Website</span>
                          )}
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="p-3.5 font-mono text-slate-300 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <a
                            href={`tel:${phoneVal.cleanNumber || lead.phone}`}
                            className="hover:text-indigo-400 flex items-center gap-1 text-xs"
                          >
                            <Phone className="w-3.5 h-3.5 text-slate-500" />
                            <span>
                              {phoneVal.formattedDisplay !== 'N/A'
                                ? phoneVal.formattedDisplay
                                : lead.phone}
                            </span>
                          </a>

                          {phoneVal.isMobile && (
                            <a
                              href={getWhatsAppUrl(lead as any)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors"
                              title="Chat on WhatsApp"
                            >
                              WA
                            </a>
                          )}
                        </div>
                      </td>

                      {/* City & Category */}
                      <td className="p-3.5 text-slate-400">
                        <p className="text-white text-xs">{lead.city || 'N/A'}</p>
                        <p className="text-[11px] text-slate-500 truncate max-w-[140px]">
                          {lead.category || 'General Business'}
                        </p>
                      </td>

                      {/* Assigned Caller */}
                      <td className="p-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 flex items-center justify-center font-bold text-xs shrink-0">
                            {lead.caller_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-semibold text-white block text-xs">
                              {lead.caller_name}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {lead.caller_email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-3.5 whitespace-nowrap">
                        <LeadStatusBadge status={lead.status} />
                      </td>

                      {/* Assigned Date */}
                      <td className="p-3.5 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                        {lead.assigned_at
                          ? new Date(lead.assigned_at).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })
                          : 'Recent'}
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {onOpenAssignModal && (
                            <button
                              onClick={() => onOpenAssignModal([lead.id])}
                              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-indigo-500 transition-colors text-[11px] cursor-pointer"
                              title="Reassign to another caller"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            onClick={() => handleUnassignLeads([lead.id])}
                            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition-colors text-[11px] cursor-pointer"
                            title="Unassign back to pool"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Showing{' '}
              <strong className="text-white font-mono">
                {assignedLeads.length === 0 ? 0 : (tablePage - 1) * pageSize + 1}
              </strong>{' '}
              to{' '}
              <strong className="text-white font-mono">
                {Math.min(tablePage * pageSize, assignedLeads.length)}
              </strong>{' '}
              of <strong className="text-white font-mono">{assignedLeads.length}</strong> assigned leads
            </span>

            <div className="flex items-center gap-1.5 ml-2">
              <span className="text-slate-500 text-[11px]">Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setTablePage(1);
                }}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          {totalTablePages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                disabled={tablePage <= 1}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors flex items-center gap-1 font-medium text-xs cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              {Array.from({ length: totalTablePages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalTablePages || Math.abs(p - tablePage) <= 1)
                .map((p, idx, arr) => {
                  const prev = arr[idx - 1];
                  const showEllipsis = prev && p - prev > 1;
                  return (
                    <React.Fragment key={p}>
                      {showEllipsis && <span className="px-1 text-slate-600">...</span>}
                      <button
                        type="button"
                        onClick={() => setTablePage(p)}
                        className={`min-w-[28px] h-7 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                          tablePage === p
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                            : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300'
                        }`}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  );
                })}

              <button
                type="button"
                onClick={() => setTablePage((p) => Math.min(totalTablePages, p + 1))}
                disabled={tablePage >= totalTablePages}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-700 transition-colors flex items-center gap-1 font-medium text-xs cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
