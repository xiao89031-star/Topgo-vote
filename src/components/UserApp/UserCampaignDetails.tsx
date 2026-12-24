import React from 'react';
import {
  MapPin,
  Clock,
  Trophy,
  Sparkles,
  MessageSquare,
  ChevronRight,
  Gift,
  TrendingUp,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { MediaFallback } from '../shared/MediaFallback';
import { formatDateTimeDisplay } from '../MerchantApp/helpers';

interface UserCampaignDetailsProps {
  campaignId: string;
  onOpenGetFree: () => void;
  onOpenBoostRank: () => void;
  onOpenLeaderboard: () => void;
  onOpenComments: () => void;
}

export const UserCampaignDetails: React.FC<UserCampaignDetailsProps> = ({
  campaignId,
  onOpenGetFree,
  onOpenBoostRank,
  onOpenLeaderboard,
  onOpenComments,
}) => {
  const {
    campaigns,
    comments,
    user,
    rewardSettings,
    getCampaignLeaderboard,
    getUserCampaignRank,
  } = useTopGo();

  const campaign = campaigns.find((c) => c.id === campaignId);
  if (!campaign) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Campaign not found or no longer active.
      </div>
    );
  }

  const lb = getCampaignLeaderboard(campaign.id);
  const myRank = getUserCampaignRank(campaign.id);
  const campaignComments = comments.filter((c) => c.campaignId === campaign.id);
  const enteredDraw = campaign.drawEntrantIds.includes(user.id);

  return (
    <div className="space-y-4 pb-8">
      {/* Hero Image */}
      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
        <MediaFallback
          src={campaign.campaignItem.imageUrl}
          alt={campaign.campaignItem.itemName}
          className="w-full h-52 object-cover"
        />
        <div className="p-4 space-y-2">
          <div className="text-xs font-semibold text-emerald-700">
            {campaign.merchantName} · {campaign.category}
          </div>
          <h1 className="text-lg font-bold text-slate-900 leading-snug">
            {campaign.campaignItem.title}
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            {campaign.campaignItem.description}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500 border-t border-slate-100">
            <span className="font-semibold text-slate-900">
              ${campaign.campaignItem.retailValue} value
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{campaign.totalParticipants} joined</span>
            <span aria-hidden="true">·</span>
            <span>Ends {formatDateTimeDisplay(campaign.campaignItem.endDate, '23:59')}</span>
          </div>
        </div>
      </div>

      {/* Primary Action Buttons: Get Free + Boost Rank */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={onOpenGetFree}
          className="min-h-[48px] px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          <Gift className="w-4 h-4" />
          <span>{enteredDraw ? 'In Draw Pool' : 'Get Free'}</span>
        </button>
        <button
          onClick={onOpenBoostRank}
          className="min-h-[48px] px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          <TrendingUp className="w-4 h-4" />
          <span>{myRank ? `Boost (Rank #${myRank})` : 'Boost Rank'}</span>
        </button>
      </div>

      {/* Rank Rewards Breakdown */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Trophy className="w-4 h-4 text-emerald-600" />
            <span>Rank Rewards</span>
          </div>
          <button
            onClick={onOpenLeaderboard}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700"
          >
            <span>Leaderboard ({lb.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {campaign.rankRewards.map((tier) => (
            <div key={tier.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
              <div>
                <span className="font-mono font-bold text-emerald-700 mr-2">
                  #{tier.rankFrom}
                  {tier.rankTo > tier.rankFrom ? `–${tier.rankTo}` : ''}
                </span>
                <span className="font-medium text-slate-900">{tier.prizeTitle}</span>
              </div>
              <span className="font-mono text-slate-500 shrink-0">Qty {tier.quantity}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Random Draw Card */}
      {campaign.randomDraw.enabled && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Random Draw Pool</span>
            </div>
            <span className="text-xs font-mono text-emerald-700 font-semibold">
              {campaign.randomDraw.winnerCount} winners
            </span>
          </div>
          <div className="text-xs text-slate-600">
            Prize: <strong className="text-slate-900">{campaign.randomDraw.prizeTitle}</strong> ·{' '}
            {campaign.drawEntrantIds.length} entries so far.
          </div>
          <div className="text-[11px] text-slate-500">
            Won coupons are valid for {rewardSettings.globalCouponValidityDays} days from issue (platform policy).
          </div>
        </div>
      )}

      {/* Shop Info */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 text-xs text-slate-600">
        <div className="text-sm font-bold text-slate-900">Store Pickup Details</div>
        <div className="flex items-start gap-2">
          <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{campaign.shopDetails.branchLocation}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{campaign.shopDetails.openingHours}</span>
        </div>
        <p className="text-slate-500 pt-1 border-t border-slate-100">
          {campaign.shopDetails.pickupInstructions}
        </p>
      </div>

      {/* Comments Entry Row */}
      <button
        onClick={onOpenComments}
        className="w-full min-h-[52px] bg-white border border-slate-200 hover:border-emerald-300 rounded-2xl p-4 flex items-center justify-between transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <MessageSquare className="w-4 h-4 text-emerald-600" />
          <div className="text-left">
            <div className="text-sm font-bold text-slate-900">
              Comments & Photos ({campaignComments.length})
            </div>
            <div className="text-xs text-slate-500">
              Share your experience & earn score
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-400" />
      </button>
    </div>
  );
};
