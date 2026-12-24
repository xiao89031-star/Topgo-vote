import React, { useMemo, useState } from 'react';
import { useTopGo } from '../../context/TopGoContext';
import { assignCompetitionRanks, estimateTotalRankWinners } from './helpers';

interface MerchantAppAnalyticsProps {
  initialCampaignId?: string | null;
}

type DateRange = '7d' | '30d' | 'all';

export const MerchantAppAnalytics: React.FC<MerchantAppAnalyticsProps> = ({
  initialCampaignId,
}) => {
  const { activeMerchant, campaigns, coupons, getCampaignLeaderboard } = useTopGo();

  // Strictly scoped to active merchant's own campaigns only
  const myCampaigns = useMemo(
    () => campaigns.filter((c) => c.merchantId === activeMerchant.id),
    [campaigns, activeMerchant.id]
  );

  const [campaignFilter, setCampaignFilter] = useState<string>(
    initialCampaignId && myCampaigns.some((c) => c.id === initialCampaignId)
      ? initialCampaignId
      : 'all'
  );
  const [dateRange, setDateRange] = useState<DateRange>('30d');

  const scopedCampaigns = useMemo(
    () =>
      campaignFilter === 'all'
        ? myCampaigns
        : myCampaigns.filter((c) => c.id === campaignFilter),
    [myCampaigns, campaignFilter]
  );

  const summary = useMemo(() => {
    const scale = dateRange === '7d' ? 0.35 : dateRange === '30d' ? 0.85 : 1;
    const rawParticipants = scopedCampaigns.reduce((s, c) => s + c.totalParticipants, 0);
    const totalParticipants = Math.round(rawParticipants * scale);

    const scopedIds = new Set(scopedCampaigns.map((c) => c.id));
    const myCoupons = coupons.filter(
      (cp) => cp.merchantId === activeMerchant.id && scopedIds.has(cp.campaignId)
    );
    const rankWinners = myCoupons.filter((cp) => cp.rewardSource === 'Rank Reward').length;
    const drawWinners = myCoupons.filter((cp) => cp.rewardSource === 'Random Draw').length;
    const actualWinners = rankWinners + drawWinners;

    const totalRankSlots = scopedCampaigns.reduce(
      (s, c) => s + estimateTotalRankWinners(c),
      0
    );
    const eligibleParticipants = Math.max(0, totalParticipants - totalRankSlots);

    return {
      totalParticipants,
      rankWinners,
      drawWinners,
      eligibleParticipants,
      actualWinners,
    };
  }, [scopedCampaigns, coupons, activeMerchant.id, dateRange]);

  const dailyTrend = useMemo(() => {
    const dayCount = dateRange === '7d' ? 7 : 10;
    const weights = [6, 9, 7, 11, 13, 10, 15, 14, 17, 16].slice(0, dayCount);
    const sumW = weights.reduce((a, b) => a + b, 0);
    return weights.map((w, idx) => ({
      label: `D${idx + 1}`,
      joins:
        summary.totalParticipants > 0
          ? Math.max(1, Math.round((summary.totalParticipants * w) / sumW))
          : 0,
    }));
  }, [dateRange, summary.totalParticipants]);

  const maxDaily = Math.max(...dailyTrend.map((d) => d.joins), 1);

  // Build participant ranking with competition tie-ranking (1, 2, 2, 4)
  const rankedParticipants = useMemo(() => {
    const targetCampaign =
      campaignFilter !== 'all'
        ? myCampaigns.find((c) => c.id === campaignFilter)
        : myCampaigns.find((c) => getCampaignLeaderboard(c.id).length > 0) || myCampaigns[0];

    if (!targetCampaign) return { campaignTitle: '', rows: [] as { id: string; rank: number; isTied: boolean; userName: string; userHandle: string; score: number; status: string }[] };

    const rawLb = getCampaignLeaderboard(targetCampaign.id);
    // Use competition ranking (ties share same rank, next rank skips)
    const ranked = assignCompetitionRanks(rawLb);
    const drawWinnerIds = new Set(
      (targetCampaign.randomDraw.drawResults || []).map((r) => r.userId)
    );

    const rows = ranked.slice(0, 12).map((entry) => {
      const inRankTier =
        targetCampaign.rankRewardsEnabled !== false &&
        targetCampaign.rankRewards.some(
          (t) => entry.rank >= t.rankFrom && entry.rank <= t.rankTo
        );
      const wonDraw = drawWinnerIds.has(entry.userId);
      return {
        id: entry.id,
        rank: entry.rank,
        isTied: entry.isTied,
        userName: entry.userName,
        userHandle: entry.userHandle,
        score: entry.score,
        status: inRankTier
          ? 'Rank Reward'
          : wonDraw
          ? 'Draw Winner'
          : 'Eligible',
      };
    });

    return { campaignTitle: targetCampaign.campaignItem.title, rows };
  }, [campaignFilter, myCampaigns, getCampaignLeaderboard]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Analytics</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Showing only {activeMerchant.name} campaign data
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3">
        <select
          aria-label="Select campaign"
          value={campaignFilter}
          onChange={(e) => setCampaignFilter(e.target.value)}
          className="w-full min-h-[42px] px-3 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30"
        >
          <option value="all">All My Campaigns ({myCampaigns.length})</option>
          {myCampaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.campaignItem.title}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
          {(
            [
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDateRange(opt.id)}
              className={`min-h-[36px] text-xs font-semibold rounded-lg transition-colors ${
                dateRange === opt.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Total Participants</div>
            <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {summary.totalParticipants.toLocaleString()}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">Actual Winners</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-orange-700 mt-1">
              {summary.actualWinners}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
          <div className="text-[11px] text-slate-500">Rank Rewards Winners</div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {summary.rankWinners}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-3.5">
          <div className="text-[11px] text-slate-500">Random Draw Winners</div>
          <div className="text-xl font-bold font-mono tabular-nums text-sky-700 mt-1">
            {summary.drawWinners}
          </div>
        </div>

        <div className="col-span-2 bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-600">Eligible Participants</div>
            <div className="text-[11px] text-slate-400">Excludes Rank Reward winners</div>
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900">
            {summary.eligibleParticipants.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Daily Participation Trend */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Daily Participation Trend</h2>
          <span className="text-[11px] font-mono text-slate-500">Peak: {maxDaily}</span>
        </div>

        <div className="h-32 flex items-end justify-between gap-1.5 pt-2 border-t border-slate-100">
          {dailyTrend.map((b) => {
            const pct = b.joins > 0 ? Math.max(8, Math.round((b.joins / maxDaily) * 100)) : 4;
            return (
              <div key={b.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="w-full flex-1 flex items-end bg-orange-50 rounded-t-md overflow-hidden">
                  <div
                    className={`w-full rounded-t-md ${b.joins > 0 ? 'bg-orange-500' : 'bg-slate-200'}`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-500">{b.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Participant Ranking */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Participant Ranking</h2>
          {rankedParticipants.campaignTitle && (
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {rankedParticipants.campaignTitle}
            </p>
          )}
        </div>

        {rankedParticipants.rows.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No leaderboard participants yet for this selection.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rankedParticipants.rows.map((row) => (
              <div key={row.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 text-center font-mono tabular-nums font-bold text-slate-900 shrink-0">
                    #{row.rank}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">
                      {row.userName}
                      {row.isTied && (
                        <span className="text-[10px] font-normal text-amber-700 ml-1.5">Tied</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {row.score} pts
                    </div>
                  </div>
                </div>
                <span
                  className={`font-semibold shrink-0 ${
                    row.status === 'Rank Reward'
                      ? 'text-emerald-700'
                      : row.status === 'Draw Winner'
                      ? 'text-sky-700'
                      : 'text-slate-500'
                  }`}
                >
                  {row.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
