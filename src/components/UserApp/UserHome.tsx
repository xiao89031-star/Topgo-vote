import React, { useState } from 'react';
import { Sparkles, Users, Trophy, ChevronRight, Clock, Gift, Star } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { useLoyalty } from '../../context/LoyaltyContext';
import { MediaFallback } from '../shared/MediaFallback';

interface UserHomeProps {
  onOpenCampaign: (campaignId: string) => void;
  onNavigateScreen: (screen: 'earn' | 'invite' | 'rewards' | 'my_scores' | 'loyalty') => void;
}

export const UserHome: React.FC<UserHomeProps> = ({ onOpenCampaign, onNavigateScreen }) => {
  const { campaigns, claimableRewards, user, scoreSettings, claimHourlyScore } = useTopGo();
  const { loyaltyUsers, getCheckinStateForUser } = useLoyalty();
  const loyaltyProfile = loyaltyUsers.find((u) => u.userId === user.id) || loyaltyUsers[0];
  const checkinState = getCheckinStateForUser(loyaltyProfile.userId);
  const [category, setCategory] = useState<string>('All');
  const [claimToast, setClaimToast] = useState<string | null>(null);
  const unclaimedRewards = claimableRewards.filter((r) => r.userId === user.id && !r.claimed);

  // Only Platform Admin-approved, enabled LIVE campaigns appear in TopGo User App
  const liveCampaigns = campaigns.filter((c) => c.status === 'live' && c.isEnabled !== false);
  const categories = ['All', ...Array.from(new Set(liveCampaigns.map((c) => c.category)))];

  const filtered = liveCampaigns.filter(
    (c) => category === 'All' || c.category === category
  );

  const handleQuickHourly = () => {
    const res = claimHourlyScore();
    setClaimToast(res.message);
    setTimeout(() => setClaimToast(null), 3000);
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Green Brand Hero Balance Card */}
      <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white rounded-2xl p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-emerald-100 font-medium">Available Score Balance</div>
            <div className="text-3xl font-extrabold font-mono tabular-nums tracking-tight mt-0.5">
              {user.scoreBalance}
            </div>
            <button
              onClick={() => onNavigateScreen('my_scores')}
              className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-100 hover:text-white"
            >
              <span>View score history</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            onClick={handleQuickHourly}
            className="min-h-[44px] px-3.5 py-2 bg-white text-emerald-800 hover:bg-emerald-50 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>+{scoreSettings.hourlyScore} Hourly</span>
          </button>
        </div>

        {claimToast && (
          <div className="mt-3 px-3 py-2 bg-emerald-800/70 rounded-lg text-xs font-medium text-white">
            {claimToast}
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-emerald-500/50 grid grid-cols-2 gap-2">
          <button
            onClick={() => onNavigateScreen('earn')}
            className="min-h-[40px] px-3 py-1.5 bg-emerald-800/40 hover:bg-emerald-800/60 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Earn Scores</span>
          </button>
          <button
            onClick={() => onNavigateScreen('invite')}
            className="min-h-[40px] px-3 py-1.5 bg-emerald-800/40 hover:bg-emerald-800/60 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Invite (+{scoreSettings.inviteScore})</span>
          </button>
        </div>
      </div>

      {/* Loyalty / Platform Points Entry (Independent from Vote Score) */}
      <button
        type="button"
        onClick={() => onNavigateScreen('loyalty')}
        className="w-full text-left bg-white border border-orange-200 hover:border-orange-300 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <Star className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900">
              Platform Points ·{' '}
              <span className="font-mono text-orange-600">
                {loyaltyProfile.platformPointsBalance.toLocaleString()} pts
              </span>
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              {checkinState.alreadyCheckedInToday
                ? 'Daily Check-in done · Browse Loyalty Rewards'
                : `Day ${checkinState.nextDay} Check-in ready (+${checkinState.nextPoints} pts)`}
            </div>
          </div>
        </div>
        <span className="px-2.5 py-1.5 bg-orange-600 text-white text-[11px] font-bold rounded-lg shrink-0">
          Loyalty
        </span>
      </button>

      {/* Reward Won Notification Banner */}
      {unclaimedRewards.length > 0 && (
        <button
          type="button"
          onClick={() => onNavigateScreen('rewards')}
          className="w-full text-left bg-orange-50 border border-orange-200 hover:border-orange-300 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-orange-900">
                You have {unclaimedRewards.length} reward{unclaimedRewards.length > 1 ? 's' : ''} to claim!
              </div>
              <div className="text-[11px] text-orange-700 truncate">
                {unclaimedRewards[0].prizeTitle}
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1.5 bg-orange-600 text-white text-[11px] font-bold rounded-lg shrink-0">
            Claim
          </span>
        </button>
      )}

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors shrink-0 ${
              category === cat
                ? 'bg-emerald-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Live Campaigns Feed */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Live Drops Near You</h2>
          <span className="text-xs font-mono text-slate-500">{filtered.length} active</span>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            No live campaigns in this category right now.
          </div>
        ) : (
          filtered.map((camp) => (
            <div
              key={camp.id}
              onClick={() => onOpenCampaign(camp.id)}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden cursor-pointer hover:border-emerald-300 transition-colors"
            >
              <div className="relative">
                <MediaFallback
                  src={camp.campaignItem.imageUrl}
                  alt={camp.campaignItem.itemName}
                  className="w-full h-44 object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white">
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-emerald-200">
                      {camp.merchantName} · {camp.category}
                    </div>
                    <div className="text-sm font-bold truncate">{camp.campaignItem.itemName}</div>
                  </div>
                  <div className="text-xs font-mono font-bold bg-emerald-600 px-2 py-1 rounded-md shrink-0">
                    ${camp.campaignItem.retailValue}
                  </div>
                </div>
              </div>

              <div className="p-3.5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 line-clamp-1">
                  {camp.campaignItem.title}
                </h3>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{camp.rankRewards.length} rank prizes</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{camp.randomDraw.winnerCount} free draw winners</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{camp.totalParticipants} joined</span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCampaign(camp.id);
                    }}
                    className="min-h-[42px] px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition-colors"
                  >
                    Get Free
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenCampaign(camp.id);
                    }}
                    className="min-h-[42px] px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                  >
                    Boost Rank
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
