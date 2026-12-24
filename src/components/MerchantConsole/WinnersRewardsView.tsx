import React, { useEffect, useState } from 'react';
import {
  Trophy,
  Sparkles,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Users,
  Gift,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, RankRewardTier } from '../../types/topgo';
import { StatusLabel } from '../shared/StatusLabel';
import { MediaFallback } from '../shared/MediaFallback';

const PAGE_SIZE = 6;

const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;

const getTierTypeInfo = (tier: RankRewardTier): { isFree: boolean; discountPercent: number; label: string } => {
  if (tier.rewardType === 'Free') {
    return { isFree: true, discountPercent: 100, label: 'Free' };
  }
  if (tier.rewardType === 'Discount') {
    const pct = tier.discountPercent ?? 50;
    return { isFree: false, discountPercent: pct, label: `${pct}% OFF` };
  }
  const pctMatch = tier.prizeTitle.match(/(\d+)\s*%/i);
  if (pctMatch) {
    const pct = Math.min(99, Number(pctMatch[1]));
    return { isFree: false, discountPercent: pct, label: `${pct}% OFF` };
  }
  return { isFree: true, discountPercent: 100, label: 'Free' };
};

const formatRankRange = (from: number, to: number) =>
  from === to ? `Rank #${from}` : `Rank #${from}–${to}`;

interface EligibleDrawEntry {
  userId: string;
  userName: string;
  userHandle: string;
  originalRank: number;
  score: number;
}

interface WinnersRewardsViewProps {
  initialCampaignId?: string | null;
}

export const WinnersRewardsView: React.FC<WinnersRewardsViewProps> = ({ initialCampaignId }) => {
  const {
    activeMerchant,
    campaigns,
    user,
    getCampaignLeaderboard,
  } = useTopGo();

  const myCampaigns = campaigns.filter(
    (c) => c.merchantId === activeMerchant.id && (c.status === 'live' || c.status === 'ended')
  );

  const [selectedId, setSelectedId] = useState<string>(
    (initialCampaignId && myCampaigns.some((c) => c.id === initialCampaignId)
      ? initialCampaignId
      : myCampaigns[0]?.id) || ''
  );
  const [page, setPage] = useState<number>(1);
  const [showAllWinners, setShowAllWinners] = useState<boolean>(false);
  const [drawPage, setDrawPage] = useState<number>(1);
  const [showAllDrawEntries, setShowAllDrawEntries] = useState<boolean>(false);

  useEffect(() => {
    if (initialCampaignId && myCampaigns.some((c) => c.id === initialCampaignId)) {
      setSelectedId(initialCampaignId);
      setPage(1);
      setShowAllWinners(false);
      setDrawPage(1);
      setShowAllDrawEntries(false);
    }
  }, [initialCampaignId]);

  useEffect(() => {
    if (!myCampaigns.some((c) => c.id === selectedId)) {
      setSelectedId(myCampaigns[0]?.id || '');
      setPage(1);
      setShowAllWinners(false);
      setDrawPage(1);
      setShowAllDrawEntries(false);
    }
  }, [activeMerchant.id, myCampaigns, selectedId]);

  const selected: Campaign | undefined =
    myCampaigns.find((c) => c.id === selectedId) || myCampaigns[0];

  const handleCampaignChange = (nextId: string) => {
    setSelectedId(nextId);
    setPage(1);
    setShowAllWinners(false);
    setDrawPage(1);
    setShowAllDrawEntries(false);
  };

  // Compute Leaderboard Rank Winners & Eligible Random Draw Pool
  const lb = selected ? getCampaignLeaderboard(selected.id) : [];

  const maxRankTo = selected
    ? selected.rankRewards.reduce((max, r) => Math.max(max, r.rankTo), 0)
    : 0;
  const eligibleRankStart = maxRankTo + 1;
  const eligibleRankRangeLabel = `Rank #${eligibleRankStart} onwards`;

  const qualifyingRankEntries = selected
    ? lb
        .map((entry, idx) => {
          const rank = idx + 1;
          const tier = selected.rankRewards.find(
            (r) => rank >= r.rankFrom && rank <= r.rankTo
          );
          return tier ? { entry, rank, tier } : null;
        })
        .filter((item): item is { entry: (typeof lb)[number]; rank: number; tier: RankRewardTier } => item !== null)
    : [];

  const rankWinnerIds = new Set(qualifyingRankEntries.map((item) => item.entry.userId));
  const lbUserIds = new Set(lb.map((e) => e.userId));

  const eligibleDrawPool: EligibleDrawEntry[] = selected
    ? [
        ...lb
          .map((e, idx) => ({ entry: e, rank: idx + 1 }))
          .filter(({ entry }) => !rankWinnerIds.has(entry.userId))
          .map(({ entry, rank }) => ({
            userId: entry.userId,
            userName: entry.userName,
            userHandle: entry.userHandle,
            originalRank: rank,
            score: entry.score,
          })),
        ...selected.drawEntrantIds
          .filter((uid) => !rankWinnerIds.has(uid) && !lbUserIds.has(uid))
          .map((uid, idx) => ({
            userId: uid,
            userName: uid === user.id ? user.name : `Member ${uid.replace('u_', '').toUpperCase()}`,
            userHandle: uid === user.id ? user.handle : `@${uid.replace('u_', '')}`,
            originalRank: lb.length + idx + 1,
            score: 0,
          })),
      ]
    : [];

  const totalQualifying = qualifyingRankEntries.length;
  const totalPages = Math.max(1, Math.ceil(totalQualifying / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleRankEntries = showAllWinners
    ? qualifyingRankEntries
    : qualifyingRankEntries.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const totalEligibleDraw = eligibleDrawPool.length;
  const totalDrawPages = Math.max(1, Math.ceil(totalEligibleDraw / PAGE_SIZE));
  const safeDrawPage = Math.min(drawPage, totalDrawPages);
  const visibleDrawEntries = showAllDrawEntries
    ? eligibleDrawPool
    : eligibleDrawPool.slice((safeDrawPage - 1) * PAGE_SIZE, safeDrawPage * PAGE_SIZE);

  const freeTiers = selected
    ? selected.rankRewards.filter((t) => getTierTypeInfo(t).isFree)
    : [];
  const discountTiers = selected
    ? selected.rankRewards.filter((t) => !getTierTypeInfo(t).isFree)
    : [];

  const freeTotalQty = freeTiers.reduce((acc, t) => acc + t.quantity, 0);
  const discountTotalQty = discountTiers.reduce((acc, t) => acc + t.quantity, 0);

  const drawResults = selected?.randomDraw.drawResults || [];

  return (
    <div className="space-y-6">
      {/* Page Header + Campaign Dropdown Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Winners & Rewards</h1>
          <p className="text-sm text-slate-600 mt-1">
            Review leaderboard rank reward qualifiers and automatic random draw participants for{' '}
            <span className="font-medium text-slate-800">{activeMerchant.name}</span>.
          </p>
        </div>

        {myCampaigns.length > 0 && selected && (
          <div className="w-full lg:w-96">
            <label
              htmlFor="campaign-selector"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Selected Campaign
            </label>
            <div className="relative">
              <select
                id="campaign-selector"
                value={selected.id}
                onChange={(e) => handleCampaignChange(e.target.value)}
                className="w-full appearance-none bg-white border border-slate-200 hover:border-slate-300 rounded-lg pl-3.5 pr-10 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500 transition-colors"
              >
                {myCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.campaignItem.title} ({c.status === 'live' ? 'Live' : 'Ended'})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        )}
      </div>

      {myCampaigns.length === 0 || !selected ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No live or ended campaigns found for {activeMerchant.name}.
        </div>
      ) : (
        <>
          {/* Campaign Prize Summary Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-col lg:flex-row lg:items-center gap-5">
              {/* Item Thumbnail + Campaign Identity */}
              <div className="flex items-center gap-4 lg:w-[36%] shrink-0">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                  <MediaFallback
                    src={selected.campaignItem.imageUrl}
                    alt={selected.campaignItem.title}
                    className="w-full h-full object-cover"
                    fallbackLabel={selected.campaignItem.itemName}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <StatusLabel status={selected.status} />
                    <span className="text-xs text-slate-500">{selected.category}</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 leading-snug">
                    {selected.campaignItem.title}
                  </h2>
                  <div className="text-xs text-slate-600 flex items-center gap-2">
                    <span>Original Item Price</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(selected.campaignItem.retailValue)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Dynamic Prize Configuration Breakdown */}
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Rank Free Reward */}
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Rank Free Reward
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                      Free
                    </span>
                  </div>
                  {freeTiers.length > 0 ? (
                    <div className="mt-2 space-y-0.5">
                      <div className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                        {freeTiers.map((t) => formatRankRange(t.rankFrom, t.rankTo)).join(', ')}
                      </div>
                      <div className="text-xs text-slate-600 tabular-nums">
                        {freeTotalQty} {freeTotalQty === 1 ? 'Winner' : 'Winners'}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-slate-400">Not configured</div>
                  )}
                </div>

                {/* Rank Discount Reward */}
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Rank Discount
                    </span>
                    <span className="text-[11px] font-semibold text-orange-700 whitespace-nowrap">
                      {discountTiers.length > 0
                        ? discountTiers.map((t) => getTierTypeInfo(t).label).join(' / ')
                        : '—'}
                    </span>
                  </div>
                  {discountTiers.length > 0 ? (
                    <div className="mt-2 space-y-0.5">
                      <div className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                        {discountTiers.map((t) => formatRankRange(t.rankFrom, t.rankTo)).join(', ')}
                      </div>
                      <div className="text-xs text-slate-600 tabular-nums">
                        {discountTotalQty} {discountTotalQty === 1 ? 'Winner' : 'Winners'}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-slate-400">No discount tier</div>
                  )}
                </div>

                {/* Random Draw Reward */}
                <div className="rounded-lg border border-orange-200/80 bg-orange-50/50 p-3.5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-800">
                      Random Draw
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                      Free
                    </span>
                  </div>
                  {selected.randomDraw.enabled ? (
                    <div className="mt-2 space-y-0.5">
                      <div className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                        {eligibleRankRangeLabel}
                      </div>
                      <div className="text-xs text-slate-600 tabular-nums">
                        {selected.randomDraw.winnerCount}{' '}
                        {selected.randomDraw.winnerCount === 1 ? 'Winner Slot' : 'Winner Slots'}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-slate-400">Disabled</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Two-Column Main Layout */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Leaderboard Rank Rewards */}
            <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-orange-600 shrink-0" />
                  <h2 className="text-base font-semibold text-slate-900">
                    Leaderboard Rank Rewards
                  </h2>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {totalQualifying} qualifying {totalQualifying === 1 ? 'winner' : 'winners'}
                </span>
              </div>

              {qualifyingRankEntries.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No participants currently qualify for leaderboard rank rewards on this campaign.
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          <th className="py-3 pl-5 pr-3 whitespace-nowrap">Rank</th>
                          <th className="py-3 px-3 whitespace-nowrap">User</th>
                          <th className="py-3 px-3 text-right whitespace-nowrap">Score</th>
                          <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Reward Type</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {visibleRankEntries.map((item) => {
                          const tierType = getTierTypeInfo(item.tier);

                          return (
                            <tr
                              key={item.entry.id}
                              className="hover:bg-slate-50/70 transition-colors"
                            >
                              <td className="py-3.5 pl-5 pr-3 font-mono font-bold text-orange-700 tabular-nums whitespace-nowrap">
                                #{item.rank}
                              </td>
                              <td className="py-3.5 px-3">
                                <div className="font-medium text-slate-900 whitespace-nowrap">
                                  {item.entry.userName}
                                </div>
                                <div className="text-xs text-slate-400">
                                  {item.entry.userHandle}
                                </div>
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                                {item.entry.score}
                              </td>
                              <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                                <span
                                  className={`text-xs font-semibold ${
                                    tierType.isFree ? 'text-emerald-700' : 'text-orange-700'
                                  }`}
                                >
                                  {tierType.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination & View More Footer */}
                  {totalQualifying > PAGE_SIZE && (
                    <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-slate-500 tabular-nums">
                        {showAllWinners
                          ? `Showing all ${totalQualifying} rank reward winners`
                          : `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                              safePage * PAGE_SIZE,
                              totalQualifying
                            )} of ${totalQualifying} winners`}
                      </div>

                      <div className="flex items-center gap-2">
                        {!showAllWinners && totalPages > 1 && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setPage((p) => Math.max(1, p - 1))}
                              disabled={safePage === 1}
                              aria-label="Previous page"
                              className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2 text-xs font-mono text-slate-600 tabular-nums">
                              {safePage} / {totalPages}
                            </span>
                            <button
                              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                              disabled={safePage === totalPages}
                              aria-label="Next page"
                              className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        <button
                          onClick={() => {
                            setShowAllWinners((prev) => !prev);
                            setPage(1);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-md transition-colors whitespace-nowrap"
                        >
                          {showAllWinners ? 'Show Less' : `View More (${totalQualifying})`}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* RIGHT COLUMN: Random Draw */}
            <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-orange-600 shrink-0" />
                  <h2 className="text-base font-semibold text-slate-900">Random Draw</h2>
                </div>
                {selected.randomDraw.drawExecuted ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Draw Completed</span>
                  </span>
                ) : (
                  <span className="text-xs font-medium text-orange-700 whitespace-nowrap">
                    System Auto-Draw
                  </span>
                )}
              </div>

              <div className="p-5 space-y-4">
                {/* Eligible Participants & Winner Slots (Strictly Separate) */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>Eligible Participants</span>
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-slate-900 tabular-nums">
                      {eligibleDrawPool.length}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      Outside rank prize tiers
                    </div>
                  </div>

                  <div className="rounded-lg border border-orange-200/80 bg-orange-50/50 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-orange-800">
                      <Gift className="w-3.5 h-3.5 text-orange-600" />
                      <span>Winner Slots</span>
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-orange-700 tabular-nums">
                      {selected.randomDraw.winnerCount}
                    </div>
                    <div className="mt-0.5 text-[11px] text-orange-700/80">
                      Configured prize slots
                    </div>
                  </div>
                </div>

                {/* Eligible Rank Range */}
                <div className="rounded-lg border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600">Eligible Rank Range</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {eligibleRankRangeLabel}
                  </span>
                </div>

                {/* Participant / Winner Roster */}
                {selected.randomDraw.drawExecuted ? (
                  <div className="pt-2 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Random Draw Winners
                        </h3>
                        <p className="text-xs text-slate-500">
                          Selected automatically by the system when the campaign ended.
                        </p>
                      </div>
                      <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                        {drawResults.length}{' '}
                        {drawResults.length === 1 ? 'winner' : 'winners'}
                      </span>
                    </div>

                    {drawResults.length === 0 ? (
                      <div className="p-6 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center">
                        Draw completed. No winner records stored.
                      </div>
                    ) : (
                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              <th className="py-2.5 pl-4 pr-2 whitespace-nowrap">Rank</th>
                              <th className="py-2.5 px-2 whitespace-nowrap">Winner</th>
                              <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">Score</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {drawResults.map((winner) => (
                              <tr key={`${winner.userId}_${winner.couponCode}`} className="hover:bg-slate-50/70">
                                <td className="py-3 pl-4 pr-2 font-mono font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                                  #{winner.originalRank}
                                </td>
                                <td className="py-3 px-2 font-medium text-slate-900">
                                  {winner.userName}
                                </td>
                                <td className="py-3 pl-2 pr-4 text-right font-mono font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                                  {winner.score}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="pt-2 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Eligible Draw Pool
                        </h3>
                        <p className="text-xs text-slate-500">
                          System automatically draws {selected.randomDraw.winnerCount} winner
                          {selected.randomDraw.winnerCount === 1 ? '' : 's'} at campaign end.
                        </p>
                      </div>
                      <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                        {totalEligibleDraw} listed
                      </span>
                    </div>

                    {eligibleDrawPool.length === 0 ? (
                      <div className="p-6 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center">
                        No eligible participants outside the rank reward tiers yet.
                      </div>
                    ) : (
                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              <th className="py-2.5 pl-4 pr-2 whitespace-nowrap">Rank</th>
                              <th className="py-2.5 px-2 whitespace-nowrap">Participant</th>
                              <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">Score</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {visibleDrawEntries.map((participant) => (
                              <tr key={participant.userId} className="hover:bg-slate-50/70">
                                <td className="py-3 pl-4 pr-2 font-mono font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                                  #{participant.originalRank}
                                </td>
                                <td className="py-3 px-2">
                                  <div className="font-medium text-slate-900">
                                    {participant.userName}
                                  </div>
                                  <div className="text-xs text-slate-400">
                                    {participant.userHandle}
                                  </div>
                                </td>
                                <td className="py-3 pl-2 pr-4 text-right font-mono font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                                  {participant.score}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {totalEligibleDraw > PAGE_SIZE && (
                          <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2">
                            {!showAllDrawEntries && totalDrawPages > 1 ? (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => setDrawPage((p) => Math.max(1, p - 1))}
                                  disabled={safeDrawPage === 1}
                                  aria-label="Previous eligible participants page"
                                  className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-1.5 text-xs font-mono text-slate-600 tabular-nums">
                                  {safeDrawPage} / {totalDrawPages}
                                </span>
                                <button
                                  onClick={() => setDrawPage((p) => Math.min(totalDrawPages, p + 1))}
                                  disabled={safeDrawPage === totalDrawPages}
                                  aria-label="Next eligible participants page"
                                  className="p-1 rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-500 tabular-nums">
                                All {totalEligibleDraw} participants
                              </span>
                            )}

                            <button
                              onClick={() => {
                                setShowAllDrawEntries((prev) => !prev);
                                setDrawPage(1);
                              }}
                              className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded transition-colors whitespace-nowrap"
                            >
                              {showAllDrawEntries ? 'Show Less' : `View More (${totalEligibleDraw})`}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
