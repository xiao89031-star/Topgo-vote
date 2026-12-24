import React, { useMemo, useState } from 'react';
import {
  Megaphone,
  Clock,
  CheckCircle2,
  Radio,
  Users,
  PlusCircle,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign } from '../../types/topgo';
import {
  formatCurrency,
  toIsoDate,
  estimateTotalRankWinners,
} from '../MerchantApp/helpers';
import { StatusLabel } from '../shared/StatusLabel';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';

export type MerchantCampaignSubView = 'all' | 'pending_review' | 'published' | 'completed';

interface MerchantDashboardProps {
  onCreateCampaign: () => void;
  onOpenCampaigns: (subView: MerchantCampaignSubView) => void;
  onViewCampaign: (campaignId: string) => void;
}

const getDisplayStatus = (
  c: Campaign,
  todayStr: string
): 'draft' | 'pending_review' | 'revision_requested' | 'approved' | 'ongoing' | 'ended' | 'rejected' | 'cancelled' => {
  if (c.status === 'draft') return 'draft';
  if (c.status === 'pending_review') return 'pending_review';
  if (c.status === 'revision_requested') return 'revision_requested';
  if (c.status === 'rejected') return 'rejected';
  if (c.status === 'cancelled') return 'cancelled';
  if (c.status === 'ended' || todayStr > c.campaignItem.endDate.slice(0, 10)) return 'ended';
  if (c.status === 'upcoming' || todayStr < c.campaignItem.startDate.slice(0, 10)) return 'approved';
  return 'ongoing';
};

export const MerchantDashboard: React.FC<MerchantDashboardProps> = ({
  onCreateCampaign,
  onOpenCampaigns,
  onViewCampaign,
}) => {
  const { activeMerchant, campaigns, getCampaignLeaderboard } = useTopGo();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const todayStr = toIsoDate(new Date());

  const myCampaigns = useMemo(
    () => campaigns.filter((c) => c.merchantId === activeMerchant.id),
    [campaigns, activeMerchant.id]
  );

  const isApproved = activeMerchant.status === 'approved' && activeMerchant.accountEnabled;

  const stats = useMemo(() => {
    const counts = {
      total: myCampaigns.length,
      draft: 0,
      pending_review: 0,
      revision_requested: 0,
      approved: 0,
      ongoing: 0,
      ended: 0,
      rejected: 0,
      cancelled: 0,
      participants: 0,
    };

    myCampaigns.forEach((c) => {
      const st = getDisplayStatus(c, todayStr);
      counts[st] += 1;
      counts.participants += c.totalParticipants;
    });

    const published = counts.approved + counts.ongoing + counts.ended;
    return { ...counts, published };
  }, [myCampaigns, todayStr]);

  // Deterministic 14-day participation series scoped to this merchant's total participants
  const trendData = useMemo(() => {
    const base = Math.max(stats.participants, 24);
    const weights = [0.42, 0.48, 0.46, 0.55, 0.62, 0.58, 0.71, 0.76, 0.73, 0.84, 0.89, 0.94, 0.91, 1];
    const now = new Date();
    return weights.map((w, idx) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (13 - idx));
      const label = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
      const value = Math.max(
        0,
        Math.round((base * w) / 14 + (myCampaigns.length === 0 ? 0 : (idx % 3) * 2))
      );
      return { label, value };
    });
  }, [stats.participants, myCampaigns.length]);

  const maxTrend = Math.max(...trendData.map((d) => d.value), 10);

  const recentCampaigns = useMemo(
    () =>
      [...myCampaigns]
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
        .slice(0, 5),
    [myCampaigns]
  );

  const performanceRows = useMemo(
    () =>
      [...myCampaigns]
        .sort((a, b) => b.totalParticipants - a.totalParticipants)
        .slice(0, 6)
        .map((c) => {
          const lb = getCampaignLeaderboard(c.id);
          const estRank = estimateTotalRankWinners(c);
          const estDraw = c.randomDraw.enabled ? c.randomDraw.winnerCount : 0;
          return {
            campaign: c,
            entries: lb.length,
            estWinners: estRank + estDraw,
            displayStatus: getDisplayStatus(c, todayStr),
          };
        }),
    [myCampaigns, getCampaignLeaderboard, todayStr]
  );

  const statusBars = [
    { label: 'Draft', count: stats.draft, color: 'bg-slate-400' },
    { label: 'Pending Review', count: stats.pending_review, color: 'bg-orange-500' },
    { label: 'Revision Required', count: stats.revision_requested, color: 'bg-amber-500' },
    { label: 'Approved', count: stats.approved, color: 'bg-sky-500' },
    { label: 'Published', count: stats.published, color: 'bg-indigo-500' },
    { label: 'Ongoing', count: stats.ongoing, color: 'bg-emerald-500' },
    { label: 'Ended', count: stats.ended, color: 'bg-slate-600' },
    { label: 'Rejected', count: stats.rejected, color: 'bg-rose-500' },
    { label: 'Cancelled', count: stats.cancelled, color: 'bg-slate-300' },
  ];

  // Chart SVG dimensions
  const chartW = 680;
  const chartH = 220;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const points = trendData.map((d, i) => ({
    x: padL + (i / (trendData.length - 1)) * plotW,
    y: padT + plotH - (d.value / maxTrend) * plotH,
    ...d,
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const kpiCards = [
    {
      label: 'Total Campaigns',
      value: stats.total.toLocaleString(),
      sub: `${stats.draft} draft · ${stats.revision_requested} need revision`,
      Icon: Megaphone,
      accent: 'text-slate-700 bg-slate-100',
      onClick: () => onOpenCampaigns('all'),
    },
    {
      label: 'Pending Review',
      value: stats.pending_review.toLocaleString(),
      sub: 'Awaiting platform approval',
      Icon: Clock,
      accent: 'text-orange-600 bg-orange-50',
      onClick: () => onOpenCampaigns('pending_review'),
    },
    {
      label: 'Published Campaigns',
      value: stats.published.toLocaleString(),
      sub: `${stats.approved} scheduled · ${stats.ended} ended`,
      Icon: CheckCircle2,
      accent: 'text-sky-600 bg-sky-50',
      onClick: () => onOpenCampaigns('published'),
    },
    {
      label: 'Ongoing Campaigns',
      value: stats.ongoing.toLocaleString(),
      sub: 'Live on TopGo marketplace',
      Icon: Radio,
      accent: 'text-emerald-600 bg-emerald-50',
      onClick: () => onOpenCampaigns('published'),
    },
    {
      label: 'Total Participants',
      value: stats.participants.toLocaleString(),
      sub: 'Across all store campaigns',
      Icon: Users,
      accent: 'text-orange-600 bg-orange-50',
      onClick: () => onOpenCampaigns('all'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Overview of campaigns and participation for <span className="font-medium text-slate-900">{activeMerchant.name}</span>.
          </p>
        </div>

        <button
          onClick={onCreateCampaign}
          disabled={!isApproved}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors shrink-0 ${
            isApproved
              ? 'bg-orange-600 hover:bg-orange-700 text-white'
              : 'bg-slate-200 text-slate-500 cursor-not-allowed'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          <span>Create Campaign</span>
        </button>
      </div>

      {/* Store Account Notice when not approved */}
      {!isApproved && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800 flex items-start gap-2.5">
          <Clock className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
          <div>
            Your store status is currently <span className="font-semibold capitalize">{activeMerchant.status}</span>.
            Only approved and enabled merchant accounts can submit new campaigns for review.
          </div>
        </div>
      )}

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiCards.map(({ label, value, sub, Icon, accent, onClick }) => (
          <button
            key={label}
            onClick={onClick}
            className="text-left bg-white border border-slate-200 hover:border-orange-300 rounded-xl p-4 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-3">
              {value}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 truncate">{sub}</div>
          </button>
        ))}
      </div>

      {/* Chart + Status Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Campaign Participation Chart */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Campaign Participation Chart
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily participant joins across your store campaigns (last 14 days)
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <TrendingUp className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">
                {stats.participants > 0 ? '+14.2%' : '0%'} vs prev period
              </span>
            </div>
          </div>

          <div className="relative w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-56 min-w-[420px]"
              onMouseLeave={() => setHoverIdx(null)}
            >
              <defs>
                <linearGradient id="merchantTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ea580c" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#ea580c" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                const y = padT + plotH * (1 - step);
                const val = Math.round(maxTrend * step);
                return (
                  <g key={step}>
                    <line
                      x1={padL}
                      x2={chartW - padR}
                      y1={y}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray={step === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#64748b"
                      className="font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              <path d={areaPath} fill="url(#merchantTrendGrad)" />
              <path
                d={linePath}
                fill="none"
                stroke="#ea580c"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {points.map((p, i) => {
                const isHovered = hoverIdx === i;
                return (
                  <g key={p.label}>
                    {(i % 2 === 0 || i === points.length - 1) && (
                      <text
                        x={p.x}
                        y={chartH - 8}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#64748b"
                        className="font-mono"
                      >
                        {p.label}
                      </text>
                    )}
                    <rect
                      x={p.x - plotW / (points.length * 2)}
                      y={padT}
                      width={plotW / points.length}
                      height={plotH}
                      fill="transparent"
                      onMouseEnter={() => setHoverIdx(i)}
                    />
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isHovered ? 5 : 3}
                      fill={isHovered ? '#ea580c' : '#fff'}
                      stroke="#ea580c"
                      strokeWidth="2"
                    />
                    {isHovered && (
                      <g>
                        <line
                          x1={p.x}
                          x2={p.x}
                          y1={padT}
                          y2={padT + plotH}
                          stroke="#fdba74"
                          strokeDasharray="2 2"
                        />
                        <rect
                          x={Math.min(Math.max(p.x - 44, padL), chartW - padR - 88)}
                          y={Math.max(p.y - 38, 4)}
                          width="88"
                          height="28"
                          rx="6"
                          fill="#0f172a"
                        />
                        <text
                          x={Math.min(Math.max(p.x, padL + 44), chartW - padR - 44)}
                          y={Math.max(p.y - 20, 22)}
                          textAnchor="middle"
                          fontSize="10"
                          fill="#ffffff"
                          className="font-mono"
                        >
                          {p.label}: {p.value}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Campaign Status Overview */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Campaign Status Overview
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribution across approval & live workflow states
            </p>
          </div>

          <div className="space-y-3 flex-1">
            {statusBars.map((bar) => {
              const pct = stats.total > 0 ? Math.round((bar.count / stats.total) * 100) : 0;
              return (
                <div key={bar.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium">{bar.label}</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {bar.count} <span className="text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${bar.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Campaigns & Campaign Performance */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Campaigns */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Campaigns</h2>
            <button
              onClick={() => onOpenCampaigns('all')}
              className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:text-orange-700"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentCampaigns.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No campaigns yet. Create your first campaign to get started.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentCampaigns.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onViewCampaign(c.id)}
                  className="w-full text-left py-3 first:pt-0 last:pb-0 flex items-center gap-3 hover:bg-slate-50/70 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <img
                    src={c.campaignItem.imageUrl}
                    alt={c.campaignItem.title}
                    className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {c.campaignItem.title}
                    </div>
                    <CampaignPeriodText
                      startDate={c.campaignItem.startDate}
                      endDate={c.campaignItem.endDate}
                      className="text-[11px] mt-0.5"
                      startClassName="text-slate-600"
                      endClassName="text-slate-400"
                    />
                    <div className="mt-1">
                      <StatusLabel status={c.status} />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {c.totalParticipants}
                    </div>
                    <div className="text-[11px] text-slate-400">joins</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Campaign Performance Table */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Campaign Performance</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ranked by total participants and estimated reward slots
              </p>
            </div>
            <button
              onClick={() => onOpenCampaigns('all')}
              className="text-xs font-medium text-orange-600 hover:text-orange-700"
            >
              Manage Campaigns
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 px-4">Campaign</th>
                  <th className="py-2.5 px-4">Period</th>
                  <th className="py-2.5 px-4 text-right">Value</th>
                  <th className="py-2.5 px-4 text-right">Participants</th>
                  <th className="py-2.5 px-4 text-right">Est. Winners</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {performanceRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                      No campaign performance data available yet.
                    </td>
                  </tr>
                ) : (
                  performanceRows.map(({ campaign, estWinners }) => (
                    <tr
                      key={campaign.id}
                      onClick={() => onViewCampaign(campaign.id)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 truncate max-w-[200px]">
                          {campaign.campaignItem.title}
                        </div>
                        <div className="text-xs text-slate-500 truncate max-w-[200px]">
                          {campaign.campaignItem.itemName}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <CampaignPeriodText
                          startDate={campaign.campaignItem.startDate}
                          endDate={campaign.campaignItem.endDate}
                          startClassName="text-slate-700"
                          endClassName="text-slate-400"
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                        {formatCurrency(campaign.campaignItem.retailValue)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {campaign.totalParticipants.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {estWinners}
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel status={campaign.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
