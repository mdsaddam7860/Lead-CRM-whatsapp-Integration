'use client';

import React, { useState } from 'react';
import { X, AlertTriangle, UserMinus, ShieldAlert, ArrowRight, PauseCircle, Trash2, Loader2, Check } from 'lucide-react';

interface DeleteStaffModalProps {
  isOpen: boolean;
  member: {
    id: number;
    name: string;
    email: string;
    role: string;
    assigned_leads?: number;
    status?: string;
  } | null;
  otherCallers: Array<{ id: number; name: string; role: string }>;
  onClose: () => void;
  onSuccess: () => void;
}

export const DeleteStaffModal: React.FC<DeleteStaffModalProps> = ({
  isOpen,
  member,
  otherCallers,
  onClose,
  onSuccess,
}) => {
  const [reassignOption, setReassignOption] = useState<'UNASSIGNED' | 'TRANSFER'>('UNASSIGNED');
  const [targetCallerId, setTargetCallerId] = useState<string>(
    otherCallers.length > 0 ? String(otherCallers[0].id) : 'UNASSIGNED'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !member) return null;

  const assignedCount = member.assigned_leads || 0;
  const isSuspended = member.status === 'DEACTIVATED';

  // Toggle Deactivate / Activate
  const handleToggleDeactivate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const newStatus = isSuspended ? 'ACTIVE' : 'DEACTIVATED';
      const res = await fetch('/api/crm/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: member.id, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        onSuccess();
        onClose();
      } else {
        setError(data.error || 'Failed to update status');
      }
    } catch (err: any) {
      setError(err.message || 'Error updating employee status');
    } finally {
      setIsLoading(false);
    }
  };

  // Delete & Transfer Leads
  const handleDelete = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const target = reassignOption === 'TRANSFER' ? targetCallerId : 'UNASSIGNED';
      const res = await fetch(`/api/crm/users?id=${member.id}&reassignTo=${target}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        onSuccess();
        onClose();
      } else {
        setError(data.error || 'Failed to remove employee');
      }
    } catch (err: any) {
      setError(err.message || 'Error deleting employee');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-lg rounded-3xl border border-red-500/30 shadow-2xl overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-red-950/30">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-600/20 text-red-400 border border-red-500/30">
              <UserMinus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Remove Staff Member</h3>
              <p className="text-xs text-red-300/80">Manage assigned leads & account access</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-400 animate-ping"></span>
              <span>{error}</span>
            </div>
          )}

          {/* Member Card */}
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-white text-sm">{member.name}</h4>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {member.role}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{member.email}</p>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-400 block">Assigned Leads</span>
              <span className="text-base font-bold text-amber-400 font-mono">{assignedCount} leads</span>
            </div>
          </div>

          {/* Calming Tip: Suspend instead of delete */}
          <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
              <PauseCircle className="w-4 h-4 text-amber-400" />
              <span>Recommended: Suspend Login Access Instead?</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              If this is temporary or due to a recent dispute, you can immediately <strong>Suspend</strong> their account.
              Their password will stop working, but their calling records, history, and active leads will stay safely preserved!
            </p>
            <button
              type="button"
              onClick={handleToggleDeactivate}
              disabled={isLoading}
              className="mt-1 px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              <span>{isSuspended ? 'Re-Activate Staff Member' : 'Suspend / Block Login Now'}</span>
            </button>
          </div>

          {/* Lead Reassignment Selector */}
          {assignedCount > 0 && (
            <div className="space-y-3 pt-1 border-t border-slate-800">
              <label className="text-xs font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>What should happen to {member.name}&apos;s {assignedCount} active leads?</span>
              </label>

              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
                  <input
                    type="radio"
                    name="reassign"
                    checked={reassignOption === 'UNASSIGNED'}
                    onChange={() => setReassignOption('UNASSIGNED')}
                    className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-semibold text-white block">
                      Return to Unassigned Pool (📥 General Company Pool)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Leads will be unallocated so you can distribute them later.
                    </span>
                  </div>
                </label>

                {otherCallers.length > 0 && (
                  <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
                    <input
                      type="radio"
                      name="reassign"
                      checked={reassignOption === 'TRANSFER'}
                      onChange={() => setReassignOption('TRANSFER')}
                      className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 cursor-pointer mt-1"
                    />
                    <div className="flex-1 space-y-2">
                      <span className="text-xs font-semibold text-white block">
                        Transfer all {assignedCount} leads to another active caller:
                      </span>
                      {reassignOption === 'TRANSFER' && (
                        <select
                          value={targetCallerId}
                          onChange={(e) => setTargetCallerId(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {otherCallers.map((c) => (
                            <option key={c.id} value={c.id}>
                              👤 {c.name} ({c.role})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </label>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isLoading}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-lg shadow-red-600/30 flex items-center gap-2 active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  <span>Permanent Delete & Reassign</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
