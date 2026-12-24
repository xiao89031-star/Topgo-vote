import React, { useMemo, useState } from 'react';
import {
  QrCode,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Ban,
  Download,
  ShieldCheck,
  Store,
  User,
  Calendar,
  X,
  ScanLine,
} from 'lucide-react';
import { useTopGo, CouponVerificationResult } from '../../context/TopGoContext';
import { Coupon, CouponStatus } from '../../types/topgo';
import { QrSvg } from '../shared/QrSvg';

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

  const [codeInput, setCodeInput] = useState('');
  const [staffName, setStaffName] = useState(`${activeMerchant.ownerName} (Manager)`);
  const [verification, setVerification] = useState<CouponVerificationResult | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<Coupon | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  // Filters for Redeemed & History tables
  const [searchCode, setSearchCode] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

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
    const result = verifyCouponCode(query, activeMerchant.id);
    setVerification(result);
    if (raw) {
      const displayCode = raw.toUpperCase().startsWith('TOPGO|') ? raw.split('|')[2] || raw : raw;
      setCodeInput(displayCode);
    }
  };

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

  // Filtered table rows
  const tableRows = useMemo(() => {
    const q = searchCode.trim().toLowerCase();
    return myCoupons.filter((cp) => {
      const computed = getCouponComputedStatus(cp);
      if (subView === 'redeemed' && computed !== 'redeemed') return false;
      if (q && !cp.code.toLowerCase().includes(q) && !cp.userName.toLowerCase().includes(q)) {
        return false;
      }
      if (campaignFilter !== 'all' && cp.campaignId !== campaignFilter) return false;
      if (dateFilter) {
        const targetIso = (cp.redeemedAt || cp.issuedAt).slice(0, 10);
        if (targetIso !== dateFilter) return false;
      }
      return true;
    });
  }, [myCoupons, subView, searchCode, campaignFilter, dateFilter, getCouponComputedStatus]);

  // Sample QR test buttons for quick demo verification of every rule
  const sampleScans = useMemo(() => {
    const myValid = myCoupons.find((c) => getCouponComputedStatus(c) === 'active');
    const myRedeemed = myCoupons.find((c) => getCouponComputedStatus(c) === 'redeemed');
    const myExpired = myCoupons.find((c) => getCouponComputedStatus(c) === 'expired');
    const myRevoked = myCoupons.find((c) => getCouponComputedStatus(c) === 'revoked');
    const wrongShop = coupons.find((c) => c.merchantId !== activeMerchant.id);

    return [
      myValid && { label: `Valid (${myValid.code})`, payload: `TOPGO|${myValid.id}|${myValid.code}`, tone: 'text-emerald-700 border-emerald-200 bg-emerald-50/70' },
      myRedeemed && { label: `Redeemed (${myRedeemed.code})`, payload: `TOPGO|${myRedeemed.id}|${myRedeemed.code}`, tone: 'text-slate-700 border-slate-200 bg-slate-50' },
      myExpired && { label: `Expired (${myExpired.code})`, payload: `TOPGO|${myExpired.id}|${myExpired.code}`, tone: 'text-rose-700 border-rose-200 bg-rose-50/70' },
      myRevoked && { label: `Revoked (${myRevoked.code})`, payload: `TOPGO|${myRevoked.id}|${myRevoked.code}`, tone: 'text-slate-700 border-slate-200 bg-slate-100' },
      wrongShop && { label: `Wrong Shop (${wrongShop.code})`, payload: `TOPGO|${wrongShop.id}|${wrongShop.code}`, tone: 'text-amber-700 border-amber-200 bg-amber-50/70' },
      { label: 'Invalid (TG-000000)', payload: 'TG-000000', tone: 'text-rose-700 border-rose-200 bg-white' },
    ].filter(Boolean) as { label: string; payload: string; tone: string }[];
  }, [myCoupons, coupons, activeMerchant.id, getCouponComputedStatus]);

  const titles: Record<MerchantCouponSubView, { title: string; desc: string }> = {
    verify: {
      title: 'Verify & Redeem Customer Coupon',
      desc: `Validate customer QR codes or Coupon Codes strictly for ${activeMerchant.name}.`,
    },
    redeemed: {
      title: 'Redeemed Coupons',
      desc: `Audit log of completed coupon redemptions for ${activeMerchant.name}.`,
    },
    history: {
      title: 'Coupon History',
      desc: `All coupons issued across ${activeMerchant.name} campaigns.`,
    },
  };

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {titles[subView].title}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{titles[subView].desc}</p>
        </div>

        <div className="inline-flex bg-white border border-slate-200 rounded-lg p-1 shrink-0 self-start sm:self-auto">
          {(
            [
              { id: 'verify', label: 'Verify & Redeem' },
              { id: 'redeemed', label: 'Redeemed Coupons' },
              { id: 'history', label: 'Coupon History' },
            ] as { id: MerchantCouponSubView; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSubViewChange(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                subView === t.id
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* VERIFY & REDEEM */}
      {subView === 'verify' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Verification Input & QR Entry */}
          <div className="xl:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              {/* Method A: Scan QR Code */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Method A · Scan QR Code
                </div>
                <button
                  type="button"
                  onClick={() => setShowScanner(true)}
                  className="w-full py-4 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2.5 shadow-sm transition-colors"
                >
                  <QrCode className="w-5 h-5" />
                  <span>Scan Customer QR Code</span>
                </button>
              </div>

              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <div className="h-px flex-1 bg-slate-200" />
                <span>OR</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              {/* Method B: Manual Coupon Code */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleVerify();
                }}
                className="space-y-3"
              >
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Method B · Enter Coupon Code
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="e.g., TG-KC8421"
                    className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-mono font-semibold uppercase tracking-wider bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shrink-0 transition-colors"
                  >
                    Verify Coupon
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Authorized Staff Name
                  </label>
                  <input
                    type="text"
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
                  />
                </div>
              </form>

              {/* Quick Demo Test Cases */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="text-[11px] font-semibold text-slate-500">
                  Quick Test Coupons (Prototype Demo)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sampleScans.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => handleVerify(s.payload)}
                      className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-md border transition-colors hover:opacity-80 ${s.tone}`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-orange-600" />
                <span>Enforced Redemption Rules</span>
              </div>
              <ul className="list-disc pl-4 space-y-1 text-[11px]">
                <li>Coupon must belong to <strong>{activeMerchant.name}</strong>.</li>
                <li>Expired, revoked, or already redeemed coupons are automatically blocked.</li>
                <li>Redeemed coupons cannot be restored to Available.</li>
              </ul>
            </div>
          </div>

          {/* Right Panel: Verification Result */}
          <div className="xl:col-span-7 space-y-4">
            {redeemSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Redemption Confirmed Successfully!</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-emerald-800 pt-1">
                  <div>
                    <span className="text-emerald-700">Date & Time:</span>{' '}
                    <span className="font-mono font-semibold">
                      {redeemSuccess.redeemedAt
                        ? new Date(redeemSuccess.redeemedAt).toLocaleString()
                        : 'Just now'}
                    </span>
                  </div>
                  <div>
                    <span className="text-emerald-700">Merchant:</span>{' '}
                    <span className="font-semibold">{redeemSuccess.redeemedByMerchant || activeMerchant.name}</span>
                  </div>
                  <div>
                    <span className="text-emerald-700">Redeemed By:</span>{' '}
                    <span className="font-semibold">{redeemSuccess.redeemedBy || staffName}</span>
                  </div>
                </div>
              </div>
            )}

            {!verification ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto">
                  <ScanLine className="w-6 h-6" />
                </div>
                <div className="text-sm font-semibold text-slate-900">
                  Ready to Verify a Customer Coupon
                </div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Scan a QR code or enter a Coupon Code on the left to check eligibility and confirm redemption.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {/* Verification Result Banner */}
                <div
                  className={`px-6 py-4 flex items-center justify-between gap-3 border-b ${
                    verification.valid
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : verification.statusKey === 'wrong_merchant'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : verification.statusKey === 'redeemed'
                      ? 'bg-slate-50 border-slate-200 text-slate-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {verification.valid ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : verification.statusKey === 'wrong_merchant' ? (
                      <Store className="w-5 h-5 text-amber-600 shrink-0" />
                    ) : verification.statusKey === 'revoked' ? (
                      <Ban className="w-5 h-5 text-rose-600 shrink-0" />
                    ) : verification.statusKey === 'redeemed' ? (
                      <AlertTriangle className="w-5 h-5 text-slate-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                    <span className="text-sm font-bold">{verification.message}</span>
                  </div>

                  {verification.coupon && (
                    <span
                      className={`px-2.5 py-1 text-xs font-bold rounded-full border shrink-0 ${
                        getStatusLabel(getCouponComputedStatus(verification.coupon)).className
                      }`}
                    >
                      {getStatusLabel(getCouponComputedStatus(verification.coupon)).label}
                    </span>
                  )}
                </div>

                {/* All 10 Required Verification Fields */}
                {verification.coupon ? (
                  <div className="p-6 space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[11px] text-slate-500">Coupon Code</div>
                        <div className="text-lg font-mono font-extrabold text-slate-900 mt-0.5 tracking-wider">
                          {verification.coupon.code}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[11px] text-slate-500">Coupon ID</div>
                        <div className="text-sm font-mono font-semibold text-slate-900 mt-1.5">
                          {verification.coupon.id}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Customer Name</div>
                        <div className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>{verification.coupon.userName}</span>
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Customer ID</div>
                        <div className="font-mono text-slate-700 mt-0.5">
                          {verification.coupon.userId.toUpperCase()}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Campaign Name</div>
                        <div className="font-medium text-slate-900 mt-0.5">
                          {verification.coupon.campaignTitle}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Reward Name</div>
                        <div className="font-semibold text-slate-900 mt-0.5">
                          {verification.coupon.prizeTitle}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Reward Type</div>
                        <div className="font-medium text-slate-900 mt-0.5">
                          {verification.coupon.rewardType} ({verification.coupon.rewardSource})
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Discount Value</div>
                        <div className="font-mono font-semibold text-orange-700 mt-0.5">
                          {verification.coupon.rewardType === 'Free'
                            ? `100% Free ($${verification.coupon.originalPrice.toFixed(2)} value)`
                            : `${verification.coupon.discountPercent}% OFF (Pay $${verification.coupon.finalPayment.toFixed(2)})`}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Coupon Expiry Date</div>
                        <div className="font-mono text-slate-800 mt-0.5 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{getCouponEffectiveExpiry(verification.coupon).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Coupon Status</div>
                        <div className="font-semibold text-slate-900 mt-0.5">
                          {getStatusLabel(getCouponComputedStatus(verification.coupon)).label}
                        </div>
                      </div>
                    </div>

                    {verification.coupon.redeemedAt && (
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-wrap gap-x-6 gap-y-1">
                        <span>
                          Redeemed On:{' '}
                          <strong className="font-mono text-slate-900">
                            {new Date(verification.coupon.redeemedAt).toLocaleString()}
                          </strong>
                        </span>
                        <span>
                          Redeemed By:{' '}
                          <strong className="text-slate-900">
                            {verification.coupon.redeemedBy || 'Authorized Staff'}
                          </strong>
                        </span>
                      </div>
                    )}

                    {verification.valid && (
                      <div className="pt-2 border-t border-slate-100 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setConfirmModalOpen(true)}
                          className="px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold inline-flex items-center gap-2 shadow-sm transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Confirm Redemption</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No matching coupon found. Please double-check the code or re-scan the customer's QR code.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* REDEEMED COUPONS & COUPON HISTORY TABLES */}
      {(subView === 'redeemed' || subView === 'history') && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {exportNotice && (
            <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{exportNotice}</span>
            </div>
          )}

          {/* Search, Date, Campaign Filter & Export */}
          <div className="p-4 border-b border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                placeholder="Search by Coupon Code or customer..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={campaignFilter}
                onChange={(e) => setCampaignFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="all">All Campaigns</option>
                {myCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.campaignItem.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  handleExportMock(
                    subView === 'redeemed' ? 'redeemed coupon' : 'coupon history',
                    tableRows.length
                  )
                }
                className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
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
                  <th className="py-3 px-4">Reward</th>
                  <th className="py-3 px-4">Redemption Date</th>
                  <th className="py-3 px-4">Redeemed By</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tableRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                      No coupon records match your current filters.
                    </td>
                  </tr>
                ) : (
                  tableRows.map((cp) => {
                    const computed = getCouponComputedStatus(cp);
                    const badge = getStatusLabel(computed);
                    return (
                      <tr key={cp.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {cp.code}
                          <div className="text-[10px] font-normal text-slate-400">{cp.id}</div>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {cp.userName}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 max-w-[200px] truncate">
                          {cp.campaignTitle}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-800 max-w-[200px] truncate">
                          {cp.prizeTitle}
                        </td>
                        <td className="py-3 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                          {cp.redeemedAt ? new Date(cp.redeemedAt).toLocaleString() : '—'}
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
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
            <div className="p-3.5 bg-orange-50 border border-orange-200 rounded-xl text-xs space-y-1 text-slate-700">
              <div>
                Reward: <strong className="text-slate-900">{verification.coupon.prizeTitle}</strong>
              </div>
              <div>
                Staff: <strong className="text-slate-900">{staffName}</strong>
              </div>
              <div className="text-orange-800 pt-1">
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

      {/* QR Scanner Prototype Modal */}
      {showScanner && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                <QrCode className="w-4 h-4 text-orange-600" />
                <span>QR Scanner (Prototype)</span>
              </div>
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                className="p-1 text-slate-500 hover:bg-slate-100 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="bg-slate-900 rounded-2xl p-6 flex flex-col items-center justify-center gap-3">
                <div className="p-2 bg-white rounded-xl border-2 border-orange-500">
                  <QrSvg value={sampleScans[0]?.payload || 'TOPGO|DEMO|TG-KC8421'} size={136} className="border-0 p-1" />
                </div>
                <span className="text-xs text-slate-300">
                  Align customer QR code within frame · Tap a sample below to simulate scan
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto">
                {sampleScans.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setShowScanner(false);
                      handleVerify(s.payload);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs font-mono font-semibold rounded-lg border hover:opacity-85 ${s.tone}`}
                  >
                    Simulate Scan: {s.label}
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
