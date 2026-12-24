import React, { useState } from 'react';
import { Gift, CheckCircle2, Users } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { MediaFallback } from '../shared/MediaFallback';

interface UserGetFreeProps {
  campaignId: string;
  onGoBoost: () => void;
  onGoRewards: () => void;
}

export const UserGetFree: React.FC<UserGetFreeProps> = ({
  campaignId,
  onGoBoost,
  onGoRewards,
}) => {
  const { campaigns, user, rewardSettings, enterRandomDraw } = useTopGo();
  const [feedback, setFeedback] = useState<string | null>(null);

  const campaign = campaigns.find((c) => c.id === campaignId);
  if (!campaign) return null;

  const isEntered = campaign.drawEntrantIds.includes(user.id);

  const handleEnter = () => {
    const res = enterRandomDraw(campaign.id);
    setFeedback(res.message);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <MediaFallback
          src={campaign.campaignItem.imageUrl}
          alt={campaign.campaignItem.itemName}
          className="w-full h-40 object-cover"
        />
        <div className="p-4 space-y-2">
          <div className="text-xs font-semibold text-emerald-700">Random Draw Entry</div>
          <h1 className="text-lg font-bold text-slate-900">{campaign.randomDraw.prizeTitle}</h1>
          <p className="text-xs text-slate-600">
            Offered by {campaign.merchantName}. {campaign.randomDraw.winnerCount} lucky entrants
            will receive a free coupon valid for {rewardSettings.globalCouponValidityDays} days.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">Minimum Score Required</span>
          <span className="font-mono font-semibold text-slate-900">
            {campaign.randomDraw.minScoreToEnter} pts
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">Your Score Balance</span>
          <span className="font-mono font-semibold text-emerald-700">{user.scoreBalance} pts</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">Current Draw Pool</span>
          <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-900">
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            {campaign.drawEntrantIds.length} entrants
          </span>
        </div>
      </div>

      {isEntered ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>You are entered in this Random Draw</span>
          </div>
          <div className="text-xs text-emerald-800">
            Ticket Reference:{' '}
            <strong className="font-mono">
              DRW-{campaign.id.slice(-4).toUpperCase()}-{user.id.slice(-3).toUpperCase()}
            </strong>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={onGoBoost}
              className="min-h-[44px] px-3 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
            >
              Boost Rank Too
            </button>
            <button
              onClick={onGoRewards}
              className="min-h-[44px] px-3 py-2 text-xs font-bold bg-white border border-emerald-300 text-emerald-800 rounded-xl"
            >
              My Rewards
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={handleEnter}
          className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
        >
          <Gift className="w-4 h-4" />
          <span>Enter Free Draw Now</span>
        </button>
      )}

      {feedback && !isEntered && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
          {feedback}
        </div>
      )}
    </div>
  );
};
