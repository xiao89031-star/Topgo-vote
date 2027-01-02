import React, { useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  Power,
  X,
  Ticket,
} from 'lucide-react';
import { useLoyalty } from '../../../context/LoyaltyContext';
import { LoyaltyRewardStatus, LoyaltyVoucherStatus } from '../../../types/loyalty';

export const RewardsAndRedemptionSection: React.FC = () => {
  const { rewards, reviewLoyaltyReward } = useLoyalty();
  const [statusFilter, setStatusFilter] = useState<'all' | LoyaltyRewardStatus>('all');
  const [search, setSearch] = useState('');
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rewards.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.merchantName.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [rewards, statusFilter, search]);

  const badgeStyle: Record<LoyaltyRewardStatus, { label: string; cls: string }> = {
    draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
    pending_approval: {
      label: 'Pending Approval',
      cls: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    approved: { label: 'Approved', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    rejected: { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    inactive: { label: 'Inactive', cls: 'bg-slate-100 text-slate-500 border-slate-200' },
  };

  const runAction = (
    id: string,
    action: 'approve' | 'reject' | 'activate' | 'deactivate',
    reason?: string
  ) => {
    const res = reviewLoyaltyReward(id, action, reason);
    setNotice(res.message);
    setTimeout(() => setNotice(null), 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Rewards &amp; Redemption
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Review, approve, reject, activate, and deactivate merchant loyalty rewards.
        </p>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{notice}</span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reward name or merchant..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | LoyaltyRewardStatus)}
          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="inactive">Inactive</option>
          <option value="rejected">Rejected</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Reward Name</th>
                <th className="py-3 px-4 font-medium">Merchant</th>
                <th className="py-3 px-4 font-medium text-right">Points</th>
                <th className="py-3 px-4 font-medium text-right">Original Price</th>
                <th className="py-3 px-4 font-medium text-right">Total / Avail</th>
                <th className="py-3 px-4 font-medium text-right">Redeemed</th>
                <th className="py-3 px-4 font-medium">Validity Period</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={r.imageUrl}
                        alt={r.name}
                        className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate max-w-[200px]">
                          {r.name}
                        </div>
                        <div className="text-[11px] text-slate-500">{r.category}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{r.merchantName}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-orange-700">
                    {r.requiredPoints.toLocaleString()} pts
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-700">
                    ${r.originalPrice.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-700">
                    {r.totalQuantity} / <strong className="text-slate-900">{r.availableQuantity}</strong>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                    {r.redemptionCount}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                    {r.validFrom} → {r.validUntil}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${
                        badgeStyle[r.status].cls
                      }`}
                    >
                      {badgeStyle[r.status].label}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                      {r.status === 'pending_approval' && (
                        <>
                          <button
                            type="button"
                            onClick={() => runAction(r.id, 'approve')}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-md"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTargetId(r.id);
                              setRejectReason('');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-md"
                          >
                            <XCircle className="w-3 h-3" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}
                      {r.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => runAction(r.id, 'deactivate')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-md"
                        >
                          <Power className="w-3 h-3" />
                          <span>Deactivate</span>
                        </button>
                      )}
                      {r.status === 'inactive' && (
                        <button
                          type="button"
                          onClick={() => runAction(r.id, 'activate')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-md"
                        >
                          <Power className="w-3 h-3" />
                          <span>Activate</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {rejectTargetId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Reject Loyalty Reward</h3>
              <button
                type="button"
                onClick={() => setRejectTargetId(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Rejection Reason
              </label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain what the merchant should adjust..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTargetId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  runAction(rejectTargetId, 'reject', rejectReason);
                  setRejectTargetId(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const LoyaltyVouchersSection: React.FC = () => {
  const { vouchers } = useLoyalty();
  const [statusFilter, setStatusFilter] = useState<'all' | LoyaltyVoucherStatus>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vouchers.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.code.toLowerCase().includes(q) ||
        v.userName.toLowerCase().includes(q) ||
        v.merchantName.toLowerCase().includes(q) ||
        v.rewardName.toLowerCase().includes(q)
      );
    });
  }, [vouchers, statusFilter, search]);

  const badge: Record<LoyaltyVoucherStatus, string> = {
    available: 'bg-orange-50 text-orange-700 border-orange-200',
    redeemed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    expired: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Loyalty Voucher Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Vouchers redeemed with Platform Points (<span className="font-mono">LY-*</span>). Completely separate from Campaign Coupons (<span className="font-mono">TG-*</span>).
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 border border-orange-200 rounded-lg text-xs font-semibold text-orange-700 shrink-0">
          <Ticket className="w-3.5 h-3.5" />
          <span>{vouchers.length} Loyalty Vouchers</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'available', 'redeemed', 'expired'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize border transition-colors ${
              statusFilter === st
                ? 'bg-orange-600 text-white border-orange-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st} ({st === 'all' ? vouchers.length : vouchers.filter((v) => v.status === st).length})
          </button>
        ))}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, user, merchant, reward..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Voucher Code</th>
                <th className="py-3 px-4 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Merchant</th>
                <th className="py-3 px-4 font-medium">Reward</th>
                <th className="py-3 px-4 font-medium text-right">Points Used</th>
                <th className="py-3 px-4 font-medium">Created Date</th>
                <th className="py-3 px-4 font-medium">Expiry Date</th>
                <th className="py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{v.code}</td>
                  <td className="py-3 px-4 text-slate-800 font-medium">{v.userName}</td>
                  <td className="py-3 px-4 text-slate-700">{v.merchantName}</td>
                  <td className="py-3 px-4 text-slate-800">{v.rewardName}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-orange-700">
                    {v.pointsUsed.toLocaleString()} pts
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                    {v.createdAt.slice(0, 10)}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                    {v.expiryDate}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold capitalize ${badge[v.status]}`}
                    >
                      {v.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No Loyalty Vouchers match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
