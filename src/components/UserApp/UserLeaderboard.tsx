import React from 'react';
import { Trophy, TrendingUp } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';

interface UserLeaderboardProps {
  campaignId: string;
  onGoBoost: () => void;
}

export const UserLeaderboard: React.FC<UserLeaderboardProps> = ({ campaignId, onGoBoost }) => {
  const { campaigns, user, getCampaignLeaderboard, getUserCampaignRank } = useTopGo();
  const campaign = campaigns.find((c) => c.id === campaignId);
  if (!campaign) return null;

  const entries = getCampaignLeaderboard(campaign.id);
  const myRank = getUserCampaignRank(campaign.id);

  return (
    <div className="space-y-4 pb-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-emerald-700">{campaign.merchantName}</div>
          <h1 className="text-base font-bold text-slate-900">Live Leaderboard</h1>
          <div className="text-xs text-slate-500 mt-0.5">
            Your Rank: <strong className="font-mono text-slate-900">{myRank ? `#${myRank}` : 'Not ranked'}</strong>
          </div>
        </div>
        <button
          onClick={onGoBoost}
          className="min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Boost</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
        {entries.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No one has boosted yet. Be #1 on this campaign!
          </div>
        ) : (
          entries.map((entry, idx) => {
            const rank = idx + 1;
            const isMe = entry.userId === user.id;
            const tier = campaign.rankRewards.find(
              (r) => rank >= r.rankFrom && rank <= r.rankTo
            );

            return (
              <div
                key={entry.id}
                className={`px-4 py-3.5 flex items-center justify-between gap-3 ${
                  isMe ? 'bg-emerald-50/70' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-full font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                      rank === 1
                        ? 'bg-amber-100 text-amber-800'
                        : rank <= 3
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    #{rank}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {entry.userName} {isMe ? '(You)' : ''}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                      {tier ? (
                        <>
                          <Trophy className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>{tier.prizeTitle}</span>
                        </>
                      ) : (
                        <span>{entry.userHandle}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-bold font-mono tabular-nums text-emerald-700">
                    {entry.score}
                  </div>
                  <div className="text-[10px] text-slate-400">pts</div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
