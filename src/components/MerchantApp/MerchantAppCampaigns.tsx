import React, { useMemo } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  Edit3,
  Gift,
  Trophy,
  Users,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign } from '../../types/topgo';
import { MediaFallback } from '../shared/MediaFallback';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';
import {
  CampaignListTab,
  estimateTotalRankWinners,
  formatCurrency,
  getCampaignPrimaryStatus,
  getTierRewardLabel,
  matchesCampaignTab,
  toIsoDate,
} from './helpers';

interface MerchantAppCampaignsProps {
  activeTab: CampaignListTab;
  onTabChange: (tab: CampaignListTab) => void;
  selectedCampaignId: string | null;
  onSelectCampaign: (id: string | null) => void;
  onEditCampaign: (campaign: Campaign) => void;
  onViewAnalytics: (campaignId: string) => void;
}

const TABS: { id: CampaignListTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Draft' },
  { id: 'pending_review', label: 'Pending Review' },
  { id: 'revision_requested', label: 'Revision Required' },
  { id: 'approved', label: 'Approved' },
  { id: 'published', label: 'Published' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'ended', label: 'Ended' },
];

export const MerchantAppCampaigns: React.FC<MerchantAppCampaignsProps> = ({
  activeTab,
  onTabChange,
  selectedCampaignId,
  onSelectCampaign,
  onEditCampaign,
  onViewAnalytics,
}) => {
  const { activeMerchant, campaigns } = useTopGo();
  const todayStr = toIsoDate(new Date());

  // Strictly scoped to active merchant
  const myCampaigns = useMemo(
    () => campaigns.filter((c) => c.merchantId === activeMerchant.id),
    [campaigns, activeMerchant.id]
  );

  const filtered = useMemo(
    () =>
      myCampaigns
        .filter((c) => matchesCampaignTab(c, activeTab, todayStr))
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()),
    [myCampaigns, activeTab, todayStr]
  );

  const selectedCampaign = selectedCampaignId
    ? myCampaigns.find((c) => c.id === selectedCampaignId) || null
    : null;

  // Detail View
  if (selectedCampaign) {
    const st = getCampaignPrimaryStatus(selectedCampaign, todayStr);
    const rankEnabled = selectedCampaign.rankRewardsEnabled !== false && selectedCampaign.rankRewards.length > 0;
    const estRankWinners = estimateTotalRankWinners(selectedCampaign);
    const estDrawWinners = selectedCampaign.randomDraw.enabled
      ? selectedCampaign.randomDraw.winnerCount
      : 0;
    const canEdit =
      selectedCampaign.status === 'draft' ||
      selectedCampaign.status === 'revision_requested' ||
      selectedCampaign.status === 'rejected';

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => onSelectCampaign(null)}
          className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Campaigns</span>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
            <MediaFallback
              src={selectedCampaign.campaignItem.imageUrl}
              alt={selectedCampaign.campaignItem.title}
              className="w-full h-full object-cover"
              fallbackLabel={selectedCampaign.campaignItem.itemName}
            />
          </div>

          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className={`font-bold ${st.colorClass}`}>{st.label}</span>
              <span className="font-mono tabular-nums text-slate-500">
                {selectedCampaign.totalParticipants} participants
              </span>
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900 leading-snug">
                {selectedCampaign.campaignItem.title}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {selectedCampaign.campaignItem.itemName} · Original Price{' '}
                <span className="font-mono font-semibold text-slate-900">
                  {formatCurrency(selectedCampaign.campaignItem.retailValue)}
                </span>
              </p>
            </div>

            <div className="flex items-start gap-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <Calendar className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
              <CampaignPeriodText
                startDate={selectedCampaign.campaignItem.startDate}
                endDate={selectedCampaign.campaignItem.endDate}
                startClassName="text-slate-700"
                endClassName="text-slate-500"
              />
            </div>
          </div>
        </div>

        {/* Admin Feedback */}
        {selectedCampaign.reviewNote && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            <div className="font-bold">Platform Admin Feedback</div>
            <p className="leading-relaxed">{selectedCampaign.reviewNote}</p>
          </div>
        )}

        {/* Approval Gate Notice */}
        {selectedCampaign.status === 'pending_review' && (
          <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-xs text-orange-900 leading-relaxed">
            This campaign is awaiting <strong>Platform Admin approval</strong>. Merchants cannot
            publish campaigns directly.
          </div>
        )}

        {/* Rank Rewards Summary */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Trophy className="w-4 h-4 text-orange-600" />
              <span>Rank Rewards</span>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {rankEnabled ? `~${estRankWinners} winners` : 'Disabled'}
            </span>
          </div>

          {rankEnabled ? (
            <div className="divide-y divide-slate-100 text-xs">
              {selectedCampaign.rankRewards.map((tier) => (
                <div key={tier.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono font-semibold text-slate-900">
                      Rank {tier.rankFrom} – {tier.rankTo}
                    </div>
                    <div className="text-slate-500 mt-0.5">{getTierRewardLabel(tier)}</div>
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-slate-900">
                    {tier.rankTo - tier.rankFrom + 1} est.
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">Rank Rewards are disabled for this campaign.</p>
          )}
        </div>

        {/* Random Draw Summary */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Gift className="w-4 h-4 text-orange-600" />
              <span>Random Draw</span>
            </div>
            <span className="text-xs font-semibold text-slate-600">
              {selectedCampaign.randomDraw.enabled ? 'Enabled' : 'Disabled'}
            </span>
          </div>

          {selectedCampaign.randomDraw.enabled ? (
            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <div className="text-slate-500">Reward</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {selectedCampaign.randomDraw.rewardType === 'Discount'
                    ? `${selectedCampaign.randomDraw.discountPercent ?? 30}% OFF`
                    : 'Free'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Requested Winners</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5">
                  {estDrawWinners} winners
                </div>
              </div>
              <div className="col-span-2 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                Rank Rewards winners are automatically excluded. Each participant can win once per campaign.
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Random Draw is disabled for this campaign.</p>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col gap-2.5 pt-1">
          {canEdit && (
            <button
              type="button"
              onClick={() => onEditCampaign(selectedCampaign)}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Edit3 className="w-4 h-4" />
              <span>
                {selectedCampaign.status === 'draft' ? 'Continue Editing Draft' : 'Revise & Resubmit'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onViewAnalytics(selectedCampaign.id)}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-white border border-slate-200 hover:border-orange-300 text-slate-900 text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <BarChart3 className="w-4 h-4 text-orange-600" />
            <span>View Campaign Analytics</span>
          </button>
        </div>
      </div>
    );
  }

  // List View
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Campaigns</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {myCampaigns.length} campaigns belonging to {activeMerchant.name}
        </p>
      </div>

      {/* 8 Horizontal Scrollable Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
        {TABS.map((tab) => {
          const count = myCampaigns.filter((c) => matchesCampaignTab(c, tab.id, todayStr)).length;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                active
                  ? 'bg-orange-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`font-mono tabular-nums text-[11px] ${active ? 'text-orange-100' : 'text-slate-400'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Campaign Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
          No campaigns in this tab yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((camp) => {
            const st = getCampaignPrimaryStatus(camp, todayStr);
            return (
              <div
                key={camp.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                <div className="p-3.5 flex gap-3">
                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                    <MediaFallback
                      src={camp.campaignItem.imageUrl}
                      alt={camp.campaignItem.title}
                      className="w-full h-full object-cover"
                      fallbackLabel={camp.campaignItem.itemName}
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className={`text-[11px] font-bold ${st.colorClass}`}>{st.label}</div>
                      <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug mt-0.5">
                        {camp.campaignItem.title}
                      </h3>
                    </div>
                    <div className="flex items-end justify-between gap-2 text-[11px] text-slate-500 mt-1.5">
                      <CampaignPeriodText
                        startDate={camp.campaignItem.startDate}
                        endDate={camp.campaignItem.endDate}
                        startClassName="text-slate-600"
                        endClassName="text-slate-400"
                      />
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-700 font-semibold shrink-0">
                        <Users className="w-3 h-3 text-slate-400" />
                        {camp.totalParticipants}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-3.5 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {formatCurrency(camp.campaignItem.retailValue)} value
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectCampaign(camp.id)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-orange-300 text-xs font-semibold text-orange-600 transition-colors"
                  >
                    View Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
