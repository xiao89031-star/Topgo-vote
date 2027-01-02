import React, { useState } from 'react';
import {
  Home,
  Sparkles,
  Award,
  Gift,
  User,
  ArrowLeft,
  ArrowUpRight,
  Layers,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { UserHome } from './UserHome';
import { UserCampaignDetails } from './UserCampaignDetails';
import { UserGetFree } from './UserGetFree';
import { UserBoostRank } from './UserBoostRank';
import { UserLeaderboard } from './UserLeaderboard';
import { UserComments } from './UserComments';
import { UserEarnScores } from './UserEarnScores';
import { UserInviteFriends } from './UserInviteFriends';
import { UserMyCampaigns } from './UserMyCampaigns';
import { UserMyScores } from './UserMyScores';
import { UserMyComments } from './UserMyComments';
import { UserMyRewards } from './UserMyRewards';
import { UserCouponRedemption } from './UserCouponRedemption';
import { UserProfileHub } from './UserProfileHub';
import { UserLoyaltyView } from './loyalty/UserLoyaltyView';

export type UserScreen =
  | 'home'
  | 'campaign_details'
  | 'get_free'
  | 'boost_rank'
  | 'leaderboard'
  | 'comments'
  | 'earn'
  | 'invite'
  | 'my_campaigns'
  | 'my_scores'
  | 'my_comments'
  | 'rewards'
  | 'coupon_redemption'
  | 'loyalty'
  | 'profile';

export const TopGoUserApp: React.FC = () => {
  const {
    campaigns,
    claimableRewards,
    scoreSettings,
    rewardSettings,
    todayScoredCommentsCount,
    remainingScoredCommentsToday,
    user,
    setActiveSystem,
  } = useTopGo();

  const unclaimedCount = claimableRewards.filter(
    (r) => r.userId === user.id && !r.claimed
  ).length;

  const liveCampaigns = campaigns.filter((c) => c.status === 'live' && c.isEnabled !== false);
  const [screen, setScreen] = useState<UserScreen>('home');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    liveCampaigns[0]?.id || campaigns[0]?.id || ''
  );
  const [selectedCouponId, setSelectedCouponId] = useState<string>('cp_1');
  const [expandedMode, setExpandedMode] = useState(false);

  const openCampaign = (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    setScreen('campaign_details');
  };

  const openCoupon = (couponId: string) => {
    setSelectedCouponId(couponId);
    setScreen('coupon_redemption');
  };

  const goBack = () => {
    if (
      screen === 'get_free' ||
      screen === 'boost_rank' ||
      screen === 'leaderboard' ||
      screen === 'comments'
    ) {
      setScreen('campaign_details');
    } else if (screen === 'coupon_redemption') {
      setScreen('rewards');
    } else if (screen === 'my_scores' || screen === 'my_comments' || screen === 'invite') {
      setScreen('profile');
    } else {
      setScreen('home');
    }
  };

  const screenTitles: Record<UserScreen, string> = {
    home: 'TopGo',
    campaign_details: 'Campaign Details',
    get_free: 'Get Free Draw',
    boost_rank: 'Boost Rank',
    leaderboard: 'Leaderboard',
    comments: 'Comments & Media',
    earn: 'Earn Scores',
    invite: 'Invite Friends',
    my_campaigns: 'My Campaigns',
    my_scores: 'My Scores',
    my_comments: 'My Comments',
    rewards: 'My Coupons',
    coupon_redemption: 'Coupon Details',
    loyalty: 'Loyalty & Points',
    profile: 'Account',
  };

  const isRootTab =
    screen === 'home' ||
    screen === 'earn' ||
    screen === 'my_campaigns' ||
    screen === 'rewards' ||
    screen === 'profile';

  const getMappingInfo = () => {
    switch (screen) {
      case 'home':
      case 'campaign_details':
        return {
          title: 'Campaign Discovery & Approval Gate',
          cmsRule: `Platform CMS -> Campaign Management: Only campaigns approved as "Live" (${liveCampaigns.length} active) appear here.`,
          merchantRule:
            'Merchant Console -> Create Campaign: Merchants submit 4-step campaigns (Shop Details, Item, Rank Rewards, Random Draw) which wait in Pending Review until Platform Admin approves.',
        };
      case 'comments':
      case 'my_comments':
        return {
          title: 'Dynamic Comment Scoring Policy',
          cmsRule: `Platform CMS -> Score Settings: First comment per campaign per day earns +${scoreSettings.commentScore} pts (max ${scoreSettings.dailyCommentLimit} campaigns/day). Today used: ${todayScoredCommentsCount}/${scoreSettings.dailyCommentLimit}.`,
          merchantRule:
            'Merchant Console -> My Campaigns: User comments and uploaded photos drive organic social proof on live merchant drops.',
        };
      case 'get_free':
      case 'boost_rank':
      case 'leaderboard':
        return {
          title: 'Rank Rewards & Random Draw Mechanics',
          cmsRule: `Platform CMS -> Score & Reward Settings: Min ${scoreSettings.minBoostScore} pts per Boost Rank; max ${rewardSettings.maxRankRewardTiers} rank reward tiers per campaign with ${rewardSettings.globalCouponValidityDays}-day validity.`,
          merchantRule:
            'Merchant Console -> Winners & Rewards: Merchants configure Rank tiers & Random Draw winner counts and execute draws to issue coupons.',
        };
      case 'earn':
      case 'invite':
      case 'my_scores':
        return {
          title: 'Global Score Economy Controls',
          cmsRule: `Platform CMS -> Score Settings: Registration (+${scoreSettings.registrationScore}), Hourly (+${scoreSettings.hourlyScore} / ${scoreSettings.hourlyCooldownMinutes}m), Invite (+${scoreSettings.inviteScore}), Comment (+${scoreSettings.commentScore}, max ${scoreSettings.dailyCommentLimit}/day).`,
          merchantRule:
            'Merchant Console: Users spend earned scores to Boost Rank on merchant campaign leaderboards.',
        };
      case 'rewards':
      case 'coupon_redemption':
        return {
          title: 'Global Coupon Validity & Counter Redemption',
          cmsRule: `Platform CMS -> Reward Settings: Global validity locked at ${rewardSettings.globalCouponValidityDays} days. Merchants cannot override expiration.`,
          merchantRule:
            'Merchant Console -> Coupon Redemption: Staff verify the code/QR shown here and mark it redeemed, updating this screen immediately.',
        };
      case 'loyalty':
        return {
          title: 'Platform Points & Loyalty Hub',
          cmsRule: 'Platform CMS -> Loyalty Management: Daily check-in (GMT+7 Cambodia), earning rules, membership tiers, and reward approvals sync live here.',
          merchantRule: 'Merchant Console -> Loyalty Management: Merchants create rewards for approval and verify LY-* Loyalty Vouchers independently from TG-* campaign coupons.',
        };
      default:
        return {
          title: 'Connected User Experience',
          cmsRule: 'Platform CMS governs all global scoring rules, approval gates, and coupon expiration.',
          merchantRule: 'Merchant Console manages store campaigns, draws, and in-store coupon redemptions.',
        };
    }
  };

  const mapping = getMappingInfo();

  return (
    <div className="min-h-[calc(100vh-56px)] bg-slate-100/80 py-4 px-3 sm:px-6 lg:px-8">
      <div
        className={`mx-auto ${
          expandedMode ? 'max-w-5xl' : 'max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
        }`}
      >
        {/* Mobile App Shell */}
        <div className={expandedMode ? 'w-full' : 'lg:col-span-5 flex justify-center'}>
          <div
            className={`w-full ${
              expandedMode ? 'max-w-4xl mx-auto' : 'max-w-[410px]'
            } bg-slate-50 border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col min-h-[680px] max-h-[840px]`}
          >
            {/* Mobile Top App Bar (<= 56px) */}
            <header className="h-14 px-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                {!isRootTab ? (
                  <button
                    onClick={goBack}
                    className="min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center text-slate-700 hover:bg-slate-100 rounded-full"
                    aria-label="Go back"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                    TG
                  </div>
                )}
                <span className="text-base font-bold text-slate-900 truncate">
                  {screenTitles[screen]}
                </span>
              </div>

              <button
                onClick={() => setScreen('my_scores')}
                className="min-h-[36px] px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-mono font-bold tabular-nums shrink-0"
              >
                {user.scoreBalance} pts
              </button>
            </header>

            {/* Scrollable Mobile Viewport */}
            <div className="flex-1 overflow-y-auto p-4">
              {screen === 'home' && (
                <UserHome
                  onOpenCampaign={openCampaign}
                  onNavigateScreen={(s) => setScreen(s)}
                />
              )}
              {screen === 'campaign_details' && (
                <UserCampaignDetails
                  campaignId={selectedCampaignId}
                  onOpenGetFree={() => setScreen('get_free')}
                  onOpenBoostRank={() => setScreen('boost_rank')}
                  onOpenLeaderboard={() => setScreen('leaderboard')}
                  onOpenComments={() => setScreen('comments')}
                />
              )}
              {screen === 'get_free' && (
                <UserGetFree
                  campaignId={selectedCampaignId}
                  onGoBoost={() => setScreen('boost_rank')}
                  onGoRewards={() => setScreen('rewards')}
                />
              )}
              {screen === 'boost_rank' && (
                <UserBoostRank
                  campaignId={selectedCampaignId}
                  onGoLeaderboard={() => setScreen('leaderboard')}
                  onGoEarn={() => setScreen('earn')}
                />
              )}
              {screen === 'leaderboard' && (
                <UserLeaderboard
                  campaignId={selectedCampaignId}
                  onGoBoost={() => setScreen('boost_rank')}
                />
              )}
              {screen === 'comments' && <UserComments campaignId={selectedCampaignId} />}
              {screen === 'earn' && (
                <UserEarnScores
                  onOpenInvite={() => setScreen('invite')}
                  onOpenFirstCampaignComments={() => {
                    if (liveCampaigns[0]) setSelectedCampaignId(liveCampaigns[0].id);
                    setScreen('comments');
                  }}
                  onOpenMyScores={() => setScreen('my_scores')}
                />
              )}
              {screen === 'invite' && <UserInviteFriends />}
              {screen === 'my_campaigns' && (
                <UserMyCampaigns onOpenCampaign={openCampaign} />
              )}
              {screen === 'my_scores' && <UserMyScores />}
              {screen === 'my_comments' && <UserMyComments />}
              {screen === 'rewards' && <UserMyRewards onOpenCoupon={openCoupon} />}
              {screen === 'coupon_redemption' && (
                <UserCouponRedemption couponId={selectedCouponId} />
              )}
              {screen === 'loyalty' && <UserLoyaltyView />}
              {screen === 'profile' && <UserProfileHub onNavigate={(s) => setScreen(s)} />}
            </div>

            {/* Bottom Thumb Navigation Bar (5 destinations) */}
            <nav className="h-16 bg-white border-t border-slate-200 grid grid-cols-5 items-center shrink-0">
              {(
                [
                  { id: 'home', label: 'Home', Icon: Home },
                  { id: 'earn', label: 'Earn', Icon: Sparkles },
                  { id: 'my_campaigns', label: 'Joined', Icon: Award },
                  { id: 'rewards', label: 'Rewards', Icon: Gift },
                  { id: 'profile', label: 'Me', Icon: User },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active =
                  screen === id ||
                  (id === 'home' &&
                    (screen === 'campaign_details' ||
                      screen === 'get_free' ||
                      screen === 'boost_rank' ||
                      screen === 'leaderboard' ||
                      screen === 'comments')) ||
                  (id === 'rewards' && screen === 'coupon_redemption');
                return (
                  <button
                    key={id}
                    onClick={() => setScreen(id)}
                    className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                      active
                        ? id === 'rewards'
                          ? 'text-orange-600 font-bold'
                          : 'text-emerald-600 font-bold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <div className="relative">
                      <Icon className="w-5 h-5" />
                      {id === 'rewards' && unclaimedCount > 0 && (
                        <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-orange-600 text-white text-[9px] font-bold flex items-center justify-center">
                          {unclaimedCount}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] tracking-tight">
                      {id === 'rewards' ? 'Coupons' : label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Desktop Companion Panel: Live Policy & System Mapping */}
        {!expandedMode && (
          <div className="hidden lg:block lg:col-span-7 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <Layers className="w-4 h-4" />
                    <span>Connected System Inspector</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">{mapping.title}</h2>
                </div>
                <button
                  onClick={() => setExpandedMode(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Expand View</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="p-4 bg-orange-50/70 border border-orange-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-orange-800">
                      Platform CMS Governance
                    </span>
                    <button
                      onClick={() => setActiveSystem('platform_cms')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700 hover:underline"
                    >
                      <span>Open Platform CMS</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{mapping.cmsRule}</p>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      Merchant Console Sync
                    </span>
                    <button
                      onClick={() => setActiveSystem('merchant_console')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700 hover:underline"
                    >
                      <span>Open Merchant Console</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{mapping.merchantRule}</p>
                </div>
              </div>

              {/* Quick Jump to All 14 User App Screens */}
              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-700 mb-2.5">
                  Jump Directly to Any User App Screen
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['home', 'Homepage'],
                      ['campaign_details', 'Campaign Details'],
                      ['get_free', 'Get Free'],
                      ['boost_rank', 'Boost Rank'],
                      ['leaderboard', 'Leaderboard'],
                      ['comments', 'Comments & Media'],
                      ['earn', 'Earn Scores'],
                      ['invite', 'Invite Friends'],
                      ['my_campaigns', 'My Campaigns'],
                      ['my_scores', 'My Scores'],
                      ['my_comments', 'My Comments'],
                      ['rewards', 'My Coupons'],
                      ['coupon_redemption', 'Coupon Details'],
                      ['loyalty', 'Loyalty & Points'],
                    ] as [UserScreen, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setScreen(id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        screen === id
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Policy Telemetry Summary */}
              <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="text-slate-500">Live Campaigns</div>
                  <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                    {liveCampaigns.length}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Comment Quota (N)</div>
                  <div className="text-base font-bold font-mono text-emerald-700 mt-0.5">
                    {remainingScoredCommentsToday}/{scoreSettings.dailyCommentLimit} left
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Coupon Validity</div>
                  <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                    {rewardSettings.globalCouponValidityDays} days
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {expandedMode && (
          <div className="mt-4 flex justify-center">
            <button
              onClick={() => setExpandedMode(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Show Mobile + Connected System Inspector</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
