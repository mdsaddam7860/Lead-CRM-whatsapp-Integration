'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  ExternalLink,
  Phone,
  Star,
  Globe,
  AlertCircle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Copy,
  Check,
  RotateCw,
  Sparkles,
  Search,
  ArrowUpDown,
  MessageSquare,
  Building2,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  Database,
  Loader2,
} from 'lucide-react';
import { Lead, LeadType, LeadFilters } from '@/lib/types';
import { LeadPitchModal } from './LeadPitchModal';
import { ExportButton } from './ExportButton';
import { getWhatsAppUrl, validateIndianPhone } from '@/lib/whatsapp-pitch';

interface LeadTableProps {
  leads: Lead[];
  filters: LeadFilters;
  onReaudit: (leadId: string, websiteUrl: string | null) => void;
  isReauditingId?: string | null;
  isLoading?: boolean;
  onSwitchToCrm?: () => void;
  onRemoveSavedLeads?: (placeIds: string[]) => void;
}

export const LeadTable: React.FC<LeadTableProps> = ({
  leads,
  filters,
  onReaudit,
  isReauditingId,
  isLoading = false,
  onSwitchToCrm,
  onRemoveSavedLeads,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<'rating' | 'reviews' | 'score' | 'name'>('score');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedPitchLead, setSelectedPitchLead] = useState<Lead | null>(null);
  const [copiedPhoneId, setCopiedPhoneId] = useState<string | null>(null);

  // CRM Save state
  const [isSavingToCrm, setIsSavingToCrm] = useState<boolean>(false);
  const [crmSaveMessage, setCrmSaveMessage] = useState<string | null>(null);
  const [savingSingleId, setSavingSingleId] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  const handleSaveToCrm = async () => {
    if (sortedLeads.length === 0) return;
    setIsSavingToCrm(true);
    setCrmSaveMessage(null);
    try {
      const res = await fetch('/api/crm/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads: sortedLeads }),
      });
      const data = await res.json();
      if (data.success) {
        const savedIds = data.savedPlaceIds || sortedLeads.map((l) => l.placeId || l.id);
        if (onRemoveSavedLeads) {
          onRemoveSavedLeads(savedIds);
        }
        setCrmSaveMessage(`🎉 Saved ${data.importedCount} leads into CRM and moved to Fresh Pool!`);
        setTimeout(() => setCrmSaveMessage(null), 5000);
      } else {
        setCrmSaveMessage(data.error || 'Failed to save leads');
      }
    } catch (err: any) {
      setCrmSaveMessage(err.message || 'Error saving to CRM');
    } finally {
      setIsSavingToCrm(false);
    }
  };

  const handleSaveSingleLead = async (singleLead: Lead) => {
    const id = singleLead.placeId || singleLead.id;
    setSavingSingleId(id);
    try {
      const res = await fetch('/api/crm/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads: [singleLead] }),
      });
      const data = await res.json();
      if (data.success) {
        if (onRemoveSavedLeads) {
          onRemoveSavedLeads([id]);
        }
        setCrmSaveMessage(`🎉 "${singleLead.name}" saved to CRM!`);
        setTimeout(() => setCrmSaveMessage(null), 4000);
      }
    } catch (err: any) {
      setCrmSaveMessage('Error saving lead');
    } finally {
      setSavingSingleId(null);
    }
  };

  // Filter leads based on qualification toggles + in-table search
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      // 1. Qualification type toggle filter
      const type = lead.audit.leadType;
      if (type === 'NO_WEBSITE' && !filters.noWebsite) return false;
      if (type === 'BROKEN_WEBSITE' && !filters.brokenWebsite) return false;
      if (type === 'EXPIRED_DOMAIN' && !filters.expiredDomain) return false;
      if (type === 'POOR_SEO' && !filters.poorSeo) return false;
      if (type === 'HEALTHY' && !filters.healthy) return false;

      // 2. In-memory Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = lead.name.toLowerCase().includes(q);
        const matchesAddress = lead.address.toLowerCase().includes(q);
        const matchesCategory = lead.category.toLowerCase().includes(q);
        const matchesPhone = lead.phone.includes(q);
        const matchesIssues = lead.audit.issues.some((iss) => iss.toLowerCase().includes(q));

        if (!matchesName && !matchesAddress && !matchesCategory && !matchesPhone && !matchesIssues) {
          return false;
        }
      }

      return true;
    });
  }, [leads, filters, searchQuery]);

  // Reset to page 1 whenever filters or search query change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters, searchQuery, pageSize]);

  // Sort leads
  const sortedLeads = useMemo(() => {
    return [...filteredLeads].sort((a, b) => {
      let valA: any = a.name;
      let valB: any = b.name;

      if (sortField === 'rating') {
        valA = a.rating;
        valB = b.rating;
      } else if (sortField === 'reviews') {
        valA = a.reviewCount;
        valB = b.reviewCount;
      } else if (sortField === 'score') {
        valA = a.audit.score;
        valB = b.audit.score;
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredLeads, sortField, sortOrder]);

  // Paginated leads slice
  const totalPages = Math.max(1, Math.ceil(sortedLeads.length / pageSize));
  const paginatedLeads = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedLeads.slice(startIndex, startIndex + pageSize);
  }, [sortedLeads, currentPage, pageSize]);

  const handleSort = (field: 'rating' | 'reviews' | 'score' | 'name') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder(field === 'score' ? 'asc' : 'desc'); // low score first for leads
    }
  };

  const handleCopyPhone = (id: string, phone: string) => {
    navigator.clipboard.writeText(phone);
    setCopiedPhoneId(id);
    setTimeout(() => setCopiedPhoneId(null), 2000);
  };

  const getStatusBadge = (type: LeadType, score: number) => {
    switch (type) {
      case 'NO_WEBSITE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-500/40 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
            🔴 No Website
          </span>
        );
      case 'BROKEN_WEBSITE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            🟠 Broken Site
          </span>
        );
      case 'EXPIRED_DOMAIN':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 border border-orange-300 dark:border-orange-500/40 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-orange-500"></span>
            🟠 Parked Domain
          </span>
        );
      case 'POOR_SEO':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 dark:bg-yellow-950/60 text-yellow-800 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-500/40 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
            🟡 Poor SEO ({score}/100)
          </span>
        );
      case 'HEALTHY':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            🟢 Healthy ({score})
          </span>
        );
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Table Top Controls & Search Bar */}
      <div className="glass-panel p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search within current leads */}
        <div className="relative w-full md:w-[440px] lg:w-[480px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search leads by name, phone, sub-area, issue..."
            className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-10 pr-14 py-2 text-xs sm:text-sm text-white placeholder-slate-400/90 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-slate-800"
            >
              Clear
            </button>
          )}
        </div>

        {/* Counter, Save to CRM & Export */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-between md:justify-end">
          <span className="text-xs text-slate-400 font-medium">
            Showing <strong className="text-white">{sortedLeads.length}</strong> of {leads.length} leads
          </span>

          <button
            onClick={handleSaveToCrm}
            disabled={isSavingToCrm || sortedLeads.length === 0}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold text-xs py-2 px-3.5 rounded-xl flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
            title="Import current filtered leads into MySQL CRM database"
          >
            {isSavingToCrm ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Database className="w-4 h-4 text-indigo-300" />
            )}
            <span>Save Filtered to CRM ({sortedLeads.length})</span>
          </button>

          <ExportButton leads={sortedLeads} />
        </div>
      </div>

      {/* CRM Save Notification Toast / Alert */}
      {crmSaveMessage && (
        <div className="p-3.5 rounded-xl bg-indigo-950/60 border border-indigo-500/50 text-indigo-200 text-xs flex items-center justify-between shadow-lg animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{crmSaveMessage}</span>
          </div>
          {onSwitchToCrm && (
            <button
              onClick={onSwitchToCrm}
              className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all active:scale-95"
            >
              Open Calling CRM →
            </button>
          )}
        </div>
      )}

      {/* Main High-Density Real-time Data Table */}
      <div className="glass-panel rounded-2xl border border-slate-300 dark:border-slate-800 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            {/* Table Header */}
            <thead className="bg-slate-100 dark:bg-slate-900/90 text-slate-800 dark:text-slate-300 uppercase tracking-wider font-bold border-b border-slate-300 dark:border-slate-800 text-xs sm:text-sm">
              <tr>
                <th className="py-3.5 px-3.5 w-32 min-w-[125px]">Status Badge</th>

                <th
                  className="py-3.5 px-4 min-w-[280px] lg:min-w-[340px] xl:min-w-[380px] cursor-pointer hover:text-indigo-600 dark:hover:text-white transition-colors"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-slate-900 dark:text-white font-bold text-sm tracking-normal">Business Name</span>
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                </th>

                <th className="py-3.5 px-3.5 w-36 min-w-[140px] whitespace-nowrap">Contact Phone</th>

                <th className="py-3.5 px-3.5 min-w-[180px] max-w-[220px]">Location & Area</th>

                <th
                  className="py-3.5 px-3 w-28 min-w-[110px] whitespace-nowrap cursor-pointer hover:text-white transition-colors"
                  onClick={() => handleSort('rating')}
                >
                  <div className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span>Rating</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>

                <th
                  className="py-3.5 px-3.5 min-w-[210px] max-w-[260px] cursor-pointer hover:text-white transition-colors"
                  onClick={() => handleSort('score')}
                >
                  <div className="flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-purple-400" />
                    <span>Website & Audit</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>

                <th className="py-3.5 px-3.5 w-40 min-w-[160px] text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {isLoading ? (
                // Shimmer Skeleton Loader Rows
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse bg-slate-900/20">
                    <td className="py-4 px-3.5 w-32 min-w-[125px]">
                      <div className="h-6 w-24 bg-slate-800 rounded-full"></div>
                    </td>
                    <td className="py-4 px-4 min-w-[280px] lg:min-w-[340px] xl:min-w-[380px] space-y-2">
                      <div className="h-5 w-60 bg-slate-700 rounded"></div>
                      <div className="h-3.5 w-32 bg-slate-800 rounded"></div>
                    </td>
                    <td className="py-4 px-3.5 w-36 min-w-[140px] space-y-1.5">
                      <div className="h-4 w-28 bg-slate-800 rounded"></div>
                    </td>
                    <td className="py-4 px-3.5 min-w-[180px] max-w-[220px] space-y-1.5">
                      <div className="h-3.5 w-28 bg-slate-700 rounded"></div>
                      <div className="h-3 w-36 bg-slate-800 rounded"></div>
                    </td>
                    <td className="py-4 px-3 w-28 min-w-[110px]">
                      <div className="h-4 w-16 bg-slate-800 rounded"></div>
                    </td>
                    <td className="py-4 px-3.5 min-w-[210px] max-w-[260px] space-y-2">
                      <div className="h-3.5 w-36 bg-slate-700 rounded"></div>
                      <div className="h-4 w-44 bg-slate-800 rounded"></div>
                    </td>
                    <td className="py-4 px-3.5 text-right w-40 min-w-[160px]">
                      <div className="h-8 w-24 bg-slate-800 rounded-lg ml-auto"></div>
                    </td>
                  </tr>
                ))
              ) : paginatedLeads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <HelpCircle className="w-8 h-8 text-slate-600" />
                      <p className="text-sm font-medium text-slate-400">No leads found matching current criteria</p>
                      <p className="text-xs text-slate-600">Try adjusting your qualification filters or search keyword above.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedLeads.map((lead) => {
                  const isReauditing = isReauditingId === lead.id;
                  const phoneVal = validateIndianPhone(lead.phone);
                  const isHot = lead.leadScore === 'HOT' || lead.audit.leadType === 'NO_WEBSITE' || lead.audit.leadType === 'BROKEN_WEBSITE';

                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-slate-100/90 dark:hover:bg-slate-900/60 transition-colors group"
                    >
                      {/* 1. Status Badge (Tight & Compact) */}
                      <td className="py-3.5 px-3.5 whitespace-nowrap w-32 min-w-[125px]">
                        <div className="space-y-1">
                          {getStatusBadge(lead.audit.leadType, lead.audit.score)}
                          <div>
                            {isHot ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-500/30 px-2 py-0.5 rounded-full">
                                🔥 HOT DEAL
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 dark:text-slate-400 bg-slate-200 dark:bg-slate-800/60 px-2 py-0.5 rounded-full">
                                🟡 WARM
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 2. Business Name & Category & Owner */}
                      <td className="py-3.5 px-4 min-w-[280px] lg:min-w-[340px] xl:min-w-[380px]">
                        <div className="space-y-1">
                          <div className="font-bold text-slate-900 dark:text-white text-[15px] sm:text-base leading-snug flex items-baseline gap-1.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                            <span>{lead.name}</span>
                            <a
                              href={lead.mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Open on Google Maps"
                              className="text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shrink-0 inline-block self-center"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-500/30 px-2 py-0.5 rounded-md inline-block">
                              {lead.category}
                            </span>
                            {lead.ownerName && (
                              <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/30 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                                <span>👤</span> {lead.ownerName}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 3. Contact Info (TIGHT & COMPACT with Verified Mobile Badge) */}
                      <td className="py-3.5 px-3.5 whitespace-nowrap w-36 min-w-[140px]">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-200">
                              {phoneVal.formattedDisplay !== 'N/A' ? phoneVal.formattedDisplay : lead.phone}
                            </span>
                            {lead.phone && lead.phone !== 'N/A' && (
                              <button
                                onClick={() => handleCopyPhone(lead.id, lead.phone)}
                                className="p-1 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-all cursor-pointer"
                                title="Copy Phone"
                              >
                                {copiedPhoneId === lead.id ? (
                                  <Check className="w-3 h-3 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            )}
                          </div>
                          <div>
                            {phoneVal.isMobile ? (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30 inline-flex items-center gap-1">
                                📱 Verified Mobile
                              </span>
                            ) : phoneVal.isLandline ? (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 inline-block">
                                ☎️ Landline
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      {/* 4. Location & Area */}
                      <td className="py-3.5 px-3.5 min-w-[180px] max-w-[220px]">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-900 dark:text-slate-200 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <span className="truncate">{lead.subArea || lead.city}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium truncate" title={lead.address}>
                            {lead.address}
                          </p>
                        </div>
                      </td>

                      {/* 5. Rating & Reviews (TIGHT & COMPACT) */}
                      <td className="py-3.5 px-3 whitespace-nowrap w-28 min-w-[110px]">
                        <div className="flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                          <span className="font-bold text-slate-900 dark:text-white text-xs">{lead.rating}</span>
                          <span className="text-slate-600 dark:text-slate-400 text-[11px] font-semibold">({lead.reviewCount})</span>
                        </div>
                      </td>

                      {/* 6. Website & Technical Audit Summary */}
                      <td className="py-3.5 px-3.5 min-w-[210px] max-w-[260px]">
                        <div className="space-y-1">
                          {lead.websiteUrl ? (
                            <a
                              href={lead.websiteUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-indigo-400 hover:underline font-mono text-[11px] truncate block max-w-[210px]"
                            >
                              {lead.websiteUrl}
                            </a>
                          ) : (
                            <span className="text-red-400 font-semibold text-[11px]">
                              No Website Listed
                            </span>
                          )}

                          {/* Issues Tags */}
                          <div className="flex flex-wrap gap-1">
                            {lead.audit.issues.slice(0, 3).map((issue, idx) => (
                              <span
                                key={idx}
                                className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300"
                              >
                                {issue}
                              </span>
                            ))}
                            {lead.audit.issues.length > 3 && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400">
                                +{lead.audit.issues.length - 3}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 7. Outreach Actions (COMPACT + 1-Click WhatsApp) */}
                      <td className="py-3.5 px-3.5 text-right whitespace-nowrap w-44 min-w-[180px]">
                        <div className="flex items-center justify-end gap-1.5">
                          {phoneVal.isMobile && (
                            <a
                              href={getWhatsAppUrl(lead)}
                              target="_blank"
                              rel="noreferrer"
                              title="Send Instant WhatsApp Pitch (Zero Advance Offer)"
                              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs py-1.5 px-2 rounded-lg flex items-center gap-1 shadow-md transition-all active:scale-95 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5 fill-current" />
                              <span>WhatsApp</span>
                            </a>
                          )}

                          {/* 1-Click Save to CRM and Auto-Remove from Scraper */}
                          <button
                            onClick={() => handleSaveSingleLead(lead)}
                            disabled={savingSingleId === (lead.placeId || lead.id)}
                            className="bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/40 font-semibold text-xs py-1.5 px-2.5 rounded-lg flex items-center gap-1 shadow-sm transition-all active:scale-95 disabled:opacity-40 cursor-pointer"
                            title="Save to CRM and remove from scraper"
                          >
                            {savingSingleId === (lead.placeId || lead.id) ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Database className="w-3.5 h-3.5 text-indigo-300" />
                            )}
                            <span>Save</span>
                          </button>

                          <button
                            onClick={() => setSelectedPitchLead(lead)}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-1.5 px-2.5 rounded-lg flex items-center gap-1 shadow-md transition-all active:scale-95 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Pitch</span>
                          </button>

                          <button
                            onClick={() => onReaudit(lead.id, lead.websiteUrl)}
                            disabled={isReauditing}
                            title="Re-audit website"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                          >
                            <RotateCw
                              className={`w-3.5 h-3.5 ${isReauditing ? 'animate-spin text-indigo-400' : ''}`}
                            />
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

        {/* Pagination Controls */}
        {!isLoading && sortedLeads.length > 0 && (
          <div className="px-4 py-3 bg-slate-100 dark:bg-slate-900/80 border-t border-slate-300 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-400">
            <div>
              Showing{' '}
              <strong className="text-slate-900 dark:text-white font-bold">
                {(currentPage - 1) * pageSize + 1}
              </strong>{' '}
              to{' '}
              <strong className="text-slate-900 dark:text-white font-bold">
                {Math.min(currentPage * pageSize, sortedLeads.length)}
              </strong>{' '}
              of <strong className="text-slate-900 dark:text-white font-bold">{sortedLeads.length}</strong> results
            </div>

            <div className="flex items-center gap-4">
              {/* Page size selector */}
              <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-900 dark:text-white text-xs font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              {/* Prev / Next Page Buttons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-white border border-slate-300 dark:border-slate-700 transition-all cursor-pointer"
                  title="Previous Page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <span className="px-2 font-bold text-slate-800 dark:text-slate-300">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-white border border-slate-300 dark:border-slate-700 transition-all cursor-pointer"
                  title="Next Page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Cold Pitch Modal */}
      {selectedPitchLead && (
        <LeadPitchModal
          lead={selectedPitchLead}
          onClose={() => setSelectedPitchLead(null)}
        />
      )}
    </div>
  );
};
