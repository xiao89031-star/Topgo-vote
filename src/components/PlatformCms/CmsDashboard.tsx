import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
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

type DashboardRangeKey = '7d' | '14d' | '30d' | 'all' | 'custom';

interface CmsDashboardProps {
  onOpenCampaign: (campaignId: string, subView?: 'all' | 'pending_review' | 'published' | 'completed') => void;
  onNavigateTab: (tab: string, sub?: string) => void;
}

const toDateKey = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseDateKey = (key: string): Date => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const formatAxisLabel = (d: Date): string =>
  d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const buildChartDates = (start: Date, end: Date, maxPoints = 31): Date[] => {
  const diffDays = Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  );
  const totalDays = diffDays + 1;
  if (totalDays <= maxPoints) {
    return Array.from({ length: totalDays }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }
  return Array.from({ length: maxPoints }, (_, i) => {
    const offset = Math.round((i / (maxPoints - 1)) * diffDays);
    const d = new Date(start);
    d.setDate(start.getDate() + offset);
    return d;
  });
};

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

const RANGE_OPTIONS: { id: DashboardRangeKey; label: string }[] = [
  { id: '7d', label: '7D' },
  { id: '14d', label: '14D' },
  { id: '30d', label: '30D' },
  { id: 'all', label: 'All' },
  { id: 'custom', label: 'Custom' },
];

export const CmsDashboard: React.FC<CmsDashboardProps> = ({
  onOpenCampaign,
  onNavigateTab,
}) => {
  const { campaigns, merchants, applications } = useTopGo();
  const [dateRange, setDateRange] = useState<DashboardRangeKey>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const handleRangeChange = (next: DashboardRangeKey) => {
    setDateRange(next);
    setHoveredIdx(null);
  };

  const dateBounds = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (dateRange === '7d' || dateRange === '14d' || dateRange === '30d') {
      const days = dateRange === '7d' ? 7 : dateRange === '14d' ? 14 : 30;
      const start = new Date(today);
      start.setDate(today.getDate() - (days - 1));
      return {
        startKey: toDateKey(start),
        endKey: toDateKey(today),
        chartDates: buildChartDates(start, today),
        label: `${formatAxisLabel(start)} – ${formatAxisLabel(today)}, ${today.getFullYear()}`,
        isFiltered: true,
      };
    }

    if (dateRange === 'custom' && (customFrom || customTo)) {
      let fromKey = customFrom;
      let toKey = customTo;
      if (fromKey && toKey && fromKey > toKey) {
        [fromKey, toKey] = [toKey, fromKey];
      }
      const startDate = fromKey
        ? parseDateKey(fromKey)
        : (() => {
            const d = parseDateKey(toKey);
            d.setDate(d.getDate() - 13);
            return d;
          })();
      const endDate = toKey
        ? parseDateKey(toKey)
        : startDate > today
          ? new Date(startDate)
          : new Date(today);

      const label =
        fromKey && toKey
          ? fromKey === toKey
            ? `${formatAxisLabel(startDate)}, ${startDate.getFullYear()}`
            : `${formatAxisLabel(startDate)} – ${formatAxisLabel(endDate)}, ${endDate.getFullYear()}`
          : fromKey
            ? `From ${formatAxisLabel(startDate)}, ${startDate.getFullYear()}`
            : `Until ${formatAxisLabel(endDate)}, ${endDate.getFullYear()}`;

      return {
        startKey: fromKey || null,
        endKey: toKey || null,
        chartDates: buildChartDates(startDate, endDate),
        label,
        isFiltered: true,
      };
    }

    const defaultStart = new Date(today);
    defaultStart.setDate(today.getDate() - 13);
    return {
      startKey: null as string | null,
      endKey: null as string | null,
      chartDates: buildChartDates(defaultStart, today),
      label: dateRange === 'custom' ? 'All time (select dates)' : 'All time',
      isFiltered: false,
    };
  }, [dateRange, customFrom, customTo]);

  const filteredCampaigns = useMemo(() => {
    if (!dateBounds.startKey && !dateBounds.endKey) return campaigns;
    return campaigns.filter((c) => {
      const campStart = c.campaignItem.startDate.slice(0, 10);
      const campEnd = c.campaignItem.endDate.slice(0, 10);
      const subDate = c.submittedAt.slice(0, 10);
      const activeOverlaps =
        (!dateBounds.startKey || campEnd >= dateBounds.startKey) &&
        (!dateBounds.endKey || campStart <= dateBounds.endKey);
      const submittedInRange =
        (!dateBounds.startKey || subDate >= dateBounds.startKey) &&
        (!dateBounds.endKey || subDate <= dateBounds.endKey);
      return activeOverlaps || submittedInRange;
    });
  }, [campaigns, dateBounds]);

  const filteredApplications = useMemo(() => {
    if (!dateBounds.startKey && !dateBounds.endKey) return applications;
    return applications.filter((a) => {
      const subDate = a.submittedAt.slice(0, 10);
      return (
        (!dateBounds.startKey || subDate >= dateBounds.startKey) &&
        (!dateBounds.endKey || subDate <= dateBounds.endKey)
      );
    });
  }, [applications, dateBounds]);

  const metrics = useMemo(() => {
    const totalCampaigns = filteredCampaigns.length;
    const pendingApproval = filteredCampaigns.filter((c) => {
      const st = getEffectiveStatus(c);
      return st === 'pending_review' || st === 'revision_requested';
    }).length;
    const publishedCampaigns = filteredCampaigns.filter((c) => {
      const st = getEffectiveStatus(c);
      return st === 'live' || st === 'upcoming' || st === 'ended';
    }).length;
    const ongoingCampaigns = filteredCampaigns.filter((c) => getEffectiveStatus(c) === 'live').length;
    const totalParticipants = filteredCampaigns.reduce((sum, c) => sum + c.totalParticipants, 0);
    const activeMerchantIds = new Set(filteredCampaigns.map((c) => c.merchantId));
    const totalPartneredMerchants = merchants.filter(
      (m) => m.status === 'approved' && (!dateBounds.isFiltered || activeMerchantIds.has(m.id))
    ).length;

    return {
      totalCampaigns,
      pendingApproval,
      publishedCampaigns,
      ongoingCampaigns,
      totalParticipants,
      totalPartneredMerchants,
    };
  }, [filteredCampaigns, merchants, dateBounds.isFiltered]);

  // Dynamic participation trend series derived deterministically from filtered participants & range
  const trendData = useMemo(() => {
    const dates = dateBounds.chartDates;
    if (dates.length === 0) return [];
    const totalBase = metrics.totalParticipants;
    if (totalBase <= 0) {
      return dates.map((d) => ({
        label: formatAxisLabel(d),
        participants: 0,
      }));
    }

    const scaleRatio =
      dateRange === '7d' ? 0.32 : dateRange === '14d' ? 0.45 : dateRange === '30d' ? 0.72 : 0.55;
    const weights = dates.map((d, idx) => {
      const daySeed = d.getDate() * 7 + d.getMonth() * 31 + idx * 3;
      const trendRamp = 0.55 + (idx / Math.max(dates.length - 1, 1)) * 0.9;
      const wave = 0.8 + ((daySeed % 9) / 18);
      return trendRamp * wave;
    });
    const weightSum = weights.reduce((a, b) => a + b, 0);

    return dates.map((d, idx) => ({
      label: formatAxisLabel(d),
      participants: Math.max(1, Math.round((totalBase * scaleRatio * weights[idx]) / weightSum)),
    }));
  }, [dateBounds.chartDates, metrics.totalParticipants, dateRange]);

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
    filteredCampaigns.forEach((c) => {
      const st = getEffectiveStatus(c);
      if (st in counts) counts[st as keyof typeof counts] += 1;
    });
    const total = Math.max(filteredCampaigns.length, 1);
    return [
      { key: 'live', label: 'Ongoing / Live', count: counts.live, pct: Math.round((counts.live / total) * 100), bar: 'bg-emerald-500' },
      { key: 'upcoming', label: 'Upcoming', count: counts.upcoming, pct: Math.round((counts.upcoming / total) * 100), bar: 'bg-sky-500' },
      { key: 'pending_review', label: 'Pending Review', count: counts.pending_review, pct: Math.round((counts.pending_review / total) * 100), bar: 'bg-orange-500' },
      { key: 'revision_requested', label: 'Revision Requested', count: counts.revision_requested, pct: Math.round((counts.revision_requested / total) * 100), bar: 'bg-amber-500' },
      { key: 'ended', label: 'Completed', count: counts.ended, pct: Math.round((counts.ended / total) * 100), bar: 'bg-slate-400' },
      { key: 'rejected', label: 'Rejected', count: counts.rejected, pct: Math.round((counts.rejected / total) * 100), bar: 'bg-rose-500' },
    ];
  }, [filteredCampaigns]);

  const topCampaigns = useMemo(
    () =>
      [...filteredCampaigns]
        .sort((a, b) => b.totalParticipants - a.totalParticipants)
        .slice(0, 5),
    [filteredCampaigns]
  );

  const merchantPerformance = useMemo(() => {
    return merchants
      .filter((m) => m.status === 'approved')
      .map((m) => {
        const mCampaigns = filteredCampaigns.filter((c) => c.merchantId === m.id);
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
      .filter((m) => !dateBounds.isFiltered || m.campaigns > 0)
      .sort((a, b) => b.participants - a.participants)
      .slice(0, 6);
  }, [merchants, filteredCampaigns, dateBounds.isFiltered]);

  const recentSubmissions = useMemo(
    () =>
      [...filteredCampaigns]
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
        .slice(0, 5),
    [filteredCampaigns]
  );

  const newAppsCount = filteredApplications.filter((a) => a.cooperationStatus === 'new').length;

  const kpiCards = [
    {
      label: 'Total Campaigns',
      value: metrics.totalCampaigns,
      sub: dateBounds.isFiltered ? 'Matching selected range' : 'Across all merchants',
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
      sub: dateBounds.isFiltered ? 'Joins in range' : 'Cumulative campaign joins',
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
    const x =
      trendData.length === 1
        ? padL + plotW / 2
        : padL + (idx / Math.max(trendData.length - 1, 1)) * plotW;
    const y = padT + plotH - (d.participants / (maxTrendVal * 1.15)) * plotH;
    return { ...d, x, y };
  });

  const linePath =
    points.length > 0
      ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : '';
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';
  const labelStep =
    points.length <= 8 ? 1 : points.length <= 16 ? 2 : Math.ceil(points.length / 7);
  const peakDisplay = trendData.length > 0 ? Math.max(...trendData.map((d) => d.participants)) : 0;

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

      {/* Time Range Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-lg p-0.5">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleRangeChange(opt.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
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
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                aria-label="Start date"
                value={customFrom}
                onChange={(e) => {
                  setCustomFrom(e.target.value);
                  setHoveredIdx(null);
                }}
                className="px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-400"
              />
              <span className="text-slate-400">–</span>
              <input
                type="date"
                aria-label="End date"
                value={customTo}
                onChange={(e) => {
                  setCustomTo(e.target.value);
                  setHoveredIdx(null);
                }}
                className="px-2 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-400"
              />
              {(customFrom || customTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomFrom('');
                    setCustomTo('');
                    setHoveredIdx(null);
                  }}
                  className="ml-1 px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          )}
        </div>

        <div className="text-xs text-slate-500 font-medium">
          <span className="text-slate-700 font-semibold">{dateBounds.label}</span>
          <span className="mx-1.5 text-slate-300">·</span>
          <span className="font-mono tabular-nums">{filteredCampaigns.length}</span> campaigns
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
              <p className="text-xs text-slate-500 mt-0.5">Daily participant joins · {dateBounds.label}</p>
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              {hoveredIdx !== null && points[hoveredIdx] ? (
                <span className="font-semibold text-orange-700">
                  {points[hoveredIdx].label}: {points[hoveredIdx].participants} joins
                </span>
              ) : (
                <span>Peak: {peakDisplay} / day</span>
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

              {areaPath && <path d={areaPath} fill="url(#tgOrangeArea)" />}
              {linePath && (
                <path d={linePath} fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              )}

              {points.map((p, idx) => {
                const hitW = Math.max(12, Math.min(32, plotW / Math.max(points.length, 1)));
                const showLabel =
                  idx % labelStep === 0 || (idx === points.length - 1 && (points.length - 1) % labelStep >= Math.max(1, Math.floor(labelStep / 2)));
                return (
                  <g
                    key={`${p.label}-${idx}`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect x={p.x - hitW / 2} y={padT} width={hitW} height={plotH + 20} fill="transparent" />
                    {hoveredIdx === idx && (
                      <line x1={p.x} y1={padT} x2={p.x} y2={padT + plotH} stroke="#fdba74" strokeWidth="1.5" strokeDasharray="3 3" />
                    )}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={hoveredIdx === idx ? 5 : points.length > 20 ? 2.5 : 3}
                      fill="#ea580c"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    {showLabel && (
                      <text x={p.x} y={svgH - 8} textAnchor="middle" className="fill-slate-500 text-[10px]">
                        {p.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Campaign Status Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Campaign Status Distribution</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {dateBounds.isFiltered
                ? `${filteredCampaigns.length} campaigns in range`
                : `${filteredCampaigns.length} total campaigns tracked`}
            </p>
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
                {topCampaigns.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 px-4 text-center text-xs text-slate-400">
                      No campaigns in the selected date range.
                    </td>
                  </tr>
                ) : (
                  topCampaigns.map((camp) => (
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
                  ))
                )}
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
                {recentSubmissions.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 px-4 text-center text-xs text-slate-400">
                      No campaigns in the selected date range.
                    </td>
                  </tr>
                ) : (
                  recentSubmissions.map((camp) => (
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
                  ))
                )}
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
              {merchantPerformance.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-5 text-center text-xs text-slate-400">
                    No active merchant campaigns in the selected date range.
                  </td>
                </tr>
              ) : (
                merchantPerformance.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-5 font-semibold text-slate-900">{m.name}</td>
                    <td className="py-3 px-4 text-slate-600">{m.category}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{m.campaigns}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-medium">{m.liveCount}</td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {m.participants.toLocaleString()}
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
