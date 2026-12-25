import React, { useMemo, useState } from 'react';
import {
  Ticket,
  Gift,
  CheckCircle2,
  Clock,
  Ban,
  Percent,
  Search,
  ArrowLeft,
  User,
  Store,
  Award,
  History,
  FileCheck2,
  AlertTriangle,
  Eye,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Coupon, CouponStatus } from '../../types/topgo';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';
import { MediaFallback } from '../shared/MediaFallback';

export type PlatformCouponSubView = 'all' | 'active' | 'redeemed' | 'expired' | 'revoked';

interface CouponManagementViewProps {
  subView: PlatformCouponSubView;
  onSubViewChange: (sub: PlatformCouponSubView) => void;
  selectedCouponId: string | null;
  onSelectCoupon: (couponId: string | null) => void;
}

const getStatusBadge = (status: CouponStatus) => {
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

export const CouponManagementView: React.FC<CouponManagementViewProps> = ({
  subView,
  onSubViewChange,
  selectedCouponId,
  onSelectCoupon,
}) => {
  const {
    coupons,
    claimableRewards,
    merchants,
    campaigns,
    rewardSettings,
    getCouponComputedStatus,
    getCouponEffectiveExpiry,
    revokeCoupon,
  } = useTopGo();

  const [search, setSearch] = useState('');
  const [merchantFilter, setMerchantFilter] = useState('all');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CouponStatus>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Revoke modal state
  const [revokeTarget, setRevokeTarget] = useState<Coupon | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const stats = useMemo(() => {
    let available = 0;
    let redeemed = 0;
    let expired = 0;
    let revoked = 0;
    coupons.forEach((cp) => {
      const st = getCouponComputedStatus(cp);
      if (st === 'active') available += 1;
      else if (st === 'redeemed') redeemed += 1;
      else if (st === 'expired') expired += 1;
      else if (st === 'revoked') revoked += 1;
    });
    const claimedRewardsCount = claimableRewards.filter((r) => r.claimed).length;
    const totalGenerated = coupons.length;
    const totalClaimed = coupons.length; // Every generated coupon originates from a claimed/issued reward
    const redemptionRate =
      totalGenerated > 0 ? Math.round((redeemed / totalGenerated) * 1000) / 10 : 0;

    return {
      totalGenerated,
      totalClaimed,
      claimedRewardsCount,
      available,
      redeemed,
      expired,
      revoked,
      redemptionRate,
    };
  }, [coupons, claimableRewards, getCouponComputedStatus]);

  const filteredCoupons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return coupons.filter((cp) => {
      const computed = getCouponComputedStatus(cp);
      if (subView !== 'all' && computed !== subView) return false;
      if (statusFilter !== 'all' && computed !== statusFilter) return false;
      if (merchantFilter !== 'all' && cp.merchantId !== merchantFilter) return false;
      if (campaignFilter !== 'all' && cp.campaignId !== campaignFilter) return false;
      if (q) {
        const hit =
          cp.code.toLowerCase().includes(q) ||
          cp.id.toLowerCase().includes(q) ||
          cp.userName.toLowerCase().includes(q) ||
          cp.merchantName.toLowerCase().includes(q) ||
          cp.campaignTitle.toLowerCase().includes(q);
        if (!hit) return false;
      }
      const genDate = cp.issuedAt.slice(0, 10);
      if (dateFrom && genDate < dateFrom) return false;
      if (dateTo && genDate > dateTo) return false;
      return true;
    });
  }, [
    coupons,
    subView,
    statusFilter,
    merchantFilter,
    campaignFilter,
    search,
    dateFrom,
    dateTo,
    getCouponComputedStatus,
  ]);

  const showToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 3500);
  };

  const handleConfirmRevoke = () => {
    if (!revokeTarget) return;
    if (!revokeReason.trim()) {
      setRevokeError('Please provide a clear reason before revoking this coupon.');
      return;
    }
    const res = revokeCoupon(revokeTarget.id, revokeReason, 'Sreynich Lim (Super Admin)');
    if (!res.ok) {
      setRevokeError(res.message);
      return;
    }
    setRevokeTarget(null);
    setRevokeReason('');
    setRevokeError(null);
    showToast(true, res.message);
  };

  const selectedCoupon = selectedCouponId
    ? coupons.find((c) => c.id === selectedCouponId) || null
    : null;

  const getCouponImageUrl = (cp: Coupon) => {
    const matchedCampaign = campaigns.find((c) => c.id === cp.campaignId);
    return cp.rewardImageUrl || matchedCampaign?.campaignItem.imageUrl || '';
  };

  // COUPON DETAIL VIEW
  if (selectedCoupon) {
    const status = getCouponComputedStatus(selectedCoupon);
    const badge = getStatusBadge(status);
    const expiry = getCouponEffectiveExpiry(selectedCoupon);
    const merchant = merchants.find((m) => m.id === selectedCoupon.merchantId);
    const campaign = campaigns.find((c) => c.id === selectedCoupon.campaignId);
    const canRevoke = status === 'active' || status === 'expired';

    const auditLogs: { time: string; action: string; actor: string; note: string; tone: string }[] = [
      {
        time: selectedCoupon.issuedAt,
        action: 'Coupon Generated & Claimed',
        actor: `${selectedCoupon.userName} (${selectedCoupon.userId.toUpperCase()})`,
        note: `Unique Code ${selectedCoupon.code} / ID ${selectedCoupon.id} issued via ${selectedCoupon.rewardSource}.`,
        tone: 'bg-orange-500',
      },
    ];

    if (selectedCoupon.redeemedAt) {
      const paymentNote =
        selectedCoupon.rewardType === 'Free'
          ? 'Free reward ($0.00 payable).'
          : `Customer paid $${selectedCoupon.finalPayment.toFixed(2)} after ${selectedCoupon.discountPercent}% discount (orig. $${selectedCoupon.originalPrice.toFixed(2)}, -$${selectedCoupon.discountAmount.toFixed(2)}).`;
      auditLogs.push({
        time: selectedCoupon.redeemedAt,
        action: 'Coupon Redeemed',
        actor: selectedCoupon.redeemedBy || 'Authorized Merchant Staff',
        note: `Verified and redeemed at ${selectedCoupon.redeemedByMerchant || selectedCoupon.merchantName}. ${paymentNote} Locked from reuse.`,
        tone: 'bg-emerald-500',
      });
    }

    if (status === 'expired') {
      auditLogs.push({
        time: expiry.toISOString(),
        action: 'Coupon Expired',
        actor: 'System Policy Engine',
        note: `Passed ${rewardSettings.globalCouponValidityDays}-day global coupon validity policy.`,
        tone: 'bg-rose-500',
      });
    }

    if (selectedCoupon.status === 'revoked') {
      auditLogs.push({
        time: selectedCoupon.revokedAt || selectedCoupon.issuedAt,
        action: 'Coupon Revoked',
        actor: selectedCoupon.revokedBy || 'Sreynich Lim (Super Admin)',
        note: selectedCoupon.revokeReason || 'Revoked by Platform Admin.',
        tone: 'bg-slate-600',
      });
    }

    auditLogs.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectCoupon(null)}
              className="p-2 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg shrink-0"
              aria-label="Back to coupon list"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold font-mono tracking-tight text-slate-900">
                  {selectedCoupon.code}
                </h1>
                <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${badge.className}`}>
                  {badge.label}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {selectedCoupon.prizeTitle}
              </div>
            </div>
          </div>

          {canRevoke && (
            <button
              type="button"
              onClick={() => {
                setRevokeTarget(selectedCoupon);
                setRevokeReason('');
                setRevokeError(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors shrink-0"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Revoke Coupon</span>
            </button>
          )}
        </div>

        {toast && (
          <div className="rounded-xl px-4 py-3 text-sm bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toast.text}</span>
          </div>
        )}

        {/* Revoked Warning Banner */}
        {selectedCoupon.status === 'revoked' && (
          <div className="bg-slate-100 border border-slate-300 rounded-xl px-4 py-3 text-xs text-slate-800 flex items-start gap-2.5">
            <Ban className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Revoked by {selectedCoupon.revokedBy || 'Platform Admin'}</div>
              <div className="mt-0.5">Reason: {selectedCoupon.revokeReason || 'No reason recorded.'}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Coupon & Reward Information */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Award className="w-4 h-4 text-orange-600" />
                <span>Campaign & Reward Details</span>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
                <div className="sm:col-span-2">
                  <dt className="text-slate-500 mb-1.5">Campaign Name</dt>
                  <dd className="flex items-center gap-3">
                    <MediaFallback
                      src={getCouponImageUrl(selectedCoupon)}
                      alt={selectedCoupon.campaignTitle}
                      className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                      fallbackLabel={selectedCoupon.campaignTitle}
                    />
                    <span className="font-semibold text-slate-900 leading-snug">
                      {selectedCoupon.campaignTitle}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Reward Source</dt>
                  <dd className="font-medium text-slate-800 mt-0.5">
                    {selectedCoupon.rewardSource}
                    {selectedCoupon.rankAchieved ? ` (Rank #${selectedCoupon.rankAchieved})` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Reward Type & Value</dt>
                  <dd className="font-mono font-semibold text-orange-700 mt-0.5">
                    {selectedCoupon.rewardType === 'Free'
                      ? `Free ($${selectedCoupon.originalPrice.toFixed(2)} value)`
                      : `${selectedCoupon.discountPercent}% OFF ($${selectedCoupon.originalPrice.toFixed(2)} → $${selectedCoupon.finalPayment.toFixed(2)})`}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Generated Date</dt>
                  <dd className="font-mono text-slate-800 mt-0.5">
                    {new Date(selectedCoupon.issuedAt).toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Expiry Date</dt>
                  <dd className="font-mono text-slate-800 mt-0.5">
                    {expiry.toLocaleDateString()} ({rewardSettings.globalCouponValidityDays}-day policy)
                  </dd>
                </div>
                {campaign && (
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Campaign Period</dt>
                    <dd className="mt-0.5">
                      <CampaignPeriodText
                        startDate={campaign.campaignItem.startDate}
                        endDate={campaign.campaignItem.endDate}
                        startClassName="text-slate-700"
                        endClassName="text-slate-500"
                      />
                    </dd>
                  </div>
                )}
              </dl>

              {/* Payment Breakdown */}
              <div className="pt-4 border-t border-slate-100">
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[11px] text-slate-500">Original Price</div>
                    <div className="text-sm font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                      ${selectedCoupon.originalPrice.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-[11px] text-slate-500">Discount</div>
                    <div className="text-sm font-mono font-bold text-orange-700 tabular-nums mt-0.5">
                      {selectedCoupon.rewardType === 'Free'
                        ? '100% Free'
                        : `-${selectedCoupon.discountPercent}% (-$${selectedCoupon.discountAmount.toFixed(2)})`}
                    </div>
                  </div>
                  <div
                    className={`p-3 rounded-lg border ${
                      selectedCoupon.rewardType === 'Discount'
                        ? 'bg-orange-50 border-orange-200'
                        : 'bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-medium ${
                        selectedCoupon.rewardType === 'Discount' ? 'text-orange-700' : 'text-emerald-700'
                      }`}
                    >
                      {status === 'redeemed' ? 'Customer Paid' : 'Customer to Pay'}
                    </div>
                    <div
                      className={`text-sm font-mono font-extrabold tabular-nums mt-0.5 ${
                        selectedCoupon.rewardType === 'Discount' ? 'text-orange-900' : 'text-emerald-900'
                      }`}
                    >
                      ${selectedCoupon.finalPayment.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Claim & Redemption History */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5 text-xs">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Gift className="w-4 h-4 text-orange-600" />
                  <span>Claim History</span>
                </div>
                <div className="space-y-1.5 text-slate-600">
                  <div>
                    Claimed By: <strong className="text-slate-900">{selectedCoupon.userName}</strong>
                  </div>
                  <div>
                    Claimed At: <span className="font-mono text-slate-800">{new Date(selectedCoupon.issuedAt).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5 text-xs">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <FileCheck2 className="w-4 h-4 text-emerald-600" />
                  <span>Redemption History</span>
                </div>
                {selectedCoupon.redeemedAt ? (
                  <div className="space-y-1.5 text-slate-600">
                    <div>
                      Shop: <strong className="text-slate-900">{selectedCoupon.redeemedByMerchant || selectedCoupon.merchantName}</strong>
                    </div>
                    <div>
                      Redeemed By: <strong className="text-slate-900">{selectedCoupon.redeemedBy || 'Authorized Staff'}</strong>
                    </div>
                    <div>
                      Date & Time: <span className="font-mono text-slate-800">{new Date(selectedCoupon.redeemedAt).toLocaleString()}</span>
                    </div>
                    <div className="pt-1 border-t border-slate-100">
                      Amount Collected:{' '}
                      <strong className={`font-mono tabular-nums ${selectedCoupon.rewardType === 'Discount' ? 'text-orange-700' : 'text-emerald-700'}`}>
                        ${selectedCoupon.finalPayment.toFixed(2)}
                      </strong>
                      {selectedCoupon.rewardType === 'Discount' ? (
                        <span className="text-[11px] font-mono text-slate-500">
                          {' '}({selectedCoupon.discountPercent}% off ${selectedCoupon.originalPrice.toFixed(2)})
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500"> (Free)</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-slate-500">Not redeemed yet.</div>
                )}
              </div>
            </div>

            {/* Audit Logs */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <History className="w-4 h-4 text-orange-600" />
                <span>Audit Logs</span>
              </div>
              <div className="space-y-4">
                {auditLogs.map((log, i) => (
                  <div key={`${log.action}_${i}`} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className={`w-2.5 h-2.5 rounded-full mt-1.5 ${log.tone}`} />
                      {i < auditLogs.length - 1 && <span className="w-px flex-1 bg-slate-200 my-1" />}
                    </div>
                    <div className="pb-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{log.action}</span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {new Date(log.time).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{log.note}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Actor: {log.actor}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Customer & Merchant Info */}
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <User className="w-4 h-4 text-orange-600" />
                <span>Customer Information</span>
              </div>
              <dl className="space-y-2 text-slate-600">
                <div>
                  <dt className="text-[11px] text-slate-400">Name</dt>
                  <dd className="font-semibold text-slate-900">{selectedCoupon.userName}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Customer ID</dt>
                  <dd className="font-mono text-slate-800">{selectedCoupon.userId.toUpperCase()}</dd>
                </div>
                {selectedCoupon.customerHandle && (
                  <div>
                    <dt className="text-[11px] text-slate-400">Handle</dt>
                    <dd className="font-mono text-slate-700">{selectedCoupon.customerHandle}</dd>
                  </div>
                )}
                {selectedCoupon.customerEmail && (
                  <div>
                    <dt className="text-[11px] text-slate-400">Email</dt>
                    <dd className="text-slate-700 truncate">{selectedCoupon.customerEmail}</dd>
                  </div>
                )}
                {selectedCoupon.customerPhone && (
                  <div>
                    <dt className="text-[11px] text-slate-400">Phone</dt>
                    <dd className="font-mono text-slate-700">{selectedCoupon.customerPhone}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Store className="w-4 h-4 text-orange-600" />
                <span>Merchant Information</span>
              </div>
              <div className="flex items-center gap-3">
                {merchant?.avatarUrl && (
                  <img
                    src={merchant.avatarUrl}
                    alt={selectedCoupon.merchantName}
                    className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">{selectedCoupon.merchantName}</div>
                  <div className="text-[11px] text-slate-500">{merchant?.category || 'Partner Merchant'}</div>
                </div>
              </div>
              <dl className="space-y-2 text-slate-600 pt-1">
                <div>
                  <dt className="text-[11px] text-slate-400">Address</dt>
                  <dd className="text-slate-800">{selectedCoupon.merchantAddress}</dd>
                </div>
                {merchant?.phone && (
                  <div>
                    <dt className="text-[11px] text-slate-400">Phone</dt>
                    <dd className="font-mono text-slate-800">{merchant.phone}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </div>

        {/* Revoke Modal */}
        {revokeTarget && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <span>Revoke Coupon {revokeTarget.code}</span>
              </div>
              <p className="text-xs text-slate-600">
                Revoked coupons are permanently blocked from merchant redemption. A reason is required for the audit log.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Revocation Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={revokeReason}
                  onChange={(e) => {
                    setRevokeReason(e.target.value);
                    setRevokeError(null);
                  }}
                  placeholder="e.g., Duplicate issue, policy violation, or campaign cancelled..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500/25"
                />
                {revokeError && <p className="text-[11px] text-rose-600 mt-1">{revokeError}</p>}
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRevokeTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRevoke}
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                >
                  Confirm Revoke
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const subTabs: { id: PlatformCouponSubView; label: string; count: number }[] = [
    { id: 'all', label: 'All Coupons', count: stats.totalGenerated },
    { id: 'active', label: 'Available Coupons', count: stats.available },
    { id: 'redeemed', label: 'Redeemed Coupons', count: stats.redeemed },
    { id: 'expired', label: 'Expired Coupons', count: stats.expired },
    { id: 'revoked', label: 'Revoked Coupons', count: stats.revoked },
  ];

  const kpiCards = [
    { label: 'Total Coupons Generated', value: stats.totalGenerated.toLocaleString(), Icon: Ticket, accent: 'text-slate-700 bg-slate-100' },
    { label: 'Total Coupons Claimed', value: stats.totalClaimed.toLocaleString(), Icon: Gift, accent: 'text-orange-600 bg-orange-50' },
    { label: 'Available Coupons', value: stats.available.toLocaleString(), Icon: Ticket, accent: 'text-sky-600 bg-sky-50' },
    { label: 'Redeemed Coupons', value: stats.redeemed.toLocaleString(), Icon: CheckCircle2, accent: 'text-emerald-600 bg-emerald-50' },
    { label: 'Expired Coupons', value: stats.expired.toLocaleString(), Icon: Clock, accent: 'text-rose-600 bg-rose-50' },
    { label: 'Redemption Rate', value: `${stats.redemptionRate}%`, Icon: Percent, accent: 'text-orange-600 bg-orange-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Coupon Management</h1>
        <p className="text-sm text-slate-600 mt-1">
          Centralized oversight of all claimed coupons, redemption records, and revocations across all merchants.
        </p>
      </div>

      {toast && (
        <div className="rounded-xl px-4 py-3 text-sm bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast.text}</span>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map(({ label, value, Icon, accent }) => (
          <div key={label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-500 leading-tight">{label}</span>
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2.5">
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* Table Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Sub-view tabs */}
        <div className="border-b border-slate-200 px-4 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {subTabs.map((t) => {
              const active = subView === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onSubViewChange(t.id);
                    setStatusFilter('all');
                  }}
                  className={`px-3.5 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                    active
                      ? 'border-orange-600 text-orange-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{t.label}</span>
                  <span className="font-mono text-[11px] opacity-70">{t.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-3 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, ID, customer..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={merchantFilter}
              onChange={(e) => setMerchantFilter(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="all">All Merchants</option>
              {merchants.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="all">All Campaigns</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.campaignItem.title}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | CouponStatus)}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="all">All Statuses</option>
              <option value="active">Available</option>
              <option value="redeemed">Redeemed</option>
              <option value="expired">Expired</option>
              <option value="revoked">Revoked</option>
            </select>
          </div>
          <div className="md:col-span-3 flex items-center gap-1.5">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="Generated From"
              className="w-full px-2 py-2 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg"
            />
            <span className="text-slate-400 text-xs">–</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="Generated To"
              className="w-full px-2 py-2 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        {/* 11-column Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-500 whitespace-nowrap">
                <th className="py-3 px-4">Coupon Code</th>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Merchant Name</th>
                <th className="py-3 px-4">Campaign Name</th>
                <th className="py-3 px-4">Reward Type</th>
                <th className="py-3 px-4">Customer Payment</th>
                <th className="py-3 px-4">Generated Date</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4">Redemption Date</th>
                <th className="py-3 px-4">Coupon Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-sm text-slate-500">
                    No coupons match your current filters.
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((cp) => {
                  const computed = getCouponComputedStatus(cp);
                  const badge = getStatusBadge(computed);
                  const exp = getCouponEffectiveExpiry(cp);
                  const canRevoke = computed === 'active' || computed === 'expired';
                  return (
                    <tr key={cp.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectCoupon(cp.id)}
                          className="hover:text-orange-600"
                        >
                          {cp.code}
                        </button>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {cp.userName}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {cp.merchantName}
                      </td>
                      <td className="py-3 px-4 text-slate-700 max-w-[240px]">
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
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                        {cp.rewardType === 'Free' ? 'Free' : `${cp.discountPercent}% OFF`}
                        <span className="text-slate-400"> · {cp.rewardSource === 'Rank Reward' ? 'Rank' : 'Draw'}</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className={`font-mono font-bold tabular-nums ${cp.rewardType === 'Discount' ? 'text-orange-700' : 'text-emerald-700'}`}>
                          ${cp.finalPayment.toFixed(2)}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {cp.rewardType === 'Free'
                            ? `Free ($${cp.originalPrice.toFixed(2)})`
                            : `Orig $${cp.originalPrice.toFixed(2)} · -${cp.discountPercent}%`}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {new Date(cp.issuedAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {exp.toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {cp.redeemedAt ? new Date(cp.redeemedAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-full border ${badge.className}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSelectCoupon(cp.id)}
                            title="View detail & audit log"
                            className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-md"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canRevoke && (
                            <button
                              type="button"
                              onClick={() => {
                                setRevokeTarget(cp);
                                setRevokeReason('');
                                setRevokeError(null);
                              }}
                              title="Revoke coupon"
                              className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-md"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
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

      {/* Revoke Modal */}
      {revokeTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <span>Revoke Coupon {revokeTarget.code}</span>
            </div>
            <p className="text-xs text-slate-600">
              Revoked coupons cannot be redeemed by merchants. Please enter a required reason for the audit log.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Revocation Reason <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={revokeReason}
                onChange={(e) => {
                  setRevokeReason(e.target.value);
                  setRevokeError(null);
                }}
                placeholder="e.g., Duplicate issue, policy violation, or campaign cancelled..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500/25"
              />
              {revokeError && <p className="text-[11px] text-rose-600 mt-1">{revokeError}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRevoke}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Confirm Revoke
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
