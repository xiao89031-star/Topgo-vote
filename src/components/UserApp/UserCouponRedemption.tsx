import React, { useState } from 'react';
import {
  MapPin,
  Clock,
  CheckCircle2,
  Store,
  Copy,
  Check,
  Ban,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { QrSvg } from '../shared/QrSvg';

interface UserCouponRedemptionProps {
  couponId: string;
}

export const UserCouponRedemption: React.FC<UserCouponRedemptionProps> = ({ couponId }) => {
  const {
    coupons,
    merchants,
    campaigns,
    rewardSettings,
    getCouponComputedStatus,
    getCouponEffectiveExpiry,
    redeemCouponByCode,
    setActiveMerchantId,
    setActiveSystem,
  } = useTopGo();

  const [copied, setCopied] = useState(false);
  const [confirmSimulate, setConfirmSimulate] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const coupon = coupons.find((c) => c.id === couponId);
  if (!coupon) {
    return (
      <div className="p-8 text-center text-xs text-slate-500">Coupon not found.</div>
    );
  }

  const merchant = merchants.find((m) => m.id === coupon.merchantId);
  const campaign = campaigns.find((c) => c.id === coupon.campaignId);
  const status = getCouponComputedStatus(coupon);
  const expiryDate = getCouponEffectiveExpiry(coupon);
  const qrPayload = `TOPGO|${coupon.id}|${coupon.code}`;

  const statusMeta = {
    active: { label: 'Available', className: 'bg-orange-50 text-orange-700 border-orange-200' },
    redeemed: { label: 'Redeemed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    expired: { label: 'Expired', className: 'bg-rose-50 text-rose-700 border-rose-200' },
    revoked: { label: 'Revoked', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  }[status];

  const handleCopyCode = () => {
    try {
      navigator.clipboard?.writeText(coupon.code);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulateRedeem = () => {
    const res = redeemCouponByCode(coupon.code, coupon.merchantId);
    setActionFeedback({ ok: res.ok, text: res.message });
    setConfirmSimulate(false);
  };

  const openStoreRedemptionDesk = () => {
    setActiveMerchantId(coupon.merchantId);
    setActiveSystem('merchant_console');
  };

  const rewardSummary =
    coupon.rewardType === 'Free'
      ? `Free Reward (Worth $${coupon.originalPrice.toFixed(2)})`
      : `${coupon.discountPercent}% OFF · Pay $${coupon.finalPayment.toFixed(2)} instead of $${coupon.originalPrice.toFixed(2)}`;

  const pickupInstructions =
    merchant?.pickupInstructions ||
    campaign?.shopDetails.pickupInstructions ||
    'Present this coupon screen to store staff before placing your order.';

  return (
    <div className="space-y-4 pb-8">
      {/* Main Ticket Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {/* Top Shop Logo & Name Header */}
        <div className="bg-gradient-to-r from-orange-600 to-orange-500 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white p-0.5 shrink-0 overflow-hidden">
              {merchant?.avatarUrl ? (
                <img
                  src={merchant.avatarUrl}
                  alt={coupon.merchantName}
                  className="w-full h-full object-cover rounded-[10px]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-orange-50 text-orange-600 rounded-[10px]">
                  <Store className="w-5 h-5" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-orange-100 font-medium">Partner Merchant</div>
              <div className="text-sm font-bold truncate">{coupon.merchantName}</div>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 text-[10px] font-bold rounded-full border shrink-0 ${statusMeta.className}`}
          >
            {statusMeta.label}
          </span>
        </div>

        {/* Reward Details & QR */}
        <div className="p-5 text-center space-y-4">
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-slate-900 leading-snug">
              {coupon.prizeTitle}
            </h1>
            <div className="text-xs font-semibold text-orange-700">{rewardSummary}</div>
            <div className="text-[11px] text-slate-500">
              {coupon.rewardSource}
              {coupon.rankAchieved ? ` · Rank #${coupon.rankAchieved}` : ''} · {coupon.campaignTitle}
            </div>
          </div>

          {/* Large Easy-to-Scan QR Code */}
          <div className="flex flex-col items-center gap-2">
            <div
              className={`p-2 bg-white rounded-2xl border-2 ${
                status === 'active' ? 'border-orange-200' : 'border-slate-200 opacity-40 grayscale'
              }`}
            >
              <QrSvg value={qrPayload} size={200} className="border-0 p-1" />
            </div>
            <p className="text-xs font-medium text-slate-700 max-w-[260px]">
              Show this QR Code or Coupon Code to the merchant to redeem your reward.
            </p>
          </div>

          {/* Prominent Coupon Code + Copy */}
          <div className="p-3.5 bg-orange-50/60 border border-orange-200 rounded-xl space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-orange-700">
              Coupon Code
            </div>
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl font-mono font-extrabold tracking-widest text-slate-900">
                {coupon.code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="p-1.5 rounded-lg bg-white border border-orange-200 text-orange-700 hover:bg-orange-100 transition-colors"
                aria-label="Copy coupon code"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Payment Breakdown for Discount Coupons */}
          {coupon.rewardType === 'Discount' && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono tabular-nums space-y-1 text-left">
              <div className="flex justify-between text-slate-600">
                <span>Original Price</span>
                <span>${coupon.originalPrice.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-orange-700">
                <span>Discount ({coupon.discountPercent}% OFF)</span>
                <span>-${coupon.discountAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-baseline pt-1.5 border-t border-slate-200">
                <span className="font-sans font-bold text-slate-900">
                  {status === 'redeemed' ? 'Amount Paid' : 'Pay at Store'}
                </span>
                <span className="text-base font-extrabold text-orange-700">
                  ${coupon.finalPayment.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* Redemption Confirmation Banner */}
          {status === 'redeemed' && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-left space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Coupon Redeemed</span>
              </div>
              <div className="text-xs text-emerald-800 space-y-0.5 pl-6">
                <div>
                  Merchant: <span className="font-semibold">{coupon.merchantName}</span>
                </div>
                <div>
                  Amount Paid:{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {coupon.rewardType === 'Free'
                      ? '$0.00 (Free)'
                      : `$${coupon.finalPayment.toFixed(2)} (after ${coupon.discountPercent}% off $${coupon.originalPrice.toFixed(2)})`}
                  </span>
                </div>
                <div>
                  Redeemed At:{' '}
                  <span className="font-mono font-semibold">
                    {coupon.redeemedAt ? new Date(coupon.redeemedAt).toLocaleString() : 'Verified in store'}
                  </span>
                </div>
                <div className="text-[11px] text-emerald-700 pt-0.5">
                  This coupon has been used and cannot be redeemed again.
                </div>
              </div>
            </div>
          )}

          {status === 'revoked' && (
            <div className="p-3.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-700 flex items-start gap-2 text-left">
              <Ban className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>
                This coupon has been <strong>Revoked</strong> by the platform and is no longer valid for redemption.
              </span>
            </div>
          )}

          {status === 'expired' && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2 text-left">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                This coupon <strong>Expired</strong> on {expiryDate.toLocaleDateString()} and can no longer be redeemed.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Info & Redemption Instructions */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 text-xs text-slate-600">
        <div className="flex items-start gap-2.5">
          <Clock className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-slate-900">Valid Until</div>
            <div className="font-mono text-slate-700 mt-0.5">
              {expiryDate.toLocaleDateString()} ({rewardSettings.globalCouponValidityDays}-day global validity)
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <MapPin className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-slate-900">Store Location</div>
            <div className="mt-0.5">{coupon.merchantAddress}</div>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-slate-900">Redemption Instructions</div>
            <div className="mt-0.5 leading-relaxed">{pickupInstructions}</div>
          </div>
        </div>
      </div>

      {actionFeedback && (
        <div
          className={`rounded-xl px-3.5 py-2.5 text-xs border ${
            actionFeedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {actionFeedback.text}
        </div>
      )}

      {/* Demo Actions for Available Coupons */}
      {status === 'active' && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setConfirmSimulate(true)}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Simulate Merchant Redemption (Demo)</span>
          </button>

          <button
            type="button"
            onClick={openStoreRedemptionDesk}
            className="w-full min-h-[40px] py-2 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Store className="w-4 h-4" />
            <span>Open Merchant Redemption Desk</span>
          </button>
        </div>
      )}

      {/* Confirm Redemption Modal */}
      {confirmSimulate && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xs w-full p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Confirm Redemption?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Mark coupon <span className="font-mono font-bold">{coupon.code}</span> as{' '}
              <strong>Redeemed</strong> at <strong>{coupon.merchantName}</strong>? It cannot be used again.
            </p>
            {coupon.rewardType === 'Discount' ? (
              <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-200 text-[11px] font-mono tabular-nums space-y-0.5">
                <div className="flex justify-between text-slate-600">
                  <span>Original Price</span>
                  <span>${coupon.originalPrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-orange-700">
                  <span>Discount (-{coupon.discountPercent}%)</span>
                  <span>-${coupon.discountAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs font-extrabold text-slate-900 pt-1 border-t border-orange-200/70">
                  <span>You Pay at Store</span>
                  <span className="text-orange-700">${coupon.finalPayment.toFixed(2)}</span>
                </div>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex justify-between items-center text-[11px] font-mono text-emerald-800">
                <span className="font-sans font-semibold">Free Reward</span>
                <span className="text-xs font-extrabold">$0.00</span>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmSimulate(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSimulateRedeem}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg"
              >
                Confirm Redeem
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
