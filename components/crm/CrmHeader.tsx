'use client';

import React from 'react';
import { Menu, RotateCw, Sparkles, TrendingUp, ChevronRight, PhoneCall, ShieldCheck, UserCheck, Users, LogOut, Bell, Database, Globe } from 'lucide-react';
import { UserSession } from '@/lib/auth';
import { ThemeToggle } from '../ThemeToggle';
import { FontSizeController } from '../FontSizeController';
import { CrmTabType } from './CrmSidebar';

interface CrmHeaderProps {
  activeTab: CrmTabType;
  currentUser: UserSession;
  onToggleMobileSidebar: () => void;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  onRefresh: () => void;
  onLogout?: () => void;
  onSwitchRole?: (email: string, pass: string) => void;
  conversionRate?: string;
  totalLeads?: number;
  isRefreshing?: boolean;
  pendingCallbacksCount?: number;
  onNavigateToCallbacks?: () => void;
}

export const CrmHeader: React.FC<CrmHeaderProps> = ({
  activeTab,
  currentUser,
  onToggleMobileSidebar,
  isSidebarCollapsed = false,
  onToggleSidebar,
  onRefresh,
  onLogout,
  onSwitchRole,
  conversionRate = '0.0',
  totalLeads = 0,
  isRefreshing = false,
  pendingCallbacksCount = 0,
  onNavigateToCallbacks,
}) => {
  const getTabTitle = () => {
    switch (activeTab) {
      case 'overview':
        if (currentUser.role === 'OWNER') {
          return { title: 'Owner Executive Control Desk', desc: 'Enterprise overview, funnel revenue pipeline & team activity' };
        } else if (currentUser.role === 'MANAGER') {
          return { title: 'Manager Operations Dashboard', desc: 'Lead allocation pipeline, caller workloads & daily team targets' };
        } else {
          return { title: 'Telecaller Daily Desk', desc: 'My assigned calling queue, today’s calls & scheduled callbacks' };
        }
      case 'radar':
        return { title: 'Lead Radar Scraper', desc: 'Live Google Maps local business scanning, SEO audits & CRM import' };
      case 'leads':
        return {
          title: currentUser.role === 'CALLER' ? 'My Assigned Calling Queue' : 'Master Lead Management & Calling CRM',
          desc: currentUser.role === 'CALLER' ? 'Review assigned leads, dial contacts & log outcomes' : 'Filter, search, assign leads & monitor dispositions',
        };
      case 'assignments':
        return { title: 'All Assigned Work & Distribution Desk', desc: 'Monitor lead allocations across callers, volume share & live progress' };
      case 'team':
        return { title: 'Staff & Team Management', desc: 'View all users, caller workloads, and team performance metrics' };
      case 'leaderboard':
        return {
          title: currentUser.role === 'CALLER' ? 'My Call History & Discussion Desk' : 'Telecalling Performance Leaderboard',
          desc: currentUser.role === 'CALLER' ? 'Date-wise calls dialed, client discussion notes, and conversation records' : 'Caller rankings, calls completed & closed conversions',
        };
      case 'callbacks':
        return { title: 'Scheduled Client Follow-ups', desc: 'Pending follow-up dates, call notes & callback reminders' };
      case 'settings':
        return { title: 'System & Database Configuration', desc: 'WAMP MySQL health, Google Places API status & data controls' };
      default:
        return { title: 'CRM Workspace', desc: 'Lead management & telecalling cockpit' };
    }
  };

  const { title, desc } = getTabTitle();

  return (
    <header className="sticky top-0 z-30 w-full glass-panel border-b border-slate-800/80 px-4 lg:px-8 py-3 backdrop-blur-xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Left: Mobile hamburger & Breadcrumb */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar || onToggleMobileSidebar}
            className={`p-2 rounded-xl border transition-all active:scale-95 cursor-pointer shadow-sm flex items-center gap-2 ${
              isSidebarCollapsed
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-indigo-400/50 hover:from-indigo-500 hover:to-purple-500 shadow-indigo-600/30 shadow-md ring-1 ring-indigo-400/30'
                : 'text-slate-400 hover:text-white bg-slate-900 border-slate-800 hover:bg-slate-800 lg:hidden'
            }`}
            title={isSidebarCollapsed ? 'Show Sidebar Navigation' : 'Toggle Sidebar'}
          >
            <Menu className={`w-4 h-4 ${isSidebarCollapsed ? 'text-white' : 'text-indigo-400'}`} />
            {isSidebarCollapsed && (
              <span className="text-xs font-semibold hidden sm:inline">
                Show Sidebar
              </span>
            )}
          </button>

          <div>
            <div className="flex items-center gap-1.5 text-sm text-slate-400 font-medium">
              <span className="font-semibold text-slate-300">Admin Panel</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
              <span className="text-indigo-400 font-semibold capitalize">
                {activeTab === 'overview' ? `${currentUser.role.toLowerCase()} dashboard` : activeTab}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-white tracking-tight leading-snug">
              {title}
            </h1>
          </div>
        </div>

        {/* Right Actions: User Role Badge, Conversion, Theme, Logout */}
        <div className="flex flex-wrap items-center gap-2.5">



          {/* Font Size Controller (A- / Reset / A+) */}
          <FontSizeController />

          {/* Theme Toggle Button (Dark / Light) */}
          <ThemeToggle />

          {/* Scheduled Callbacks Bell Alert */}
          {onNavigateToCallbacks && (
            <button
              type="button"
              onClick={onNavigateToCallbacks}
              className={`relative p-2 rounded-xl border transition-all active:scale-95 cursor-pointer ${
                pendingCallbacksCount && pendingCallbacksCount > 0
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25 shadow-sm'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
              title={`${pendingCallbacksCount || 0} Scheduled Callbacks Pending`}
            >
              <Bell className="w-4 h-4" />
              {pendingCallbacksCount && pendingCallbacksCount > 0 ? (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-black animate-pulse shadow-sm">
                  {pendingCallbacksCount}
                </span>
              ) : null}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

