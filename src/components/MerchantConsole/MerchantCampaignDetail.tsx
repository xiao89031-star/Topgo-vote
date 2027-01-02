import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  AlertTriangle,
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  Dice5,
  ExternalLink,
  Gift,
  HelpCircle,
  Lock,
  PauseCircle,
  Pencil,
  Power,
  PowerOff,
  Radio,
  Store,
  Ticket,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, CampaignActivityType, ClaimableReward, Coupon } from '../../types/topgo';
import { StatusLabel } from '../shared/StatusLabel';
import { MediaFallback } from '../shared/MediaFallback';
import {
  assignCompetitionRanks,
  formatCurrency,
  formatDateShort,
  getRandomDrawRewardLabel,
  getTierRewardLabel,
  estimateTotalRankWinners,
} from '../MerchantApp/helpers';

interface MerchantCampaignDetailProps {
  campaign: Campaign;
  onBack: () => void;
  onEdit: (campaignId: string) => void;
  onDuplicate: (campaignId: string) => void;
  onCancel: (campaignId: string) => void;
}

const getActivityType = (camp: Campaign): CampaignActivityType =>
  camp.activityType === 'points_redemption' ? 'points_redemption' : 'rank';

const formatIsoDay = (value?: string) => {
  if (!value) return '—';
  return value.slice(0, 10);
};

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const InfoTooltip: React.FC<{ text: string; align?: 'left' | 'right' | 'center' }> = ({
  text,
  align = 'center',
}) => {
  const posCls =
    align === 'left'
      ? 'left-0'
      : align === 'right'
      ? 'right-0'
      : 'left-1/2 -translate-x-1/2';

  return (
    <span className="relative inline-flex items-center group">
      <button
        type="button"
        aria-label={text}
        className="text-slate-400 hover:text-orange-600 focus:text-orange-600 focus:outline-none transition-colors cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute bottom-full mb-2 ${posCls} z-30 w-56 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-normal normal-case tracking-normal leading-snug text-white shadow-lg opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity`}
      >
        {text}
      </span>
    </span>
  );
};

const ActivityTypeBadge: React.FC<{ type: CampaignActivityType }> = ({ type }) => {
  if (type === 'points_redemption') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md border bg-emerald-50 text-emerald-700 border-emerald-200 whitespace-nowrap">
        <Gift className="w-3.5 h-3.5 shrink-0" />
        <span>Points Redemption Campaign</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md border bg-orange-50 text-orange-700 border-orange-200 whitespace-nowrap">
      <Trophy className="w-3.5 h-3.5 shrink-0" />
      <span>Rank Campaign</span>
    </span>
  );
};

export const MerchantCampaignDetail: React.FC<MerchantCampaignDetailProps> = ({
  campaign,
  onBack,
  onEdit,
  onDuplicate,
  onCancel,
}) => {
  const {
    activeMerchant,
    getCampaignLeaderboard,
    comments,
    coupons,
    claimableRewards,
    scoreSettings,
    getCouponComputedStatus,
    issueRankRewardCoupon,
    runCampaignRandomDraw,
    setCampaignEnabled,
  } = useTopGo();

  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDisable, setConfirmDisable] = useState(false);

  const activityType = getActivityType(campaign);
  const isPointsCampaign = activityType === 'points_redemption';
  const pr = campaign.pointsRedemption;

  const rawLeaderboard = useMemo(
    () => getCampaignLeaderboard(campaign.id),
    [getCampaignLeaderboard, campaign.id]
  );

  const ranked = useMemo(() => assignCompetitionRanks(rawLeaderboard), [rawLeaderboard]);

  const campaignComments = useMemo(
    () => comments.filter((cm) => cm.campaignId === campaign.id),
    [comments, campaign.id]
  );

  const commentsByUser = useMemo(() => {
    const map = new Map<string, number>();
    campaignComments.forEach((cm) => {
      map.set(cm.userId, (map.get(cm.userId) || 0) + 1);
    });
    return map;
  }, [campaignComments]);

  const rankWinners = useMemo(() => {
    if (isPointsCampaign || campaign.rankRewardsEnabled === false) return [];
    return ranked.filter((entry) =>
      campaign.rankRewards.some((tier) => entry.rank >= tier.rankFrom && entry.rank <= tier.rankTo)
    );
  }, [isPointsCampaign, ranked, campaign.rankRewards, campaign.rankRewardsEnabled]);

  const rankWinnerIds = useMemo(() => new Set(rankWinners.map((w) => w.userId)), [rankWinners]);

  const eligibleForDraw = useMemo(() => {
    const lbIds = new Set(ranked.map((e) => e.userId));
    const fromLb = ranked.filter((e) => !rankWinnerIds.has(e.userId)).length;
    const extraEntrants = campaign.drawEntrantIds.filter(
      (id) => !rankWinnerIds.has(id) && !lbIds.has(id)
    ).length;
    return fromLb + extraEntrants;
  }, [ranked, rankWinnerIds, campaign.drawEntrantIds]);

  const estRankWinners = estimateTotalRankWinners(campaign);
  const drawRequested = campaign.randomDraw.enabled ? campaign.randomDraw.winnerCount : 0;
  const drawWinnersCount = campaign.randomDraw.drawResults?.length || 0;

  const totalPointsInvested = useMemo(
    () => ranked.reduce((sum, entry) => sum + entry.score, 0),
    [ranked]
  );
  const topRankedPoints = ranked.length > 0 ? Math.max(...ranked.map((e) => e.score)) : 0;

  const campaignCoupons = useMemo(
    () => coupons.filter((cp) => cp.campaignId === campaign.id),
    [coupons, campaign.id]
  );

  const campaignRewards = useMemo(
    () => claimableRewards.filter((rw) => rw.campaignId === campaign.id),
    [claimableRewards, campaign.id]
  );

  const liveCouponCounts = useMemo(() => {
    const counts = { issued: 0, available: 0, redeemed: 0, expired: 0, revoked: 0 };
    campaignCoupons.forEach((cp) => {
      counts.issued += 1;
      const st = getCouponComputedStatus(cp);
      if (st === 'active') counts.available += 1;
      else if (st === 'redeemed') counts.redeemed += 1;
      else if (st === 'expired') counts.expired += 1;
      else if (st === 'revoked') counts.revoked += 1;
    });
    return counts;
  }, [campaignCoupons, getCouponComputedStatus]);

  const couponCounts = isPointsCampaign && pr?.couponSummary ? pr.couponSummary : liveCouponCounts;
  const totalCouponBar = Math.max(couponCounts.issued, 1);

  const rankWinnerCoupons = campaignCoupons.filter((cp) => cp.rewardSource === 'Rank Reward').length;
  const drawWinnerCoupons = campaignCoupons.filter((cp) => cp.rewardSource === 'Random Draw').length;

  // Points Redemption derived stats
  const prAvailableQty = pr?.availableQuantity ?? 0;
  const prTotalRedeemed = pr?.totalRedeemed ?? 0;
  const prRemainingQty = Math.max(0, prAvailableQty - prTotalRedeemed);
  const prRequiredPoints = pr?.requiredPoints ?? 0;
  const prTotalPointsUsed = prTotalRedeemed * prRequiredPoints;
  const prOriginalPrice = pr?.originalPrice ?? campaign.campaignItem.retailValue;
  const prStockUsedPct =
    prAvailableQty > 0 ? Math.min(100, Math.round((prTotalRedeemed / prAvailableQty) * 100)) : 0;

  const totalPoolSlots = estRankWinners + drawRequested;
  const poolCoveragePct =
    totalPoolSlots > 0 ? Math.min(100, Math.round((ranked.length / totalPoolSlots) * 100)) : 0;

  // Schedule Progress
  const scheduleProgress = useMemo(() => {
    const start = new Date(campaign.campaignItem.startDate).getTime();
    const end = new Date(campaign.campaignItem.endDate).getTime();
    const now = Date.now();
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
      return { totalDays: 1, elapsedDay: 1, pct: 100 };
    }
    const dayMs = 86400000;
    const totalDays = Math.max(1, Math.round((end - start) / dayMs) + 1);
    const elapsedRaw = Math.floor((now - start) / dayMs) + 1;
    const elapsedDay = Math.max(0, Math.min(totalDays, elapsedRaw));
    const pct = Math.max(0, Math.min(100, Math.round((elapsedDay / totalDays) * 100)));
    return { totalDays, elapsedDay, pct };
  }, [campaign.campaignItem.startDate, campaign.campaignItem.endDate]);

  const getWinnerClaimState = (
    userId: string,
    source: 'Rank Reward' | 'Random Draw',
    couponId?: string,
    rewardId?: string
  ): { coupon?: Coupon; reward?: ClaimableReward } => {
    const reward = campaignRewards.find(
      (rw) => (rewardId && rw.id === rewardId) || (rw.userId === userId && rw.rewardSource === source)
    );
    const coupon = campaignCoupons.find(
      (cp) =>
        (couponId && cp.id === couponId) ||
        (reward?.claimedCouponId && cp.id === reward.claimedCouponId) ||
        (cp.userId === userId && cp.rewardSource === source)
    );
    return { coupon, reward };
  };

  const getMatchingTierLabel = (rank: number) => {
    const tier = campaign.rankRewards.find((r) => rank >= r.rankFrom && rank <= r.rankTo);
    return tier ? getTierRewardLabel(tier) : '—';
  };

  const renderCouponBadge = (coupon?: Coupon, reward?: ClaimableReward, onSendReward?: () => void) => {
    if (coupon) {
      const st = getCouponComputedStatus(coupon);
      const cls =
        st === 'active'
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : st === 'redeemed'
          ? 'bg-slate-100 text-slate-700 border-slate-200'
          : st === 'expired'
          ? 'bg-amber-50 text-amber-700 border-amber-200'
          : 'bg-rose-50 text-rose-700 border-rose-200';
      const label = st === 'active' ? 'Available' : st.charAt(0).toUpperCase() + st.slice(1);
      return (
        <div className="flex flex-col items-end gap-0.5">
          <span className={`inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-full border ${cls}`}>
            {label}
          </span>
          <span className="font-mono text-[10px] text-slate-500">{coupon.code}</span>
        </div>
      );
    }
    if (reward) {
      return (
        <div className="flex flex-col items-end gap-0.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
            <Clock className="w-3 h-3 shrink-0" />
            <span>Not Claimed</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
            <Lock className="w-2.5 h-2.5 shrink-0" />
            <span>Hidden until claimed</span>
          </span>
        </div>
      );
    }
    if (onSendReward) {
      return (
        <button
          type="button"
          onClick={onSendReward}
          className="px-2.5 py-1 text-[11px] font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg whitespace-nowrap"
        >
          Send Reward
        </button>
      );
    }
    return <span className="text-slate-400">—</span>;
  };

  const canEdit =
    campaign.status === 'draft' ||
    campaign.status === 'revision_requested' ||
    campaign.status === 'rejected';
  const canCancel =
    campaign.status === 'draft' ||
    campaign.status === 'pending_review' ||
    campaign.status === 'revision_requested' ||
    campaign.status === 'upcoming';
  const canToggle = campaign.status === 'live' || campaign.status === 'upcoming';
  const isCampaignEnabled = campaign.isEnabled !== false;
  const isCampaignEnded = campaign.status === 'ended';

  const handleIssueCoupon = (entry: (typeof ranked)[number], rank: number) => {
    const tier = campaign.rankRewards.find((r) => rank >= r.rankFrom && rank <= r.rankTo);
    const prize = tier ? tier.prizeTitle : `Rank #${rank} Reward`;
    const res = issueRankRewardCoupon(campaign.id, entry, prize, rank);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleRunDraw = () => {
    const res = runCampaignRandomDraw(campaign.id);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleToggleEnabled = () => {
    if (isCampaignEnabled) {
      setConfirmDisable(true);
      return;
    }
    const res = setCampaignEnabled(campaign.id, true, activeMerchant.ownerName);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleConfirmDisable = () => {
    setConfirmDisable(false);
    const res = setCampaignEnabled(campaign.id, false, activeMerchant.ownerName);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const overviewCards = isPointsCampaign
    ? [
        {
          label: 'Total Redemptions',
          value: prTotalRedeemed.toLocaleString(),
          help: `${prStockUsedPct}% of ${prAvailableQty.toLocaleString()} allocated vouchers have been redeemed.`,
          valueCls: 'text-orange-600',
          Icon: Gift,
          align: 'left' as const,
        },
        {
          label: 'Total Points Used',
          value: `${prTotalPointsUsed.toLocaleString()} pts`,
          help: `Calculated at ${prRequiredPoints.toLocaleString()} pts per redemption.`,
          valueCls: 'text-slate-900',
          Icon: Award,
          align: 'center' as const,
        },
        {
          label: 'Remaining Quantity',
          value: prRemainingQty.toLocaleString(),
          help: `Remaining stock out of ${prAvailableQty.toLocaleString()} allocated vouchers.`,
          valueCls: prRemainingQty > 0 ? 'text-emerald-600' : 'text-rose-600',
          Icon: CheckCircle2,
          align: 'center' as const,
        },
        {
          label: 'Coupons Issued',
          value: couponCounts.issued.toLocaleString(),
          help: `Total QR coupons generated (${couponCounts.available} available, ${couponCounts.redeemed} redeemed).`,
          valueCls: 'text-slate-900',
          Icon: Ticket,
          align: 'right' as const,
        },
      ]
    : [
        {
          label: 'Total Participants',
          value: campaign.totalParticipants.toLocaleString(),
          help: 'Total unique users who joined this campaign leaderboard.',
          valueCls: 'text-orange-600',
          Icon: Users,
          align: 'left' as const,
        },
        {
          label: 'Ranked Users',
          value: ranked.length.toLocaleString(),
          help: 'Participants currently eligible with recorded points on the leaderboard.',
          valueCls: 'text-slate-900',
          Icon: Trophy,
          align: 'center' as const,
        },
        {
          label: 'Rank Winners',
          value: rankWinnerCoupons.toLocaleString(),
          help: `Rank reward coupons issued so far (out of ${estRankWinners} estimated reward slots).`,
          valueCls: 'text-emerald-600',
          Icon: Award,
          align: 'center' as const,
        },
        {
          label: 'Random Draw Winners',
          value: drawWinnerCoupons.toLocaleString(),
          help: `${drawRequested} bonus draw winner slot(s) requested for this campaign.`,
          valueCls: 'text-slate-900',
          Icon: Dice5,
          align: 'right' as const,
        },
      ];

  const mapsUrl = campaign.shopDetails.googleMapsUrl || activeMerchant.mapsUrl;

  return (
    <div className="space-y-5">
      {/* Utility Back & Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-orange-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Campaigns</span>
        </button>
        <span className="text-slate-400">
          Merchant Console / Campaign Management / <span className="text-slate-600 font-medium">Detail</span>
        </span>
      </div>

      {/* Hero Header Card */}
      <header className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {campaign.campaignItem.title}
              </h1>
              <ActivityTypeBadge type={activityType} />
              <StatusLabel status={campaign.status} />
              {canToggle && !isCampaignEnabled && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-full border bg-amber-50 text-amber-700 border-amber-200">
                  <PauseCircle className="w-3 h-3 shrink-0" />
                  <span>Disabled</span>
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>
                Campaign ID:{' '}
                <span className="font-mono font-semibold text-slate-700">{campaign.id}</span>
              </span>
              <span>
                Submission Date:{' '}
                <span className="font-mono font-semibold text-slate-700">
                  {formatIsoDay(campaign.submittedAt)}
                </span>
              </span>
              <span>
                Shop:{' '}
                <span className="font-semibold text-slate-700">{activeMerchant.name}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {canToggle && (
              <button
                type="button"
                onClick={handleToggleEnabled}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors ${
                  isCampaignEnabled
                    ? 'text-amber-700 bg-white border border-amber-200 hover:bg-amber-50'
                    : 'text-white bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isCampaignEnabled ? (
                  <>
                    <PowerOff className="w-3.5 h-3.5" />
                    <span>Disable</span>
                  </>
                ) : (
                  <>
                    <Power className="w-3.5 h-3.5" />
                    <span>Enable</span>
                  </>
                )}
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => onEdit(campaign.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onDuplicate(campaign.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Duplicate</span>
            </button>
            {canCancel && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-xl transition-colors"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Notices */}
      {canToggle && !isCampaignEnabled && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <PauseCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
            <div>
              <div className="font-semibold">Campaign Disabled Early</div>
              <div className="mt-0.5 text-amber-800">
                Hidden from the TopGo User App until re-enabled.
                {campaign.disabledAt ? ` Disabled on ${formatDateShort(campaign.disabledAt)}.` : ''}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleEnabled}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shrink-0"
          >
            <Power className="w-3.5 h-3.5" />
            <span>Re-enable</span>
          </button>
        </div>
      )}

      {campaign.reviewNote &&
        (campaign.status === 'revision_requested' || campaign.status === 'rejected') && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
            <div>
              <div className="font-semibold">
                Platform Admin Feedback ({campaign.status === 'revision_requested' ? 'Revision Required' : 'Rejected'})
              </div>
              <div className="mt-0.5">{campaign.reviewNote}</div>
            </div>
          </div>
        )}

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs border flex items-center justify-between gap-3 ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-semibold underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4 Overview KPI Cards with ? InfoTooltips */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {overviewCards.map(({ label, value, help, valueCls, Icon, align }) => (
          <div
            key={label}
            className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-start justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <span>{label}</span>
                <InfoTooltip text={help} align={align} />
              </div>
              <div className={`text-2xl font-bold font-mono tabular-nums mt-2 ${valueCls}`}>
                {value}
              </div>
            </div>
            <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </span>
          </div>
        ))}
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 space-y-5">
          {/* CAMPAIGN INFORMATION (No Campaign Description per Platform CMS standard) */}
          <section className="bg-white border border-slate-200 rounded-2xl">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-orange-600 shrink-0" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Campaign Information
              </h2>
            </div>
            <div className="p-5 flex flex-col sm:flex-row gap-4 items-start">
              <MediaFallback
                src={campaign.campaignItem.imageUrl}
                alt={campaign.campaignItem.title}
                className="w-full sm:w-36 h-28 rounded-xl object-cover bg-slate-100 shrink-0"
                fallbackLabel={campaign.campaignItem.title}
              />
              <dl className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs w-full">
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Campaign Name</dt>
                  <dd className="text-sm font-bold text-slate-900 mt-0.5">
                    {campaign.campaignItem.title}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Original Price</dt>
                  <dd className="font-mono font-semibold text-slate-900 mt-0.5">
                    {formatCurrency(isPointsCampaign ? prOriginalPrice : campaign.campaignItem.retailValue)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Created Date</dt>
                  <dd className="font-mono text-slate-800 mt-0.5">
                    {formatIsoDay(campaign.submittedAt)}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Campaign Period</dt>
                  <dd className="font-mono text-slate-800 mt-0.5">
                    {formatIsoDay(campaign.campaignItem.startDate)} →{' '}
                    {formatIsoDay(campaign.campaignItem.endDate)}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* REWARD CONFIGURATION (Conditional strictly on Activity Type) */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isPointsCampaign ? (
                  <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Trophy className="w-4 h-4 text-orange-600 shrink-0" />
                )}
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Reward Configuration
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                {isPointsCampaign ? 'Points Redemption Campaign' : 'Rank Campaign'}
              </span>
            </div>

            {isPointsCampaign ? (
              <div className="p-5 space-y-4 text-xs">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5">
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Reward Item</dt>
                    <dd className="text-sm font-bold text-slate-900 mt-0.5">
                      {pr?.rewardItemName || campaign.campaignItem.itemName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Required Platform Points</dt>
                    <dd className="font-mono font-bold text-emerald-700 mt-0.5">
                      {prRequiredPoints.toLocaleString()} pts
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Original Price</dt>
                    <dd className="font-mono font-semibold text-slate-900 mt-0.5">
                      {formatCurrency(prOriginalPrice)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Available Quantity</dt>
                    <dd className="font-mono font-semibold text-slate-900 mt-0.5">
                      {prAvailableQty.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Total Redeemed</dt>
                    <dd className="font-mono font-semibold text-orange-600 mt-0.5">
                      {prTotalRedeemed.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Remaining Quantity</dt>
                    <dd className="font-mono font-bold text-emerald-600 mt-0.5">
                      {prRemainingQty.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Coupon Validity</dt>
                    <dd className="font-mono text-slate-800 mt-0.5">
                      {pr?.couponValidityDays || 14} days after redemption
                    </dd>
                  </div>
                </dl>

                {/* Stock Utilization Bar */}
                <div className="pt-2 space-y-1.5">
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Redemption Stock Progress</span>
                    <span className="font-mono font-semibold text-slate-700">
                      {prTotalRedeemed} / {prAvailableQty} ({prStockUsedPct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${prStockUsedPct}%` }}
                    />
                  </div>
                </div>

                {pr?.couponNotes && (
                  <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600 leading-relaxed">
                    <span className="font-semibold text-slate-800">Coupon Information: </span>
                    {pr.couponNotes}
                  </div>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {/* Rank Rewards Table */}
                <div className="p-5 pb-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900">Rank Rewards</span>
                    <span className="text-slate-500">
                      {campaign.rankRewards.length} tier(s) · {estRankWinners} estimated winners
                    </span>
                  </div>

                  {campaign.rankRewardsEnabled === false || campaign.rankRewards.length === 0 ? (
                    <div className="py-5 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
                      Rank Rewards are disabled for this campaign.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                            <th className="py-2.5 px-4">Reward Item</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Rank From / To</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Reward Type</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">Discount Value</th>
                            <th className="py-2.5 px-4 text-right whitespace-nowrap">Est. Winners</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {campaign.rankRewards.map((tier) => (
                            <tr key={tier.id} className="bg-white">
                              <td className="py-2.5 px-4 font-semibold text-slate-900">
                                {tier.prizeTitle}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                                Rank {tier.rankFrom} – {tier.rankTo}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span
                                  className={`inline-flex px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                                    tier.rewardType === 'Discount'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                                      : 'bg-orange-50 text-orange-700 border-orange-200'
                                  }`}
                                >
                                  {tier.rewardType === 'Discount' ? 'Discount' : 'Free Reward'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                                {tier.rewardType === 'Discount'
                                  ? `${tier.discountPercent || 0}% OFF`
                                  : `100% Free (${formatCurrency(tier.retailValue)})`}
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900">
                                {Math.max(0, tier.rankTo - tier.rankFrom + 1)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Random Draw Sub-Section */}
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <Dice5 className="w-4 h-4 text-orange-600 shrink-0" />
                      <span className="font-bold text-slate-900">Random Draw</span>
                      <span
                        className={`inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                          !campaign.randomDraw.enabled
                            ? 'bg-slate-100 text-slate-500 border-slate-200'
                            : campaign.randomDraw.drawExecuted
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {!campaign.randomDraw.enabled
                          ? 'Disabled'
                          : campaign.randomDraw.drawExecuted
                          ? 'Executed'
                          : 'Pending'}
                      </span>
                    </div>
                    {campaign.randomDraw.enabled && (
                      <div className="text-[11px] text-slate-500 pl-6">
                        {getRandomDrawRewardLabel(campaign.randomDraw)} ·{' '}
                        <span className="font-mono font-semibold text-slate-700">
                          {campaign.randomDraw.winnerCount} requested winners
                        </span>{' '}
                        · {eligibleForDraw} eligible
                      </div>
                    )}
                  </div>

                  {campaign.randomDraw.enabled &&
                    !campaign.randomDraw.drawExecuted &&
                    isCampaignEnded && (
                      <button
                        type="button"
                        onClick={handleRunDraw}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl shrink-0"
                      >
                        <Dice5 className="w-3.5 h-3.5" />
                        <span>Run Random Draw</span>
                      </button>
                    )}
                </div>
              </div>
            )}
          </section>

          {/* COUPON SUMMARY */}
          <section className="bg-white border border-slate-200 rounded-2xl">
            <div className="px-5 py-3.5 border-b border-slate-100 rounded-t-2xl flex items-center gap-2">
              <Ticket className="w-4 h-4 text-orange-600 shrink-0" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Coupon Summary
              </h2>
              <InfoTooltip
                text="Available = unused and valid. Redeemed = used in store. Expired = past validity period. Revoked = cancelled by admin."
                align="left"
              />
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'Total Issued', value: couponCounts.issued, cls: 'bg-slate-50 border-slate-200 text-slate-900' },
                  { label: 'Available', value: couponCounts.available, cls: 'bg-emerald-50/70 border-emerald-200 text-emerald-700' },
                  { label: 'Redeemed', value: couponCounts.redeemed, cls: 'bg-sky-50/70 border-sky-200 text-sky-700' },
                  { label: 'Expired', value: couponCounts.expired, cls: 'bg-amber-50/70 border-amber-200 text-amber-700' },
                  { label: 'Revoked', value: couponCounts.revoked, cls: 'bg-rose-50/70 border-rose-200 text-rose-700' },
                ].map((c) => (
                  <div key={c.label} className={`rounded-xl border px-3 py-2.5 ${c.cls}`}>
                    <div className="text-[11px] opacity-80">{c.label}</div>
                    <div className="text-lg font-bold font-mono tabular-nums mt-0.5">{c.value}</div>
                  </div>
                ))}
              </div>

              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full"
                  style={{ width: `${(couponCounts.available / totalCouponBar) * 100}%` }}
                />
                <div
                  className="bg-sky-500 h-full"
                  style={{ width: `${(couponCounts.redeemed / totalCouponBar) * 100}%` }}
                />
                <div
                  className="bg-amber-400 h-full"
                  style={{ width: `${(couponCounts.expired / totalCouponBar) * 100}%` }}
                />
                <div
                  className="bg-rose-500 h-full"
                  style={{ width: `${(couponCounts.revoked / totalCouponBar) * 100}%` }}
                />
              </div>
            </div>
          </section>

          {/* PARTICIPATION RECORDS */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-orange-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  {isPointsCampaign ? 'Redemption Records' : 'Participation Records'}
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {isPointsCampaign
                  ? `${pr?.redemptionRecords?.length || 0} record(s)`
                  : `${ranked.length} ranked`}
              </span>
            </div>

            <div className="overflow-x-auto">
              {isPointsCampaign ? (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold">
                      <th className="py-2.5 px-5">Customer</th>
                      <th className="py-2.5 px-4 text-right">Points Used</th>
                      <th className="py-2.5 px-4">Coupon Code</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-5 text-right">Redeemed Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {!pr?.redemptionRecords?.length ? (
                      <tr>
                        <td colSpan={5} className="py-8 px-4 text-center text-xs text-slate-400">
                          No redemption records yet.
                        </td>
                      </tr>
                    ) : (
                      pr.redemptionRecords.map((rec) => (
                        <tr key={rec.id} className="bg-white">
                          <td className="py-3 px-5">
                            <div className="flex items-center gap-2.5">
                              <span className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                                {getInitials(rec.userName)}
                              </span>
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900">{rec.userName}</div>
                                <div className="text-[11px] text-slate-400">{rec.userHandle}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-orange-600 whitespace-nowrap">
                            {rec.pointsUsed.toLocaleString()} pts
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                            {rec.couponCode}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-full border ${
                                rec.couponStatus === 'active'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : rec.couponStatus === 'redeemed'
                                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                                  : rec.couponStatus === 'expired'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {rec.couponStatus === 'active'
                                ? 'Available'
                                : rec.couponStatus.charAt(0).toUpperCase() + rec.couponStatus.slice(1)}
                            </span>
                          </td>
                          <td className="py-3 px-5 text-right font-mono text-slate-500 whitespace-nowrap">
                            {formatIsoDay(rec.redeemedAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold">
                      <th className="py-2.5 px-5 w-14">Rank</th>
                      <th className="py-2.5 px-4">Participant</th>
                      <th className="py-2.5 px-4 text-right">Point</th>
                      <th className="py-2.5 px-4 text-right">Comments</th>
                      <th className="py-2.5 px-4">Reward Tier</th>
                      <th className="py-2.5 px-5 text-right">
                        {isCampaignEnded ? 'Fulfillment' : 'Last Active'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ranked.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center text-xs text-slate-400">
                          No participation records yet.
                        </td>
                      </tr>
                    ) : (
                      ranked.slice(0, 10).map((entry) => {
                        const isRankWinner = rankWinnerIds.has(entry.userId);
                        const { coupon, reward } = getWinnerClaimState(entry.userId, 'Rank Reward');
                        return (
                          <tr key={entry.id} className="bg-white">
                            <td className="py-3 px-5 font-mono font-bold text-slate-700">
                              #{entry.rank}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                <span className="w-8 h-8 rounded-full bg-orange-50 text-orange-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                                  {getInitials(entry.userName)}
                                </span>
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-900">{entry.userName}</div>
                                  <div className="text-[11px] text-slate-400">{entry.userHandle}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-orange-600 whitespace-nowrap">
                              {entry.score.toLocaleString()}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-slate-600 whitespace-nowrap">
                              {commentsByUser.get(entry.userId) || 0}
                            </td>
                            <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                              {getMatchingTierLabel(entry.rank)}
                            </td>
                            <td className="py-3 px-5 text-right whitespace-nowrap">
                              {isCampaignEnded && isRankWinner ? (
                                renderCouponBadge(coupon, reward, () =>
                                  handleIssueCoupon(entry, entry.rank)
                                )
                              ) : (
                                <span className="font-mono text-slate-500">
                                  {formatIsoDay(entry.boostedAt)}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-5">
          {/* CAMPAIGN STATUS */}
          <section className="bg-white border border-slate-200 rounded-2xl">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
              <Radio className="w-4 h-4 text-orange-600 shrink-0" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Campaign Status
              </h2>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Current Status</span>
                <StatusLabel status={campaign.status} />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Schedule Progress</span>
                  <span className="font-mono font-semibold text-slate-700">
                    Day {scheduleProgress.elapsedDay} of {scheduleProgress.totalDays}
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-orange-500 rounded-full"
                    style={{ width: `${scheduleProgress.pct}%` }}
                  />
                </div>
              </div>

              <dl className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Submission Date</dt>
                  <dd className="font-mono font-medium text-slate-800">
                    {formatIsoDay(campaign.submittedAt)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Start Date</dt>
                  <dd className="font-mono font-medium text-slate-800">
                    {formatIsoDay(campaign.campaignItem.startDate)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">End Date</dt>
                  <dd className="font-mono font-medium text-slate-800">
                    {formatIsoDay(campaign.campaignItem.endDate)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Activity Type</dt>
                  <dd
                    className={`font-semibold ${
                      isPointsCampaign ? 'text-emerald-700' : 'text-orange-700'
                    }`}
                  >
                    {isPointsCampaign ? 'Points Redemption' : 'Rank'}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* SHOP INFORMATION */}
          <section className="bg-white border border-slate-200 rounded-2xl">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-orange-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Merchant Information
                </h2>
              </div>
              <span className="inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Active
              </span>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center gap-3">
                <MediaFallback
                  src={activeMerchant.avatarUrl}
                  alt={activeMerchant.name}
                  className="w-11 h-11 rounded-xl object-cover bg-slate-100 shrink-0"
                  fallbackLabel={activeMerchant.name}
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {activeMerchant.name}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{activeMerchant.category}</div>
                </div>
              </div>

              <dl className="space-y-2.5 pt-2 border-t border-slate-100">
                <div>
                  <dt className="text-[11px] text-slate-400">Shop Address</dt>
                  <dd className="text-slate-800 mt-0.5 leading-relaxed">
                    {campaign.shopDetails.branchLocation || activeMerchant.address}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Phone</dt>
                  <dd className="font-mono text-slate-800">
                    {campaign.shopDetails.contactPhone || activeMerchant.phone}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Opening Hours</dt>
                  <dd className="text-slate-800 text-right">
                    {campaign.shopDetails.openingHours || activeMerchant.openingHours}
                  </dd>
                </div>
              </dl>

              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-xl transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in Google Maps</span>
                </a>
              )}
            </div>
          </section>

          {/* PARTICIPATION SNAPSHOT (No Campaign Performance card per Platform CMS standard) */}
          <section className="bg-white border border-slate-200 rounded-2xl">
            <div className="px-5 py-3.5 border-b border-slate-100 rounded-t-2xl flex items-center gap-2">
              <Users className="w-4 h-4 text-orange-600 shrink-0" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Participation Snapshot
              </h2>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {isPointsCampaign ? (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <span>Stock Coverage</span>
                        <InfoTooltip
                          text="Share of allocated voucher stock that has already been redeemed."
                          align="left"
                        />
                      </span>
                      <span className="font-mono font-bold text-slate-900">{prStockUsedPct}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all"
                        style={{ width: `${prStockUsedPct}%` }}
                      />
                    </div>
                  </div>
                  <dl className="space-y-2.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500">Total Redemptions</dt>
                      <dd className="font-mono font-bold text-orange-600">
                        {prTotalRedeemed.toLocaleString()}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500">Points per Redemption</dt>
                      <dd className="font-mono font-semibold text-slate-900">
                        {prRequiredPoints.toLocaleString()} pts
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500">Remaining Quantity</dt>
                      <dd className="font-mono font-semibold text-emerald-700">
                        {prRemainingQty.toLocaleString()}
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <span>Pool Coverage</span>
                        <InfoTooltip
                          text="Ranked participants compared against total estimated reward slots."
                          align="left"
                        />
                      </span>
                      <span className="font-mono font-bold text-slate-900">{poolCoveragePct}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full transition-all"
                        style={{ width: `${poolCoveragePct}%` }}
                      />
                    </div>
                  </div>
                  <dl className="space-y-2.5 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <dt className="inline-flex items-center gap-1.5 text-slate-500">
                        <span>Entry Point Cost</span>
                        <InfoTooltip
                          text="Minimum platform points required per Boost Rank action."
                          align="left"
                        />
                      </dt>
                      <dd className="font-mono font-semibold text-slate-900">
                        {scoreSettings.minBoostScore} pts
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500">Total Points Invested</dt>
                      <dd className="font-mono font-bold text-orange-600">
                        {totalPointsInvested.toLocaleString()}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500">Top Ranked Points</dt>
                      <dd className="font-mono font-semibold text-slate-900">
                        {topRankedPoints.toLocaleString()}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-500">Campaign Comments</dt>
                      <dd className="font-mono font-semibold text-slate-900">
                        {campaignComments.length}
                      </dd>
                    </div>
                  </dl>
                </>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Cancel Confirmation Modal */}
      {confirmCancel && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Cancel Campaign?</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to cancel <strong>{campaign.campaignItem.title}</strong>? It will be marked as Cancelled and removed from review.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                Keep Campaign
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmCancel(false);
                  onCancel(campaign.id);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disable Confirmation Modal */}
      {confirmDisable && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Disable Campaign?</h3>
            <p className="text-xs text-slate-600">
              Disable <strong>{campaign.campaignItem.title}</strong> early? It will be hidden from the TopGo User App until you re-enable it.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDisable(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                Keep Enabled
              </button>
              <button
                type="button"
                onClick={handleConfirmDisable}
                className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg"
              >
                Confirm Disable
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
