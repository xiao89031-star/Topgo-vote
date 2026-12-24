import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Store,
  Users,
  Megaphone,
  CheckCircle2,
  Radio,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, CampaignStatus } from '../../types/topgo';
import { StatusLabel } from '../shared/StatusLabel';

interface CmsDashboardProps {
  onOpenCampaign: (campaignId: string, subView?: 'all' | 'pending_review' | 'published' | 'completed') => void;
  onNavigateTab: (tab: string, sub?: string) => void;
}

const getEffectiveStatus = (camp: Campaign): CampaignStatus => {
  if (
    camp.status === 'draft' ||
    camp.status === 'pending_review' ||
    camp.status === 'revision_requested' ||
    camp.status === 'rejected' ||
    camp.status === 'ended'
  ) {
    return camp.status;
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (todayStr < camp.campaignItem.startDate.slice(0, 10)) return 'upcoming';
  if (todayStr > camp.campaignItem.endDate.slice(0, 10)) return 'ended';
  return 'live';
};

const formatDateShort = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const CmsDashboard: React.FC<CmsDashboardProps> = ({
  onOpenCampaign,
  onNavigateTab,
}) => {
  const { campaigns, merchants, applications } = useTopGo();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const metrics = useMemo(() => {
    const totalCampaigns = campaigns.length;
    const pendingApproval = campaigns.filter((c) => {
      const st = getEffectiveStatus(c);
      return st === 'pending_review' || st === 'revision_requested';
    }).length;
    const publishedCampaigns = campaigns.filter((c) => {
      const st = getEffectiveStatus(c);
      return st === 'live' || st === 'upcoming' || st === 'ended';
    }).length;
    const ongoingCampaigns = campaigns.filter((c) => getEffectiveStatus(c) === 'live').length;
    const totalParticipants = campaigns.reduce((sum, c) => sum + c.totalParticipants, 0);
    const totalPartneredMerchants = merchants.filter((m) => m.status === 'approved').length;

    return {
      totalCampaigns,
      pendingApproval,
      publishedCampaigns,
      ongoingCampaigns,
      totalParticipants,
      totalPartneredMerchants,
    };
  }, [campaigns, merchants]);

  // 14-day participation trend series derived deterministically from campaign participants
  const trendData = useMemo(() => {
    const totalBase = Math.max(metrics.totalParticipants, 100);
    const labels = [
      'Dec 10', 'Dec 11', 'Dec 12', 'Dec 13', 'Dec 14', 'Dec 15', 'Dec 16',
      'Dec 17', 'Dec 18', 'Dec 19', 'Dec 20', 'Dec 21', 'Dec 22', 'Dec 23',
    ];
    const weights = [4, 5, 6, 5, 7, 8, 9, 8, 10, 11, 13, 12, 14, 15];
    const weightSum = weights.reduce((a, b) => a + b, 0);
    return labels.map((label, idx) => ({
      label,
      participants: Math.max(8, Math.round((totalBase * 0.45 * weights[idx]) / weightSum)),
    }));
  }, [metrics.totalParticipants]);

  const maxTrendVal = Math.max(...trendData.map((d) => d.participants), 1);

  const statusDistribution = useMemo(() => {
    const counts = {
      live: 0,
      upcoming: 0,
      pending_review: 0,
      revision_requested: 0,
      ended: 0,
      rejected: 0,
    };
    campaigns.forEach((c) => {
      const st = getEffectiveStatus(c);
      if (st in counts) counts[st as keyof typeof counts] += 1;
    });
    const total = Math.max(campaigns.length, 1);
    return [
      { key: 'live', label: 'Ongoing / Live', count: counts.live, pct: Math.round((counts.live / total) * 100), bar: 'bg-emerald-500' },
      { key: 'upcoming', label: 'Upcoming', count: counts.upcoming, pct: Math.round((counts.upcoming / total) * 100), bar: 'bg-sky-500' },
      { key: 'pending_review', label: 'Pending Review', count: counts.pending_review, pct: Math.round((counts.pending_review / total) * 100), bar: 'bg-orange-500' },
      { key: 'revision_requested', label: 'Revision Requested', count: counts.revision_requested, pct: Math.round((counts.revision_requested / total) * 100), bar: 'bg-amber-500' },
      { key: 'ended', label: 'Completed', count: counts.ended, pct: Math.round((counts.ended / total) * 100), bar: 'bg-slate-400' },
      { key: 'rejected', label: 'Rejected', count: counts.rejected, pct: Math.round((counts.rejected / total) * 100), bar: 'bg-rose-500' },
    ];
  }, [campaigns]);

  const topCampaigns = useMemo(
    () =>
      [...campaigns]
        .sort((a, b) => b.totalParticipants - a.totalParticipants)
        .slice(0, 5),
    [campaigns]
  );

  const merchantPerformance = useMemo(() => {
    return merchants
      .filter((m) => m.status === 'approved')
      .map((m) => {
        const mCampaigns = campaigns.filter((c) => c.merchantId === m.id);
        const participants = mCampaigns.reduce((sum, c) => sum + c.totalParticipants, 0);
        const liveCount = mCampaigns.filter((c) => getEffectiveStatus(c) === 'live').length;
        return {
          id: m.id,
          name: m.name,
          category: m.category,
          campaigns: mCampaigns.length,
          liveCount,
          participants,
        };
      })
      .sort((a, b) => b.participants - a.participants)
      .slice(0, 6);
  }, [merchants, campaigns]);

  const recentSubmissions = useMemo(
    () =>
      [...campaigns]
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
        .slice(0, 5),
    [campaigns]
  );

  const newAppsCount = applications.filter((a) => a.cooperationStatus === 'new').length;

  const kpiCards = [
    {
      label: 'Total Campaigns',
      value: metrics.totalCampaigns,
      sub: 'Across all merchants',
      Icon: Megaphone,
      action: () => onNavigateTab('campaigns', 'all'),
    },
    {
      label: 'Pending Approval',
      value: metrics.pendingApproval,
      sub: 'Needs admin review',
      Icon: Clock,
      highlight: metrics.pendingApproval > 0,
      action: () => onNavigateTab('campaigns', 'pending_review'),
    },
    {
      label: 'Published Campaigns',
      value: metrics.publishedCampaigns,
      sub: 'Live, upcoming & completed',
      Icon: CheckCircle2,
      action: () => onNavigateTab('campaigns', 'published'),
    },
    {
      label: 'Ongoing Campaigns',
      value: metrics.ongoingCampaigns,
      sub: 'Currently accepting joins',
      Icon: Radio,
      action: () => onNavigateTab('campaigns', 'published'),
    },
    {
      label: 'Total Participants',
      value: metrics.totalParticipants.toLocaleString(),
      sub: 'Cumulative campaign joins',
      Icon: Users,
      action: () => onNavigateTab('analytics'),
    },
    {
      label: 'Partnered Merchants',
      value: metrics.totalPartneredMerchants,
      sub: `${newAppsCount} new applications`,
      Icon: Store,
      action: () => onNavigateTab('merchants'),
    },
  ];

  // Build SVG path for trend line chart
  const svgW = 680;
  const svgH = 210;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const points = trendData.map((d, idx) => {
    const x = padL + (idx / Math.max(trendData.length - 1, 1)) * plotW;
    const y = padT + plotH - (d.participants / (maxTrendVal * 1.15)) * plotH;
    return { ...d, x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">
            TopGo Cambodia marketplace overview across campaigns, merchant onboarding, and user participation.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab('applications', 'new')}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap"
          >
            Review Applications ({newAppsCount})
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('campaigns', 'pending_review')}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
          >
            Pending Review ({metrics.pendingApproval})
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map(({ label, value, sub, Icon, highlight, action }) => (
          <button
            key={label}
            type="button"
            onClick={action}
            className={`text-left bg-white border rounded-xl p-4 transition-colors hover:border-orange-300 ${
              highlight ? 'border-orange-300 bg-orange-50/30' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 truncate">{label}</span>
              <Icon className={`w-4 h-4 shrink-0 ${highlight ? 'text-orange-600' : 'text-slate-400'}`} />
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
              {value}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 truncate">{sub}</div>
          </button>
        ))}
      </div>

      {/* Charts Row: Trend + Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Campaign Participation Trend Chart */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Campaign Participation Trend</h2>
              <p className="text-xs text-slate-500 mt-0.5">Daily participant joins · Dec 10 – Dec 23, 2026</p>
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              {hoveredIdx !== null ? (
                <span className="font-semibold text-orange-700">
                  {points[hoveredIdx].label}: {points[hoveredIdx].participants} joins
                </span>
              ) : (
                <span>Peak: {maxTrendVal} / day</span>
              )}
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[460px] h-auto" role="img" aria-label="Campaign participation trend">
              <defs>
                <linearGradient id="tgOrangeArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ea580c" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#ea580c" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + plotH - t * plotH;
                const val = Math.round(maxTrendVal * 1.15 * t);
                return (
                  <g key={t}>
                    <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#e2e8f0" strokeDasharray={t === 0 ? undefined : '3 3'} />
                    <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
                      {val}
                    </text>
                  </g>
                );
              })}

              <path d={areaPath} fill="url(#tgOrangeArea)" />
              <path d={linePath} fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

              {points.map((p, idx) => (
                <g
                  key={p.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect x={p.x - 16} y={padT} width={32} height={plotH + 20} fill="transparent" />
                  {hoveredIdx === idx && (
                    <line x1={p.x} y1={padT} x2={p.x} y2={padT + plotH} stroke="#fdba74" strokeWidth="1.5" strokeDasharray="3 3" />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={hoveredIdx === idx ? 5 : 3}
                    fill="#ea580c"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  {idx % 2 === 0 && (
                    <text x={p.x} y={svgH - 8} textAnchor="middle" className="fill-slate-500 text-[10px]">
                      {p.label}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Campaign Status Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Campaign Status Distribution</h2>
            <p className="text-xs text-slate-500 mt-0.5">{campaigns.length} total campaigns tracked</p>
          </div>

          <div className="space-y-3.5">
            {statusDistribution.map((item) => (
              <div key={item.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    <strong className="text-slate-900">{item.count}</strong> · {item.pct}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${item.bar} rounded-full transition-all`} style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('campaigns', 'all')}
            className="text-xs font-semibold text-orange-600 hover:text-orange-700 inline-flex items-center gap-1 pt-2 border-t border-slate-100"
          >
            <span>Open All Campaigns</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tables Row: Top-Performing Campaigns + Recent Submissions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Top-Performing Campaigns */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Top-Performing Campaigns</h2>
              <p className="text-xs text-slate-500 mt-0.5">Ranked by total participants</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              View Analytics
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2.5 px-4">Campaign</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Participants</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topCampaigns.map((camp) => (
                  <tr
                    key={camp.id}
                    onClick={() => onOpenCampaign(camp.id)}
                    className="hover:bg-orange-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 truncate max-w-[260px]">
                        {camp.campaignItem.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {camp.merchantName} · {camp.category}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel status={getEffectiveStatus(camp)} />
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {camp.totalParticipants.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Campaign Submissions */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent Campaign Submissions</h2>
              <p className="text-xs text-slate-500 mt-0.5">Click any row to review details</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('campaigns', 'pending_review')}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              Review Queue
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2.5 px-4">Campaign / Merchant</th>
                  <th className="py-2.5 px-4">Submitted</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentSubmissions.map((camp) => (
                  <tr
                    key={camp.id}
                    onClick={() => onOpenCampaign(camp.id)}
                    className="hover:bg-orange-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 truncate max-w-[230px]">
                        {camp.campaignItem.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{camp.merchantName}</div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatDateShort(camp.submittedAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex justify-end">
                        <StatusLabel status={getEffectiveStatus(camp)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Merchant Performance Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Merchant Performance</h2>
            <p className="text-xs text-slate-500 mt-0.5">Active partnered merchants sorted by total reach</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('merchants')}
            className="text-xs font-semibold text-orange-600 hover:text-orange-700"
          >
            Manage Merchants
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-semibold">
                <th className="py-2.5 px-5">Merchant</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4 text-right">Campaigns</th>
                <th className="py-2.5 px-4 text-right">Ongoing</th>
                <th className="py-2.5 px-5 text-right">Total Participants</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {merchantPerformance.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-5 font-semibold text-slate-900">{m.name}</td>
                  <td className="py-3 px-4 text-slate-600">{m.category}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{m.campaigns}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-medium">{m.liveCount}</td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {m.participants.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
