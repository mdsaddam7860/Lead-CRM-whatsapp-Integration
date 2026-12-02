'use client';

import React, { useState, useMemo } from 'react';
import { X, UserCheck, Users, Loader2, Sparkles, Filter, CheckSquare, Square, Check } from 'lucide-react';
import { toast } from '@/lib/toast';

interface AssignLeadsModalProps {
  isOpen?: boolean;
  leadIds: number[];
  allLeads?: any[];
  callers: any[];
  onClose: () => void;
  onSuccess?: () => void;
  onAssignSuccess?: (assignedIds?: number[], callerId?: string) => void;
}

export const AssignLeadsModal: React.FC<AssignLeadsModalProps> = ({
  isOpen = true,
  leadIds,
  allLeads = [],
  callers,
  onClose,
  onSuccess,
  onAssignSuccess,
}) => {
  const [selectedCallerId, setSelectedCallerId] = useState<string>(
    callers.length > 0 ? String(callers[0].id) : ''
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If hand-selected rows exist, default to 'SELECTED', otherwise default to 'DEFECT_FILTER'
  const [assignmentMode, setAssignmentMode] = useState<'DEFECT_FILTER' | 'SELECTED'>(
    leadIds.length > 0 ? 'SELECTED' : 'DEFECT_FILTER'
  );

  // Defect Category Checkboxes (For matching caller expertise) - Default to all types so leads are ready to assign
  const [defectFilters, setDefectFilters] = useState<{
    allTypes: boolean;
    noWebsite: boolean;
    brokenWebsite: boolean;
    poorSeo: boolean;
    healthy: boolean;
  }>({
    allTypes: true,
    noWebsite: true,
    brokenWebsite: true,
    poorSeo: true,
    healthy: true,
  });

  // Quantity limit (e.g. assign top 10, 20, 50, 100, or all)
  const [quantityLimit, setQuantityLimit] = useState<string>('ALL');

  if (!isOpen) return null;

  // Unassigned pool from allLeads
  const unassignedPool = allLeads.length > 0
    ? allLeads.filter((l) => !l.assigned_to)
    : [];

  // Counts of each defect in current leads
  const countTotal = unassignedPool.length;
  const countNoWebsite = unassignedPool.filter((l) => l.lead_type === 'NO_WEBSITE').length;
  const countBroken = unassignedPool.filter(
    (l) => l.lead_type === 'BROKEN_WEBSITE' || l.lead_type === 'EXPIRED_DOMAIN'
  ).length;
  const countPoorSeo = unassignedPool.filter((l) => l.lead_type === 'POOR_SEO').length;
  const countHealthy = unassignedPool.filter(
    (l) => l.lead_type === 'HEALTHY' || !l.lead_type || l.lead_type === 'OTHER'
  ).length;

  const isAllTypesSelected =
    defectFilters.allTypes ||
    (defectFilters.noWebsite &&
      defectFilters.brokenWebsite &&
      defectFilters.poorSeo &&
      defectFilters.healthy);

  const handleToggleAllTypes = () => {
    if (isAllTypesSelected) {
      setDefectFilters({
        allTypes: false,
        noWebsite: false,
        brokenWebsite: false,
        poorSeo: false,
        healthy: false,
      });
    } else {
      setDefectFilters({
        allTypes: true,
        noWebsite: true,
        brokenWebsite: true,
        poorSeo: true,
        healthy: true,
      });
    }
  };

  const handleToggleIndividual = (key: 'noWebsite' | 'brokenWebsite' | 'poorSeo' | 'healthy') => {
    setDefectFilters((prev) => {
      const nextVal = !prev[key];
      const updated = {
        ...prev,
        allTypes: false,
        [key]: nextVal,
      };
      const allFour =
        (key === 'noWebsite' ? nextVal : prev.noWebsite) &&
        (key === 'brokenWebsite' ? nextVal : prev.brokenWebsite) &&
        (key === 'poorSeo' ? nextVal : prev.poorSeo) &&
        (key === 'healthy' ? nextVal : prev.healthy);
      if (allFour) {
        updated.allTypes = true;
      }
      return updated;
    });
  };

  const handleSelectAll = () => {
    setDefectFilters({
      allTypes: true,
      noWebsite: true,
      brokenWebsite: true,
      poorSeo: true,
      healthy: true,
    });
  };

  const handleClearAll = () => {
    setDefectFilters({
      allTypes: false,
      noWebsite: false,
      brokenWebsite: false,
      poorSeo: false,
      healthy: false,
    });
  };

  // Compute lead IDs to assign based on mode & defect checkboxes
  const targetLeadIds = useMemo(() => {
    if (assignmentMode === 'SELECTED' && leadIds.length > 0) {
      return leadIds;
    }

    let matched: any[] = [];
    if (isAllTypesSelected) {
      matched = unassignedPool;
    } else {
      matched = unassignedPool.filter((lead) => {
        const type = lead.lead_type;
        if (defectFilters.noWebsite && type === 'NO_WEBSITE') return true;
        if (
          defectFilters.brokenWebsite &&
          (type === 'BROKEN_WEBSITE' || type === 'EXPIRED_DOMAIN')
        )
          return true;
        if (defectFilters.poorSeo && type === 'POOR_SEO') return true;
        if (
          defectFilters.healthy &&
          (type === 'HEALTHY' || !type || type === 'OTHER')
        )
          return true;
        return false;
      });
    }

    if (quantityLimit !== 'ALL') {
      const limitNum = parseInt(quantityLimit, 10);
      if (!isNaN(limitNum) && limitNum > 0) {
        return matched.slice(0, limitNum).map((l) => l.id);
      }
    }

    return matched.map((l) => l.id);
  }, [assignmentMode, leadIds, unassignedPool, isAllTypesSelected, defectFilters, quantityLimit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (targetLeadIds.length === 0) {
      setError('Please select at least one defect category or lead to assign.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/crm/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadIds: targetLeadIds,
          callerId: selectedCallerId ? parseInt(selectedCallerId, 10) : null,
        }),
      });

      let data: any = null;
      const text = await res.text();
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          res.ok
            ? 'Invalid response from server'
            : `Server Error (${res.status}): Please verify backend status or database connection.`
        );
      }

      if (data && data.success) {
        const callerName = selectedCallerObj ? selectedCallerObj.name : 'Telecaller';
        toast.success(`Successfully assigned ${targetLeadIds.length} lead(s) to ${callerName}!`);
        if (onSuccess) onSuccess();
        if (onAssignSuccess) onAssignSuccess(targetLeadIds, selectedCallerId);
        onClose();
      } else {
        setError(data?.error || `Failed to assign leads (Status: ${res.status})`);
      }
    } catch (err: any) {
      setError(err.message || 'Error assigning leads');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedCallerObj = callers.find((c) => String(c.id) === selectedCallerId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-lg rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Smart Lead Assignment</h3>
              <p className="text-xs text-slate-400">
                Distribute leads by caller expertise (No Website / Broken / SEO)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-red-300 text-xs">
              {error}
            </div>
          )}

          {/* Mode Switcher */}
          {leadIds.length > 0 && (
            <div className="flex items-center gap-2 p-1 bg-slate-900 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setAssignmentMode('DEFECT_FILTER')}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                  assignmentMode === 'DEFECT_FILTER'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🎯 By Defect Type / Expertise
              </button>
              <button
                type="button"
                onClick={() => setAssignmentMode('SELECTED')}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                  assignmentMode === 'SELECTED'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ✓ Table Selected ({leadIds.length})
              </button>
            </div>
          )}

          {/* 1. Defect Category Checkboxes (Caller Expertise) */}
          {assignmentMode === 'DEFECT_FILTER' && (
            <div className="space-y-3 bg-slate-900/70 p-3.5 rounded-xl border border-slate-800">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-purple-400" />
                  <span>Choose Defect Type for Caller&apos;s Skill:</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="text-[11px] text-purple-400 hover:text-purple-300 font-semibold cursor-pointer hover:underline"
                  >
                    Select All
                  </button>
                  <span className="text-slate-600 text-xs">•</span>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="text-[11px] text-slate-400 hover:text-slate-300 font-semibold cursor-pointer hover:underline"
                  >
                    Clear
                  </button>
                  <span className="text-slate-600 text-xs">•</span>
                  <span className="text-[11px] font-mono text-purple-300 font-bold bg-purple-950/60 px-2 py-0.5 rounded-md border border-purple-500/30">
                    {targetLeadIds.length} available
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {/* ⚡ All Types Master Option */}
                <div
                  onClick={handleToggleAllTypes}
                  className={`col-span-1 sm:col-span-2 p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all select-none ${
                    isAllTypesSelected
                      ? 'bg-purple-950/60 border-purple-500 text-purple-100 ring-1 ring-purple-500/50 shadow-md shadow-purple-950/40'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-4 h-4 rounded-md flex items-center justify-center border transition-all ${
                        isAllTypesSelected
                          ? 'bg-purple-600 border-purple-400 text-white'
                          : 'border-slate-600 bg-slate-800'
                      }`}
                    >
                      {isAllTypesSelected && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-xs sm:text-sm">
                          ⚡ All Types / Any Defect ({countTotal})
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
                          ALL LEADS
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Assign leads from all categories combined (No Website + Broken + SEO + Healthy)
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-purple-300 shrink-0">
                    {isAllTypesSelected ? '✓ All Selected' : 'Select All'}
                  </span>
                </div>

                {/* 🔴 No Website */}
                <label
                  onClick={() => handleToggleIndividual('noWebsite')}
                  className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-all select-none ${
                    defectFilters.noWebsite
                      ? 'bg-red-950/40 border-red-500/50 text-red-200 ring-1 ring-red-500/30'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-md flex items-center justify-center border transition-all ${
                      defectFilters.noWebsite
                        ? 'bg-red-600 border-red-400 text-white'
                        : 'border-slate-600 bg-slate-800'
                    }`}
                  >
                    {defectFilters.noWebsite && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
                  <div className="flex-1 leading-tight">
                    <span className="font-bold">No Website ({countNoWebsite})</span>
                    <p className="text-[10px] text-slate-400">Sell new website</p>
                  </div>
                </label>

                {/* 🟠 Broken Site */}
                <label
                  onClick={() => handleToggleIndividual('brokenWebsite')}
                  className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-all select-none ${
                    defectFilters.brokenWebsite
                      ? 'bg-amber-950/40 border-amber-500/50 text-amber-200 ring-1 ring-amber-500/30'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-md flex items-center justify-center border transition-all ${
                      defectFilters.brokenWebsite
                        ? 'bg-amber-600 border-amber-400 text-white'
                        : 'border-slate-600 bg-slate-800'
                    }`}
                  >
                    {defectFilters.brokenWebsite && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                  <div className="flex-1 leading-tight">
                    <span className="font-bold">Broken / 404 ({countBroken})</span>
                    <p className="text-[10px] text-slate-400">Sell website recovery</p>
                  </div>
                </label>

                {/* 🟡 Poor SEO */}
                <label
                  onClick={() => handleToggleIndividual('poorSeo')}
                  className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-all select-none ${
                    defectFilters.poorSeo
                      ? 'bg-yellow-950/40 border-yellow-500/50 text-yellow-200 ring-1 ring-yellow-500/30'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-md flex items-center justify-center border transition-all ${
                      defectFilters.poorSeo
                        ? 'bg-yellow-600 border-yellow-400 text-white'
                        : 'border-slate-600 bg-slate-800'
                    }`}
                  >
                    {defectFilters.poorSeo && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500 shrink-0" />
                  <div className="flex-1 leading-tight">
                    <span className="font-bold">Poor SEO ({countPoorSeo})</span>
                    <p className="text-[10px] text-slate-400">Sell redesign & SEO</p>
                  </div>
                </label>

                {/* 🟢 Healthy */}
                <label
                  onClick={() => handleToggleIndividual('healthy')}
                  className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-all select-none ${
                    defectFilters.healthy
                      ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200 ring-1 ring-emerald-500/30'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-md flex items-center justify-center border transition-all ${
                      defectFilters.healthy
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'border-slate-600 bg-slate-800'
                    }`}
                  >
                    {defectFilters.healthy && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <div className="flex-1 leading-tight">
                    <span className="font-bold">Healthy ({countHealthy})</span>
                    <p className="text-[10px] text-slate-400">Other digital services</p>
                  </div>
                </label>
              </div>

              {/* Quantity Limit per Assignment */}
              <div className="pt-2 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">Assign Quantity:</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {['10', '20', '50', '100', 'ALL'].map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => setQuantityLimit(qty)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        quantityLimit === qty
                          ? 'bg-purple-600 text-white font-bold shadow-md shadow-purple-600/30'
                          : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                      }`}
                    >
                      {qty === 'ALL' ? 'All Matching' : `${qty} Leads`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. Choose Telecaller Dropdown */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 block">
              Assign to Caller / Specialist
            </label>
            <select
              value={selectedCallerId}
              onChange={(e) => setSelectedCallerId(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500 transition-colors"
            >
              <option value="">-- Unassign (Return to Pool) --</option>
              {callers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.role}) • {c.email}
                </option>
              ))}
            </select>
          </div>

          {/* Assignment Preview Banner */}
          <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-500/30 text-xs text-purple-200 space-y-1">
            <div className="flex items-center justify-between font-bold">
              <span>Ready to Assign:</span>
              <span className="text-white bg-purple-600/60 px-2 py-0.5 rounded-md">
                {targetLeadIds.length} Lead(s)
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              Recipient:{' '}
              <strong className="text-amber-300">
                {selectedCallerObj ? selectedCallerObj.name : 'Unassigned Pool'}
              </strong>
            </p>
          </div>

          {/* Footer Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || targetLeadIds.length === 0}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/20 disabled:opacity-40 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Assign to {selectedCallerObj ? selectedCallerObj.name : 'Caller'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
