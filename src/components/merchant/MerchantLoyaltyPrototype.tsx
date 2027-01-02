import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  Gift,
  HelpCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  Radio,
  ScanLine,
  Search,
  Send,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  getBranchesForMerchant,
  LoyaltyReward,
  LoyaltyRewardStatus,
  LoyaltyVoucher,
  LoyaltyVoucherStatus,
  REWARD_IMG,
  useLoyaltyPrototype,
} from '../../context/LoyaltyPrototypeContext';
const IMG = { malis: './src/assets/images/campaign_sourdough_bakery.svg', roastery: './src/assets/images/campaign_artisan_coffee.svg', spa: './src/assets/images/campaign_skincare_serum.svg', hotel: './src/assets/images/campaign_matcha_set.svg' };
import { Merchant } from '../../types/topgo';
const ActivityTypeBadge: React.FC<{ activityType: string; label: string }> = ({ label }) => <span className="inline-flex items-center rounded-full bg-violet-50 px-2 py-1 text-[10px] font-semibold text-violet-700">{label}</span>;
import { LoyaltyQrCode } from '../shared/LoyaltyQrCode';
import { SafeImage } from '../shared/LoyaltySafeImage';

export type MerchantLoyaltySection =
  | 'loyalty_dashboard'
  | 'loyalty_my_rewards'
  | 'loyalty_redemptions';

type RewardTabKey = 'all' | 'pending' | 'live' | 'draft' | 'rejected' | 'paused';
type VoucherFilterKey = 'all' | LoyaltyVoucherStatus;

const DEFAULT_HOW_IT_WORKS = (merchantName: string) => [
  'Redeem with your TopGo Points to generate a digital QR voucher.',
  `Visit any selected ${merchantName} branch before expiration.`,
  'Present your voucher QR code to staff before payment.',
];

function getPlatformStatusMeta(status: LoyaltyRewardStatus): {
  label: string;
  cls: string;
  icon: React.ReactNode;
} {
  switch (status) {
    case 'Approved':
      return {
        label: 'Live',
        cls: 'text-emerald-600',
        icon: <Radio className="w-3.5 h-3.5 shrink-0" />,
      };
    case 'Pending Approval':
      return {
        label: 'Pending Review',
        cls: 'text-orange-600',
        icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
      };
    case 'Rejected':
      return {
        label: 'Rejected',
        cls: 'text-rose-600',
        icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
      };
    case 'Inactive':
      return {
        label: 'Paused',
        cls: 'text-slate-500',
        icon: <PauseCircle className="w-3.5 h-3.5 shrink-0" />,
      };
    default:
      return {
        label: 'Draft',
        cls: 'text-slate-500',
        icon: <FileText className="w-3.5 h-3.5 shrink-0" />,
      };
  }
}

function MerchantRewardStatusLabel({ status }: { status: LoyaltyRewardStatus }) {
  const meta = getPlatformStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${meta.cls}`}
    >
      {meta.icon}
      <span>{meta.label}</span>
    </span>
  );
}

function VoucherStatusLabel({ status }: { status: LoyaltyVoucherStatus }) {
  const styles: Record<LoyaltyVoucherStatus, { cls: string; icon: React.ReactNode }> = {
    Available: {
      cls: 'text-emerald-600',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    Redeemed: {
      cls: 'text-blue-600',
      icon: <Check className="w-3.5 h-3.5 shrink-0" />,
    },
    Expired: {
      cls: 'text-amber-600',
      icon: <Archive className="w-3.5 h-3.5 shrink-0" />,
    },
  };
  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${cfg.cls}`}
    >
      {cfg.icon}
      <span>{status}</span>
    </span>
  );
}

function InlineHelp({ text, align = 'left' }: { text: string; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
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
          setOpen((v) => !v);
        }}
        onBlur={() => setOpen(false)}
        className="text-slate-400 hover:text-orange-500 focus:text-orange-500 focus:outline-none transition-colors cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className={`absolute bottom-full mb-2 z-40 w-60 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-normal leading-relaxed text-white shadow-lg pointer-events-none ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {text}
        </span>
      )}
    </span>
  );
}

export const MerchantLoyaltyPrototype: React.FC<{
  merchant: Merchant;
  section: MerchantLoyaltySection;
  onNavigate?: (tab: string) => void;
}> = ({ merchant, section, onNavigate }) => {
  const {
    rewards,
    vouchers,
    transactions,
    saveMerchantReward,
    toggleMerchantRewardStatus,
    deleteMerchantReward,
    verifyVoucherCode,
    confirmVoucherRedemption,
  } = useLoyaltyPrototype();

  const branches = useMemo(
    () => getBranchesForMerchant(merchant.id, merchant.district),
    [merchant.id, merchant.district]
  );

  // Scoped strictly to this merchant
  const merchantRewards = useMemo(
    () => rewards.filter((r) => r.merchantId === merchant.id),
    [rewards, merchant.id]
  );
  const merchantVouchers = useMemo(
    () => vouchers.filter((v) => v.merchantId === merchant.id),
    [vouchers, merchant.id]
  );

  // ---- My Rewards Filter State ----
  const [rewardTab, setRewardTab] = useState<RewardTabKey>('all');
  const [rewardSearch, setRewardSearch] = useState('');
  const [rewardCategoryFilter, setRewardCategoryFilter] = useState<'all' | LoyaltyReward['categoryTag']>('all');
  const [deleteTarget, setDeleteTarget] = useState<LoyaltyReward | null>(null);
  const [actionError, setActionError] = useState('');

  // ---- My Rewards Create/Edit Drawer State ----
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingReward, setEditingReward] = useState<LoyaltyReward | null>(null);
  const [rewImage, setRewImage] = useState('');
  const [rewImageName, setRewImageName] = useState('');
  const [rewName, setRewName] = useState('');
  const [rewDesc, setRewDesc] = useState('');
  const [rewCategory, setRewCategory] =
    useState<LoyaltyReward['categoryTag']>('Coffee');
  const [rewOriginalPrice, setRewOriginalPrice] = useState('5.00');
  const [rewPoints, setRewPoints] = useState('180');
  const [rewQty, setRewQty] = useState('50');
  const [rewValidFrom, setRewValidFrom] = useState('2026-12-01');
  const [rewValidUntil, setRewValidUntil] = useState('2027-02-28');
  const [rewBranches, setRewBranches] = useState<string[]>(branches);
  const [rewHowItWorks, setRewHowItWorks] = useState('');
  const [rewError, setRewError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ---- Redemption Management State ----
  const [voucherCodeInput, setVoucherCodeInput] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifiedVoucher, setVerifiedVoucher] = useState<LoyaltyVoucher | null>(null);
  const [redeemBranch, setRedeemBranch] = useState<string>(branches[0] ?? '');
  const [redeemSuccessMsg, setRedeemSuccessMsg] = useState('');
  const [scannerSimulated, setScannerSimulated] = useState(false);
  const [voucherSearch, setVoucherSearch] = useState('');
  const [voucherStatusFilter, setVoucherStatusFilter] = useState<VoucherFilterKey>('all');

  const openCreateDrawer = () => {
    const defaultCat: LoyaltyReward['categoryTag'] =
      merchant.mainCategoryId === 'cat_coffee'
        ? 'Coffee'
        : merchant.mainCategoryId === 'cat_spa'
        ? 'Wellness'
        : merchant.mainCategoryId === 'cat_hotels'
        ? 'Stay'
        : 'Food';
    setEditingReward(null);
    setRewImage('');
    setRewImageName('');
    setRewName('');
    setRewDesc('');
    setRewCategory(defaultCat);
    setRewOriginalPrice('5.50');
    setRewPoints('200');
    setRewQty('40');
    setRewValidFrom('2026-12-03');
    setRewValidUntil('2027-02-28');
    setRewBranches(branches);
    setRewHowItWorks(DEFAULT_HOW_IT_WORKS(merchant.name).join('\n'));
    setRewError('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (r: LoyaltyReward) => {
    setEditingReward(r);
    setRewImage(r.image);
    setRewImageName('');
    setRewName(r.name);
    setRewDesc(r.description);
    setRewCategory(r.categoryTag);
    setRewOriginalPrice(r.originalPrice.toFixed(2));
    setRewPoints(String(r.requiredPoints));
    setRewQty(String(r.availableQuantity));
    setRewValidFrom(r.validFrom);
    setRewValidUntil(r.validUntil);
    setRewBranches(r.applicableBranches.length > 0 ? r.applicableBranches : branches);
    setRewHowItWorks(
      (r.howItWorks.length > 0 ? r.howItWorks : DEFAULT_HOW_IT_WORKS(merchant.name)).join('\n')
    );
    setRewError('');
    setDrawerOpen(true);
  };

  const handleUploadImage = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setRewError('Please choose a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRewImage(reader.result);
        setRewImageName(file.name);
        setRewError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveReward = (submitForApproval: boolean) => {
    const parsedPrice = Number(rewOriginalPrice);
    const parsedPoints = Number(rewPoints);
    const parsedQty = Number(rewQty);
    const steps = rewHowItWorks
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const res = saveMerchantReward({
      id: editingReward?.id,
      merchantId: merchant.id,
      merchantName: merchant.name,
      categoryTag: rewCategory,
      name: rewName,
      description: rewDesc,
      image: rewImage,
      originalPrice: Number.isFinite(parsedPrice) ? parsedPrice : 0,
      requiredPoints: Number.isFinite(parsedPoints) ? parsedPoints : 0,
      availableQuantity: Number.isFinite(parsedQty) ? parsedQty : 0,
      validFrom: rewValidFrom,
      validUntil: rewValidUntil,
      applicableBranches: rewBranches,
      howItWorks: steps,
      submitForApproval,
    });
    if (!res.ok) {
      setRewError(res.error ?? 'Could not save reward.');
      return;
    }
    setDrawerOpen(false);
  };

  const toggleBranch = (branch: string) => {
    setRewBranches((prev) =>
      prev.includes(branch) ? prev.filter((b) => b !== branch) : [...prev, branch]
    );
  };

  const handleTogglePause = (r: LoyaltyReward) => {
    setActionError('');
    const res = toggleMerchantRewardStatus(r.id, merchant.id);
    if (!res.ok && res.error) setActionError(res.error);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setActionError('');
    const res = deleteMerchantReward(deleteTarget.id, merchant.id);
    if (!res.ok && res.error) {
      setActionError(res.error);
    }
    setDeleteTarget(null);
  };

  const loadVoucherIntoPanel = (v: LoyaltyVoucher) => {
    setVoucherCodeInput(v.voucherCode);
    setVerifiedVoucher(v);
    setVerifyError('');
    setRedeemSuccessMsg('');
    setRedeemBranch(v.redeemedBranch || v.applicableBranch || branches[0] || '');
  };

  // Shared calculation for Drawer pricing helper
  const numOriginalPrice = Math.max(0, Number(rewOriginalPrice) || 0);
  const numPoints = Math.max(0, Math.round(Number(rewPoints) || 0));
  const numAvailableQty = Math.max(0, Math.round(Number(rewQty) || 0));
  const ptsPerDollar = numOriginalPrice > 0 && numPoints > 0 ? numPoints / numOriginalPrice : 0;
  const dollarPerPoint = numPoints > 0 && numOriginalPrice > 0 ? numOriginalPrice / numPoints : 0;
  const claimedOnEditing = editingReward
    ? Math.max(0, editingReward.totalQuantity - editingReward.availableQuantity)
    : 0;
  const projectedTotalQty = editingReward ? claimedOnEditing + numAvailableQty : numAvailableQty;

  // ============================================================================
  // 5.1 MERCHANT REWARDS DASHBOARD
  // ============================================================================
  if (section === 'loyalty_dashboard') {
    const liveCount = merchantRewards.filter((r) => r.status === 'Approved').length;
    const pendingCount = merchantRewards.filter((r) => r.status === 'Pending Approval').length;
    const remainingStock = merchantRewards.reduce((s, r) => s + r.availableQuantity, 0);
    const totalStock = merchantRewards.reduce((s, r) => s + r.totalQuantity, 0);
    const redeemedVouchers = merchantVouchers.filter((v) => v.status === 'Redeemed');
    const availableVouchers = merchantVouchers.filter((v) => v.status === 'Available');
    const expiredVouchers = merchantVouchers.filter((v) => v.status === 'Expired');
    const totalPointsRedeemed = merchantVouchers.reduce((s, v) => s + v.pointsUsed, 0);

    const kpis = [
      {
        label: 'Live Rewards',
        value: liveCount,
        sub: `${merchantRewards.length} configured total`,
        tone: 'text-emerald-600',
        tab: 'loyalty_my_rewards',
      },
      {
        label: 'Pending Review',
        value: pendingCount,
        sub: 'Awaiting Platform CMS',
        tone: pendingCount > 0 ? 'text-orange-600' : 'text-slate-900',
        tab: 'loyalty_my_rewards',
      },
      {
        label: 'Remaining Stock',
        value: remainingStock.toLocaleString(),
        sub: `${Math.max(0, totalStock - remainingStock).toLocaleString()} claimed of ${totalStock.toLocaleString()}`,
        tone: 'text-slate-900',
        tab: 'loyalty_my_rewards',
      },
      {
        label: 'Vouchers Redeemed',
        value: redeemedVouchers.length,
        sub: `${availableVouchers.length} ready to verify`,
        tone: 'text-slate-900',
        tab: 'loyalty_redemptions',
      },
    ];

    const shortKey = merchant.name.split(' ')[0].toLowerCase();
    const merchantActivity = transactions.filter(
      (tx) =>
        tx.description.toLowerCase().includes(shortKey) ||
        merchantVouchers.some((v) =>
          tx.description.toLowerCase().includes(v.rewardName.toLowerCase().slice(0, 12))
        )
    );
    const ptsEarned = merchantActivity
      .filter((t) => t.points > 0)
      .reduce((s, t) => s + t.points, 0);
    const ptsSpent = Math.abs(
      merchantActivity.filter((t) => t.points < 0).reduce((s, t) => s + t.points, 0)
    );

    const totalVoucherCount = Math.max(1, merchantVouchers.length);
    const statusRows = [
      { label: 'Available to Redeem', count: availableVouchers.length, barCls: 'bg-emerald-500' },
      { label: 'Redeemed In-Store', count: redeemedVouchers.length, barCls: 'bg-blue-500' },
      { label: 'Expired', count: expiredVouchers.length, barCls: 'bg-amber-500' },
    ];

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display font-bold text-slate-900 text-2xl">
                Rewards Dashboard
              </h1>
              <ActivityTypeBadge activityType="Points Redemption Campaign" label="Points Redemption" />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {merchant.name} · Track reward inventory, approval status with Platform CMS, and voucher redemptions.
            </p>
          </div>
          {onNavigate && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('loyalty_redemptions')}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 text-orange-600" />
                <span>Verify Voucher</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('loyalty_my_rewards')}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Manage Rewards</span>
              </button>
            </div>
          )}
        </div>

        {/* 4 Clean KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate?.(kpi.tab)}
              className="text-left bg-white rounded-xl border border-slate-200 p-5 hover:border-orange-400 transition-colors cursor-pointer"
            >
              <span className="text-xs font-medium text-slate-500 block">{kpi.label}</span>
              <p className={`font-display font-bold text-2xl mt-2 tabular-nums ${kpi.tone}`}>
                {kpi.value}
              </p>
              <span className="text-[11px] text-slate-400 mt-1 block tabular-nums">
                {kpi.sub}
              </span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Voucher Status & Stock Utilization (Honest Real Data) */}
          <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-5">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Voucher Status Breakdown
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {merchantVouchers.length} issued · {totalPointsRedeemed.toLocaleString()} pts redeemed
              </p>
            </div>

            <div className="space-y-3">
              {statusRows.map((row) => {
                const pct =
                  merchantVouchers.length > 0
                    ? Math.round((row.count / totalVoucherCount) * 100)
                    : 0;
                return (
                  <div key={row.label} className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-700">{row.label}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.barCls}`}
                        style={{ width: `${row.count > 0 ? Math.max(6, pct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {merchantRewards.length > 0 && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <p className="text-xs font-semibold text-slate-900">
                  Stock by Reward
                </p>
                {merchantRewards.slice(0, 4).map((r) => {
                  const claimed = Math.max(0, r.totalQuantity - r.availableQuantity);
                  const pct =
                    r.totalQuantity > 0
                      ? Math.round((claimed / r.totalQuantity) * 100)
                      : 0;
                  return (
                    <div key={r.id} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-700 truncate">{r.name}</span>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                          {r.availableQuantity}/{r.totalQuantity} left
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-orange-500 rounded-full"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Customer Vouchers */}
          <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Recent Customer Vouchers ({merchantVouchers.length})
              </h2>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('loyalty_redemptions')}
                  className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open Verification
                </button>
              )}
            </div>
            {merchantVouchers.length === 0 ? (
              <div className="p-10 text-center space-y-1.5">
                <QrCode className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  No vouchers issued yet
                </p>
                <p className="text-xs text-slate-400">
                  Once customers redeem your Live rewards in the app, vouchers appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Voucher</th>
                      <th className="px-4 py-2.5 font-semibold">Customer</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Points</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {merchantVouchers.slice(0, 6).map((v) => (
                      <tr
                        key={v.id}
                        onClick={() => {
                          loadVoucherIntoPanel(v);
                          onNavigate?.('loyalty_redemptions');
                        }}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3">
                          <p className="font-mono font-semibold text-slate-900">{v.voucherCode}</p>
                          <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                            {v.rewardName}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-slate-800 font-medium whitespace-nowrap">{v.userName}</p>
                          <p className="text-[11px] text-slate-400 truncate max-w-[160px]">
                            {v.applicableBranch}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-orange-600 tabular-nums whitespace-nowrap">
                          {v.pointsUsed.toLocaleString()} pts
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <VoucherStatusLabel status={v.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Store Points Activity */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-slate-900 text-sm">
                Store Points Activity
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Points earned and redeemed by members at {merchant.name}.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
              <span className="text-slate-500">
                Earned{' '}
                <strong className="font-mono text-emerald-600">
                  +{ptsEarned.toLocaleString()} pts
                </strong>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-500">
                Redeemed{' '}
                <strong className="font-mono text-orange-600">
                  {ptsSpent.toLocaleString()} pts
                </strong>
              </span>
            </div>
          </div>
          {merchantActivity.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">
              No points activity logged for {merchant.name} yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">Activity</th>
                    <th className="px-4 py-2.5 font-semibold">Member</th>
                    <th className="px-4 py-2.5 font-semibold">Date</th>
                    <th className="px-5 py-2.5 font-semibold text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {merchantActivity.slice(0, 8).map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">{tx.description}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{tx.type}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{tx.userName}</td>
                      <td className="px-4 py-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                        {tx.date}
                      </td>
                      <td
                        className={`px-5 py-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                          tx.points >= 0 ? 'text-emerald-600' : 'text-orange-600'
                        }`}
                      >
                        {tx.points >= 0 ? `+${tx.points}` : tx.points} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  // ============================================================================
  // 5.2 MY REWARDS (Synced with Platform CMS Campaigns & Rewards)
  // ============================================================================
  if (section === 'loyalty_my_rewards') {
    const counts = {
      all: merchantRewards.length,
      pending: merchantRewards.filter((r) => r.status === 'Pending Approval').length,
      live: merchantRewards.filter((r) => r.status === 'Approved').length,
      draft: merchantRewards.filter((r) => r.status === 'Draft').length,
      rejected: merchantRewards.filter((r) => r.status === 'Rejected').length,
      paused: merchantRewards.filter((r) => r.status === 'Inactive').length,
    };

    const totalRemaining = merchantRewards.reduce((s, r) => s + r.availableQuantity, 0);
    const totalRedeemed = merchantRewards.reduce(
      (s, r) => s + Math.max(0, r.totalQuantity - r.availableQuantity),
      0
    );

    const tabs: { key: RewardTabKey; label: string; count: number }[] = [
      { key: 'all', label: 'All', count: counts.all },
      { key: 'live', label: 'Live', count: counts.live },
      { key: 'pending', label: 'Pending Review', count: counts.pending },
      { key: 'draft', label: 'Draft', count: counts.draft },
      { key: 'rejected', label: 'Rejected', count: counts.rejected },
      { key: 'paused', label: 'Paused', count: counts.paused },
    ];

    const filteredRewards = merchantRewards.filter((r) => {
      if (rewardTab === 'live' && r.status !== 'Approved') return false;
      if (rewardTab === 'pending' && r.status !== 'Pending Approval') return false;
      if (rewardTab === 'draft' && r.status !== 'Draft') return false;
      if (rewardTab === 'rejected' && r.status !== 'Rejected') return false;
      if (rewardTab === 'paused' && r.status !== 'Inactive') return false;
      if (rewardCategoryFilter !== 'all' && r.categoryTag !== rewardCategoryFilter) {
        return false;
      }
      if (rewardSearch.trim()) {
        const q = rewardSearch.trim().toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const hasFilters =
      rewardTab !== 'all' || rewardSearch.trim() !== '' || rewardCategoryFilter !== 'all';

    return (
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display font-bold text-slate-900 text-2xl">
                My Rewards
              </h1>
              <ActivityTypeBadge activityType="Points Redemption Campaign" label="Points Redemption" />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {merchant.name} · Submitted rewards sync directly to Platform CMS Campaign Management for approval.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg self-start cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Reward</span>
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Total Rewards', value: counts.all, tone: 'text-slate-900' },
            { label: 'Live in App', value: counts.live, tone: 'text-emerald-600' },
            { label: 'Pending Review', value: counts.pending, tone: counts.pending > 0 ? 'text-orange-600' : 'text-slate-900' },
            { label: 'Remaining Stock', value: totalRemaining, tone: 'text-slate-900' },
            { label: 'Total Claimed', value: totalRedeemed, tone: 'text-slate-900' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white rounded-xl border border-slate-200 px-4 py-3.5"
            >
              <p className="text-[11px] font-medium text-slate-500">{stat.label}</p>
              <p className={`font-display font-bold text-xl mt-1 tabular-nums ${stat.tone}`}>
                {stat.value.toLocaleString()}
              </p>
            </div>
          ))}
        </div>

        {actionError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError('')}
              className="text-rose-500 hover:text-rose-700 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Filter Toolbar (Aligned with Platform CMS AllCampaignsPage) */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit max-w-full overflow-x-auto">
            {tabs.map((tab) => {
              const active = rewardTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRewardTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums ${
                      active ? 'text-orange-600' : 'text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={rewardSearch}
                onChange={(e) => setRewardSearch(e.target.value)}
                placeholder="Search reward name or ID..."
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-orange-400"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={rewardCategoryFilter}
              onChange={(e) =>
                setRewardCategoryFilter(
                  e.target.value as 'all' | LoyaltyReward['categoryTag']
                )
              }
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-700 focus:outline-none focus:border-orange-400"
            >
              <option value="all">All Categories</option>
              <option value="Coffee">Coffee</option>
              <option value="Food">Food</option>
              <option value="Wellness">Wellness</option>
              <option value="Stay">Stay</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setRewardTab('all');
                  setRewardSearch('');
                  setRewardCategoryFilter('all');
                }}
                className="px-3 py-2 text-xs font-semibold text-slate-500 hover:text-orange-600 cursor-pointer whitespace-nowrap"
              >
                Clear filters
              </button>
            )}

            <span className="ml-auto text-xs text-slate-500 tabular-nums whitespace-nowrap">
              Showing <strong className="text-slate-900">{filteredRewards.length}</strong> of{' '}
              <strong className="text-slate-900">{merchantRewards.length}</strong>
            </span>
          </div>
        </div>

        {/* Reward Cards Grid */}
        {merchantRewards.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-2.5">
            <Gift className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">
              No points redemption rewards yet for {merchant.name}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Create your first reward and submit it for Platform CMS review so members can redeem their points at your branches.
            </p>
            <button
              type="button"
              onClick={openCreateDrawer}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Reward</span>
            </button>
          </div>
        ) : filteredRewards.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900">No rewards match your filters</p>
            <button
              type="button"
              onClick={() => {
                setRewardTab('all');
                setRewardSearch('');
                setRewardCategoryFilter('all');
              }}
              className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRewards.map((r) => {
              const claimed = Math.max(0, r.totalQuantity - r.availableQuantity);
              const claimedPct =
                r.totalQuantity > 0
                  ? Math.min(100, Math.round((claimed / r.totalQuantity) * 100))
                  : 0;
              const ratio =
                r.originalPrice > 0 ? Math.round(r.requiredPoints / r.originalPrice) : 0;
              const canSubmit = r.status === 'Draft' || r.status === 'Rejected';
              const canTogglePause = r.status === 'Approved' || r.status === 'Inactive';
              const canDelete = r.status === 'Draft' || r.status === 'Rejected';

              return (
                <article
                  key={r.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col"
                >
                  <div className="p-5 flex gap-4">
                    <div className="w-24 h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      <SafeImage src={r.image} alt={r.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-bold text-slate-900 text-sm line-clamp-1">
                          {r.name}
                        </h3>
                        <MerchantRewardStatusLabel status={r.status} />
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {r.categoryTag}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono">{r.id}</span>
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2">{r.description}</p>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs pt-1 tabular-nums">
                        <span className="font-mono font-bold text-orange-600">
                          {r.requiredPoints.toLocaleString()} pts
                        </span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-slate-700 font-mono">
                          ${r.originalPrice.toFixed(2)} value
                        </span>
                        {ratio > 0 && (
                          <>
                            <span className="text-slate-300" aria-hidden="true">·</span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              {ratio} pts/$1
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Inventory Progress Bar */}
                  <div className="px-5 pb-4 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-slate-500">
                        Inventory · {claimed} claimed of {r.totalQuantity}
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          r.availableQuantity === 0
                            ? 'text-rose-600'
                            : r.availableQuantity <= 10
                            ? 'text-amber-600'
                            : 'text-slate-700'
                        }`}
                      >
                        {r.availableQuantity} left
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          r.availableQuantity === 0 ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${claimedPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Platform Review Feedback */}
                  {r.reviewNote && (
                    <div
                      className={`mx-5 mb-4 p-3 rounded-lg border text-xs flex items-start gap-2 ${
                        r.status === 'Rejected'
                          ? 'bg-rose-50 border-rose-200 text-rose-800'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        <strong>Platform CMS note:</strong> {r.reviewNote}
                      </span>
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="mt-auto px-5 py-3 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[11px] text-slate-500 truncate">
                      {r.applicableBranches.length} branch
                      {r.applicableBranches.length === 1 ? '' : 'es'}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {r.validFrom} – {r.validUntil}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>

                      {canTogglePause && (
                        <button
                          type="button"
                          onClick={() => handleTogglePause(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          {r.status === 'Approved' ? (
                            <>
                              <PauseCircle className="w-3 h-3 text-amber-600" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3 h-3 text-emerald-600" />
                              <span>Resume</span>
                            </>
                          )}
                        </button>
                      )}

                      {canSubmit && (
                        <button
                          type="button"
                          onClick={() =>
                            saveMerchantReward({
                              id: r.id,
                              merchantId: merchant.id,
                              merchantName: merchant.name,
                              categoryTag: r.categoryTag,
                              name: r.name,
                              description: r.description,
                              image: r.image,
                              originalPrice: r.originalPrice,
                              requiredPoints: r.requiredPoints,
                              availableQuantity: r.availableQuantity,
                              validFrom: r.validFrom,
                              validUntil: r.validUntil,
                              applicableBranches: r.applicableBranches,
                              howItWorks: r.howItWorks,
                              submitForApproval: true,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <Send className="w-3 h-3" />
                          <span>{r.status === 'Rejected' ? 'Resubmit' : 'Submit'}</span>
                        </button>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          aria-label={`Delete ${r.name}`}
                          onClick={() => setDeleteTarget(r)}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-500 hover:text-rose-600 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deleteTarget && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Delete Reward"
            onClick={() => setDeleteTarget(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full p-6 space-y-4"
            >
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Delete reward?
                </h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  <strong>{deleteTarget.name}</strong> will be permanently removed from your merchant catalog.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Create / Edit Reward Right-Side Drawer */}
        {drawerOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/45 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={editingReward ? 'Edit Reward' : 'Create Reward'}
            onClick={() => setDrawerOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white w-full max-w-xl h-full flex flex-col shadow-2xl border-l border-slate-200"
            >
              {/* Drawer Header */}
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display font-bold text-slate-900 text-base">
                      {editingReward ? 'Edit Reward' : 'Create Points Redemption Reward'}
                    </h2>
                    {editingReward && (
                      <MerchantRewardStatusLabel status={editingReward.status} />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {merchant.name}
                    {editingReward ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono">{editingReward.id}</span>
                      </>
                    ) : null}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close drawer"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Scroll Body */}
              <div className="px-6 py-5 space-y-6 overflow-y-auto flex-1 text-xs">
                {/* Re-review notice when editing a Live reward */}
                {editingReward?.status === 'Approved' && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      This reward is currently <strong>Live</strong>. Saving edits moves it back to{' '}
                      <strong>Pending Review</strong> in Platform CMS until re-approved. Use{' '}
                      <strong>Pause</strong> on the card if you only need to hide it temporarily.
                    </span>
                  </div>
                )}

                {/* Compact Live Preview */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Platform CMS &amp; App Preview
                  </p>
                  <div className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-slate-200 shrink-0 flex items-center justify-center">
                      {rewImage ? (
                        <SafeImage
                          src={rewImage}
                          alt={rewName || 'Reward preview'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Gift className="w-6 h-6 text-slate-300" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <ActivityTypeBadge
                          activityType="Points Redemption Campaign"
                          label="Points Redemption"
                        />
                        <span className="text-[11px] text-slate-400">{rewCategory}</span>
                      </div>
                      <p className="font-display font-bold text-slate-900 text-sm truncate">
                        {rewName.trim() || 'Your Reward Name'}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums truncate">
                        <strong className="font-mono text-orange-600">
                          {numPoints.toLocaleString()} pts
                        </strong>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        ${numOriginalPrice.toFixed(2)} value
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {numAvailableQty} left
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {rewBranches.length} branch{rewBranches.length === 1 ? '' : 'es'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section 1: Media & Basic Info */}
                <div className="space-y-4 pt-5 border-t border-slate-100">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    1. Media &amp; Basic Details
                  </h3>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">Reward Image *</span>
                      <button
                        type="button"
                        onClick={() => {
                          const sample =
                            merchant.mainCategoryId === 'cat_coffee'
                              ? REWARD_IMG.icedLatte
                              : merchant.mainCategoryId === 'cat_spa'
                              ? REWARD_IMG.spaCompress
                              : merchant.mainCategoryId === 'cat_food'
                              ? REWARD_IMG.khmerDish
                              : merchant.photos[0]?.url || IMG.bannerDining;
                          setRewImage(sample);
                          setRewImageName(`${merchant.name} Sample Image`);
                          setRewError('');
                        }}
                        className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                      >
                        Use Store Sample Image
                      </button>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadImage(file);
                        e.target.value = '';
                      }}
                    />

                    {!rewImage ? (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 hover:border-orange-400 p-5 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Upload className="w-5 h-5 text-orange-600" />
                        <span className="font-semibold text-slate-800">Upload Reward Photo</span>
                        <span className="text-[11px] text-slate-500">
                          PNG, JPG, or WebP · Square or 4:3 recommended
                        </span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-slate-200 shrink-0">
                          <SafeImage
                            src={rewImage}
                            alt={rewName || 'Reward preview'}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900 truncate">
                            {rewImageName || 'Selected Reward Photo'}
                          </p>
                          <div className="flex items-center gap-3 mt-1.5">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-2.5 py-1 rounded-md border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              Change Image
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRewImage('');
                                setRewImageName('');
                              }}
                              className="text-rose-600 font-semibold cursor-pointer inline-flex items-center gap-1 hover:underline"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="block font-semibold text-slate-700 sm:col-span-2">
                      Reward Name *
                      <input
                        type="text"
                        value={rewName}
                        onChange={(e) => setRewName(e.target.value)}
                        placeholder="e.g. Signature Iced Matcha Latte"
                        className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-normal focus:outline-none focus:border-orange-400"
                      />
                    </label>
                    <label className="block font-semibold text-slate-700">
                      Category Tag
                      <select
                        value={rewCategory}
                        onChange={(e) =>
                          setRewCategory(e.target.value as LoyaltyReward['categoryTag'])
                        }
                        className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-sm font-normal focus:outline-none focus:border-orange-400"
                      >
                        <option value="Coffee">Coffee</option>
                        <option value="Food">Food</option>
                        <option value="Wellness">Wellness</option>
                        <option value="Stay">Stay</option>
                      </select>
                    </label>
                  </div>

                  <label className="block font-semibold text-slate-700">
                    Description *
                    <textarea
                      rows={3}
                      value={rewDesc}
                      onChange={(e) => setRewDesc(e.target.value)}
                      placeholder="Describe what the customer receives, item size, and any exclusions..."
                      className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-normal focus:outline-none focus:border-orange-400"
                    />
                  </label>
                </div>

                {/* Section 2: Pricing, Points & Inventory */}
                <div className="space-y-4 pt-5 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-slate-900 text-sm inline-flex items-center gap-1.5">
                      <span>2. Points, Pricing &amp; Inventory</span>
                      <InlineHelp text="Shown in both Merchant Console and Platform CMS Campaign Detail. Total Stock automatically tracks Claimed + Remaining." />
                    </h3>
                    {ptsPerDollar > 0 && (
                      <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
                        {Math.round(ptsPerDollar)} pts / $1 · ${dollarPerPoint.toFixed(3)} / pt
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="block font-semibold text-slate-700">
                      Original Price (USD) *
                      <input
                        type="number"
                        step="0.01"
                        min="0.50"
                        value={rewOriginalPrice}
                        onChange={(e) => setRewOriginalPrice(e.target.value)}
                        className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-normal font-mono tabular-nums focus:outline-none focus:border-orange-400"
                      />
                    </label>
                    <label className="block font-semibold text-slate-700">
                      Required Points *
                      <input
                        type="number"
                        min="1"
                        value={rewPoints}
                        onChange={(e) => setRewPoints(e.target.value)}
                        className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-normal font-mono tabular-nums focus:outline-none focus:border-orange-400"
                      />
                    </label>
                    <label className="block font-semibold text-slate-700">
                      {editingReward ? 'Remaining Qty *' : 'Total Quantity *'}
                      <input
                        type="number"
                        min="0"
                        value={rewQty}
                        onChange={(e) => setRewQty(e.target.value)}
                        className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-normal font-mono tabular-nums focus:outline-none focus:border-orange-400"
                      />
                    </label>
                  </div>

                  {editingReward && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 tabular-nums">
                      <span>
                        Already claimed:{' '}
                        <strong className="font-mono text-slate-800">{claimedOnEditing}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        New total stock:{' '}
                        <strong className="font-mono text-slate-800">{projectedTotalQty}</strong>
                      </span>
                    </div>
                  )}

                  {ptsPerDollar > 0 && (ptsPerDollar < 10 || ptsPerDollar > 120) && (
                    <p className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                      Typical TopGo partner rewards range between <strong>25–45 pts per $1</strong>. Current ratio is{' '}
                      <strong className="font-mono">{Math.round(ptsPerDollar)} pts / $1</strong> — please double-check before submitting.
                    </p>
                  )}
                </div>

                {/* Section 3: Validity & Branches */}
                <div className="space-y-4 pt-5 border-t border-slate-100">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    3. Validity &amp; Participating Branches
                  </h3>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block font-semibold text-slate-700">
                      Valid From
                      <input
                        type="date"
                        value={rewValidFrom}
                        onChange={(e) => setRewValidFrom(e.target.value)}
                        className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg font-normal font-mono focus:outline-none focus:border-orange-400"
                      />
                    </label>
                    <label className="block font-semibold text-slate-700">
                      Valid Until
                      <input
                        type="date"
                        value={rewValidUntil}
                        onChange={(e) => setRewValidUntil(e.target.value)}
                        className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg font-normal font-mono focus:outline-none focus:border-orange-400"
                      />
                    </label>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-700">
                        Applicable Shop Branches * ({rewBranches.length}/{branches.length})
                      </span>
                      <div className="flex items-center gap-3 text-[11px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setRewBranches(branches)}
                          className="text-orange-600 hover:underline cursor-pointer"
                        >
                          Select all
                        </button>
                        <button
                          type="button"
                          onClick={() => setRewBranches([])}
                          className="text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {branches.map((br) => {
                        const active = rewBranches.includes(br);
                        return (
                          <button
                            key={br}
                            type="button"
                            onClick={() => toggleBranch(br)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                              active
                                ? 'bg-orange-500 border-orange-500 text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {active && <Check className="w-3 h-3" />}
                            <span>{br}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Section 4: Redemption Instructions */}
                <div className="space-y-3 pt-5 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display font-bold text-slate-900 text-sm">
                      4. Redemption Instructions
                    </h3>
                    <InlineHelp text="Displayed line-by-line to members on the Reward Detail screen and generated voucher QR page." />
                  </div>
                  <label className="block text-[11px] text-slate-500">
                    One step per line (optional — default steps used if left blank)
                    <textarea
                      rows={3}
                      value={rewHowItWorks}
                      onChange={(e) => setRewHowItWorks(e.target.value)}
                      placeholder="Present your QR code to the barista before ordering."
                      className="mt-1.5 w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 leading-relaxed focus:outline-none focus:border-orange-400"
                    />
                  </label>
                </div>

                {rewError && (
                  <p
                    role="alert"
                    className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium"
                  >
                    {rewError}
                  </p>
                )}
              </div>

              {/* Sticky Drawer Footer */}
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSaveReward(false)}
                  className="px-4 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap transition-colors"
                >
                  {editingReward?.status === 'Approved' ? 'Save & Re-review' : 'Save as Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveReward(true)}
                  className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                >
                  {editingReward?.status === 'Rejected'
                    ? 'Resubmit for Approval'
                    : 'Submit for Approval'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 5.3 REDEMPTION MANAGEMENT
  // ============================================================================
  if (section === 'loyalty_redemptions') {
    const handleVerify = (e?: React.FormEvent) => {
      e?.preventDefault();
      setVerifyError('');
      setRedeemSuccessMsg('');
      const res = verifyVoucherCode(voucherCodeInput, merchant.id);
      if (!res.ok || !res.voucher) {
        setVerifiedVoucher(null);
        setVerifyError(res.error ?? 'Voucher verification failed.');
        return;
      }
      setVerifiedVoucher(res.voucher);
      setRedeemBranch(res.voucher.applicableBranch || branches[0] || '');
    };

    const handleConfirmRedemption = () => {
      if (!verifiedVoucher) return;
      setVerifyError('');
      const res = confirmVoucherRedemption(
        verifiedVoucher.id,
        merchant.id,
        redeemBranch
      );
      if (!res.ok || !res.voucher) {
        setVerifyError(res.error ?? 'Redemption failed.');
        return;
      }
      setVerifiedVoucher(res.voucher);
      setRedeemSuccessMsg(
        `Confirmed! Voucher ${res.voucher.voucherCode} marked as Redeemed.`
      );
    };

    const availableCodes = merchantVouchers.filter((v) => v.status === 'Available');
    const filteredVouchers = merchantVouchers.filter((v) => {
      if (voucherStatusFilter !== 'all' && v.status !== voucherStatusFilter) return false;
      if (voucherSearch.trim()) {
        const q = voucherSearch.trim().toLowerCase();
        return (
          v.voucherCode.toLowerCase().includes(q) ||
          v.userName.toLowerCase().includes(q) ||
          v.rewardName.toLowerCase().includes(q) ||
          v.applicableBranch.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const voucherFilterTabs: { key: VoucherFilterKey; label: string; count: number }[] = [
      { key: 'all', label: 'All', count: merchantVouchers.length },
      { key: 'Available', label: 'Available', count: availableCodes.length },
      {
        key: 'Redeemed',
        label: 'Redeemed',
        count: merchantVouchers.filter((v) => v.status === 'Redeemed').length,
      },
      {
        key: 'Expired',
        label: 'Expired',
        count: merchantVouchers.filter((v) => v.status === 'Expired').length,
      },
    ];

    return (
      <div className="space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display font-bold text-slate-900 text-2xl">
              Redemption Management
            </h1>
            <ActivityTypeBadge activityType="Points Redemption Campaign" label="Points Redemption" />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {merchant.name} · Verify customer reward vouchers and confirm one-time in-store redemption.
          </p>
        </div>

        {/* Verification Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                <ScanLine className="w-4 h-4 text-orange-600" />
                <span>Verify Customer Voucher</span>
              </h2>
              <button
                type="button"
                onClick={() => setScannerSimulated((v) => !v)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                {scannerSimulated ? 'Hide Scanner' : 'Simulate Scan'}
              </button>
            </div>

            {scannerSimulated && (
              <div className="rounded-xl bg-slate-900 text-white p-4 text-center space-y-2.5">
                <QrCode className="w-9 h-9 text-orange-400 mx-auto" />
                <p className="text-xs font-semibold">Camera Scanner Simulator</p>
                <p className="text-[11px] text-slate-300">
                  Pick a voucher code below to simulate scanning its QR code:
                </p>
                <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                  {merchantVouchers.slice(0, 4).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => loadVoucherIntoPanel(v)}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-orange-500 text-xs font-mono text-white cursor-pointer transition-colors"
                    >
                      {v.voucherCode}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-3 text-xs">
              <label className="block font-semibold text-slate-700">
                Voucher Code
                <div className="flex gap-2 mt-1.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={voucherCodeInput}
                      onChange={(e) => setVoucherCodeInput(e.target.value)}
                      placeholder="e.g. TG-BRW-4821"
                      aria-label="Enter Voucher Code"
                      className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-sm font-mono uppercase focus:outline-none focus:border-orange-400"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer shrink-0 whitespace-nowrap transition-colors"
                  >
                    Verify
                  </button>
                </div>
              </label>
            </form>

            {availableCodes.length > 0 && (
              <div className="text-[11px] text-slate-500 space-y-1.5 pt-1">
                <p className="font-semibold text-slate-600">
                  Available codes at {merchant.name}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {availableCodes.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => loadVoucherIntoPanel(v)}
                      className="px-2 py-1 rounded-md bg-slate-100 hover:bg-orange-50 border border-slate-200 hover:border-orange-300 font-mono text-slate-800 cursor-pointer transition-colors"
                    >
                      {v.voucherCode}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {verifyError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium"
              >
                {verifyError}
              </div>
            )}

            {redeemSuccessMsg && (
              <div
                role="status"
                className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium"
              >
                {redeemSuccessMsg}
              </div>
            )}
          </section>

          {/* Verification Result */}
          <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
            {!verifiedVoucher ? (
              <div className="flex flex-col items-center justify-center text-center py-10 space-y-2">
                <QrCode className="w-10 h-10 text-slate-300" />
                <p className="text-sm font-semibold text-slate-900">
                  Verify a voucher to inspect details
                </p>
                <p className="text-xs text-slate-500 max-w-sm">
                  Enter a voucher code, use the scanner simulator, or click any row in Redemption Records below.
                </p>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="shrink-0">
                      <LoyaltyQrCode value={verifiedVoucher.voucherCode} size={76} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-slate-900 text-sm">
                        {verifiedVoucher.voucherCode}
                      </p>
                      <h3 className="font-display font-bold text-slate-900 text-base mt-0.5">
                        {verifiedVoucher.rewardName}
                      </h3>
                      <p className="text-slate-500 mt-1 tabular-nums">
                        <strong className="text-slate-800">{verifiedVoucher.userName}</strong>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono text-orange-600 font-semibold">
                          {verifiedVoucher.pointsUsed.toLocaleString()} pts
                        </span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono">${verifiedVoucher.originalPrice.toFixed(2)}</span>
                      </p>
                    </div>
                  </div>
                  <VoucherStatusLabel status={verifiedVoucher.status} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Claimed Date</span>
                    <p className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {verifiedVoucher.redemptionDate}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">Expiration Date</span>
                    <p className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {verifiedVoucher.expirationDate}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">Redeeming Branch</span>
                    <select
                      value={redeemBranch}
                      disabled={verifiedVoucher.status !== 'Available'}
                      onChange={(e) => setRedeemBranch(e.target.value)}
                      className="mt-0.5 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-xs focus:outline-none focus:border-orange-400 disabled:bg-slate-50 disabled:text-slate-500"
                    >
                      {verifiedVoucher.applicableBranches.map((br) => (
                        <option key={br} value={br}>
                          {br}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {verifiedVoucher.status === 'Available' ? (
                  <button
                    type="button"
                    onClick={handleConfirmRedemption}
                    className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer transition-colors"
                  >
                    Confirm Redemption
                  </button>
                ) : (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-medium">
                    {verifiedVoucher.status === 'Redeemed'
                      ? `Already redeemed on ${verifiedVoucher.redeemedAt ?? 'previous visit'} at ${verifiedVoucher.redeemedBranch ?? verifiedVoucher.applicableBranch}. Duplicate redemption is blocked.`
                      : `This voucher expired on ${verifiedVoucher.expirationDate} and cannot be redeemed.`}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Redemption Records Table with Search & Status Filter */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <h2 className="font-display font-bold text-slate-900 text-sm">
              Redemption Records ({filteredVouchers.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {voucherFilterTabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setVoucherStatusFilter(t.key)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                      voucherStatusFilter === t.key
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}{' '}
                    <span className="tabular-nums text-slate-400">{t.count}</span>
                  </button>
                ))}
              </div>
              <div className="relative min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={voucherSearch}
                  onChange={(e) => setVoucherSearch(e.target.value)}
                  placeholder="Search code, user, branch..."
                  className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-orange-400"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[840px]">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Voucher Code</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Reward</th>
                  <th className="px-4 py-3 font-semibold text-right">Value</th>
                  <th className="px-4 py-3 font-semibold text-right">Points</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Branch</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVouchers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      {merchantVouchers.length === 0
                        ? `No customer reward vouchers found for ${merchant.name}.`
                        : 'No vouchers match your current search or filter.'}
                    </td>
                  </tr>
                ) : (
                  filteredVouchers.map((v) => {
                    const isSelected = verifiedVoucher?.id === v.id;
                    return (
                      <tr
                        key={v.id}
                        onClick={() => loadVoucherIntoPanel(v)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-orange-50/60' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {v.voucherCode}
                        </td>
                        <td className="px-4 py-3 text-slate-800 font-medium whitespace-nowrap">
                          {v.userName}
                        </td>
                        <td className="px-4 py-3 text-slate-700 max-w-[220px] truncate">
                          {v.rewardName}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          ${v.originalPrice.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-orange-600 tabular-nums whitespace-nowrap">
                          {v.pointsUsed.toLocaleString()} pts
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                          {v.redeemedAt || v.redemptionDate}
                        </td>
                        <td className="px-4 py-3 text-slate-600 max-w-[180px] truncate">
                          {v.redeemedBranch || v.applicableBranch}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <VoucherStatusLabel status={v.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  return null;
};
