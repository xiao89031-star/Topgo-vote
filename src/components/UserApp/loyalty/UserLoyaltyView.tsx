import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Coins,
  Gift,
  Ticket,
  Award,
  Check,
  ChevronRight,
  Search,
  Copy,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useTopGo } from '../../../context/TopGoContext';
import { useLoyalty } from '../../../context/LoyaltyContext';
import { LoyaltyReward, LoyaltyVoucherStatus } from '../../../types/loyalty';
import { QrSvg } from '../../shared/QrSvg';

export type UserLoyaltyTab =
  | 'dashboard'
  | 'checkin'
  | 'points'
  | 'rewards'
  | 'vouchers'
  | 'membership';

interface UserLoyaltyViewProps {
  initialTab?: UserLoyaltyTab;
}

export const UserLoyaltyView: React.FC<UserLoyaltyViewProps> = ({
  initialTab = 'dashboard',
}) => {
  const { user } = useTopGo();
  const {
    settings,
    checkinConfig,
    loyaltyUsers,
    transactions,
    membershipLevels,
    rewards,
    vouchers,
    cambodiaToday,
    getLevelForPoints,
    getNextLevelForPoints,
    getCheckinStateForUser,
    performDailyCheckin,
    redeemLoyaltyReward,
  } = useLoyalty();

  const [tab, setTab] = useState<UserLoyaltyTab>(initialTab);
  const [rewardSearch, setRewardSearch] = useState('');
  const [rewardCategory, setRewardCategory] = useState('All');
  const [selectedReward, setSelectedReward] = useState<LoyaltyReward | null>(null);
  const [confirmRedeem, setConfirmRedeem] = useState(false);
  const [voucherFilter, setVoucherFilter] = useState<LoyaltyVoucherStatus>('available');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const profile = loyaltyUsers.find((u) => u.userId === user.id) || loyaltyUsers[0];
  const currentLevel = getLevelForPoints(profile.totalPointsEarned);
  const nextLevel = getNextLevelForPoints(profile.totalPointsEarned);
  const checkinState = getCheckinStateForUser(profile.userId);

  const myTransactions = useMemo(
    () => transactions.filter((t) => t.userId === profile.userId),
    [transactions, profile.userId]
  );
  const approvedRewards = useMemo(
    () => rewards.filter((r) => r.status === 'approved'),
    [rewards]
  );
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(approvedRewards.map((r) => r.category)))],
    [approvedRewards]
  );
  const filteredRewards = approvedRewards.filter((r) => {
    if (rewardCategory !== 'All' && r.category !== rewardCategory) return false;
    const q = rewardSearch.trim().toLowerCase();
    if (!q) return true;
    return r.name.toLowerCase().includes(q) || r.merchantName.toLowerCase().includes(q);
  });

  const myVouchers = useMemo(
    () => vouchers.filter((v) => v.userId === profile.userId),
    [vouchers, profile.userId]
  );
  const visibleVouchers = myVouchers.filter((v) => v.status === voucherFilter);

  const progressPct = nextLevel
    ? Math.min(
        100,
        Math.round(
          ((profile.totalPointsEarned - (currentLevel?.requiredPoints || 0)) /
            Math.max(1, nextLevel.requiredPoints - (currentLevel?.requiredPoints || 0))) *
            100
        )
      )
    : 100;

  const handleCheckin = () => {
    const res = performDailyCheckin(profile.userId);
    setFeedback({ ok: res.ok, text: res.message });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleRedeem = () => {
    if (!selectedReward) return;
    const res = redeemLoyaltyReward(profile.userId, selectedReward.id);
    setFeedback({ ok: res.ok, text: res.message });
    setConfirmRedeem(false);
    if (res.ok) {
      setSelectedReward(null);
      setVoucherFilter('available');
      setTab('vouchers');
    }
  };

  const handleCopy = (code: string) => {
    try {
      navigator.clipboard?.writeText(code);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const tabs: { id: UserLoyaltyTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Overview', Icon: Coins },
    { id: 'checkin', label: 'Check-in', Icon: CalendarCheck },
    { id: 'points', label: 'Points', Icon: Coins },
    { id: 'rewards', label: 'Rewards', Icon: Gift },
    { id: 'vouchers', label: 'Vouchers', Icon: Ticket },
    { id: 'membership', label: 'Tier', Icon: Award },
  ];

  const enabledLevels = [...membershipLevels]
    .filter((l) => l.enabled)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <div className="space-y-4 pb-8">
      {/* Compact Navigation Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
              tab === id
                ? 'bg-orange-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 border ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* A. LOYALTY DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-orange-600 to-orange-500 text-white rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] text-orange-100 font-medium">
                  {settings.pointsName} Balance
                </div>
                <div className="text-3xl font-extrabold font-mono tabular-nums mt-0.5">
                  {profile.platformPointsBalance.toLocaleString()}
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white/20 text-[10px] font-bold">
                {currentLevel?.name || 'Bronze'} Member
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/20 text-center">
              <div>
                <div className="text-[10px] text-orange-100">Earned</div>
                <div className="text-xs font-bold font-mono">{profile.totalPointsEarned.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] text-orange-100">Redeemed</div>
                <div className="text-xs font-bold font-mono">{profile.totalPointsRedeemed.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] text-orange-100">Streak</div>
                <div className="text-xs font-bold font-mono">{checkinState.effectiveStreak} days</div>
              </div>
            </div>
          </div>

          {/* Daily Check-in Entry */}
          <button
            type="button"
            onClick={() => setTab('checkin')}
            className="w-full bg-white border border-orange-200 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left hover:bg-orange-50/40"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                <CalendarCheck className="w-5 h-5" />
              </span>
              <div>
                <div className="text-xs font-bold text-slate-900">Daily Check-in</div>
                <div className="text-[11px] text-slate-500">
                  {checkinState.alreadyCheckedInToday
                    ? 'Completed today (GMT+7)'
                    : `Day ${checkinState.nextDay} ready: +${checkinState.nextPoints} pts`}
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 text-[11px] font-bold bg-orange-600 text-white rounded-lg shrink-0">
              {checkinState.alreadyCheckedInToday ? 'View' : 'Claim'}
            </span>
          </button>

          {/* Featured Available Rewards */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900">Available Rewards</h3>
              <button
                type="button"
                onClick={() => setTab('rewards')}
                className="text-[11px] font-semibold text-orange-600 inline-flex items-center gap-0.5"
              >
                <span>See all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-2">
              {approvedRewards.slice(0, 3).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedReward(r)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3 text-left hover:border-orange-300"
                >
                  <img
                    src={r.imageUrl}
                    alt={r.name}
                    className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{r.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{r.merchantName}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-bold text-orange-600">
                      {r.requiredPoints} pts
                    </div>
                    <div className="text-[10px] text-slate-400">{r.availableQuantity} left</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* B. DAILY CHECK-IN */}
      {tab === 'checkin' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">7-Day Daily Check-in</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Cambodia GMT+7 · Today: <span className="font-mono">{cambodiaToday}</span>
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-bold">
                {checkinState.effectiveStreak} Day Streak
              </span>
            </div>

            {checkinState.streakWasReset && (
              <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                You missed a day, so your next check-in resets to Day 1. Previously earned points are safe.
              </div>
            )}

            <div className="grid grid-cols-4 gap-2">
              {checkinConfig.schedule.map((item) => {
                const completed = checkinState.alreadyCheckedInToday
                  ? item.day <= profile.lastCheckinDay
                  : item.day < checkinState.nextDay;
                const isTodayTarget = !checkinState.alreadyCheckedInToday && item.day === checkinState.nextDay;
                return (
                  <div
                    key={item.day}
                    className={`rounded-xl border p-2.5 text-center space-y-1 ${
                      item.day === 7 ? 'col-span-2' : ''
                    } ${
                      completed
                        ? 'bg-emerald-50 border-emerald-200'
                        : isTodayTarget
                        ? 'bg-orange-50 border-orange-400 ring-1 ring-orange-300'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-semibold text-slate-600">Day {item.day}</div>
                    <div
                      className={`text-sm font-mono font-extrabold ${
                        completed ? 'text-emerald-700' : isTodayTarget ? 'text-orange-700' : 'text-slate-800'
                      }`}
                    >
                      +{item.points}
                    </div>
                    <div className="h-4 flex items-center justify-center">
                      {completed ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={3} />
                      ) : isTodayTarget ? (
                        <span className="text-[9px] font-bold text-orange-700">TODAY</span>
                      ) : (
                        <span className="text-[9px] text-slate-400">pts</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={checkinState.alreadyCheckedInToday}
              onClick={handleCheckin}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 disabled:bg-emerald-600 disabled:opacity-90 transition-colors"
            >
              {checkinState.alreadyCheckedInToday
                ? 'Checked In Today (Come Back Tomorrow)'
                : `Check In Now (+${checkinState.nextPoints} Platform Points)`}
            </button>

            <div className="text-[10px] text-slate-500 leading-relaxed">
              After Day 7, the cycle restarts from Day 1. Missing one day resets the next check-in to Day 1 without deducting any earned points.
            </div>
          </div>
        </div>
      )}

      {/* C. MY PLATFORM POINTS */}
      {tab === 'points' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-[10px] text-slate-500">Current Balance</div>
              <div className="text-base font-extrabold font-mono text-orange-600 mt-0.5">
                {profile.platformPointsBalance.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">Total Earned</div>
              <div className="text-base font-bold font-mono text-emerald-700 mt-0.5">
                {profile.totalPointsEarned.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">Total Redeemed</div>
              <div className="text-base font-bold font-mono text-slate-700 mt-0.5">
                {profile.totalPointsRedeemed.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-900">
              Platform Points History
            </div>
            <div className="divide-y divide-slate-100">
              {myTransactions.map((t) => (
                <div key={t.id} className="px-4 py-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 truncate">{t.label}</div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {t.date.slice(0, 10)} · Bal: {t.newBalance.toLocaleString()} pts
                    </div>
                  </div>
                  <div className="font-mono font-bold shrink-0">
                    {t.pointsIn > 0 ? (
                      <span className="text-emerald-600">+{t.pointsIn}</span>
                    ) : (
                      <span className="text-rose-600">-{t.pointsOut}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* D. REWARDS MARKETPLACE */}
      {tab === 'rewards' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={rewardSearch}
              onChange={(e) => setRewardSearch(e.target.value)}
              placeholder="Search rewards or merchants..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setRewardCategory(cat)}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                  rewardCategory === cat
                    ? 'bg-orange-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredRewards.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedReward(r)}
                className="w-full bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3 text-left hover:border-orange-300"
              >
                <img
                  src={r.imageUrl}
                  alt={r.name}
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{r.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{r.merchantName}</div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-xs font-mono font-bold text-orange-600">
                      {r.requiredPoints} pts
                    </span>
                    <span className="text-[10px] text-slate-400 line-through font-mono">
                      ${r.originalPrice.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      · {r.availableQuantity} left
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* F. MY LOYALTY VOUCHERS */}
      {tab === 'vouchers' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
            {(['available', 'redeemed', 'expired'] as LoyaltyVoucherStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setVoucherFilter(st)}
                className={`py-1.5 text-[11px] font-semibold capitalize rounded-lg ${
                  voucherFilter === st ? 'bg-orange-600 text-white' : 'text-slate-600'
                }`}
              >
                {st} ({myVouchers.filter((v) => v.status === st).length})
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {visibleVouchers.map((v) => (
              <div
                key={v.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 text-center"
              >
                <div className="flex items-center justify-between text-left gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{v.rewardName}</div>
                    <div className="text-[11px] text-slate-500">{v.merchantName}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-bold capitalize shrink-0 ${
                      v.status === 'available'
                        ? 'bg-orange-50 text-orange-700 border-orange-200'
                        : v.status === 'redeemed'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {v.status}
                  </span>
                </div>

                {v.status === 'available' && (
                  <div className="flex justify-center">
                    <QrSvg value={v.qrPayload} size={136} />
                  </div>
                )}

                <div className="flex items-center justify-center gap-2">
                  <span className="font-mono font-bold text-sm text-slate-900">{v.code}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(v.code)}
                    className="p-1 text-orange-600 hover:bg-orange-50 rounded"
                  >
                    {copiedCode === v.code ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <div className="text-[10px] text-slate-500 font-mono">
                  {v.pointsUsed} pts used · Expires {v.expiryDate}
                </div>
              </div>
            ))}
            {visibleVouchers.length === 0 && (
              <div className="py-10 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-2xl">
                No {voucherFilter} Loyalty Vouchers yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* G. MEMBERSHIP */}
      {tab === 'membership' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-orange-600 to-amber-500 text-white rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] text-orange-100">Current Membership</div>
                <div className="text-xl font-extrabold">{currentLevel?.name || 'Bronze'}</div>
              </div>
              <Award className="w-8 h-8 text-white/90" />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-orange-100">
                <span>{profile.totalPointsEarned.toLocaleString()} pts earned</span>
                <span>
                  {nextLevel
                    ? `${(nextLevel.requiredPoints - profile.totalPointsEarned).toLocaleString()} pts to ${nextLevel.name}`
                    : 'Max tier reached'}
                </span>
              </div>
              <div className="h-2 bg-white/25 rounded-full overflow-hidden">
                <div className="h-full bg-white rounded-full" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {enabledLevels.map((lvl) => {
              const isCurrent = lvl.id === currentLevel?.id;
              return (
                <div
                  key={lvl.id}
                  className={`bg-white rounded-2xl p-4 border space-y-2 ${
                    isCurrent ? 'border-orange-400 ring-1 ring-orange-200' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-900">
                      {lvl.name}{' '}
                      {isCurrent && (
                        <span className="ml-1 text-[10px] text-orange-600 font-semibold">
                          (Current)
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                      {lvl.requiredPoints.toLocaleString()} pts
                    </span>
                  </div>
                  <ul className="text-[11px] text-slate-600 list-disc pl-4 space-y-0.5">
                    {lvl.benefits.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Reward Details Modal */}
      {selectedReward && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-end sm:items-center justify-center p-3">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 truncate">{selectedReward.name}</h3>
              <button
                type="button"
                onClick={() => {
                  setSelectedReward(null);
                  setConfirmRedeem(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={selectedReward.imageUrl}
              alt={selectedReward.name}
              className="w-full h-36 object-cover rounded-xl border border-slate-200"
            />
            <div className="text-xs text-slate-600">{selectedReward.description}</div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
              <span className="text-slate-500">Required Points</span>
              <span className="font-mono font-bold text-orange-700">
                {selectedReward.requiredPoints} pts
              </span>
            </div>
            <div className="text-[11px] text-slate-500 space-y-0.5">
              <div>Merchant: {selectedReward.merchantName}</div>
              <div>Original Value: ${selectedReward.originalPrice.toFixed(2)}</div>
              <div>Available: {selectedReward.availableQuantity} remaining</div>
              <div>How to redeem: {selectedReward.howToRedeem}</div>
            </div>

            {profile.platformPointsBalance < selectedReward.requiredPoints ? (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700 font-medium">
                Insufficient {settings.pointsName}. Balance:{' '}
                {profile.platformPointsBalance.toLocaleString()} pts.
              </div>
            ) : !confirmRedeem ? (
              <button
                type="button"
                disabled={selectedReward.availableQuantity <= 0}
                onClick={() => setConfirmRedeem(true)}
                className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300"
              >
                Redeem for {selectedReward.requiredPoints} pts
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 space-y-2.5">
                <div className="text-xs text-orange-900 font-medium">
                  Deduct <strong>{selectedReward.requiredPoints} pts</strong> from your balance ({profile.platformPointsBalance} →{' '}
                  {profile.platformPointsBalance - selectedReward.requiredPoints} pts)?
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmRedeem(false)}
                    className="flex-1 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleRedeem}
                    className="flex-1 py-2 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-lg"
                  >
                    Confirm Redeem
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
