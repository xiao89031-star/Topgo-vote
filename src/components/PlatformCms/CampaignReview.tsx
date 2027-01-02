import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Calendar,
  Check,
  Clock,
  Coins,
  ExternalLink,
  Gift,
  HelpCircle,
  Mail,
  MapPin,
  Package,
  PauseCircle,
  Phone,
  PlayCircle,
  Radio,
  RotateCcw,
  Search,
  Shuffle,
  StopCircle,
  Store,
  Tag,
  Ticket,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, CampaignActivityType, CampaignStatus, RankRewardTier } from '../../types/topgo';
import { assignCompetitionRanks } from '../MerchantApp/helpers';
import { StatusLabel } from '../shared/StatusLabel';
import { MediaFallback } from '../shared/MediaFallback';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';

export type CampaignSubView = 'all' | 'pending_review' | 'published' | 'completed';

interface CampaignReviewProps {
  subView: CampaignSubView;
  onSubViewChange: (sub: CampaignSubView) => void;
  selectedCampaignId: string | null;
  onSelectCampaign: (id: string | null) => void;
}

type ModalAction = 'approve' | 'revision' | 'reject' | 'end' | null;

const formatCurrency = (amount: number) =>
  Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;

const formatDateShort = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const InfoTooltip: React.FC<{
  text: string;
  align?: 'left' | 'right' | 'center';
}> = ({ text, align = 'center' }) => {
  const posCls =
    align === 'left'
      ? 'left-0'
      : align === 'right'
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2';
  return (
    <span className="relative inline-flex items-center group align-middle">
      <button
        type="button"
        aria-label={text}
        className="text-slate-400 hover:text-orange-600 focus:text-orange-600 focus:outline-none transition-colors cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full mb-2 ${posCls} z-30 w-56 rounded-lg bg-slate-900 px-2.5 py-2 text-[11px] font-normal leading-relaxed text-white shadow-lg text-left whitespace-normal`}
      >
        {text}
      </span>
    </span>
  );
};

const formatIsoDay = (iso: string) => {
  if (!iso) return '—';
  const match = iso.match(/^\d{4}-\d{2}-\d{2}/);
  if (match) return match[0];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return toIsoDate(d);
};

const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';

const parseDayUtc = (dateStr: string) => {
  const [y, m, d] = formatIsoDay(dateStr).split('-').map(Number);
  return Date.UTC(y || 2026, (m || 1) - 1, d || 1);
};

const DetailStatusPill: React.FC<{ status: CampaignStatus }> = ({ status }) => {
  const map: Record<string, { label: string; cls: string; Icon?: React.ComponentType<{ className?: string }> }> = {
    live: { label: 'Live', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: Radio },
    upcoming: { label: 'Upcoming', cls: 'bg-sky-50 text-sky-700 border-sky-200', Icon: Clock },
    pending_review: { label: 'Pending Review', cls: 'bg-orange-50 text-orange-700 border-orange-200', Icon: Clock },
    revision_requested: { label: 'Revision Required', cls: 'bg-amber-50 text-amber-700 border-amber-200', Icon: RotateCcw },
    ended: { label: 'Completed', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
    rejected: { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    cancelled: { label: 'Cancelled', cls: 'bg-slate-100 text-slate-500 border-slate-200' },
    draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  };
  const cfg = map[status] || { label: status, cls: 'bg-slate-100 text-slate-600 border-slate-200' };
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold border rounded-full whitespace-nowrap ${cfg.cls}`}>
      {Icon && <Icon className="w-3 h-3 shrink-0" />}
      <span>{cfg.label}</span>
    </span>
  );
};

const toIsoDate = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getEffectiveStatus = (camp: Campaign, todayStr: string): CampaignStatus => {
  if (
    camp.status === 'draft' ||
    camp.status === 'pending_review' ||
    camp.status === 'revision_requested' ||
    camp.status === 'rejected' ||
    camp.status === 'ended'
  ) {
    return camp.status;
  }
  if (todayStr < camp.campaignItem.startDate.slice(0, 10)) return 'upcoming';
  if (todayStr > camp.campaignItem.endDate.slice(0, 10)) return 'ended';
  return 'live';
};

const getTierTypeInfo = (
  tier: RankRewardTier
): { isFree: boolean; discountValue: string; typeLabel: 'Free' | 'Discount' } => {
  if (tier.rewardType === 'Free') {
    return { isFree: true, discountValue: '100% Free', typeLabel: 'Free' };
  }
  if (tier.rewardType === 'Discount') {
    const pct = tier.discountPercent ?? 50;
    return { isFree: false, discountValue: `${pct}% OFF`, typeLabel: 'Discount' };
  }
  const pctMatch = tier.prizeTitle.match(/(\d+)\s*%/i);
  if (pctMatch) {
    const pct = Math.min(99, Number(pctMatch[1]));
    return { isFree: false, discountValue: `${pct}% OFF`, typeLabel: 'Discount' };
  }
  return { isFree: true, discountValue: '100% Free', typeLabel: 'Free' };
};

const getActivityType = (camp: Campaign): CampaignActivityType =>
  camp.activityType === 'points_redemption' ? 'points_redemption' : 'rank';

const ActivityTypeBadge: React.FC<{
  type: CampaignActivityType;
  size?: 'sm' | 'xs';
  shortLabel?: boolean;
}> = ({ type, size = 'sm', shortLabel = false }) => {
  const isPoints = type === 'points_redemption';
  const Icon = isPoints ? (shortLabel ? Gift : Coins) : Trophy;
  const padding = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[10px]';
  const colors = isPoints
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : 'bg-orange-50 text-orange-700 border-orange-200';
  const label = isPoints
    ? shortLabel
      ? 'Points Redemption'
      : 'Points Redemption Campaign'
    : shortLabel
      ? 'Rank'
      : 'Rank Campaign';
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold border rounded-md whitespace-nowrap ${padding} ${colors}`}
    >
      <Icon className={size === 'sm' ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'} />
      <span>{label}</span>
    </span>
  );
};

const getRandomDrawTypeInfo = (
  prizeTitle: string,
  retailValue: number,
  rewardType?: 'Free' | 'Discount',
  discountPercent?: number
): { typeLabel: 'Free' | 'Discount'; discountValue: string } => {
  if (rewardType === 'Free') {
    return { typeLabel: 'Free', discountValue: '100% Free' };
  }
  if (rewardType === 'Discount') {
    return { typeLabel: 'Discount', discountValue: `${Math.min(99, discountPercent ?? 50)}% OFF` };
  }
  const pctMatch = prizeTitle.match(/(\d+)\s*%/i);
  if (pctMatch) {
    return { typeLabel: 'Discount', discountValue: `${Math.min(99, Number(pctMatch[1]))}% OFF` };
  }
  if (retailValue === 0) {
    return { typeLabel: 'Free', discountValue: '100% Free' };
  }
  return { typeLabel: 'Free', discountValue: '100% Free' };
};

const SUB_TABS: { id: CampaignSubView; label: string; description: string }[] = [
  {
    id: 'all',
    label: 'All Campaigns',
    description: 'Every merchant campaign submitted across TopGo Cambodia.',
  },
  {
    id: 'pending_review',
    label: 'Pending Review',
    description: 'Campaigns awaiting admin approval or merchant revisions before going live.',
  },
  {
    id: 'published',
    label: 'Published Campaigns',
    description: 'Live and upcoming campaigns approved for the TopGo marketplace.',
  },
  {
    id: 'completed',
    label: 'Completed Campaigns',
    description: 'Ended campaigns archived with historical participation metrics.',
  },
];

export const CampaignReview: React.FC<CampaignReviewProps> = ({
  subView,
  onSubViewChange,
  selectedCampaignId,
  onSelectCampaign,
}) => {
  const {
    merchants,
    campaigns,
    applications,
    comments,
    coupons,
    scoreSettings,
    rewardSettings,
    getCouponComputedStatus,
    getCampaignLeaderboard,
    setCampaignEnabled,
    approveCampaign,
    requestCampaignRevision,
    rejectCampaign,
    endCampaign,
  } = useTopGo();

  const todayStr = toIsoDate(new Date());
  const [search, setSearch] = useState('');
  const [merchantFilter, setMerchantFilter] = useState('all');
  const [activityFilter, setActivityFilter] = useState<'all' | CampaignActivityType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CampaignStatus>('all');
  const [modalAction, setModalAction] = useState<ModalAction>(null);
  const [actionReason, setActionReason] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const tabCounts = useMemo(() => {
    const counts: Record<CampaignSubView, number> = {
      all: campaigns.length,
      pending_review: 0,
      published: 0,
      completed: 0,
    };
    campaigns.forEach((c) => {
      const st = getEffectiveStatus(c, todayStr);
      if (st === 'pending_review' || st === 'revision_requested') counts.pending_review += 1;
      if (st === 'live' || st === 'upcoming') counts.published += 1;
      if (st === 'ended') counts.completed += 1;
    });
    return counts;
  }, [campaigns, todayStr]);

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      const st = getEffectiveStatus(c, todayStr);
      if (subView === 'pending_review' && st !== 'pending_review' && st !== 'revision_requested') {
        return false;
      }
      if (subView === 'published' && st !== 'live' && st !== 'upcoming') {
        return false;
      }
      if (subView === 'completed' && st !== 'ended') {
        return false;
      }
      if (subView === 'all' && statusFilter !== 'all' && st !== statusFilter) {
        return false;
      }
      if (merchantFilter !== 'all' && c.merchantId !== merchantFilter) {
        return false;
      }
      if (activityFilter !== 'all' && getActivityType(c) !== activityFilter) {
        return false;
      }
      const q = search.trim().toLowerCase();
      if (q) {
        const hit =
          c.id.toLowerCase().includes(q) ||
          c.campaignItem.title.toLowerCase().includes(q) ||
          c.campaignItem.itemName.toLowerCase().includes(q) ||
          c.merchantName.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [campaigns, subView, statusFilter, merchantFilter, activityFilter, search, todayStr]);

  const selectedCampaign = selectedCampaignId
    ? campaigns.find((c) => c.id === selectedCampaignId) || null
    : null;

  const activeSubMeta = SUB_TABS.find((t) => t.id === subView) || SUB_TABS[0];

  const handleConfirmAction = () => {
    if (!selectedCampaign || !modalAction) return;
    if (modalAction === 'approve') {
      approveCampaign(selectedCampaign.id);
      showToast(`"${selectedCampaign.campaignItem.title}" has been approved and published.`);
    } else if (modalAction === 'revision') {
      requestCampaignRevision(
        selectedCampaign.id,
        actionReason.trim() || 'Please update campaign details and resubmit for review.'
      );
      showToast(`Revision requested for "${selectedCampaign.campaignItem.title}".`);
    } else if (modalAction === 'reject') {
      rejectCampaign(
        selectedCampaign.id,
        actionReason.trim() || 'Campaign does not meet TopGo marketplace guidelines.'
      );
      showToast(`"${selectedCampaign.campaignItem.title}" has been rejected.`);
    } else if (modalAction === 'end') {
      endCampaign(selectedCampaign.id);
      showToast(`"${selectedCampaign.campaignItem.title}" has been marked completed.`);
    }
    setModalAction(null);
    setActionReason('');
  };

  // Dedicated Campaign Detail Page (supports Rank Campaign & Points Redemption Campaign)
  if (selectedCampaign) {
    const activityType = getActivityType(selectedCampaign);
    const isPointsCampaign = activityType === 'points_redemption';
    const effectiveStatus = getEffectiveStatus(selectedCampaign, todayStr);
    const merchant = merchants.find((m) => m.id === selectedCampaign.merchantId);
    const lb = getCampaignLeaderboard(selectedCampaign.id);
    const rankedLb = assignCompetitionRanks(lb);

    // Campaign-scoped coupons & comments from shared TopGo state
    const campaignCoupons = coupons.filter((cp) => cp.campaignId === selectedCampaign.id);
    const campaignComments = comments.filter((cm) => cm.campaignId === selectedCampaign.id && !cm.isDeleted);
    const commentsByUser = new Map<string, number>();
    campaignComments.forEach((cm) => {
      commentsByUser.set(cm.userId, (commentsByUser.get(cm.userId) || 0) + 1);
    });

    // Schedule progress
    const startMs = parseDayUtc(selectedCampaign.campaignItem.startDate);
    const endMs = parseDayUtc(selectedCampaign.campaignItem.endDate);
    const todayMs = parseDayUtc(todayStr);
    const totalDays = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1);
    const elapsedDays =
      todayMs < startMs
        ? 0
        : todayMs > endMs
          ? totalDays
          : Math.min(totalDays, Math.max(1, Math.round((todayMs - startMs) / (1000 * 60 * 60 * 24)) + 1));
    const timelineElapsedPct = Math.round((elapsedDays / totalDays) * 100);

    // Rank Campaign metrics
    const totalRankSlots = selectedCampaign.rankRewards.reduce(
      (sum, t) => sum + (t.quantity || t.rankTo - t.rankFrom + 1),
      0
    );
    const drawRequestedCount = selectedCampaign.randomDraw.enabled
      ? selectedCampaign.randomDraw.winnerCount
      : 0;
    const totalPoolSlots = totalRankSlots + drawRequestedCount;
    const rankWinnerCoupons = campaignCoupons.filter((cp) => cp.rewardSource === 'Rank Reward').length;
    const drawWinnerCoupons = campaignCoupons.filter((cp) => cp.rewardSource === 'Random Draw').length;
    const drawWinnersRecorded = selectedCampaign.randomDraw.drawResults?.length ?? 0;
    const actualDrawWinners = Math.max(drawWinnerCoupons, drawWinnersRecorded);
    const totalWinnersSelected = rankWinnerCoupons + actualDrawWinners;
    const drawInfo = getRandomDrawTypeInfo(
      selectedCampaign.randomDraw.prizeTitle,
      selectedCampaign.randomDraw.retailValue,
      selectedCampaign.randomDraw.rewardType,
      selectedCampaign.randomDraw.discountPercent
    );
    const totalScoreInvested = rankedLb.reduce((sum, entry) => sum + entry.score, 0);
    const topRankedScore = rankedLb.length > 0 ? Math.max(...rankedLb.map((e) => e.score)) : 0;
    const avgScore = rankedLb.length > 0 ? Math.round(totalScoreInvested / rankedLb.length) : 0;
    const poolCoveragePct =
      totalPoolSlots > 0
        ? Math.min(100, Math.round((rankedLb.length / totalPoolSlots) * 100))
        : 0;

    // Points Redemption Campaign metrics
    const pr = selectedCampaign.pointsRedemption;
    const prRewardItem = pr?.rewardItemName || selectedCampaign.campaignItem.itemName;
    const prRequiredPoints = pr?.requiredPoints ?? 0;
    const prOriginalPrice = pr?.originalPrice ?? selectedCampaign.campaignItem.retailValue;
    const prAvailableQty = pr?.availableQuantity ?? 0;
    const prTotalRedeemed = pr?.totalRedeemed ?? 0;
    const prRemainingQty = Math.max(0, prAvailableQty - prTotalRedeemed);
    const prTotalPointsUsed = prTotalRedeemed * prRequiredPoints;
    const prValidityDays = pr?.couponValidityDays ?? rewardSettings.globalCouponValidityDays;
    const prRecords = pr?.redemptionRecords ?? [];
    const prStockUsedPct =
      prAvailableQty > 0 ? Math.min(100, Math.round((prTotalRedeemed / prAvailableQty) * 100)) : 0;

    // Coupon Summary (live for Rank Campaigns; mock summary/coupons for Points Redemption)
    const couponCounts = (() => {
      if (isPointsCampaign && pr?.couponSummary && campaignCoupons.length === 0) {
        return pr.couponSummary;
      }
      const base = { issued: campaignCoupons.length, available: 0, redeemed: 0, expired: 0, revoked: 0 };
      campaignCoupons.forEach((cp) => {
        const st = getCouponComputedStatus(cp);
        if (st === 'active') base.available += 1;
        else if (st === 'redeemed') base.redeemed += 1;
        else if (st === 'expired') base.expired += 1;
        else if (st === 'revoked') base.revoked += 1;
      });
      return base;
    })();

    const redemptionRate =
      couponCounts.issued > 0 ? Math.round((couponCounts.redeemed / couponCounts.issued) * 100) : 0;
    const estimatedRankRewardValue = selectedCampaign.rankRewards.reduce(
      (sum, t) => sum + t.retailValue * (t.quantity || t.rankTo - t.rankFrom + 1),
      0
    );

    const isMerchantActive = merchant?.status === 'approved' && merchant?.accountEnabled !== false;
    const cooperationLabel =
      merchant?.status === 'approved'
        ? merchant.accountEnabled === false
          ? 'Disabled'
          : 'Active'
        : merchant?.status === 'pending'
          ? 'Pending'
          : merchant?.status === 'disabled'
            ? 'Disabled'
            : 'Inactive';

    const cooperationBadgeCls = isMerchantActive
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : merchant?.status === 'pending'
        ? 'bg-orange-50 text-orange-700 border-orange-200'
        : 'bg-slate-100 text-slate-600 border-slate-200';

    const canApprove =
      effectiveStatus === 'pending_review' ||
      effectiveStatus === 'revision_requested' ||
      effectiveStatus === 'rejected';
    const canRequestRevision =
      effectiveStatus === 'pending_review' || effectiveStatus === 'upcoming';
    const canReject =
      effectiveStatus === 'pending_review' ||
      effectiveStatus === 'revision_requested' ||
      effectiveStatus === 'upcoming';

    const campaignImage = selectedCampaign.campaignItem.imageUrl;
    const mapsUrl = selectedCampaign.shopDetails.googleMapsUrl || merchant?.mapsUrl;
    const isPaused = selectedCampaign.isEnabled === false;

    const getMatchingTierLabel = (rank: number) => {
      const tier = selectedCampaign.rankRewards.find((t) => rank >= t.rankFrom && rank <= t.rankTo);
      if (!tier) return selectedCampaign.randomDraw.enabled ? 'Draw Eligible' : '—';
      const info = getTierTypeInfo(tier);
      return info.isFree ? 'Free Reward' : info.discountValue;
    };

    const overviewCards = isPointsCampaign
      ? [
          {
            label: 'Total Redemptions',
            value: prTotalRedeemed.toLocaleString(),
            help: `Number of times users redeemed this reward using points (${prStockUsedPct}% of available stock).`,
            valueCls: 'text-orange-600',
            Icon: Gift,
            align: 'left' as const,
          },
          {
            label: 'Total Points Used',
            value: `${prTotalPointsUsed.toLocaleString()} pts`,
            help: `Total platform points deducted across all redemptions (${prRequiredPoints.toLocaleString()} pts per redemption).`,
            valueCls: 'text-slate-900',
            Icon: Coins,
            align: 'center' as const,
          },
          {
            label: 'Remaining Quantity',
            value: prRemainingQty.toLocaleString(),
            help: `Remaining vouchers available for redemption (of ${prAvailableQty.toLocaleString()} total allocated).`,
            valueCls: 'text-emerald-600',
            Icon: Package,
            align: 'center' as const,
          },
          {
            label: 'Coupons Issued',
            value: couponCounts.issued.toLocaleString(),
            help: `Total QR coupons generated for this campaign (${couponCounts.available} available, ${couponCounts.redeemed} redeemed).`,
            valueCls: 'text-slate-900',
            Icon: Ticket,
            align: 'right' as const,
          },
        ]
      : [
          {
            label: 'Total Participants',
            value: selectedCampaign.totalParticipants.toLocaleString(),
            help: 'Total unique users who joined this campaign leaderboard.',
            valueCls: 'text-orange-600',
            Icon: Users,
            align: 'left' as const,
          },
          {
            label: 'Ranked Users',
            value: rankedLb.length.toLocaleString(),
            help: 'Participants currently eligible with recorded points on the leaderboard.',
            valueCls: 'text-slate-900',
            Icon: Trophy,
            align: 'center' as const,
          },
          {
            label: 'Rank Winners',
            value: rankWinnerCoupons.toLocaleString(),
            help: `Rank reward coupons issued so far (out of ${totalRankSlots} estimated reward slots).`,
            valueCls: 'text-emerald-600',
            Icon: Award,
            align: 'center' as const,
          },
          {
            label: 'Random Draw Winners',
            value: selectedCampaign.randomDraw.enabled ? actualDrawWinners.toLocaleString() : '—',
            help: selectedCampaign.randomDraw.enabled
              ? `Winners selected from the random draw (${selectedCampaign.randomDraw.winnerCount} requested).`
              : 'Random draw is disabled for this campaign.',
            valueCls: 'text-slate-900',
            Icon: Shuffle,
            align: 'right' as const,
          },
        ];

    const couponBarSegments = [
      { key: 'available', label: 'Available', count: couponCounts.available, bar: 'bg-orange-500', dot: 'bg-orange-500' },
      { key: 'redeemed', label: 'Redeemed', count: couponCounts.redeemed, bar: 'bg-emerald-500', dot: 'bg-emerald-500' },
      { key: 'expired', label: 'Expired', count: couponCounts.expired, bar: 'bg-rose-400', dot: 'bg-rose-400' },
      { key: 'revoked', label: 'Revoked', count: couponCounts.revoked, bar: 'bg-slate-400', dot: 'bg-slate-400' },
    ];

    return (
      <div className="space-y-5">
        {/* Top Utility Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectCampaign(null)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Campaigns</span>
          </button>
          <span className="text-[11px] text-slate-400">
            Platform CMS / Campaign Management / Detail
          </span>
        </div>

        {/* 1. HERO CAMPAIGN HEADER CARD */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {selectedCampaign.campaignItem.title}
              </h1>
              <ActivityTypeBadge type={activityType} />
              <DetailStatusPill status={effectiveStatus} />
              {isPaused && effectiveStatus === 'live' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-full">
                  Paused
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>
                Campaign ID:{' '}
                <strong className="font-mono text-slate-800">{selectedCampaign.id}</strong>
              </span>
              <span>
                Submission Date:{' '}
                <strong className="font-mono text-slate-800">
                  {formatIsoDay(selectedCampaign.submittedAt)}
                </strong>
              </span>
              <span>
                Merchant:{' '}
                <strong className="text-slate-800">
                  {merchant?.name || selectedCampaign.merchantName}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canReject && (
              <button
                type="button"
                onClick={() => {
                  setActionReason('');
                  setModalAction('reject');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-xl transition-colors whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>
            )}
            {canRequestRevision && (
              <button
                type="button"
                onClick={() => {
                  setActionReason('');
                  setModalAction('revision');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-xl transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Request Revision</span>
              </button>
            )}
            {canApprove && (
              <button
                type="button"
                onClick={() => setModalAction('approve')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition-colors whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Approve & Publish</span>
              </button>
            )}
            {effectiveStatus === 'live' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const nextEnabled = isPaused;
                    setCampaignEnabled(selectedCampaign.id, nextEnabled, 'Platform Admin');
                    showToast(
                      nextEnabled
                        ? `"${selectedCampaign.campaignItem.title}" has been resumed.`
                        : `"${selectedCampaign.campaignItem.title}" has been paused.`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition-colors whitespace-nowrap"
                >
                  {isPaused ? (
                    <>
                      <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Resume Campaign</span>
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-3.5 h-3.5 text-orange-600" />
                      <span>Pause Campaign</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setModalAction('end')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap"
                >
                  <StopCircle className="w-3.5 h-3.5" />
                  <span>End</span>
                </button>
              </>
            )}
          </div>
        </section>

        {toastMsg && (
          <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {selectedCampaign.reviewNote && (
          <div
            className={`px-4 py-3.5 rounded-xl border text-xs ${
              effectiveStatus === 'revision_requested'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="font-semibold mb-0.5">
              {effectiveStatus === 'revision_requested' ? 'Revision Note Sent to Merchant' : 'Rejection Reason'}
            </div>
            <p>{selectedCampaign.reviewNote}</p>
          </div>
        )}

        {/* 2. 4 OVERVIEW KPI CARDS */}
        <section aria-label="Campaign overview" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {overviewCards.map(({ label, value, help, valueCls, Icon, align }) => (
            <div
              key={label}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <span>{label}</span>
                  <InfoTooltip text={help} align={align} />
                </div>
                <div className={`text-2xl font-bold font-mono tabular-nums mt-1.5 ${valueCls}`}>
                  {value}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            </div>
          ))}
        </section>

        {/* 3. TWO-COLUMN MAIN LAYOUT */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
          {/* LEFT COLUMN (2/3 width) */}
          <div className="xl:col-span-2 space-y-5">
            {/* CAMPAIGN INFORMATION */}
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-orange-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Campaign Information
                </h2>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="w-full sm:w-44 h-28 shrink-0 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                    <MediaFallback
                      src={campaignImage}
                      alt={selectedCampaign.campaignItem.title}
                      className="w-full h-full object-cover"
                      fallbackLabel={selectedCampaign.campaignItem.itemName}
                    />
                  </div>

                  <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 content-start">
                    <div className="sm:col-span-2">
                      <div className="text-[11px] text-slate-400">Campaign Name</div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {selectedCampaign.campaignItem.title}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Original Price</div>
                      <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                        {formatCurrency(selectedCampaign.campaignItem.retailValue)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Created Date</div>
                      <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                        {formatIsoDay(selectedCampaign.submittedAt)}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <div className="text-[11px] text-slate-400">Campaign Period</div>
                      <div className="text-xs sm:text-sm font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                        {formatIsoDay(selectedCampaign.campaignItem.startDate)}
                        <span className="mx-1.5 text-slate-400">→</span>
                        {formatIsoDay(selectedCampaign.campaignItem.endDate)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* REWARD CONFIGURATION */}
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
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
                <span className="text-xs text-slate-400">
                  {isPointsCampaign ? 'Points Redemption Campaign' : 'Rank Campaign'}
                </span>
              </div>

              {isPointsCampaign ? (
                <div className="p-5 space-y-4">
                  <div className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/40">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0">
                        <MediaFallback
                          src={campaignImage}
                          alt={prRewardItem}
                          className="w-full h-full object-cover"
                          fallbackLabel={prRewardItem}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-400">Reward Item</div>
                        <div className="text-sm font-bold text-slate-900 truncate">{prRewardItem}</div>
                        {prOriginalPrice > 0 && (
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            Original Price: {formatCurrency(prOriginalPrice)}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="sm:text-right shrink-0">
                      <div className="text-[11px] text-slate-400">Required Platform Points</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-orange-600 mt-0.5">
                        {prRequiredPoints.toLocaleString()} pts
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <div className="text-slate-500">Available Quantity</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                        {prAvailableQty.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-3 bg-orange-50/40 border border-orange-200 rounded-xl">
                      <div className="text-slate-500">Total Redeemed</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-orange-600 mt-1">
                        {prTotalRedeemed.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-3 bg-emerald-50/40 border border-emerald-200 rounded-xl">
                      <div className="text-slate-500">Remaining Quantity</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 mt-1">
                        {prRemainingQty.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Redemption Progress</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-800">
                        {prTotalRedeemed} / {prAvailableQty} ({prStockUsedPct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full transition-all"
                        style={{ width: `${prStockUsedPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Tag className="w-3.5 h-3.5 text-orange-600" />
                      <span>Coupon Information</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50/60 border border-slate-200 rounded-xl text-xs">
                      <div>
                        <div className="text-slate-400">Validity Period</div>
                        <div className="font-mono font-semibold text-slate-900 mt-0.5">
                          {prValidityDays} days after redemption
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Code Format</div>
                        <div className="font-mono font-semibold text-slate-900 mt-0.5">
                          {rewardSettings.couponCodePrefix}-XXXXXX
                        </div>
                      </div>
                      <div className="sm:col-span-2 pt-2 border-t border-slate-200/70">
                        <div className="text-slate-400">Redemption Notes</div>
                        <p className="text-slate-600 mt-0.5 leading-relaxed">
                          {pr?.couponNotes ||
                            selectedCampaign.shopDetails.pickupInstructions ||
                            'Present active TopGo QR coupon in-store before expiration.'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-900">Rank Rewards</h3>
                    <span className="text-xs text-slate-500">
                      {selectedCampaign.rankRewards.length} tier(s) · {totalRankSlots} estimated winners
                    </span>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold">
                          <th className="py-2.5 px-4">Reward Item</th>
                          <th className="py-2.5 px-4 whitespace-nowrap">Rank From / To</th>
                          <th className="py-2.5 px-4 whitespace-nowrap">Reward Type</th>
                          <th className="py-2.5 px-4 whitespace-nowrap">Discount Value</th>
                          <th className="py-2.5 px-4 text-right whitespace-nowrap">Est. Winners</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedCampaign.rankRewards.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-6 text-center text-slate-400">
                              No rank rewards configured.
                            </td>
                          </tr>
                        ) : (
                          selectedCampaign.rankRewards.map((tier) => {
                            const info = getTierTypeInfo(tier);
                            const qty = tier.quantity || tier.rankTo - tier.rankFrom + 1;
                            const valueStr = info.isFree
                              ? `100% Free (${formatCurrency(tier.retailValue)})`
                              : info.discountValue;
                            return (
                              <tr key={tier.id} className="bg-white">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-9 h-9 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                                      <MediaFallback
                                        src={campaignImage}
                                        alt={tier.prizeTitle}
                                        className="w-full h-full object-cover"
                                        fallbackLabel={tier.prizeTitle}
                                      />
                                    </div>
                                    <span className="font-semibold text-slate-900 leading-snug">
                                      {tier.prizeTitle}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                                  Rank {tier.rankFrom} – {tier.rankTo}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-md bg-orange-50 text-orange-700 border border-orange-200/80">
                                    {info.isFree ? 'Free Reward' : 'Percentage Discount'}
                                  </span>
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                                  {valueStr}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                                  {qty}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Random Draw Summary Box */}
                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                        <Shuffle className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">Random Draw</span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 text-[10px] font-semibold border rounded-full ${
                              selectedCampaign.randomDraw.enabled
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {selectedCampaign.randomDraw.enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 truncate">
                          {selectedCampaign.randomDraw.enabled
                            ? `${selectedCampaign.randomDraw.prizeTitle || 'Lucky Draw Prize'} · ${drawInfo.typeLabel} (${drawInfo.discountValue})`
                            : 'Only Rank Rewards apply to this campaign.'}
                        </div>
                      </div>
                    </div>
                    {selectedCampaign.randomDraw.enabled && (
                      <div className="sm:text-right shrink-0">
                        <div className="text-[11px] text-slate-400">Requested Draw Winners</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                          {selectedCampaign.randomDraw.winnerCount}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* COUPON SUMMARY */}
            <section className="bg-white border border-slate-200 rounded-2xl">
              <div className="px-5 py-3.5 border-b border-slate-100 rounded-t-2xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-orange-600 shrink-0" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Coupon Summary
                  </h2>
                  <InfoTooltip
                    text="Available = unused and valid. Redeemed = used in store. Expired = past validity period. Revoked = cancelled by admin."
                    align="left"
                  />
                </div>
                <span className="text-xs text-slate-400">
                  {couponCounts.issued} issued record(s)
                </span>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="text-[11px] text-slate-500">Total Coupons Issued</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {couponCounts.issued}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-orange-200 bg-orange-50/30">
                    <div className="text-[11px] text-slate-500">Available Coupons</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-orange-600 mt-1">
                      {couponCounts.available}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/30">
                    <div className="text-[11px] text-slate-500">Redeemed Coupons</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-emerald-600 mt-1">
                      {couponCounts.redeemed}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-rose-200 bg-rose-50/30">
                    <div className="text-[11px] text-slate-500">Expired Coupons</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-rose-600 mt-1">
                      {couponCounts.expired}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="text-[11px] text-slate-500">Revoked Coupons</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-slate-700 mt-1">
                      {couponCounts.revoked}
                    </div>
                  </div>
                </div>

                {couponCounts.issued > 0 ? (
                  <div className="space-y-2.5">
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden flex">
                      {couponBarSegments.map(
                        (seg) =>
                          seg.count > 0 && (
                            <div
                              key={seg.key}
                              className={`h-full ${seg.bar}`}
                              style={{ width: `${(seg.count / couponCounts.issued) * 100}%` }}
                            />
                          )
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                      {couponBarSegments.map((seg) => (
                        <span key={seg.key} className="inline-flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${seg.dot}`} />
                          <span>{seg.label}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    No coupons have been issued for this campaign yet.
                  </p>
                )}
              </div>
            </section>

            {/* PARTICIPATION RECORDS */}
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-orange-600 shrink-0" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Participation Records
                  </h2>
                </div>
                <span className="text-xs text-slate-400">
                  {isPointsCampaign
                    ? `${prRecords.length} of ${prTotalRedeemed} redemption(s)`
                    : `${rankedLb.length} participant(s)`}
                </span>
              </div>

              <div className="overflow-x-auto">
                {isPointsCampaign ? (
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2.5 px-5">Participant</th>
                        <th className="py-2.5 px-4 text-right">Points Used</th>
                        <th className="py-2.5 px-4">Coupon Code</th>
                        <th className="py-2.5 px-4">Coupon Status</th>
                        <th className="py-2.5 px-5 text-right">Redeemed Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {prRecords.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 px-4 text-center text-xs text-slate-400">
                            No points redemptions recorded yet.
                          </td>
                        </tr>
                      ) : (
                        prRecords.map((rec) => (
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
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-orange-600 whitespace-nowrap">
                              {rec.pointsUsed.toLocaleString()} pts
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                              {rec.couponCode}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <StatusLabel status={rec.couponStatus} />
                            </td>
                            <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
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
                      <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-2.5 px-5 w-14">Rank</th>
                        <th className="py-2.5 px-4">Participant</th>
                        <th className="py-2.5 px-4 text-right">Point</th>
                        <th className="py-2.5 px-4 text-right">Comments</th>
                        <th className="py-2.5 px-4">Reward Tier</th>
                        <th className="py-2.5 px-5 text-right">Last Active</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rankedLb.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 px-4 text-center text-xs text-slate-400">
                            No participation records yet.
                          </td>
                        </tr>
                      ) : (
                        rankedLb.slice(0, 10).map((entry) => (
                          <tr key={entry.id} className="bg-white">
                            <td className="py-3 px-5 font-mono tabular-nums font-bold text-slate-700">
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
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-orange-600 whitespace-nowrap">
                              {entry.score.toLocaleString()}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                              {commentsByUser.get(entry.userId) || 0}
                            </td>
                            <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                              {getMatchingTierLabel(entry.rank)}
                            </td>
                            <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                              {formatIsoDay(entry.boostedAt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN (1/3 width) */}
          <div className="space-y-5">
            {/* CAMPAIGN STATUS */}
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
                <Radio className="w-4 h-4 text-orange-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Campaign Status
                </h2>
              </div>
              <div className="p-5 space-y-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Current Status</span>
                  <DetailStatusPill status={effectiveStatus} />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Schedule Progress</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      Day {elapsedDays} of {totalDays}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-500 rounded-full transition-all"
                      style={{ width: `${timelineElapsedPct}%` }}
                    />
                  </div>
                </div>

                <dl className="space-y-2.5 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Submission Date</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatIsoDay(selectedCampaign.submittedAt)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Start Date</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatIsoDay(selectedCampaign.campaignItem.startDate)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">End Date</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatIsoDay(selectedCampaign.campaignItem.endDate)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Activity Type</dt>
                    <dd
                      className={`font-semibold ${
                        isPointsCampaign ? 'text-emerald-600' : 'text-orange-600'
                      }`}
                    >
                      {isPointsCampaign ? 'Points Redemption' : 'Rank'}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* MERCHANT INFORMATION */}
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-orange-600 shrink-0" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Merchant Information
                  </h2>
                </div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 text-[10px] font-semibold border rounded-full ${cooperationBadgeCls}`}
                >
                  {cooperationLabel}
                </span>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                    <MediaFallback
                      src={merchant?.avatarUrl || selectedCampaign.campaignItem.imageUrl}
                      alt={selectedCampaign.merchantName}
                      className="w-full h-full object-cover"
                      fallbackLabel={selectedCampaign.merchantName}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {merchant?.name || selectedCampaign.merchantName}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {merchant?.category || selectedCampaign.category}
                    </div>
                  </div>
                </div>

                <dl className="space-y-2 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-400">Merchant ID</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {merchant?.id || selectedCampaign.merchantId}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-400">Business Category</dt>
                    <dd className="font-semibold text-slate-900">
                      {merchant?.category || selectedCampaign.category}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-400">Partner Status</dt>
                    <dd className="font-semibold text-slate-900">{cooperationLabel}</dd>
                  </div>
                </dl>

                <dl className="space-y-2.5 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-slate-400">Shop Address</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {selectedCampaign.shopDetails.branchLocation || merchant?.address || '—'}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-slate-400">Phone Number</dt>
                      <dd className="font-mono font-medium text-slate-900 mt-0.5">
                        {selectedCampaign.shopDetails.contactPhone || merchant?.phone || '—'}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-slate-400">Opening Hours</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {selectedCampaign.shopDetails.openingHours || merchant?.openingHours || '—'}
                      </dd>
                    </div>
                  </div>
                  {merchant?.email && (
                    <div className="flex items-start gap-2.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <dt className="text-slate-400">Contact Email</dt>
                        <dd className="font-medium text-slate-900 mt-0.5 truncate">
                          {merchant.email}
                        </dd>
                      </div>
                    </div>
                  )}
                </dl>

                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-orange-700 bg-orange-50/60 hover:bg-orange-100 border border-orange-200 rounded-xl transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </section>

            {/* PARTICIPATION SNAPSHOT */}
            <section className="bg-white border border-slate-200 rounded-2xl">
              <div className="px-5 py-3.5 border-b border-slate-100 rounded-t-2xl flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-orange-600 shrink-0" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Participation Snapshot
                </h2>
              </div>

              <div className="p-5 space-y-3.5 text-xs">
                {isPointsCampaign ? (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-slate-500">
                          <span>Stock Coverage</span>
                          <InfoTooltip
                            text="Share of total allocated vouchers that have been redeemed so far."
                            align="left"
                          />
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {prTotalRedeemed} / {prAvailableQty} vouchers
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-orange-500 rounded-full transition-all"
                          style={{ width: `${prStockUsedPct}%` }}
                        />
                      </div>
                    </div>
                    <dl className="space-y-2.5 pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-500">Points / Redemption</dt>
                        <dd className="font-mono tabular-nums font-semibold text-slate-900">
                          {prRequiredPoints.toLocaleString()} pts
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-500">Total Points Used</dt>
                        <dd className="font-mono tabular-nums font-bold text-orange-600">
                          {prTotalPointsUsed.toLocaleString()}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-500">Remaining Quantity</dt>
                        <dd className="font-mono tabular-nums font-semibold text-emerald-600">
                          {prRemainingQty.toLocaleString()}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-500">Campaign Comments</dt>
                        <dd className="font-mono tabular-nums font-semibold text-slate-900">
                          {campaignComments.length}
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
                            text="Number of ranked participants relative to total configured reward slots (rank + draw)."
                            align="left"
                          />
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {rankedLb.length} / {totalPoolSlots} slots
                        </span>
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
                        <dd className="font-mono tabular-nums font-semibold text-slate-900">
                          {scoreSettings.minBoostScore} pts
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-500">Total Points Invested</dt>
                        <dd className="font-mono tabular-nums font-bold text-orange-600">
                          {totalScoreInvested.toLocaleString()}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-500">Top Ranked Points</dt>
                        <dd className="font-mono tabular-nums font-semibold text-slate-900">
                          {topRankedScore.toLocaleString()}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-500">Campaign Comments</dt>
                        <dd className="font-mono tabular-nums font-semibold text-slate-900">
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

        {/* Confirmation Modal */}
        {modalAction && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
            <div
              role="dialog"
              aria-modal="true"
              className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {modalAction === 'approve' && 'Confirm Approve & Publish'}
                    {modalAction === 'revision' && 'Request Campaign Revision'}
                    {modalAction === 'reject' && 'Confirm Campaign Rejection'}
                    {modalAction === 'end' && 'End Live Campaign'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedCampaign.campaignItem.title} · {selectedCampaign.merchantName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalAction(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {modalAction === 'approve' && (
                <p className="text-sm text-slate-600 leading-relaxed">
                  Approving will immediately publish this campaign to the TopGo Cambodia marketplace
                  so users can join, comment, and compete for rewards.
                </p>
              )}

              {modalAction === 'end' && (
                <p className="text-sm text-slate-600 leading-relaxed">
                  Ending this campaign stops new user joins and moves it to Completed Campaigns.
                  Existing winners keep their issued coupons.
                </p>
              )}

              {(modalAction === 'revision' || modalAction === 'reject') && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    {modalAction === 'revision'
                      ? 'Revision Instructions for Merchant'
                      : 'Rejection Reason'}
                  </label>
                  <textarea
                    rows={3}
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder={
                      modalAction === 'revision'
                        ? 'e.g., Please upload a clearer campaign photo and verify opening hours.'
                        : 'e.g., Reward terms do not comply with TopGo campaign guidelines.'
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAction(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAction}
                  className={`px-4 py-2 text-xs font-semibold text-white rounded-lg transition-colors ${
                    modalAction === 'approve'
                      ? 'bg-orange-600 hover:bg-orange-700'
                      : modalAction === 'revision'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : modalAction === 'reject'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-slate-800 hover:bg-slate-900'
                  }`}
                >
                  {modalAction === 'approve' && 'Approve & Publish'}
                  {modalAction === 'revision' && 'Send Revision Request'}
                  {modalAction === 'reject' && 'Reject Campaign'}
                  {modalAction === 'end' && 'Mark Completed'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Campaign List View
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{activeSubMeta.label}</h1>
          <p className="text-sm text-slate-600 mt-1">{activeSubMeta.description}</p>
        </div>
      </div>

      {/* Sub-view Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200">
        {SUB_TABS.map((tab) => {
          const active = subView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSubViewChange(tab.id)}
              className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
                active
                  ? 'border-orange-600 text-orange-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono tabular-nums text-[11px] text-slate-400">
                {tabCounts[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaign name, item, or merchant..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          />
        </div>

        <select
          aria-label="Filter by merchant"
          value={merchantFilter}
          onChange={(e) => setMerchantFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
        >
          <option value="all">All Merchants</option>
          {merchants.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by activity type"
          value={activityFilter}
          onChange={(e) => setActivityFilter(e.target.value as 'all' | CampaignActivityType)}
          className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
        >
          <option value="all">All Activity Types</option>
          <option value="rank">Rank</option>
          <option value="points_redemption">Points Redemption</option>
        </select>

        {subView === 'all' && (
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | CampaignStatus)}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          >
            <option value="all">All Statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="revision_requested">Revision Requested</option>
            <option value="live">Live</option>
            <option value="upcoming">Upcoming</option>
            <option value="ended">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        )}
      </div>

      {/* Campaigns Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Campaign</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Merchant</th>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Rewards</th>
                <th className="py-3 px-4 text-right">Participants</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-slate-500">
                    No campaigns found in this view.
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map((camp) => {
                  const st = getEffectiveStatus(camp, todayStr);
                  const type = getActivityType(camp);
                  const isPoints = type === 'points_redemption';
                  const rankSlots = camp.rankRewards.reduce(
                    (s, r) => s + (r.quantity || r.rankTo - r.rankFrom + 1),
                    0
                  );
                  return (
                    <tr
                      key={camp.id}
                      onClick={() => onSelectCampaign(camp.id)}
                      className="hover:bg-orange-50/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                            <MediaFallback
                              src={camp.campaignItem.imageUrl}
                              alt={camp.campaignItem.title}
                              className="w-full h-full object-cover"
                              fallbackLabel={camp.campaignItem.itemName}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate max-w-[240px]">
                              {camp.campaignItem.title}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                              {isPoints && camp.pointsRedemption
                                ? `${formatCurrency(camp.campaignItem.retailValue)} · ${camp.pointsRedemption.requiredPoints} pts`
                                : formatCurrency(camp.campaignItem.retailValue)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <ActivityTypeBadge type={type} shortLabel />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-800">{camp.merchantName}</div>
                        <div className="text-[11px] text-slate-500">{camp.category}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <CampaignPeriodText
                          startDate={camp.campaignItem.startDate}
                          endDate={camp.campaignItem.endDate}
                          className="text-xs"
                          startClassName="text-slate-700"
                          endClassName="text-slate-400"
                        />
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {isPoints && camp.pointsRedemption ? (
                          <span>
                            <span className="font-mono font-semibold text-orange-700">
                              {camp.pointsRedemption.requiredPoints} pts
                            </span>
                            {' · '}
                            {camp.pointsRedemption.totalRedeemed}/{camp.pointsRedemption.availableQuantity} redeemed
                          </span>
                        ) : (
                          <>
                            {rankSlots} rank
                            {camp.randomDraw.enabled ? ` · ${camp.randomDraw.winnerCount} draw` : ''}
                          </>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {isPoints && camp.pointsRedemption
                          ? camp.pointsRedemption.totalRedeemed.toLocaleString()
                          : camp.totalParticipants.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusLabel status={st} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCampaign(camp.id);
                          }}
                          className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                        >
                          {st === 'pending_review' ? 'Review' : 'View'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
