import React from 'react';
import { ChevronRight, Trophy, Gift } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { MediaFallback } from '../shared/MediaFallback';
import { StatusLabel } from '../shared/StatusLabel';

interface UserMyCampaignsProps {
  onOpenCampaign: (campaignId: string) => void;
}

export const UserMyCampaigns: React.FC<UserMyCampaignsProps> = ({ onOpenCampaign }) => {
  const { campaigns, user, getUserCampaignRank } = useTopGo();

  const joined = campaigns.filter(
    (c) =>
      user.joinedCampaignIds.includes(c.id) ||
      c.drawEntrantIds.includes(user.id) ||
      getUserCampaignRank(c.id) !== null
  );

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h1 className="text-lg font-bold text-slate-900">My Campaigns</h1>
        <p className="text-xs text-slate-500">Campaigns you joined via Get Free or Boost Rank</p>
      </div>

      {joined.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
          You have not joined any campaigns yet. Browse live drops on Home!
        </div>
      ) : (
        <div className="space-y-3">
          {joined.map((c) => {
            const rank = getUserCampaignRank(c.id);
            const inDraw = c.drawEntrantIds.includes(user.id);
            return (
              <div
                key={c.id}
                onClick={() => onOpenCampaign(c.id)}
                className="bg-white border border-slate-200 hover:border-emerald-300 rounded-2xl p-3.5 flex items-center gap-3 cursor-pointer transition-colors"
              >
                <MediaFallback
                  src={c.campaignItem.imageUrl}
                  alt={c.campaignItem.itemName}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-100"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-700 truncate">
                      {c.merchantName}
                    </span>
                    <StatusLabel status={c.status} />
                  </div>
                  <div className="text-sm font-bold text-slate-900 truncate mt-0.5">
                    {c.campaignItem.title}
                  </div>
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-500">
                    {rank && (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <Trophy className="w-3 h-3" />
                        Rank #{rank}
                      </span>
                    )}
                    {inDraw && (
                      <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                        <Gift className="w-3 h-3 text-emerald-600" />
                        In Draw
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
