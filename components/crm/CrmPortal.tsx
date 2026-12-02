'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Phone,
  CheckCircle2,
  Clock,
  TrendingUp,
  AlertCircle,
  Search,
  Filter,
  UserCheck,
  RotateCw,
  ExternalLink,
  MessageSquare,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Calendar,
  Award,
  Target,
  PhoneForwarded,
  ShieldCheck,
  ShieldAlert,
  UserCog,
  Settings,
  Flame,
  Check,
  Building2,
  Database,
  BarChart3,
  Sliders,
  Send,
  Menu,
  UserPlus,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  KeyRound,
  PhoneCall,
  LayoutGrid,
  List,
  PlusCircle,
  Archive,
  IndianRupee,
  Download,
  Upload,
  FileSpreadsheet,
  Loader2,
  X,
  FileText,
} from 'lucide-react';
import { UserSession } from '@/lib/auth';
import { Lead, LeadFilters } from '@/lib/types';
import { CrmSidebar, CrmTabType } from './CrmSidebar';
import { CrmHeader } from './CrmHeader';
import { CallDispositionModal } from './CallDispositionModal';
import { AssignLeadsModal } from './AssignLeadsModal';
import { AddEmployeeModal } from './AddEmployeeModal';
import { EditEmployeeModal } from './EditEmployeeModal';
import { AddDirectClientModal } from './AddDirectClientModal';
import { CrmKanbanBoard } from './CrmKanbanBoard';
import { DeleteStaffModal } from './DeleteStaffModal';
import { QuotationModal } from './QuotationModal';
import { CrmDataCleanupVault } from './CrmDataCleanupVault';
import { CrmDatabaseBackupCard } from './CrmDatabaseBackupCard';
import { toast } from '@/lib/toast';
import { CsvImportModal } from './CsvImportModal';
import { CrmTeamTab } from './tabs/CrmTeamTab';
import { CrmLeaderboardTab } from './tabs/CrmLeaderboardTab';
import { CrmCallbacksTab } from './tabs/CrmCallbacksTab';
import { SearchBar } from '../SearchBar';
import { LeadStats } from '../LeadStats';
import { LeadTable } from '../LeadTable';
import { validateIndianPhone, getWhatsAppUrl } from '@/lib/whatsapp-pitch';
import { CrmAssignmentsTab } from './tabs/CrmAssignmentsTab';
import { LeadStatusBadge } from './LeadStatusBadge';

interface CrmPortalProps {
  currentUser: UserSession;
  onLogout: () => void;
  onSwitchRole: (email: string, pass: string) => void;
  // Radar integration props
  radarLeads: Lead[];
  isRadarLoading: boolean;
  isMock: boolean;
  apiError: string | null;
  isReauditingId: string | null;
  auditProgress?: { completed: number; total: number } | null;
  radarFilters: LeadFilters;
  onFilterChange: (newFilters: LeadFilters) => void;
  onSearch: (params: { location: string; niche: string; deepSearch: boolean }) => void;
  onReaudit: (leadId: string, websiteUrl: string | null) => void;
  onRemoveSavedRadarLeads?: (placeIds: string[]) => void;
}

export const CrmPortal: React.FC<CrmPortalProps> = ({
  currentUser,
  onLogout,
  onSwitchRole,
  radarLeads,
  isRadarLoading,
  isMock,
  apiError,
  isReauditingId,
  auditProgress,
  radarFilters,
  onFilterChange,
  onSearch,
  onReaudit,
  onRemoveSavedRadarLeads,
}) => {
  // Read tab from URL (?tab=...) first, then localStorage fallback, else 'overview'
  const getInitialTab = (): CrmTabType => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlTab = params.get('tab') as CrmTabType | null;
      const validTabs: CrmTabType[] = ['overview', 'radar', 'leads', 'assignments', 'team', 'leaderboard', 'callbacks', 'settings'];
      if (urlTab && validTabs.includes(urlTab)) {
        if (currentUser.role === 'CALLER' && (urlTab === 'radar' || urlTab === 'assignments' || urlTab === 'team' || urlTab === 'settings')) {
          return 'overview';
        }
        if (currentUser.role === 'MANAGER' && urlTab === 'settings') {
          return 'overview';
        }
        return urlTab;
      }
      try {
        const savedTab = localStorage.getItem('lead_crm_active_tab') as CrmTabType | null;
        if (savedTab && validTabs.includes(savedTab)) {
          if (currentUser.role === 'CALLER' && (savedTab === 'radar' || savedTab === 'assignments' || savedTab === 'team' || savedTab === 'settings')) {
            return 'overview';
          }
          if (currentUser.role === 'MANAGER' && savedTab === 'settings') {
            return 'overview';
          }
          return savedTab;
        }
      } catch {}
    }
    return 'overview';
  };

  const [activeTab, setActiveTabState] = useState<CrmTabType>(getInitialTab);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Smooth Tab Switcher: updates state, URL (?tab=...), and localStorage WITHOUT full page reload!
  const setActiveTab = useCallback((newTab: CrmTabType) => {
    setActiveTabState(newTab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', newTab);
      window.history.replaceState(null, '', url.toString());
      try {
        localStorage.setItem('lead_crm_active_tab', newTab);
      } catch {}
    }
  }, []);

  // Restore sidebar state and status filter from localStorage on load
  useEffect(() => {
    try {
      const savedCollapsed = localStorage.getItem('lead_crm_sidebar_collapsed');
      if (savedCollapsed !== null) {
        setIsSidebarCollapsed(savedCollapsed === 'true');
      }
      if (currentUser.role !== 'CALLER') {
        const savedStatus = localStorage.getItem('lead_crm_status_filter');
        if (savedStatus) {
          setStatusFilter(savedStatus);
        }
      }
    } catch {}
  }, []);

  // Keep URL in sync on initial mount and tab change
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.get('tab') !== activeTab) {
        url.searchParams.set('tab', activeTab);
        window.history.replaceState(null, '', url.toString());
      }
    }
  }, [activeTab]);

  // Handle browser Back / Forward buttons without full reload
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const urlTab = params.get('tab') as CrmTabType | null;
      const validTabs: CrmTabType[] = ['overview', 'radar', 'leads', 'assignments', 'team', 'leaderboard', 'callbacks', 'settings'];
      if (urlTab && validTabs.includes(urlTab)) {
        setActiveTabState(urlTab);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Force redirect if caller lands on forbidden tab
  useEffect(() => {
    if (currentUser.role === 'CALLER' && (activeTab === 'radar' || activeTab === 'assignments' || activeTab === 'team' || activeTab === 'settings')) {
      setActiveTab('overview');
    } else if (currentUser.role === 'MANAGER' && activeTab === 'settings') {
      setActiveTab('overview');
    }
  }, [currentUser.role, activeTab, setActiveTab]);

  // Save isSidebarCollapsed to localStorage on every change
  useEffect(() => {
    try {
      localStorage.setItem('lead_crm_sidebar_collapsed', String(isSidebarCollapsed));
    } catch {}
  }, [isSidebarCollapsed]);

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => !prev);
    setIsMobileSidebarOpen(false);
  };

  // CRM Data States
  const [leads, setLeads] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [stats, setStats] = useState<any>(null);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [followups, setFollowups] = useState<any[]>([]);
  const [callers, setCallers] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters & Views
  const [statusFilter, setStatusFilter] = useState<string>(currentUser.role === 'CALLER' ? 'NEW' : 'ALL');
  const [callerFilter, setCallerFilter] = useState<string>(currentUser.role === 'CALLER' ? 'ALL' : 'UNASSIGNED');
  const [targetCallerFilter, setTargetCallerFilter] = useState<string>('ALL');
  const [defectFilter, setDefectFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [leadView, setLeadView] = useState<'ACTIVE' | 'DIRECT_ONLY' | 'ARCHIVED' | 'BLACKLIST'>('ACTIVE');
  const [viewLayout, setViewLayout] = useState<'TABLE' | 'KANBAN'>('TABLE');
  const [showAddDirectModal, setShowAddDirectModal] = useState<boolean>(false);
  const [showCsvImportModal, setShowCsvImportModal] = useState<boolean>(false);
  const [callerPeriod, setCallerPeriod] = useState<'today' | 'yesterday' | 'week' | 'month'>('today');

  const handleExportCsv = () => {
    const params = new URLSearchParams();
    if (statusFilter && statusFilter !== 'ALL') params.set('status', statusFilter);
    if (callerFilter && callerFilter !== 'ALL') params.set('callerId', callerFilter);
    if (defectFilter && defectFilter !== 'ALL') params.set('leadType', defectFilter);
    if (searchQuery) params.set('search', searchQuery);
    if (leadView) params.set('view', leadView);
    window.open(`/api/crm/leads/csv?${params.toString()}`, '_blank');
  };

  useEffect(() => {
    try {
      localStorage.setItem('lead_crm_status_filter', statusFilter);
    } catch {}
  }, [statusFilter]);

  // Selection for bulk assignment
  const [selectedLeadIds, setSelectedLeadIds] = useState<number[]>([]);

  // Modals & UI helpers
  const [activeCallLead, setActiveCallLead] = useState<any | null>(null);
  const [selectedQuoteLead, setSelectedQuoteLead] = useState<any | null>(null);
  const [showAssignModal, setShowAssignModal] = useState<boolean>(false);
  const [showAddStaffModal, setShowAddStaffModal] = useState<boolean>(false);
  const [editingStaffMember, setEditingStaffMember] = useState<any | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<{ [key: number]: boolean }>({});
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const togglePasswordVisibility = (userId: number) => {
    setVisiblePasswords((prev) => ({ ...prev, [userId]: !prev[userId] }));
  };

  const copyToClipboard = (text: string, identifier: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(identifier);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const startCallingQueue = () => {
    if (leads.length === 0) return;
    const firstCandidate = leads.find((l) => l.status === 'NEW' || l.status === 'CALLBACK') || leads[0];
    setActiveCallLead(firstCandidate);
  };

  const [selectedDeleteMember, setSelectedDeleteMember] = useState<any>(null);

  const handleToggleStaffStatus = async (memberId: number, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'ACTIVE' ? 'DEACTIVATED' : 'ACTIVE';
      const res = await fetch('/api/crm/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: memberId, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        fetchTeam();
      } else {
        alert(data.error || 'Failed to update status');
      }
    } catch (err: any) {
      alert(err.message || 'Error updating status');
    }
  };

  const handleDeleteStaff = async (userId: number, name: string) => {
    const member = teamMembers.find((m) => m.id === userId);
    if (member) {
      setSelectedDeleteMember(member);
    }
  };

  const isManagement = currentUser.role === 'OWNER' || currentUser.role === 'MANAGER';
  const isOwner = currentUser.role === 'OWNER';
  const isManager = currentUser.role === 'MANAGER';
  const isCaller = currentUser.role === 'CALLER';

  // Fetch Stats & Leaderboard
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/crm/stats');
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setLeaderboard(data.leaderboard || []);
        setFollowups(data.followups || []);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  }, []);

  // Fetch Team & Callers
  const fetchTeam = useCallback(async () => {
    try {
      const res = await fetch('/api/crm/users');
      const data = await res.json();
      if (data.success) {
        setCallers(data.callers || []);
        setTeamMembers(data.team || []);
      }
    } catch (err) {
      console.error('Error fetching callers:', err);
    }
  }, []);

  // Fetch CRM Leads
  const fetchLeads = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(pagination.limit),
          status: statusFilter,
          callerId: callerFilter,
          leadType: defectFilter,
          search: searchQuery,
          view: leadView,
        });

        const res = await fetch(`/api/crm/leads?${params.toString()}`);
        const data = await res.json();
        if (data.success) {
          setLeads(data.leads || []);
          setPagination(data.pagination);
        }
      } catch (err) {
        console.error('Error fetching leads:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [pagination.limit, statusFilter, callerFilter, defectFilter, searchQuery, leadView]
  );

  useEffect(() => {
    fetchStats();
    if (isManagement) {
      fetchTeam();
    }
  }, [fetchStats, fetchTeam, isManagement]);

  useEffect(() => {
    // Only fetch paginated leads when user is on the leads tab or when leads are needed
    if (activeTab === 'leads' || leads.length === 0) {
      fetchLeads(1);
    }
  }, [activeTab, statusFilter, callerFilter, searchQuery]);

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    await Promise.all([fetchStats(), fetchTeam(), fetchLeads(pagination.page)]);
    setIsRefreshing(false);
  };

  const handlePageChange = (newPage: number) => {
    fetchLeads(newPage);
  };

  const toggleSelectLead = (id: number) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedLeadIds.length === leads.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(leads.map((l) => l.id));
    }
  };

  useEffect(() => {
    // Clear Google Translate cookie to guarantee 100% clean English interface
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    if (typeof window !== 'undefined' && window.location.hostname) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${window.location.hostname};`;
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* 1. Professional Collapsible Sidebar */}
      <CrmSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onLogout={onLogout}
        isMobileOpen={isMobileSidebarOpen}
        setIsMobileOpen={setIsMobileSidebarOpen}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={toggleSidebar}
        stats={stats}
        followupsCount={followups.length}
      />

      {/* 2. Main Workspace Layout (Expands to full width cleanly when sidebar is hidden) */}
      <div
        className={`flex-1 flex flex-col w-full min-w-0 transition-all duration-300 ease-in-out ${
          isSidebarCollapsed ? 'lg:pl-0' : 'lg:pl-72'
        }`}
      >
        {/* Top Header */}
        <CrmHeader
          activeTab={activeTab}
          currentUser={currentUser}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(true)}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={toggleSidebar}
          onRefresh={handleRefreshAll}
          onLogout={onLogout}
          onSwitchRole={onSwitchRole}
          conversionRate={stats?.conversionRate}
          totalLeads={stats?.totalLeads}
          isRefreshing={isRefreshing}
          pendingCallbacksCount={followups.length}
          onNavigateToCallbacks={() => setActiveTab('callbacks')}
        />

        {/* Content Workspace */}
        <main className="flex-1 p-4 lg:p-8 space-y-6 w-full max-w-[1650px] mx-auto transition-all duration-300">
          {/* ===================== TAB 1: DASHBOARD OVERVIEW ===================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-fade-in">
              {/* ----------------- MANAGEMENT EXECUTIVE DASHBOARD (OWNER & MANAGER) ----------------- */}
              {isManagement && (
                <div className="space-y-6">
                  {/* Unassigned Leads Urgent Banner */}
                  {stats && stats.unassigned > 0 && (
                    <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg animate-fade-in">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          <AlertCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-sm">
                            {stats.unassigned} Leads Need Assignment
                          </h4>
                          <p className="text-xs text-amber-300/80">
                            Distribute freshly ingested leads to telecallers to prevent outreach delays.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setActiveTab('leads');
                          setStatusFilter('NEW');
                        }}
                        className="shrink-0 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-all active:scale-95"
                      >
                        Assign Leads Now
                      </button>
                    </div>
                  )}

                  {/* Top Executive KPI Cards */}
                  {stats && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                      {/* Total Database Leads */}
                      <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="text-xs sm:text-sm font-semibold text-slate-300">Total Database Leads</p>
                          <h3 className="text-2xl font-bold text-white mt-1">{stats.totalLeads}</h3>
                          <p className="text-xs text-slate-400 font-medium mt-0.5">
                            {stats.assigned} assigned / {stats.unassigned} unassigned
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          <Target className="w-5 h-5" />
                        </div>
                      </div>

                      {/* Converted Clients */}
                      <div className="glass-panel p-4 rounded-2xl border border-emerald-900/50 bg-emerald-950/20 flex items-center justify-between">
                        <div>
                          <p className="text-xs sm:text-sm text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Won & Converted
                          </p>
                          <h3 className="text-2xl font-bold text-emerald-300 mt-1">{stats.converted}</h3>
                          <p className="text-xs text-emerald-400 font-bold mt-0.5">
                            {stats.conversionRate}% Conversion Rate
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          <Award className="w-5 h-5" />
                        </div>
                      </div>

                      {/* Total Calls Made */}
                      <div className="glass-panel p-4 rounded-2xl border border-sky-900/40 bg-sky-950/20 flex items-center justify-between">
                        <div>
                          <p className="text-xs sm:text-sm text-sky-400 font-semibold">Total Calls Logged</p>
                          <h3 className="text-2xl font-bold text-sky-300 mt-1">{stats.totalCallsAll || stats.contacted}</h3>
                          <p className="text-xs text-sky-400 font-medium mt-0.5">
                            {stats.callsToday || 0} calls placed today
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
                          <Phone className="w-5 h-5" />
                        </div>
                      </div>

                      {/* Warm Pipeline */}
                      <div className="glass-panel p-4 rounded-2xl border border-purple-900/40 bg-purple-950/20 flex items-center justify-between">
                        <div>
                          <p className="text-xs sm:text-sm text-purple-400 font-semibold">Warm / High Probability</p>
                          <h3 className="text-2xl font-bold text-purple-300 mt-1">
                            {(stats.interested || 0) + (stats.callback || 0)}
                          </h3>
                          <p className="text-xs text-purple-400 font-medium mt-0.5">
                            {stats.interested} interested • {stats.callback} followups
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                          <Sparkles className="w-5 h-5" />
                        </div>
                      </div>

                      {/* Telecalling Staff */}
                      <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="text-xs sm:text-sm text-slate-300 font-semibold">Active Staff Team</p>
                          <h3 className="text-2xl font-bold text-white mt-1">{teamMembers.length || callers.length || 4}</h3>
                          <p className="text-xs text-slate-400 font-medium mt-0.5">
                            {callers.length} active telecallers
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-800 text-indigo-400 border border-slate-700">
                          <Users className="w-5 h-5" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Funnel Pipeline Row */}
                  <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-base font-bold text-white flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-emerald-400" />
                          Telecalling Sales Funnel Progress
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-400">
                          Lifecycle from raw scraped lead to closed customer
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs sm:text-sm font-mono font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {stats?.conversionRate || '0.0'}% Win Rate
                        </span>
                        {/* <span className="text-emerald-400 font-semibold text-xs flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                          MySQL Live
                        </span> */}
                      </div>
                    </div>

                    {stats && stats.totalLeads > 0 ? (
                      <div className="space-y-3">
                        {/* Segmented Funnel Bar */}
                        <div className="w-full h-4 bg-slate-900 rounded-full overflow-hidden flex gap-0.5 border border-slate-800 p-0.5">
                          <div
                            style={{ width: `${(stats.converted / stats.totalLeads) * 100}%` }}
                            className="bg-emerald-500 h-full rounded-sm transition-all"
                            title={`Converted: ${stats.converted}`}
                          />
                          <div
                            style={{ width: `${(stats.interested / stats.totalLeads) * 100}%` }}
                            className="bg-indigo-500 h-full rounded-sm transition-all"
                            title={`Interested: ${stats.interested}`}
                          />
                          <div
                            style={{ width: `${(stats.callback / stats.totalLeads) * 100}%` }}
                            className="bg-amber-500 h-full rounded-sm transition-all"
                            title={`Callbacks: ${stats.callback}`}
                          />
                          <div
                            style={{ width: `${(stats.called / stats.totalLeads) * 100}%` }}
                            className="bg-sky-500 h-full rounded-sm transition-all"
                            title={`Called: ${stats.called}`}
                          />
                          <div
                            style={{ width: `${(stats.newLeads / stats.totalLeads) * 100}%` }}
                            className="bg-slate-700 h-full rounded-sm transition-all"
                            title={`New: ${stats.newLeads}`}
                          />
                        </div>

                        {/* Funnel Stage Badges */}
                        <div className="grid grid-cols-5 gap-2 text-center pt-2">
                          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                            <span className="text-sm font-bold text-white block">{stats.newLeads}</span>
                            <span className="text-xs text-slate-400 font-medium">Fresh New</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-sky-950/40 border border-sky-800/40">
                            <span className="text-sm font-bold text-sky-300 block">{stats.called}</span>
                            <span className="text-xs text-sky-400 font-medium">Dialed</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-indigo-950/40 border border-indigo-800/40">
                            <span className="text-sm font-bold text-indigo-300 block">{stats.interested}</span>
                            <span className="text-xs text-indigo-400 font-medium">Interested</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-800/40">
                            <span className="text-sm font-bold text-amber-300 block">{stats.callback}</span>
                            <span className="text-xs text-amber-400 font-medium">Callbacks</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-800/50">
                            <span className="text-sm font-bold text-emerald-300 block">{stats.converted}</span>
                            <span className="text-xs text-emerald-400 font-medium">Converted</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 text-center text-slate-400 text-sm">
                        No leads in CRM yet. Use the Radar Scraper to import your first leads.
                      </div>
                    )}
                  </div>

                  {/* Caller Workload Distribution */}
                  {leaderboard.length > 0 && (
                    <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Users className="w-4 h-4 text-indigo-400" />
                            Caller Workload & Volume Share
                          </h3>
                          <p className="text-xs text-slate-400">
                            Active lead capacity and assignment distribution across telecallers
                          </p>
                        </div>
                        <button
                          onClick={() => setActiveTab('team')}
                          className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                        >
                          Manage Staff →
                        </button>
                      </div>

                      <div className="space-y-3">
                        {leaderboard.map((caller) => {
                          const totalAssigned = stats?.assigned || 1;
                          const percent = Math.round(((caller.assigned_leads || 0) / totalAssigned) * 100);

                          return (
                            <div key={caller.id} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-white">{caller.name}</span>
                                <span className="text-slate-400 font-mono">
                                  {caller.assigned_leads} leads ({percent}% share)
                                </span>
                              </div>
                              <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                                <div
                                  style={{ width: `${percent}%` }}
                                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ----------------- SUB-VIEW C: TELECALLER DAILY CALLING DESK ----------------- */}
              {isCaller && (
                <div className="space-y-6">
                  {/* HERO ROW: SPEED DIAL NEXT LEAD TO CALL */}
                  {(() => {
                    const nextUncalledLead = leads.find((l) => l.status === 'NEW') || leads[0];
                    if (nextUncalledLead && (statusFilter === 'NEW' || leads.some((l) => l.status === 'NEW'))) {
                      const phoneVal = validateIndianPhone(nextUncalledLead.phone);
                      return (
                        <div className="glass-panel p-6 rounded-3xl border border-emerald-500/50 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-indigo-950/40 shadow-2xl relative overflow-hidden animate-fade-in">
                          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-mono font-extrabold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5 animate-pulse">
                                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                                  ⚡ NEXT LEAD IN QUEUE
                                </span>
                                <span className="text-xs text-slate-400">
                                  {stats?.newLeads ?? leads.length} Leads Remaining
                                </span>
                              </div>
                              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                                {nextUncalledLead.name}
                              </h3>
                              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                                <span className="font-mono text-indigo-300 bg-slate-900/90 border border-slate-800 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                                  <Phone className="w-3.5 h-3.5 text-indigo-400" />
                                  {phoneVal.formattedDisplay !== 'N/A' ? phoneVal.formattedDisplay : nextUncalledLead.phone}
                                </span>
                                {nextUncalledLead.city && (
                                  <span className="text-slate-400">📍 {nextUncalledLead.city}</span>
                                )}
                                {nextUncalledLead.category && (
                                  <span className="text-slate-400">• {nextUncalledLead.category}</span>
                                )}
                                <span className="text-amber-400 font-bold">★ {nextUncalledLead.rating || 4.5}</span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                              <button
                                onClick={() => setActiveCallLead(nextUncalledLead)}
                                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-extrabold text-sm flex items-center gap-2.5 shadow-xl shadow-emerald-500/25 transition-all active:scale-95 cursor-pointer ring-2 ring-emerald-400/50"
                              >
                                <PhoneCall className="w-5 h-5" />
                                <span>Dial Lead Now</span>
                              </button>

                              <button
                                onClick={() => {
                                  setActiveTab('leads');
                                  setStatusFilter('NEW');
                                }}
                                className="px-4 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
                              >
                                <span>View Full Calling Queue ({stats?.newLeads ?? leads.length}) &rarr;</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    } else {
                      return (
                        <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 text-center space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto shadow-inner">
                            <CheckCircle2 className="w-6 h-6" />
                          </div>
                          <div>
                            <h4 className="text-lg font-bold text-white">🎉 All Calls Completed! Queue is Empty</h4>
                            <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                              You have contacted all fresh leads in your queue. Check scheduled callbacks or request new lead assignments.
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                            <button
                              onClick={() => setActiveTab('callbacks')}
                              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                            >
                              View Callbacks ({followups.length})
                            </button>
                            <button
                              onClick={() => setActiveTab('leaderboard')}
                              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                            >
                              Call History & Notes
                            </button>
                          </div>
                        </div>
                      );
                    }
                  })()}

                  {/* 2 CLEAN SIDE-BY-SIDE CARDS: TODAY'S LIVE vs YESTERDAY'S SUMMARY */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* LEFT CARD: TODAY'S PERFORMANCE */}
                    <div className="glass-panel p-5 rounded-3xl border border-sky-500/30 bg-gradient-to-br from-sky-950/30 via-slate-900 to-slate-950 space-y-4 shadow-xl">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
                            <Calendar className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-base font-bold text-white flex items-center gap-2">
                              <span>📅 Today's Live Performance</span>
                            </h4>
                            <p className="text-xs text-slate-400">Live tracking of today's calls, closed deals, and callbacks</p>
                          </div>
                        </div>

                        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                          {stats?.callsToday || 0} / {stats?.callerTarget?.dailyCallTarget || 50} Calls
                        </span>
                      </div>

                      {/* Today's Daily Call Target Progress Bar */}
                      <div className="space-y-1.5 p-3 rounded-2xl bg-slate-950/70 border border-slate-800">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                            <PhoneCall className="w-3.5 h-3.5 text-sky-400" /> Daily Call Goal
                          </span>
                          <span className="font-mono text-sky-300 font-bold">
                            {Math.round(((stats?.callsToday || 0) / (stats?.callerTarget?.dailyCallTarget || 50)) * 100)}% Complete
                          </span>
                        </div>
                        <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden p-0.5">
                          <div
                            className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.round(((stats?.callsToday || 0) / (stats?.callerTarget?.dailyCallTarget || 50)) * 100))}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                          <span>{stats?.callsToday || 0} calls dialed</span>
                          <span className="text-amber-400 font-medium">
                            {(stats?.callsToday || 0) >= (stats?.callerTarget?.dailyCallTarget || 50)
                              ? '🎉 Daily target completed!'
                              : `${(stats?.callerTarget?.dailyCallTarget || 50) - (stats?.callsToday || 0)} calls remaining`}
                          </span>
                        </div>
                      </div>

                      {/* Today's 3 Metrics Grid */}
                      <div className="grid grid-cols-3 gap-2.5 pt-1">
                        <div className="p-3 rounded-2xl bg-sky-950/40 border border-sky-800/40 text-center">
                          <span className="text-[11px] text-sky-400 block font-semibold">Calls Dialed</span>
                          <span className="text-xl font-bold text-white font-mono">{stats?.callsToday || 0}</span>
                        </div>

                        <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-800/40 text-center">
                          <span className="text-[11px] text-emerald-400 block font-semibold">Deals Closed</span>
                          <span className="text-xl font-bold text-emerald-300 font-mono">
                            {stats?.callerPeriods?.today?.converted ?? 0}
                          </span>
                          <span className="text-[10px] text-emerald-400/80 block font-mono">
                            ₹{(Number(stats?.callerPeriods?.today?.revenue) || 0).toLocaleString('en-IN')}
                          </span>
                        </div>

                        <div className="p-3 rounded-2xl bg-amber-950/40 border border-amber-800/40 text-center">
                          <span className="text-[11px] text-amber-400 block font-semibold">Callbacks</span>
                          <span className="text-xl font-bold text-amber-300 font-mono">{followups.length}</span>
                          <span className="text-[10px] text-amber-400/80 block">Scheduled</span>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setActiveTab('leads');
                          setStatusFilter('NEW');
                        }}
                        className="w-full py-2.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600 border border-indigo-500/40 text-indigo-200 hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Continue Calling Queue &rarr;</span>
                      </button>
                    </div>

                    {/* RIGHT CARD: YESTERDAY'S SUMMARY */}
                    <div className="glass-panel p-5 rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 space-y-4 shadow-xl">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            <Clock className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="text-base font-bold text-white flex items-center gap-2">
                              <span>⏪ Yesterday's Summary</span>
                            </h4>
                            <p className="text-xs text-slate-400">Review outreach activity and conversion results from yesterday</p>
                          </div>
                        </div>

                        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                          Yesterday Summary
                        </span>
                      </div>

                      {/* Yesterday Highlight Banner */}
                      <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400 font-medium">Calling Activity</span>
                          <span className="text-amber-400 font-bold font-mono">
                            {stats?.callerPeriods?.yesterday?.calls ?? 0} Calls Recorded
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">
                          {Number(stats?.callerPeriods?.yesterday?.calls) > 0
                            ? `You logged ${stats?.callerPeriods?.yesterday?.calls} calls and closed ${stats?.callerPeriods?.yesterday?.converted || 0} deals yesterday.`
                            : 'No call records logged for yesterday.'}
                        </p>
                      </div>

                      {/* Yesterday 3 Metrics Grid */}
                      <div className="grid grid-cols-3 gap-2.5 pt-1">
                        <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-center">
                          <span className="text-[11px] text-slate-400 block font-semibold">Calls Dialed</span>
                          <span className="text-xl font-bold text-white font-mono">
                            {stats?.callerPeriods?.yesterday?.calls ?? 0}
                          </span>
                        </div>

                        <div className="p-3 rounded-2xl bg-emerald-950/30 border border-emerald-800/40 text-center">
                          <span className="text-[11px] text-emerald-400 block font-semibold">Deals Won</span>
                          <span className="text-xl font-bold text-emerald-300 font-mono">
                            {stats?.callerPeriods?.yesterday?.converted ?? 0}
                          </span>
                          <span className="text-[10px] text-emerald-400/80 block font-mono">
                            ₹{(Number(stats?.callerPeriods?.yesterday?.revenue) || 0).toLocaleString('en-IN')}
                          </span>
                        </div>

                        <div className="p-3 rounded-2xl bg-purple-950/30 border border-purple-800/40 text-center">
                          <span className="text-[11px] text-purple-400 block font-semibold">Revenue Generated</span>
                          <span className="text-base font-bold text-purple-300 font-mono">
                            ₹{(Number(stats?.callerPeriods?.yesterday?.revenue) || 0).toLocaleString('en-IN')}
                          </span>
                          <span className="text-[10px] text-purple-400/80 block">Collection</span>
                        </div>
                      </div>

                      <button
                        onClick={() => setActiveTab('leaderboard')}
                        className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                        <span>View Call History & Discussion Notes &rarr;</span>
                      </button>
                    </div>
                  </div>

                  {/* MONTHLY SALARY & 5x REVENUE TARGET METER */}
                  {stats?.callerTarget && (
                    <div className="glass-panel p-5 rounded-3xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/40 via-purple-950/20 to-slate-950 space-y-4 shadow-xl">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                            <Target className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-base font-bold text-white">Monthly Target & 5x Revenue Meter</h4>
                              <span className="text-[10px] text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded-full border border-purple-500/30 font-bold">
                                {stats.callerTarget.multiplier}x Salary Target
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Monthly Salary: ₹{stats.callerTarget.salary.toLocaleString('en-IN')} • 
                              Target Quota: <span className="text-amber-400 font-bold">₹{stats.callerTarget.monthlyRevenueTarget.toLocaleString('en-IN')}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm">
                            {stats.callerTarget.monthlyRevenueTarget > 0 
                              ? `${Math.round(((stats.callerTarget.monthRevenue || 0) / stats.callerTarget.monthlyRevenueTarget) * 100)}% Target Achieved`
                              : '0%'}
                          </span>
                        </div>
                      </div>

                      {/* Large Clean Meter */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                            <IndianRupee className="w-4 h-4" /> Month-To-Date Collection: ₹{(stats.callerTarget.monthRevenue || 0).toLocaleString('en-IN')}
                          </span>
                          <span className="font-mono text-slate-300">
                            Target: ₹{stats.callerTarget.monthlyRevenueTarget.toLocaleString('en-IN')}
                          </span>
                        </div>

                        <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-800 p-0.5">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500 rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.min(
                                100,
                                stats.callerTarget.monthlyRevenueTarget > 0
                                  ? Math.round(((stats.callerTarget.monthRevenue || 0) / stats.callerTarget.monthlyRevenueTarget) * 100)
                                  : 0
                              )}%`,
                            }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>{Math.round(((stats.callerTarget.monthRevenue || 0) / stats.callerTarget.monthlyRevenueTarget) * 100)}% target completed</span>
                          <span className="text-amber-400 font-semibold">
                            {(stats.callerTarget.monthRevenue || 0) >= stats.callerTarget.monthlyRevenueTarget
                              ? '🏆 5x Monthly Target Achieved!'
                              : `₹${Math.max(0, stats.callerTarget.monthlyRevenueTarget - (stats.callerTarget.monthRevenue || 0)).toLocaleString('en-IN')} remaining`}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* URGENT CALLBACKS CARD */}
                  {followups.length > 0 && (
                    <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-white flex items-center gap-2">
                          <Clock className="w-4 h-4 text-amber-400" />
                          Today's Scheduled Callbacks ({followups.length})
                        </h4>
                        <button
                          onClick={() => setActiveTab('callbacks')}
                          className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
                        >
                          View All Follow-ups &rarr;
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {followups.slice(0, 4).map((fu, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3 hover:border-slate-700 transition-colors"
                          >
                            <div className="overflow-hidden">
                              <p className="text-xs font-bold text-white truncate">{fu.name}</p>
                              <p className="text-[11px] text-slate-400 font-mono">{fu.phone}</p>
                              {fu.notes && (
                                <p className="text-[10px] text-amber-400/90 italic truncate mt-0.5">
                                  &ldquo;{fu.notes}&rdquo;
                                </p>
                              )}
                            </div>
                            <button
                              onClick={() => setActiveCallLead(fu)}
                              className="shrink-0 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md active:scale-95 cursor-pointer"
                            >
                              Call Now
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ===================== TAB 2: LEAD RADAR SCRAPER ===================== */}
          {activeTab === 'radar' && isManagement && (
            <div className="space-y-6 animate-fade-in">


              {/* API Notice Banner if Places API key is restricted */}
              {apiError && (
                <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-lg">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      <ShieldAlert className="w-5 h-5 shrink-0" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold text-sm text-amber-300">Google Places API Notice</p>
                      <p className="text-amber-200/90 leading-relaxed">
                        High-yield mock dataset active. To connect live Google Places searches, enable the Places API in Google Cloud Console.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Search Bar */}
              <SearchBar
                onSearch={onSearch}
                filters={radarFilters}
                onFilterChange={onFilterChange}
                isLoading={isRadarLoading}
                totalResultsCount={radarLeads.length}
              />

              {/* Highlighted Live Fetching & Real-Time Website Audit Banner */}
              {(auditProgress || isRadarLoading) && (
                <div className="relative overflow-hidden p-4 rounded-2xl bg-gradient-to-r from-indigo-950/90 via-slate-900 to-purple-950/90 border-2 border-indigo-400/80 shadow-2xl shadow-indigo-500/30 animate-fade-in">
                  {/* Glowing ambient background blur */}
                  <div className="absolute -top-12 -left-12 w-40 h-40 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
                  <div className="absolute -bottom-12 -right-12 w-40 h-40 bg-purple-500/20 rounded-full blur-2xl pointer-events-none" />

                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-400/50 shadow-inner shrink-0">
                        <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                        <span className="absolute -top-1 -right-1 flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-white text-sm tracking-wide">
                            ⚡ Live Real-Time Website Auditor
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold font-mono uppercase tracking-wider animate-pulse">
                            {auditProgress ? 'Auditing Websites' : 'Fetching Leads'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                          {auditProgress
                            ? 'Auditing client websites in background for 404 broken links, mobile responsiveness & SEO tags...'
                            : 'Scanning and retrieving verified business leads from Google Maps radar...'}
                        </p>
                      </div>
                    </div>

                    {auditProgress ? (
                      <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm">
                          {Math.round((auditProgress.completed / Math.max(1, auditProgress.total)) * 100)}%
                        </span>
                        <div className="font-mono font-extrabold bg-indigo-600/40 px-3.5 py-1.5 rounded-xl border border-indigo-400/60 text-white text-xs shadow-md">
                          {auditProgress.completed} / {auditProgress.total} Websites Checked
                        </div>
                      </div>
                    ) : (
                      <div className="shrink-0 font-mono font-bold bg-indigo-600/30 px-3 py-1.5 rounded-xl border border-indigo-500/40 text-indigo-200 text-xs flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping"></span>
                        <span>Retrieving Data...</span>
                      </div>
                    )}
                  </div>

                  {/* High-visibility Live Progress Bar */}
                  {auditProgress && auditProgress.total > 0 && (
                    <div className="relative z-10 w-full h-2 bg-slate-950/80 rounded-full overflow-hidden border border-indigo-500/30 mt-3 p-0.5">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 via-indigo-400 to-emerald-400 rounded-full transition-all duration-300 shadow-md shadow-indigo-500/50"
                        style={{
                          width: `${Math.min(100, Math.round((auditProgress.completed / Math.max(1, auditProgress.total)) * 100))}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Scraper Stats Cards */}
              <LeadStats leads={radarLeads} isLoading={isRadarLoading} />

              {/* High-density Scraper Results Table */}
              <LeadTable
                leads={radarLeads}
                filters={radarFilters}
                onReaudit={onReaudit}
                isReauditingId={isReauditingId}
                isLoading={isRadarLoading}
                onRemoveSavedLeads={onRemoveSavedRadarLeads}
                onSwitchToCrm={() => {
                  setActiveTab('leads');
                  handleRefreshAll();
                }}
              />
            </div>
          )}

          {/* ===================== TAB 3: MASTER LEAD MANAGEMENT ===================== */}
          {activeTab === 'leads' && (
            <div className="space-y-4 animate-fade-in">
              {/* TOP STORAGE & DIRECT REFERRAL BAR */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-900/95 border border-slate-800 shadow-xl">
                {/* Storage Pillars (Callers only see Active & Direct; Management sees Archive & Blacklist too) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => {
                      setLeadView('ACTIVE');
                      setStatusFilter('ALL');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      leadView === 'ACTIVE'
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-600/25'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    <span>🔥 {isCaller ? 'My Active Queue' : 'Active Pipeline'}</span>
                  </button>

                  <button
                    onClick={() => {
                      setLeadView('DIRECT_ONLY');
                      setStatusFilter('ALL');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      leadView === 'DIRECT_ONLY'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/25'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5 text-amber-300" />
                    <span>🌟 Direct Clients</span>
                  </button>

                  {isManagement && (
                    <>
                      <button
                        onClick={() => {
                          setLeadView('ARCHIVED');
                          setStatusFilter('ALL');
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                          leadView === 'ARCHIVED'
                            ? 'bg-slate-700 text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>🧊 Cold Archive</span>
                      </button>

                      <button
                        onClick={() => {
                          setLeadView('BLACKLIST');
                          setStatusFilter('ALL');
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                          leadView === 'BLACKLIST'
                            ? 'bg-rose-950/80 border border-rose-500/40 text-rose-300 shadow-sm'
                            : 'text-slate-500 hover:text-rose-400 hover:bg-slate-800'
                        }`}
                      >
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                        <span>🚫 DND Blacklist</span>
                      </button>
                    </>
                  )}
                </div>

                {/* Right Action: Add Direct Client, CSV Import/Export & View Layout Switcher */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Export CSV Button (Management Only) */}
                  {isManagement && (
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
                      title="Export filtered leads to Excel/CSV"
                    >
                      <Download className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="hidden sm:inline">Export CSV</span>
                    </button>
                  )}

                  {/* Import CSV Button (Owner / Manager) */}
                  {isManagement && (
                    <button
                      type="button"
                      onClick={() => setShowCsvImportModal(true)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/40 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
                      title="Bulk import leads from CSV/Excel"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Import CSV</span>
                    </button>
                  )}

                  {/* + Add Direct Client (Available for All) */}
                  <button
                    type="button"
                    onClick={() => setShowAddDirectModal(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-orange-500/20 active:scale-95 transition-all cursor-pointer"
                    title="Employee / Caller can add direct referral or walk-in client"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>+ Add Direct Client</span>
                  </button>

                  {/* Table vs Kanban Toggle (Management Only) */}
                  {isManagement && (
                    <div className="inline-flex items-center rounded-xl bg-slate-800/90 border border-slate-700 p-0.5 text-xs">
                      <button
                        onClick={() => setViewLayout('TABLE')}
                        className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                          viewLayout === 'TABLE'
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        title="Table View"
                      >
                        <List className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setViewLayout('KANBAN')}
                        className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                          viewLayout === 'KANBAN'
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                        title="Kanban Board View"
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>



              {/* Clean Zero-Inbox Stage Tabs for Callers */}
              {leadView === 'ACTIVE' && isCaller && (
                <div className="flex flex-wrap items-center gap-2 p-2 rounded-2xl bg-slate-900/90 border border-slate-800">
                  <button
                    onClick={() => setStatusFilter('NEW')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                      statusFilter === 'NEW'
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 ring-2 ring-indigo-400'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                    title="Zero-Inbox: Leads move out of this queue once dialed"
                  >
                    <Phone className="w-3.5 h-3.5 text-indigo-300" />
                    <span>⚡ Pending Queue (To Call)</span>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-950/80 font-mono font-bold text-amber-300 border border-amber-500/30">
                      {stats?.newLeads ?? 0}
                    </span>
                  </button>

                  <button
                    onClick={() => setStatusFilter('CALLED')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                      statusFilter === 'CALLED'
                        ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/25 ring-2 ring-sky-400'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-300" />
                    <span>✅ Completed Calls</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-950/70 font-mono font-bold">
                      {stats?.called ?? 0}
                    </span>
                  </button>

                  <button
                    onClick={() => setStatusFilter('INTERESTED')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                      statusFilter === 'INTERESTED'
                        ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/25 ring-2 ring-purple-400'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                    <span>⭐ Interested & Deals</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-950/70 font-mono font-bold">
                      {(stats?.interested ?? 0) + (stats?.converted ?? 0)}
                    </span>
                  </button>

                  <button
                    onClick={() => setStatusFilter('CALLBACK')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                      statusFilter === 'CALLBACK'
                        ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/25 ring-2 ring-amber-400'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-300" />
                    <span>⏰ Scheduled Callbacks</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-950/70 font-mono font-bold">
                      {stats?.callback ?? 0}
                    </span>
                  </button>

                  <button
                    onClick={() => setStatusFilter('ALL')}
                    className={`px-4 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                      statusFilter === 'ALL'
                        ? 'bg-slate-800 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <span>📋 All Leads ({stats?.activeLeads ?? stats?.totalLeads ?? 0})</span>
                  </button>
                </div>
              )}


              {/* Controls Header */}
              <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                {/* Search & Filters */}
                <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                  {/* Search Bar */}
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

                  {/* Defect Category Filter */}
                  <select
                    value={defectFilter}
                    onChange={(e) => setDefectFilter(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                  >
                    <option value="ALL">All Defect Types</option>
                    <option value="NO_WEBSITE">🔴 No Website Listed</option>
                    <option value="BROKEN_WEBSITE">🟠 Broken / 404 Site</option>
                    <option value="POOR_SEO">🟡 Poor SEO (&lt;50)</option>
                    <option value="HEALTHY">🟢 Healthy Website</option>
                  </select>

                  {/* Status Filter for Management */}
                  {isManagement && (
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                    >
                      <option value="ALL">All Dispositions / Statuses</option>
                      <option value="NEW">⚡ Fresh / New</option>
                      <option value="CALLED">📞 Dialed</option>
                      <option value="INTERESTED">⭐ Interested</option>
                      <option value="CALLBACK">⏰ Callback</option>
                      <option value="CONVERTED">🎉 Converted</option>
                      <option value="NOT_INTERESTED">❌ Not Interested</option>
                      <option value="WRONG_NUMBER">🚫 Wrong Number</option>
                    </select>
                  )}

                  {/* Caller Filter for Management */}
                  {isManagement && (
                    <select
                      value={callerFilter}
                      onChange={(e) => setCallerFilter(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                    >
                      <option value="UNASSIGNED">📥 Unassigned Pool ({stats?.unassigned || 0})</option>
                      <option value="ALL">🌐 All Leads (Assigned + Unassigned)</option>
                      {callers.map((c) => (
                        <option key={c.id} value={c.id}>
                          👤 {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Actions & Auto Calling Queue */}
                <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
                  {/* Auto Calling Queue (For Telecallers Only) */}
                  {isCaller && leads.length > 0 && (
                    <button
                      onClick={startCallingQueue}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-600/25 transition-all active:scale-95 cursor-pointer"
                      title="Automatically open calling cockpit with script & objections"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>🚀 Start Calling Queue</span>
                    </button>
                  )}

                  {isManagement && (
                    <button
                      onClick={() => setShowAssignModal(true)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{selectedLeadIds.length > 0 ? `Assign Selected (${selectedLeadIds.length})` : '🎯 Assign by Defect / Skill'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Data Presentation: Kanban Board or Table */}
              {viewLayout === 'KANBAN' ? (
                <CrmKanbanBoard
                  leads={leads}
                  onCallLead={setActiveCallLead}
                  isLoading={isLoading}
                />
              ) : (
                /* Data Table */
                <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-900/90 text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-300">
                        {isManagement && (
                          <th className="p-3.5 w-10 text-center">
                            <input
                              type="checkbox"
                              checked={selectedLeadIds.length > 0 && selectedLeadIds.length === leads.length}
                              onChange={toggleSelectAll}
                              className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                            />
                          </th>
                        )}
                        <th className="p-3.5 min-w-[260px] lg:min-w-[320px]">
                          <span className="text-white font-bold">Business / Lead Details</span>
                        </th>
                        <th className="p-3.5 w-36 min-w-[140px] whitespace-nowrap">Contact Phone</th>
                        <th className="p-3.5 min-w-[150px] max-w-[190px]">Location & Category</th>
                        <th className="p-3.5 w-28 min-w-[110px] whitespace-nowrap">Google Rating</th>
                        <th className="p-3.5 w-32 min-w-[120px] whitespace-nowrap">Call Status</th>
                        <th className="p-3.5 w-36 min-w-[140px] text-right whitespace-nowrap">Calling Action</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-800/60 text-sm text-slate-300">
                      {isLoading ? (
                        <tr>
                          <td colSpan={isManagement ? 7 : 6} className="p-12 text-center text-slate-400">
                            <RotateCw className="w-6 h-6 animate-spin mx-auto text-indigo-400 mb-2" />
                            <span>Loading leads from MySQL...</span>
                          </td>
                        </tr>
                      ) : leads.length === 0 ? (
                        <tr>
                          <td colSpan={isManagement ? 7 : 6} className="p-12 text-center text-slate-400 space-y-3">
                            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto shadow-inner">
                              <CheckCircle2 className="w-6 h-6" />
                            </div>
                            {isCaller ? (
                              <div>
                                <p className="font-bold text-white text-base">Calling Queue Empty / No Leads Found</p>
                                <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                                  Your calling queue is complete or no leads match this filter. Contact your manager to assign new leads.
                                </p>
                              </div>
                            ) : (
                              <>
                                <div>
                                  <p className="font-bold text-white text-base">
                                    {callerFilter === 'UNASSIGNED'
                                      ? 'Unassigned Pool is Empty (All Leads Assigned to Team)'
                                      : 'No Leads Found Matching Filters'}
                                  </p>
                                  <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                                    {callerFilter === 'UNASSIGNED'
                                      ? `All ${stats?.assigned || 0} leads are assigned to team members. Select 'All Leads' or discover new leads with Radar.`
                                      : 'No leads match your selected status or caller filter. Reset filters to view all records.'}
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                                  {callerFilter === 'UNASSIGNED' ? (
                                    <button
                                      onClick={() => setCallerFilter('ALL')}
                                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md cursor-pointer"
                                    >
                                      View All Leads ({stats?.totalLeads || 0})
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setCallerFilter('ALL');
                                        setStatusFilter('ALL');
                                        setDefectFilter('ALL');
                                        setSearchQuery('');
                                      }}
                                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md cursor-pointer"
                                    >
                                      Reset All Filters
                                    </button>
                                  )}
                                  <button
                                    onClick={() => setActiveTab('assignments')}
                                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs transition-all shadow-md cursor-pointer"
                                  >
                                    Assigned Work Desk ({stats?.assigned || 0})
                                  </button>
                                  <button
                                    onClick={() => setActiveTab('radar')}
                                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-all border border-slate-700 cursor-pointer"
                                  >
                                    Radar Scraper
                                  </button>
                                </div>
                              </>
                            )}
                          </td>
                        </tr>
                      ) : (
                        leads.map((lead) => {
                          const isSelected = selectedLeadIds.includes(lead.id);
                          const phoneVal = validateIndianPhone(lead.phone);
                          const isHot = lead.lead_score === 'HOT' || lead.lead_type === 'NO_WEBSITE' || lead.lead_type === 'BROKEN_WEBSITE';

                          return (
                            <tr
                              key={lead.id}
                              className={`transition-colors ${
                                isSelected ? 'bg-indigo-950/20' : 'hover:bg-slate-900/60'
                              }`}
                            >
                              {/* Selection Checkbox */}
                              {isManagement && (
                                <td className="p-3.5 text-center">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleSelectLead(lead.id)}
                                    className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                                  />
                                </td>
                              )}

                              {/* Name & Website & Owner & Last Conversation Memory */}
                              <td className="p-3.5 min-w-[260px] lg:min-w-[320px]">
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-white text-[15px] sm:text-base leading-snug">
                                      {lead.name}
                                    </span>
                                    {lead.source === 'DIRECT_REFERRAL' && (
                                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 inline-flex items-center gap-1">
                                        <Award className="w-3 h-3 text-amber-400" />
                                        <span>Direct ({lead.created_by_name || 'Staff'})</span>
                                      </span>
                                    )}
                                    {parseFloat(lead.deal_value) > 0 && (
                                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-0.5">
                                        💰 ₹{parseFloat(lead.deal_value).toLocaleString('en-IN')}
                                      </span>
                                    )}
                                    {isHot && (
                                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 inline-flex items-center gap-0.5">
                                        🔥 HOT
                                      </span>
                                    )}
                                  </div>

                                  {lead.owner_name && (
                                    <div className="text-[11px] text-amber-300 font-medium flex items-center gap-1">
                                      <span>👤</span> <span>{lead.owner_name}</span>
                                    </div>
                                  )}

                                  {(lead.assigned_caller_name || lead.caller_name) && (
                                    <div className="text-[11px] text-indigo-300 font-medium flex items-center gap-1">
                                      <UserCheck className="w-3 h-3 text-indigo-400" />
                                      <span>Caller: {lead.assigned_caller_name || lead.caller_name}</span>
                                    </div>
                                  )}

                                  {lead.website_url ? (
                                    <a
                                      href={lead.website_url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[11px] text-indigo-400 hover:underline flex items-center gap-1 mt-0.5"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      <span>{lead.website_url.replace(/^https?:\/\//, '').split('/')[0]}</span>
                                    </a>
                                  ) : (
                                    <span className="text-[10px] text-red-400 font-mono block">
                                      No Website (Pitch New Portal)
                                    </span>
                                  )}

                                  {/* Previous Discussion Snippet (Prevents Repeat Calls) */}
                                  {lead.last_call_notes && (
                                    <div className="mt-1.5 text-[10px] text-slate-300 bg-slate-900/90 border border-slate-800 rounded-lg p-1.5 flex items-start gap-1 max-w-xs shadow-sm">
                                      <MessageSquare className="w-3 h-3 text-indigo-400 shrink-0 mt-0.5" />
                                      <span className="truncate italic text-slate-300">
                                        &ldquo;{lead.last_call_notes}&rdquo;
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </td>

                              {/* Phone with Verified Mobile & WhatsApp Direct */}
                              <td className="p-3.5 font-mono text-slate-300 whitespace-nowrap">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5">
                                    <a
                                      href={`tel:${phoneVal.cleanNumber || lead.phone}`}
                                      className="hover:text-indigo-400 flex items-center gap-1 text-xs"
                                    >
                                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                                      <span>{phoneVal.formattedDisplay !== 'N/A' ? phoneVal.formattedDisplay : lead.phone}</span>
                                    </a>

                                    {phoneVal.isMobile && (
                                      <a
                                        href={getWhatsAppUrl(lead)}
                                        target="_blank"
                                        rel="noreferrer"
                                        title="Direct WhatsApp Pitch"
                                        className="p-1 rounded bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 transition-all cursor-pointer"
                                      >
                                        <MessageSquare className="w-3.5 h-3.5 fill-current" />
                                      </a>
                                    )}
                                  </div>

                                  <div>
                                    {phoneVal.isMobile ? (
                                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 inline-block">
                                        📱 Verified Mobile
                                      </span>
                                    ) : phoneVal.isLandline ? (
                                      <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 inline-block">
                                        ☎️ Landline
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </td>

                              {/* City & Category */}
                              <td className="p-3.5">
                                <span className="text-slate-200 block font-medium">
                                  {lead.city || 'Patna'}
                                </span>
                                <span className="text-[10px] text-slate-500 block">
                                  {lead.category || 'General'}
                                </span>
                              </td>

                              {/* Rating */}
                              <td className="p-3.5">
                                <div className="flex items-center gap-1 text-amber-400 font-semibold text-xs">
                                  <span>★</span>
                                  <span>{lead.rating || '0.0'}</span>
                                  <span className="text-slate-500 text-[10px]">
                                    ({lead.review_count || 0})
                                  </span>
                                </div>
                              </td>

                                {/* Status */}
                                <td className="p-3.5"><LeadStatusBadge status={lead.status} /></td>

                              {/* Action */}
                              <td className="p-3.5 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedQuoteLead(lead)}
                                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs transition-all cursor-pointer"
                                    title="Generate Branded PDF Quotation / Proposal"
                                  >
                                    <FileText className="w-4 h-4 text-indigo-400" />
                                  </button>

                                  {lead.status === 'CONVERTED' ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Won
                                    </span>
                                  ) : lead.status === 'NOT_INTERESTED' ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 text-xs">
                                      Closed
                                    </span>
                                  ) : (
                                    <button
                                      onClick={() => setActiveCallLead(lead)}
                                      className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                                    >
                                      <PhoneForwarded className="w-3.5 h-3.5" />
                                      <span>{lead.status === 'NEW' ? 'Log Call' : 'Update Call'}</span>
                                    </button>
                                  )}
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
                <div className="p-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 bg-slate-900/40">
                  <div>
                    Showing{' '}
                    <span className="font-semibold text-white">
                      {(pagination.page - 1) * pagination.limit + 1}
                    </span>{' '}
                    to{' '}
                    <span className="font-semibold text-white">
                      {Math.min(pagination.page * pagination.limit, pagination.total)}
                    </span>{' '}
                    of <span className="font-semibold text-white">{pagination.total}</span> leads
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page <= 1}
                      className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-2 font-mono text-white">
                      {pagination.page} / {pagination.totalPages}
                    </span>
                    <button
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={pagination.page >= pagination.totalPages}
                      className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              )}
            </div>
          )}

          {/* ===================== TAB: ALL ASSIGNED WORK & DISTRIBUTION DESK ===================== */}
          {activeTab === 'assignments' && isManagement && (
            <CrmAssignmentsTab
              onGoToUnassignedPool={() => {
                setActiveTab('leads');
                setCallerFilter('UNASSIGNED');
                setStatusFilter('ALL');
              }}
              onOpenAssignModal={(reassignLeadIds) => {
                setSelectedLeadIds(reassignLeadIds);
                setShowAssignModal(true);
              }}
              callers={callers}
              initialCallerFilter={targetCallerFilter}
            />
          )}

          {/* ===================== TAB 4: TEAM & STAFF MANAGEMENT ===================== */}
          {activeTab === 'team' && isManagement && (
            <CrmTeamTab
              teamMembers={teamMembers}
              isOwner={isOwner}
              onAddStaff={() => setShowAddStaffModal(true)}
              onEditStaff={(member) => setEditingStaffMember(member)}
              onRefreshTeam={fetchTeam}
              onToggleStatus={handleToggleStaffStatus}
              onViewQueue={(userId) => {
                setTargetCallerFilter(String(userId));
                setActiveTab('assignments');
              }}
              onDeleteStaff={(member) => setSelectedDeleteMember(member)}
              visiblePasswords={visiblePasswords}
              onTogglePasswordVisibility={togglePasswordVisibility}
              onCopy={copyToClipboard}
              copiedField={copiedField}
            />
          )}

          {/* ===================== TAB 5: TEAM LEADERBOARD ===================== */}
          {activeTab === 'leaderboard' && (
            <CrmLeaderboardTab
              leaderboard={leaderboard}
              isOwnerOrManager={isManagement}
            />
          )}

          {/* ===================== TAB 6: SCHEDULED CALLBACKS ===================== */}
          {activeTab === 'callbacks' && (
            <CrmCallbacksTab
              followups={followups}
              onDialAndLog={(lead) => setActiveCallLead(lead)}
            />
          )}

          {/* ===================== TAB 7: SYSTEM & DB CONFIG ===================== */}
          {activeTab === 'settings' && (
            <div className="space-y-6 animate-fade-in">
              {/* 1-Click Database SQL Backup Download */}
              <CrmDatabaseBackupCard totalLeadsCount={stats?.totalLeads ?? stats?.total ?? pagination?.total ?? 0} />

              {/* Enterprise Data Cleanup Hub & 11-Day Vault with 90-Minute Cooldown */}
              <CrmDataCleanupVault />

              {/* Clean System Health Status Card */}
              <div className="glass-panel p-5 rounded-2xl border border-emerald-500/30 bg-emerald-950/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-white">System Diagnostics & Security Health</h4>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        🟢 All Systems Good 100%
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      MySQL Database Live • Lead Radar Scraper Active • 11-Day Vault Protected
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-mono text-emerald-400 font-semibold px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Healthy & Operational</span>
                  </span>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Call Disposition Modal with Auto-Queue Advance */}
      {activeCallLead && (
        <CallDispositionModal
          isOpen={!!activeCallLead}
          lead={activeCallLead}
          onClose={() => setActiveCallLead(null)}
          onSubmitSuccess={() => {
            if (isCaller && statusFilter === 'NEW' && activeCallLead) {
              setLeads((prev) => prev.filter((l) => l.id !== activeCallLead.id));
            }
            handleRefreshAll();
          }}
          hasNextLead={(() => {
            const idx = leads.findIndex((l) => l.id === activeCallLead.id);
            return idx !== -1 && idx < leads.length - 1;
          })()}
          onNextLead={() => {
            const idx = leads.findIndex((l) => l.id === activeCallLead.id);
            const nextLead = idx !== -1 && idx < leads.length - 1 ? leads[idx + 1] : null;
            if (isCaller && statusFilter === 'NEW' && activeCallLead) {
              setLeads((prev) => prev.filter((l) => l.id !== activeCallLead.id));
            }
            setActiveCallLead(nextLead);
            handleRefreshAll();
          }}
        />
      )}

      {/* Bulk Assign Leads Modal */}
      {showAssignModal && (
        <AssignLeadsModal
          isOpen={showAssignModal}
          leadIds={selectedLeadIds}
          allLeads={leads}
          callers={callers}
          onClose={() => setShowAssignModal(false)}
          onAssignSuccess={(assignedIds) => {
            setShowAssignModal(false);
            const idsToRemove = assignedIds && assignedIds.length > 0 ? assignedIds : selectedLeadIds;
            // IMMEDIATELY remove assigned leads from the current list in view!
            setLeads((prev) => prev.filter((l) => !idsToRemove.includes(l.id)));
            setSelectedLeadIds([]);
            handleRefreshAll();
          }}
        />
      )}

      {/* Add New Staff / Employee Modal */}
      {showAddStaffModal && (
        <AddEmployeeModal
          isOpen={showAddStaffModal}
          onClose={() => setShowAddStaffModal(false)}
          onSuccess={() => {
            fetchTeam();
            fetchStats();
          }}
        />
      )}

      {/* Edit Staff / Employee Modal */}
      {editingStaffMember && (
        <EditEmployeeModal
          isOpen={!!editingStaffMember}
          member={editingStaffMember}
          onClose={() => setEditingStaffMember(null)}
          onSuccess={() => {
            setEditingStaffMember(null);
            fetchTeam();
            fetchStats();
          }}
        />
      )}

      {/* Add Direct Client / Referral Modal */}
      {showAddDirectModal && (
        <AddDirectClientModal
          isOpen={showAddDirectModal}
          currentUser={currentUser}
          onClose={() => setShowAddDirectModal(false)}
          onSuccess={() => {
            fetchStats();
            fetchLeads(1);
          }}
        />
      )}

      {/* Delete Staff & Reassign Leads Modal */}
      {selectedDeleteMember && (
        <DeleteStaffModal
          isOpen={!!selectedDeleteMember}
          member={selectedDeleteMember}
          otherCallers={teamMembers.filter((m) => m.id !== selectedDeleteMember?.id && m.role !== 'OWNER')}
          onClose={() => setSelectedDeleteMember(null)}
          onSuccess={() => {
            setSelectedDeleteMember(null);
            fetchTeam();
            fetchStats();
            fetchLeads(1);
          }}
        />
      )}

      {/* Bulk CSV / Excel Import Modal */}
      {showCsvImportModal && (
        <CsvImportModal
          isOpen={showCsvImportModal}
          onClose={() => setShowCsvImportModal(false)}
          onImportSuccess={() => {
            fetchStats();
            fetchLeads(1);
          }}
        />
      )}

      {/* 1-Click Printable / PDF Quotation Modal */}
      {selectedQuoteLead && (
        <QuotationModal
          isOpen={!!selectedQuoteLead}
          lead={selectedQuoteLead}
          onClose={() => setSelectedQuoteLead(null)}
          onSelectPackage={() => {
            fetchLeads(pagination.page);
            fetchStats();
          }}
        />
      )}
    </div>
  );
};
