import React, { useState } from 'react';
import { Award, ChevronLeft, ChevronRight } from 'lucide-react';
import { OwnerCallingAnalyticsDesk } from '../OwnerCallingAnalyticsDesk';

interface LeaderboardAgent {
  id: number;
  name: string;
  email: string;
  total_calls: number;
  interested_count: number;
  converted_count: number;
}

interface CrmLeaderboardTabProps {
  leaderboard: LeaderboardAgent[];
  isOwnerOrManager?: boolean;
}

export const CrmLeaderboardTab: React.FC<CrmLeaderboardTabProps> = ({
  leaderboard,
  isOwnerOrManager = false,
}) => {
  const [page, setPage] = useState(1);
  const itemsPerPage = 4;
  const totalPages = Math.ceil(leaderboard.length / itemsPerPage) || 1;
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const visibleLeaderboard = leaderboard.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Date-Wise Deep Calling Analytics & Client Discussion Inspector (Owner, Manager & Caller Desk) */}
      <OwnerCallingAnalyticsDesk isOwnerOrManager={isOwnerOrManager} />

      {/* Only show Leaderboard rankings table for Owner & Manager! */}
      {isOwnerOrManager && (
        <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                Telecalling Conversion Leaderboard
              </h3>
              <p className="text-xs text-slate-400">
                Rankings based on closed client conversions, call outreach, and warm pipeline generation.
              </p>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <span className="font-mono text-[11px]">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="p-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Previous Page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  className="p-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Next Page"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {visibleLeaderboard.map((agent, idx) => {
              const overallRank = startIndex + idx;
              return (
                <div
                  key={agent.id}
                  className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3.5 relative overflow-hidden"
                >
                  {overallRank === 0 && (
                    <div className="absolute top-0 right-0 bg-amber-500/20 border-l border-b border-amber-500/30 text-amber-300 px-2.5 py-0.5 rounded-bl-xl text-[9px] font-bold">
                      TOP PERFORMER
                    </div>
                  )}

                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shrink-0">
                      {agent.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm">
                          {overallRank === 0 ? '🥇' : overallRank === 1 ? '🥈' : overallRank === 2 ? '🥉' : `#${overallRank + 1}`}
                        </span>
                        <h4 className="font-bold text-white text-xs truncate" title={agent.name}>
                          {agent.name}
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate" title={agent.email}>
                        {agent.email}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-center pt-2 border-t border-slate-800">
                    <div className="p-1.5 rounded-xl bg-slate-950">
                      <span className="text-xs font-bold text-white block">{agent.total_calls}</span>
                      <span className="text-[9px] text-slate-500">Calls</span>
                    </div>
                    <div className="p-1.5 rounded-xl bg-indigo-950/40">
                      <span className="text-xs font-bold text-indigo-300 block">{agent.interested_count}</span>
                      <span className="text-[9px] text-indigo-400">Warm</span>
                    </div>
                    <div className="p-1.5 rounded-xl bg-emerald-950/50">
                      <span className="text-xs font-bold text-emerald-300 block">{agent.converted_count}</span>
                      <span className="text-[9px] text-emerald-400">Won</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
