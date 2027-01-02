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
  Trophy,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, CampaignActivityType, Coupon, CouponStatus } from '../../types/topgo';
import { MediaFallback } from '../shared/MediaFallback';
import { RewardSettingsView } from './RewardSettingsView';

export type PlatformCouponSubView = 'all' | 'active' | 'redeemed' | 'expired' | 'revoked' | 'policy';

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

const getDetailStatusBadge = (status: CouponStatus) => {
  switch (status) {
    case 'active':
      return {
        label: 'Available',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Icon: CheckCircle2,
      };
    case 'redeemed':
      return {
        label: 'Redeemed',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Icon: FileCheck2,
      };
    case 'revoked':
      return {
        label: 'Revoked',
        className: 'bg-rose-50 text-rose-700 border-rose-200',
        Icon: Ban,
      };
    default:
      return {
        label: 'Expired',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
        Icon: Clock,
      };
  }
};

const getCampaignActivityType = (campaign?: Campaign): CampaignActivityType =>
  campaign?.activityType === 'points_redemption' ? 'points_redemption' : 'rank';

const formatDateTime = (iso: string | Date) => {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDateOnly = (value: string | Date) => {
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const CouponActivityTypeBadge: React.FC<{ type: CampaignActivityType }> = ({ type }) => {
  if (type === 'points_redemption') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md border bg-emerald-50 text-emerald-700 border-emerald-200 whitespace-nowrap">
        <Gift className="w-3.5 h-3.5 shrink-0" />
        <span>Points Redemption Campaign</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md border bg-orange-50 text-orange-700 border-orange-200 whitespace-nowrap">
      <Trophy className="w-3.5 h-3.5 shrink-0" />
      <span>Rank Campaign</span>
    </span>
  );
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
    getCampaignLeaderboard,
    getCouponComputedStatus,
    getCouponEffectiveExpiry,
    revokeCoupon,
  } = useTopGo();

  const [search, setSearch] = useState('');
  const [merchantFilter, setMerchantFilter] = useState('all');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'Rank Reward' | 'Random Draw'>('all');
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
      if (subView !== 'all' && subView !== 'policy' && computed !== subView) return false;
      if (sourceFilter !== 'all' && cp.rewardSource !== sourceFilter) return false;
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
    sourceFilter,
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

  const getCouponPointsUsed = (cp: Coupon): number | null => {
    const matchedCampaign = campaigns.find((c) => c.id === cp.campaignId);
    if (matchedCampaign?.activityType === 'points_redemption') {
      const recMatch = matchedCampaign.pointsRedemption?.redemptionRecords?.find(
        (r) => r.userId === cp.userId || r.couponCode === cp.code
      );
      if (recMatch) return recMatch.pointsUsed;
      return matchedCampaign.pointsRedemption?.requiredPoints ?? null;
    }

    const drawMatch = matchedCampaign?.randomDraw.drawResults?.find(
      (r) => r.userId === cp.userId || (r.couponCode && r.couponCode === cp.code)
    );
    if (drawMatch && typeof drawMatch.score === 'number') return drawMatch.score;

    const lb = getCampaignLeaderboard(cp.campaignId);
    const lbMatch = lb.find(
      (e) =>
        e.userId === cp.userId ||
        (cp.customerHandle && e.userHandle.toLowerCase() === cp.customerHandle.toLowerCase()) ||
        e.userName.toLowerCase() === cp.userName.toLowerCase()
    );
    return lbMatch ? lbMatch.score : null;
  };

  // COUPON POLICY VIEW (merged from Reward Management -> Reward Policy)
  if (subView === 'policy') {
    return <RewardSettingsView />;
  }

  // COUPON DETAIL VIEW
  if (selectedCoupon) {
    const status = getCouponComputedStatus(selectedCoupon);
    const detailBadge = getDetailStatusBadge(status);
    const StatusIcon = detailBadge.Icon;
    const expiry = getCouponEffectiveExpiry(selectedCoupon);
    const merchant = merchants.find((m) => m.id === selectedCoupon.merchantId);
    const campaign = campaigns.find((c) => c.id === selectedCoupon.campaignId);
    const activityType = getCampaignActivityType(campaign);
    const isPointsRedemption = activityType === 'points_redemption';
    const pointsUsed = getCouponPointsUsed(selectedCoupon);
    const canRevoke = status === 'active' || status === 'expired';
    const effectiveRewardSource = isPointsRedemption
      ? 'Points Redemption'
      : selectedCoupon.rewardSource;
    const requiredPoints = campaign?.pointsRedemption?.requiredPoints;

    // Combined Coupon Activity vertical timeline (completed events only, chronological)
    const activityTimeline: {
      id: string;
      eventName: string;
      time: string;
      actor: string;
      description: string;
      dotClass: string;
      iconClass: string;
      Icon: React.ElementType;
    }[] = [
      {
        id: 'generated',
        eventName: 'Coupon Generated',
        time: selectedCoupon.issuedAt,
        actor: 'TopGo System',
        description: isPointsRedemption
          ? `Unique coupon ${selectedCoupon.code} issued from Points Redemption Campaign.`
          : `Unique coupon ${selectedCoupon.code} issued via ${selectedCoupon.rewardSource}${
              selectedCoupon.rankAchieved ? ` (Rank #${selectedCoupon.rankAchieved})` : ''
            }.`,
        dotClass: 'bg-orange-50 border-orange-200',
        iconClass: 'text-orange-600',
        Icon: Ticket,
      },
      {
        id: 'claimed',
        eventName: 'Coupon Claimed',
        time: selectedCoupon.issuedAt,
        actor: `${selectedCoupon.userName} (${selectedCoupon.userId.toUpperCase()})`,
        description: `Reward claimed into customer wallet for ${selectedCoupon.prizeTitle}.`,
        dotClass: 'bg-emerald-50 border-emerald-200',
        iconClass: 'text-emerald-600',
        Icon: Gift,
      },
    ];

    if (selectedCoupon.redeemedAt) {
      const paymentSummary =
        selectedCoupon.rewardType === 'Free'
          ? 'Free reward ($0.00 collected).'
          : `$${selectedCoupon.finalPayment.toFixed(2)} collected after ${selectedCoupon.discountPercent}% discount.`;
      activityTimeline.push({
        id: 'redeemed',
        eventName: 'Coupon Redeemed',
        time: selectedCoupon.redeemedAt,
        actor: selectedCoupon.redeemedBy || 'Authorized Merchant Staff',
        description: `Verified and redeemed at ${selectedCoupon.redeemedByMerchant || selectedCoupon.merchantName}. ${paymentSummary}`,
        dotClass: 'bg-emerald-50 border-emerald-200',
        iconClass: 'text-emerald-700',
        Icon: CheckCircle2,
      });
    }

    if (status === 'expired') {
      activityTimeline.push({
        id: 'expired',
        eventName: 'Coupon Expired',
        time: expiry.toISOString(),
        actor: 'System Policy Engine',
        description: `Passed the ${rewardSettings.globalCouponValidityDays}-day global coupon validity period without redemption.`,
        dotClass: 'bg-slate-100 border-slate-300',
        iconClass: 'text-slate-600',
        Icon: Clock,
      });
    }

    if (selectedCoupon.status === 'revoked') {
      activityTimeline.push({
        id: 'revoked',
        eventName: 'Coupon Revoked',
        time: selectedCoupon.revokedAt || selectedCoupon.issuedAt,
        actor: selectedCoupon.revokedBy || 'Sreynich Lim (Super Admin)',
        description: selectedCoupon.revokeReason || 'Revoked by Platform Admin and locked from reuse.',
        dotClass: 'bg-rose-50 border-rose-200',
        iconClass: 'text-rose-600',
        Icon: Ban,
      });
    }

    return (
      <div className="space-y-5">
        {/* Utility Back & Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => onSelectCoupon(null)}
            className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-orange-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Coupons</span>
          </button>
          <span className="text-slate-400">
            Platform CMS / Coupon Management / <span className="text-slate-600 font-medium">Detail</span>
          </span>
        </div>

        {/* 1. COUPON HEADER */}
        <header className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold font-mono tracking-tight text-slate-900">
                  {selectedCoupon.code}
                </h1>
                <CouponActivityTypeBadge type={activityType} />
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${detailBadge.className}`}
                >
                  <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{detailBadge.label}</span>
                </span>
              </div>
              <p className="text-sm font-medium text-slate-600">
                {selectedCoupon.prizeTitle}
              </p>
            </div>

            {canRevoke && (
              <button
                type="button"
                onClick={() => {
                  setRevokeTarget(selectedCoupon);
                  setRevokeReason('');
                  setRevokeError(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors shrink-0"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Revoke Coupon</span>
              </button>
            )}
          </div>
        </header>

        {toast && (
          <div className="rounded-xl px-4 py-3 text-sm bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toast.text}</span>
          </div>
        )}

        {/* Revoked Notice */}
        {selectedCoupon.status === 'revoked' && (
          <div className="bg-rose-50/70 border border-rose-200 rounded-2xl px-5 py-3.5 text-xs text-rose-900 flex items-start gap-3">
            <Ban className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">
                Revoked by {selectedCoupon.revokedBy || 'Platform Admin'}
                {selectedCoupon.revokedAt ? ` · ${formatDateTime(selectedCoupon.revokedAt)}` : ''}
              </div>
              <div className="text-rose-800 mt-0.5">
                Reason: {selectedCoupon.revokeReason || 'No reason recorded.'}
              </div>
            </div>
          </div>
        )}

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Left Column (Main Details & Histories) */}
          <div className="lg:col-span-2 space-y-5">
            {/* 2. COUPON INFORMATION */}
            <section className="bg-white border border-slate-200 rounded-2xl">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
                <Ticket className="w-4 h-4 text-orange-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Coupon Information
                </h2>
              </div>
              <div className="p-5 space-y-5">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-xs">
                  <div>
                    <dt className="text-slate-500">Coupon ID</dt>
                    <dd className="font-mono font-semibold text-slate-900 mt-1">
                      {selectedCoupon.id}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Coupon Code</dt>
                    <dd className="font-mono font-bold text-slate-900 mt-1">
                      {selectedCoupon.code}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Reward Type</dt>
                    <dd className="font-semibold text-slate-900 mt-1">
                      {selectedCoupon.rewardType === 'Free' ? 'Free Reward' : 'Percentage Discount'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Reward Value</dt>
                    <dd className="font-mono font-semibold text-orange-700 mt-1">
                      {selectedCoupon.rewardType === 'Free'
                        ? `100% Free ($${selectedCoupon.originalPrice.toFixed(2)})`
                        : `${selectedCoupon.discountPercent}% OFF (-$${selectedCoupon.discountAmount.toFixed(2)})`}
                    </dd>
                  </div>
                  {pointsUsed !== null && (
                    <div>
                      <dt className="text-slate-500">Points Used</dt>
                      <dd className="font-mono font-semibold tabular-nums text-orange-600 mt-1">
                        {pointsUsed.toLocaleString()} pts
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-slate-500">Coupon Status</dt>
                    <dd className="mt-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-full border ${detailBadge.className}`}
                      >
                        {detailBadge.label}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Generated Date</dt>
                    <dd className="font-mono text-slate-800 mt-1">
                      {formatDateTime(selectedCoupon.issuedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Expiry Date</dt>
                    <dd className="font-mono text-slate-800 mt-1">
                      {formatDateOnly(expiry)}
                      <span className="font-sans text-slate-400 ml-1.5">
                        ({rewardSettings.globalCouponValidityDays}-day policy)
                      </span>
                    </dd>
                  </div>
                  {selectedCoupon.redeemedAt && (
                    <div>
                      <dt className="text-slate-500">Redemption Date</dt>
                      <dd className="font-mono font-medium text-emerald-700 mt-1">
                        {formatDateTime(selectedCoupon.redeemedAt)}
                      </dd>
                    </div>
                  )}
                </dl>

                {/* Subtle Payment Summary Strip */}
                <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                    <div className="text-[11px] text-slate-500">Original Price</div>
                    <div className="text-sm font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                      ${selectedCoupon.originalPrice.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                    <div className="text-[11px] text-slate-500">Discount</div>
                    <div className="text-sm font-mono font-bold tabular-nums text-orange-700 mt-0.5">
                      {selectedCoupon.rewardType === 'Free'
                        ? `-$${selectedCoupon.originalPrice.toFixed(2)}`
                        : `-$${selectedCoupon.discountAmount.toFixed(2)}`}
                    </div>
                  </div>
                  <div
                    className={`rounded-xl px-3.5 py-2.5 ${
                      selectedCoupon.rewardType === 'Discount'
                        ? 'bg-orange-50'
                        : 'bg-emerald-50'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-medium ${
                        selectedCoupon.rewardType === 'Discount'
                          ? 'text-orange-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {status === 'redeemed' ? 'Customer Paid' : 'Customer to Pay'}
                    </div>
                    <div
                      className={`text-sm font-mono font-bold tabular-nums mt-0.5 ${
                        selectedCoupon.rewardType === 'Discount'
                          ? 'text-orange-900'
                          : 'text-emerald-900'
                      }`}
                    >
                      ${selectedCoupon.finalPayment.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. CAMPAIGN INFORMATION */}
            <section className="bg-white border border-slate-200 rounded-2xl">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-orange-600 shrink-0" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Campaign Information
                  </h2>
                </div>
                <CouponActivityTypeBadge type={activityType} />
              </div>

              <div className="p-5">
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <MediaFallback
                    src={getCouponImageUrl(selectedCoupon)}
                    alt={selectedCoupon.campaignTitle}
                    className="w-full sm:w-28 h-24 rounded-xl object-cover bg-slate-100 shrink-0"
                    fallbackLabel={selectedCoupon.campaignTitle}
                  />
                  <div className="flex-1 min-w-0 w-full space-y-4">
                    <div>
                      <div className="text-[11px] text-slate-500">Campaign Name</div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                        {selectedCoupon.campaignTitle}
                      </div>
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
                      <div>
                        <dt className="text-slate-500">Campaign ID</dt>
                        <dd className="font-mono font-medium text-slate-800 mt-0.5">
                          {selectedCoupon.campaignId}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Reward Source</dt>
                        <dd className="font-medium text-slate-800 mt-0.5">
                          {effectiveRewardSource}
                        </dd>
                      </div>

                      {/* Strict conditional fields based on actual Campaign Activity Type */}
                      {isPointsRedemption ? (
                        requiredPoints !== undefined && (
                          <div>
                            <dt className="text-slate-500">Required Points</dt>
                            <dd className="font-mono font-semibold tabular-nums text-emerald-700 mt-0.5">
                              {requiredPoints.toLocaleString()} pts
                            </dd>
                          </div>
                        )
                      ) : (
                        selectedCoupon.rankAchieved !== undefined && (
                          <div>
                            <dt className="text-slate-500">Rank Reward Tier</dt>
                            <dd className="font-mono font-semibold text-orange-700 mt-0.5">
                              Rank #{selectedCoupon.rankAchieved}
                            </dd>
                          </div>
                        )
                      )}

                      {campaign?.campaignItem.startDate && (
                        <div>
                          <dt className="text-slate-500">Campaign Start Date</dt>
                          <dd className="font-mono text-slate-800 mt-0.5">
                            {formatDateOnly(campaign.campaignItem.startDate)}
                          </dd>
                        </div>
                      )}
                      {campaign?.campaignItem.endDate && (
                        <div>
                          <dt className="text-slate-500">Campaign End Date</dt>
                          <dd className="font-mono text-slate-800 mt-0.5">
                            {formatDateOnly(campaign.campaignItem.endDate)}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                </div>
              </div>
            </section>

            {/* 6. COUPON ACTIVITY (Unified vertical timeline) */}
            <section className="bg-white border border-slate-200 rounded-2xl">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-orange-600 shrink-0" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Coupon Activity
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-slate-400">
                  {activityTimeline.length} completed event{activityTimeline.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="p-5">
                <ol className="space-y-0">
                  {activityTimeline.map((evt, idx) => {
                    const EventIcon = evt.Icon;
                    const isLast = idx === activityTimeline.length - 1;
                    return (
                      <li key={evt.id} className="flex gap-3.5">
                        <div className="flex flex-col items-center">
                          <span
                            className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${evt.dotClass}`}
                          >
                            <EventIcon className={`w-3.5 h-3.5 ${evt.iconClass}`} />
                          </span>
                          {!isLast && <span className="w-px flex-1 bg-slate-200 my-1.5" />}
                        </div>
                        <div className={`flex-1 min-w-0 ${isLast ? 'pb-0' : 'pb-5'}`}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {evt.eventName}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                              {formatDateTime(evt.time)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            {evt.description}
                          </p>
                          <div className="text-[11px] text-slate-400 mt-1">
                            Actor: <span className="text-slate-600 font-medium">{evt.actor}</span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </section>
          </div>

          {/* Right Column (Customer & Merchant Cards) */}
          <div className="space-y-5">
            {/* 4. CUSTOMER INFORMATION */}
            <section className="bg-white border border-slate-200 rounded-2xl">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
                <User className="w-4 h-4 text-orange-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Customer Information
                </h2>
              </div>
              <div className="p-5 space-y-4 text-xs">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-orange-50 text-orange-700 font-bold text-xs flex items-center justify-center shrink-0">
                    {getInitials(selectedCoupon.userName)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {selectedCoupon.userName}
                    </div>
                  </div>
                </div>

                <dl className="space-y-2.5 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Customer ID</dt>
                    <dd className="font-mono font-medium text-slate-800">
                      {selectedCoupon.userId.toUpperCase()}
                    </dd>
                  </div>
                  {selectedCoupon.customerHandle && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-slate-500">Handle</dt>
                      <dd className="font-mono text-slate-800">
                        {selectedCoupon.customerHandle}
                      </dd>
                    </div>
                  )}
                  {selectedCoupon.customerEmail && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="inline-flex items-center gap-1.5 text-slate-500 shrink-0">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>Email</span>
                      </dt>
                      <dd className="text-slate-800 truncate">{selectedCoupon.customerEmail}</dd>
                    </div>
                  )}
                  {selectedCoupon.customerPhone && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="inline-flex items-center gap-1.5 text-slate-500 shrink-0">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>Phone</span>
                      </dt>
                      <dd className="font-mono text-slate-800 whitespace-nowrap">
                        {selectedCoupon.customerPhone}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </section>

            {/* 5. MERCHANT INFORMATION */}
            <section className="bg-white border border-slate-200 rounded-2xl">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
                <Store className="w-4 h-4 text-orange-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Merchant Information
                </h2>
              </div>
              <div className="p-5 space-y-4 text-xs">
                <div className="flex items-center gap-3">
                  <MediaFallback
                    src={merchant?.avatarUrl || ''}
                    alt={selectedCoupon.merchantName}
                    className="w-11 h-11 rounded-xl object-cover bg-slate-100 shrink-0"
                    fallbackLabel={selectedCoupon.merchantName}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {selectedCoupon.merchantName}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {merchant?.category || 'Partner Merchant'}
                    </div>
                  </div>
                </div>

                <dl className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <dt className="text-[11px] text-slate-400">Address</dt>
                      <dd className="text-slate-800 leading-relaxed mt-0.5">
                        {selectedCoupon.merchantAddress}
                      </dd>
                    </div>
                  </div>
                  {merchant?.phone && (
                    <div className="flex items-start gap-2.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <dt className="text-[11px] text-slate-400">Phone</dt>
                        <dd className="font-mono text-slate-800 mt-0.5">{merchant.phone}</dd>
                      </div>
                    </div>
                  )}
                </dl>
              </div>
            </section>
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
              placeholder="Search code, customer, merchant..."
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
              aria-label="Filter by reward source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as 'all' | 'Rank Reward' | 'Random Draw')}
              className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="all">All Sources</option>
              <option value="Rank Reward">Rank Reward</option>
              <option value="Random Draw">Random Draw</option>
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
                <th className="py-3 px-4">Campaign Name</th>
                <th className="py-3 px-4">Reward Type</th>
                <th className="py-3 px-4">Customer Payment</th>
                <th className="py-3 px-4">Points</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4">Coupon Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-sm text-slate-500">
                    No coupons match your current filters.
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((cp) => {
                  const computed = getCouponComputedStatus(cp);
                  const badge = getStatusBadge(computed);
                  const exp = getCouponEffectiveExpiry(cp);
                  const pointsUsed = getCouponPointsUsed(cp);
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
                      <td className="py-3 px-4 text-slate-700 min-w-[260px] max-w-[360px]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MediaFallback
                            src={getCouponImageUrl(cp)}
                            alt={cp.campaignTitle}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                            fallbackLabel={cp.campaignTitle}
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 leading-snug">
                              {cp.campaignTitle}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {cp.merchantName}
                            </div>
                          </div>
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
                      <td className="py-3 px-4 font-mono font-semibold tabular-nums text-orange-600 whitespace-nowrap">
                        {pointsUsed !== null ? `${pointsUsed.toLocaleString()} pts` : '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {exp.toLocaleDateString()}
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
