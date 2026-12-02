'use client';

import React from 'react';
import {
  Phone,
  MessageSquare,
  Sparkles,
  Clock,
  CheckCircle2,
  PhoneCall,
  User,
  MapPin,
  Flame,
  Award,
  IndianRupee,
  ExternalLink,
} from 'lucide-react';
import { validateIndianPhone, getWhatsAppUrl } from '@/lib/whatsapp-pitch';

interface CrmKanbanBoardProps {
  leads: any[];
  onCallLead: (lead: any) => void;
  isLoading?: boolean;
}

interface ColumnDef {
  key: string;
  label: string;
  icon: any;
  colorClass: string;
  badgeBg: string;
}

const COLUMNS: ColumnDef[] = [
  {
    key: 'NEW',
    label: '⚡ Fresh Leads',
    icon: Phone,
    colorClass: 'border-indigo-500/30 bg-indigo-950/20 text-indigo-400',
    badgeBg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  },
  {
    key: 'CALLED',
    label: '📞 In Discussion',
    icon: PhoneCall,
    colorClass: 'border-blue-500/30 bg-blue-950/20 text-blue-400',
    badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  },
  {
    key: 'INTERESTED',
    label: '🟢 Hot / Interested',
    icon: Sparkles,
    colorClass: 'border-purple-500/30 bg-purple-950/20 text-purple-400',
    badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  },
  {
    key: 'CALLBACK',
    label: '⏰ Follow-ups',
    icon: Clock,
    colorClass: 'border-amber-500/30 bg-amber-950/20 text-amber-400',
    badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  },
  {
    key: 'CONVERTED',
    label: '🎉 Won Deals',
    icon: CheckCircle2,
    colorClass: 'border-emerald-500/30 bg-emerald-950/20 text-emerald-400',
    badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  },
];

export const CrmKanbanBoard: React.FC<CrmKanbanBoardProps> = ({
  leads,
  onCallLead,
  isLoading = false,
}) => {
  const [mobileCol, setMobileCol] = React.useState<string>('ALL');

  return (
    <div className="space-y-3">
      {/* Mobile-Only Horizontal Column Switcher */}
      <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
        <button
          type="button"
          onClick={() => setMobileCol('ALL')}
          className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
            mobileCol === 'ALL'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-900 text-slate-400 border border-slate-800'
          }`}
        >
          All Stages ({leads.length})
        </button>
        {COLUMNS.map((col) => {
          const count = leads.filter((l) => l.status === col.key).length;
          return (
            <button
              key={col.key}
              type="button"
              onClick={() => setMobileCol(col.key)}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                mobileCol === col.key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-400 border border-slate-800'
              }`}
            >
              <span>{col.label}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-[10px] font-mono">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Kanban Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5 items-start pb-4">
        {COLUMNS.map((col) => {
          if (mobileCol !== 'ALL' && mobileCol !== col.key) {
            return null;
          }
          const Icon = col.icon;
        const colLeads = leads.filter((l) => l.status === col.key);
        const colDealTotal = colLeads.reduce(
          (sum, l) => sum + (parseFloat(l.deal_value) || 0),
          0
        );

        return (
          <div
            key={col.key}
            className="glass-panel rounded-2xl border border-slate-800 flex flex-col max-h-[80vh] overflow-hidden"
          >
            {/* Column Header */}
            <div className={`p-3 border-b border-slate-800 flex items-center justify-between ${col.colorClass}`}>
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4" />
                <span className="font-bold text-xs text-white">{col.label}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${col.badgeBg}`}>
                  {colLeads.length}
                </span>
              </div>
            </div>

            {/* Total Pipeline in Column */}
            {colDealTotal > 0 && (
              <div className="px-3 py-1 bg-slate-900/90 border-b border-slate-800 text-[10px] flex items-center justify-between text-amber-300 font-mono font-bold">
                <span>Pipeline Value:</span>
                <span>₹{colDealTotal.toLocaleString('en-IN')}</span>
              </div>
            )}

            {/* Column Cards Container */}
            <div className="p-2 space-y-2.5 overflow-y-auto flex-1 bg-slate-950/40 min-h-[220px]">
              {colLeads.length === 0 ? (
                <div className="text-center py-10 text-slate-600 text-[11px] italic">
                  No leads in {col.label}
                </div>
              ) : (
                colLeads.map((lead) => {
                  const phoneVal = validateIndianPhone(lead.phone);
                  const isDirect = lead.source === 'DIRECT_REFERRAL';
                  const dealVal = parseFloat(lead.deal_value) || 0;

                  return (
                    <div
                      key={lead.id}
                      onClick={() => onCallLead(lead)}
                      className="p-3 rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer shadow-md hover:shadow-indigo-500/10 group space-y-2"
                    >
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-1 flex-wrap">
                        {isDirect ? (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                            <Award className="w-2.5 h-2.5 text-amber-400" />
                            <span>Direct ({lead.created_by_name || 'Staff'})</span>
                          </span>
                        ) : lead.lead_score === 'HOT' ? (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-0.5">
                            <Flame className="w-2.5 h-2.5 text-rose-400" /> HOT
                          </span>
                        ) : (
                          <span className="text-[9px] text-slate-400 font-medium truncate max-w-[120px]">
                            {lead.category || 'General'}
                          </span>
                        )}

                        {dealVal > 0 && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            ₹{dealVal.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>

                      {/* Lead Title & Owner */}
                      <div>
                        <h4 className="font-bold text-white text-xs group-hover:text-indigo-300 transition-colors line-clamp-1">
                          {lead.name}
                        </h4>
                        {lead.owner_name && (
                          <p className="text-[11px] text-amber-300/90 font-medium flex items-center gap-1 mt-0.5">
                            <User className="w-3 h-3 text-amber-400 shrink-0" />
                            <span className="truncate">{lead.owner_name}</span>
                          </p>
                        )}
                        <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                          <span className="truncate">{lead.city || 'Patna'}</span>
                          {lead.rating > 0 && (
                            <span className="text-amber-400 ml-auto shrink-0">
                              ★ {lead.rating}
                            </span>
                          )}
                        </p>
                      </div>

                      {/* Last Note Snippet */}
                      {lead.last_call_notes && (
                        <div className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-[10px] text-slate-300 italic line-clamp-2">
                          &ldquo;{lead.last_call_notes}&rdquo;
                        </div>
                      )}

                      {/* 1-Click Dial & WhatsApp Footer */}
                      <div className="pt-1 border-t border-slate-800/70 flex items-center justify-between gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <a
                          href={`tel:${phoneVal.cleanNumber || lead.phone}`}
                          className="flex-1 py-1 px-2 rounded-lg bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 hover:text-white text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                          title="Call Number"
                        >
                          <Phone className="w-2.5 h-2.5" />
                          <span>Call</span>
                        </a>

                        {phoneVal.isMobile && (
                          <a
                            href={getWhatsAppUrl(lead)}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 py-1 px-2 rounded-lg bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[10px] font-bold flex items-center justify-center gap-1 transition-all"
                            title="Send WhatsApp"
                          >
                            <MessageSquare className="w-2.5 h-2.5 fill-current" />
                            <span>WhatsApp</span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => onCallLead(lead)}
                          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] transition-all"
                          title="Open Action Cockpit"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
};
