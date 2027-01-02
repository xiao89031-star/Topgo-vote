import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Coins,
  Crown,
  DollarSign,
  Edit3,
  Eye,
  Filter,
  Gem,
  Gift,
  HelpCircle,
  History,
  MessageSquareWarning,
  PauseCircle,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  LoyaltyMembershipLevel,
  LoyaltyReward,
  LoyaltyRewardStatus,
  LoyaltyTransactionType,
  useLoyaltyPrototype,
} from '../../context/LoyaltyPrototypeContext';
import { SafeImage } from '../shared/LoyaltySafeImage';
import { EarnPointsSettingsPanel } from './EarnPointsSettingsPanel';

export type PlatformLoyaltySection =
  | 'loyalty_dashboard'
  | 'loyalty_earning'
  | 'loyalty_ledger'
  | 'loyalty_membership'
  | 'loyalty_rewards';

const TRANSACTION_TYPES: LoyaltyTransactionType[] = [
  'Check-in',
  'Consecutive Check-in',
  'Review',
  'Photo Upload',
  'Booking',
  'Referral',
  'Campaign',
  'Reward Redemption',
  'Admin Adjustment',
];

function RewardStatusPill({ status }: { status: LoyaltyRewardStatus }) {
  const styles: Record<LoyaltyRewardStatus, string> = {
    Draft: 'bg-slate-100 text-slate-700',
    'Pending Approval': 'bg-amber-50 text-amber-800 border border-amber-200',
    Approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    Rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
    Inactive: 'bg-slate-100 text-slate-500 border border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold whitespace-nowrap ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function HelpTip({
  text,
  align = 'left',
}: {
  text: string;
  align?: 'left' | 'center' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const posClass =
    align === 'right'
      ? 'right-0'
      : align === 'center'
      ? 'left-1/2 -translate-x-1/2'
      : 'left-0';

  return (
    <span
      className="relative inline-flex items-center align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={text}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        onBlur={() => setOpen(false)}
        className="text-slate-400 hover:text-orange-500 focus:text-orange-500 focus:outline-none transition-colors cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className={`absolute bottom-full mb-2 ${posClass} z-30 w-64 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-normal leading-relaxed text-white shadow-lg pointer-events-none`}
        >
          {text}
        </span>
      )}
    </span>
  );
}

function niceAxisMax(rawMax: number): number {
  if (rawMax <= 0) return 100;
  const step = Math.ceil(rawMax / 4 / 10) * 10 || Math.ceil(rawMax / 4);
  return step * 4;
}

function niceCountMax(rawMax: number): number {
  if (rawMax <= 0) return 4;
  return Math.max(4, Math.ceil(rawMax / 4) * 4);
}

function PointsComparisonChart({
  data,
  subtitle,
  helpText,
}: {
  data: { label: string; earned: number; redeemed: number; redemptions: number }[];
  subtitle: string;
  helpText?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const rawMax = Math.max(0, ...data.flatMap((d) => [d.earned, d.redeemed]));
  const yMax = niceAxisMax(rawMax);
  const yTicks = [yMax, Math.round(yMax * 0.75), Math.round(yMax * 0.5), Math.round(yMax * 0.25), 0];

  const rawVoucherMax = Math.max(0, ...data.map((d) => d.redemptions));
  const vMax = niceCountMax(rawVoucherMax);
  const vTicks = [vMax, Math.round(vMax * 0.75), Math.round(vMax * 0.5), Math.round(vMax * 0.25), 0];

  const totalEarned = data.reduce((s, d) => s + d.earned, 0);
  const totalRedeemed = data.reduce((s, d) => s + d.redeemed, 0);
  const totalVouchers = data.reduce((s, d) => s + d.redemptions, 0);
  const netRatio = totalEarned > 0 ? Math.round((totalRedeemed / totalEarned) * 100) : 0;
  const hasData = totalEarned > 0 || totalRedeemed > 0 || totalVouchers > 0;

  const getX = (idx: number) =>
    data.length <= 1 ? 50 : (idx / (data.length - 1)) * 100;
  const getY = (val: number) => (yMax > 0 ? 100 - (val / yMax) * 100 : 100);
  const getVY = (val: number) => (vMax > 0 ? 100 - (val / vMax) * 100 : 100);

  const earnedPoints = data.map((d, i) => ({ x: getX(i), y: getY(d.earned) }));
  const redeemedPoints = data.map((d, i) => ({ x: getX(i), y: getY(d.redeemed) }));
  const voucherPoints = data.map((d, i) => ({ x: getX(i), y: getVY(d.redemptions) }));

  const toLinePath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  const toAreaPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return '';
    return `${toLinePath(pts)} L ${pts[pts.length - 1].x} 100 L ${pts[0].x} 100 Z`;
  };

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;
  const activeX = hoveredIdx !== null ? getX(hoveredIdx) : 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
            <span>Points Issued vs. Redeemed</span>
            {helpText && <HelpTip text={helpText} align="left" />}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {subtitle}
            {totalEarned > 0 ? ` · Burn rate ${netRatio}%` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            <span className="text-slate-500">Issued</span>
            <span className="font-mono font-bold text-slate-900 tabular-nums">
              {totalEarned.toLocaleString()} pts
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-600 inline-block" />
            <span className="text-slate-500">Redeemed</span>
            <span className="font-mono font-bold text-slate-900 tabular-nums">
              {totalRedeemed.toLocaleString()} pts
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
            <span className="text-slate-500">Vouchers</span>
            <span className="font-mono font-bold text-slate-900 tabular-nums">
              {totalVouchers.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {hasData ? (
        <div className="pt-3">
          <div className="flex gap-3">
            {/* Left Y-Axis Labels (Points) */}
            <div className="flex flex-col justify-between h-52 text-right text-[11px] font-mono text-slate-400 tabular-nums select-none shrink-0 min-w-[30px]">
              {yTicks.map((t, i) => (
                <span key={`y-${i}-${t}`} className="leading-none">
                  {t.toLocaleString()}
                </span>
              ))}
            </div>

            {/* Chart Canvas */}
            <div
              className="relative flex-1 h-52"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Dashed Horizontal Gridlines + Solid Baseline */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                {yTicks.map((t, i) => (
                  <div
                    key={`g-${i}-${t}`}
                    className={`w-full ${
                      i === yTicks.length - 1
                        ? 'border-b border-slate-200'
                        : 'border-b border-dashed border-slate-200/90'
                    }`}
                  />
                ))}
              </div>

              {/* SVG Area Fills & Crisp Non-Scaling Lines */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
              >
                <defs>
                  <linearGradient id="ptsIssuedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#16A34A" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#16A34A" stopOpacity="0.01" />
                  </linearGradient>
                  <linearGradient id="ptsRedeemedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EA580C" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#EA580C" stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient id="ptsVouchersGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {data.length > 1 && (
                  <>
                    <path d={toAreaPath(earnedPoints)} fill="url(#ptsIssuedGrad)" />
                    <path d={toAreaPath(redeemedPoints)} fill="url(#ptsRedeemedGrad)" />
                    <path d={toAreaPath(voucherPoints)} fill="url(#ptsVouchersGrad)" />
                    <path
                      d={toLinePath(earnedPoints)}
                      fill="none"
                      stroke="#16A34A"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      d={toLinePath(redeemedPoints)}
                      fill="none"
                      stroke="#EA580C"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      d={toLinePath(voucherPoints)}
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </>
                )}
              </svg>

              {/* Vertical Hover Crosshair */}
              {hoveredIdx !== null && (
                <div
                  className="absolute top-0 bottom-0 border-l border-dashed border-slate-300 pointer-events-none"
                  style={{ left: `${activeX}%` }}
                />
              )}

              {/* Perfectly Circular HTML Data Dots */}
              {data.map((pt, i) => {
                const isActive = hoveredIdx === i;
                return (
                  <React.Fragment key={`${pt.label}-${i}`}>
                    <span
                      className={`absolute rounded-full bg-emerald-600 border-2 border-white shadow-sm pointer-events-none transition-transform ${
                        isActive ? 'w-3 h-3 scale-110 z-10' : 'w-2.5 h-2.5'
                      }`}
                      style={{
                        left: `${earnedPoints[i].x}%`,
                        top: `${earnedPoints[i].y}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                    />
                    <span
                      className={`absolute rounded-full bg-orange-600 border-2 border-white shadow-sm pointer-events-none transition-transform ${
                        isActive ? 'w-3 h-3 scale-110 z-10' : 'w-2.5 h-2.5'
                      }`}
                      style={{
                        left: `${redeemedPoints[i].x}%`,
                        top: `${redeemedPoints[i].y}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                    />
                    <span
                      className={`absolute rounded-full bg-blue-600 border-2 border-white shadow-sm pointer-events-none transition-transform ${
                        isActive ? 'w-3 h-3 scale-110 z-10' : 'w-2.5 h-2.5'
                      }`}
                      style={{
                        left: `${voucherPoints[i].x}%`,
                        top: `${voucherPoints[i].y}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                    />
                  </React.Fragment>
                );
              })}

              {/* Interactive Hover Hit Targets */}
              <div className="absolute inset-0 flex">
                {data.map((pt, i) => (
                  <div
                    key={`hit-${pt.label}-${i}`}
                    className="flex-1 h-full cursor-crosshair"
                    onMouseEnter={() => setHoveredIdx(i)}
                  />
                ))}
              </div>

              {/* Floating Hover Tooltip */}
              {activePoint && hoveredIdx !== null && (
                <div
                  className="absolute -top-2 z-20 pointer-events-none bg-slate-900 text-white rounded-lg px-3 py-2 text-[11px] shadow-lg whitespace-nowrap space-y-0.5"
                  style={{
                    left: `${Math.min(88, Math.max(12, activeX))}%`,
                    transform: 'translate(-50%, -100%)',
                  }}
                >
                  <p className="font-semibold text-slate-200 mb-1">{activePoint.label}</p>
                  <p className="font-mono tabular-nums flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                    Issued: {activePoint.earned.toLocaleString()} pts
                  </p>
                  <p className="font-mono tabular-nums flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-400 inline-block" />
                    Redeemed: {activePoint.redeemed.toLocaleString()} pts
                  </p>
                  <p className="font-mono tabular-nums flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block" />
                    Vouchers: {activePoint.redemptions.toLocaleString()}
                  </p>
                </div>
              )}
            </div>

            {/* Right Y-Axis Labels (Vouchers) */}
            <div className="flex flex-col justify-between h-52 text-left text-[11px] font-mono text-slate-400 tabular-nums select-none shrink-0 min-w-[24px]">
              {vTicks.map((t, i) => (
                <span key={`v-${i}-${t}`} className="leading-none">
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* X-Axis Date Labels */}
          <div className="flex justify-between pl-[42px] pr-[36px] mt-2.5 text-[11px] text-slate-500">
            {data.map((pt, i) => (
              <span
                key={`lbl-${pt.label}-${i}`}
                className="truncate text-center"
              >
                {pt.label}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="h-52 flex items-center justify-center rounded-lg bg-slate-50 text-xs text-slate-400">
          No points or redemption activity in selected date range
        </div>
      )}
    </div>
  );
}

type DashboardRangePreset = '7d' | '30d' | '90d' | 'all' | 'custom';

function toIsoDateOnly(raw: string): string {
  return raw.slice(0, 10);
}

function addDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function diffDaysIso(start: string, end: string): number {
  const [y1, m1, d1] = start.split('-').map(Number);
  const [y2, m2, d2] = end.split('-').map(Number);
  return Math.max(0, Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000));
}

function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatMonthLabel(isoMonth: string): string {
  const [y, m] = isoMonth.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });
}

export const PlatformLoyaltyPrototype: React.FC<{
  section: PlatformLoyaltySection;
  onNavigate?: (sec: string) => void;
}> = ({ section, onNavigate }) => {
  const {
    pointsSettings,
    checkinConfig,
    earningMethods,
    membershipLevels,
    loyaltyUsers,
    transactions,
    rewards,
    vouchers,
    trendSeries,
    getUserMembershipStatus,
    updatePointsSettings,
    updateCheckinConfig,
    updateEarningMethod,
    adjustUserPoints,
    saveMembershipLevel,
    toggleMembershipLevelStatus,
    moderateReward,
    confirmVoucherRedemption,
  } = useLoyaltyPrototype();

  // ---- Points Ledger Filters & Detail & Adjust ----
  const [ledgerUserFilter, setLedgerUserFilter] = useState<string>('all');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<string>('all');
  const [ledgerDirectionFilter, setLedgerDirectionFilter] = useState<
    'all' | 'Earned' | 'Redeemed'
  >('all');
  const [ledgerDateFrom, setLedgerDateFrom] = useState<string>('');
  const [ledgerDateTo, setLedgerDateTo] = useState<string>('');
  const [selectedLedgerUserId, setSelectedLedgerUserId] = useState<string | null>(
    null
  );

  // Adjust Points Modal
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustUserId, setAdjustUserId] = useState<string>(
    loyaltyUsers[0]?.userId ?? 'u_dara'
  );
  const [adjustMode, setAdjustMode] = useState<'add' | 'deduct'>('add');
  const [adjustAmount, setAdjustAmount] = useState<string>('50');
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [adjustError, setAdjustError] = useState<string>('');

  // ---- Membership Edit Modal ----
  const [editingLevel, setEditingLevel] =
    useState<LoyaltyMembershipLevel | null>(null);
  const [levelBenefitsText, setLevelBenefitsText] = useState('');
  const [levelError, setLevelError] = useState('');

  // ---- Rewards Management Filters & Modals ----
  const [rewardSearch, setRewardSearch] = useState('');
  const [rewardStatusFilter, setRewardStatusFilter] = useState<
    'all' | LoyaltyRewardStatus
  >('all');
  const [viewingReward, setViewingReward] = useState<LoyaltyReward | null>(null);
  const [moderationModal, setModerationModal] = useState<{
    reward: LoyaltyReward;
    action: 'reject' | 'request_changes';
  } | null>(null);
  const [moderationNote, setModerationNote] = useState('');

  // ---- Dashboard Time Range Filter ----
  const [dashboardRange, setDashboardRange] = useState<DashboardRangePreset>('7d');
  const [customStartDate, setCustomStartDate] = useState<string>('2026-11-27');
  const [customEndDate, setCustomEndDate] = useState<string>('2026-12-03');

  // ---- Redemption Management Filters & Feedback ----
  const [redemptionSearch, setRedemptionSearch] = useState('');
  const [redemptionStatusFilter, setRedemptionStatusFilter] = useState<
    'all' | 'Available' | 'Redeemed' | 'Expired'
  >('all');
  const [redemptionNotice, setRedemptionNotice] = useState('');

  // Aggregates
  const dashboardStats = useMemo(() => {
    const usersWithPoints = loyaltyUsers.filter((u) => u.availablePoints > 0).length;
    const totalIssued = loyaltyUsers.reduce((s, u) => s + u.totalEarned, 0);
    const totalRedeemed = loyaltyUsers.reduce((s, u) => s + u.totalRedeemed, 0);
    const outstandingPoints = loyaltyUsers.reduce(
      (s, u) => s + u.availablePoints,
      0
    );
    const totalRewards = rewards.length;
    const totalRedemptions = vouchers.length;
    return {
      usersWithPoints,
      totalIssued,
      totalRedeemed,
      outstandingPoints,
      totalRewards,
      totalRedemptions,
    };
  }, [loyaltyUsers, rewards, vouchers]);

  // ============================================================================
  // 4.1 LOYALTY DASHBOARD (with Time-Range Filter)
  // ============================================================================
  if (section === 'loyalty_dashboard') {
    const allDates = [
      ...transactions.map((t) => toIsoDateOnly(t.date)),
      ...vouchers.map((v) => toIsoDateOnly(v.redemptionDate)),
      ...rewards.map((r) => toIsoDateOnly(r.createdAt)),
    ]
      .filter(Boolean)
      .sort();

    const anchorEnd = allDates[allDates.length - 1] ?? '2026-12-03';
    const earliestDate = allDates[0] ?? '2026-10-01';

    let rangeStart = earliestDate;
    let rangeEnd = anchorEnd;
    let rangeLabel = 'All time';

    if (dashboardRange === '7d') {
      rangeStart = addDaysIso(anchorEnd, -6);
      rangeEnd = anchorEnd;
      rangeLabel = 'Last 7 days';
    } else if (dashboardRange === '30d') {
      rangeStart = addDaysIso(anchorEnd, -29);
      rangeEnd = anchorEnd;
      rangeLabel = 'Last 30 days';
    } else if (dashboardRange === '90d') {
      rangeStart = addDaysIso(anchorEnd, -89);
      rangeEnd = anchorEnd;
      rangeLabel = 'Last 90 days';
    } else if (dashboardRange === 'custom') {
      const a = customStartDate || anchorEnd;
      const b = customEndDate || anchorEnd;
      rangeStart = a <= b ? a : b;
      rangeEnd = a <= b ? b : a;
      rangeLabel = `${formatShortDate(rangeStart)} – ${formatShortDate(rangeEnd)}`;
    }

    const inRange = (rawDate: string) => {
      if (dashboardRange === 'all') return true;
      const d = toIsoDateOnly(rawDate);
      return d >= rangeStart && d <= rangeEnd;
    };

    const filteredTransactions = transactions
      .filter((tx) => inRange(tx.date))
      .sort((a, b) => b.date.localeCompare(a.date));

    const filteredVouchers = vouchers
      .filter((v) => inRange(v.redemptionDate))
      .sort((a, b) => b.redemptionDate.localeCompare(a.redemptionDate));

    const filteredRewards = rewards.filter((r) => inRange(r.createdAt));

    const activeUserIds = new Set([
      ...filteredTransactions.map((t) => t.userId),
      ...filteredVouchers.map((v) => v.userId),
    ]);

    const scopedIssued = filteredTransactions
      .filter((t) => t.points > 0)
      .reduce((s, t) => s + t.points, 0);

    const scopedRedeemed = filteredTransactions
      .filter((t) => t.points < 0)
      .reduce((s, t) => s + Math.abs(t.points), 0);

    const isAllTime = dashboardRange === 'all';

    const kpiCards = [
      {
        label: isAllTime ? 'Users with Points' : 'Active Users',
        value: (isAllTime ? dashboardStats.usersWithPoints : activeUserIds.size).toLocaleString(),
        nav: 'loyalty_ledger',
        tone: 'text-slate-900',
      },
      {
        label: 'Points Issued',
        value: (isAllTime ? dashboardStats.totalIssued : scopedIssued).toLocaleString(),
        nav: 'loyalty_ledger',
        tone: 'text-emerald-700',
      },
      {
        label: 'Points Redeemed',
        value: (isAllTime ? dashboardStats.totalRedeemed : scopedRedeemed).toLocaleString(),
        nav: 'coupon_management',
        tone: 'text-orange-600',
      },
      {
        label: 'Outstanding Points',
        value: dashboardStats.outstandingPoints.toLocaleString(),
        sub: 'Current balance',
        nav: 'loyalty_ledger',
        tone: 'text-slate-900',
      },
      {
        label: isAllTime ? 'Total Rewards' : 'New Rewards',
        value: (isAllTime ? dashboardStats.totalRewards : filteredRewards.length).toLocaleString(),
        nav: 'campaign_management',
        tone: 'text-slate-900',
      },
      {
        label: 'Redemptions',
        value: (isAllTime ? dashboardStats.totalRedemptions : filteredVouchers.length).toLocaleString(),
        nav: 'coupon_management',
        tone: 'text-slate-900',
      },
    ];

    // Build dynamic trend buckets matched to selected range
    const spanDays = diffDaysIso(rangeStart, rangeEnd) + 1;
    let trendBuckets: { label: string; earned: number; redeemed: number; redemptions: number }[] = [];

    if (dashboardRange !== 'all' && spanDays <= 14) {
      for (let i = 0; i < spanDays; i++) {
        const dayIso = addDaysIso(rangeStart, i);
        const earned = filteredTransactions
          .filter((t) => toIsoDateOnly(t.date) === dayIso && t.points > 0)
          .reduce((s, t) => s + t.points, 0);
        const redeemed = filteredTransactions
          .filter((t) => toIsoDateOnly(t.date) === dayIso && t.points < 0)
          .reduce((s, t) => s + Math.abs(t.points), 0);
        const redemptions = filteredVouchers.filter(
          (v) => toIsoDateOnly(v.redemptionDate) === dayIso
        ).length;
        trendBuckets.push({
          label: formatShortDate(dayIso),
          earned,
          redeemed,
          redemptions,
        });
      }
    } else if (dashboardRange !== 'all' && spanDays <= 92) {
      const bucketCount = spanDays <= 35 ? 6 : 6;
      const bucketSize = Math.max(1, Math.ceil(spanDays / bucketCount));
      for (let startOffset = 0; startOffset < spanDays; startOffset += bucketSize) {
        const bStart = addDaysIso(rangeStart, startOffset);
        const endOffset = Math.min(spanDays - 1, startOffset + bucketSize - 1);
        const bEnd = addDaysIso(rangeStart, endOffset);
        const earned = filteredTransactions
          .filter((t) => {
            const d = toIsoDateOnly(t.date);
            return d >= bStart && d <= bEnd && t.points > 0;
          })
          .reduce((s, t) => s + t.points, 0);
        const redeemed = filteredTransactions
          .filter((t) => {
            const d = toIsoDateOnly(t.date);
            return d >= bStart && d <= bEnd && t.points < 0;
          })
          .reduce((s, t) => s + Math.abs(t.points), 0);
        const redemptions = filteredVouchers.filter((v) => {
          const d = toIsoDateOnly(v.redemptionDate);
          return d >= bStart && d <= bEnd;
        }).length;
        trendBuckets.push({
          label: `${formatShortDate(bStart)}`,
          earned,
          redeemed,
          redemptions,
        });
      }
    } else {
      const monthMap = new Map<string, { earned: number; redeemed: number; redemptions: number }>();
      filteredTransactions.forEach((t) => {
        const m = t.date.slice(0, 7);
        const prev = monthMap.get(m) ?? { earned: 0, redeemed: 0, redemptions: 0 };
        if (t.points > 0) prev.earned += t.points;
        else prev.redeemed += Math.abs(t.points);
        monthMap.set(m, prev);
      });
      filteredVouchers.forEach((v) => {
        const m = v.redemptionDate.slice(0, 7);
        const prev = monthMap.get(m) ?? { earned: 0, redeemed: 0, redemptions: 0 };
        prev.redemptions += 1;
        monthMap.set(m, prev);
      });
      trendBuckets = Array.from(monthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, vals]) => ({
          label: formatMonthLabel(month),
          ...vals,
        }));
    }

    const pendingRewardsCount = rewards.filter(
      (r) => r.status === 'Pending Approval'
    ).length;

    const rangeDisplayText =
      dashboardRange === 'all'
        ? `${formatShortDate(earliestDate)} – ${formatShortDate(anchorEnd)}`
        : `${formatShortDate(rangeStart)} – ${formatShortDate(rangeEnd)}, ${rangeEnd.slice(0, 4)}`;

    const presetOptions: { id: DashboardRangePreset; label: string }[] = [
      { id: '7d', label: '7D' },
      { id: '30d', label: '30D' },
      { id: '90d', label: '90D' },
      { id: 'all', label: 'All Time' },
      { id: 'custom', label: 'Custom' },
    ];

    return (
      <div className="space-y-6">
        {/* Row 1: Header + Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-2xl">
              Loyalty Dashboard
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Overview of points issuance, redemption trends, and recent activity.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {pendingRewardsCount > 0 && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('campaign_management')}
                className="px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold hover:bg-amber-100 cursor-pointer whitespace-nowrap"
              >
                {pendingRewardsCount} Pending Approval
                {pendingRewardsCount === 1 ? '' : 's'}
              </button>
            )}
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('loyalty_earning')}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Configure Earning Rules
              </button>
            )}
          </div>
        </div>

        {/* Time-Range Selector Bar */}
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 mr-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Date Range</span>
            </div>
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5">
              {presetOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDashboardRange(opt.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    dashboardRange === opt.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {dashboardRange === 'custom' && (
              <div className="flex items-center gap-2 ml-1">
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-orange-400"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-orange-400"
                />
              </div>
            )}
          </div>

          <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
            Showing: <span className="text-slate-800 font-semibold">{rangeDisplayText}</span>
          </span>
        </div>

        {/* Row 2: 6 Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {kpiCards.map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate?.(card.nav)}
              className="text-left bg-white rounded-xl border border-slate-200 px-4 py-4 hover:border-orange-400 transition-colors cursor-pointer"
            >
              <span className="text-xs font-medium text-slate-500 block">
                {card.label}
              </span>
              <p className={`font-display font-bold text-2xl mt-2 tabular-nums ${card.tone}`}>
                {card.value}
              </p>
              {'sub' in card && card.sub && (
                <span className="text-[11px] text-slate-400 mt-1 block">{card.sub}</span>
              )}
            </button>
          ))}
        </div>

        {/* Row 3: Unified Dual-Axis Trend Chart */}
        <PointsComparisonChart
          data={trendBuckets.map((t) => ({
            label: t.label,
            earned: t.earned,
            redeemed: t.redeemed,
            redemptions: t.redemptions,
          }))}
          subtitle={rangeLabel}
          helpText="Left axis: points earned (green) and spent redeeming rewards (orange). Right axis: reward vouchers claimed (blue). Burn rate = Redeemed ÷ Issued."
        />

        {/* Row 4: Recent Activity */}
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recent Activity
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  Points Transactions
                  <span className="ml-2 text-xs font-normal text-slate-400 tabular-nums">
                    ({filteredTransactions.length})
                  </span>
                </h3>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('loyalty_ledger')}
                    className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                  >
                    Open Ledger
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">User</th>
                      <th className="px-4 py-2.5 font-semibold">Type</th>
                      <th className="px-4 py-2.5 font-semibold">Date</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                          No transactions in this date range
                        </td>
                      </tr>
                    ) : (
                      filteredTransactions.slice(0, 6).map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                            {tx.userName}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                            {tx.type}
                          </td>
                          <td className="px-4 py-2.5 text-slate-500 font-mono tabular-nums whitespace-nowrap">
                            {toIsoDateOnly(tx.date)}
                          </td>
                          <td
                            className={`px-4 py-2.5 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                              tx.points >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {tx.points >= 0 ? `+${tx.points}` : tx.points}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-display font-bold text-slate-900 text-sm">
                  Reward Redemptions
                  <span className="ml-2 text-xs font-normal text-slate-400 tabular-nums">
                    ({filteredVouchers.length})
                  </span>
                </h3>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('coupon_management')}
                    className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                  >
                    View Coupons
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Voucher</th>
                      <th className="px-4 py-2.5 font-semibold">Customer</th>
                      <th className="px-4 py-2.5 font-semibold">Date</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredVouchers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                          No redemptions in this date range
                        </td>
                      </tr>
                    ) : (
                      filteredVouchers.slice(0, 6).map((v) => (
                        <tr key={v.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-mono font-semibold text-slate-900 whitespace-nowrap">
                            {v.voucherCode}
                          </td>
                          <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                            {v.userName}
                          </td>
                          <td className="px-4 py-2.5 text-slate-500 font-mono tabular-nums whitespace-nowrap">
                            {toIsoDateOnly(v.redemptionDate)}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                v.status === 'Redeemed'
                                  ? 'bg-blue-50 text-blue-700'
                                  : v.status === 'Available'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {v.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 4.2 EARN POINTS SETTINGS (includes Global Points Policy)
  // ============================================================================
  if (section === 'loyalty_earning') {
    return (
      <EarnPointsSettingsPanel
        pointsSettings={pointsSettings}
        checkinConfig={checkinConfig}
        earningMethods={earningMethods}
        onSavePointsSettings={updatePointsSettings}
        onSaveCheckinConfig={updateCheckinConfig}
        onSaveEarningMethod={updateEarningMethod}
      />
    );
  }

  // ============================================================================
  // 4.4 POINTS LEDGER
  // ============================================================================
  if (section === 'loyalty_ledger') {
    const filteredTransactions = transactions.filter((tx) => {
      if (ledgerUserFilter !== 'all' && tx.userId !== ledgerUserFilter) return false;
      if (ledgerTypeFilter !== 'all' && tx.type !== ledgerTypeFilter) return false;
      if (ledgerDirectionFilter !== 'all' && tx.direction !== ledgerDirectionFilter)
        return false;
      const dateOnly = tx.date.slice(0, 10);
      if (ledgerDateFrom && dateOnly < ledgerDateFrom) return false;
      if (ledgerDateTo && dateOnly > ledgerDateTo) return false;
      return true;
    });

    const selectedDetailUser = selectedLedgerUserId
      ? loyaltyUsers.find((u) => u.userId === selectedLedgerUserId) ?? null
      : null;

    const handleConfirmAdjust = (e: React.FormEvent) => {
      e.preventDefault();
      setAdjustError('');
      const res = adjustUserPoints({
        userId: adjustUserId,
        mode: adjustMode,
        amount: Number(adjustAmount),
        reason: adjustReason,
      });
      if (!res.ok) {
        setAdjustError(res.error ?? 'Failed to adjust points.');
        return;
      }
      setAdjustReason('');
      setAdjustOpen(false);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-slate-900 text-xl">
              Points Ledger
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect user balances, filter full transaction logs, and perform manual point adjustments.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAdjustError('');
              setAdjustOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adjust Points</span>
          </button>
        </div>

        {/* User Balances Summary Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Member Balances ({loyaltyUsers.length})
            </h2>
          </div>
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">User Name</th>
                <th className="px-4 py-3 font-semibold">User ID</th>
                <th className="px-4 py-3 font-semibold text-right">Available Points</th>
                <th className="px-4 py-3 font-semibold text-right">Total Earned</th>
                <th className="px-4 py-3 font-semibold text-right">Total Redeemed</th>
                <th className="px-4 py-3 font-semibold">Last Transaction</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loyaltyUsers.map((u) => (
                <tr key={u.userId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {u.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500">{u.userId}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                    {u.availablePoints.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                    {u.totalEarned.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                    {u.totalRedeemed.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                    {u.lastTransaction}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedLedgerUserId(u.userId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer"
                      >
                        <History className="w-3 h-3" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustUserId(u.userId);
                          setAdjustError('');
                          setAdjustOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-orange-200 bg-orange-50 hover:bg-orange-100 font-semibold text-orange-700 cursor-pointer"
                      >
                        <span>Adjust</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Filterable Full Transaction Ledger */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                <Filter className="w-4 h-4 text-orange-600" />
                <span>Transaction History ({filteredTransactions.length})</span>
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <select
                aria-label="Filter by User"
                value={ledgerUserFilter}
                onChange={(e) => setLedgerUserFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Users</option>
                {loyaltyUsers.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Transaction Type"
                value={ledgerTypeFilter}
                onChange={(e) => setLedgerTypeFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Transaction Types</option>
                {TRANSACTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Earned or Redeemed"
                value={ledgerDirectionFilter}
                onChange={(e) =>
                  setLedgerDirectionFilter(
                    e.target.value as 'all' | 'Earned' | 'Redeemed'
                  )
                }
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">Earned &amp; Redeemed</option>
                <option value="Earned">Earned Only (+)</option>
                <option value="Redeemed">Redeemed Only (-)</option>
              </select>

              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="date"
                  aria-label="Date from"
                  value={ledgerDateFrom}
                  onChange={(e) => setLedgerDateFrom(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
                <span className="text-slate-400">–</span>
                <input
                  type="date"
                  aria-label="Date to"
                  value={ledgerDateTo}
                  onChange={(e) => setLedgerDateTo(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Transaction Type</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold text-right">Points</th>
                  <th className="px-4 py-3 font-semibold text-right">Balance After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-500">
                      No transactions match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                        {tx.date}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                        {tx.userName}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                        {tx.type}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{tx.description}</td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          tx.points >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.points >= 0 ? `+${tx.points}` : tx.points}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {tx.balanceAfter.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* User Detail Drawer */}
        {selectedDetailUser && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedDetailUser.name} Points History`}
          >
            <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-slate-200">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-slate-900 text-base">
                    {selectedDetailUser.name} ({selectedDetailUser.userId})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Available: {selectedDetailUser.availablePoints.toLocaleString()} pts ·
                    Tier: {getUserMembershipStatus(selectedDetailUser.availablePoints).currentLevel.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLedgerUserId(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto flex-1 space-y-2.5">
                {transactions
                  .filter((t) => t.userId === selectedDetailUser.userId)
                  .map((tx) => (
                    <div
                      key={tx.id}
                      className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">{tx.description}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {tx.type} · {tx.date} · Balance: {tx.balanceAfter}
                        </p>
                      </div>
                      <span
                        className={`font-mono font-bold tabular-nums shrink-0 ${
                          tx.points >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.points >= 0 ? `+${tx.points}` : tx.points}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* Adjust Points Modal */}
        {adjustOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Adjust User Points"
          >
            <form
              onSubmit={handleConfirmAdjust}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Adjust User Points
                </h2>
                <button
                  type="button"
                  onClick={() => setAdjustOpen(false)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <label className="block font-medium text-slate-700">
                Select User
                <select
                  value={adjustUserId}
                  onChange={(e) => setAdjustUserId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                >
                  {loyaltyUsers.map((u) => (
                    <option key={u.userId} value={u.userId}>
                      {u.name} ({u.availablePoints} pts available)
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustMode('add')}
                  className={`py-2 rounded-lg font-semibold border cursor-pointer ${
                    adjustMode === 'add'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  Add Points (+)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustMode('deduct')}
                  className={`py-2 rounded-lg font-semibold border cursor-pointer ${
                    adjustMode === 'deduct'
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  Deduct Points (-)
                </button>
              </div>

              <label className="block font-medium text-slate-700">
                Points Amount
                <input
                  type="number"
                  min={1}
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </label>

              <label className="block font-medium text-slate-700">
                Reason *
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Goodwill credit for delayed reservation"
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>

              {adjustError && (
                <p className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {adjustError}
                </p>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustOpen(false)}
                  className="flex-1 py-2.5 border border-slate-200 rounded-lg font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-semibold cursor-pointer"
                >
                  Confirm Adjustment
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 4.5 MEMBERSHIP MANAGEMENT
  // ============================================================================
  if (section === 'loyalty_membership') {
    const sortedLevels = [...membershipLevels].sort(
      (a, b) => a.displayOrder - b.displayOrder
    );

    const openEditLevel = (lvl: LoyaltyMembershipLevel) => {
      setEditingLevel({ ...lvl });
      setLevelBenefitsText(lvl.benefits.join('\n'));
      setLevelError('');
    };

    const handleSaveLevel = (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingLevel) return;
      const benefits = levelBenefitsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const res = saveMembershipLevel({
        ...editingLevel,
        benefits: benefits.length > 0 ? benefits : ['Standard member perks'],
      });
      if (!res.ok) {
        setLevelError(res.error ?? 'Failed to save membership level.');
        return;
      }
      setEditingLevel(null);
    };

    return (
      <div className="space-y-5 max-w-5xl">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-2xl tracking-tight">
            Membership Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure Bronze, Silver, and Gold tiers, point thresholds, benefits, and order.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
          <div className="hidden md:grid md:grid-cols-[minmax(0,1.15fr)_130px_minmax(0,2fr)_140px] gap-4 px-6 py-2.5 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            <span>Tier</span>
            <span>Threshold</span>
            <span>Benefits</span>
            <span className="text-right">Status</span>
          </div>

          {sortedLevels.map((lvl) => {
            const isActive = lvl.status === 'Active';
            const membersInTier = loyaltyUsers.filter(
              (u) =>
                getUserMembershipStatus(u.availablePoints).currentLevel.id ===
                lvl.id
            ).length;
            const dotTone = lvl.name.toLowerCase().includes('bronze')
              ? 'bg-amber-600'
              : lvl.name.toLowerCase().includes('silver')
              ? 'bg-slate-400'
              : 'bg-orange-500';

            return (
              <div
                key={lvl.id}
                className={`px-6 py-5 grid grid-cols-1 md:grid-cols-[minmax(0,1.15fr)_130px_minmax(0,2fr)_140px] gap-3 md:gap-4 items-start md:items-center transition-opacity ${
                  isActive ? 'bg-white' : 'bg-slate-50/60 opacity-65'
                }`}
              >
                {/* Tier Name & Order */}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotTone}`} />
                    <h2 className="font-display font-bold text-[15px] text-slate-900">
                      {lvl.name}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 pl-[18px] tabular-nums">
                    Order: {lvl.displayOrder} · {membersInTier} member
                    {membersInTier === 1 ? '' : 's'}
                  </p>
                </div>

                {/* Threshold */}
                <div className="text-sm font-bold text-slate-900 tabular-nums md:text-left pl-[18px] md:pl-0">
                  {lvl.pointsThreshold.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-slate-500">pts</span>
                </div>

                {/* Benefits */}
                <ul className="space-y-1 text-xs text-slate-600 pl-[18px] md:pl-0">
                  {lvl.benefits.map((b) => (
                    <li key={b} className="leading-relaxed">
                      • {b}
                    </li>
                  ))}
                </ul>

                {/* Actions: Edit + Orange Switch */}
                <div className="flex items-center justify-between md:justify-end gap-3 pl-[18px] md:pl-0">
                  <button
                    type="button"
                    onClick={() => openEditLevel(lvl)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-orange-300 hover:text-orange-600 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-label={`Enable ${lvl.name} tier`}
                    aria-checked={isActive}
                    onClick={() => toggleMembershipLevelStatus(lvl.id)}
                    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                      isActive ? 'bg-orange-500' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transform transition-transform ${
                        isActive ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Clean Edit Membership Modal (No Icon Selector) */}
        {editingLevel && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Edit ${editingLevel.name}`}
            onClick={() => setEditingLevel(null)}
          >
            <form
              onSubmit={handleSaveLevel}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Edit Membership Tier
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingLevel(null)}
                  aria-label="Close"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                  Membership Name
                </span>
                <input
                  type="text"
                  required
                  value={editingLevel.name}
                  onChange={(e) =>
                    setEditingLevel({ ...editingLevel, name: e.target.value })
                  }
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 transition-colors hover:border-slate-300 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-500/15"
                />
              </label>

              <div className="grid grid-cols-2 gap-3.5">
                <label className="block">
                  <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                    Threshold (pts)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={editingLevel.pointsThreshold}
                    onChange={(e) =>
                      setEditingLevel({
                        ...editingLevel,
                        pointsThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 tabular-nums transition-colors hover:border-slate-300 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-500/15"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                    Order
                  </span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    required
                    value={editingLevel.displayOrder}
                    onChange={(e) =>
                      setEditingLevel({
                        ...editingLevel,
                        displayOrder: Number(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 tabular-nums transition-colors hover:border-slate-300 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-500/15"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                  Benefits (one per line)
                </span>
                <textarea
                  rows={4}
                  value={levelBenefitsText}
                  onChange={(e) => setLevelBenefitsText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 leading-relaxed transition-colors hover:border-slate-300 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-500/15"
                />
              </label>

              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xs font-medium text-slate-700">Status</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    {editingLevel.status === 'Active' ? 'Active' : 'Inactive'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Tier active status"
                    aria-checked={editingLevel.status === 'Active'}
                    onClick={() =>
                      setEditingLevel({
                        ...editingLevel,
                        status:
                          editingLevel.status === 'Active' ? 'Inactive' : 'Active',
                      })
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                      editingLevel.status === 'Active'
                        ? 'bg-orange-500'
                        : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transform transition-transform ${
                        editingLevel.status === 'Active'
                          ? 'translate-x-4'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {levelError && (
                <p className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {levelError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingLevel(null)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 4.6 REWARDS MANAGEMENT
  // ============================================================================
  if (section === 'loyalty_rewards') {
    const filteredRewards = rewards.filter((r) => {
      if (rewardStatusFilter !== 'all' && r.status !== rewardStatusFilter)
        return false;
      if (rewardSearch.trim()) {
        const q = rewardSearch.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.merchantName.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const handleSubmitModeration = (e: React.FormEvent) => {
      e.preventDefault();
      if (!moderationModal) return;
      moderateReward(
        moderationModal.reward.id,
        moderationModal.action,
        moderationNote
      );
      setModerationModal(null);
      setModerationNote('');
    };

    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">
            Rewards Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review merchant-submitted rewards. Only Approved rewards appear in User App Rewards Marketplace.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={rewardSearch}
                onChange={(e) => setRewardSearch(e.target.value)}
                placeholder="Search reward or merchant..."
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <select
              aria-label="Filter rewards by status"
              value={rewardStatusFilter}
              onChange={(e) =>
                setRewardStatusFilter(
                  e.target.value as 'all' | LoyaltyRewardStatus
                )
              }
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="Pending Approval">Pending Approval</option>
              <option value="Approved">Approved (Active)</option>
              <option value="Draft">Draft</option>
              <option value="Rejected">Rejected</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            Showing <strong className="text-slate-900">{filteredRewards.length}</strong>{' '}
            of <strong className="text-slate-900">{rewards.length}</strong> rewards
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[920px]">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Reward Name</th>
                <th className="px-4 py-3 font-semibold">Merchant</th>
                <th className="px-4 py-3 font-semibold text-right">Original Price</th>
                <th className="px-4 py-3 font-semibold text-right">Required Points</th>
                <th className="px-4 py-3 font-semibold text-right">Available Qty</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRewards.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <SafeImage src={r.image} alt={r.name} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate max-w-[220px]">
                          {r.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {r.categoryTag} · Valid until {r.validUntil}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
                    {r.merchantName}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                    ${r.originalPrice.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-orange-600 tabular-nums">
                    {r.requiredPoints.toLocaleString()} pts
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                    {r.availableQuantity} / {r.totalQuantity}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <RewardStatusPill status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewingReward(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 font-medium text-slate-700 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View</span>
                      </button>

                      {(r.status === 'Pending Approval' ||
                        r.status === 'Draft' ||
                        r.status === 'Rejected') && (
                        <button
                          type="button"
                          onClick={() => moderateReward(r.id, 'approve')}
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                        >
                          Approve
                        </button>
                      )}

                      {r.status === 'Pending Approval' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setModerationModal({
                                reward: r,
                                action: 'request_changes',
                              });
                              setModerationNote('');
                            }}
                            className="px-2.5 py-1 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold cursor-pointer"
                          >
                            Request Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModerationModal({ reward: r, action: 'reject' });
                              setModerationNote('');
                            }}
                            className="px-2.5 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {r.status === 'Approved' && (
                        <button
                          type="button"
                          onClick={() => moderateReward(r.id, 'deactivate')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                        >
                          <PauseCircle className="w-3 h-3 text-amber-600" />
                          <span>Deactivate</span>
                        </button>
                      )}

                      {r.status === 'Inactive' && (
                        <button
                          type="button"
                          onClick={() => moderateReward(r.id, 'activate')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Activate</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* View Reward Detail Modal */}
        {viewingReward && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="View Reward Details"
          >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
              <div className="relative h-48 bg-slate-100">
                <SafeImage src={viewingReward.image} alt={viewingReward.name} />
                <button
                  type="button"
                  onClick={() => setViewingReward(null)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-slate-700 flex items-center justify-center shadow cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-slate-500 font-semibold">
                      {viewingReward.merchantName} · {viewingReward.categoryTag}
                    </p>
                    <h3 className="font-display font-bold text-slate-900 text-base mt-0.5">
                      {viewingReward.name}
                    </h3>
                  </div>
                  <RewardStatusPill status={viewingReward.status} />
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {viewingReward.description}
                </p>
                <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 text-center tabular-nums">
                  <div>
                    <p className="text-[11px] text-slate-500">Original Price</p>
                    <p className="font-mono font-bold text-slate-900">
                      ${viewingReward.originalPrice.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Required Points</p>
                    <p className="font-mono font-bold text-orange-600">
                      {viewingReward.requiredPoints} pts
                    </p>
                    {viewingReward.originalPrice > 0 && (
                      <p className="text-[10px] text-slate-400 font-mono">
                        {Math.round(viewingReward.requiredPoints / viewingReward.originalPrice)} pts/$1
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Stock Left</p>
                    <p className="font-mono font-bold text-slate-900">
                      {viewingReward.availableQuantity} / {viewingReward.totalQuantity}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="font-semibold text-slate-700">Validity Period</p>
                    <p className="font-mono text-slate-600 mt-0.5 tabular-nums">
                      {viewingReward.validFrom} – {viewingReward.validUntil}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-700">Reward ID</p>
                    <p className="font-mono text-slate-600 mt-0.5">{viewingReward.id}</p>
                  </div>
                </div>
                <div>
                  <p className="font-semibold text-slate-700">Applicable Branches</p>
                  <p className="text-slate-600 mt-0.5">
                    {viewingReward.applicableBranches.join(' · ')}
                  </p>
                </div>
                {viewingReward.howItWorks.length > 0 && (
                  <div>
                    <p className="font-semibold text-slate-700">Redemption Instructions</p>
                    <ol className="list-decimal list-inside text-slate-600 mt-1 space-y-0.5 leading-relaxed">
                      {viewingReward.howItWorks.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                )}
                {viewingReward.reviewNote && (
                  <p className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                    Review Note: {viewingReward.reviewNote}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Reject / Request Changes Modal */}
        {moderationModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Reward Review Decision"
          >
            <form
              onSubmit={handleSubmitModeration}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 text-xs"
            >
              <h2 className="font-display font-bold text-slate-900 text-base flex items-center gap-2">
                <MessageSquareWarning className="w-4 h-4 text-amber-600" />
                <span>
                  {moderationModal.action === 'reject'
                    ? `Reject "${moderationModal.reward.name}"`
                    : `Request Changes for "${moderationModal.reward.name}"`}
                </span>
              </h2>
              <label className="block font-medium text-slate-700">
                Feedback / Reason for Merchant *
                <textarea
                  rows={3}
                  required
                  value={moderationNote}
                  onChange={(e) => setModerationNote(e.target.value)}
                  placeholder="Provide clear instructions on pricing, branches, or photo quality..."
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModerationModal(null)}
                  className="flex-1 py-2.5 border border-slate-200 rounded-lg font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2.5 rounded-lg font-semibold text-white cursor-pointer ${
                    moderationModal.action === 'reject'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-orange-500 hover:bg-orange-600'
                  }`}
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  return null;
};
