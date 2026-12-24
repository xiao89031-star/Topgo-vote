import React, { useState } from 'react';
import { QrCode, CheckCircle2, XCircle, X, User, Mail, Phone, Calendar, Tag } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Coupon, CouponStatus } from '../../types/topgo';
import { StatusLabel } from '../shared/StatusLabel';
import { MediaFallback } from '../shared/MediaFallback';

const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;

const formatRewardSource = (coupon: Coupon) => {
  if (coupon.rewardSource === 'Rank Reward' && coupon.rankAchieved) {
    return `Rank Reward #${coupon.rankAchieved}`;
  }
  return coupon.rewardSource;
};

export const MerchantCouponRedemption: React.FC = () => {
  const {
    activeMerchant,
    coupons,
    rewardSettings,
    redeemCouponByCode,
    getCouponComputedStatus,
    getCouponEffectiveExpiry,
  } = useTopGo();

  const [codeInput, setCodeInput] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | CouponStatus>('all');
  const [selectedCouponId, setSelectedCouponId] = useState<string | null>(null);

  const storeCoupons = coupons.filter((cp) => cp.merchantId === activeMerchant.id);
  const filteredCoupons = storeCoupons.filter(
    (cp) => statusFilter === 'all' || getCouponComputedStatus(cp) === statusFilter
  );

  const selectedCoupon = selectedCouponId
    ? coupons.find((cp) => cp.id === selectedCouponId) || null
    : null;

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    const res = redeemCouponByCode(codeInput, activeMerchant.id);
    setResult({ ok: res.ok, message: res.message });
    if (res.ok) setCodeInput('');
  };

  const handleRedeemFromDrawer = (code: string) => {
    const res = redeemCouponByCode(code, activeMerchant.id);
    setResult({ ok: res.ok, message: res.message });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Coupon Redemption</h1>
        <p className="text-sm text-slate-600 mt-1">
          Verify customer QR codes and mark coupons redeemed. Expiration is validated against the global{' '}
          <strong className="font-mono">{rewardSettings.globalCouponValidityDays}-day</strong> policy.
        </p>
      </div>

      {/* Preserved Verification Form */}
      <form
        onSubmit={handleRedeem}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-4xl"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <QrCode className="w-4 h-4 text-orange-600" />
          <span>Verify & Redeem Customer Coupon</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder={`Enter coupon code (e.g. ${rewardSettings.couponCodePrefix}-KC8421)`}
            className="flex-1 px-4 py-2.5 text-sm font-mono uppercase bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          />
          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
          >
            Verify & Mark Redeemed
          </button>
        </div>

        {result && (
          <div
            className={`p-3.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${
              result.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {result.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{result.message}</span>
          </div>
        )}
      </form>

      {/* Store Coupon Ledger (Action column removed; row click opens right-side drawer) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              {activeMerchant.name} — Issued Coupons
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {filteredCoupons.length} of {storeCoupons.length}
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
            {(['all', 'active', 'redeemed', 'expired'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'all' ? 'All' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {filteredCoupons.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No coupons match this status filter for {activeMerchant.name}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-500 whitespace-nowrap">
                  <th className="py-3 px-4">Coupon Code</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Campaign</th>
                  <th className="py-3 px-4">Reward Source</th>
                  <th className="py-3 px-4 text-right">Original Price</th>
                  <th className="py-3 px-4 text-right">Discount</th>
                  <th className="py-3 px-4 text-right">Final Payment</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredCoupons.map((cp) => {
                  const status = getCouponComputedStatus(cp);
                  const exp = getCouponEffectiveExpiry(cp);
                  const isSelected = selectedCoupon?.id === cp.id;
                  return (
                    <tr
                      key={cp.id}
                      onClick={() => setSelectedCouponId(cp.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-orange-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {cp.code}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900 text-xs">{cp.userName}</div>
                        {cp.customerHandle && (
                          <div className="text-[11px] text-slate-500">{cp.customerHandle}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 min-w-[230px]">
                        <div className="flex items-center gap-3">
                          <MediaFallback
                            src={cp.rewardImageUrl}
                            alt={cp.campaignTitle}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 line-clamp-2">
                              {cp.campaignTitle}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {formatRewardSource(cp)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {formatCurrency(cp.originalPrice)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-orange-700 whitespace-nowrap">
                        {cp.discountPercent}% (-{formatCurrency(cp.discountAmount)})
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(cp.finalPayment)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {exp.toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusLabel status={status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Right-Side Coupon Detail Drawer */}
      {selectedCoupon && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
            onClick={() => setSelectedCouponId(null)}
          />
          <aside
            className="relative w-full max-w-md bg-white h-full border-l border-slate-200 shadow-xl flex flex-col z-10"
            aria-label="Coupon detail drawer"
          >
            {/* Drawer Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <div className="text-xs font-semibold text-orange-600">Coupon Details</div>
                <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                  {selectedCoupon.code}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCouponId(null)}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                aria-label="Close coupon details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Large Reward Product Image */}
              <div className="space-y-2.5">
                <MediaFallback
                  src={selectedCoupon.rewardImageUrl}
                  alt={selectedCoupon.prizeTitle}
                  className="w-full h-52 object-cover rounded-xl border border-slate-200"
                />
                <div className="flex items-start justify-between gap-3 pt-1">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedCoupon.prizeTitle}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">{selectedCoupon.campaignTitle}</p>
                  </div>
                  <StatusLabel status={getCouponComputedStatus(selectedCoupon)} />
                </div>
              </div>

              {/* Customer Information */}
              <div className="border-t border-slate-100 pt-4 space-y-2.5">
                <div className="text-xs font-semibold text-slate-900">Customer Information</div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <User className="w-3.5 h-3.5" />
                      <span>Name</span>
                    </span>
                    <span className="font-semibold text-slate-900">
                      {selectedCoupon.userName}
                      {selectedCoupon.customerHandle ? ` (${selectedCoupon.customerHandle})` : ''}
                    </span>
                  </div>
                  {selectedCoupon.customerEmail && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email</span>
                      </span>
                      <span className="text-slate-700 font-medium">
                        {selectedCoupon.customerEmail}
                      </span>
                    </div>
                  )}
                  {selectedCoupon.customerPhone && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <Phone className="w-3.5 h-3.5" />
                        <span>Phone</span>
                      </span>
                      <span className="font-mono text-slate-700">
                        {selectedCoupon.customerPhone}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Reward & Pricing Breakdown */}
              <div className="border-t border-slate-100 pt-4 space-y-2.5">
                <div className="text-xs font-semibold text-slate-900">
                  Reward & Payment Breakdown
                </div>
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Campaign Name</span>
                    <span className="font-medium text-slate-900 text-right max-w-[60%]">
                      {selectedCoupon.campaignTitle}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Reward Source & Rank</span>
                    <span className="font-semibold text-slate-900">
                      {selectedCoupon.rewardSource === 'Rank Reward' && selectedCoupon.rankAchieved
                        ? `Rank Reward · Winning Rank #${selectedCoupon.rankAchieved}`
                        : 'Random Draw'}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Reward Type</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-orange-700">
                      <Tag className="w-3 h-3" />
                      <span>{selectedCoupon.rewardType}</span>
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Original Price</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {formatCurrency(selectedCoupon.originalPrice)}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Discount Percentage</span>
                    <span className="font-mono tabular-nums text-orange-700 font-semibold">
                      {selectedCoupon.discountPercent}%
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Discount Amount</span>
                    <span className="font-mono tabular-nums text-orange-700">
                      -{formatCurrency(selectedCoupon.discountAmount)}
                    </span>
                  </div>
                  <div className="px-3.5 py-3 flex items-center justify-between gap-2 bg-slate-50/80">
                    <span className="font-semibold text-slate-900">Final Customer Payment</span>
                    <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                      {formatCurrency(selectedCoupon.finalPayment)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Coupon Lifecycle Dates & Status */}
              <div className="border-t border-slate-100 pt-4 space-y-2.5">
                <div className="text-xs font-semibold text-slate-900">Coupon Validity & Status</div>
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Coupon Code</span>
                    <span className="font-mono font-bold text-slate-900">
                      {selectedCoupon.code}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Issue Date</span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-700">
                      {new Date(selectedCoupon.issuedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Expiration Date</span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-700">
                      {getCouponEffectiveExpiry(selectedCoupon).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500">Redemption Status</span>
                    <StatusLabel status={getCouponComputedStatus(selectedCoupon)} />
                  </div>
                  {selectedCoupon.redeemedAt && (
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-slate-500">Redeemed On</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        {new Date(selectedCoupon.redeemedAt).toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedCouponId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              >
                Close
              </button>
              {getCouponComputedStatus(selectedCoupon) === 'active' && (
                <button
                  type="button"
                  onClick={() => handleRedeemFromDrawer(selectedCoupon.code)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  Mark as Redeemed
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
