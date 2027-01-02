import React, { useMemo, useState } from 'react';
import {
  Search,
  PlusCircle,
  Eye,
  Pencil,
  Copy,
  CheckCircle2,
  AlertCircle,
  PauseCircle,
  Megaphone,
  Clock,
  Radio,
  Users,
  TrendingUp,
  Trophy,
  Gift,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, CampaignActivityType, CampaignStatus } from '../../types/topgo';
import { StatusLabel } from '../shared/StatusLabel';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';
import {
  formatCurrency,
  formatDateShort,
  toIsoDate,
} from '../MerchantApp/helpers';
import { MerchantCampaignDetail } from './MerchantCampaignDetail';
import { MerchantCampaignSubView } from './MerchantDashboard';

interface MerchantCampaignsProps {
  subView: MerchantCampaignSubView;
  onSubViewChange: (sub: MerchantCampaignSubView) => void;
  selectedCampaignId: string | null;
  onSelectCampaign: (campaignId: string | null) => void;
  onCreateCampaign: () => void;
  onEditCampaign: (campaignId: string) => void;
}

const SUB_TABS: { id: MerchantCampaignSubView; label: string }[] = [
  { id: 'all', label: 'All Campaigns' },
  { id: 'pending_review', label: 'Pending Review' },
  { id: 'published', label: 'Published Campaigns' },
  { id: 'completed', label: 'Completed Campaigns' },
];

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

export const MerchantCampaigns: React.FC<MerchantCampaignsProps> = ({
  subView,
  onSubViewChange,
  selectedCampaignId,
  onSelectCampaign,
  onCreateCampaign,
  onEditCampaign,
}) => {
  const { activeMerchant, campaigns, duplicateCampaign, cancelCampaign, setCampaignEnabled } = useTopGo();
  const isApproved = activeMerchant.status === 'approved' && activeMerchant.accountEnabled;
  const todayStr = toIsoDate(new Date());

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | CampaignActivityType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'disabled' | CampaignStatus>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [disableTarget, setDisableTarget] = useState<Campaign | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const myCampaigns = useMemo(
    () => campaigns.filter((c) => c.merchantId === activeMerchant.id),
    [campaigns, activeMerchant.id]
  );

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

  // Chart SVG dimensions
  const chartW = 960;
  const chartH = 220;
  const padL = 40;
  const padR = 20;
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
      onClick: () => {
        onSubViewChange('all');
        setStatusFilter('all');
      },
    },
    {
      label: 'Pending Review',
      value: stats.pending_review.toLocaleString(),
      sub: 'Awaiting platform approval',
      Icon: Clock,
      accent: 'text-orange-600 bg-orange-50',
      onClick: () => {
        onSubViewChange('pending_review');
        setStatusFilter('all');
      },
    },
    {
      label: 'Published Campaigns',
      value: stats.published.toLocaleString(),
      sub: `${stats.approved} scheduled · ${stats.ended} ended`,
      Icon: CheckCircle2,
      accent: 'text-sky-600 bg-sky-50',
      onClick: () => {
        onSubViewChange('published');
        setStatusFilter('all');
      },
    },
    {
      label: 'Ongoing Campaigns',
      value: stats.ongoing.toLocaleString(),
      sub: 'Live on TopGo marketplace',
      Icon: Radio,
      accent: 'text-emerald-600 bg-emerald-50',
      onClick: () => {
        onSubViewChange('published');
        setStatusFilter('all');
      },
    },
    {
      label: 'Total Participants',
      value: stats.participants.toLocaleString(),
      sub: 'Across all store campaigns',
      Icon: Users,
      accent: 'text-orange-600 bg-orange-50',
      onClick: () => {
        onSubViewChange('all');
        setStatusFilter('all');
      },
    },
  ];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myCampaigns.filter((c) => {
      // Sub-view scope
      if (subView === 'pending_review' && c.status !== 'pending_review') return false;
      if (
        subView === 'published' &&
        !(c.status === 'upcoming' || c.status === 'live')
      ) {
        return false;
      }
      if (
        subView === 'completed' &&
        !(c.status === 'ended' || (c.status === 'live' && todayStr > c.campaignItem.endDate.slice(0, 10)))
      ) {
        return false;
      }

      // Activity type filter
      const cType: CampaignActivityType =
        c.activityType === 'points_redemption' ? 'points_redemption' : 'rank';
      if (typeFilter !== 'all' && cType !== typeFilter) return false;

      // Status dropdown filter
      if (statusFilter === 'disabled') {
        if (c.isEnabled !== false) return false;
      } else if (statusFilter === 'published') {
        if (!(c.status === 'upcoming' || c.status === 'live' || c.status === 'ended')) return false;
      } else if (statusFilter !== 'all' && c.status !== statusFilter) {
        return false;
      }

      // Search filter
      if (
        q &&
        !c.campaignItem.title.toLowerCase().includes(q) &&
        !c.campaignItem.itemName.toLowerCase().includes(q)
      ) {
        return false;
      }

      // Date range filter (campaign overlap)
      if (dateFrom && c.campaignItem.endDate.slice(0, 10) < dateFrom) return false;
      if (dateTo && c.campaignItem.startDate.slice(0, 10) > dateTo) return false;

      return true;
    });
  }, [myCampaigns, subView, typeFilter, statusFilter, search, dateFrom, dateTo, todayStr]);

  const showToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 3500);
  };

  const handleDuplicate = (campaignId: string) => {
    const res = duplicateCampaign(campaignId);
    showToast(res.ok, res.message);
  };

  const handleConfirmCancel = (campaignId: string) => {
    const res = cancelCampaign(campaignId);
    showToast(res.ok, res.message);
  };

  const handleToggleEnabled = (campaign: Campaign) => {
    const isEnabled = campaign.isEnabled !== false;
    if (isEnabled) {
      setDisableTarget(campaign);
      return;
    }
    const res = setCampaignEnabled(campaign.id, true, activeMerchant.ownerName);
    showToast(res.ok, res.message);
  };

  const handleConfirmDisable = (campaignId: string) => {
    const res = setCampaignEnabled(campaignId, false, activeMerchant.ownerName);
    setDisableTarget(null);
    showToast(res.ok, res.message);
  };

  const selectedCampaign = selectedCampaignId
    ? myCampaigns.find((c) => c.id === selectedCampaignId) || null
    : null;

  if (selectedCampaign) {
    return (
      <MerchantCampaignDetail
        campaign={selectedCampaign}
        onBack={() => onSelectCampaign(null)}
        onEdit={onEditCampaign}
        onDuplicate={handleDuplicate}
        onCancel={handleConfirmCancel}
      />
    );
  }

  const pageTitle =
    SUB_TABS.find((t) => t.id === subView)?.label || 'All Campaigns';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage campaign submissions, track participants, and review approval status.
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

      {/* Toast */}
      {toast && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border flex items-center gap-2 ${
            toast.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {toast.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Dashboard KPIs & Campaign Participation Chart on All Campaigns */}
      {subView === 'all' && (
        <>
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

          {/* Campaign Participation Chart */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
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
        </>
      )}

      {/* Sub-view Tabs + Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 px-4 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {SUB_TABS.map((tab) => {
              const active = subView === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    onSubViewChange(tab.id);
                    setStatusFilter('all');
                  }}
                  className={`px-3.5 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-orange-600 text-orange-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaign name or item..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
            />
          </div>
          <div className="md:col-span-2">
            <select
              aria-label="Filter by activity type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | CampaignActivityType)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
            >
              <option value="all">All Activity Types</option>
              <option value="rank">Rank</option>
              <option value="points_redemption">Points Redemption</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'disabled' | CampaignStatus)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="pending_review">Pending Review</option>
              <option value="revision_requested">Revision Required</option>
              <option value="upcoming">Approved</option>
              <option value="published">Published</option>
              <option value="live">Ongoing</option>
              <option value="disabled">Disabled</option>
              <option value="ended">Ended</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="From date"
              className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="To date"
              className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 whitespace-nowrap">
                <th className="py-3 px-4">Campaign</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Campaign Period</th>
                <th className="py-3 px-4 text-right">Participation</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                    No campaigns match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const canEdit =
                    c.status === 'draft' ||
                    c.status === 'revision_requested' ||
                    c.status === 'rejected';
                  const canToggle = c.status === 'live' || c.status === 'upcoming';
                  const isCampaignEnabled = c.isEnabled !== false;

                  const isPointsCampaign = c.activityType === 'points_redemption';
                  const pr = c.pointsRedemption;

                  return (
                    <tr
                      key={c.id}
                      className={`transition-colors ${
                        !isCampaignEnabled && canToggle
                          ? 'bg-slate-50/60 hover:bg-slate-50'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <img
                            src={c.campaignItem.imageUrl}
                            alt={c.campaignItem.title}
                            className={`w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0 ${
                              !isCampaignEnabled && canToggle ? 'opacity-60 grayscale-[35%]' : ''
                            }`}
                          />
                          <div className="min-w-0">
                            <button
                              onClick={() => onSelectCampaign(c.id)}
                              className="font-semibold text-slate-900 hover:text-orange-600 text-left line-clamp-1 block"
                            >
                              {c.campaignItem.title}
                            </button>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                              {isPointsCampaign && pr
                                ? `${formatCurrency(pr.originalPrice ?? c.campaignItem.retailValue)} · ${pr.requiredPoints.toLocaleString()} pts`
                                : formatCurrency(c.campaignItem.retailValue)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isPointsCampaign ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border bg-emerald-50 text-emerald-700 border-emerald-200 whitespace-nowrap">
                            <Gift className="w-3.5 h-3.5 shrink-0" />
                            <span>Points Redemption</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border bg-orange-50 text-orange-700 border-orange-200 whitespace-nowrap">
                            <Trophy className="w-3.5 h-3.5 shrink-0" />
                            <span>Rank</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <CampaignPeriodText
                          startDate={c.campaignItem.startDate}
                          endDate={c.campaignItem.endDate}
                          startClassName="text-slate-700"
                          endClassName="text-slate-400"
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {isPointsCampaign && pr ? (
                          <div>
                            <div className="font-semibold text-slate-900">
                              {pr.totalRedeemed.toLocaleString()} / {pr.availableQuantity.toLocaleString()}
                            </div>
                            <div className="text-[10px] font-sans text-slate-500">redeemed</div>
                          </div>
                        ) : (
                          <span className="font-semibold text-slate-900">
                            {c.totalParticipants.toLocaleString()}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col items-start gap-0.5">
                          <StatusLabel status={c.status} />
                          {!isCampaignEnabled && canToggle && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 whitespace-nowrap">
                              <PauseCircle className="w-3 h-3 shrink-0" />
                              <span>Disabled</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                        {formatDateShort(c.submittedAt)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onSelectCampaign(c.id)}
                            title="View details"
                            className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-md transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onEditCampaign(c.id)}
                            disabled={!canEdit}
                            title={canEdit ? 'Edit campaign' : 'Only Draft, Revision Required, or Rejected campaigns can be edited'}
                            className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 disabled:opacity-30 disabled:cursor-not-allowed rounded-md transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDuplicate(c.id)}
                            title="Duplicate as Draft"
                            className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-md transition-colors"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          <div className="pl-2 ml-1 border-l border-slate-200 flex items-center">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={canToggle ? isCampaignEnabled : false}
                              aria-label={
                                canToggle
                                  ? isCampaignEnabled
                                    ? `Disable ${c.campaignItem.title}`
                                    : `Enable ${c.campaignItem.title}`
                                  : `Cannot toggle ${c.campaignItem.title}`
                              }
                              disabled={!canToggle}
                              onClick={() => handleToggleEnabled(c)}
                              title={
                                !canToggle
                                  ? 'Only Approved (Upcoming or Live) campaigns can be enabled or disabled'
                                  : isCampaignEnabled
                                  ? 'Enabled — click to disable early'
                                  : 'Disabled — click to re-enable'
                              }
                              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
                                !canToggle
                                  ? 'bg-slate-200 opacity-40 cursor-not-allowed'
                                  : isCampaignEnabled
                                  ? 'bg-emerald-500 hover:bg-emerald-600 cursor-pointer'
                                  : 'bg-slate-300 hover:bg-slate-400 cursor-pointer'
                              }`}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
                                  canToggle && isCampaignEnabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
                                }`}
                              />
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disable Campaign Confirmation Modal */}
      {disableTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Disable Campaign?</h3>
            <p className="text-sm text-slate-600">
              Disable <strong>{disableTarget.campaignItem.title}</strong> early? It will be hidden from the TopGo User App and stop accepting new joins, boosts, and comments until you re-enable it.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDisableTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                Keep Enabled
              </button>
              <button
                onClick={() => handleConfirmDisable(disableTarget.id)}
                className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg"
              >
                Confirm Disable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
