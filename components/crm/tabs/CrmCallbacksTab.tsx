'use client';

import React, { useState, useMemo } from 'react';
import {
  Clock,
  Phone,
  PhoneForwarded,
  Calendar,
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  User,
  Filter,
  ExternalLink,
} from 'lucide-react';
import { validateIndianPhone } from '@/lib/whatsapp-pitch';

export interface FollowupItem {
  id: number;
  name: string;
  phone: string;
  city?: string;
  notes?: string;
  follow_up_date?: string | null;
  caller_name?: string | null;
  category?: string | null;
  [key: string]: any;
}

interface CrmCallbacksTabProps {
  followups: FollowupItem[];
  onDialAndLog: (lead: FollowupItem) => void;
}

function getCallbackUrgency(followUpDateStr?: string | null) {
  if (!followUpDateStr) {
    return {
      type: 'NONE' as const,
      label: 'Date Not Specified',
      color: 'bg-slate-800 text-slate-400 border-slate-700',
    };
  }

  const targetDate = new Date(followUpDateStr);
  if (isNaN(targetDate.getTime())) {
    return {
      type: 'CUSTOM' as const,
      label: followUpDateStr,
      color: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    };
  }

  const now = new Date();
  const isToday = targetDate.toDateString() === now.toDateString();
  const isPast = targetDate.getTime() < now.getTime() && !isToday;

  const formattedTime = targetDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const formattedDate = targetDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });

  if (isPast) {
    return {
      type: 'OVERDUE' as const,
      label: `⚠️ Overdue (${formattedDate}, ${formattedTime})`,
      color: 'bg-rose-500/20 text-rose-300 border-rose-500/40 ring-1 ring-rose-500/30 animate-pulse',
    };
  }
  if (isToday) {
    return {
      type: 'TODAY' as const,
      label: `🔥 Today at ${formattedTime}`,
      color: 'bg-amber-500/20 text-amber-300 border-amber-500/40 ring-1 ring-amber-400/40 font-bold',
    };
  }
  return {
    type: 'UPCOMING' as const,
    label: `📅 ${formattedDate} at ${formattedTime}`,
    color: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  };
}

export const CrmCallbacksTab: React.FC<CrmCallbacksTabProps> = ({
  followups,
  onDialAndLog,
}) => {
  const [filter, setFilter] = useState<'ALL' | 'TODAY' | 'OVERDUE' | 'UPCOMING'>('ALL');

  const enrichedFollowups = useMemo(() => {
    return followups.map((fu) => ({
      ...fu,
      urgency: getCallbackUrgency(fu.follow_up_date),
    }));
  }, [followups]);

  const counts = useMemo(() => {
    let today = 0;
    let overdue = 0;
    let upcoming = 0;

    enrichedFollowups.forEach((fu) => {
      if (fu.urgency.type === 'TODAY') today++;
      else if (fu.urgency.type === 'OVERDUE') overdue++;
      else if (fu.urgency.type === 'UPCOMING') upcoming++;
    });

    return { total: followups.length, today, overdue, upcoming };
  }, [enrichedFollowups, followups.length]);

  const filteredFollowups = useMemo(() => {
    if (filter === 'ALL') return enrichedFollowups;
    return enrichedFollowups.filter((fu) => fu.urgency.type === filter);
  }, [enrichedFollowups, filter]);

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
        {/* Header & Urgency Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-rose-400" />
              Scheduled Client Follow-ups & Callbacks
            </h3>
            <p className="text-xs text-slate-400">
              High-priority leads who requested a follow-up conversation or proposal review.
            </p>
          </div>

          {/* Quick Urgency Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filter === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              All ({counts.total})
            </button>
            <button
              type="button"
              onClick={() => setFilter('TODAY')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                filter === 'TODAY'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                  : 'text-amber-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>🔥 Today ({counts.today})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('OVERDUE')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                filter === 'OVERDUE'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                  : 'text-rose-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>⚠️ Overdue ({counts.overdue})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter('UPCOMING')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                filter === 'UPCOMING'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30'
                  : 'text-sky-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>📅 Upcoming ({counts.upcoming})</span>
            </button>
          </div>
        </div>

        {/* Content list */}
        {filteredFollowups.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <Clock className="w-8 h-8 mx-auto text-slate-600" />
            <p className="font-semibold text-white">
              {filter === 'ALL'
                ? 'No pending callbacks scheduled'
                : `No ${filter.toLowerCase()} callbacks found`}
            </p>
            <p className="text-[11px]">
              When calling leads, select status "CALLBACK" and pick a date to track follow-ups here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            {filteredFollowups.map((fu) => {
              const phoneVal = validateIndianPhone(fu.phone);
              const waUrl = phoneVal.isMobile
                ? `https://wa.me/${phoneVal.cleanNumber}?text=${encodeURIComponent(`Hello ${fu.name}! We scheduled a quick follow-up discussion regarding your web development project.`)}`
                : '#';

              return (
                <div
                  key={fu.id}
                  className="p-4 bg-slate-900/60 hover:bg-slate-900/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-white text-sm truncate">{fu.name}</h4>
                      
                      {/* Urgency Badge with Scheduled Date/Time */}
                      <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${fu.urgency.color}`}>
                        {fu.urgency.label}
                      </span>

                      {/* Telecaller name if assigned */}
                      {fu.caller_name && (
                        <span className="text-[10px] text-slate-400 bg-slate-800/80 border border-slate-700 px-2 py-0.5 rounded-md flex items-center gap-1 font-medium">
                          <User className="w-3 h-3 text-indigo-400" />
                          <span>Caller: {fu.caller_name}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 font-mono">
                      <span className="flex items-center gap-1 text-slate-300">
                        <Phone className="w-3.5 h-3.5 text-indigo-400" />
                        {phoneVal.formattedDisplay !== 'N/A' ? phoneVal.formattedDisplay : fu.phone}
                      </span>
                      {fu.city && (
                        <span className="text-slate-400">
                          • {fu.city} {fu.category ? `(${fu.category})` : ''}
                        </span>
                      )}
                    </div>

                    {fu.notes && (
                      <div className="p-2.5 rounded-xl bg-slate-950/70 border border-amber-500/20 text-xs text-amber-300/90 italic flex items-start gap-2">
                        <MessageSquare className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>Client Note: &ldquo;{fu.notes}&rdquo;</span>
                      </div>
                    )}
                  </div>

                  {/* Actions: Direct WhatsApp & Dial Call Cockpit */}
                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                    {phoneVal.isMobile && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/30 text-emerald-300 hover:text-white transition-all shadow-sm active:scale-95 cursor-pointer"
                        title="Send WhatsApp Follow-up Message"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => onDialAndLog(fu)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/25 transition-all active:scale-95 cursor-pointer"
                    >
                      <PhoneForwarded className="w-3.5 h-3.5" />
                      <span>Dial & Update</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
