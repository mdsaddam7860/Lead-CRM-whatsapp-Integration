'use client';

import React, { useState, useEffect } from 'react';
import { CrmPortal } from '@/components/crm/CrmPortal';
import { Lead, LeadFilters, AuditResult } from '@/lib/types';
import { UserSession } from '@/lib/auth';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  PhoneCall,
  Loader2,
  Sparkles,
  ShieldCheck,
  UserCheck,
  Database,
  ArrowRight,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { FontSizeController } from '@/components/FontSizeController';

export default function Home() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  // Single Login Form states
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Radar Scraper states
  const [radarLeads, setRadarLeads] = useState<Lead[]>([]);
  const [isRadarLoading, setIsRadarLoading] = useState<boolean>(false);
  const [isMock, setIsMock] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isReauditingId, setIsReauditingId] = useState<string | null>(null);
  const [auditProgress, setAuditProgress] = useState<{ completed: number; total: number } | null>(null);

  const [radarFilters, setRadarFilters] = useState<LeadFilters>({
    noWebsite: true,
    brokenWebsite: true,
    expiredDomain: true,
    poorSeo: true,
    healthy: false, // By default only hot defect leads are active & saved
    minRating: 0,
    minReviews: 0,
    searchQuery: '',
  });

  // Check auth session on load (hidden check for existing session)
  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setCurrentUser(data.user);
        } else {
          setCurrentUser(null);
        }
      })
      .catch(() => {
        setCurrentUser(null);
      })
      .finally(() => {
        setIsInitializing(false);
      });
  }, []);

  // Fast Instant load: restore cached leads or trigger live search
  useEffect(() => {
    try {
      const cached = sessionStorage.getItem('lead_radar_cached_leads');
      if (cached) {
        const parsed = JSON.parse(cached);
        // Ensure cached leads are not old mock data
        if (Array.isArray(parsed) && parsed.length > 0 && !parsed.some((l: any) => l.address?.includes('Boring Road') || l.address?.includes('Kankarbagh'))) {
          setRadarLeads(parsed);
          return;
        } else {
          sessionStorage.removeItem('lead_radar_cached_leads');
        }
      }
    } catch {}
    // Fetch 100% real leads on initial mount
    handleSearch({ location: 'Noida', niche: 'School', deepSearch: false });
  }, []);

  // Single unified login submit handler
  // Hidden role check: backend checks credentials against MySQL and returns the user's role
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setLoginError('Please enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    setLoginError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();

      if (data.success && data.user) {
        // Automatically routed according to user.role (hidden detection)
        setCurrentUser(data.user);
      } else {
        setLoginError(data.error || 'Invalid email or password.');
      }
    } catch (err: any) {
      setLoginError('Network connection error. Please verify database connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSearch = async (params: { location: string; niche: string; deepSearch: boolean }) => {
    setIsRadarLoading(true);
    setApiError(null);
    try {
      localStorage.setItem('lead_radar_last_search', JSON.stringify(params));
    } catch {}
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      const data = await res.json();
      if (data.success && Array.isArray(data.leads) && data.leads.length > 0) {
        setRadarLeads(data.leads);
        setIsMock(data.isMock || false);
        try {
          sessionStorage.setItem('lead_radar_cached_leads', JSON.stringify(data.leads));
        } catch {}
        if (data.apiError) {
          setApiError(data.apiError);
        }
        // Auto trigger background live website auditor for real defect detection
        runBackgroundAudits(data.leads);
      } else {
        setRadarLeads([]);
        setIsMock(false);
        try {
          sessionStorage.removeItem('lead_radar_cached_leads');
        } catch {}
        if (data.apiError) {
          setApiError(data.apiError);
        } else {
          setApiError('No leads found on Google Places for this search query.');
        }
      }
    } catch (err: any) {
      console.error('Search request error:', err);
      setRadarLeads([]);
      setIsMock(false);
      setApiError('Network connection error when reaching backend search engine.');
    } finally {
      setIsRadarLoading(false);
    }
  };

  // Background live website scanner: audits external sites in small batches without freezing UI
  const runBackgroundAudits = async (leads: Lead[]) => {
    const leadsToAudit = leads.filter(
      (l) => l.websiteUrl && l.websiteUrl.trim().length > 3 && l.audit.statusText === 'Website Linked'
    );

    if (leadsToAudit.length === 0) return;

    setAuditProgress({ completed: 0, total: leadsToAudit.length });

    const BATCH_SIZE = 4;
    let completed = 0;

    for (let i = 0; i < leadsToAudit.length; i += BATCH_SIZE) {
      const slice = leadsToAudit.slice(i, i + BATCH_SIZE);
      const batchPayload = slice.map((l) => ({ id: l.id, url: l.websiteUrl! }));

      try {
        const res = await fetch('/api/audit/batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: batchPayload }),
        });

        const data = await res.json();
        if (data.success && Array.isArray(data.results)) {
          const auditMap = new Map<string, AuditResult>(
            data.results.map((r: any) => [r.id, r.audit as AuditResult])
          );
          setRadarLeads((prev) => {
            const updated: Lead[] = prev.map((lead) => {
              const freshAudit = auditMap.get(lead.id);
              if (freshAudit) {
                return { ...lead, audit: freshAudit };
              }
              return lead;
            });
            try {
              sessionStorage.setItem('lead_radar_cached_leads', JSON.stringify(updated));
            } catch {}
            return updated;
          });
        }
      } catch (err) {
        console.warn('Batch audit chunk error:', err);
      }

      completed += slice.length;
      setAuditProgress({
        completed: Math.min(completed, leadsToAudit.length),
        total: leadsToAudit.length,
      });
    }

    setTimeout(() => {
      setAuditProgress(null);
    }, 3500);
  };

  const handleReaudit = async (leadId: string, websiteUrl: string | null) => {
    setIsReauditingId(leadId);
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: websiteUrl }),
      });
      const data = await res.json();
      if (data.success && data.audit) {
        setRadarLeads((prev) =>
          prev.map((lead) => (lead.id === leadId ? { ...lead, audit: data.audit } : lead))
        );
      }
    } catch (err) {
      console.error('Re-audit error:', err);
    } finally {
      setIsReauditingId(null);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setCurrentUser(null);
      setEmail('');
      setPassword('');
      setLoginError(null);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Switch role directly from CRM if needed
  const handleSwitchRole = async (targetEmail: string, targetPass: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: targetPass }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setCurrentUser(data.user);
      }
    } catch (err) {
      console.error('Switch error:', err);
    }
  };

  // Loading State while verifying session
  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-3" />
        <p className="text-xs text-slate-400 font-medium">Checking authorization session...</p>
      </div>
    );
  }

  const handleRemoveSavedRadarLeads = (placeIds: string[]) => {
    setRadarLeads((prev) => {
      const updated = prev.filter((l) => !placeIds.includes(l.placeId || l.id));
      try {
        sessionStorage.setItem('lead_radar_cached_leads', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // If user is authenticated, render the role-based CRM Workspace
  if (currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 font-sans">
        <CrmPortal
          currentUser={currentUser}
          onLogout={handleLogout}
          onSwitchRole={handleSwitchRole}
          radarLeads={radarLeads}
          isRadarLoading={isRadarLoading}
          isMock={isMock}
          apiError={apiError}
          isReauditingId={isReauditingId}
          auditProgress={auditProgress}
          radarFilters={radarFilters}
          onFilterChange={setRadarFilters}
          onSearch={handleSearch}
          onReaudit={handleReaudit}
          onRemoveSavedRadarLeads={handleRemoveSavedRadarLeads}
        />
      </div>
    );
  }

  // SINGLE UNIFIED LOGIN FORM
  // Automatically detects user's role behind the scenes upon authentication
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 font-sans relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Brand Bar */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <FontSizeController />
        <ThemeToggle />
      </div>

      <div className="glass-panel w-full max-w-md rounded-3xl border border-slate-800 p-8 shadow-2xl space-y-6 relative z-10 animate-fade-in">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 flex items-center justify-center mx-auto shadow-xl shadow-indigo-500/25">
            <PhoneCall className="w-7 h-7 text-white" />
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Lead<span className="text-indigo-400">Admin</span> Portal
            </h1>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              PRO
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Sign in with your email & password. System automatically routes you to your authorized desk.
          </p>
        </div>

        {/* Error Alert */}
        {loginError && (
          <div className="p-3.5 rounded-2xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2.5 animate-shake">
            <div className="w-2 h-2 rounded-full bg-red-400 shrink-0 animate-ping" />
            <span>{loginError}</span>
          </div>
        )}

        {/* Single Unified Login Form */}
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          {/* Email Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-indigo-400" /> Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@radar.com"
                required
                autoComplete="email"
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-indigo-400" /> Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                autoComplete="current-password"
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-4 pr-10 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold rounded-xl py-3 text-xs shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 group"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying credentials & role...</span>
              </>
            ) : (
              <>
                <span>Sign In to Workspace</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        {/* Database & Security Badge */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-indigo-400" />
            <span>Database: <strong className="text-slate-400">lead</strong></span>
          </div>
          <span className="text-emerald-400 font-medium flex items-center gap-1 text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Role Auto-Detect
          </span>
        </div>
      </div>
    </div>
  );
}
