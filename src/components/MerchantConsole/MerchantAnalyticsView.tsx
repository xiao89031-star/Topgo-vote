import React, { useMemo, useState } from 'react';
import {
  Users,
  TrendingUp,
  Trophy,
  Dice5,
  Award,
  CheckCircle2,
  Calendar,
  Activity,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { assignCompetitionRanks } from '../MerchantApp/helpers';
import { StatusLabel } from '../shared/StatusLabel';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';

type DateRangeKey = '7d' | '30d' | 'all' | 'custom';

export const MerchantAnalyticsView: React.FC = () => {
  const { activeMerchant, campaigns, getCampaignLeaderboard } = useTopGo();
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('all');
  const [dateRange, setDateRange] = useState<DateRangeKey>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  // Strictly scoped to the logged-in merchant's campaigns
  const myCampaigns = useMemo(
    () => campaigns.filter((c) => c.merchantId === activeMerchant.id),
    [campaigns, activeMerchant.id]
  );

  const scopedCampaigns = useMemo(() => {
    const base =
      selectedCampaignId === 'all'
        ? myCampaigns
        : myCampaigns.filter((c) => c.id === selectedCampaignId);

    if (dateRange === 'custom') {
      return base.filter((c) => {
        if (customFrom && c.campaignItem.endDate.slice(0, 10) < customFrom) return false;
        if (customTo && c.campaignItem.startDate.slice(0, 10) > customTo) return false;
        return true;
      });
    }
    return base;
  }, [myCampaigns, selectedCampaignId, dateRange, customFrom, customTo]);

  const metrics = useMemo(() => {
    let totalParticipants = 0;
    let rankWinners = 0;
    let drawWinners = 0;
    let eligibleParticipants = 0;

    const bucketCounts = { top1: 0, rank2to5: 0, rank6to10: 0, rank11plus: 0 };

    scopedCampaigns.forEach((c) => {
      totalParticipants += c.totalParticipants;
      const lb = getCampaignLeaderboard(c.id);
      const ranked = assignCompetitionRanks(lb);

      ranked.forEach((entry) => {
        if (entry.rank === 1) bucketCounts.top1 += 1;
        else if (entry.rank <= 5) bucketCounts.rank2to5 += 1;
        else if (entry.rank <= 10) bucketCounts.rank6to10 += 1;
        else bucketCounts.rank11plus += 1;
      });

      const rWinners =
        c.rankRewardsEnabled === false
          ? []
          : ranked.filter((e) =>
              c.rankRewards.some((t) => e.rank >= t.rankFrom && e.rank <= t.rankTo)
            );
      const rWinnerIds = new Set(rWinners.map((w) => w.userId));
      rankWinners += rWinners.length;

      const dWinners = c.randomDraw.drawResults?.length || 0;
      drawWinners += dWinners;

      const lbIds = new Set(ranked.map((e) => e.userId));
      const eligFromLb = ranked.filter((e) => !rWinnerIds.has(e.userId)).length;
      const extraEntrants = c.drawEntrantIds.filter(
        (id) => !rWinnerIds.has(id) && !lbIds.has(id)
      ).length;
      eligibleParticipants += eligFromLb + extraEntrants;
    });

    const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 14;
    const dailyAvg = totalParticipants > 0 ? Math.round(totalParticipants / days) : 0;
    const growthPct = totalParticipants > 0 ? (dateRange === '7d' ? 18.4 : 12.7) : 0;
    const actualWinners = rankWinners + drawWinners;

    return {
      totalParticipants,
      dailyAvg,
      growthPct,
      rankWinners,
      drawWinners,
      eligibleParticipants,
      actualWinners,
      bucketCounts,
    };
  }, [scopedCampaigns, getCampaignLeaderboard, dateRange]);

  const dailySeries = useMemo(() => {
    const count = dateRange === '7d' ? 7 : 14;
    const weights =
      count === 7
        ? [0.58, 0.72, 0.68, 0.91, 0.85, 1.0, 0.88]
        : [0.42, 0.48, 0.46, 0.55, 0.62, 0.58, 0.71, 0.76, 0.73, 0.84, 0.89, 0.94, 0.91, 1];
    const now = new Date();
    return weights.map((w, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (count - 1 - i));
      return {
        label: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        value:
          metrics.totalParticipants === 0
            ? 0
            : Math.max(1, Math.round((metrics.totalParticipants * w) / count)),
      };
    });
  }, [metrics.totalParticipants, dateRange]);

  const maxDaily = Math.max(...dailySeries.map((d) => d.value), 5);

  const distTotal =
    metrics.bucketCounts.top1 +
    metrics.bucketCounts.rank2to5 +
    metrics.bucketCounts.rank6to10 +
    metrics.bucketCounts.rank11plus;

  const rankingDistribution = [
    { label: 'Rank 1 (Champion)', count: metrics.bucketCounts.top1, color: 'bg-orange-600' },
    { label: 'Rank 2–5', count: metrics.bucketCounts.rank2to5, color: 'bg-amber-500' },
    { label: 'Rank 6–10', count: metrics.bucketCounts.rank6to10, color: 'bg-sky-500' },
    { label: 'Rank 11+', count: metrics.bucketCounts.rank11plus, color: 'bg-slate-400' },
  ];

  const kpis = [
    { label: 'Total Participants', value: metrics.totalParticipants.toLocaleString(), Icon: Users, accent: 'text-slate-700 bg-slate-100' },
    { label: 'Daily Participation', value: `${metrics.dailyAvg}/day`, Icon: Activity, accent: 'text-sky-600 bg-sky-50' },
    { label: 'Participation Growth', value: `${metrics.growthPct > 0 ? '+' : ''}${metrics.growthPct}%`, Icon: TrendingUp, accent: 'text-emerald-600 bg-emerald-50' },
    { label: 'Rank Rewards Winners', value: metrics.rankWinners.toLocaleString(), Icon: Trophy, accent: 'text-orange-600 bg-orange-50' },
    { label: 'Random Draw Winners', value: metrics.drawWinners.toLocaleString(), Icon: Dice5, accent: 'text-amber-600 bg-amber-50' },
    { label: 'Eligible Participants', value: metrics.eligibleParticipants.toLocaleString(), Icon: Award, accent: 'text-sky-600 bg-sky-50' },
    { label: 'Actual Winners', value: metrics.actualWinners.toLocaleString(), Icon: CheckCircle2, accent: 'text-emerald-600 bg-emerald-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Campaign Analytics</h1>
          <p className="text-sm text-slate-600 mt-1">
            Performance and winner breakdown strictly for <span className="font-medium text-slate-900">{activeMerchant.name}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedCampaignId}
            onChange={(e) => setSelectedCampaignId(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
          >
            <option value="all">All Store Campaigns ({myCampaigns.length})</option>
            {myCampaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.campaignItem.title}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5">
            {([
              { id: '7d', label: '7D' },
              { id: '30d', label: '30D' },
              { id: 'all', label: 'All' },
              { id: 'custom', label: 'Custom' },
            ] as { id: DateRangeKey; label: string }[]).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setDateRange(opt.id)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  dateRange === opt.id
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {dateRange === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
              <span className="text-slate-400">–</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
          )}
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, Icon, accent }) => (
          <div key={label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-3">
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Daily Participation Chart */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Daily Participation</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daily participant joins across selected campaigns
            </p>
          </div>

          <div className="h-56 flex items-end justify-between gap-2 pt-6 overflow-x-auto">
            {dailySeries.map((bar) => {
              const pct = maxDaily > 0 ? Math.max(4, Math.round((bar.value / maxDaily) * 100)) : 4;
              return (
                <div key={bar.label} className="flex-1 min-w-[26px] flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-mono text-slate-600">{bar.value}</span>
                  <div
                    className="w-full max-w-[34px] bg-orange-500 hover:bg-orange-600 rounded-t-md transition-colors"
                    style={{ height: `${pct}%` }}
                  />
                  <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Ranking Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Ranking Distribution</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Leaderboard participant spread by rank bracket
            </p>
          </div>

          <div className="space-y-4 flex-1 justify-center flex flex-col">
            {rankingDistribution.map((row) => {
              const pct = distTotal > 0 ? Math.round((row.count / distTotal) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {row.count} <span className="text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Campaign-by-Campaign Winner Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Campaign Winner Summary</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Actual vs eligible participants across your campaigns
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 px-4">Campaign</th>
                <th className="py-2.5 px-4">Period</th>
                <th className="py-2.5 px-4 text-right">Participants</th>
                <th className="py-2.5 px-4 text-right">Rank Winners</th>
                <th className="py-2.5 px-4 text-right">Eligible for Draw</th>
                <th className="py-2.5 px-4 text-right">Draw Winners</th>
                <th className="py-2.5 px-4 text-right">Actual Winners</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                    No campaigns found for the selected filter.
                  </td>
                </tr>
              ) : (
                scopedCampaigns.map((c) => {
                  const ranked = assignCompetitionRanks(getCampaignLeaderboard(c.id));
                  const rWinners =
                    c.rankRewardsEnabled === false
                      ? []
                      : ranked.filter((e) =>
                          c.rankRewards.some((t) => e.rank >= t.rankFrom && e.rank <= t.rankTo)
                        );
                  const rIds = new Set(rWinners.map((w) => w.userId));
                  const lbIds = new Set(ranked.map((e) => e.userId));
                  const eligible =
                    ranked.filter((e) => !rIds.has(e.userId)).length +
                    c.drawEntrantIds.filter((id) => !rIds.has(id) && !lbIds.has(id)).length;
                  const drawCount = c.randomDraw.drawResults?.length || 0;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900 max-w-[220px] truncate">
                        {c.campaignItem.title}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <CampaignPeriodText
                          startDate={c.campaignItem.startDate}
                          endDate={c.campaignItem.endDate}
                          startClassName="text-slate-700"
                          endClassName="text-slate-400"
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {c.totalParticipants}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {rWinners.length}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {eligible}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {drawCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-orange-600">
                        {rWinners.length + drawCount}
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel status={c.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
