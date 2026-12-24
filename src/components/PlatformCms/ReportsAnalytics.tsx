import React, { useMemo, useState } from 'react';
import { Calendar, Download } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { StatusLabel } from '../shared/StatusLabel';

type DateRangePreset = '7d' | '30d' | 'all' | 'custom';

const toIsoDate = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const addDaysIso = (iso: string, delta: number): string => {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return toIsoDate(dt);
};

const enumerateDays = (startIso: string, endIso: string): string[] => {
  const result: string[] = [];
  let cursor = startIso;
  let guard = 0;
  while (cursor <= endIso && guard < 400) {
    result.push(cursor);
    cursor = addDaysIso(cursor, 1);
    guard += 1;
  }
  return result;
};

const formatShortDate = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const distributeCampaignDailyJoins = (
  campaignId: string,
  startDate: string,
  endDate: string,
  todayIso: string,
  totalParticipants: number
): Record<string, number> => {
  const startDay = startDate.slice(0, 10);
  const endDay = endDate.slice(0, 10);
  const effectiveEnd = endDay < todayIso ? endDay : todayIso;
  if (totalParticipants <= 0 || startDay > effectiveEnd) return {};

  const activeDays = enumerateDays(startDay, effectiveEnd);
  if (activeDays.length === 0) return {};

  const seed = campaignId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const weights = activeDays.map((_, idx) => ((idx * 7 + seed) % 5) + 3);
  const totalWeight = weights.reduce((s, w) => s + w, 0);

  const map: Record<string, number> = {};
  let allocated = 0;
  activeDays.forEach((day, idx) => {
    if (idx === activeDays.length - 1) {
      map[day] = Math.max(0, totalParticipants - allocated);
    } else {
      const slice = Math.floor((totalParticipants * weights[idx]) / totalWeight);
      map[day] = slice;
      allocated += slice;
    }
  });
  return map;
};

export const ReportsAnalytics: React.FC = () => {
  const { merchants, campaigns, coupons, getCampaignLeaderboard, getCouponComputedStatus } =
    useTopGo();

  const todayIso = toIsoDate(new Date());
  const [range, setRange] = useState<DateRangePreset>('30d');
  const [customStart, setCustomStart] = useState<string>(() => addDaysIso(todayIso, -13));
  const [customEnd, setCustomEnd] = useState<string>(todayIso);
  const [merchantFilter, setMerchantFilter] = useState<string>('all');
  const [campaignFilter, setCampaignFilter] = useState<string>('all');

  const scopedCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (merchantFilter !== 'all' && c.merchantId !== merchantFilter) return false;
      if (campaignFilter !== 'all' && c.id !== campaignFilter) return false;
      return true;
    });
  }, [campaigns, merchantFilter, campaignFilter]);

  const { periodStart, periodEnd, periodLabel, chartRangeText } = useMemo(() => {
    if (range === '7d') {
      const start = addDaysIso(todayIso, -6);
      return {
        periodStart: start,
        periodEnd: todayIso,
        periodLabel: 'Last 7 Days',
        chartRangeText: `${formatShortDate(start)} – ${formatShortDate(todayIso)}`,
      };
    }
    if (range === '30d') {
      const start = addDaysIso(todayIso, -29);
      return {
        periodStart: start,
        periodEnd: todayIso,
        periodLabel: 'Last 30 Days',
        chartRangeText: `${formatShortDate(start)} – ${formatShortDate(todayIso)}`,
      };
    }
    if (range === 'custom') {
      const rawStart = customStart || todayIso;
      const rawEnd = customEnd || todayIso;
      const start = rawStart <= rawEnd ? rawStart : rawEnd;
      const end = rawStart <= rawEnd ? rawEnd : rawStart;
      return {
        periodStart: start,
        periodEnd: end,
        periodLabel: 'Custom Range',
        chartRangeText: `${formatShortDate(start)} – ${formatShortDate(end)}`,
      };
    }
    const earliest = addDaysIso(todayIso, -29);
    return {
      periodStart: null as string | null,
      periodEnd: null as string | null,
      periodLabel: 'All Time',
      chartRangeText: `${formatShortDate(earliest)} – ${formatShortDate(todayIso)}`,
    };
  }, [range, customStart, customEnd, todayIso]);

  const campaignDailyJoinMaps = useMemo(() => {
    return scopedCampaigns.map((camp) => ({
      campaign: camp,
      dailyMap: distributeCampaignDailyJoins(
        camp.id,
        camp.campaignItem.startDate,
        camp.campaignItem.endDate,
        todayIso,
        camp.totalParticipants
      ),
    }));
  }, [scopedCampaigns, todayIso]);

  const chartStartIso = useMemo(() => {
    if (periodStart) return periodStart;
    const allDates = campaignDailyJoinMaps.flatMap((m) => Object.keys(m.dailyMap));
    return allDates.length > 0
      ? allDates.reduce((a, b) => (a < b ? a : b), todayIso)
      : addDaysIso(todayIso, -29);
  }, [periodStart, campaignDailyJoinMaps, todayIso]);

  const chartEndIso = periodEnd || todayIso;

  const dailyTrendBars = useMemo(() => {
    const days = enumerateDays(chartStartIso, chartEndIso);
    return days.map((day) => ({
      iso: day,
      label: formatShortDate(day),
      joins: campaignDailyJoinMaps.reduce((sum, item) => sum + (item.dailyMap[day] || 0), 0),
    }));
  }, [chartStartIso, chartEndIso, campaignDailyJoinMaps]);

  const totalParticipants = scopedCampaigns.reduce((sum, c) => sum + c.totalParticipants, 0);
  const dailyAvgParticipants =
    dailyTrendBars.length > 0
      ? Math.round(dailyTrendBars.reduce((s, b) => s + b.joins, 0) / dailyTrendBars.length)
      : 0;

  // Winner & eligibility metrics across scoped campaigns
  const rewardMetrics = useMemo(() => {
    const scopedIds = new Set(scopedCampaigns.map((c) => c.id));
    const scopedCoupons = coupons.filter((cp) => scopedIds.has(cp.campaignId));
    const rankWinnersIssued = scopedCoupons.filter((cp) => cp.rewardSource === 'Rank Reward').length;
    const drawWinnersIssued = scopedCoupons.filter((cp) => cp.rewardSource === 'Random Draw').length;
    const totalRankSlots = scopedCampaigns.reduce(
      (sum, c) =>
        sum +
        c.rankRewards.reduce((s, r) => s + (r.quantity || r.rankTo - r.rankFrom + 1), 0),
      0
    );
    const totalDrawRequested = scopedCampaigns.reduce(
      (sum, c) => sum + (c.randomDraw.enabled ? c.randomDraw.winnerCount : 0),
      0
    );
    const eligibleParticipants = scopedCampaigns.reduce(
      (sum, c) => {
        const rankSlots = c.rankRewards.reduce(
          (s, r) => s + (r.quantity || r.rankTo - r.rankFrom + 1),
          0
        );
        return sum + Math.max(0, c.totalParticipants - rankSlots);
      },
      0
    );
    const actualWinners = rankWinnersIssued + drawWinnersIssued;
    const redeemedWinners = scopedCoupons.filter(
      (cp) => getCouponComputedStatus(cp) === 'redeemed'
    ).length;

    return {
      rankWinnersIssued,
      drawWinnersIssued,
      totalRankSlots,
      totalDrawRequested,
      eligibleParticipants,
      actualWinners,
      redeemedWinners,
    };
  }, [scopedCampaigns, coupons, getCouponComputedStatus]);

  // Campaign Performance table rows
  const campaignPerformanceRows = useMemo(() => {
    return scopedCampaigns
      .map((camp) => {
        const rankSlots = camp.rankRewards.reduce(
          (s, r) => s + (r.quantity || r.rankTo - r.rankFrom + 1),
          0
        );
        const drawRequested = camp.randomDraw.enabled ? camp.randomDraw.winnerCount : 0;
        const campCoupons = coupons.filter((cp) => cp.campaignId === camp.id);
        const rankIssued = campCoupons.filter((cp) => cp.rewardSource === 'Rank Reward').length;
        const drawIssued = campCoupons.filter((cp) => cp.rewardSource === 'Random Draw').length;
        const eligible = Math.max(0, camp.totalParticipants - rankSlots);
        const actualWinners = rankIssued + drawIssued;
        return {
          camp,
          rankSlots,
          drawRequested,
          rankIssued,
          drawIssued,
          eligible,
          actualWinners,
        };
      })
      .sort((a, b) => b.camp.totalParticipants - a.camp.totalParticipants);
  }, [scopedCampaigns, coupons]);

  // Participant Ranking table (top leaderboard entries across scoped campaigns)
  const rankingRows = useMemo(() => {
    const rows: {
      id: string;
      rank: number;
      userName: string;
      userHandle: string;
      score: number;
      campaignTitle: string;
      merchantName: string;
      outcome: 'Rank Reward Winner' | 'Random Draw Winner' | 'Eligible for Draw';
    }[] = [];

    scopedCampaigns.forEach((camp) => {
      const lb = getCampaignLeaderboard(camp.id);
      const drawWinnerIds = new Set(
        (camp.randomDraw.drawResults || []).map((r) => r.userId)
      );
      lb.slice(0, 10).forEach((entry, idx) => {
        const rank = idx + 1;
        const inRankTier = camp.rankRewards.some(
          (t) => rank >= t.rankFrom && rank <= t.rankTo
        );
        const isDrawWinner = drawWinnerIds.has(entry.userId);
        rows.push({
          id: `${camp.id}_${entry.id}`,
          rank,
          userName: entry.userName,
          userHandle: entry.userHandle,
          score: entry.score,
          campaignTitle: camp.campaignItem.title,
          merchantName: camp.merchantName,
          outcome: inRankTier
            ? 'Rank Reward Winner'
            : isDrawWinner
            ? 'Random Draw Winner'
            : 'Eligible for Draw',
        });
      });
    });

    return rows.sort((a, b) => b.score - a.score).slice(0, 18);
  }, [scopedCampaigns, getCampaignLeaderboard]);

  const handleExportCsv = () => {
    const header =
      'Campaign,Merchant,Status,Total Participants,Rank Slots,Rank Winners Issued,Draw Requested,Draw Winners Issued,Eligible Participants,Actual Winners\n';
    const rows = campaignPerformanceRows
      .map(
        (r) =>
          `"${r.camp.campaignItem.title}","${r.camp.merchantName}",${r.camp.status},${r.camp.totalParticipants},${r.rankSlots},${r.rankIssued},${r.drawRequested},${r.drawIssued},${r.eligible},${r.actualWinners}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `topgo-campaign-analytics-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxBar = Math.max(...dailyTrendBars.map((b) => b.joins), 1);
  const showAllValues = dailyTrendBars.length <= 10;
  const labelInterval =
    dailyTrendBars.length <= 10
      ? 1
      : dailyTrendBars.length <= 20
      ? 3
      : Math.max(1, Math.ceil(dailyTrendBars.length / 6));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Campaign Analytics</h1>
          <p className="text-sm text-slate-600 mt-1">
            Participation trends, participant rankings, winner eligibility, and campaign performance across Cambodia.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap w-fit"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: '7d', label: 'Last 7 Days' },
                { id: '30d', label: 'Last 30 Days' },
                { id: 'all', label: 'All Time' },
                { id: 'custom', label: 'Custom Range' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  range === opt.id
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by merchant"
              value={merchantFilter}
              onChange={(e) => {
                setMerchantFilter(e.target.value);
                setCampaignFilter('all');
              }}
              className="px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            >
              <option value="all">All Merchants</option>
              {merchants
                .filter((m) => m.status === 'approved')
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>

            <select
              aria-label="Filter by campaign"
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 max-w-[260px]"
            >
              <option value="all">All Campaigns</option>
              {campaigns
                .filter((c) => merchantFilter === 'all' || c.merchantId === merchantFilter)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.campaignItem.title}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {range === 'custom' && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
            <Calendar className="w-3.5 h-3.5 text-orange-600" />
            <input
              type="date"
              aria-label="Start date"
              value={customStart}
              max={customEnd || todayIso}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1.5 font-mono text-slate-700 border border-slate-200 rounded-lg"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              aria-label="End date"
              value={customEnd}
              min={customStart}
              max={todayIso}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1.5 font-mono text-slate-700 border border-slate-200 rounded-lg"
            />
          </div>
        )}
      </div>

      {/* 6 Analytics KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Total Participants</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {totalParticipants.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">{scopedCampaigns.length} campaigns</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Daily Participants</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {dailyAvgParticipants.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Avg / day ({periodLabel})</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Rank Rewards Winners</div>
          <div className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-2">
            {rewardMetrics.rankWinnersIssued}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Of {rewardMetrics.totalRankSlots} rank slots
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Random Draw Winners</div>
          <div className="text-2xl font-bold text-sky-700 font-mono tabular-nums mt-2">
            {rewardMetrics.drawWinnersIssued}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Of {rewardMetrics.totalDrawRequested} requested
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Eligible Participants</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
            {rewardMetrics.eligibleParticipants.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Excluded rank winners</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Actual Winners</div>
          <div className="text-2xl font-bold text-orange-700 font-mono tabular-nums mt-2">
            {rewardMetrics.actualWinners}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {rewardMetrics.redeemedWinners} coupons redeemed
          </div>
        </div>
      </div>

      {/* Daily Participants Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Daily Participants</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daily campaign join volume · {chartRangeText}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Peak: {maxBar.toLocaleString()} / day
          </span>
        </div>

        <div className="h-52 flex items-end justify-between gap-1.5 pt-4 border-t border-slate-100">
          {dailyTrendBars.map((bar, idx) => {
            const heightPct =
              bar.joins > 0 ? Math.max(4, Math.round((bar.joins / maxBar) * 100)) : 0;
            const showTick = idx % labelInterval === 0 || idx === dailyTrendBars.length - 1;
            return (
              <div
                key={bar.iso}
                title={`${bar.label}: ${bar.joins} participants`}
                className="flex-1 min-w-0 flex flex-col items-center gap-1.5 h-full justify-end"
              >
                {showAllValues && (
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    {bar.joins}
                  </div>
                )}
                <div
                  className="w-full max-w-[38px] bg-orange-100 rounded-t-md relative overflow-hidden flex items-end"
                  style={{ height: showAllValues ? '138px' : '156px' }}
                >
                  <div
                    className="w-full bg-orange-500 rounded-t-md transition-all duration-300"
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 h-4 whitespace-nowrap">
                  {showTick ? bar.label : ''}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Campaign Performance Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Campaign Performance</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Winners, eligible draw pools, and participant volume across all selected campaigns
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Campaign</th>
                <th className="py-3 px-4">Merchant</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Participants</th>
                <th className="py-3 px-4 text-right">Rank Winners</th>
                <th className="py-3 px-4 text-right">Draw Winners</th>
                <th className="py-3 px-4 text-right">Eligible</th>
                <th className="py-3 px-4 text-right">Actual Winners</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaignPerformanceRows.map((row) => (
                <tr key={row.camp.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-slate-900 max-w-[230px] truncate">
                    {row.camp.campaignItem.title}
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {row.camp.merchantName}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <StatusLabel status={row.camp.status} />
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {row.camp.totalParticipants.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {row.rankIssued} / {row.rankSlots}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-700">
                    {row.drawIssued} / {row.drawRequested}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {row.eligible.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-orange-700">
                    {row.actualWinners}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Participant Ranking Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Participant Ranking</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Leaderboard standings and reward eligibility status (Rank winners are excluded from Random Draw)
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Participant</th>
                <th className="py-3 px-4">Campaign</th>
                <th className="py-3 px-4 text-right">Score</th>
                <th className="py-3 px-4">Reward Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rankingRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No ranked participants found for the selected filter.
                  </td>
                </tr>
              ) : (
                rankingRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900">
                      #{row.rank}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{row.userName}</div>
                      <div className="text-[11px] text-slate-500">{row.userHandle}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 truncate max-w-[230px]">
                        {row.campaignTitle}
                      </div>
                      <div className="text-[11px] text-slate-500">{row.merchantName}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {row.score.toLocaleString()} pts
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          row.outcome === 'Rank Reward Winner'
                            ? 'text-emerald-700'
                            : row.outcome === 'Random Draw Winner'
                            ? 'text-sky-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {row.outcome}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
