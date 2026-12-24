import React, { useState } from 'react';
import {
  ChevronRight,
  Gift,
  CheckCircle2,
  Ban,
  Clock,
  Sparkles,
  Trophy,
  Dice5,
  Ticket,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Coupon, CouponStatus } from '../../types/topgo';
import { QrSvg } from '../shared/QrSvg';

interface UserMyRewardsProps {
  onOpenCoupon: (couponId: string) => void;
}

type CouponTab = 'available' | 'redeemed' | 'expired';

const getStatusBadge = (status: CouponStatus) => {
  switch (status) {
    case 'active':
      return {
        label: 'Available',
        className: 'bg-orange-50 text-orange-700 border-orange-200',
        Icon: Ticket,
      };
    case 'redeemed':
      return {
        label: 'Redeemed',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Icon: CheckCircle2,
      };
    case 'revoked':
      return {
        label: 'Revoked',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
        Icon: Ban,
      };
    default:
      return {
        label: 'Expired',
        className: 'bg-rose-50 text-rose-700 border-rose-200',
        Icon: Clock,
      };
  }
};

export const UserMyRewards: React.FC<UserMyRewardsProps> = ({ onOpenCoupon }) => {
  const {
    user,
    coupons,
    claimableRewards,
    rewardSettings,
    claimReward,
    getCouponComputedStatus,
    getCouponEffectiveExpiry,
  } = useTopGo();

  const [tab, setTab] = useState<CouponTab>('available');
  const [recentlyClaimed, setRecentlyClaimed] = useState<Coupon | null>(null);
  const [claimMessage, setClaimMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const myUnclaimed = claimableRewards.filter((r) => r.userId === user.id && !r.claimed);
  const myCoupons = coupons.filter((c) => c.userId === user.id);

  const availableCoupons = myCoupons.filter((c) => getCouponComputedStatus(c) === 'active');
  const redeemedCoupons = myCoupons.filter((c) => getCouponComputedStatus(c) === 'redeemed');
  const expiredOnlyCoupons = myCoupons.filter((c) => getCouponComputedStatus(c) === 'expired');
  const revokedCoupons = myCoupons.filter((c) => getCouponComputedStatus(c) === 'revoked');

  const handleClaim = (rewardId: string) => {
    const res = claimReward(rewardId);
    setClaimMessage({ ok: res.ok, text: res.message });
    if (res.ok && res.coupon) {
      setRecentlyClaimed(res.coupon);
      setTab('available');
    }
  };

  const renderCouponCard = (cp: Coupon) => {
    const status = getCouponComputedStatus(cp);
    const exp = getCouponEffectiveExpiry(cp);
    const badge = getStatusBadge(status);
    const StatusIcon = badge.Icon;
    const isUsable = status === 'active';
    const qrPayload = `TOPGO|${cp.id}|${cp.code}`;
    const valueLabel =
      cp.rewardType === 'Free' ? 'Free Reward' : `${cp.discountPercent}% OFF`;

    return (
      <button
        key={cp.id}
        type="button"
        onClick={() => onOpenCoupon(cp.id)}
        className={`w-full text-left bg-white border rounded-2xl p-3.5 transition-colors ${
          isUsable
            ? 'border-slate-200 hover:border-orange-300'
            : 'border-slate-200 opacity-90 hover:border-slate-300'
        }`}
      >
        <div className="flex items-start gap-3">
          {/* Compact Coupon QR Code */}
          <div className={`shrink-0 ${isUsable ? '' : 'opacity-40 grayscale'}`}>
            <QrSvg value={qrPayload} size={64} className="p-1 rounded-lg border-slate-200" />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            {/* Top row: Shop Name + Status */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-orange-600 truncate">
                {cp.merchantName}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-full border shrink-0 ${badge.className}`}
              >
                <StatusIcon className="w-3 h-3" />
                <span>{badge.label}</span>
              </span>
            </div>

            {/* Coupon Name & Campaign Name */}
            <div className="text-sm font-bold text-slate-900 leading-snug line-clamp-1">
              {cp.prizeTitle}
            </div>
            <div className="text-[11px] text-slate-500 truncate">{cp.campaignTitle}</div>

            {/* Reward Type & Value */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5 text-[11px]">
              <span className="font-semibold text-slate-800">{valueLabel}</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500">{cp.rewardSource}</span>
            </div>
          </div>

          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 self-center" />
        </div>

        {/* Bottom metadata strip: Coupon Code, Coupon ID, Expiry Date */}
        <div className="mt-3 pt-2.5 border-t border-dashed border-slate-200 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] font-mono text-slate-600">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-slate-900">{cp.code}</span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500 truncate">ID: {cp.id}</span>
          </div>
          <span className="text-slate-500 shrink-0">
            {status === 'redeemed' && cp.redeemedAt
              ? `Used ${new Date(cp.redeemedAt).toLocaleDateString()}`
              : `Exp ${exp.toLocaleDateString()}`}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div>
        <h1 className="text-lg font-bold text-slate-900">My Coupons</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Claim won rewards and show your QR code at participating stores. Valid for{' '}
          {rewardSettings.globalCouponValidityDays} days after claim.
        </p>
      </div>

      {/* Recently Claimed Confirmation Card */}
      {recentlyClaimed && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 space-y-2">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-emerald-900">
                Reward Claimed Successfully!
              </div>
              <div className="text-[11px] text-emerald-800 mt-0.5">
                {recentlyClaimed.prizeTitle} · Code{' '}
                <span className="font-mono font-bold">{recentlyClaimed.code}</span>
              </div>
              <div className="text-[10px] font-mono text-emerald-700 mt-0.5">
                Coupon ID: {recentlyClaimed.id}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenCoupon(recentlyClaimed.id)}
              className="flex-1 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
            >
              View QR Code
            </button>
            <button
              type="button"
              onClick={() => setRecentlyClaimed(null)}
              className="px-3 py-2 text-xs font-semibold text-emerald-800 bg-white border border-emerald-200 rounded-xl"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {claimMessage && !claimMessage.ok && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-3.5 py-2.5 text-xs">
          {claimMessage.text}
        </div>
      )}

      {/* Unclaimed Won Rewards Notifications */}
      {myUnclaimed.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-orange-700">
            <Sparkles className="w-3.5 h-3.5" />
            <span>You Won! Claim Your Reward ({myUnclaimed.length})</span>
          </div>

          {myUnclaimed.map((rw) => {
            const isRank = rw.rewardSource === 'Rank Reward';
            const SourceIcon = isRank ? Trophy : Dice5;
            const valueLabel =
              rw.rewardType === 'Free' ? 'Free Reward' : `${rw.discountPercent}% OFF`;

            return (
              <div
                key={rw.id}
                className="bg-gradient-to-br from-orange-50 to-amber-50/70 border border-orange-200 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={rw.rewardImageUrl}
                    alt={rw.prizeTitle}
                    className="w-14 h-14 rounded-xl object-cover border border-orange-200/80 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-700">
                      <SourceIcon className="w-3 h-3" />
                      <span>
                        {rw.rewardSource}
                        {rw.rankAchieved ? ` · Rank #${rw.rankAchieved}` : ''}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 leading-snug">
                      {rw.prizeTitle}
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      {rw.merchantName} · {rw.campaignTitle}
                    </div>
                    <div className="text-[11px] font-semibold text-orange-800 pt-0.5">
                      {valueLabel} · Value ${rw.originalPrice.toFixed(2)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleClaim(rw.id)}
                  className="w-full min-h-[42px] py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                >
                  <Gift className="w-4 h-4" />
                  <span>Claim Reward</span>
                </button>
                <div className="text-[10px] text-center text-orange-800/80">
                  Generates a unique Coupon Code, Coupon ID & QR Code. Each reward can be claimed once.
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tabs: Available | Redeemed | Expired */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
        {(
          [
            { id: 'available', label: 'Available', count: availableCoupons.length },
            { id: 'redeemed', label: 'Redeemed', count: redeemedCoupons.length },
            {
              id: 'expired',
              label: 'Expired',
              count: expiredOnlyCoupons.length + revokedCoupons.length,
            },
          ] as { id: CouponTab; label: string; count: number }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex-1 min-h-[38px] text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1 ${
              tab === t.id ? 'bg-white text-orange-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`text-[10px] font-mono ${
                tab === t.id ? 'text-orange-600' : 'text-slate-400'
              }`}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'available' && (
        <div className="space-y-3">
          {availableCoupons.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
              No available coupons right now. Claim a won reward above or join a campaign!
            </div>
          ) : (
            availableCoupons.map(renderCouponCard)
          )}
        </div>
      )}

      {tab === 'redeemed' && (
        <div className="space-y-3">
          {redeemedCoupons.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
              No redeemed coupons yet.
            </div>
          ) : (
            redeemedCoupons.map(renderCouponCard)
          )}
        </div>
      )}

      {tab === 'expired' && (
        <div className="space-y-4">
          {expiredOnlyCoupons.length === 0 && revokedCoupons.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
              No expired or revoked coupons.
            </div>
          ) : (
            <>
              {expiredOnlyCoupons.length > 0 && (
                <div className="space-y-3">{expiredOnlyCoupons.map(renderCouponCard)}</div>
              )}

              {revokedCoupons.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <Ban className="w-3.5 h-3.5" />
                    <span>Revoked by Platform ({revokedCoupons.length})</span>
                  </div>
                  <div className="space-y-3">{revokedCoupons.map(renderCouponCard)}</div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
