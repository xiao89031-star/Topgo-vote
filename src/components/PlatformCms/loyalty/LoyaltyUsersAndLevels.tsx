import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  History,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useLoyalty } from '../../../context/LoyaltyContext';
import {
  LoyaltyMembershipLevel,
  LoyaltyTransactionType,
  LoyaltyUserProfile,
} from '../../../types/loyalty';

const txTypeDisplay = (type: LoyaltyTransactionType): string => {
  const map: Record<LoyaltyTransactionType, string> = {
    daily_checkin: 'Check-in',
    write_review: 'Review',
    upload_photos: 'Photo Upload',
    complete_booking: 'Booking',
    referral: 'Referral',
    campaign_reward: 'Campaign',
    reward_redemption: 'Reward Redemption',
    manual_add: 'Manual Adjustment',
    manual_deduct: 'Manual Adjustment',
  };
  return map[type] || type;
};

const formatDateTime = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace('T', ' ');
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
};

export const PointsLedgerSection: React.FC = () => {
  const { loyaltyUsers, transactions, getLevelForPoints, adjustUserPoints } = useLoyalty();

  // Filters for Transaction History
  const [userFilter, setUserFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [directionFilter, setDirectionFilter] = useState<'all' | 'earned' | 'redeemed'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Modals
  const [viewingUser, setViewingUser] = useState<LoyaltyUserProfile | null>(null);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustUserId, setAdjustUserId] = useState<string>(loyaltyUsers[0]?.userId || '');
  const [adjustType, setAdjustType] = useState<'add' | 'deduct'>('add');
  const [adjustAmount, setAdjustAmount] = useState('50');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustAdmin, setAdjustAdmin] = useState('Sreynich Lim');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const selectedAdjustUser = useMemo(
    () => loyaltyUsers.find((u) => u.userId === adjustUserId) || loyaltyUsers[0],
    [loyaltyUsers, adjustUserId]
  );

  // Latest transaction map per user
  const lastTxByUser = useMemo(() => {
    const map = new Map<string, { summary: string }>();
    const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
    for (const t of sorted) {
      if (!map.has(t.userId)) {
        const delta = t.pointsIn > 0 ? `+${t.pointsIn} pts` : `-${t.pointsOut} pts`;
        map.set(t.userId, { summary: `${delta} · ${t.label}` });
      }
    }
    return map;
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((t) => {
        if (userFilter !== 'all' && t.userId !== userFilter) return false;
        if (typeFilter !== 'all' && t.transactionType !== typeFilter) return false;
        if (directionFilter === 'earned' && t.pointsIn <= 0) return false;
        if (directionFilter === 'redeemed' && t.pointsOut <= 0) return false;
        const d = t.date.slice(0, 10);
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
        return true;
      });
  }, [transactions, userFilter, typeFilter, directionFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTx = filteredTransactions.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAdjustFor = (user?: LoyaltyUserProfile) => {
    setFeedback(null);
    setAdjustUserId(user?.userId || loyaltyUsers[0]?.userId || '');
    setAdjustType('add');
    setAdjustAmount('50');
    setAdjustReason('');
    setAdjustOpen(true);
  };

  const handleConfirmAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdjustUser) return;
    const res = adjustUserPoints({
      userId: selectedAdjustUser.userId,
      adjustmentType: adjustType,
      amount: Number(adjustAmount),
      reason: adjustReason,
      adminName: adjustAdmin,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setAdjustOpen(false);
      setAdjustReason('');
      setAdjustAmount('50');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Points Ledger</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Inspect user balances, filter full transaction logs, and perform manual point
            adjustments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAdjustFor()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Adjust Points</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2 border ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Card 1: Member Balances */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">
            Member Balances{' '}
            <span className="font-normal text-slate-500">({loyaltyUsers.length})</span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500">
              <tr>
                <th className="py-3 px-5 font-medium">User Name</th>
                <th className="py-3 px-3 font-medium">User ID</th>
                <th className="py-3 px-3 font-medium text-right">Available Points</th>
                <th className="py-3 px-3 font-medium text-right">Total Earned</th>
                <th className="py-3 px-3 font-medium text-right">Total Redeemed</th>
                <th className="py-3 px-4 font-medium">Last Transaction</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loyaltyUsers.map((u) => {
                const lastTx = lastTxByUser.get(u.userId);
                return (
                  <tr key={u.userId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-slate-900 whitespace-nowrap">
                      {u.userName}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-400 whitespace-nowrap">
                      {u.userId}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-600 whitespace-nowrap">
                      {u.platformPointsBalance.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-700 whitespace-nowrap">
                      {u.totalPointsEarned.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-700 whitespace-nowrap">
                      {u.totalPointsRedeemed.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-[300px] truncate">
                      {lastTx?.summary || '—'}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setViewingUser(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-semibold text-xs transition-colors"
                        >
                          <History className="w-3.5 h-3.5 text-slate-400" />
                          <span>Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openAdjustFor(u)}
                          className="inline-flex items-center px-2.5 py-1.5 rounded-lg border border-orange-200 bg-orange-50/50 text-orange-600 hover:bg-orange-50 font-semibold text-xs transition-colors"
                        >
                          Adjust
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Card 2: Transaction History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-bold text-slate-900">
              Transaction History{' '}
              <span className="font-normal text-slate-500">({filteredTransactions.length})</span>
            </h2>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={userFilter}
              onChange={(e) => {
                setUserFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            >
              <option value="all">All Users</option>
              {loyaltyUsers.map((u) => (
                <option key={u.userId} value={u.userId}>
                  {u.userName}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            >
              <option value="all">All Transaction Types</option>
              <option value="daily_checkin">Check-in</option>
              <option value="write_review">Review</option>
              <option value="upload_photos">Photo Upload</option>
              <option value="complete_booking">Booking</option>
              <option value="referral">Referral</option>
              <option value="campaign_reward">Campaign</option>
              <option value="reward_redemption">Reward Redemption</option>
              <option value="manual_add">Manual Add</option>
              <option value="manual_deduct">Manual Deduct</option>
            </select>

            <select
              value={directionFilter}
              onChange={(e) => {
                setDirectionFilter(e.target.value as 'all' | 'earned' | 'redeemed');
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            >
              <option value="all">Earned &amp; Redeemed</option>
              <option value="earned">Earned Only (+)</option>
              <option value="redeemed">Redeemed Only (-)</option>
            </select>

            <div className="inline-flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter from date"
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
              />
              <span className="text-slate-400">–</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter to date"
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
              />
            </div>

            {(userFilter !== 'all' ||
              typeFilter !== 'all' ||
              directionFilter !== 'all' ||
              dateFrom ||
              dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setUserFilter('all');
                  setTypeFilter('all');
                  setDirectionFilter('all');
                  setDateFrom('');
                  setDateTo('');
                  setPage(1);
                }}
                className="text-xs font-semibold text-orange-600 hover:text-orange-700 px-2"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500">
              <tr>
                <th className="py-3 px-5 font-medium">Date</th>
                <th className="py-3 px-3 font-medium">User</th>
                <th className="py-3 px-3 font-medium">Transaction Type</th>
                <th className="py-3 px-4 font-medium">Description</th>
                <th className="py-3 px-3 font-medium text-right">Points</th>
                <th className="py-3 px-5 font-medium text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedTx.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-5 font-mono text-slate-500 whitespace-nowrap">
                    {formatDateTime(t.date)}
                  </td>
                  <td className="py-3 px-3 font-bold text-slate-900 whitespace-nowrap">
                    {t.userName}
                  </td>
                  <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                    {txTypeDisplay(t.transactionType)}
                  </td>
                  <td className="py-3 px-4 text-slate-700">
                    <div>{t.label}</div>
                    {t.adminName && (
                      <div className="text-[11px] text-slate-400">
                        By {t.adminName}: {t.reason}
                      </div>
                    )}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono font-bold whitespace-nowrap ${
                      t.pointsIn > 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {t.pointsIn > 0 ? `+${t.pointsIn}` : `-${t.pointsOut}`}
                  </td>
                  <td className="py-3 px-5 text-right font-mono text-slate-800 whitespace-nowrap">
                    {t.newBalance.toLocaleString()}
                  </td>
                </tr>
              ))}
              {pagedTx.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No transactions match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filteredTransactions.length > pageSize && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {(safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredTransactions.length)} of{' '}
              {filteredTransactions.length}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono px-2">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Details Modal */}
      {viewingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{viewingUser.userName}</h3>
                <div className="text-xs font-mono text-slate-400">{viewingUser.userId}</div>
              </div>
              <button
                type="button"
                onClick={() => setViewingUser(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs bg-slate-50 rounded-xl p-4 border border-slate-100">
              <div>
                <dt className="text-slate-500">Available Points</dt>
                <dd className="font-mono font-bold text-emerald-600 text-sm mt-0.5">
                  {viewingUser.platformPointsBalance.toLocaleString()} pts
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Membership Tier</dt>
                <dd className="font-semibold text-slate-900 text-sm mt-0.5">
                  {getLevelForPoints(viewingUser.totalPointsEarned)?.name || 'Bronze'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Total Earned</dt>
                <dd className="font-mono text-slate-800 mt-0.5">
                  {viewingUser.totalPointsEarned.toLocaleString()} pts
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Total Redeemed</dt>
                <dd className="font-mono text-slate-800 mt-0.5">
                  {viewingUser.totalPointsRedeemed.toLocaleString()} pts
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Phone</dt>
                <dd className="font-mono text-slate-700 mt-0.5">{viewingUser.phone}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Current Streak</dt>
                <dd className="font-mono text-slate-700 mt-0.5">
                  {viewingUser.currentStreak} days
                </dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const u = viewingUser;
                  setViewingUser(null);
                  setUserFilter(u.userId);
                  setPage(1);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                Filter Ledger
              </button>
              <button
                type="button"
                onClick={() => {
                  const u = viewingUser;
                  setViewingUser(null);
                  openAdjustFor(u);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg"
              >
                Adjust Points
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Adjust Points Modal */}
      {adjustOpen && selectedAdjustUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmAdjust}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Manual Points Adjustment</h3>
              <button
                type="button"
                onClick={() => setAdjustOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Member *</label>
              <select
                value={adjustUserId}
                onChange={(e) => setAdjustUserId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              >
                {loyaltyUsers.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.userName} ({u.platformPointsBalance.toLocaleString()} pts)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Adjustment Type *
                </label>
                <select
                  value={adjustType}
                  onChange={(e) => setAdjustType(e.target.value as 'add' | 'deduct')}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  <option value="add">Add Points (+)</option>
                  <option value="deduct">Deduct Points (-)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Amount *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Admin Name *</label>
              <input
                type="text"
                required
                value={adjustAdmin}
                onChange={(e) => setAdjustAdmin(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reason *</label>
              <textarea
                rows={3}
                required
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="Explain the reason for this manual points adjustment..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100 flex items-center justify-between">
              <span>New balance preview</span>
              <strong
                className={`font-mono ${
                  adjustType === 'deduct' &&
                  selectedAdjustUser.platformPointsBalance - Math.max(0, Math.floor(Number(adjustAmount) || 0)) < 0
                    ? 'text-rose-600'
                    : 'text-slate-900'
                }`}
              >
                {(adjustType === 'add'
                  ? selectedAdjustUser.platformPointsBalance +
                    Math.max(0, Math.floor(Number(adjustAmount) || 0))
                  : selectedAdjustUser.platformPointsBalance -
                    Math.max(0, Math.floor(Number(adjustAmount) || 0))
                ).toLocaleString()}{' '}
                pts
              </strong>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAdjustOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg"
              >
                Confirm Adjustment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const MembershipManagementSection: React.FC = () => {
  const {
    loyaltyUsers,
    membershipLevels,
    getLevelForPoints,
    saveMembershipLevel,
    deleteMembershipLevel,
    toggleMembershipLevel,
  } = useLoyalty();

  const [editing, setEditing] = useState<{
    id?: string;
    name: string;
    requiredPoints: number;
    benefitsText: string;
    displayOrder: number;
    enabled: boolean;
    color: LoyaltyMembershipLevel['color'];
  } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const sorted = useMemo(
    () => [...membershipLevels].sort((a, b) => a.displayOrder - b.displayOrder),
    [membershipLevels]
  );

  // Count how many users currently belong to each tier
  const memberCountByLevel = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const u of loyaltyUsers) {
      const lvl = getLevelForPoints(u.totalPointsEarned);
      if (lvl) counts[lvl.id] = (counts[lvl.id] || 0) + 1;
    }
    return counts;
  }, [loyaltyUsers, getLevelForPoints]);

  const dotClass: Record<LoyaltyMembershipLevel['color'], string> = {
    slate: 'bg-slate-400',
    amber: 'bg-amber-500',
    orange: 'bg-orange-500',
    emerald: 'bg-emerald-500',
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = saveMembershipLevel({
      id: editing.id,
      name: editing.name.trim(),
      requiredPoints: Math.max(0, Math.floor(editing.requiredPoints || 0)),
      benefits: editing.benefitsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      displayOrder: Math.max(1, Math.floor(editing.displayOrder || 1)),
      enabled: editing.enabled,
      color: editing.color,
    });
    setMsg({ ok: res.ok, text: res.message });
    if (res.ok) setEditing(null);
  };

  const tierNamesSummary = sorted.map((l) => l.name).join(', ');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Membership Management
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure {tierNamesSummary} tiers, point thresholds, benefits, and order.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              name: '',
              requiredPoints: 2500,
              benefitsText: '',
              displayOrder: membershipLevels.length + 1,
              enabled: true,
              color: 'orange',
            })
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Tier</span>
        </button>
      </div>

      {msg && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2 border ${
            msg.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {msg.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Unified Card Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="py-3.5 px-6 w-[24%]">Tier</th>
                <th className="py-3.5 px-4 w-[16%]">Threshold</th>
                <th className="py-3.5 px-4">Benefits</th>
                <th className="py-3.5 px-6 text-right w-[18%]">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sorted.map((lvl) => {
                const count = memberCountByLevel[lvl.id] || 0;
                return (
                  <tr key={lvl.id} className="hover:bg-slate-50/40 transition-colors">
                    <td className="py-5 px-6 align-top">
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${dotClass[lvl.color]}`}
                        />
                        <div>
                          <div className="text-sm font-bold text-slate-900">{lvl.name}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Order: {lvl.displayOrder} · {count} {count === 1 ? 'member' : 'members'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-5 px-4 align-top whitespace-nowrap">
                      <span className="text-sm font-mono font-bold text-slate-900">
                        {lvl.requiredPoints.toLocaleString()}
                      </span>{' '}
                      <span className="text-xs text-slate-500">pts</span>
                    </td>

                    <td className="py-5 px-4 align-top">
                      <ul className="space-y-1.5 text-xs text-slate-600">
                        {lvl.benefits.map((b, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-slate-400 leading-none mt-1">•</span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </td>

                    <td className="py-5 px-6 align-top">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              id: lvl.id,
                              name: lvl.name,
                              requiredPoints: lvl.requiredPoints,
                              benefitsText: lvl.benefits.join('\n'),
                              displayOrder: lvl.displayOrder,
                              enabled: lvl.enabled,
                              color: lvl.color,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          role="switch"
                          aria-label={`Toggle ${lvl.name}`}
                          aria-checked={lvl.enabled}
                          onClick={() => toggleMembershipLevel(lvl.id)}
                          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
                            lvl.enabled ? 'bg-orange-500' : 'bg-slate-200'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                              lvl.enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit / Create Tier Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editing.id ? `Edit ${editing.name} Tier` : 'Create Membership Tier'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Tier Name *</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Threshold (pts)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.requiredPoints}
                  onChange={(e) =>
                    setEditing({ ...editing, requiredPoints: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  min={1}
                  value={editing.displayOrder}
                  onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Color Marker</label>
              <select
                value={editing.color}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    color: e.target.value as LoyaltyMembershipLevel['color'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="orange">Orange</option>
                <option value="slate">Slate</option>
                <option value="amber">Amber</option>
                <option value="emerald">Emerald</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Benefits (one per line)
              </label>
              <textarea
                rows={4}
                value={editing.benefitsText}
                onChange={(e) => setEditing({ ...editing, benefitsText: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              {editing.id && membershipLevels.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    const res = deleteMembershipLevel(editing.id!);
                    setMsg({ ok: res.ok, text: res.message });
                    if (res.ok) setEditing(null);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg"
                >
                  Save Tier
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
