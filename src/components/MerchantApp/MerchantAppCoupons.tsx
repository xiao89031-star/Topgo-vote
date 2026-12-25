import React, { useMemo, useState } from 'react';
import {
  QrCode,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Ban,
  Store,
  Search,
  Download,
  X,
} from 'lucide-react';
import { useTopGo, CouponVerificationResult } from '../../context/TopGoContext';
import { Coupon, CouponStatus } from '../../types/topgo';
import { QrSvg } from '../shared/QrSvg';

export type MerchantAppCouponTab = 'verify' | 'redeemed' | 'history';

interface MerchantAppCouponsProps {
  initialTab?: MerchantAppCouponTab;
}

const getBadge = (status: CouponStatus) => {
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

export const MerchantAppCoupons: React.FC<MerchantAppCouponsProps> = ({
  initialTab = 'verify',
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

  const [tab, setTab] = useState<MerchantAppCouponTab>(initialTab);
  const [codeInput, setCodeInput] = useState('');
  const [verification, setVerification] = useState<CouponVerificationResult | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<Coupon | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [searchCode, setSearchCode] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const staffName = `${activeMerchant.ownerName} (App Staff)`;
  const myCampaigns = useMemo(
    () => campaigns.filter((c) => c.merchantId === activeMerchant.id),
    [campaigns, activeMerchant.id]
  );
  const myCoupons = useMemo(
    () => coupons.filter((c) => c.merchantId === activeMerchant.id),
    [coupons, activeMerchant.id]
  );

  const handleVerify = (raw?: string) => {
    const query = raw ?? codeInput;
    setRedeemSuccess(null);
    const res = verifyCouponCode(query, activeMerchant.id);
    setVerification(res);
    if (raw) {
      const displayCode = raw.toUpperCase().startsWith('TOPGO|') ? raw.split('|')[2] || raw : raw;
      setCodeInput(displayCode);
    }
  };

  const handleConfirm = () => {
    if (!verification?.coupon) return;
    const res = redeemCouponByCode(verification.coupon.code, activeMerchant.id, staffName);
    setConfirmOpen(false);
    if (res.ok && res.coupon) {
      setRedeemSuccess(res.coupon);
      setVerification({
        valid: false,
        statusKey: 'redeemed',
        message: 'This coupon has already been redeemed.',
        coupon: res.coupon,
      });
    }
  };

  const rows = useMemo(() => {
    const q = searchCode.trim().toLowerCase();
    return myCoupons.filter((cp) => {
      const computed = getCouponComputedStatus(cp);
      if (tab === 'redeemed' && computed !== 'redeemed') return false;
      if (q && !cp.code.toLowerCase().includes(q) && !cp.userName.toLowerCase().includes(q)) {
        return false;
      }
      if (campaignFilter !== 'all' && cp.campaignId !== campaignFilter) return false;
      if (dateFilter && (cp.redeemedAt || cp.issuedAt).slice(0, 10) !== dateFilter) return false;
      return true;
    });
  }, [myCoupons, tab, searchCode, campaignFilter, dateFilter, getCouponComputedStatus]);

  const sampleScans = useMemo(() => {
    const myValid = myCoupons.find((c) => getCouponComputedStatus(c) === 'active');
    const myValidDiscount = myCoupons.find(
      (c) => getCouponComputedStatus(c) === 'active' && c.rewardType === 'Discount'
    );
    const myRedeemed = myCoupons.find((c) => getCouponComputedStatus(c) === 'redeemed');
    const myExpired = myCoupons.find((c) => getCouponComputedStatus(c) === 'expired');
    const myRevoked = myCoupons.find((c) => getCouponComputedStatus(c) === 'revoked');
    const wrongShop = coupons.find((c) => c.merchantId !== activeMerchant.id);
    return [
      myValid && { label: `Valid · ${myValid.code}`, payload: `TOPGO|${myValid.id}|${myValid.code}` },
      myValidDiscount && myValidDiscount.id !== myValid?.id && {
        label: `Discount ${myValidDiscount.discountPercent}% · ${myValidDiscount.code}`,
        payload: `TOPGO|${myValidDiscount.id}|${myValidDiscount.code}`,
      },
      myRedeemed && { label: `Redeemed · ${myRedeemed.code}`, payload: `TOPGO|${myRedeemed.id}|${myRedeemed.code}` },
      myExpired && { label: `Expired · ${myExpired.code}`, payload: `TOPGO|${myExpired.id}|${myExpired.code}` },
      myRevoked && { label: `Revoked · ${myRevoked.code}`, payload: `TOPGO|${myRevoked.id}|${myRevoked.code}` },
      wrongShop && { label: `Wrong Shop · ${wrongShop.code}`, payload: `TOPGO|${wrongShop.id}|${wrongShop.code}` },
      { label: 'Invalid · TG-000000', payload: 'TG-000000' },
    ].filter(Boolean) as { label: string; payload: string }[];
  }, [myCoupons, coupons, activeMerchant.id, getCouponComputedStatus]);

  return (
    <div className="space-y-4 pb-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Coupon Management</h1>
        <p className="text-xs text-slate-500 mt-0.5">{activeMerchant.name}</p>
      </div>

      {/* 3 Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl">
        {(
          [
            { id: 'verify', label: 'Verify & Redeem' },
            { id: 'redeemed', label: 'Redeemed' },
            { id: 'history', label: 'History' },
          ] as { id: MerchantAppCouponTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[38px] px-1.5 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === t.id ? 'bg-white text-orange-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* VERIFY & REDEEM */}
      {tab === 'verify' && (
        <div className="space-y-4">
          {/* Large Mobile QR Scan CTA */}
          <button
            type="button"
            onClick={() => setShowScanner(true)}
            className="w-full py-5 px-4 rounded-2xl bg-gradient-to-br from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 text-white shadow-sm flex flex-col items-center justify-center gap-2 transition-colors"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
              <QrCode className="w-7 h-7" />
            </div>
            <span className="text-base font-bold">Scan Customer QR Code</span>
            <span className="text-[11px] text-orange-100">Instant coupon verification</span>
          </button>

          {/* Manual Coupon Entry */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVerify();
            }}
            className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5"
          >
            <label className="block text-xs font-bold text-slate-700">Or Enter Coupon Code</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="TG-KC8421"
                className="flex-1 min-w-0 px-3 py-2.5 text-sm font-mono font-bold uppercase bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
              <button
                type="submit"
                className="px-4 py-2.5 text-xs font-bold text-white bg-slate-900 rounded-xl shrink-0"
              >
                Verify Coupon
              </button>
            </div>
          </form>

          {/* Redemption Success Banner */}
          {redeemSuccess && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-900">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Redemption Confirmed!</span>
                </div>
                <span className="font-mono tabular-nums">
                  {redeemSuccess.rewardType === 'Free'
                    ? '$0.00 (Free)'
                    : `Paid $${redeemSuccess.finalPayment.toFixed(2)}`}
                </span>
              </div>
              {redeemSuccess.rewardType === 'Discount' && (
                <div className="text-[11px] font-mono text-emerald-800 pl-6">
                  Orig ${redeemSuccess.originalPrice.toFixed(2)} · -{redeemSuccess.discountPercent}% (-${redeemSuccess.discountAmount.toFixed(2)})
                </div>
              )}
              <div className="text-[11px] text-emerald-800 pl-6">
                {redeemSuccess.code} · {redeemSuccess.redeemedAt ? new Date(redeemSuccess.redeemedAt).toLocaleString() : 'Now'} · {redeemSuccess.redeemedBy}
              </div>
            </div>
          )}

          {/* Verification Result Card */}
          {verification && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div
                className={`px-4 py-3 text-xs font-bold flex items-center gap-2 border-b ${
                  verification.valid
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : verification.statusKey === 'wrong_merchant'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : verification.statusKey === 'redeemed'
                    ? 'bg-slate-50 border-slate-200 text-slate-800'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {verification.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : verification.statusKey === 'wrong_merchant' ? (
                  <Store className="w-4 h-4 text-amber-600 shrink-0" />
                ) : verification.statusKey === 'revoked' ? (
                  <Ban className="w-4 h-4 text-rose-600 shrink-0" />
                ) : verification.statusKey === 'redeemed' ? (
                  <AlertTriangle className="w-4 h-4 text-slate-600 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{verification.message}</span>
              </div>

              {verification.coupon && (
                <div className="p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-extrabold text-base text-slate-900">
                      {verification.coupon.code}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                        getBadge(getCouponComputedStatus(verification.coupon)).className
                      }`}
                    >
                      {getBadge(getCouponComputedStatus(verification.coupon)).label}
                    </span>
                  </div>

                  {/* Payment Breakdown Card */}
                  {(() => {
                    const cp = verification.coupon;
                    const isRedeemed = getCouponComputedStatus(cp) === 'redeemed';
                    if (cp.rewardType === 'Discount') {
                      return (
                        <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 space-y-1 font-mono tabular-nums">
                          <div className="flex justify-between text-[11px] text-slate-600">
                            <span>Original Price</span>
                            <span>${cp.originalPrice.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[11px] text-orange-700">
                            <span>Discount ({cp.discountPercent}% OFF)</span>
                            <span>-${cp.discountAmount.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between items-baseline pt-1 border-t border-orange-200/70">
                            <span className="text-[11px] font-sans font-bold text-orange-800">
                              {isRedeemed ? 'Customer Paid' : 'Customer to Pay'}
                            </span>
                            <span className="text-lg font-extrabold text-orange-900">
                              ${cp.finalPayment.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between font-mono">
                        <span className="text-[11px] font-sans font-semibold text-emerald-800">
                          Free Reward (${cp.originalPrice.toFixed(2)} value)
                        </span>
                        <span className="text-sm font-extrabold text-emerald-900">$0.00</span>
                      </div>
                    );
                  })()}

                  <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 pt-2 border-t border-slate-100">
                    <div className="col-span-2">
                      <dt className="text-[10px] text-slate-500">Customer</dt>
                      <dd className="font-semibold text-slate-900 truncate">
                        {verification.coupon.userName} ({verification.coupon.userId.toUpperCase()})
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[10px] text-slate-500">Campaign</dt>
                      <dd className="font-medium text-slate-900">{verification.coupon.campaignTitle}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[10px] text-slate-500">Reward</dt>
                      <dd className="font-bold text-slate-900">{verification.coupon.prizeTitle}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-500">Reward Type</dt>
                      <dd className="font-medium text-slate-800">{verification.coupon.rewardType}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-500">Discount Value</dt>
                      <dd className="font-mono font-semibold text-orange-700">
                        {verification.coupon.rewardType === 'Free'
                          ? '100% Free'
                          : `${verification.coupon.discountPercent}% OFF (-$${verification.coupon.discountAmount.toFixed(2)})`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-500">Expiry Date</dt>
                      <dd className="font-mono text-slate-800">
                        {getCouponEffectiveExpiry(verification.coupon).toLocaleDateString()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-500">Status</dt>
                      <dd className="font-semibold text-slate-900">
                        {getBadge(getCouponComputedStatus(verification.coupon)).label}
                      </dd>
                    </div>
                  </dl>

                  {verification.valid && (
                    <button
                      type="button"
                      onClick={() => setConfirmOpen(true)}
                      className="w-full min-h-[48px] mt-2 py-3 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Confirm Redemption</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* REDEEMED & HISTORY LISTS */}
      {(tab === 'redeemed' || tab === 'history') && (
        <div className="space-y-3">
          {exportMsg && (
            <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
              {exportMsg}
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                placeholder="Search coupon code..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={campaignFilter}
                onChange={(e) => setCampaignFilter(e.target.value)}
                className="px-2 py-2 text-[11px] bg-slate-50 border border-slate-200 rounded-lg"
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
                className="px-2 py-2 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setExportMsg(`Exported ${rows.length} record(s) (mock CSV).`);
                setTimeout(() => setExportMsg(null), 3000);
              }}
              className="w-full py-2 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV ({rows.length})</span>
            </button>
          </div>

          {rows.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
              No coupons found.
            </div>
          ) : (
            <div className="space-y-2.5">
              {rows.map((cp) => {
                const status = getCouponComputedStatus(cp);
                const badge = getBadge(status);
                return (
                  <div
                    key={cp.id}
                    className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">{cp.code}</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-900">{cp.prizeTitle}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {cp.userName} · {cp.campaignTitle}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums pt-0.5">
                      <span className="text-slate-500">
                        {cp.rewardType === 'Free'
                          ? `Free (Orig $${cp.originalPrice.toFixed(2)})`
                          : `Orig $${cp.originalPrice.toFixed(2)} · -${cp.discountPercent}%`}
                      </span>
                      <span className={`font-bold ${cp.rewardType === 'Discount' ? 'text-orange-700' : 'text-emerald-700'}`}>
                        {status === 'redeemed' ? 'Paid' : 'Pay'} ${cp.finalPayment.toFixed(2)}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-100 flex justify-between gap-2">
                      <span>{cp.redeemedAt ? new Date(cp.redeemedAt).toLocaleDateString() : 'Not redeemed'}</span>
                      <span className="truncate">{cp.redeemedBy || '—'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmOpen && verification?.coupon && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xs w-full p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Confirm Redemption?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Redeem <span className="font-mono font-bold">{verification.coupon.code}</span> for{' '}
              <strong>{verification.coupon.userName}</strong>? This cannot be undone.
            </p>
            <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-200 font-mono text-[11px] tabular-nums space-y-0.5">
              {verification.coupon.rewardType === 'Discount' ? (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>Original Price</span>
                    <span>${verification.coupon.originalPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-orange-700">
                    <span>Discount (-{verification.coupon.discountPercent}%)</span>
                    <span>-${verification.coupon.discountAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-extrabold text-slate-900 pt-1 border-t border-orange-200/70">
                    <span>Amount to Collect</span>
                    <span className="text-orange-700">${verification.coupon.finalPayment.toFixed(2)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-center text-emerald-800">
                  <span className="font-sans font-semibold">Free Reward</span>
                  <span className="text-xs font-extrabold">$0.00</span>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="px-4 py-2 text-xs font-bold text-white bg-orange-600 rounded-lg"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Scanner Sheet */}
      {showScanner && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">Scan QR Code (Demo)</span>
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                className="p-1 text-slate-500 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="bg-slate-900 rounded-xl p-5 flex flex-col items-center gap-2">
                <div className="p-1.5 bg-white rounded-lg border-2 border-orange-500">
                  <QrSvg value={sampleScans[0]?.payload || 'TOPGO|DEMO|TG-KC8421'} size={120} className="border-0 p-1" />
                </div>
                <span className="text-[11px] text-slate-300">Tap a sample below to simulate scan</span>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {sampleScans.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setShowScanner(false);
                      handleVerify(s.payload);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-mono font-semibold bg-slate-50 hover:bg-orange-50 border border-slate-200 rounded-lg"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
