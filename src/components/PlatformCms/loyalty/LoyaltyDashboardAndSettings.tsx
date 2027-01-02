import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Coins,
  Crown,
  Gem,
  HelpCircle,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { useLoyalty } from '../../../context/LoyaltyContext';
import {
  DailyCheckinConfig,
  LoyaltyEarningMethod,
  LoyaltyEarningMethodKey,
  LoyaltyPointsIcon,
  LoyaltyTransactionType,
} from '../../../types/loyalty';

type DashboardRangeKey = '7d' | '30d' | '90d' | 'all' | 'custom';

export const LoyaltyPointsIconBadge: React.FC<{ icon: LoyaltyPointsIcon; className?: string }> = ({
  icon,
  className = 'w-4 h-4',
}) => {
  switch (icon) {
    case 'coins':
      return <Coins className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'crown':
      return <Crown className={className} />;
    default:
      return <Star className={className} />;
  }
};

const InfoTooltip: React.FC<{ text: string }> = ({ text }) => (
  <span className="relative inline-flex items-center group align-middle">
    <HelpCircle className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600 cursor-help" />
    <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-56 rounded-lg bg-slate-900 px-2.5 py-2 text-[11px] leading-snug font-normal normal-case tracking-normal text-white shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-30 text-center">
      {text}
    </span>
  </span>
);

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-label={label}
    aria-checked={checked}
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
      checked ? 'bg-orange-500' : 'bg-slate-200'
    }`}
  >
    <span
      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

const formatShortDate = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
};

const formatDateWithYear = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const txTypeLabel = (type: LoyaltyTransactionType): string => {
  const map: Record<LoyaltyTransactionType, string> = {
    daily_checkin: 'Check-in',
    write_review: 'Review',
    upload_photos: 'Photo Upload',
    complete_booking: 'Booking',
    referral: 'Referral',
    campaign_reward: 'Campaign',
    reward_redemption: 'Redemption',
    manual_add: 'Manual Add',
    manual_deduct: 'Manual Deduct',
  };
  return map[type] || type;
};

export interface LoyaltyDashboardSectionProps {
  onNavigate?: (sub: 'rewards' | 'earn_settings' | 'ledger' | 'vouchers') => void;
}

export const LoyaltyDashboardSection: React.FC<LoyaltyDashboardSectionProps> = ({ onNavigate }) => {
  const { loyaltyUsers, transactions, rewards, vouchers, cambodiaToday } = useLoyalty();

  const [range, setRange] = useState<DashboardRangeKey>('7d');
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date(Date.now() - 14 * 86400 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [customTo, setCustomTo] = useState(cambodiaToday);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const dateBounds = useMemo(() => {
    const endDate = range === 'custom' && customTo ? customTo : cambodiaToday;
    const endMs = new Date(`${endDate}T23:59:59Z`).getTime();
    let startDate = '';
    if (range === '7d') {
      startDate = new Date(endMs - 6 * 86400 * 1000).toISOString().slice(0, 10);
    } else if (range === '30d') {
      startDate = new Date(endMs - 29 * 86400 * 1000).toISOString().slice(0, 10);
    } else if (range === '90d') {
      startDate = new Date(endMs - 89 * 86400 * 1000).toISOString().slice(0, 10);
    } else if (range === 'custom' && customFrom) {
      startDate = customFrom;
    } else {
      const oldest = transactions
        .map((t) => t.date.slice(0, 10))
        .sort()[0];
      startDate = oldest || new Date(endMs - 29 * 86400 * 1000).toISOString().slice(0, 10);
    }
    return { startDate, endDate };
  }, [range, customFrom, customTo, cambodiaToday, transactions]);

  const filteredTx = useMemo(() => {
    return transactions.filter((t) => {
      const txDate = t.date.slice(0, 10);
      if (range === 'all') return true;
      if (dateBounds.startDate && txDate < dateBounds.startDate) return false;
      if (dateBounds.endDate && txDate > dateBounds.endDate) return false;
      return true;
    });
  }, [transactions, range, dateBounds]);

  const filteredVouchers = useMemo(() => {
    return vouchers.filter((v) => {
      const vDate = v.createdAt.slice(0, 10);
      if (range === 'all') return true;
      if (dateBounds.startDate && vDate < dateBounds.startDate) return false;
      if (dateBounds.endDate && vDate > dateBounds.endDate) return false;
      return true;
    });
  }, [vouchers, range, dateBounds]);

  const filteredRewards = useMemo(() => {
    return rewards.filter((r) => {
      if (range === 'all') return true;
      if (dateBounds.startDate && r.createdAt < dateBounds.startDate) return false;
      if (dateBounds.endDate && r.createdAt > dateBounds.endDate) return false;
      return true;
    });
  }, [rewards, range, dateBounds]);

  const activeUsersCount = useMemo(
    () => loyaltyUsers.filter((u) => u.accountStatus === 'active').length,
    [loyaltyUsers]
  );
  const pointsIssued = useMemo(() => filteredTx.reduce((s, t) => s + t.pointsIn, 0), [filteredTx]);
  const pointsRedeemed = useMemo(
    () => filteredTx.reduce((s, t) => s + t.pointsOut, 0),
    [filteredTx]
  );
  const outstandingPoints = useMemo(
    () => loyaltyUsers.reduce((s, u) => s + u.platformPointsBalance, 0),
    [loyaltyUsers]
  );
  const burnRate = pointsIssued > 0 ? Math.round((pointsRedeemed / pointsIssued) * 100) : 0;

  const chartSeries = useMemo(() => {
    const startMs = new Date(`${dateBounds.startDate}T00:00:00Z`).getTime();
    const endMs = new Date(`${dateBounds.endDate}T00:00:00Z`).getTime();
    const totalDays = Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);
    const bucketCount = Math.min(totalDays, 7);
    const step = totalDays / bucketCount;

    const buckets: {
      label: string;
      issued: number;
      redeemed: number;
      vouchersCount: number;
    }[] = [];

    for (let i = 0; i < bucketCount; i++) {
      const bStartIdx = Math.floor(i * step);
      const bEndIdx = i === bucketCount - 1 ? totalDays - 1 : Math.floor((i + 1) * step) - 1;
      const bStartIso = new Date(startMs + bStartIdx * 86400000).toISOString().slice(0, 10);
      const bEndIso = new Date(startMs + bEndIdx * 86400000).toISOString().slice(0, 10);

      const issued = filteredTx
        .filter((t) => {
          const d = t.date.slice(0, 10);
          return d >= bStartIso && d <= bEndIso;
        })
        .reduce((s, t) => s + t.pointsIn, 0);

      const redeemed = filteredTx
        .filter((t) => {
          const d = t.date.slice(0, 10);
          return d >= bStartIso && d <= bEndIso;
        })
        .reduce((s, t) => s + t.pointsOut, 0);

      const vouchersCount = filteredVouchers.filter((v) => {
        const d = v.createdAt.slice(0, 10);
        return d >= bStartIso && d <= bEndIso;
      }).length;

      buckets.push({
        label:
          bStartIso === bEndIso
            ? formatShortDate(bStartIso)
            : `${formatShortDate(bStartIso)}`,
        issued,
        redeemed,
        vouchersCount,
      });
    }
    return buckets;
  }, [dateBounds, filteredTx, filteredVouchers]);

  // SVG dual-axis chart geometry
  const W = 940;
  const H = 250;
  const PAD = { top: 20, right: 44, bottom: 36, left: 48 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const rawMaxPts = Math.max(80, ...chartSeries.map((b) => Math.max(b.issued, b.redeemed)));
  const niceStepPts = Math.max(20, Math.ceil(rawMaxPts / 4 / 20) * 20);
  const maxPts = niceStepPts * 4;

  const rawMaxV = Math.max(4, ...chartSeries.map((b) => b.vouchersCount));
  const niceStepV = Math.max(1, Math.ceil(rawMaxV / 4));
  const maxV = niceStepV * 4;

  const xFor = (idx: number) =>
    chartSeries.length <= 1
      ? PAD.left + plotW / 2
      : PAD.left + (idx / (chartSeries.length - 1)) * plotW;
  const yPts = (val: number) => PAD.top + plotH - (val / maxPts) * plotH;
  const yV = (val: number) => PAD.top + plotH - (val / maxV) * plotH;

  const buildLine = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const buildArea = (pts: { x: number; y: number }[]) => {
    if (!pts.length) return '';
    const line = buildLine(pts);
    const baseline = PAD.top + plotH;
    return `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${baseline} L ${pts[0].x.toFixed(1)} ${baseline} Z`;
  };

  const issuedPts = chartSeries.map((b, i) => ({ x: xFor(i), y: yPts(b.issued) }));
  const redeemedPts = chartSeries.map((b, i) => ({ x: xFor(i), y: yPts(b.redeemed) }));
  const voucherPts = chartSeries.map((b, i) => ({ x: xFor(i), y: yV(b.vouchersCount) }));

  const recentTransactions = useMemo(() => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6), [transactions]);
  const recentVouchers = useMemo(() => [...vouchers].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6), [vouchers]);

  const showingLabel = useMemo(() => {
    if (range === 'all') return 'All Time';
    return `${formatShortDate(dateBounds.startDate)} – ${formatDateWithYear(dateBounds.endDate)}`;
  }, [range, dateBounds]);

  const rangeSubtitle =
    range === '7d'
      ? 'Last 7 days'
      : range === '30d'
      ? 'Last 30 days'
      : range === '90d'
      ? 'Last 90 days'
      : range === 'all'
      ? 'All time'
      : 'Custom period';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Loyalty Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Overview of points issuance, redemption trends, and recent activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate?.('earn_settings')}
            className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-orange-600 hover:bg-orange-700 text-white transition-colors whitespace-nowrap"
          >
            Configure Earning Rules
          </button>
        </div>
      </div>

      {/* Date Range Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Date Range</span>
            </span>
            <div className="inline-flex flex-wrap items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg">
              {(
                [
                  { id: '7d', label: '7D' },
                  { id: '30d', label: '30D' },
                  { id: '90d', label: '90D' },
                  { id: 'all', label: 'All Time' },
                  { id: 'custom', label: 'Custom' },
                ] as { id: DashboardRangeKey; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRange(f.id)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all whitespace-nowrap ${
                    range === f.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Showing: <span className="font-semibold text-slate-900">{showingLabel}</span>
          </div>
        </div>

        {range === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
            <label className="text-xs text-slate-500">
              From{' '}
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="ml-1.5 px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-800"
              />
            </label>
            <label className="text-xs text-slate-500">
              To{' '}
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="ml-1.5 px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-slate-800"
              />
            </label>
          </div>
        )}
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Active Users</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {activeUsersCount.toLocaleString()}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Points Issued</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 mt-1.5">
            {pointsIssued.toLocaleString()}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Points Redeemed</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-orange-600 mt-1.5">
            {pointsRedeemed.toLocaleString()}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Outstanding Points</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {outstandingPoints.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Current balance</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">New Rewards</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {filteredRewards.length.toLocaleString()}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Redemptions</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {filteredVouchers.length.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Dual-Axis Trend Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-bold text-slate-900">Points Issued vs. Redeemed</h2>
              <InfoTooltip text="Compares Platform Points issued (left axis) and redeemed (left axis) against Loyalty Vouchers generated (right axis)." />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {rangeSubtitle} · Burn rate {burnRate}%
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Issued</span>
              <strong className="font-mono text-slate-900">
                {pointsIssued.toLocaleString()} pts
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              <span>Redeemed</span>
              <strong className="font-mono text-slate-900">
                {pointsRedeemed.toLocaleString()} pts
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <span>Vouchers</span>
              <strong className="font-mono text-slate-900">
                {filteredVouchers.length.toLocaleString()}
              </strong>
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full min-w-[560px] h-auto select-none"
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="gradIssued" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.20" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="gradRedeemed" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f97316" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#f97316" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="gradVouchers" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal Gridlines & Left/Right Y Labels */}
            {[0, 1, 2, 3, 4].map((tick) => {
              const ptsVal = tick * niceStepPts;
              const vVal = tick * niceStepV;
              const y = yPts(ptsVal);
              return (
                <g key={tick}>
                  <line
                    x1={PAD.left}
                    y1={y}
                    x2={W - PAD.right}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                    strokeDasharray={tick === 0 ? undefined : '3 4'}
                  />
                  <text
                    x={PAD.left - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#94a3b8"
                  >
                    {ptsVal}
                  </text>
                  <text
                    x={W - PAD.right + 10}
                    y={y + 4}
                    textAnchor="start"
                    fontSize="11"
                    fill="#94a3b8"
                  >
                    {vVal}
                  </text>
                </g>
              );
            })}

            {/* Area Fills */}
            <path d={buildArea(redeemedPts)} fill="url(#gradRedeemed)" />
            <path d={buildArea(vouchers.length ? voucherPts : [])} fill="url(#gradVouchers)" />
            <path d={buildArea(issuedPts)} fill="url(#gradIssued)" />

            {/* Lines */}
            <path
              d={buildLine(redeemedPts)}
              fill="none"
              stroke="#f97316"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d={buildLine(voucherPts)}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d={buildLine(issuedPts)}
              fill="none"
              stroke="#10b981"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Hover Guide */}
            {hoverIdx !== null && chartSeries[hoverIdx] && (
              <line
                x1={xFor(hoverIdx)}
                y1={PAD.top}
                x2={xFor(hoverIdx)}
                y2={PAD.top + plotH}
                stroke="#cbd5e1"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            )}

            {/* Dots */}
            {chartSeries.map((_, i) => (
              <g key={i}>
                <circle
                  cx={redeemedPts[i].x}
                  cy={redeemedPts[i].y}
                  r={hoverIdx === i ? 5 : 3.5}
                  fill="#f97316"
                  stroke="#fff"
                  strokeWidth="2"
                />
                <circle
                  cx={voucherPts[i].x}
                  cy={voucherPts[i].y}
                  r={hoverIdx === i ? 5 : 3.5}
                  fill="#3b82f6"
                  stroke="#fff"
                  strokeWidth="2"
                />
                <circle
                  cx={issuedPts[i].x}
                  cy={issuedPts[i].y}
                  r={hoverIdx === i ? 5 : 3.5}
                  fill="#10b981"
                  stroke="#fff"
                  strokeWidth="2"
                />
              </g>
            ))}

            {/* X-Axis Labels & Invisible Hover Hit Columns */}
            {chartSeries.map((b, i) => {
              const cx = xFor(i);
              const colW = plotW / Math.max(1, chartSeries.length);
              return (
                <g key={`${b.label}-${i}`}>
                  <text
                    x={cx}
                    y={H - 12}
                    textAnchor="middle"
                    fontSize="11"
                    fill={hoverIdx === i ? '#0f172a' : '#64748b'}
                    fontWeight={hoverIdx === i ? 600 : 400}
                  >
                    {b.label}
                  </text>
                  <rect
                    x={cx - colW / 2}
                    y={PAD.top}
                    width={colW}
                    height={plotH + 24}
                    fill="transparent"
                    onMouseEnter={() => setHoverIdx(i)}
                  />
                </g>
              );
            })}

            {/* SVG Hover Tooltip */}
            {hoverIdx !== null && chartSeries[hoverIdx] && (() => {
              const b = chartSeries[hoverIdx];
              const cx = xFor(hoverIdx);
              const tipW = 152;
              const tipH = 68;
              const tx = cx + tipW + 14 > W - PAD.right ? cx - tipW - 12 : cx + 12;
              return (
                <g transform={`translate(${tx}, ${PAD.top + 4})`} className="pointer-events-none">
                  <rect
                    width={tipW}
                    height={tipH}
                    rx="8"
                    fill="#0f172a"
                    opacity="0.95"
                  />
                  <text x="10" y="17" fontSize="11" fontWeight="700" fill="#fff">
                    {b.label}
                  </text>
                  <text x="10" y="34" fontSize="10.5" fill="#6ee7b7">
                    Issued: +{b.issued.toLocaleString()} pts
                  </text>
                  <text x="10" y="48" fontSize="10.5" fill="#fdba74">
                    Redeemed: -{b.redeemed.toLocaleString()} pts
                  </text>
                  <text x="10" y="61" fontSize="10.5" fill="#93c5fd">
                    Vouchers: {b.vouchersCount}
                  </text>
                </g>
              );
            })()}
          </svg>
        </div>
      </div>

      {/* RECENT ACTIVITY */}
      <div className="space-y-3 pt-1">
        <div className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
          Recent Activity
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Points Transactions */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Points Transactions{' '}
                <span className="font-normal text-slate-400">({transactions.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate?.('ledger')}
                className="text-xs font-semibold text-orange-600 hover:text-orange-700"
              >
                Open Ledger
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-2.5 px-5 font-medium">User</th>
                    <th className="py-2.5 px-3 font-medium">Type</th>
                    <th className="py-2.5 px-3 font-medium">Date</th>
                    <th className="py-2.5 px-5 font-medium text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentTransactions.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-5 font-semibold text-slate-900 whitespace-nowrap">
                        {t.userName}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {txTypeLabel(t.transactionType)}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500 whitespace-nowrap">
                        {t.date.slice(0, 10)}
                      </td>
                      <td
                        className={`py-3 px-5 text-right font-mono font-bold whitespace-nowrap ${
                          t.pointsIn > 0 ? 'text-emerald-600' : 'text-orange-600'
                        }`}
                      >
                        {t.pointsIn > 0 ? `+${t.pointsIn}` : `-${t.pointsOut}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Reward Redemptions (Loyalty Vouchers LY-*) */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Reward Redemptions{' '}
                <span className="font-normal text-slate-400">({vouchers.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate?.('vouchers')}
                className="text-xs font-semibold text-orange-600 hover:text-orange-700"
              >
                View Vouchers
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-2.5 px-5 font-medium">Voucher</th>
                    <th className="py-2.5 px-3 font-medium">Customer</th>
                    <th className="py-2.5 px-3 font-medium">Date</th>
                    <th className="py-2.5 px-5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentVouchers.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-5 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {v.code}
                      </td>
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        {v.userName}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500 whitespace-nowrap">
                        {v.createdAt.slice(0, 10)}
                      </td>
                      <td className="py-3 px-5 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold capitalize ${
                            v.status === 'available'
                              ? 'bg-emerald-50 text-emerald-700'
                              : v.status === 'redeemed'
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {v.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const EARNING_UNIT_LABELS: Record<LoyaltyEarningMethodKey, string> = {
  daily_checkin: 'pts / check-in',
  write_review: 'pts / review',
  upload_photos: 'pts / photo',
  complete_booking: 'pts / booking',
  referral: 'pts / new user',
  campaign: 'pts / milestone',
};

export const EarnPointsSettingsSection: React.FC = () => {
  const {
    settings,
    updateSettings,
    checkinConfig,
    updateCheckinConfig,
    earningMethods,
    updateEarningMethod,
    checkinRecords,
  } = useLoyalty();

  const [checkinMoreOpen, setCheckinMoreOpen] = useState(true);
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [recordSearch, setRecordSearch] = useState('');
  const [policyNote, setPolicyNote] = useState<string | null>(null);

  const weeklyTotal = checkinConfig.schedule.reduce((s, d) => s + d.points, 0);

  const inlineRules = useMemo(
    () => earningMethods.filter((m) => m.key !== 'daily_checkin'),
    [earningMethods]
  );

  const filteredRecords = useMemo(() => {
    const q = recordSearch.trim().toLowerCase();
    if (!q) return checkinRecords;
    return checkinRecords.filter(
      (r) =>
        r.userName.toLowerCase().includes(q) ||
        r.userId.toLowerCase().includes(q) ||
        r.checkinDate.includes(q)
    );
  }, [checkinRecords, recordSearch]);

  const showLockedNote = (msg: string) => {
    setPolicyNote(msg);
    setTimeout(() => setPolicyNote(null), 2600);
  };

  const handleDayPoints = (day: number, rawVal: string) => {
    const nextPts = Math.max(1, Math.floor(Number(rawVal) || 1));
    updateCheckinConfig({
      ...checkinConfig,
      schedule: checkinConfig.schedule.map((s) => (s.day === day ? { ...s, points: nextPts } : s)),
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Earn Points Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Edit points and daily limits directly inline. Open More on any row for schedule or
            advanced rules.
          </p>
        </div>
        {policyNote && (
          <div className="px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-xs font-medium text-orange-800">
            {policyNote}
          </div>
        )}
      </div>

      {/* Unified Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
        {/* 1. Global Points Policy */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold text-slate-900">Global Points Policy</h2>
                <InfoTooltip text="Controls global Platform Points earning and caps across the User App and Merchant Console." />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Points never expire · Applies across User App &amp; Merchant CMS
              </p>
            </div>
            <ToggleSwitch
              checked={settings.enabled}
              onChange={() => updateSettings({ ...settings, enabled: !settings.enabled })}
              label="Toggle Global Loyalty Program"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Points Name
              </label>
              <input
                type="text"
                value={settings.pointsName}
                onChange={(e) => updateSettings({ ...settings, pointsName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1.5">
                <span>Daily Total Limit (pts/day)</span>
                <InfoTooltip text="Maximum total Platform Points a single user can earn per day across all rules." />
              </label>
              <input
                type="number"
                min={0}
                value={settings.dailyEarningLimit}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    dailyEarningLimit: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-3.5 py-2 text-sm font-mono text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1.5">
                <span>Max Balance per User</span>
                <InfoTooltip text="Upper cap on a user's lifetime unspent Platform Points balance." />
              </label>
              <input
                type="number"
                min={100}
                value={settings.maxPointsPerUser}
                onChange={(e) =>
                  updateSettings({
                    ...settings,
                    maxPointsPerUser: Math.max(100, Math.floor(Number(e.target.value) || 100)),
                  })
                }
                className="w-full px-3.5 py-2 text-sm font-mono text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {/* 2. Daily Check-in Rewards */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">Daily Check-in Rewards</h2>
                <span className="text-xs font-bold text-orange-600">
                  7-day total: {weeklyTotal} pts
                </span>
                <InfoTooltip text="Standard 7-day cycle with no extra Day 7 bonus. Restarts from Day 1 after Day 7 or if a day is missed." />
              </div>
              <p className="text-xs text-slate-500 mt-0.5 font-mono">
                {checkinConfig.startDate} → {checkinConfig.endDate} · Cambodia (GMT+7)
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setCheckinMoreOpen((o) => !o)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  checkinMoreOpen
                    ? 'bg-orange-50 text-orange-600'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>More</span>
                {checkinMoreOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
              <ToggleSwitch
                checked={checkinConfig.enabled}
                onChange={() =>
                  updateCheckinConfig({ ...checkinConfig, enabled: !checkinConfig.enabled })
                }
                label="Toggle Daily Check-in"
              />
            </div>
          </div>

          {/* 7-Day Inline Inputs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {checkinConfig.schedule.map((item) => (
              <div key={item.day} className="space-y-1.5">
                <label
                  className={`block text-[11px] font-semibold ${
                    item.day === 7 ? 'text-orange-600' : 'text-slate-500'
                  }`}
                >
                  Day {item.day}
                </label>
                <input
                  type="number"
                  min={1}
                  value={item.points}
                  onChange={(e) => handleDayPoints(item.day, e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono font-semibold text-center text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>
            ))}
          </div>

          {/* Expandable Check-in Schedule & Policies */}
          {checkinMoreOpen && (
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Eligible Users
                  </label>
                  <select
                    value={checkinConfig.eligibleUsers}
                    onChange={(e) =>
                      updateCheckinConfig({
                        ...checkinConfig,
                        eligibleUsers: e.target.value as DailyCheckinConfig['eligibleUsers'],
                      })
                    }
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  >
                    <option value="all">All Registered Users</option>
                    <option value="verified">Verified Phone Users</option>
                    <option value="members">Active Membership Users</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={checkinConfig.startDate}
                    onChange={(e) =>
                      updateCheckinConfig({ ...checkinConfig, startDate: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={checkinConfig.endDate}
                    onChange={(e) =>
                      updateCheckinConfig({ ...checkinConfig, endDate: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    title: 'Repeat Cycle',
                    sub: 'Restart Day 1 after Day 7',
                    note: 'Repeat Cycle is required by platform loyalty policy.',
                  },
                  {
                    title: 'Missed-Day Reset',
                    sub: 'Reset to Day 1 if missed',
                    note: 'Missed-Day Reset is active; earned points are never deducted.',
                  },
                  {
                    title: 'One Check-in Per Day',
                    sub: 'Prevent duplicate rewards',
                    note: 'One check-in per day (GMT+7 Cambodia) is enforced.',
                  },
                ].map((rule) => (
                  <div
                    key={rule.title}
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/40"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900">{rule.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{rule.sub}</div>
                    </div>
                    <ToggleSwitch
                      checked
                      onChange={() => showLockedNote(rule.note)}
                      label={rule.title}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 3. Inline Earning Rules Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="py-3 px-6">Earning Rule</th>
                <th className="py-3 px-4">Reward Points</th>
                <th className="py-3 px-4">
                  <span className="inline-flex items-center gap-1">
                    <span>Daily Limit</span>
                    <InfoTooltip text="Maximum number of rewarded actions a user can complete per day for this rule." />
                  </span>
                </th>
                <th className="py-3 px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inlineRules.map((method: LoyaltyEarningMethod) => {
                const isOpen = expandedRuleId === method.id;
                return (
                  <React.Fragment key={method.id}>
                    <tr className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="text-sm font-bold text-slate-900">{method.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{method.description}</div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="inline-flex items-center gap-2.5">
                          <input
                            type="number"
                            min={0}
                            value={method.pointsAmount}
                            onChange={(e) =>
                              updateEarningMethod(method.id, {
                                pointsAmount: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                              })
                            }
                            className="w-16 px-2.5 py-1.5 text-sm font-mono font-semibold text-center text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                          />
                          <span className="text-xs text-slate-500 whitespace-nowrap">
                            {EARNING_UNIT_LABELS[method.key] || 'pts / action'}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="inline-flex items-center gap-2 text-xs text-slate-500">
                          <span>Max</span>
                          <input
                            type="number"
                            min={0}
                            value={method.dailyLimit}
                            onChange={(e) =>
                              updateEarningMethod(method.id, {
                                dailyLimit: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                              })
                            }
                            className="w-14 px-2 py-1.5 text-sm font-mono font-semibold text-center text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                          />
                          <span>/ day</span>
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => setExpandedRuleId(isOpen ? null : method.id)}
                            className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-md transition-colors ${
                              isOpen
                                ? 'text-orange-600 bg-orange-50'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                          >
                            <span>More</span>
                            {isOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <ToggleSwitch
                            checked={method.enabled}
                            onChange={() =>
                              updateEarningMethod(method.id, { enabled: !method.enabled })
                            }
                            label={`Toggle ${method.name}`}
                          />
                        </div>
                      </td>
                    </tr>

                    {isOpen && (
                      <tr className="bg-slate-50/60">
                        <td colSpan={4} className="px-6 py-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Max Earning Count (0 = Unlimited)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={method.maxEarningCount}
                                onChange={(e) =>
                                  updateEarningMethod(method.id, {
                                    maxEarningCount: Math.max(
                                      0,
                                      Math.floor(Number(e.target.value) || 0)
                                    ),
                                  })
                                }
                                className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Eligibility
                              </label>
                              <input
                                type="text"
                                value={method.eligibility}
                                onChange={(e) =>
                                  updateEarningMethod(method.id, { eligibility: e.target.value })
                                }
                                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Conditions
                              </label>
                              <input
                                type="text"
                                value={method.conditions}
                                onChange={(e) =>
                                  updateEarningMethod(method.id, { conditions: e.target.value })
                                }
                                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collapsible Check-in Records Audit Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setRecordsOpen((o) => !o)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50/70 transition-colors"
        >
          <div>
            <span className="text-sm font-bold text-slate-900">Check-in Records</span>
            <span className="ml-2 text-xs text-slate-400">({checkinRecords.length})</span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
            <span>{recordsOpen ? 'Hide' : 'Show'}</span>
            {recordsOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {recordsOpen && (
          <div className="border-t border-slate-100">
            <div className="px-5 py-3 flex justify-end bg-slate-50/50 border-b border-slate-100">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                  placeholder="Search user or date..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-5 font-medium">User</th>
                    <th className="py-2.5 px-4 font-medium">Check-in Date</th>
                    <th className="py-2.5 px-4 font-medium">Day</th>
                    <th className="py-2.5 px-4 font-medium text-right">Points</th>
                    <th className="py-2.5 px-4 font-medium text-right">Streak</th>
                    <th className="py-2.5 px-5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-5">
                        <div className="font-semibold text-slate-900">{r.userName}</div>
                        <div className="text-[11px] font-mono text-slate-400">{r.userId}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">{r.checkinDate}</td>
                      <td className="py-2.5 px-4 text-slate-700">Day {r.checkinDay}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-600">
                        +{r.pointsEarned}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-slate-600">
                        {r.currentStreak} days
                      </td>
                      <td className="py-2.5 px-5">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                          Completed
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
