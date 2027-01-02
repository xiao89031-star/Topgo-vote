import React, { useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Ban,
  Download,
  User,
  X,
  Phone,
  Mail,
  Clock,
  ChevronRight,
  Award,
  Gift,
  Trophy,
} from 'lucide-react';
import { useTopGo, CouponVerificationResult } from '../../context/TopGoContext';
import { CampaignActivityType, Coupon, CouponStatus } from '../../types/topgo';
import { MediaFallback } from '../shared/MediaFallback';

export type MerchantCouponSubView = 'verify' | 'redeemed' | 'history';

interface MerchantCouponManagementViewProps {
  subView: MerchantCouponSubView;
  onSubViewChange: (next: MerchantCouponSubView) => void;
}

const getStatusLabel = (status: CouponStatus) => {
  switch (status) {
    case 'active':
      return { label: 'Available', className: 'bg-orange-50 text-orange-700 border-orange-200' };
    case 'redeemed':
      return { label: 'Redeemed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'revoked':
      return { label: 'Revoked', className: 'bg-slate-100 text-slate-600 border-slate-200' };
    default:
      return { label: 'Expired', className: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
};

export const MerchantCouponManagementView: React.FC<MerchantCouponManagementViewProps> = ({
  subView,
  onSubViewChange,
}) => {
  const {
    activeMerchant,
    coupons,
    campaigns,
    verifyCouponCode,
    redeemCouponByCode,
    getCouponComputedStatus,
    getCouponEffectiveExpiry,
  } = useTopGo();

  const [staffName, setStaffName] = useState(`${activeMerchant.ownerName} (Manager)`);
  const [verification, setVerification] = useState<CouponVerificationResult | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<Coupon | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  // Filters for Coupon table (Verify, Redeemed & History)
  const [searchCode, setSearchCode] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CouponStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [detailCouponId, setDetailCouponId] = useState<string | null>(null);

  const myCampaigns = useMemo(
    () => campaigns.filter((c) => c.merchantId === activeMerchant.id),
    [campaigns, activeMerchant.id]
  );

  const myCoupons = useMemo(
    () => coupons.filter((c) => c.merchantId === activeMerchant.id),
    [coupons, activeMerchant.id]
  );

  const getCouponImageUrl = (cp: Coupon) => {
    const matchedCampaign = campaigns.find((c) => c.id === cp.campaignId);
    return cp.rewardImageUrl || matchedCampaign?.campaignItem.imageUrl || '';
  };

  const formatRewardSource = (cp: Coupon) =>
    cp.rewardSource === 'Rank Reward' && cp.rankAchieved
      ? `Rank Reward #${cp.rankAchieved}`
      : cp.rewardSource;

  const handleConfirmRedemption = () => {
    if (!verification?.coupon) return;
    const res = redeemCouponByCode(
      verification.coupon.code,
      activeMerchant.id,
      staffName.trim() || `${activeMerchant.ownerName} (Staff)`
    );
    setConfirmModalOpen(false);
    if (res.ok && res.coupon) {
      setRedeemSuccess(res.coupon);
      setVerification({
        valid: false,
        statusKey: 'redeemed',
        message: 'This coupon has already been redeemed.',
        coupon: res.coupon,
      });
    } else {
      setVerification(verifyCouponCode(verification.coupon.code, activeMerchant.id));
    }
  };

  const handleExportMock = (scope: string, count: number) => {
    setExportNotice(`Exported ${count} ${scope} record(s) as CSV (prototype mock action).`);
    setTimeout(() => setExportNotice(null), 3500);
  };

  // Live status counts for quick-filter tabs
  const statusCounts = useMemo(() => {
    const counts = { all: myCoupons.length, active: 0, redeemed: 0, expired: 0, revoked: 0 };
    myCoupons.forEach((cp) => {
      const st = getCouponComputedStatus(cp);
      counts[st] += 1;
    });
    return counts;
  }, [myCoupons, getCouponComputedStatus]);

  const detailCoupon = useMemo(
    () => (detailCouponId ? myCoupons.find((c) => c.id === detailCouponId) || null : null),
    [detailCouponId, myCoupons]
  );

  // Filtered table rows
  const tableRows = useMemo(() => {
    const q = searchCode.trim().toLowerCase();
    return myCoupons.filter((cp) => {
      const computed = getCouponComputedStatus(cp);
      if (subView === 'redeemed' && computed !== 'redeemed') return false;
      if (subView !== 'redeemed' && statusFilter !== 'all' && computed !== statusFilter) {
        return false;
      }
      if (q) {
        const hit =
          cp.code.toLowerCase().includes(q) ||
          cp.userName.toLowerCase().includes(q) ||
          cp.userId.toLowerCase().includes(q) ||
          (cp.customerHandle || '').toLowerCase().includes(q) ||
          (cp.customerPhone || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (campaignFilter !== 'all' && cp.campaignId !== campaignFilter) return false;
      if (dateFilter) {
        const targetIso = (cp.redeemedAt || cp.issuedAt).slice(0, 10);
        if (targetIso !== dateFilter) return false;
      }
      return true;
    });
  }, [myCoupons, subView, statusFilter, searchCode, campaignFilter, dateFilter, getCouponComputedStatus]);

  const titles: Record<MerchantCouponSubView, { title: string; desc: string }> = {
    verify: {
      title: 'Verify & Redeem Customer Coupon',
      desc: `Quickly search and select a customer coupon to view details and confirm redemption for ${activeMerchant.name}.`,
    },
    redeemed: {
      title: 'Redeemed Coupons',
      desc: `Completed coupon redemptions for ${activeMerchant.name}.`,
    },
    history: {
      title: 'Coupon History',
      desc: `All coupons issued across ${activeMerchant.name} campaigns.`,
    },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {titles[subView].title}
        </h1>
        <p className="text-sm text-slate-600 mt-1">{titles[subView].desc}</p>
      </div>

      {/* Redemption Success Banner */}
      {redeemSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 sm:p-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>
                Redeemed <span className="font-mono">{redeemSuccess.code}</span> for {redeemSuccess.userName}!
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm font-extrabold text-emerald-900 tabular-nums">
                {redeemSuccess.rewardType === 'Free'
                  ? 'Paid: $0.00 (Free)'
                  : `Collected: $${redeemSuccess.finalPayment.toFixed(2)}`}
              </span>
              <button
                type="button"
                onClick={() => setRedeemSuccess(null)}
                className="p-1 text-emerald-700 hover:bg-emerald-100 rounded-md"
                aria-label="Dismiss banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {redeemSuccess.rewardType === 'Discount' && (
            <div className="text-xs text-emerald-800 font-mono pl-7">
              Original: ${redeemSuccess.originalPrice.toFixed(2)} · Discount: {redeemSuccess.discountPercent}% OFF (-${redeemSuccess.discountAmount.toFixed(2)}) · Customer Paid: <strong>${redeemSuccess.finalPayment.toFixed(2)}</strong>
            </div>
          )}
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-emerald-800 pl-7">
            <span>
              Time:{' '}
              <strong className="font-mono">
                {redeemSuccess.redeemedAt
                  ? new Date(redeemSuccess.redeemedAt).toLocaleString('en-US')
                  : 'Just now'}
              </strong>
            </span>
            <span>
              Redeemed By: <strong>{redeemSuccess.redeemedBy || staffName}</strong>
            </span>
          </div>
        </div>
      )}

      {/* CUSTOMER COUPONS TABLE (Shown on Verify & Redeem, Redeemed Coupons & Coupon History) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {subView === 'verify' && (
          <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Customer Coupons</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any customer row to view full details and verify or redeem directly.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All', count: statusCounts.all },
                  { id: 'active', label: 'Available', count: statusCounts.active },
                  { id: 'redeemed', label: 'Redeemed', count: statusCounts.redeemed },
                  { id: 'expired', label: 'Expired', count: statusCounts.expired },
                  ...(statusCounts.revoked > 0
                    ? [{ id: 'revoked' as const, label: 'Revoked', count: statusCounts.revoked }]
                    : []),
                ] as { id: 'all' | CouponStatus; label: string; count: number }[]
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
                    statusFilter === pill.id
                      ? 'bg-orange-50 text-orange-700 border-orange-200'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {pill.label}{' '}
                  <span className="font-mono opacity-75">{pill.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {exportNotice && (
          <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{exportNotice}</span>
          </div>
        )}

        {/* Prominent Search Bar + Filters & Export */}
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3 bg-slate-50/40">
          <div className="relative">
            <Search className="w-5 h-5 text-orange-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Search by Coupon Code (e.g. TG-KC8421), customer name, @handle, or phone..."
              className="w-full pl-12 pr-11 py-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 bg-white border-2 border-orange-200 hover:border-orange-300 focus:border-orange-500 focus:outline-none focus:ring-4 focus:ring-orange-500/15 rounded-xl transition-all"
            />
            {searchCode && (
              <button
                type="button"
                onClick={() => setSearchCode('')}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg absolute right-2.5 top-1/2 -translate-y-1/2 transition-colors"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
              <select
                value={campaignFilter}
                onChange={(e) => setCampaignFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg min-w-[180px]"
              >
                <option value="all">All Campaigns</option>
                {myCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.campaignItem.title}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                handleExportMock(
                  subView === 'redeemed' ? 'redeemed coupon' : 'coupon history',
                  tableRows.length
                )
              }
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Coupon Code</th>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Campaign Name</th>
                <th className="py-3 px-4 whitespace-nowrap">Reward Type</th>
                <th className="py-3 px-4">Customer Payment</th>
                <th className="py-3 px-4">Redemption Date</th>
                <th className="py-3 px-4">Redeemed By</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-sm text-slate-500">
                    No coupon records match your current filters.
                  </td>
                </tr>
              ) : (
                tableRows.map((cp) => {
                  const computed = getCouponComputedStatus(cp);
                  const badge = getStatusLabel(computed);
                  const isSelected = detailCouponId === cp.id;
                  return (
                    <tr
                      key={cp.id}
                      onClick={() => setDetailCouponId(cp.id)}
                      className={`group cursor-pointer transition-colors ${
                        isSelected ? 'bg-orange-50/70' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {cp.code}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 group-hover:text-orange-700 whitespace-nowrap transition-colors">
                        {cp.userName}
                        {cp.customerHandle && (
                          <div className="text-[10px] font-mono font-normal text-slate-400">
                            {cp.customerHandle}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 max-w-[260px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MediaFallback
                            src={getCouponImageUrl(cp)}
                            alt={cp.campaignTitle}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                            fallbackLabel={cp.campaignTitle}
                          />
                          <span className="font-medium text-slate-800 line-clamp-2 leading-snug">
                            {cp.campaignTitle}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {formatRewardSource(cp)}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <div className={`font-mono font-bold tabular-nums ${cp.rewardType === 'Discount' ? 'text-orange-700' : 'text-emerald-700'}`}>
                          ${cp.finalPayment.toFixed(2)}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {cp.rewardType === 'Free'
                            ? `Free ($${cp.originalPrice.toFixed(2)})`
                            : `Orig $${cp.originalPrice.toFixed(2)} · -${cp.discountPercent}%`}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                        {cp.redeemedAt ? (
                          <div className="leading-tight">
                            <div>{new Date(cp.redeemedAt).toLocaleDateString('en-US')}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {new Date(cp.redeemedAt).toLocaleTimeString('en-US')}
                            </div>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {cp.redeemedBy || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-full border whitespace-nowrap ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-300 group-hover:text-orange-500 transition-colors">
                        <ChevronRight className="w-4 h-4" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmModalOpen && verification?.coupon && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Confirm Coupon Redemption</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to redeem{' '}
              <span className="font-mono font-bold text-slate-900">{verification.coupon.code}</span>{' '}
              for <strong>{verification.coupon.userName}</strong>?
            </p>
            <div className="p-3.5 bg-orange-50 border border-orange-200 rounded-xl text-xs space-y-1.5 text-slate-700">
              <div>
                Reward: <strong className="text-slate-900">{verification.coupon.prizeTitle}</strong>
              </div>
              {verification.coupon.rewardType === 'Discount' ? (
                <div className="py-1.5 px-2.5 rounded-lg bg-white border border-orange-200 space-y-0.5 font-mono tabular-nums">
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>Original Price</span>
                    <span>${verification.coupon.originalPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-orange-700">
                    <span>Discount ({verification.coupon.discountPercent}% OFF)</span>
                    <span>-${verification.coupon.discountAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1 border-t border-orange-100">
                    <span>Amount to Collect</span>
                    <span className="text-orange-700">${verification.coupon.finalPayment.toFixed(2)}</span>
                  </div>
                </div>
              ) : (
                <div className="py-1.5 px-2.5 rounded-lg bg-white border border-emerald-200 flex justify-between items-center font-mono">
                  <span className="text-[11px] text-emerald-700">Free Reward (Worth ${verification.coupon.originalPrice.toFixed(2)})</span>
                  <span className="text-sm font-extrabold text-emerald-800">$0.00</span>
                </div>
              )}
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Authorized Staff Name
                </label>
                <input
                  type="text"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-orange-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
                />
              </div>
              <div className="text-orange-800 pt-0.5">
                Once redeemed, this coupon cannot be reused or restored to Available.
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRedemption}
                className="px-5 py-2 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-lg"
              >
                Confirm Redemption
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Customer & Coupon Detail Slide-Over Drawer */}
      {detailCoupon && (() => {
        const computed = getCouponComputedStatus(detailCoupon);
        const badge = getStatusLabel(computed);
        const expiry = getCouponEffectiveExpiry(detailCoupon);
        const isValid = computed === 'active';
        const isRedeemed = computed === 'redeemed';
        const matchedCampaign = campaigns.find((c) => c.id === detailCoupon.campaignId);
        const detailActivityType: CampaignActivityType =
          matchedCampaign?.activityType === 'points_redemption' ? 'points_redemption' : 'rank';
        const isPointsDetail = detailActivityType === 'points_redemption';

        return (
          <div
            className="fixed inset-0 z-40 bg-black/35 flex justify-end"
            onClick={() => setDetailCouponId(null)}
          >
            <div
              className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drawer Header */}
              <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-mono font-extrabold tracking-wide text-slate-900">
                      {detailCoupon.code}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-md border whitespace-nowrap ${
                        isPointsDetail
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-orange-50 text-orange-700 border-orange-200'
                      }`}
                    >
                      {isPointsDetail ? (
                        <Gift className="w-3 h-3 shrink-0" />
                      ) : (
                        <Trophy className="w-3 h-3 shrink-0" />
                      )}
                      <span>{isPointsDetail ? 'Points Redemption Campaign' : 'Rank Campaign'}</span>
                    </span>
                    <span className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {detailCoupon.prizeTitle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailCouponId(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  aria-label="Close detail drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* Clear Status Explanation */}
                <div
                  className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                    isValid
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : isRedeemed
                      ? 'bg-slate-50 border-slate-200 text-slate-800'
                      : computed === 'revoked'
                      ? 'bg-slate-100 border-slate-300 text-slate-800'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {isValid ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : isRedeemed ? (
                    <AlertTriangle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  ) : computed === 'revoked' ? (
                    <Ban className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div className="font-bold">
                      {isValid
                        ? 'Valid — Ready to Redeem'
                        : isRedeemed
                        ? 'Already Redeemed'
                        : computed === 'revoked'
                        ? 'Coupon Revoked'
                        : 'Coupon Expired'}
                    </div>
                    <div className="opacity-85">
                      {isValid
                        ? 'Please confirm the payment amount below before handing over the reward.'
                        : isRedeemed
                        ? 'This coupon has been used and cannot be redeemed again.'
                        : computed === 'revoked'
                        ? detailCoupon.revokeReason || 'This coupon was revoked by the platform.'
                        : `Expired on ${expiry.toLocaleDateString('en-US')} and is no longer valid.`}
                    </div>
                  </div>
                </div>

                {/* Payment Summary Card */}
                {detailCoupon.rewardType === 'Discount' ? (
                  <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                        {isRedeemed ? 'Payment Collected' : 'Customer to Pay'} · {detailCoupon.discountPercent}% OFF
                      </span>
                      <span className="text-2xl font-mono font-extrabold text-orange-900 tabular-nums">
                        ${detailCoupon.finalPayment.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs font-mono text-slate-700 pt-2 border-t border-orange-200/70 tabular-nums">
                      <span>Original: ${detailCoupon.originalPrice.toFixed(2)}</span>
                      <span className="text-orange-700 font-semibold">
                        Discount: -${detailCoupon.discountAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-emerald-900">Free Reward</div>
                      <div className="text-[11px] font-mono text-emerald-700">
                        Original value ${detailCoupon.originalPrice.toFixed(2)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-medium text-emerald-700">
                        {isRedeemed ? 'Customer Paid' : 'Customer to Pay'}
                      </div>
                      <div className="text-xl font-mono font-extrabold text-emerald-900 tabular-nums">
                        $0.00
                      </div>
                    </div>
                  </div>
                )}

                {/* Campaign & Reward */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Award className="w-4 h-4 text-orange-600" />
                    <span>Campaign Details</span>
                  </div>
                  <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
                    <div className="flex items-center gap-3 p-3 bg-slate-50">
                      <MediaFallback
                        src={getCouponImageUrl(detailCoupon)}
                        alt={detailCoupon.campaignTitle}
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                        fallbackLabel={detailCoupon.campaignTitle}
                      />
                      <div className="min-w-0 text-xs font-bold text-slate-900 leading-snug">
                        {detailCoupon.campaignTitle}
                      </div>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500">Activity Type</span>
                      <span
                        className={`font-semibold ${
                          isPointsDetail ? 'text-emerald-700' : 'text-orange-700'
                        }`}
                      >
                        {isPointsDetail ? 'Points Redemption Campaign' : 'Rank Campaign'}
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500">Reward Type</span>
                      <span className="font-semibold text-slate-900">
                        {isPointsDetail ? 'Points Redemption' : formatRewardSource(detailCoupon)}
                      </span>
                    </div>
                    {isPointsDetail && matchedCampaign?.pointsRedemption?.requiredPoints !== undefined && (
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500">Required Points</span>
                        <span className="font-mono font-semibold text-emerald-700">
                          {matchedCampaign.pointsRedemption.requiredPoints.toLocaleString()} pts
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Customer Information */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <User className="w-4 h-4 text-orange-600" />
                    <span>Customer Information</span>
                  </div>
                  <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500">Customer Name</span>
                      <span className="font-semibold text-slate-900">{detailCoupon.userName}</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500">Customer ID</span>
                      <span className="font-mono text-slate-800">{detailCoupon.userId.toUpperCase()}</span>
                    </div>
                    {detailCoupon.customerEmail && (
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <span className="text-slate-500 inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          Email
                        </span>
                        <span className="text-slate-800 truncate">{detailCoupon.customerEmail}</span>
                      </div>
                    )}
                    {detailCoupon.customerPhone && (
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <span className="text-slate-500 inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          Phone
                        </span>
                        <span className="font-mono text-slate-800">{detailCoupon.customerPhone}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Dates & Redemption Record */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Clock className="w-4 h-4 text-orange-600" />
                    <span>Timeline & Record</span>
                  </div>
                  <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500">Issued / Claimed</span>
                      <span className="font-mono text-slate-800 text-right">
                        {new Date(detailCoupon.issuedAt).toLocaleDateString('en-US')}
                      </span>
                    </div>
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500">Expiry Date</span>
                      <span className="font-mono text-slate-800 text-right">
                        {expiry.toLocaleDateString('en-US')}
                      </span>
                    </div>
                    {detailCoupon.redeemedAt && (
                      <div className="px-3.5 py-2.5 flex items-start justify-between gap-2">
                        <span className="text-slate-500">Redemption Date</span>
                        <span className="font-mono text-slate-800 text-right">
                          <div>{new Date(detailCoupon.redeemedAt).toLocaleDateString('en-US')}</div>
                          <div className="text-[11px] text-slate-500">
                            {new Date(detailCoupon.redeemedAt).toLocaleTimeString('en-US')}
                          </div>
                        </span>
                      </div>
                    )}
                    {detailCoupon.redeemedBy && (
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <span className="text-slate-500">Redeemed By</span>
                        <span className="text-slate-800 text-right">{detailCoupon.redeemedBy}</span>
                      </div>
                    )}
                    {detailCoupon.status === 'revoked' && detailCoupon.revokedBy && (
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <span className="text-slate-500">Revoked By</span>
                        <span className="text-slate-800 text-right">{detailCoupon.revokedBy}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailCouponId(null)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  Close
                </button>
                {isValid && (
                  <button
                    type="button"
                    onClick={() => {
                      const result = verifyCouponCode(detailCoupon.code, activeMerchant.id);
                      setVerification(result);
                      setRedeemSuccess(null);
                      setConfirmModalOpen(true);
                    }}
                    className="px-5 py-2.5 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm Redemption</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
