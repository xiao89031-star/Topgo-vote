import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  Copy,
  XCircle,
  Users,
  Dice5,
  BarChart3,
  FileText,
  Award,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Clock,
  Ban,
  Ticket,
  Power,
  PowerOff,
  PauseCircle,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, ClaimableReward, Coupon } from '../../types/topgo';
import { StatusLabel } from '../shared/StatusLabel';
import {
  assignCompetitionRanks,
  formatCampaignPeriod,
  formatCurrency,
  formatDateShort,
  getRandomDrawRewardLabel,
  getTierRewardLabel,
  estimateTotalRankWinners,
} from '../MerchantApp/helpers';

type DetailTab = 'overview' | 'participants' | 'rank_rewards' | 'random_draw' | 'analytics';

interface MerchantCampaignDetailProps {
  campaign: Campaign;
  onBack: () => void;
  onEdit: (campaignId: string) => void;
  onDuplicate: (campaignId: string) => void;
  onCancel: (campaignId: string) => void;
}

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
    coupons,
    claimableRewards,
    rewardSettings,
    getCouponComputedStatus,
    getCouponEffectiveExpiry,
    issueRankRewardCoupon,
    runCampaignRandomDraw,
    setCampaignEnabled,
  } = useTopGo();

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDisable, setConfirmDisable] = useState(false);

  const rawLeaderboard = useMemo(
    () => getCampaignLeaderboard(campaign.id),
    [getCampaignLeaderboard, campaign.id]
  );

  const ranked = useMemo(() => assignCompetitionRanks(rawLeaderboard), [rawLeaderboard]);

  const rankWinners = useMemo(() => {
    if (campaign.rankRewardsEnabled === false) return [];
    return ranked.filter((entry) =>
      campaign.rankRewards.some((tier) => entry.rank >= tier.rankFrom && entry.rank <= tier.rankTo)
    );
  }, [ranked, campaign.rankRewards, campaign.rankRewardsEnabled]);

  const rankWinnerIds = useMemo(() => new Set(rankWinners.map((w) => w.userId)), [rankWinners]);

  const eligibleForDraw = useMemo(() => {
    const lbIds = new Set(ranked.map((e) => e.userId));
    const fromLb = ranked.filter((e) => !rankWinnerIds.has(e.userId)).length;
    const extraEntrants = campaign.drawEntrantIds.filter(
      (id) => !rankWinnerIds.has(id) && !lbIds.has(id)
    ).length;
    return fromLb + extraEntrants;
  }, [ranked, rankWinnerIds, campaign.drawEntrantIds]);

  const drawWinnersCount = campaign.randomDraw.drawResults?.length || 0;
  const actualWinnersTotal = rankWinners.length + drawWinnersCount;
  const estRankWinners = estimateTotalRankWinners(campaign);

  const campaignCoupons = useMemo(
    () => coupons.filter((cp) => cp.campaignId === campaign.id),
    [coupons, campaign.id]
  );

  const campaignRewards = useMemo(
    () => claimableRewards.filter((rw) => rw.campaignId === campaign.id),
    [claimableRewards, campaign.id]
  );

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

  const computeStatusSummary = (items: { coupon?: Coupon; reward?: ClaimableReward }[]) => {
    let notClaimed = 0;
    let active = 0;
    let redeemed = 0;
    let expiredOrRevoked = 0;
    let notSent = 0;
    for (const item of items) {
      if (item.coupon) {
        const st = getCouponComputedStatus(item.coupon);
        if (st === 'active') active += 1;
        else if (st === 'redeemed') redeemed += 1;
        else expiredOrRevoked += 1;
      } else if (item.reward) {
        notClaimed += 1;
      } else {
        notSent += 1;
      }
    }
    return { notClaimed, active, redeemed, expiredOrRevoked, notSent };
  };

  const rankStatusSummary = useMemo(
    () =>
      computeStatusSummary(
        rankWinners.map((w) => getWinnerClaimState(w.userId, 'Rank Reward'))
      ),
    [rankWinners, campaignCoupons, campaignRewards, rewardSettings.globalCouponValidityDays]
  );

  const drawStatusSummary = useMemo(
    () =>
      computeStatusSummary(
        (campaign.randomDraw.drawResults || []).map((w) =>
          getWinnerClaimState(w.userId, 'Random Draw', w.couponId, w.rewardId)
        )
      ),
    [campaign.randomDraw.drawResults, campaignCoupons, campaignRewards, rewardSettings.globalCouponValidityDays]
  );

  const renderStatusStrip = (summary: ReturnType<typeof computeStatusSummary>) => (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      <div className="px-3.5 py-2.5 rounded-lg bg-amber-50/70 border border-amber-200/80 flex items-center justify-between">
        <span className="text-[11px] font-medium text-amber-800">Not Claimed</span>
        <span className="text-sm font-bold font-mono tabular-nums text-amber-900">
          {summary.notClaimed + summary.notSent}
        </span>
      </div>
      <div className="px-3.5 py-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between">
        <span className="text-[11px] font-medium text-emerald-800">Active (Unused)</span>
        <span className="text-sm font-bold font-mono tabular-nums text-emerald-900">
          {summary.active}
        </span>
      </div>
      <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
        <span className="text-[11px] font-medium text-slate-600">Redeemed</span>
        <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
          {summary.redeemed}
        </span>
      </div>
      <div className="px-3.5 py-2.5 rounded-lg bg-rose-50/70 border border-rose-200/80 flex items-center justify-between">
        <span className="text-[11px] font-medium text-rose-800">Expired / Revoked</span>
        <span className="text-sm font-bold font-mono tabular-nums text-rose-900">
          {summary.expiredOrRevoked}
        </span>
      </div>
    </div>
  );

  const renderCouponCodeCell = (coupon?: Coupon, reward?: ClaimableReward) => {
    if (coupon) {
      const st = getCouponComputedStatus(coupon);
      const codeClass =
        st === 'active'
          ? 'text-emerald-700 font-semibold'
          : st === 'redeemed'
          ? 'text-slate-600 font-medium'
          : st === 'expired'
          ? 'text-rose-700 font-medium'
          : 'text-slate-500 line-through';
      return <span className={`font-mono text-xs whitespace-nowrap ${codeClass}`}>{coupon.code}</span>;
    }
    if (reward) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 whitespace-nowrap">
          <Lock className="w-3 h-3 shrink-0" />
          <span>Hidden until claimed</span>
        </span>
      );
    }
    return <span className="text-xs text-slate-400">—</span>;
  };

  const renderCouponStatusCell = (
    coupon?: Coupon,
    reward?: ClaimableReward,
    onSendReward?: () => void
  ) => {
    if (coupon) {
      const st = getCouponComputedStatus(coupon);
      const expiry = getCouponEffectiveExpiry(coupon);
      if (st === 'active') {
        return (
          <div className="flex flex-col items-end gap-0.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
              <Ticket className="w-3.5 h-3.5 shrink-0" />
              <span>Claimed · Active</span>
            </span>
            <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">
              Exp {formatDateShort(expiry.toISOString())}
            </span>
          </div>
        );
      }
      if (st === 'redeemed') {
        return (
          <div className="flex flex-col items-end gap-0.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 whitespace-nowrap">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Redeemed</span>
            </span>
            <span className="text-[10px] text-slate-500 whitespace-nowrap">
              {coupon.redeemedAt ? formatDateShort(coupon.redeemedAt) : 'Used'}
              {coupon.redeemedBy ? ` · ${coupon.redeemedBy.split(' (')[0]}` : ''}
            </span>
          </div>
        );
      }
      if (st === 'expired') {
        return (
          <div className="flex flex-col items-end gap-0.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Expired</span>
            </span>
            <span className="text-[10px] font-mono text-rose-600/80 whitespace-nowrap">
              Exp {formatDateShort(expiry.toISOString())}
            </span>
          </div>
        );
      }
      return (
        <div className="flex flex-col items-end gap-0.5">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 whitespace-nowrap">
            <Ban className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span>Revoked</span>
          </span>
          {coupon.revokeReason && (
            <span className="text-[10px] text-slate-500 max-w-[160px] truncate" title={coupon.revokeReason}>
              {coupon.revokeReason}
            </span>
          )}
        </div>
      );
    }

    if (reward) {
      return (
        <div className="flex flex-col items-end gap-0.5">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Not Claimed</span>
          </span>
          <span className="text-[10px] text-slate-500 whitespace-nowrap">
            Waiting for user to claim
          </span>
        </div>
      );
    }

    if (onSendReward) {
      return (
        <button
          onClick={onSendReward}
          className="px-3 py-1.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg whitespace-nowrap"
        >
          Send Reward
        </button>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Not Claimed</span>
      </span>
    );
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

  const dailyBars = useMemo(() => {
    const base = Math.max(campaign.totalParticipants, 14);
    const weights = [0.5, 0.72, 0.65, 0.9, 0.82, 1.0, 0.78];
    const now = new Date();
    return weights.map((w, idx) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - idx));
      return {
        label: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
        value: campaign.totalParticipants === 0 ? 0 : Math.max(1, Math.round((base * w) / 7)),
      };
    });
  }, [campaign.totalParticipants]);

  const maxBar = Math.max(...dailyBars.map((b) => b.value), 5);

  const tabs: { id: DetailTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', Icon: FileText },
    { id: 'participants', label: 'Participants', Icon: Users },
    { id: 'rank_rewards', label: 'Rank Rewards', Icon: Award },
    { id: 'random_draw', label: 'Random Draw', Icon: Dice5 },
    { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
  ];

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

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <button
            onClick={onBack}
            className="p-2 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shrink-0"
            aria-label="Back to campaigns"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 truncate">
                {campaign.campaignItem.title}
              </h1>
              <StatusLabel status={campaign.status} />
              {canToggle && !isCampaignEnabled && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
                  <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Disabled</span>
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono">
                {formatCampaignPeriod(campaign.campaignItem.startDate, campaign.campaignItem.endDate)}
              </span>
              <span>·</span>
              <span className="font-mono">{campaign.totalParticipants} participants</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {canToggle && (
            <button
              type="button"
              onClick={handleToggleEnabled}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                isCampaignEnabled
                  ? 'text-amber-700 bg-white border border-amber-200 hover:bg-amber-50'
                  : 'text-white bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {isCampaignEnabled ? (
                <>
                  <PowerOff className="w-3.5 h-3.5" />
                  <span>Disable Campaign</span>
                </>
              ) : (
                <>
                  <Power className="w-3.5 h-3.5" />
                  <span>Enable Campaign</span>
                </>
              )}
            </button>
          )}
          {canEdit && (
            <button
              onClick={() => onEdit(campaign.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}
          <button
            onClick={() => onDuplicate(campaign.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>
          {canCancel && (
            <button
              onClick={() => setConfirmCancel(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      </div>

      {/* Disabled Notice Banner */}
      {canToggle && !isCampaignEnabled && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <PauseCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
            <div>
              <div className="font-semibold">Campaign Disabled Early</div>
              <div className="text-xs mt-0.5 text-amber-800">
                This campaign is hidden from the TopGo User App and is not accepting new joins, boosts, or comments.
                {campaign.disabledAt && (
                  <span>
                    {' '}Disabled on {formatDateShort(campaign.disabledAt)}
                    {campaign.disabledBy ? ` by ${campaign.disabledBy}` : ''}.
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleEnabled}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shrink-0"
          >
            <Power className="w-3.5 h-3.5" />
            <span>Re-enable</span>
          </button>
        </div>
      )}

      {/* Admin Feedback Notice */}
      {campaign.reviewNote && (campaign.status === 'revision_requested' || campaign.status === 'rejected') && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
          <div>
            <div className="font-semibold">
              Platform Admin Feedback ({campaign.status === 'revision_requested' ? 'Revision Required' : 'Rejected'})
            </div>
            <div className="text-xs mt-0.5">{campaign.reviewNote}</div>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border flex items-center justify-between gap-3 ${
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
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 5 Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 overflow-x-auto">
          <nav className="flex px-4 gap-1 min-w-max">
            {tabs.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-orange-600 text-orange-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
                <div className="flex flex-col sm:flex-row gap-5">
                  <img
                    src={campaign.campaignItem.imageUrl}
                    alt={campaign.campaignItem.title}
                    className="w-full sm:w-52 h-40 object-cover rounded-xl border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 flex items-center">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full">
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="text-[11px] text-slate-500">Original Price</div>
                        <div className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                          {formatCurrency(campaign.campaignItem.retailValue)}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="text-[11px] text-slate-500">Participants</div>
                        <div className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                          {campaign.totalParticipants.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="text-[11px] text-slate-500">Est. Winners</div>
                        <div className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                          {estRankWinners + (campaign.randomDraw.enabled ? campaign.randomDraw.winnerCount : 0)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                    <div className="text-sm font-semibold text-slate-900">Rank Rewards</div>
                    {campaign.rankRewardsEnabled === false || campaign.rankRewards.length === 0 ? (
                      <div className="text-xs text-slate-500">Disabled for this campaign.</div>
                    ) : (
                      <div className="space-y-1.5">
                        {campaign.rankRewards.map((t) => (
                          <div key={t.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                            <span className="font-mono text-slate-700">
                              Rank {t.rankFrom === t.rankTo ? t.rankFrom : `${t.rankFrom}–${t.rankTo}`}
                            </span>
                            <span className="font-semibold text-slate-900">{getTierRewardLabel(t)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                    <div className="text-sm font-semibold text-slate-900">Random Draw</div>
                    {!campaign.randomDraw.enabled ? (
                      <div className="text-xs text-slate-500">Disabled for this campaign.</div>
                    ) : (
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <span className="text-slate-600">Reward</span>
                          <span className="font-semibold text-slate-900">{getRandomDrawRewardLabel(campaign.randomDraw)}</span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-slate-600">Requested Winners</span>
                          <span className="font-mono font-bold text-slate-900">{campaign.randomDraw.winnerCount}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
            </div>
          )}

          {/* PARTICIPANTS */}
          {activeTab === 'participants' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Participants</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {campaign.totalParticipants} total participants · {ranked.length} active on leaderboard
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 px-4">Participant</th>
                      <th className="py-2.5 px-4">Handle</th>
                      <th className="py-2.5 px-4 text-right">Score</th>
                      <th className="py-2.5 px-4">Last Activity</th>
                      {isCampaignEnded && <th className="py-2.5 px-4">Reward Status</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ranked.length === 0 ? (
                      <tr>
                        <td colSpan={isCampaignEnded ? 5 : 4} className="py-10 text-center text-sm text-slate-500">
                          No participant activity recorded yet.
                        </td>
                      </tr>
                    ) : (
                      ranked.map((entry) => {
                        const isRankWinner = rankWinnerIds.has(entry.userId);
                        const isDrawWinner = campaign.randomDraw.drawResults?.some((d) => d.userId === entry.userId);
                        return (
                          <tr key={entry.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-semibold text-slate-900">{entry.userName}</td>
                            <td className="py-3 px-4 text-xs font-mono text-slate-500">{entry.userHandle}</td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                              {entry.score.toLocaleString()}
                            </td>
                            <td className="py-3 px-4 text-xs font-mono text-slate-500">
                              {formatDateShort(entry.boostedAt)}
                            </td>
                            {isCampaignEnded && (
                              <td className="py-3 px-4 text-xs font-medium">
                                {isRankWinner ? (
                                  <span className="text-orange-700">Rank Reward Winner</span>
                                ) : isDrawWinner ? (
                                  <span className="text-emerald-700">Random Draw Winner</span>
                                ) : (
                                  <span className="text-slate-500">Did Not Win</span>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RANK REWARDS */}
          {activeTab === 'rank_rewards' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {isCampaignEnded ? 'Rank Rewards Configuration & Winners' : 'Rank Rewards Configuration'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure up to 5 non-overlapping tiers. Winners are excluded from Random Draw automatically.
                </p>
              </div>

              {campaign.rankRewardsEnabled === false || campaign.rankRewards.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  Rank Rewards are disabled for this campaign.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {campaign.rankRewards.map((tier) => (
                      <div key={tier.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-semibold text-slate-700">
                            Rank {tier.rankFrom === tier.rankTo ? tier.rankFrom : `${tier.rankFrom}–${tier.rankTo}`}
                          </span>
                          <span className="text-xs font-bold text-orange-700">
                            {getTierRewardLabel(tier)}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-2 font-mono">
                          Est. slots: {Math.max(0, tier.rankTo - tier.rankFrom + 1)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {isCampaignEnded ? (
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <h3 className="text-sm font-semibold text-slate-900">
                          Rank Reward Winners ({rankWinners.length})
                        </h3>
                        <span className="text-[11px] text-slate-500">
                          Coupon codes stay hidden until the winner taps Claim in the User App.
                        </span>
                      </div>

                      {rankWinners.length > 0 && renderStatusStrip(rankStatusSummary)}

                      {rankWinners.length === 0 ? (
                        <div className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl border border-slate-100">
                          No participants qualified for Rank Rewards.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                          <table className="w-full text-sm text-left">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                                <th className="py-2.5 px-4">Rank</th>
                                <th className="py-2.5 px-4">Winner</th>
                                <th className="py-2.5 px-4 text-right">Score</th>
                                <th className="py-2.5 px-4">Reward</th>
                                <th className="py-2.5 px-4">Coupon Code</th>
                                <th className="py-2.5 px-4 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {rankWinners.map((w) => {
                                const tier = campaign.rankRewards.find((r) => w.rank >= r.rankFrom && w.rank <= r.rankTo);
                                const { coupon, reward } = getWinnerClaimState(w.userId, 'Rank Reward');
                                return (
                                  <tr key={w.id} className="hover:bg-slate-50/70">
                                    <td className="py-3 px-4 font-mono font-bold text-slate-900">#{w.rank}</td>
                                    <td className="py-3 px-4">
                                      <div className="font-semibold text-slate-900">{w.userName}</div>
                                      <div className="text-[11px] font-mono text-slate-500">{w.userHandle}</div>
                                    </td>
                                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                                      {w.score.toLocaleString()}
                                    </td>
                                    <td className="py-3 px-4 text-xs font-semibold text-slate-900 whitespace-nowrap">
                                      {tier ? getTierRewardLabel(tier) : '—'}
                                    </td>
                                    <td className="py-3 px-4">{renderCouponCodeCell(coupon, reward)}</td>
                                    <td className="py-3 px-4 text-right">
                                      {renderCouponStatusCell(coupon, reward, () => handleIssueCoupon(w, w.rank))}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                      <p className="text-[11px] text-slate-500">
                        Redeemed and expired coupons sync in real time across Campaign Detail and{' '}
                        <span className="font-semibold text-slate-700">Coupon Management</span> (Redeemed Coupons &amp; Coupon History).
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                      Winners and reward fulfillment will be revealed once this campaign has ended.
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* RANDOM DRAW */}
          {activeTab === 'random_draw' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Random Draw</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Only participants who did not win a Rank Reward are eligible. Each user can win once.
                  </p>
                </div>

                {campaign.randomDraw.enabled && !campaign.randomDraw.drawExecuted && isCampaignEnded && (
                  <button
                    onClick={handleRunDraw}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg shrink-0"
                  >
                    <Dice5 className="w-4 h-4" />
                    <span>Run Random Draw</span>
                  </button>
                )}
              </div>

              {!campaign.randomDraw.enabled ? (
                <div className="py-10 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  Random Draw is disabled for this campaign.
                </div>
              ) : (
                <>
                  <div className={`grid grid-cols-2 ${isCampaignEnded ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-3`}>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[11px] text-slate-500">Reward</div>
                      <div className="text-lg font-bold text-orange-700 mt-1">{getRandomDrawRewardLabel(campaign.randomDraw)}</div>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[11px] text-slate-500">Requested Winners</div>
                      <div className="text-lg font-bold font-mono text-slate-900 mt-1">{campaign.randomDraw.winnerCount}</div>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[11px] text-slate-500">Eligible Participants</div>
                      <div className="text-lg font-bold font-mono text-slate-900 mt-1">{eligibleForDraw}</div>
                    </div>
                    {isCampaignEnded && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[11px] text-slate-500">Actual Winners</div>
                        <div className="text-lg font-bold font-mono text-slate-900 mt-1">{drawWinnersCount}</div>
                      </div>
                    )}
                  </div>

                  {!isCampaignEnded ? (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                      Random Draw execution and winners will be available once this campaign has ended.
                    </div>
                  ) : campaign.randomDraw.drawExecuted ? (
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <Lock className="w-3.5 h-3.5" />
                          <span>Random Draw executed and locked</span>
                        </div>
                        <span className="text-[11px] text-slate-500">
                          Coupon codes stay hidden until the winner taps Claim in the User App.
                        </span>
                      </div>

                      {(campaign.randomDraw.drawResults || []).length > 0 && renderStatusStrip(drawStatusSummary)}

                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-sm text-left">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                              <th className="py-2.5 px-4">Winner</th>
                              <th className="py-2.5 px-4">Orig. Rank</th>
                              <th className="py-2.5 px-4 text-right">Score Used</th>
                              <th className="py-2.5 px-4">Prize</th>
                              <th className="py-2.5 px-4">Coupon Code</th>
                              <th className="py-2.5 px-4 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(campaign.randomDraw.drawResults || []).map((w) => {
                              const { coupon, reward } = getWinnerClaimState(
                                w.userId,
                                'Random Draw',
                                w.couponId,
                                w.rewardId
                              );
                              return (
                                <tr key={`${w.userId}_${w.rewardId || w.couponId || w.originalRank}`} className="hover:bg-slate-50/70">
                                  <td className="py-3 px-4 font-semibold text-slate-900">{w.userName}</td>
                                  <td className="py-3 px-4 font-mono text-xs text-slate-600">#{w.originalRank}</td>
                                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                                    {w.score.toLocaleString()}
                                  </td>
                                  <td className="py-3 px-4 text-xs font-semibold text-slate-900 whitespace-nowrap">
                                    {getRandomDrawRewardLabel(campaign.randomDraw)}
                                  </td>
                                  <td className="py-3 px-4">{renderCouponCodeCell(coupon, reward)}</td>
                                  <td className="py-3 px-4 text-right">
                                    {renderCouponStatusCell(coupon, reward)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Redeemed and expired coupons sync in real time across Campaign Detail and{' '}
                        <span className="font-semibold text-slate-700">Coupon Management</span> (Redeemed Coupons &amp; Coupon History).
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                      Random Draw has not been executed yet. Actual winners will be capped at the number of eligible participants.
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className={`grid grid-cols-2 ${isCampaignEnded ? 'sm:grid-cols-5' : 'sm:grid-cols-2'} gap-3`}>
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="text-[11px] text-slate-500">Total Participants</div>
                  <div className="text-xl font-bold font-mono text-slate-900 mt-1">{campaign.totalParticipants}</div>
                </div>
                {isCampaignEnded && (
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="text-[11px] text-slate-500">Rank Winners</div>
                    <div className="text-xl font-bold font-mono text-slate-900 mt-1">{rankWinners.length}</div>
                  </div>
                )}
                {isCampaignEnded && (
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="text-[11px] text-slate-500">Draw Winners</div>
                    <div className="text-xl font-bold font-mono text-slate-900 mt-1">{drawWinnersCount}</div>
                  </div>
                )}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                  <div className="text-[11px] text-slate-500">Eligible for Draw</div>
                  <div className="text-xl font-bold font-mono text-slate-900 mt-1">{eligibleForDraw}</div>
                </div>
                {isCampaignEnded && (
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="text-[11px] text-slate-500">Actual Winners</div>
                    <div className="text-xl font-bold font-mono text-orange-600 mt-1">{actualWinnersTotal}</div>
                  </div>
                )}
              </div>

              <div className="p-5 rounded-xl border border-slate-200">
                <div className="mb-4">
                  <h3 className="text-sm font-semibold text-slate-900">Daily Participation (Last 7 Days)</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Campaign-specific join volume</p>
                </div>
                <div className="h-44 flex items-end justify-between gap-3 pt-4">
                  {dailyBars.map((bar) => {
                    const heightPct = maxBar > 0 ? Math.max(4, Math.round((bar.value / maxBar) * 100)) : 4;
                    return (
                      <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                        <span className="text-[11px] font-mono text-slate-600">{bar.value}</span>
                        <div
                          className="w-full max-w-[44px] bg-orange-500 hover:bg-orange-600 rounded-t-md transition-colors"
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">{bar.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cancel Confirmation Modal */}
      {confirmCancel && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Cancel Campaign?</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to cancel <strong>{campaign.campaignItem.title}</strong>? It will be marked as Cancelled and removed from review.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmCancel(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                Keep Campaign
              </button>
              <button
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
      {/* Disable Campaign Confirmation Modal */}
      {confirmDisable && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Disable Campaign?</h3>
            <p className="text-sm text-slate-600">
              Disable <strong>{campaign.campaignItem.title}</strong> early? It will be hidden from the TopGo User App and stop accepting new joins, boosts, and comments until you re-enable it.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmDisable(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                Keep Enabled
              </button>
              <button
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
