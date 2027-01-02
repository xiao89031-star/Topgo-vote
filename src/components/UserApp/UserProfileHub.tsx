import React from 'react';
import {
  ChevronRight,
  Coins,
  MessageSquare,
  Gift,
  Users,
  Award,
  Star,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { useLoyalty } from '../../context/LoyaltyContext';

interface UserProfileHubProps {
  onNavigate: (
    screen: 'my_campaigns' | 'my_scores' | 'my_comments' | 'rewards' | 'invite' | 'loyalty'
  ) => void;
}

export const UserProfileHub: React.FC<UserProfileHubProps> = ({ onNavigate }) => {
  const { user, comments, coupons, claimableRewards, getCouponComputedStatus } = useTopGo();
  const { loyaltyUsers } = useLoyalty();
  const loyaltyProfile = loyaltyUsers.find((u) => u.userId === user.id) || loyaltyUsers[0];
  const myCommentsCount = comments.filter((c) => c.userId === user.id).length;
  const activeCouponsCount = coupons.filter(
    (c) => c.userId === user.id && getCouponComputedStatus(c) === 'active'
  ).length;
  const unclaimedCount = claimableRewards.filter(
    (r) => r.userId === user.id && !r.claimed
  ).length;

  const rows: {
    id: 'my_campaigns' | 'my_scores' | 'my_comments' | 'rewards' | 'invite' | 'loyalty';
    title: string;
    subtitle: string;
    Icon: React.ComponentType<{ className?: string }>;
    highlight?: string;
  }[] = [
    {
      id: 'loyalty',
      title: 'Loyalty & Platform Points',
      subtitle: `${loyaltyProfile.platformPointsBalance.toLocaleString()} Platform Points · Check-in & Vouchers`,
      Icon: Star,
    },
    {
      id: 'rewards',
      title: 'My Coupons',
      subtitle:
        unclaimedCount > 0
          ? `${unclaimedCount} reward(s) to claim · ${activeCouponsCount} available`
          : `${activeCouponsCount} available coupon(s) ready to redeem`,
      Icon: Gift,
      highlight: unclaimedCount > 0 ? `${unclaimedCount} new` : undefined,
    },
    {
      id: 'my_campaigns',
      title: 'My Campaigns',
      subtitle: `${user.joinedCampaignIds.length} joined campaigns`,
      Icon: Award,
    },
    {
      id: 'my_scores',
      title: 'My Scores',
      subtitle: `${user.scoreBalance} available score balance`,
      Icon: Coins,
    },
    {
      id: 'my_comments',
      title: 'My Comments',
      subtitle: `${myCommentsCount} posted reviews & media`,
      Icon: MessageSquare,
    },
    {
      id: 'invite',
      title: 'Invite Friends',
      subtitle: `Code ${user.referralCode} · ${user.invitesAccepted} joined`,
      Icon: Users,
    },
  ];

  return (
    <div className="space-y-4 pb-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-full bg-orange-600 text-white font-bold text-base flex items-center justify-center shrink-0">
          AR
        </div>
        <div className="min-w-0">
          <div className="text-base font-bold text-slate-900">{user.name}</div>
          <div className="text-xs text-slate-500">
            {user.handle} · {user.email}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
        {rows.map(({ id, title, subtitle, Icon, highlight }) => (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  id === 'rewards'
                    ? 'bg-orange-50 text-orange-600'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{title}</span>
                  {highlight && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-orange-100 text-orange-700 rounded-full">
                      {highlight}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 truncate">{subtitle}</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};
