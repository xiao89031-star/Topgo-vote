import React, { useMemo } from 'react';
import {
  ArrowRight,
  Clock,
  Lock,
  Megaphone,
  Plus,
  Users,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { MediaFallback } from '../shared/MediaFallback';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';
import {
  CampaignListTab,
  getCampaignPrimaryStatus,
  matchesCampaignTab,
  toIsoDate,
} from './helpers';

interface MerchantAppHomeProps {
  onCreateCampaign: () => void;
  onOpenCampaigns: (tab?: CampaignListTab) => void;
  onOpenCampaignDetail: (campaignId: string) => void;
  onOpenAnalytics: () => void;
}

export const MerchantAppHome: React.FC<MerchantAppHomeProps> = ({
  onCreateCampaign,
  onOpenCampaigns,
  onOpenCampaignDetail,
  onOpenAnalytics,
}) => {
  const { activeMerchant, campaigns } = useTopGo();
  const todayStr = toIsoDate(new Date());
  const isPartnered = activeMerchant.status === 'approved' && activeMerchant.accountEnabled;

  // Strictly scope data to active merchant's own shop
  const myCampaigns = useMemo(
    () => campaigns.filter((c) => c.merchantId === activeMerchant.id),
    [campaigns, activeMerchant.id]
  );

  const metrics = useMemo(() => {
    const total = myCampaigns.length;
    const pendingReview = myCampaigns.filter((c) => matchesCampaignTab(c, 'pending_review', todayStr)).length;
    const published = myCampaigns.filter((c) => matchesCampaignTab(c, 'published', todayStr)).length;
    const ongoing = myCampaigns.filter((c) => matchesCampaignTab(c, 'ongoing', todayStr)).length;
    const revisionCount = myCampaigns.filter((c) => matchesCampaignTab(c, 'revision_requested', todayStr)).length;
    const totalParticipants = myCampaigns.reduce((sum, c) => sum + c.totalParticipants, 0);
    return { total, pendingReview, published, ongoing, revisionCount, totalParticipants };
  }, [myCampaigns, todayStr]);

  const recentCampaigns = useMemo(
    () =>
      [...myCampaigns]
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
        .slice(0, 4),
    [myCampaigns]
  );

  // 7-day participation spark bars derived deterministically from merchant's participant volume
  const weeklyBars = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const weights = [9, 13, 11, 16, 19, 22, 18];
    const wSum = weights.reduce((a, b) => a + b, 0);
    const base = Math.max(metrics.totalParticipants, 0);
    return days.map((day, idx) => ({
      day,
      value: base > 0 ? Math.max(1, Math.round((base * 0.35 * weights[idx]) / wSum)) : 0,
    }));
  }, [metrics.totalParticipants]);

  const maxWeekly = Math.max(...weeklyBars.map((b) => b.value), 1);

  return (
    <div className="space-y-5">
      {/* Shop Greeting */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-500">
            {isPartnered ? 'Partnered Merchant' : `Account · ${activeMerchant.status}`}
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 truncate mt-0.5">
            {activeMerchant.name}
          </h1>
        </div>
        <div className="w-11 h-11 rounded-2xl overflow-hidden border border-slate-200 bg-white shrink-0">
          <MediaFallback
            src={activeMerchant.avatarUrl}
            alt={activeMerchant.name}
            className="w-full h-full object-cover"
            fallbackLabel={activeMerchant.name}
          />
        </div>
      </div>

      {/* Primary Quick Action */}
      {isPartnered ? (
        <button
          type="button"
          onClick={onCreateCampaign}
          className="w-full min-h-[52px] px-5 py-3.5 rounded-2xl bg-orange-600 hover:bg-orange-700 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-between transition-all shadow-sm"
        >
          <span className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </span>
            <span>Create New Campaign</span>
          </span>
          <ArrowRight className="w-4 h-4 opacity-90" />
        </button>
      ) : (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
          <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <div className="font-bold">Partnership Approval Required</div>
            <p className="mt-0.5">
              Only partnered merchants can create official TopGo campaigns. Once approved by Platform Admin, campaign creation unlocks automatically.
            </p>
          </div>
        </div>
      )}

      {/* Total Participants Highlight + 4 KPIs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-slate-500">Total Participants</div>
            <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
              {metrics.totalParticipants.toLocaleString()}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAnalytics}
            className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-xl whitespace-nowrap transition-colors"
          >
            Analytics
          </button>
        </div>

        {/* 7-day Participation Overview */}
        <div className="pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between text-[11px] text-slate-500 mb-3">
            <span className="font-medium">Participation Overview</span>
            <span>Last 7 days</span>
          </div>
          <div className="h-24 flex items-end justify-between gap-2">
            {weeklyBars.map((b) => {
              const pct = b.value > 0 ? Math.max(12, Math.round((b.value / maxWeekly) * 100)) : 4;
              return (
                <div key={b.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full flex-1 flex items-end bg-slate-50 rounded-lg overflow-hidden">
                    <div
                      className={`w-full rounded-lg transition-all ${b.value > 0 ? 'bg-orange-500' : 'bg-slate-200'}`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-500">{b.day}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4 Campaign Status KPI Grid */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onOpenCampaigns('all')}
          className="text-left bg-white border border-slate-200 hover:border-orange-300 rounded-2xl p-4 min-h-[92px] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Campaigns</span>
            <Megaphone className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {metrics.total}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenCampaigns('pending_review')}
          className="text-left bg-white border border-slate-200 hover:border-orange-300 rounded-2xl p-4 min-h-[92px] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending Review</span>
            <Clock className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-orange-700 mt-2">
            {metrics.pendingReview}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenCampaigns('published')}
          className="text-left bg-white border border-slate-200 hover:border-orange-300 rounded-2xl p-4 min-h-[92px] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Published</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {metrics.published}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenCampaigns('ongoing')}
          className="text-left bg-white border border-slate-200 hover:border-emerald-300 rounded-2xl p-4 min-h-[92px] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Ongoing</span>
            <span className="text-[11px] font-semibold text-emerald-700">Live</span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-2">
            {metrics.ongoing}
          </div>
        </button>
      </div>

      {metrics.revisionCount > 0 && (
        <button
          type="button"
          onClick={() => onOpenCampaigns('revision_requested')}
          className="w-full p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-left"
        >
          <div className="text-xs text-amber-900">
            <span className="font-bold">{metrics.revisionCount} campaign{metrics.revisionCount > 1 ? 's' : ''} need revision</span>
            <span className="block text-amber-800 mt-0.5">Review admin feedback and resubmit</span>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-700 shrink-0" />
        </button>
      )}

      {/* Recent Campaigns */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Recent Campaigns</h2>
          <button
            type="button"
            onClick={() => onOpenCampaigns('all')}
            className="min-h-[36px] text-xs font-semibold text-orange-600 hover:text-orange-700"
          >
            View All
          </button>
        </div>

        {recentCampaigns.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
            No campaigns yet. Tap Create New Campaign to submit your first drop.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
            {recentCampaigns.map((camp) => {
              const st = getCampaignPrimaryStatus(camp, todayStr);
              return (
                <button
                  key={camp.id}
                  type="button"
                  onClick={() => onOpenCampaignDetail(camp.id)}
                  className="w-full p-3.5 flex items-center gap-3 text-left hover:bg-orange-50/40 transition-colors min-h-[68px]"
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                    <MediaFallback
                      src={camp.campaignItem.imageUrl}
                      alt={camp.campaignItem.title}
                      className="w-full h-full object-cover"
                      fallbackLabel={camp.campaignItem.itemName}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {camp.campaignItem.title}
                    </div>
                    <div className="text-[11px] font-semibold mt-0.5">
                      <span className={st.colorClass}>{st.label}</span>
                    </div>
                    <CampaignPeriodText
                      startDate={camp.campaignItem.startDate}
                      endDate={camp.campaignItem.endDate}
                      className="text-[11px] mt-0.5"
                      startClassName="text-slate-600"
                      endClassName="text-slate-400"
                    />
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {camp.totalParticipants}
                    </div>
                    <div className="text-[10px] text-slate-400">joined</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
