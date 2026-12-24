import React, { useEffect, useState } from 'react';
import { TrendingUp, Sparkles, CheckCircle2 } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';

interface UserBoostRankProps {
  campaignId: string;
  onGoLeaderboard: () => void;
  onGoEarn: () => void;
}

export const UserBoostRank: React.FC<UserBoostRankProps> = ({
  campaignId,
  onGoLeaderboard,
  onGoEarn,
}) => {
  const {
    campaigns,
    user,
    scoreSettings,
    getCampaignLeaderboard,
    getUserCampaignRank,
    boostCampaignRank,
  } = useTopGo();

  const minBoost = Math.max(1, scoreSettings.minBoostScore);
  const [amount, setAmount] = useState<number>(Math.max(minBoost, 30));
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    setAmount((prev) => Math.max(minBoost, prev));
  }, [minBoost]);

  const campaign = campaigns.find((c) => c.id === campaignId);
  if (!campaign) return null;

  const lb = getCampaignLeaderboard(campaign.id);
  const currentEntry = lb.find((e) => e.userId === user.id);
  const currentScore = currentEntry?.score || 0;
  const currentRank = getUserCampaignRank(campaign.id);

  // Simulate projected rank if user adds `amount`
  const projectedScore = currentScore + amount;
  const higherCount = lb.filter(
    (e) => e.userId !== user.id && e.score > projectedScore
  ).length;
  const projectedRank = higherCount + 1;

  const matchingTier = campaign.rankRewards.find(
    (r) => projectedRank >= r.rankFrom && projectedRank <= r.rankTo
  );

  const presets = Array.from(
    new Set([minBoost, 15, 30, 50, 100].filter((p) => p >= minBoost))
  ).slice(0, 4);

  const handleBoost = () => {
    const res = boostCampaignRank(campaign.id, amount);
    setFeedback(res);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="text-xs font-semibold text-emerald-700">{campaign.merchantName}</div>
        <h1 className="text-lg font-bold text-slate-900">Boost Leaderboard Rank</h1>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
          <div className="p-2 bg-slate-50 rounded-xl">
            <div className="text-[11px] text-slate-500">Current Rank</div>
            <div className="text-base font-bold font-mono text-slate-900">
              {currentRank ? `#${currentRank}` : 'Unranked'}
            </div>
          </div>
          <div className="p-2 bg-slate-50 rounded-xl">
            <div className="text-[11px] text-slate-500">Campaign Pts</div>
            <div className="text-base font-bold font-mono text-slate-900">{currentScore}</div>
          </div>
          <div className="p-2 bg-emerald-50 rounded-xl">
            <div className="text-[11px] text-emerald-700">Wallet</div>
            <div className="text-base font-bold font-mono text-emerald-800">
              {user.scoreBalance}
            </div>
          </div>
        </div>
      </div>

      {/* Boost Selector */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-700 block">Select Scores to Boost</span>
            <span className="text-[11px] text-slate-500">Min {minBoost} scores per boost</span>
          </div>
          <span className="text-sm font-bold font-mono text-emerald-700">+{amount} pts</span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setAmount(p)}
              className={`min-h-[42px] rounded-xl text-xs font-bold font-mono transition-colors ${
                amount === p
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              +{p}
            </button>
          ))}
        </div>

        <input
          type="range"
          min={minBoost}
          max={Math.max(minBoost, user.scoreBalance)}
          step={1}
          value={Math.min(Math.max(amount, minBoost), Math.max(minBoost, user.scoreBalance))}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="w-full accent-emerald-600"
        />

        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1">
          <div className="flex items-center justify-between font-semibold text-emerald-900">
            <span>Projected Rank After Boost</span>
            <span className="font-mono text-sm">#{projectedRank}</span>
          </div>
          <div className="text-emerald-800">
            {matchingTier
              ? `Qualifies for Rank #${matchingTier.rankFrom}${
                  matchingTier.rankTo > matchingTier.rankFrom ? `–${matchingTier.rankTo}` : ''
                }: ${matchingTier.prizeTitle}`
              : 'Climb higher to reach top reward tiers.'}
          </div>
        </div>

        {user.scoreBalance < amount ? (
          <button
            onClick={onGoEarn}
            className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Need More Scores — Earn Now</span>
          </button>
        ) : (
          <button
            onClick={handleBoost}
            className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <TrendingUp className="w-4 h-4" />
            <span>Confirm Boost (-{amount} Scores)</span>
          </button>
        )}

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
              feedback.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {feedback.message}
            </span>
            {feedback.ok && (
              <button
                onClick={onGoLeaderboard}
                className="font-bold underline whitespace-nowrap"
              >
                View Rank
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
