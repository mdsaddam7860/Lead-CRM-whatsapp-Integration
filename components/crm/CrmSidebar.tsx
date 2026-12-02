'use client';

import React from 'react';
import {
  LayoutDashboard,
  Users,
  Award,
  Clock,
  Radar,
  LogOut,
  ChevronRight,
  ChevronLeft,
  X,
  Sparkles,
  PhoneCall,
  ShieldCheck,
  Building2,
  UserCog,
  Settings,
  Flame,
  UserCheck,
  MessageSquare,
} from 'lucide-react';
import { UserSession } from '@/lib/auth';

export type CrmTabType = 'overview' | 'radar' | 'leads' | 'assignments' | 'team' | 'leaderboard' | 'callbacks' | 'settings';

interface CrmSidebarProps {
  activeTab: CrmTabType;
  setActiveTab: (tab: CrmTabType) => void;
  currentUser: UserSession;
  onLogout: () => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  stats: any;
  followupsCount: number;
}

export const CrmSidebar: React.FC<CrmSidebarProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onLogout,
  isMobileOpen,
  setIsMobileOpen,
  isCollapsed = false,
  onToggleCollapse,
  stats,
  followupsCount,
}) => {
  const isManagement = currentUser.role === 'OWNER' || currentUser.role === 'MANAGER';
  const isOwner = currentUser.role === 'OWNER';
  const isCaller = currentUser.role === 'CALLER';

  const mainMenuItems = [
    {
      id: 'overview' as CrmTabType,
      label: isCaller ? 'My Calling Desk' : currentUser.role === 'MANAGER' ? 'Manager Dashboard' : 'Owner Executive',
      icon: LayoutDashboard,
      badge: isOwner ? 'Executive' : currentUser.role === 'MANAGER' ? 'Operations' : 'Daily',
      badgeColor: isOwner ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
      description: 'KPIs, stats & quick actions',
    },
    ...(isManagement
      ? [
          {
            id: 'radar' as CrmTabType,
            label: 'Lead Radar Scraper',
            icon: Radar,
            badge: 'Live',
            badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
            description: 'Google Maps lead discovery',
          },
        ]
      : []),
    {
      id: 'leads' as CrmTabType,
      label: isManagement ? 'Lead Management (Pool)' : 'My Calling Queue',
      icon: Users,
      badge: isManagement
        ? (stats?.unassigned > 0 ? `${stats.unassigned} Fresh` : '0')
        : (stats?.assigned > 0 ? String(stats.assigned) : null),
      badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
      description: isManagement ? 'Fresh leads & pool' : 'Assigned leads list',
    },
    ...(isManagement
      ? [
          {
            id: 'assignments' as CrmTabType,
            label: 'Assigned Work',
            icon: UserCheck,
            badge: stats?.assigned ? `${stats.assigned}` : null,
            badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
            description: 'Caller allocations & work load',
          },
        ]
      : []),
    {
      id: 'callbacks' as CrmTabType,
      label: 'Follow-ups & Callbacks',
      icon: Clock,
      badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      description: 'Pending scheduled client calls',
    },
    {
      id: 'leaderboard' as CrmTabType,
      label: isCaller ? 'Call History & Notes' : 'Team Leaderboard',
      icon: isCaller ? MessageSquare : Award,
      badge: isCaller ? 'History' : '',
      badgeColor: isCaller ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' : 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      description: isCaller ? 'Calls dialed, client notes & rankings' : 'Agent conversion ranking',
    },
    ...(isManagement
      ? [
          {
            id: 'team' as CrmTabType,
            label: 'Team & Staff',
            icon: UserCog,
            badge: null,
            badgeColor: '',
            description: 'Staff roles, activity & workloads',
          },
        ]
      : []),
    ...(isOwner
      ? [
          {
            id: 'settings' as CrmTabType,
            label: 'System & DB Config',
            icon: Settings,
            badge: null,
            badgeColor: '',
            description: 'MySQL & Places API health',
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-slate-900/95 border-r border-slate-800/80 backdrop-blur-xl flex flex-col transition-all duration-300 ease-in-out ${
          isCollapsed
            ? '-translate-x-full lg:-translate-x-full shadow-none pointer-events-none'
            : isMobileOpen
            ? 'translate-x-0 shadow-2xl pointer-events-auto'
            : 'translate-x-0 lg:translate-x-0 shadow-none pointer-events-auto'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
              <PhoneCall className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-extrabold text-white text-lg tracking-tight">
                  Lead<span className="text-indigo-400">Admin</span>
                </h2>
                <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  PRO
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">Radar & Telecalling Hub</p>
            </div>
          </div>

          {/* DEDICATED HIDE BUTTON - Click to hide sidebar */}
          <button
            type="button"
            onClick={onToggleCollapse || (() => setIsMobileOpen(false))}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-sm group"
            title="Hide Sidebar (Click to collapse)"
          >
            <ChevronLeft className="w-5 h-5 text-indigo-400 group-hover:-translate-x-0.5 transition-transform" />
          </button>
        </div>

        {/* Navigation Menu Links */}
        <div className="flex-1 py-4 px-3 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            Control Center
          </div>

          {mainMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileOpen(false);
                }}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all group ${
                  isActive
                    ? 'bg-indigo-600/15 text-white border-l-4 border-indigo-500 shadow-sm font-semibold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                        : 'bg-slate-800/80 text-slate-400 group-hover:text-slate-200 group-hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold block text-white">{item.label}</span>
                    <span className="text-xs text-slate-400 font-normal block leading-tight">
                      {item.description}
                    </span>
                  </div>
                </div>

                {item.badge && (
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full border ${
                      item.badgeColor ||
                      (isActive
                        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                        : 'bg-slate-800 text-slate-400 border-slate-700')
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom User Profile Card */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/40">
          {/* User Account Card */}
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-md">
                {currentUser.name.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-white truncate">{currentUser.name}</p>
                <span className={`inline-block text-xs font-mono font-bold px-1.5 py-0.5 rounded border ${
                  currentUser.role === 'OWNER'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    : currentUser.role === 'MANAGER'
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                    : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                }`}>
                  {currentUser.role === 'OWNER' ? '👑 OWNER' : currentUser.role === 'MANAGER' ? '👔 MANAGER' : '📞 CALLER'}
                </span>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-all shrink-0"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
