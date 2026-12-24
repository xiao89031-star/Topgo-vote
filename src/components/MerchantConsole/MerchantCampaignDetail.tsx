import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  Copy,
  XCircle,
  Users,
  Trophy,
  Dice5,
  BarChart3,
  FileText,
  Award,
  AlertTriangle,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign } from '../../types/topgo';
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

type DetailTab = 'overview' | 'participants' | 'rankings' | 'rank_rewards' | 'random_draw' | 'analytics';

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
    getCampaignLeaderboard,
    coupons,
    issueRankRewardCoupon,
    runCampaignRandomDraw,
  } = useTopGo();

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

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

  const canEdit =
    campaign.status === 'draft' ||
    campaign.status === 'revision_requested' ||
    campaign.status === 'rejected';

  const canCancel =
    campaign.status === 'draft' ||
    campaign.status === 'pending_review' ||
    campaign.status === 'revision_requested' ||
    campaign.status === 'upcoming';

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
    { id: 'rankings', label: 'Rankings', Icon: Trophy },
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

      {/* 6 Tabs */}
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
                        <div className="flex justify-between py-1 border-b border-slate-100">
                          <span className="text-slate-600">Requested Winners</span>
                          <span className="font-mono font-bold text-slate-900">{campaign.randomDraw.winnerCount}</span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-slate-600">Draw Status</span>
                          <span className="font-medium text-slate-800">
                            {campaign.randomDraw.drawExecuted ? 'Completed & Locked' : 'Pending Execution'}
                          </span>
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

          {/* RANKINGS */}
          {activeTab === 'rankings' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Participant Rankings</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tied scores share the exact same rank and reward; the next rank skips accordingly (e.g., 1, 2, 2, 4).
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 px-4">Rank</th>
                      <th className="py-2.5 px-4">Participant</th>
                      <th className="py-2.5 px-4 text-right">Score</th>
                      {isCampaignEnded && <th className="py-2.5 px-4">Matched Tier</th>}
                      {isCampaignEnded && <th className="py-2.5 px-4">Coupon</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ranked.length === 0 ? (
                      <tr>
                        <td colSpan={isCampaignEnded ? 5 : 3} className="py-10 text-center text-sm text-slate-500">
                          No ranking entries yet.
                        </td>
                      </tr>
                    ) : (
                      ranked.map((entry) => {
                        const matchedTier =
                          campaign.rankRewardsEnabled === false
                            ? undefined
                            : campaign.rankRewards.find((t) => entry.rank >= t.rankFrom && entry.rank <= t.rankTo);
                        const issuedCoupon = campaignCoupons.find(
                          (cp) => cp.userId === entry.userId && cp.rewardSource === 'Rank Reward'
                        );
                        return (
                          <tr key={entry.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                              #{entry.rank}
                              {entry.isTied && (
                                <span className="ml-1.5 text-[10px] font-semibold text-sky-700">Tied</span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">{entry.userName}</div>
                              <div className="text-[11px] font-mono text-slate-500">{entry.userHandle}</div>
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                              {entry.score.toLocaleString()}
                            </td>
                            {isCampaignEnded && (
                              <td className="py-3 px-4 text-xs">
                                {matchedTier ? (
                                  <span className="font-semibold text-orange-700">
                                    {getTierRewardLabel(matchedTier)}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                            )}
                            {isCampaignEnded && (
                              <td className="py-3 px-4 text-xs font-mono">
                                {issuedCoupon ? (
                                  <span className="text-emerald-700 font-semibold">{issuedCoupon.code}</span>
                                ) : matchedTier ? (
                                  <button
                                    onClick={() => handleIssueCoupon(entry, entry.rank)}
                                    className="px-2.5 py-1 text-[11px] font-semibold font-sans text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-md"
                                  >
                                    Issue Coupon
                                  </button>
                                ) : (
                                  <span className="text-slate-400">—</span>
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
              {!isCampaignEnded && (
                <p className="text-xs text-slate-500">
                  Final winners and reward assignments will be shown after the campaign ends.
                </p>
              )}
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
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Rank Reward Winners ({rankWinners.length})
                      </h3>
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
                                <th className="py-2.5 px-4 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {rankWinners.map((w) => {
                                const tier = campaign.rankRewards.find((r) => w.rank >= r.rankFrom && w.rank <= r.rankTo);
                                const coupon = campaignCoupons.find(
                                  (cp) => cp.userId === w.userId && cp.rewardSource === 'Rank Reward'
                                );
                                return (
                                  <tr key={w.id}>
                                    <td className="py-3 px-4 font-mono font-bold text-slate-900">#{w.rank}</td>
                                    <td className="py-3 px-4 font-semibold text-slate-900">{w.userName}</td>
                                    <td className="py-3 px-4 text-right font-mono tabular-nums">{w.score}</td>
                                    <td className="py-3 px-4 text-xs font-semibold text-slate-900">
                                      {tier ? getTierRewardLabel(tier) : '—'}
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                      {coupon ? (
                                        <span className="text-xs font-mono font-semibold text-emerald-700">{coupon.code}</span>
                                      ) : (
                                        <button
                                          onClick={() => handleIssueCoupon(w, w.rank)}
                                          className="px-3 py-1.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg"
                                        >
                                          Issue Coupon
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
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
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Random Draw executed and locked</span>
                      </div>
                      <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-sm text-left">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                              <th className="py-2.5 px-4">Winner</th>
                              <th className="py-2.5 px-4">Orig. Rank</th>
                              <th className="py-2.5 px-4">Prize</th>
                              <th className="py-2.5 px-4 text-right">Coupon Code</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(campaign.randomDraw.drawResults || []).map((w) => (
                              <tr key={w.couponId}>
                                <td className="py-3 px-4 font-semibold text-slate-900">{w.userName}</td>
                                <td className="py-3 px-4 font-mono text-xs text-slate-600">#{w.originalRank}</td>
                                <td className="py-3 px-4 text-xs font-semibold text-slate-900">
                                  {getRandomDrawRewardLabel(campaign.randomDraw)}
                                </td>
                                <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700">
                                  {w.couponCode}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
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
    </div>
  );
};
