import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Copy,
  Crown,
  Flame,
  Gift,
  History,
  MapPin,
  RotateCcw,
  Sparkles,
  Store,
  Ticket,
  TrendingUp,
} from 'lucide-react';
import {
  LoyaltyReward,
  LoyaltyVoucherStatus,
  computeCheckinCycleTotal,
  getCheckinValidityStatus,
  useLoyaltyPrototype,
} from '../../context/LoyaltyPrototypeContext';
import { LoyaltyQrCode } from '../shared/LoyaltyQrCode';
import { SafeImage } from '../shared/LoyaltySafeImage';

const MobileBackHeader: React.FC<{
  title: string;
  subtitle?: string;
  onBack: () => void;
  rightSlot?: React.ReactNode;
}> = ({ title, subtitle, onBack, rightSlot }) => (
  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
    <div className="flex items-center gap-2.5 min-w-0">
      <button
        type="button"
        onClick={onBack}
        className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center shrink-0 cursor-pointer"
        aria-label="Back"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <div className="min-w-0">
        <h1 className="font-display font-bold text-base text-slate-900 truncate">{title}</h1>
        {subtitle && <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>}
      </div>
    </div>
    {rightSlot}
  </div>
);

// ============================================================================
// 6.2 Daily Check-in Page
// ============================================================================

export const UserDailyCheckinView: React.FC<{
  onBack: () => void;
  onOpenEarnPoints: () => void;
  onOpenRewards: () => void;
}> = ({ onBack, onOpenEarnPoints, onOpenRewards }) => {
  const {
    pointsSettings,
    checkinConfig,
    checkinSimulatedDate,
    activeLoyaltyUser,
    getUserMembershipStatus,
    performUserCheckin,
    advanceCheckinDay,
    resetCheckinDemoCycle,
  } = useLoyaltyPrototype();

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'day7' | 'error';
    title: string;
    totalPts?: number;
    message: string;
  } | null>(null);
  const [scenariosOpen, setScenariosOpen] = useState(false);

  const day1Pts = Math.max(0, checkinConfig.dayRewards[0] ?? 0);
  const day7Pts = Math.max(0, checkinConfig.dayRewards[6] ?? 0);
  const cycleTotal = useMemo(
    () => computeCheckinCycleTotal(checkinConfig),
    [checkinConfig]
  );
  const validity = useMemo(
    () => getCheckinValidityStatus(checkinConfig, checkinSimulatedDate),
    [checkinConfig, checkinSimulatedDate]
  );

  const membership = getUserMembershipStatus(activeLoyaltyUser.availablePoints);
  const systemReady = pointsSettings.enabled && validity === 'active';
  const alreadyCheckedIn =
    activeLoyaltyUser.checkedInToday ||
    activeLoyaltyUser.lastCheckinDate === checkinSimulatedDate;
  const blockedByNoRepeat =
    checkinConfig.streakEnabled &&
    !alreadyCheckedIn &&
    activeLoyaltyUser.consecutiveDays >= 7 &&
    !checkinConfig.repeatCycle;
  const canCheckin =
    systemReady &&
    !(alreadyCheckedIn && checkinConfig.oneCheckinPerDay) &&
    !blockedByNoRepeat;

  const nextCheckinDay = !checkinConfig.streakEnabled
    ? 1
    : alreadyCheckedIn
    ? activeLoyaltyUser.consecutiveDays
    : activeLoyaltyUser.consecutiveDays >= 7
    ? checkinConfig.repeatCycle
      ? 1
      : 7
    : activeLoyaltyUser.consecutiveDays + 1;
  const nextCheckinReward = Math.max(
    0,
    checkinConfig.streakEnabled
      ? checkinConfig.dayRewards[Math.max(0, Math.min(6, nextCheckinDay - 1))] ?? 0
      : day1Pts
  );

  const handleCheckin = () => {
    const res = performUserCheckin(activeLoyaltyUser.userId);
    if (!res.ok) {
      setFeedback({
        type: 'error',
        title: 'Check-in Unavailable',
        message: res.error ?? 'Could not complete daily check-in.',
      });
      return;
    }
    const earned = res.awardedPoints ?? 0;

    if (res.day7Completed) {
      setFeedback({
        type: 'day7',
        title: '7-Day Streak Completed!',
        totalPts: earned,
        message: checkinConfig.repeatCycle
          ? 'Your next check-in will start a new cycle from Day 1.'
          : 'You completed the 7-day check-in cycle.',
      });
    } else if (res.streakReset) {
      setFeedback({
        type: 'success',
        title: 'Check-in Successful',
        totalPts: earned,
        message: `Missed a day — streak restarted at Day ${res.newStreak}. No previously earned points were deducted.`,
      });
    } else {
      setFeedback({
        type: 'success',
        title: 'Check-in Successful',
        totalPts: earned,
        message: checkinConfig.streakEnabled
          ? `Day ${res.newStreak} recorded on ${checkinSimulatedDate}.`
          : `Daily check-in recorded on ${checkinSimulatedDate}.`,
      });
    }
  };

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <MobileBackHeader
        title="Daily Check-in"
        subtitle={`${pointsSettings.pointsName} · ${checkinConfig.timezone}`}
        onBack={onBack}
      />

      {/* Green Loyalty Hero Status Card */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-700 via-green-700 to-emerald-800 text-white p-5 space-y-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100">
              Available Points
            </p>
            <h2 className="font-display font-extrabold text-2xl mt-0.5 tabular-nums">
              {activeLoyaltyUser.availablePoints.toLocaleString()} pts
            </h2>
            <p className="text-xs text-emerald-100 mt-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>
                {!systemReady
                  ? validity === 'inactive'
                    ? 'Check-in Paused'
                    : validity === 'expired'
                    ? 'Check-in Expired'
                    : validity === 'not_started'
                    ? `Starts ${checkinConfig.startDate}`
                    : 'Loyalty Paused'
                  : alreadyCheckedIn
                  ? `Checked in Today (${checkinSimulatedDate})`
                  : `Today: ${checkinSimulatedDate}`}
              </span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <CalendarCheck className="w-6 h-6 text-white" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/15 tabular-nums">
          <div>
            <p className="text-[10px] text-emerald-100 uppercase">Current Streak</p>
            <p className="font-display font-extrabold text-base flex items-center gap-1">
              <Flame className="w-4 h-4 text-amber-300" />
              <span>
                {checkinConfig.streakEnabled
                  ? `${activeLoyaltyUser.consecutiveDays} / 7`
                  : 'Daily'}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[10px] text-emerald-100 uppercase">
              {alreadyCheckedIn ? 'Earned Today' : `Day ${nextCheckinDay} Reward`}
            </p>
            <p className="font-display font-extrabold text-base">
              +{nextCheckinReward} pts
            </p>
          </div>
          <div>
            <p className="text-[10px] text-emerald-100 uppercase">
              {checkinConfig.streakEnabled ? 'Day 7 Reward' : 'Daily Flat'}
            </p>
            <p className="font-display font-extrabold text-base text-amber-200">
              +{checkinConfig.streakEnabled ? day7Pts : day1Pts} pts
            </p>
          </div>
        </div>
      </div>

      {/* Special Day 7 Celebration Banner */}
      {feedback?.type === 'day7' && (
        <div className="rounded-2xl bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100 border-2 border-amber-400 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display font-extrabold text-sm text-amber-950">
                  {feedback.title}
                </h3>
                <p className="text-[11px] text-amber-900 mt-0.5 leading-relaxed">
                  {feedback.message}
                </p>
              </div>
            </div>
            <div className="bg-amber-500 rounded-xl py-1.5 px-3 text-white text-center shrink-0 tabular-nums">
              <p className="text-[9px] text-amber-50 uppercase font-semibold">Day 7</p>
              <p className="font-display font-extrabold text-sm">
                +{feedback.totalPts} pts
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Standard Check-in Feedback Banner */}
      {feedback && feedback.type !== 'day7' && (
        <div
          className={`p-3.5 rounded-2xl border text-xs leading-relaxed flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <CheckCircle2
            className={`w-4 h-4 shrink-0 mt-0.5 ${
              feedback.type === 'success' ? 'text-emerald-600' : 'text-rose-600'
            }`}
          />
          <div>
            <p className="font-bold">
              {feedback.title}
              {feedback.totalPts !== undefined ? ` · +${feedback.totalPts} pts` : ''}
            </p>
            <p className="mt-0.5">{feedback.message}</p>
          </div>
        </div>
      )}

      {/* 7-Day Progress Calendar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-sm text-slate-900">
              {checkinConfig.streakEnabled
                ? '7-Day Check-in Calendar'
                : 'Daily Check-in Reward'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {checkinConfig.streakEnabled ? (
                <>
                  Cycle {activeLoyaltyUser.cycleNumber || 1} · Total 7-day reward:{' '}
                  <strong className="text-emerald-700 tabular-nums">
                    {cycleTotal} pts
                  </strong>
                </>
              ) : (
                <>
                  7-day streak disabled · Earn{' '}
                  <strong className="text-emerald-700 tabular-nums">
                    +{day1Pts} pts
                  </strong>{' '}
                  every check-in day
                </>
              )}
            </p>
          </div>
          {checkinConfig.streakEnabled && (
            <span className="text-xs font-bold text-green-700 tabular-nums whitespace-nowrap">
              {activeLoyaltyUser.consecutiveDays}/7 days
            </span>
          )}
        </div>

        {checkinConfig.streakEnabled && (
          <div className="grid grid-cols-7 gap-1.5">
            {checkinConfig.dayRewards.map((pts, idx) => {
              const dayNum = idx + 1;
              const isSeventh = dayNum === 7;
              const completed = dayNum <= activeLoyaltyUser.consecutiveDays;
              const isTodayTarget =
                !alreadyCheckedIn &&
                !blockedByNoRepeat &&
                dayNum === nextCheckinDay;
              const dayReward = Math.max(0, pts);

              return (
                <div
                  key={dayNum}
                  className={`rounded-xl py-2.5 px-0.5 flex flex-col items-center justify-between gap-1.5 border text-center transition-colors ${
                    completed
                      ? isSeventh
                        ? 'bg-amber-50 border-amber-500 text-amber-900'
                        : 'bg-emerald-50 border-emerald-500 text-emerald-800'
                      : isTodayTarget
                      ? isSeventh
                        ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/25 text-amber-950'
                        : 'bg-green-50/70 border-green-600 ring-2 ring-green-600/20 text-slate-900'
                      : isSeventh
                      ? 'bg-amber-50/50 border-amber-300 text-amber-800'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <span className="text-[9px] font-bold uppercase">Day {dayNum}</span>
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold tabular-nums ${
                      completed
                        ? isSeventh
                          ? 'bg-amber-500 text-white'
                          : 'bg-green-600 text-white'
                        : isTodayTarget
                        ? 'bg-white border border-green-600 text-green-700'
                        : isSeventh
                        ? 'bg-amber-500 text-white'
                        : 'bg-white border border-slate-200 text-slate-600'
                    }`}
                  >
                    {completed ? <Check className="w-3.5 h-3.5" /> : `+${dayReward}`}
                  </div>
                  <span className="text-[9px] font-semibold tabular-nums">
                    {completed
                      ? 'Done'
                      : isTodayTarget
                      ? 'Today'
                      : `+${dayReward} pts`}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Inactive / Expired / Non-repeating notices */}
        {!systemReady && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {validity === 'inactive'
              ? 'Daily Check-in Rewards is currently paused by Platform CMS.'
              : validity === 'expired'
              ? `This check-in reward expired on ${checkinConfig.endDate}.`
              : validity === 'not_started'
              ? `This check-in reward starts on ${checkinConfig.startDate}.`
              : 'Loyalty System is currently paused by Platform CMS.'}
          </div>
        )}

        {blockedByNoRepeat && (
          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700">
            You completed the 7-day cycle. Repeat Cycle is turned off in Platform CMS.
          </div>
        )}

        <button
          type="button"
          disabled={!canCheckin}
          onClick={handleCheckin}
          className="w-full min-h-[46px] py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          {alreadyCheckedIn && checkinConfig.oneCheckinPerDay ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Checked in Today</span>
            </>
          ) : !systemReady ? (
            <span>
              {validity === 'expired'
                ? 'Check-in Expired'
                : validity === 'not_started'
                ? 'Check-in Not Started'
                : 'Check-in Paused'}
            </span>
          ) : blockedByNoRepeat ? (
            <span>7-Day Cycle Completed</span>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>
                {checkinConfig.streakEnabled
                  ? `Check In — Day ${nextCheckinDay} (+${nextCheckinReward} pts)`
                  : `Check In Now (+${nextCheckinReward} pts)`}
              </span>
            </>
          )}
        </button>

        <p className="text-[10px] text-center text-slate-400 leading-relaxed">
          {checkinConfig.oneCheckinPerDay
            ? 'One check-in per local calendar day.'
            : 'Multiple check-ins allowed for preview.'}{' '}
          {checkinConfig.missedDayReset
            ? 'Missing a day resets streak count to Day 1 without deducting points.'
            : 'Streak count is kept if you miss a day.'}
        </p>
      </div>

      {/* Check-in History */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-700" />
            <h3 className="font-display font-bold text-sm text-slate-900">
              Check-in History
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 tabular-nums">
            {activeLoyaltyUser.checkinHistory.length} records
          </span>
        </div>

        {activeLoyaltyUser.checkinHistory.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4">
            No check-in records yet. Tap Check In Now to earn your first +{day1Pts} pts!
          </p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto pr-1">
            {activeLoyaltyUser.checkinHistory.map((rec) => (
              <div
                key={rec.id}
                className="py-2.5 flex items-start justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-slate-800">
                      {rec.status === 'Streak Reset'
                        ? 'Streak Reset'
                        : `Cycle ${rec.cycleNumber} · Day ${rec.cycleDay}`}
                    </span>
                    {rec.status === 'Day 7 Complete' && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800">
                        Day 7 Complete
                      </span>
                    )}
                    {rec.status === 'Streak Reset' && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-600">
                        0 pts deducted
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                    {rec.timestamp}
                    {rec.note ? ` · ${rec.note}` : ''}
                  </p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  {rec.status === 'Streak Reset' ? (
                    <span className="font-mono font-semibold text-slate-400">0 pts</span>
                  ) : (
                    <p className="font-mono font-bold text-emerald-700">
                      +{rec.totalPoints} pts
                    </p>
                  )}
                  <p className="text-[9px] text-slate-400">Bal: {rec.balanceAfter}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Collapsible Prototype Cycle Tester */}
        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setScenariosOpen((v) => !v)}
            className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-500 hover:text-slate-700 cursor-pointer py-1"
          >
            <span>Test multi-day &amp; missed-day scenarios</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                scenariosOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          {scenariosOpen && (
            <div className="pt-2 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  advanceCheckinDay(activeLoyaltyUser.userId, 1);
                }}
                className="px-2 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[10px] font-semibold text-slate-700 cursor-pointer"
              >
                Next Day →
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  advanceCheckinDay(activeLoyaltyUser.userId, 2);
                }}
                className="px-2 py-2 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-[10px] font-semibold text-amber-800 cursor-pointer"
              >
                Miss 1 Day
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  resetCheckinDemoCycle(activeLoyaltyUser.userId, 695);
                }}
                className="px-2 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[10px] font-semibold text-emerald-800 flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset (695)</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Membership Progress Card */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-500" />
            <p className="font-display font-bold text-sm text-slate-900">
              {membership.currentLevel.name} Member
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-600 tabular-nums">
            {membership.nextLevel
              ? `${membership.pointsToNext} pts to ${membership.nextLevel.name}`
              : 'Highest tier unlocked'}
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-green-600 transition-all"
            style={{ width: `${membership.progressPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={onOpenEarnPoints}
            className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
          >
            See All Ways to Earn →
          </button>
          <button
            type="button"
            onClick={onOpenRewards}
            className="text-xs font-semibold text-slate-700 hover:text-green-700 cursor-pointer"
          >
            Browse Rewards →
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6.3 Earn Points Page
// ============================================================================

export const UserEarnPointsView: React.FC<{
  onBack: () => void;
  onOpenCheckin: () => void;
  onOpenInvite: () => void;
  onOpenExploreShops?: () => void;
}> = ({ onBack, onOpenCheckin, onOpenInvite, onOpenExploreShops }) => {
  const { pointsSettings, earningMethods, activeLoyaltyUser } = useLoyaltyPrototype();

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <MobileBackHeader
        title="Earn Points"
        subtitle={`Balance: ${activeLoyaltyUser.availablePoints.toLocaleString()} pts`}
        onBack={onBack}
      />

      <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-green-600 text-white p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-emerald-100 uppercase font-semibold">
            {pointsSettings.pointsName} Rules
          </p>
          <p className="font-display font-bold text-sm mt-0.5">
            Complete everyday actions to unlock partner rewards
          </p>
          <p className="text-[11px] text-emerald-100 mt-1 tabular-nums">
            Earned today: {activeLoyaltyUser.earnedToday} / {pointsSettings.dailyEarningLimit} pts daily cap
          </p>
        </div>
        <TrendingUp className="w-7 h-7 text-emerald-100 shrink-0" />
      </div>

      {!pointsSettings.enabled && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Points earning is temporarily paused by Platform Administration.
        </div>
      )}

      <div className="space-y-2.5">
        {earningMethods
          .filter((m) => m.methodKey !== 'consecutive_checkin' && m.methodKey !== 'campaign')
          .map((method) => {
          const actionLabel =
            method.methodKey === 'daily_checkin' || method.methodKey === 'consecutive_checkin'
              ? 'Open Check-in'
              : method.methodKey === 'referral'
              ? 'Invite Friends'
              : onOpenExploreShops
              ? 'Explore Shops'
              : null;

          const handleAction = () => {
            if (method.methodKey === 'daily_checkin' || method.methodKey === 'consecutive_checkin') {
              onOpenCheckin();
            } else if (method.methodKey === 'referral') {
              onOpenInvite();
            } else {
              onOpenExploreShops?.();
            }
          };

          return (
            <div
              key={method.id}
              className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-sm text-slate-900">
                      {method.label}
                    </h3>
                    <span
                      className={`text-[11px] font-semibold ${
                        method.enabled ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      · {method.enabled ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {method.triggerConditions}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-block px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 font-display font-extrabold text-xs tabular-nums">
                    +{method.pointsDisplayLabel}
                  </span>
                </div>
              </div>

              {method.methodKey === 'referral' && (
                <p className="text-[11px] text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                  Referrer: +{method.referrerReward ?? method.pointsAmount} pts · New Friend: +
                  {method.newUserReward ?? 30} pts · First Activity Bonus: +
                  {method.qualifyingActivityBonus ?? 25} pts
                </p>
              )}

              {method.methodKey === 'campaign' && method.campaignName && (
                <p className="text-[11px] text-emerald-800 bg-emerald-50/60 rounded-xl px-3 py-2">
                  Campaign: <strong>{method.campaignName}</strong> ({method.startDate} to {method.endDate})
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span className="tabular-nums">
                  Limit: {method.dailyLimit}/day · {method.monthlyLimit}/mo
                </span>
                {actionLabel && method.enabled && (
                  <button
                    type="button"
                    onClick={handleAction}
                    className="font-bold text-green-700 hover:underline cursor-pointer"
                  >
                    {actionLabel} →
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 6.4 Points History Page
// ============================================================================

export const UserPointsHistoryView: React.FC<{
  onBack: () => void;
  onOpenRewards: () => void;
}> = ({ onBack, onOpenRewards }) => {
  const { pointsSettings, transactions, activeLoyaltyUser } = useLoyaltyPrototype();
  const [filter, setFilter] = useState<'all' | 'Earned' | 'Redeemed'>('all');

  const userTxs = useMemo(
    () =>
      transactions.filter(
        (tx) =>
          tx.userId === activeLoyaltyUser.userId &&
          (filter === 'all' || tx.direction === filter)
      ),
    [transactions, activeLoyaltyUser.userId, filter]
  );

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <MobileBackHeader
        title="Points History"
        subtitle={activeLoyaltyUser.name}
        onBack={onBack}
      />

      {/* Green Balance Header */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-700 to-green-800 text-white p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-emerald-100 font-semibold">
              Available {pointsSettings.pointsName}
            </p>
            <p className="font-display font-extrabold text-3xl mt-0.5 tabular-nums">
              {activeLoyaltyUser.availablePoints.toLocaleString()}{' '}
              <span className="text-sm font-semibold text-emerald-100">pts</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRewards}
            className="px-3.5 py-2 rounded-xl bg-white text-emerald-800 text-xs font-bold hover:bg-emerald-50 cursor-pointer shrink-0"
          >
            Redeem
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/15 text-xs tabular-nums">
          <span>
            Earned:{' '}
            <strong className="text-white">+{activeLoyaltyUser.totalEarned.toLocaleString()}</strong>
          </span>
          <span>
            Redeemed:{' '}
            <strong className="text-white">-{activeLoyaltyUser.totalRedeemed.toLocaleString()}</strong>
          </span>
          <span className="text-emerald-100">{pointsSettings.pointsExpiration}</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-200/70">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'Earned', label: 'Earned (+)' },
            { id: 'Redeemed', label: 'Redeemed (-)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-white text-green-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Transactions List */}
      {userTxs.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
          No matching points transactions found.
        </div>
      ) : (
        <div className="space-y-2">
          {userTxs.map((tx) => {
            const positive = tx.points >= 0;
            return (
              <div
                key={tx.id}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 leading-snug">
                    {tx.description}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {tx.type} · {tx.date}
                  </p>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p
                    className={`font-display font-extrabold text-sm ${
                      positive ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {positive ? `+${tx.points}` : tx.points} pts
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Bal: {tx.balanceAfter.toLocaleString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6.5 Rewards Marketplace
// ============================================================================

type RewardFilterTab = 'all' | 'affordable' | 'Coffee' | 'Food' | 'Wellness' | 'nearby';

export const UserRewardsMarketplaceView: React.FC<{
  onBack: () => void;
  onSelectReward: (rewardId: string) => void;
  onOpenMyRewards: () => void;
}> = ({ onBack, onSelectReward, onOpenMyRewards }) => {
  const { pointsSettings, rewards, vouchers, activeLoyaltyUser } = useLoyaltyPrototype();
  const [activeFilter, setActiveFilter] = useState<RewardFilterTab>('all');

  const availableVouchersCount = useMemo(
    () =>
      vouchers.filter(
        (v) => v.userId === activeLoyaltyUser.userId && v.status === 'Available'
      ).length,
    [vouchers, activeLoyaltyUser.userId]
  );

  const approvedRewards = useMemo(
    () => rewards.filter((r) => r.status === 'Approved'),
    [rewards]
  );

  const filteredRewards = useMemo(() => {
    let list = approvedRewards;
    if (activeFilter === 'affordable') {
      list = list.filter((r) => activeLoyaltyUser.availablePoints >= r.requiredPoints);
    } else if (activeFilter === 'Coffee' || activeFilter === 'Food' || activeFilter === 'Wellness') {
      list = list.filter((r) => r.categoryTag === activeFilter);
    } else if (activeFilter === 'nearby') {
      list = [...list]
        .filter((r) => r.distanceKm <= 2.2)
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return list;
  }, [approvedRewards, activeFilter, activeLoyaltyUser.availablePoints]);

  const filterOptions: { id: RewardFilterTab; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'affordable', label: 'You Can Afford' },
    { id: 'Coffee', label: 'Coffee' },
    { id: 'Food', label: 'Food' },
    { id: 'Wellness', label: 'Wellness' },
    { id: 'nearby', label: 'Nearby' },
  ];

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <MobileBackHeader
        title="Rewards Marketplace"
        subtitle={`${approvedRewards.length} active partner rewards`}
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={onOpenMyRewards}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>My Rewards ({availableVouchersCount})</span>
          </button>
        }
      />

      {/* Green Points Balance Strip */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-700 to-green-700 text-white p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-emerald-100 font-semibold uppercase">
            Available Balance
          </p>
          <p className="font-display font-extrabold text-2xl tabular-nums">
            {activeLoyaltyUser.availablePoints.toLocaleString()}{' '}
            <span className="text-xs font-semibold text-emerald-100">
              {pointsSettings.pointsName}
            </span>
          </p>
        </div>
        <Coins className="w-7 h-7 text-emerald-200 shrink-0" />
      </div>

      {/* Horizontal Filter Bar */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {filterOptions.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setActiveFilter(opt.id)}
            className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer ${
              activeFilter === opt.id
                ? 'bg-green-600 border-green-600 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Rewards Grid */}
      {filteredRewards.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
          <Gift className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">
            No rewards match this filter right now.
          </p>
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className="text-xs font-bold text-green-700 hover:underline cursor-pointer"
          >
            Show All Rewards
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRewards.map((reward) => {
            const affordable = activeLoyaltyUser.availablePoints >= reward.requiredPoints;
            const deficit = Math.max(0, reward.requiredPoints - activeLoyaltyUser.availablePoints);
            return (
              <button
                key={reward.id}
                type="button"
                onClick={() => onSelectReward(reward.id)}
                className="w-full text-left rounded-2xl bg-white border border-slate-200 overflow-hidden hover:border-green-500 transition-colors cursor-pointer"
              >
                <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                  <SafeImage
                    src={reward.image}
                    alt={reward.name}
                    fallbackTitle={reward.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-slate-900/80 text-white text-xs font-bold tabular-nums">
                    {reward.requiredPoints.toLocaleString()} pts
                  </div>
                </div>
                <div className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-green-700 truncate">
                        {reward.merchantName} · {reward.categoryTag}
                      </p>
                      <h3 className="font-display font-bold text-sm text-slate-900 mt-0.5 leading-snug">
                        {reward.name}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-slate-400 line-through tabular-nums shrink-0">
                      ${reward.originalPrice.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-green-600 shrink-0" />
                      <span className="truncate">
                        {reward.nearestBranch} · {reward.distanceKm.toFixed(1)} km
                      </span>
                    </span>
                    <span
                      className={`font-bold shrink-0 tabular-nums ${
                        reward.availableQuantity <= 0
                          ? 'text-rose-600'
                          : affordable
                          ? 'text-emerald-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {reward.availableQuantity <= 0
                        ? 'Sold out'
                        : affordable
                        ? `${reward.availableQuantity} left · Ready`
                        : `${reward.availableQuantity} left · Need ${deficit} pts`}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6.6 Reward Detail Page
// ============================================================================

export const UserRewardDetailView: React.FC<{
  rewardId: string;
  onBack: () => void;
  onOpenMyRewards: () => void;
  onOpenEarnPoints: () => void;
}> = ({ rewardId, onBack, onOpenMyRewards, onOpenEarnPoints }) => {
  const { pointsSettings, rewards, activeLoyaltyUser, redeemUserReward } =
    useLoyaltyPrototype();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemedVoucherCode, setRedeemedVoucherCode] = useState<string | null>(null);

  const reward: LoyaltyReward | undefined = rewards.find((r) => r.id === rewardId);

  if (!reward || reward.status !== 'Approved') {
    return (
      <div className="px-3.5 pt-3 pb-6 space-y-4">
        <MobileBackHeader title="Reward Detail" onBack={onBack} />
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3">
          <p className="text-sm font-bold text-slate-900">Reward Currently Unavailable</p>
          <p className="text-xs text-slate-500">
            This reward may have been deactivated or removed from the catalog.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
          >
            Back to Rewards
          </button>
        </div>
      </div>
    );
  }

  const availablePoints = activeLoyaltyUser.availablePoints;
  const remainingNeeded = Math.max(0, reward.requiredPoints - availablePoints);
  const hasEnoughPoints = availablePoints >= reward.requiredPoints;
  const inStock = reward.availableQuantity > 0;
  const canRedeem = pointsSettings.enabled && hasEnoughPoints && inStock;

  const handleConfirmRedeem = () => {
    setRedeemError(null);
    const res = redeemUserReward(reward.id, activeLoyaltyUser.userId);
    setConfirmOpen(false);
    if (!res.ok || !res.voucher) {
      setRedeemError(res.error ?? 'Could not complete redemption.');
      return;
    }
    setRedeemedVoucherCode(res.voucher.voucherCode);
  };

  return (
    <div className="px-3.5 pt-3 pb-8 space-y-4">
      <MobileBackHeader
        title="Reward Detail"
        subtitle={reward.merchantName}
        onBack={onBack}
      />

      {/* Hero Reward Card */}
      <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
          <SafeImage
            src={reward.image}
            alt={reward.name}
            fallbackTitle={reward.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold tabular-nums">
            {reward.requiredPoints.toLocaleString()} {pointsSettings.pointsName}
          </div>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <p className="text-xs font-semibold text-green-700">
              {reward.merchantName} · {reward.categoryTag} · Value ${reward.originalPrice.toFixed(2)}
            </p>
            <h2 className="font-display font-extrabold text-lg text-slate-900 mt-1">
              {reward.name}
            </h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {reward.description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-100 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50">
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Validity Period</p>
              <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                {reward.validFrom} – {reward.validUntil}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50">
              <p className="text-[10px] text-slate-500 uppercase font-semibold">Availability</p>
              <p className="font-bold text-slate-900 mt-0.5 tabular-nums">
                {reward.availableQuantity} of {reward.totalQuantity} left
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Points Check & Redemption Action */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3 tabular-nums">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-[10px] uppercase text-slate-500 font-semibold">Required Points</p>
            <p className="font-display font-extrabold text-lg text-slate-900 mt-0.5">
              {reward.requiredPoints.toLocaleString()} pts
            </p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-[10px] uppercase text-emerald-700 font-semibold">
              Your Available Points
            </p>
            <p className="font-display font-extrabold text-lg text-emerald-800 mt-0.5">
              {availablePoints.toLocaleString()} pts
            </p>
          </div>
        </div>

        {!hasEnoughPoints && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-amber-900">
                Remaining Points Needed: {remainingNeeded.toLocaleString()} pts
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Check in daily or complete activities to reach {reward.requiredPoints} pts.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenEarnPoints}
              className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              Earn Points
            </button>
          </div>
        )}

        {redeemError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {redeemError}
          </div>
        )}

        {redeemedVoucherCode ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <p className="font-display font-bold text-sm">
                Voucher Generated Successfully!
              </p>
            </div>
            <p className="text-xs text-emerald-900">
              Voucher Code:{' '}
              <span className="font-mono font-extrabold">{redeemedVoucherCode}</span>
            </p>
            <button
              type="button"
              onClick={onOpenMyRewards}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold cursor-pointer"
            >
              View Voucher & QR in My Rewards →
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={!canRedeem}
            onClick={() => setConfirmOpen(true)}
            className="w-full min-h-[46px] py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-bold cursor-pointer transition-colors"
          >
            {!pointsSettings.enabled
              ? 'Loyalty System Paused'
              : !inStock
              ? 'Out of Stock'
              : !hasEnoughPoints
              ? `Need ${remainingNeeded} More Points`
              : `Redeem for ${reward.requiredPoints.toLocaleString()} pts`}
          </button>
        )}
      </div>

      {/* How It Works */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
        <h3 className="font-display font-bold text-sm text-slate-900">How It Works</h3>
        <ol className="space-y-2">
          {reward.howItWorks.map((step, i) => (
            <li key={step} className="flex items-start gap-2.5 text-xs text-slate-700">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center justify-center shrink-0 tabular-nums">
                {i + 1}
              </span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Applicable Branches */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-sm text-slate-900">
            Applicable Branches
          </h3>
          <span className="text-[11px] font-semibold text-emerald-700">
            Nearest: {reward.distanceKm.toFixed(1)} km
          </span>
        </div>
        <div className="space-y-1.5">
          {reward.applicableBranches.map((branch) => {
            const isNearest = branch === reward.nearestBranch;
            return (
              <div
                key={branch}
                className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                  isNearest
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Store className="w-3.5 h-3.5 text-green-600 shrink-0" />
                  <span className="truncate">{branch}</span>
                </span>
                {isNearest && (
                  <span className="text-[10px] font-bold text-emerald-700 shrink-0">
                    Nearest Branch
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Reward Redemption"
        >
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display font-bold text-base text-slate-900">
                Confirm Redemption
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Redeem <strong>{reward.name}</strong> at {reward.merchantName}?
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-1.5 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Points to Deduct</span>
                <span className="font-bold text-rose-600">
                  -{reward.requiredPoints.toLocaleString()} pts
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Balance After Redemption</span>
                <span className="font-bold text-slate-900">
                  {(availablePoints - reward.requiredPoints).toLocaleString()} pts
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRedeem}
                className="py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold cursor-pointer"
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

// ============================================================================
// 6.7 My Rewards (Vouchers) Page
// ============================================================================

export const UserMyRewardsView: React.FC<{
  onBack: () => void;
  onOpenMarketplace: () => void;
}> = ({ onBack, onOpenMarketplace }) => {
  const { vouchers, activeLoyaltyUser } = useLoyaltyPrototype();
  const [tab, setTab] = useState<LoyaltyVoucherStatus>('Available');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const userVouchers = useMemo(
    () => vouchers.filter((v) => v.userId === activeLoyaltyUser.userId),
    [vouchers, activeLoyaltyUser.userId]
  );

  const counts = useMemo(
    () => ({
      Available: userVouchers.filter((v) => v.status === 'Available').length,
      Redeemed: userVouchers.filter((v) => v.status === 'Redeemed').length,
      Expired: userVouchers.filter((v) => v.status === 'Expired').length,
    }),
    [userVouchers]
  );

  const visibleVouchers = useMemo(
    () => userVouchers.filter((v) => v.status === tab),
    [userVouchers, tab]
  );

  const copyCode = (id: string, code: string) => {
    void navigator.clipboard?.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <MobileBackHeader
        title="My Rewards"
        subtitle={`${userVouchers.length} total vouchers`}
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            onClick={onOpenMarketplace}
            className="px-3 py-1.5 rounded-xl bg-green-600 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            + Get Rewards
          </button>
        }
      />

      {/* Tabs: Available / Redeemed / Expired */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-200/70">
        {(['Available', 'Redeemed', 'Expired'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setTab(status)}
            className={`py-2 rounded-xl text-xs font-bold transition-colors tabular-nums cursor-pointer ${
              tab === status
                ? 'bg-white text-green-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {status} ({counts[status]})
          </button>
        ))}
      </div>

      {visibleVouchers.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2.5">
          <Ticket className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-xs font-semibold text-slate-600">
            No {tab.toLowerCase()} reward vouchers right now.
          </p>
          {tab === 'Available' && (
            <button
              type="button"
              onClick={onOpenMarketplace}
              className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-bold cursor-pointer"
            >
              Browse Rewards Marketplace
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleVouchers.map((voucher) => {
            const isAvailable = voucher.status === 'Available';
            const isRedeemed = voucher.status === 'Redeemed';
            return (
              <div
                key={voucher.id}
                className="rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-xs"
              >
                {/* Voucher Header */}
                <div
                  className={`px-4 py-3 flex items-start justify-between gap-2 border-b ${
                    isAvailable
                      ? 'bg-emerald-50/70 border-emerald-100'
                      : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-green-700 truncate">
                      {voucher.merchantName}
                    </p>
                    <h3 className="font-display font-bold text-sm text-slate-900 leading-snug">
                      {voucher.rewardName}
                    </h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                      isAvailable
                        ? 'bg-emerald-600 text-white'
                        : isRedeemed
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {voucher.status}
                  </span>
                </div>

                {/* QR & Voucher Code Body */}
                <div className="p-4 flex items-center gap-4">
                  <div
                    className={`shrink-0 ${
                      !isAvailable ? 'opacity-45 grayscale' : ''
                    }`}
                  >
                    <LoyaltyQrCode
                      value={voucher.qrPayload || voucher.voucherCode}
                      size={104}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <p className="text-[10px] uppercase font-semibold text-slate-400">
                        Voucher Code
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono font-extrabold text-sm text-slate-900 tracking-wide">
                          {voucher.voucherCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCode(voucher.id, voucher.voucherCode)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                          aria-label="Copy voucher code"
                        >
                          {copiedId === voucher.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-600 space-y-1">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-green-600 shrink-0" />
                        <span className="truncate">
                          {voucher.redeemedBranch || voucher.applicableBranch}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {isRedeemed && voucher.redeemedAt
                            ? `Redeemed ${voucher.redeemedAt}`
                            : `Expires ${voucher.expirationDate}`}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Instructions */}
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-600 leading-relaxed">
                  <strong className="text-slate-800">Instructions:</strong> {voucher.instructions}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
