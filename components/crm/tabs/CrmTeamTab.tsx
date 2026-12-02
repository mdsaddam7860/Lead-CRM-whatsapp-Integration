'use client';

import React from 'react';
import {
  UserCog,
  UserPlus,
  RotateCw,
  Trash2,
  Pencil,
  Phone,
  Target,
  Award,
  Users,
  Briefcase,
  TrendingUp,
  Crown,
  Layers,
  ChevronRight,
} from 'lucide-react';

interface TeamMember {
  id: number;
  name: string;
  email: string;
  role: 'OWNER' | 'MANAGER' | 'CALLER';
  status: 'ACTIVE' | 'INACTIVE';
  plain_password?: string;
  avatar_url?: string | null;
  monthly_salary?: number;
  target_multiplier?: number;
  monthly_revenue_target?: number;
  daily_call_target?: number;
  assigned_leads?: number;
  total_calls?: number;
  today_calls?: number;
  converted_leads?: number;
  month_revenue?: number;
}

interface CrmTeamTabProps {
  teamMembers: TeamMember[];
  isOwner: boolean;
  onAddStaff: () => void;
  onEditStaff: (member: TeamMember) => void;
  onRefreshTeam: () => void;
  onToggleStatus: (userId: number, currentStatus: string) => void;
  onViewQueue: (userId: number) => void;
  onDeleteStaff: (member: TeamMember) => void;
  visiblePasswords?: { [key: number]: boolean };
  onTogglePasswordVisibility?: (userId: number) => void;
  onCopy?: (text: string, identifier: string) => void;
  copiedField?: string | null;
}

export const CrmTeamTab: React.FC<CrmTeamTabProps> = ({
  teamMembers,
  isOwner,
  onAddStaff,
  onEditStaff,
  onRefreshTeam,
  onToggleStatus,
  onViewQueue,
  onDeleteStaff,
}) => {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="glass-panel p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-xl space-y-5">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <UserCog className="w-5 h-5 text-indigo-400" />
              Staff Directory & Performance Oversight
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Manage telecallers, assign roles, track daily calls, salary targets, and deal conversions.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {isOwner && (
              <button
                type="button"
                onClick={onAddStaff}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-xs text-white font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-600/30 transition-all active:scale-95 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add New Employee</span>
              </button>
            )}
            <button
              type="button"
              onClick={onRefreshTeam}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <RotateCw className="w-3.5 h-3.5 text-slate-400" />
              <span>Refresh Team</span>
            </button>
          </div>
        </div>

        {/* Polished Data Table with exact 7 columns */}
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/40 shadow-inner">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900/90 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="p-4 min-w-[200px]">Staff Member</th>
                <th className="p-4 w-32 min-w-[120px]">Job Role</th>
                <th className="p-4 min-w-[180px]">Target & Salary</th>
                <th className="p-4 w-28 text-center">Status</th>
                <th className="p-4 w-32 text-center">A Leads</th>
                <th className="p-4 min-w-[150px]">Calls Made</th>
                <th className="p-4 min-w-[160px]">Converted Deals</th>
                <th className="p-4 min-w-[150px] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {teamMembers.map((member) => {
                const callPercent = member.daily_call_target
                  ? Math.min(100, Math.round(((member.today_calls || 0) / member.daily_call_target) * 100))
                  : 0;
                const revenuePercent = member.monthly_revenue_target
                  ? Math.min(100, Math.round(((Number(member.month_revenue) || 0) / Number(member.monthly_revenue_target)) * 100))
                  : 0;

                return (
                  <tr key={member.id} className="hover:bg-slate-900/60 transition-colors">
                    {/* 1. Staff Member */}
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-indigo-500/20 to-purple-500/20 text-indigo-300 font-bold flex items-center justify-center border border-indigo-500/30 text-sm shrink-0 shadow-sm">
                          {member.avatar_url ? (
                            <img src={member.avatar_url} alt={member.name} className="w-full h-full object-cover" />
                          ) : (
                            member.name.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-white text-[13px]">{member.name}</div>
                          <div className="text-[10px] text-slate-500 font-mono">ID #{member.id}</div>
                        </div>
                      </div>
                    </td>

                    {/* 2. Job Role */}
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${
                          member.role === 'OWNER'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            : member.role === 'MANAGER'
                            ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                            : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                        }`}
                      >
                        {member.role === 'OWNER' && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                        {member.role === 'MANAGER' && <Briefcase className="w-3.5 h-3.5 text-purple-400" />}
                        {member.role === 'CALLER' && <Phone className="w-3.5 h-3.5 text-indigo-400" />}
                        <span>{member.role}</span>
                      </span>
                    </td>

                    {/* 2. Target & Salary */}
                    <td className="p-4">
                      {member.role === 'CALLER' ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-amber-300 font-mono text-xs bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/25">
                              ₹{(Number(member.monthly_revenue_target) || 0).toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] font-bold text-purple-300 bg-purple-500/15 px-1.5 py-0.5 rounded-md border border-purple-500/25">
                              {member.target_multiplier || 5}x
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                            <span>Sal: ₹{(Number(member.monthly_salary) || 0).toLocaleString('en-IN')}</span>
                            
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                          <Crown className="w-3 h-3 text-amber-400" />
                          <span>Management</span>
                        </span>
                      )}
                    </td>

                    {/* 3. Status */}
                    <td className="p-4 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          isOwner &&
                          member.role !== 'OWNER' &&
                          onToggleStatus(member.id, member.status)
                        }
                        title={
                          isOwner && member.role !== 'OWNER'
                            ? 'Click to Suspend or Re-activate account'
                            : undefined
                        }
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border transition-all ${
                          member.status === 'ACTIVE'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
                        } ${
                          isOwner && member.role !== 'OWNER'
                            ? 'cursor-pointer active:scale-95 shadow-sm'
                            : 'cursor-default'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            member.status === 'ACTIVE' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                          }`}
                        />
                        <span>{member.status === 'ACTIVE' ? 'ACTIVE' : 'SUSPENDED'}</span>
                      </button>
                    </td>

                    {/* 4. Assigned Leads */}
                    <td className="p-4 text-center">
                      {member.assigned_leads && member.assigned_leads > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-mono font-bold text-xs shadow-inner">
                          <Layers className="w-3 h-3 text-indigo-400" />
                          <span>{member.assigned_leads} leads</span>
                        </span>
                      ) : (
                        <span className="text-slate-500 font-mono text-xs">0 leads</span>
                      )}
                    </td>

                    {/* 5. Calls Made */}
                    <td className="p-4">
                      {member.role === 'CALLER' ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="font-bold text-sky-300">{member.today_calls || 0}</span>
                            <span className="text-[10px] text-slate-400">/ {member.daily_call_target || 50} today</span>
                          </div>
                          <div className="w-full max-w-[130px] h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                            <div
                              className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 rounded-full transition-all"
                              style={{ width: `${callPercent}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono text-sky-300 text-xs font-semibold">
                          {member.total_calls || 0} calls
                        </span>
                      )}
                    </td>

                    {/* 6. Converted Deals */}
                    <td className="p-4">
                      {member.role === 'CALLER' ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold font-mono text-xs">
                              <Award className="w-3 h-3 text-emerald-400" />
                              <span>{member.converted_leads || 0} won</span>
                            </span>
                            <span className="text-[11px] text-emerald-300 font-bold font-mono">
                              ₹{(Number(member.month_revenue) || 0).toLocaleString('en-IN')}
                            </span>
                          </div>
                          {Number(member.monthly_revenue_target) > 0 && (
                            <div className="w-full max-w-[130px] h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                              <div
                                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all"
                                style={{ width: `${revenuePercent}%` }}
                              />
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="font-mono text-emerald-400 font-bold text-xs">
                          {member.converted_leads || 0} deals
                        </span>
                      )}
                    </td>

                    {/* 7. Actions */}
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {member.role === 'CALLER' && (
                          <button
                            type="button"
                            onClick={() => onViewQueue(member.id)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs border border-slate-700 font-semibold transition-all hover:border-slate-600 flex items-center gap-1 cursor-pointer shadow-sm active:scale-95"
                          >
                            <span>View Queue</span>
                            <ChevronRight className="w-3 h-3 text-slate-400" />
                          </button>
                        )}
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => onEditStaff(member)}
                            title="Edit Staff Member Details"
                            className="p-1.5 rounded-xl bg-indigo-950/40 hover:bg-indigo-900/60 text-indigo-400 border border-indigo-800/40 hover:border-indigo-600/60 transition-all cursor-pointer shadow-sm active:scale-95"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {isOwner && member.role !== 'OWNER' && (
                          <button
                            type="button"
                            onClick={() => onDeleteStaff(member)}
                            title="Remove Staff & Reassign Leads"
                            className="p-1.5 rounded-xl bg-red-950/30 hover:bg-red-900/50 text-red-400 border border-red-800/40 hover:border-red-600/60 transition-all cursor-pointer shadow-sm active:scale-95"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
