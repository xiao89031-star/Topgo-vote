import React, { useMemo, useState } from 'react';
import {
  Gift,
  Plus,
  Edit3,
  Eye,
  Power,
  Ticket,
  CheckCircle2,
  AlertCircle,
  QrCode,
  Search,
  BarChart3,
  X,
  Send,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useTopGo } from '../../../context/TopGoContext';
import { useLoyalty } from '../../../context/LoyaltyContext';
import {
  LoyaltyReward,
  LoyaltyRewardStatus,
  LoyaltyVoucher,
  LoyaltyVoucherStatus,
} from '../../../types/loyalty';
import { CAMPAIGN_IMAGE_PRESETS, toIsoDate } from '../../MerchantApp/helpers';

export type MerchantLoyaltySubView = 'dashboard' | 'rewards' | 'vouchers' | 'analytics';

interface MerchantLoyaltyViewProps {
  subView: MerchantLoyaltySubView;
  onSubViewChange: (sub: MerchantLoyaltySubView) => void;
}

const REWARD_CATEGORIES = [
  'Coffee & Cafe',
  'Bakery',
  'Tea & Dessert',
  'Dining',
  'Beauty & Wellness',
  'Electronics',
  'Lifestyle',
];

export const MerchantLoyaltyView: React.FC<MerchantLoyaltyViewProps> = ({
  subView,
  onSubViewChange,
}) => {
  const { activeMerchant } = useTopGo();
  const {
    rewards,
    vouchers,
    saveMerchantReward,
    setMerchantRewardActive,
    verifyLoyaltyVoucher,
    confirmLoyaltyVoucherRedemption,
  } = useLoyalty();

  // Strict Merchant Data Isolation
  const myRewards = useMemo(
    () => rewards.filter((r) => r.merchantId === activeMerchant.id),
    [rewards, activeMerchant.id]
  );
  const myVouchers = useMemo(
    () => vouchers.filter((v) => v.merchantId === activeMerchant.id),
    [vouchers, activeMerchant.id]
  );

  // Shared UI states
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [rewardStatusFilter, setRewardStatusFilter] = useState<'all' | LoyaltyRewardStatus>('all');
  const [viewingReward, setViewingReward] = useState<LoyaltyReward | null>(null);
  const [editingReward, setEditingReward] = useState<{
    id?: string;
    name: string;
    description: string;
    imageUrl: string;
    category: string;
    originalPrice: string;
    requiredPoints: string;
    totalQuantity: string;
    validFrom: string;
    validUntil: string;
    applicableBranches: string;
    howToRedeem: string;
  } | null>(null);

  // Voucher verification state
  const [voucherCodeInput, setVoucherCodeInput] = useState('');
  const [voucherSearch, setVoucherSearch] = useState('');
  const [voucherStatusFilter, setVoucherStatusFilter] = useState<'all' | LoyaltyVoucherStatus>('all');
  const [verifiedVoucher, setVerifiedVoucher] = useState<LoyaltyVoucher | null>(null);
  const [verifyFeedback, setVerifyFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [showQrScannerMock, setShowQrScannerMock] = useState(false);

  const showToast = (ok: boolean, text: string) => {
    setNotice({ ok, text });
    setTimeout(() => setNotice(null), 3000);
  };

  const openNewRewardModal = () => {
    const today = toIsoDate(new Date());
    const nextQuarter = new Date();
    nextQuarter.setDate(nextQuarter.getDate() + 90);
    setEditingReward({
      name: '',
      description: '',
      imageUrl: activeMerchant.avatarUrl || CAMPAIGN_IMAGE_PRESETS[0].url,
      category: 'Coffee & Cafe',
      originalPrice: '6',
      requiredPoints: '200',
      totalQuantity: '50',
      validFrom: today,
      validUntil: toIsoDate(nextQuarter),
      applicableBranches: activeMerchant.address,
      howToRedeem: 'Present this Loyalty Voucher QR code at the counter before ordering.',
    });
  };

  const openEditRewardModal = (r: LoyaltyReward) => {
    setEditingReward({
      id: r.id,
      name: r.name,
      description: r.description,
      imageUrl: r.imageUrl,
      category: r.category,
      originalPrice: String(r.originalPrice),
      requiredPoints: String(r.requiredPoints),
      totalQuantity: String(r.totalQuantity),
      validFrom: r.validFrom,
      validUntil: r.validUntil,
      applicableBranches: r.applicableBranches,
      howToRedeem: r.howToRedeem,
    });
  };

  const handleSaveReward = (submitForApproval: boolean) => {
    if (!editingReward) return;
    const res = saveMerchantReward({
      id: editingReward.id,
      merchantId: activeMerchant.id,
      merchantName: activeMerchant.name,
      name: editingReward.name,
      description: editingReward.description,
      imageUrl: editingReward.imageUrl,
      category: editingReward.category,
      originalPrice: Number(editingReward.originalPrice) || 0,
      requiredPoints: Number(editingReward.requiredPoints) || 0,
      totalQuantity: Number(editingReward.totalQuantity) || 0,
      validFrom: editingReward.validFrom,
      validUntil: editingReward.validUntil,
      applicableBranches: editingReward.applicableBranches,
      howToRedeem: editingReward.howToRedeem,
      submitForApproval,
    });
    showToast(res.ok, res.message);
    if (res.ok) setEditingReward(null);
  };

  const handleVerify = (codeOverride?: string) => {
    const targetCode = codeOverride ?? voucherCodeInput;
    const res = verifyLoyaltyVoucher(targetCode, activeMerchant.id);
    setVerifyFeedback({ ok: res.ok, text: res.message });
    setVerifiedVoucher(res.voucher || null);
  };

  const handleConfirmRedeem = () => {
    if (!verifiedVoucher) return;
    const res = confirmLoyaltyVoucherRedemption(
      verifiedVoucher.code,
      activeMerchant.id,
      `${activeMerchant.ownerName} (Merchant Staff)`
    );
    setVerifyFeedback({ ok: res.ok, text: res.message });
    if (res.voucher) setVerifiedVoucher(res.voucher);
    if (res.ok) setVoucherCodeInput('');
  };

  const statusBadge: Record<LoyaltyRewardStatus, { label: string; cls: string }> = {
    draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
    pending_approval: {
      label: 'Pending Approval',
      cls: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    approved: { label: 'Approved', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    rejected: { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    inactive: { label: 'Inactive', cls: 'bg-slate-100 text-slate-500 border-slate-200' },
  };

  const activeRewardsCount = myRewards.filter((r) => r.status === 'approved').length;
  const availableVouchersCount = myVouchers.filter((v) => v.status === 'available').length;
  const redeemedVouchersCount = myVouchers.filter((v) => v.status === 'redeemed').length;

  const filteredRewards = myRewards.filter(
    (r) => rewardStatusFilter === 'all' || r.status === rewardStatusFilter
  );

  const filteredVouchers = myVouchers.filter((v) => {
    if (voucherStatusFilter !== 'all' && v.status !== voucherStatusFilter) return false;
    const q = voucherSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      v.code.toLowerCase().includes(q) ||
      v.userName.toLowerCase().includes(q) ||
      v.rewardName.toLowerCase().includes(q)
    );
  });

  const popularRewards = useMemo(
    () =>
      [...myRewards]
        .sort((a, b) => b.redemptionCount - a.redemptionCount)
        .slice(0, 5),
    [myRewards]
  );
  const maxPop = Math.max(1, ...popularRewards.map((r) => r.redemptionCount));

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2 border ${
            notice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* A. MERCHANT DASHBOARD */}
      {subView === 'dashboard' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Loyalty Dashboard
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Platform Points rewards &amp; voucher performance for{' '}
                <span className="font-semibold text-slate-900">{activeMerchant.name}</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewRewardModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Reward</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Loyalty Rewards', value: myRewards.length, tone: 'text-slate-900', bg: 'bg-slate-100 text-slate-600', Icon: Gift },
              { label: 'Active Rewards', value: activeRewardsCount, tone: 'text-emerald-700', bg: 'bg-emerald-50 text-emerald-700', Icon: CheckCircle2 },
              { label: 'Total Vouchers', value: myVouchers.length, tone: 'text-slate-900', bg: 'bg-orange-50 text-orange-600', Icon: Ticket },
              { label: 'Redeemed Vouchers', value: redeemedVouchersCount, tone: 'text-emerald-700', bg: 'bg-emerald-50 text-emerald-700', Icon: ShieldCheck },
              { label: 'Available Vouchers', value: availableVouchersCount, tone: 'text-orange-700', bg: 'bg-orange-50 text-orange-600', Icon: QrCode },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-2"
              >
                <div>
                  <div className="text-xs text-slate-500 font-medium">{kpi.label}</div>
                  <div className={`text-2xl font-bold font-mono mt-1 ${kpi.tone}`}>
                    {kpi.value}
                  </div>
                </div>
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${kpi.bg}`}>
                  <kpi.Icon className="w-4 h-4" />
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => onSubViewChange('rewards')}
              className="text-left bg-white border border-slate-200 hover:border-orange-300 rounded-xl p-5 space-y-1 transition-colors"
            >
              <div className="text-sm font-bold text-slate-900">Manage My Loyalty Rewards →</div>
              <div className="text-xs text-slate-500">
                Create rewards, submit for Platform Admin approval, and manage stock.
              </div>
            </button>
            <button
              type="button"
              onClick={() => onSubViewChange('vouchers')}
              className="text-left bg-white border border-slate-200 hover:border-orange-300 rounded-xl p-5 space-y-1 transition-colors"
            >
              <div className="text-sm font-bold text-slate-900">Verify &amp; Redeem Vouchers →</div>
              <div className="text-xs text-slate-500">
                Scan QR codes or enter Loyalty Voucher codes (<span className="font-mono">LY-*</span>) issued only for your store.
              </div>
            </button>
          </div>
        </div>
      )}

      {/* B. MY LOYALTY REWARDS */}
      {subView === 'rewards' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                My Loyalty Rewards
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                New rewards require Platform Admin approval before appearing in the User App.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewRewardModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Reward</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['all', 'approved', 'pending_approval', 'draft', 'inactive', 'rejected'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setRewardStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    rewardStatusFilter === st
                      ? 'bg-orange-600 text-white border-orange-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {st === 'all' ? 'All' : statusBadge[st].label}
                </button>
              )
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4 font-medium">Reward</th>
                    <th className="py-3 px-4 font-medium text-right">Points</th>
                    <th className="py-3 px-4 font-medium text-right">Original Price</th>
                    <th className="py-3 px-4 font-medium text-right">Avail / Total</th>
                    <th className="py-3 px-4 font-medium">Validity</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRewards.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={r.imageUrl}
                            alt={r.name}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <div className="font-semibold text-slate-900">{r.name}</div>
                            <div className="text-[11px] text-slate-500">{r.category}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-orange-700">
                        {r.requiredPoints.toLocaleString()} pts
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700">
                        ${r.originalPrice.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-700">
                        <strong className="text-slate-900">{r.availableQuantity}</strong> / {r.totalQuantity}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {r.validFrom} → {r.validUntil}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${
                            statusBadge[r.status].cls
                          }`}
                        >
                          {statusBadge[r.status].label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingReward(r)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                            title="View Reward"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditRewardModal(r)}
                            className="p-1.5 text-orange-600 hover:bg-orange-50 rounded-md"
                            title="Edit Reward"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {(r.status === 'approved' || r.status === 'inactive') && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = setMerchantRewardActive(
                                  r.id,
                                  activeMerchant.id,
                                  r.status !== 'approved'
                                );
                                showToast(res.ok, res.message);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md"
                            >
                              <Power className="w-3 h-3" />
                              <span>{r.status === 'approved' ? 'Deactivate' : 'Activate'}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredRewards.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        No loyalty rewards found for {activeMerchant.name}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* C. LOYALTY VOUCHER MANAGEMENT */}
      {subView === 'vouchers' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Loyalty Voucher Verification
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Scan QR or enter a Loyalty Voucher code (<span className="font-mono">LY-*</span>). You can only verify and redeem vouchers issued for{' '}
              <strong>{activeMerchant.name}</strong>.
            </p>
          </div>

          {/* Verify Desk */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <QrCode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={voucherCodeInput}
                  onChange={(e) => setVoucherCodeInput(e.target.value)}
                  placeholder="Enter voucher code (e.g., LY-KP4821)..."
                  className="w-full pl-9 pr-3 py-2.5 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowQrScannerMock(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg shrink-0"
              >
                <QrCode className="w-4 h-4" />
                <span>Scan QR Code</span>
              </button>
              <button
                type="button"
                onClick={() => handleVerify()}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Verify Voucher</span>
              </button>
            </div>

            {verifyFeedback && (
              <div
                className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2 border ${
                  verifyFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {verifyFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{verifyFeedback.text}</span>
              </div>
            )}

            {verifiedVoucher && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={verifiedVoucher.rewardImageUrl}
                    alt={verifiedVoucher.rewardName}
                    className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 text-xs space-y-0.5">
                    <div className="font-mono font-bold text-slate-900">{verifiedVoucher.code}</div>
                    <div className="font-semibold text-slate-800 truncate">{verifiedVoucher.rewardName}</div>
                    <div className="text-slate-500">
                      Customer: {verifiedVoucher.userName} · {verifiedVoucher.pointsUsed} pts · Expires {verifiedVoucher.expiryDate}
                    </div>
                  </div>
                </div>
                {verifiedVoucher.status === 'available' ? (
                  <button
                    type="button"
                    onClick={handleConfirmRedeem}
                    className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shrink-0"
                  >
                    Confirm Redemption
                  </button>
                ) : (
                  <span className="px-3 py-1 rounded-md border text-xs font-semibold capitalize bg-white text-slate-600 border-slate-200 shrink-0">
                    {verifiedVoucher.status}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Merchant Voucher Table */}
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'available', 'redeemed', 'expired'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setVoucherStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border ${
                  voucherStatusFilter === st
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            ))}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={voucherSearch}
                onChange={(e) => setVoucherSearch(e.target.value)}
                placeholder="Search my store's vouchers..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4 font-medium">Voucher Code</th>
                    <th className="py-3 px-4 font-medium">Customer</th>
                    <th className="py-3 px-4 font-medium">Reward</th>
                    <th className="py-3 px-4 font-medium text-right">Points Used</th>
                    <th className="py-3 px-4 font-medium">Expiry</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVouchers.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{v.code}</td>
                      <td className="py-3 px-4 text-slate-800">{v.userName}</td>
                      <td className="py-3 px-4 text-slate-800">{v.rewardName}</td>
                      <td className="py-3 px-4 text-right font-mono text-orange-700 font-semibold">
                        {v.pointsUsed} pts
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">{v.expiryDate}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold capitalize ${
                            v.status === 'available'
                              ? 'bg-orange-50 text-orange-700 border-orange-200'
                              : v.status === 'redeemed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {v.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setVoucherCodeInput(v.code);
                            handleVerify(v.code);
                          }}
                          className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredVouchers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500">
                        No vouchers found for {activeMerchant.name}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* D. MERCHANT ANALYTICS */}
      {subView === 'analytics' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Loyalty Analytics
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Most popular rewards and voucher redemption trends for {activeMerchant.name}.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Rewards', value: myRewards.length },
              {
                label: 'Total Redemptions',
                value: myRewards.reduce((s, r) => s + r.redemptionCount, 0),
              },
              { label: 'Available Vouchers', value: availableVouchersCount },
              { label: 'Redeemed Vouchers', value: redeemedVouchersCount },
            ].map((k) => (
              <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500">{k.label}</div>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <BarChart3 className="w-4 h-4 text-orange-600" />
                <span>Most Popular Rewards</span>
              </div>
              <div className="space-y-3">
                {popularRewards.map((r) => (
                  <div key={r.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 truncate">{r.name}</span>
                      <span className="font-mono font-bold text-slate-900 shrink-0 ml-2">
                        {r.redemptionCount} redeemed
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full"
                        style={{ width: `${Math.max(4, Math.round((r.redemptionCount / maxPop) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
                {popularRewards.length === 0 && (
                  <div className="text-xs text-slate-500 py-6 text-center">No reward data yet.</div>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="text-sm font-semibold text-slate-900">Redemption Trends (Last 6 Days)</div>
              <div className="h-44 flex items-end gap-3 pt-4">
                {[
                  { day: 'D-5', val: Math.max(1, redeemedVouchersCount) },
                  { day: 'D-4', val: Math.max(2, availableVouchersCount) },
                  { day: 'D-3', val: Math.max(1, redeemedVouchersCount + 1) },
                  { day: 'D-2', val: Math.max(3, availableVouchersCount + 1) },
                  { day: 'Yest', val: Math.max(2, redeemedVouchersCount + 2) },
                  { day: 'Today', val: Math.max(1, availableVouchersCount + redeemedVouchersCount) },
                ].map((b) => {
                  const maxVal = Math.max(4, availableVouchersCount + redeemedVouchersCount);
                  return (
                    <div key={b.day} className="flex-1 flex flex-col items-center gap-1.5">
                      <span className="text-[10px] font-mono text-slate-500">{b.val}</span>
                      <div className="w-full h-28 flex items-end">
                        <div
                          className="w-full bg-emerald-500 rounded-t-md"
                          style={{ height: `${Math.round((b.val / maxVal) * 100)}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-500">{b.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mock QR Scanner Modal */}
      {showQrScannerMock && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl text-center">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">QR Code Scanner Preview</h3>
              <button
                type="button"
                onClick={() => setShowQrScannerMock(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-square max-w-[200px] mx-auto rounded-2xl bg-slate-900 text-white flex flex-col items-center justify-center gap-2 border-4 border-orange-500/80">
              <QrCode className="w-12 h-12 text-orange-400" />
              <span className="text-[11px] text-slate-300">Camera frame preview</span>
            </div>
            <div className="text-xs text-slate-600">Select a store voucher below to simulate scan:</div>
            <div className="space-y-1.5">
              {myVouchers.filter((v) => v.status === 'available').slice(0, 3).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setVoucherCodeInput(v.code);
                    setShowQrScannerMock(false);
                    handleVerify(v.code);
                  }}
                  className="w-full px-3 py-2 text-xs font-mono font-semibold bg-orange-50 hover:bg-orange-100 text-orange-800 rounded-lg"
                >
                  Scan {v.code} — {v.rewardName}
                </button>
              ))}
              {myVouchers.filter((v) => v.status === 'available').length === 0 && (
                <div className="text-xs text-slate-400 py-2">No available vouchers to scan.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View Reward Modal */}
      {viewingReward && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">{viewingReward.name}</h3>
              <button
                type="button"
                onClick={() => setViewingReward(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={viewingReward.imageUrl}
              alt={viewingReward.name}
              className="w-full h-40 object-cover rounded-xl border border-slate-200"
            />
            <p className="text-xs text-slate-600">{viewingReward.description}</p>
            <dl className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div>
                <dt className="text-slate-500">Required Points</dt>
                <dd className="font-mono font-bold text-orange-700">{viewingReward.requiredPoints} pts</dd>
              </div>
              <div>
                <dt className="text-slate-500">Original Price</dt>
                <dd className="font-mono font-semibold text-slate-900">${viewingReward.originalPrice.toFixed(2)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Stock</dt>
                <dd className="font-mono text-slate-900">{viewingReward.availableQuantity} / {viewingReward.totalQuantity}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Validity</dt>
                <dd className="font-mono text-slate-900">{viewingReward.validFrom} → {viewingReward.validUntil}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Applicable Branches</dt>
                <dd className="text-slate-800">{viewingReward.applicableBranches}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">How to Redeem</dt>
                <dd className="text-slate-800">{viewingReward.howToRedeem}</dd>
              </div>
            </dl>
            {viewingReward.rejectionReason && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                <strong>Rejection Reason:</strong> {viewingReward.rejectionReason}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Reward Modal */}
      {editingReward && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingReward.id ? 'Edit Loyalty Reward' : 'Create Loyalty Reward'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingReward(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Reward Name *</label>
                <input
                  type="text"
                  value={editingReward.name}
                  onChange={(e) => setEditingReward({ ...editingReward, name: e.target.value })}
                  placeholder="e.g., Free Iced Matcha Latte"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingReward.description}
                  onChange={(e) => setEditingReward({ ...editingReward, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={editingReward.category}
                  onChange={(e) => setEditingReward({ ...editingReward, category: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  {REWARD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Original Price (USD) *</label>
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={editingReward.originalPrice}
                  onChange={(e) => setEditingReward({ ...editingReward, originalPrice: e.target.value })}
                  className="w-full px-3 py-2 font-mono border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Required Platform Points *
                </label>
                <input
                  type="number"
                  min={1}
                  value={editingReward.requiredPoints}
                  onChange={(e) => setEditingReward({ ...editingReward, requiredPoints: e.target.value })}
                  className="w-full px-3 py-2 font-mono border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Total Quantity *</label>
                <input
                  type="number"
                  min={1}
                  value={editingReward.totalQuantity}
                  onChange={(e) => setEditingReward({ ...editingReward, totalQuantity: e.target.value })}
                  className="w-full px-3 py-2 font-mono border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Valid From *</label>
                <input
                  type="date"
                  value={editingReward.validFrom}
                  onChange={(e) => setEditingReward({ ...editingReward, validFrom: e.target.value })}
                  className="w-full px-3 py-2 font-mono border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Valid Until *</label>
                <input
                  type="date"
                  value={editingReward.validUntil}
                  onChange={(e) => setEditingReward({ ...editingReward, validUntil: e.target.value })}
                  className="w-full px-3 py-2 font-mono border border-slate-200 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Applicable Branches</label>
                <input
                  type="text"
                  value={editingReward.applicableBranches}
                  onChange={(e) => setEditingReward({ ...editingReward, applicableBranches: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">How to Redeem</label>
                <textarea
                  rows={2}
                  value={editingReward.howToRedeem}
                  onChange={(e) => setEditingReward({ ...editingReward, howToRedeem: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1.5">Reward Image</label>
                <div className="flex flex-wrap gap-2">
                  {CAMPAIGN_IMAGE_PRESETS.slice(0, 5).map((p) => (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => setEditingReward({ ...editingReward, imageUrl: p.url })}
                      className={`w-14 h-12 rounded-lg overflow-hidden border-2 ${
                        editingReward.imageUrl === p.url
                          ? 'border-orange-600'
                          : 'border-slate-200'
                      }`}
                    >
                      <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingReward(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveReward(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft</span>
              </button>
              <button
                type="button"
                onClick={() => handleSaveReward(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit for Approval</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
