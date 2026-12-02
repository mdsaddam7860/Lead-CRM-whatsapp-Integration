import React from 'react';
import {
  CheckCircle2,
  Sparkles,
  Clock,
  Phone,
  AlertCircle,
  PhoneOff,
} from 'lucide-react';

interface LeadStatusBadgeProps {
  status: string;
  className?: string;
}

export const LeadStatusBadge: React.FC<LeadStatusBadgeProps> = ({ status, className = '' }) => {
  const normStatus = (status || 'NEW').toUpperCase();

  switch (normStatus) {
    case 'CONVERTED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm ${className}`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>CONVERTED</span>
        </span>
      );
    case 'INTERESTED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 ${className}`}
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>INTERESTED</span>
        </span>
      );
    case 'CALLBACK':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 ${className}`}
        >
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>CALLBACK</span>
        </span>
      );
    case 'CALLED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30 ${className}`}
        >
          <Phone className="w-3.5 h-3.5 text-sky-400" />
          <span>CALLED</span>
        </span>
      );
    case 'NOT_INTERESTED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30 ${className}`}
        >
          <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
          <span>NOT INTERESTED</span>
        </span>
      );
    case 'WRONG_NUMBER':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-800 text-slate-400 border border-slate-700 ${className}`}
        >
          <PhoneOff className="w-3.5 h-3.5 text-slate-400" />
          <span>WRONG NO.</span>
        </span>
      );
    case 'NEW':
    default:
      return (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700 ${className}`}
        >
          <span>{normStatus === 'NEW' ? 'NEW' : normStatus}</span>
        </span>
      );
  }
};

export default LeadStatusBadge;
