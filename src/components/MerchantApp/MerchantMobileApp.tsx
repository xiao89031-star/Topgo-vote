import React, { useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Home,
  Maximize2,
  Megaphone,
  Minimize2,
  PlusCircle,
  QrCode,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign } from '../../types/topgo';
import { CampaignListTab, MerchantAppTab, matchesCampaignTab, toIsoDate } from './helpers';
import { MerchantAppHome } from './MerchantAppHome';
import { MerchantAppCampaigns } from './MerchantAppCampaigns';
import { MerchantAppCreateWizard } from './MerchantAppCreateWizard';
import { MerchantAppAnalytics } from './MerchantAppAnalytics';
import { MerchantAppProfile } from './MerchantAppProfile';
import { MerchantAppCoupons, MerchantAppCouponTab } from './MerchantAppCoupons';

export const MerchantMobileApp: React.FC = () => {
  const {
    activeMerchant,
    activeMerchantId,
    setActiveMerchantId,
    merchants,
    campaigns,
    setActiveSystem,
  } = useTopGo();

  const [tab, setTab] = useState<MerchantAppTab>('home');
  const [campaignsTab, setCampaignsTab] = useState<CampaignListTab>('all');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [couponSubTab, setCouponSubTab] = useState<MerchantAppCouponTab>('verify');
  const [analyticsCampaignId, setAnalyticsCampaignId] = useState<string | null>(null);
  const [expandedMode, setExpandedMode] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const todayStr = toIsoDate(new Date());
  const myCampaigns = campaigns.filter((c) => c.merchantId === activeMerchant.id);
  const pendingCount = myCampaigns.filter((c) =>
    matchesCampaignTab(c, 'pending_review', todayStr)
  ).length;
  const ongoingCount = myCampaigns.filter((c) =>
    matchesCampaignTab(c, 'ongoing', todayStr)
  ).length;
  const isPartnered = activeMerchant.status === 'approved' && activeMerchant.accountEnabled;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const openCreateNew = () => {
    setEditingCampaign(null);
    setTab('create');
  };

  const openCampaignsView = (nextTab: CampaignListTab = 'all') => {
    setCampaignsTab(nextTab);
    setSelectedCampaignId(null);
    setTab('campaigns');
  };

  const openCampaignDetail = (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    setTab('campaigns');
  };

  const openAnalyticsForCampaign = (campaignId?: string) => {
    setAnalyticsCampaignId(campaignId || null);
    setTab('analytics');
  };

  const handleEditCampaign = (campaign: Campaign) => {
    setEditingCampaign(campaign);
    setTab('create');
  };

  const navItems: {
    id: MerchantAppTab;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'campaigns', label: 'Campaigns', Icon: Megaphone },
    { id: 'create', label: 'Create', Icon: PlusCircle },
    { id: 'coupons', label: 'Coupons', Icon: QrCode },
    { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
    { id: 'profile', label: 'Profile', Icon: User },
  ];

  const screenTitle: Record<MerchantAppTab, string> = {
    home: 'TopGo Merchant',
    campaigns: selectedCampaignId ? 'Campaign Details' : 'Campaigns',
    create: editingCampaign ? 'Edit Campaign' : 'Create Campaign',
    coupons: 'Coupon Management',
    analytics: 'Analytics',
    profile: 'Shop Profile',
  };

  return (
    <div className="min-h-[calc(100vh-56px)] bg-slate-100/80 sm:py-5 sm:px-6 lg:px-8">
      <div
        className={`mx-auto ${
          expandedMode
            ? 'max-w-3xl'
            : 'max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
        }`}
      >
        {/* Mobile App Frame */}
        <div className={expandedMode ? 'w-full' : 'lg:col-span-5 flex justify-center'}>
          <div
            className={`w-full ${
              expandedMode ? 'max-w-2xl mx-auto' : 'sm:max-w-[410px]'
            } bg-slate-50 sm:border sm:border-slate-200 sm:rounded-3xl sm:shadow-sm overflow-hidden flex flex-col min-h-[calc(100vh-56px)] sm:min-h-[700px] sm:max-h-[840px]`}
          >
            {/* Compact Mobile Top Bar (56px) */}
            <header className="h-14 px-4 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-20">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-orange-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                  TG
                </div>
                <span className="text-base font-bold text-slate-900 truncate">
                  {screenTitle[tab]}
                </span>
              </div>

              <span
                className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                  isPartnered ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {isPartnered ? 'Partnered' : activeMerchant.status}
              </span>
            </header>

            {/* Toast Notification */}
            {toastMsg && (
              <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900 flex items-center gap-2 shrink-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{toastMsg}</span>
              </div>
            )}

            {/* Scrollable Mobile Content */}
            <div className="flex-1 overflow-y-auto p-4 pb-6">
              {tab === 'home' && (
                <MerchantAppHome
                  onCreateCampaign={openCreateNew}
                  onOpenCampaigns={openCampaignsView}
                  onOpenCampaignDetail={openCampaignDetail}
                  onOpenAnalytics={() => openAnalyticsForCampaign()}
                />
              )}

              {tab === 'campaigns' && (
                <MerchantAppCampaigns
                  activeTab={campaignsTab}
                  onTabChange={(next) => {
                    setCampaignsTab(next);
                    setSelectedCampaignId(null);
                  }}
                  selectedCampaignId={selectedCampaignId}
                  onSelectCampaign={setSelectedCampaignId}
                  onEditCampaign={handleEditCampaign}
                  onViewAnalytics={(id) => openAnalyticsForCampaign(id)}
                />
              )}

              {tab === 'create' && (
                <MerchantAppCreateWizard
                  key={editingCampaign?.id || `new_${activeMerchant.id}`}
                  initialCampaign={editingCampaign}
                  onComplete={(asDraft) => {
                    setEditingCampaign(null);
                    setSelectedCampaignId(null);
                    setCampaignsTab(asDraft ? 'draft' : 'pending_review');
                    setTab('campaigns');
                    showToast(
                      asDraft
                        ? 'Draft saved. You can finish editing anytime.'
                        : 'Campaign submitted to Platform Admin for approval.'
                    );
                  }}
                />
              )}

              {tab === 'coupons' && (
                <MerchantAppCoupons
                  key={`${activeMerchant.id}_${couponSubTab}`}
                  initialTab={couponSubTab}
                />
              )}

              {tab === 'analytics' && (
                <MerchantAppAnalytics
                  key={`${activeMerchant.id}_${analyticsCampaignId || 'all'}`}
                  initialCampaignId={analyticsCampaignId}
                />
              )}

              {tab === 'profile' && (
                <MerchantAppProfile
                  onOpenCoupons={(sub) => {
                    setCouponSubTab(sub);
                    setTab('coupons');
                  }}
                />
              )}
            </div>

            {/* Bottom Navigation (6 touch-friendly destinations) */}
            <nav
              aria-label="Merchant App bottom navigation"
              className="h-16 bg-white border-t border-slate-200 grid grid-cols-6 items-center shrink-0 sticky bottom-0 z-20"
            >
              {navItems.map(({ id, label, Icon }) => {
                const active = tab === id;
                const isCreate = id === 'create';
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (id === 'create') {
                        openCreateNew();
                      } else if (id === 'campaigns') {
                        setSelectedCampaignId(null);
                        setTab('campaigns');
                      } else {
                        setTab(id);
                      }
                    }}
                    className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                      active
                        ? 'text-orange-600 font-bold'
                        : isCreate
                        ? 'text-orange-600/80 hover:text-orange-600'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className={isCreate ? 'w-5 h-5 stroke-[2.2]' : 'w-5 h-5'} />
                    <span className="text-[10px] tracking-tight">{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Desktop Companion Panel */}
        {!expandedMode && (
          <div className="hidden lg:block lg:col-span-7 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600">
                    <ShieldCheck className="w-4 h-4" />
                    <span>TopGo Merchant App Companion</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">
                    Shared Campaign Rules & Live Sync
                  </h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Campaigns drafted or submitted in this Mobile App immediately sync with the
                    Merchant Web CMS and Platform Admin CMS using the exact same data structure.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedMode(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Expand</span>
                </button>
              </div>

              {/* Active Store Switcher */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs">
                  <div className="font-bold text-slate-900">Active Merchant Account</div>
                  <div className="text-slate-500 mt-0.5">
                    Data in the app is strictly scoped to the selected shop.
                  </div>
                </div>
                <select
                  aria-label="Switch active merchant account"
                  value={activeMerchantId}
                  onChange={(e) => {
                    setActiveMerchantId(e.target.value);
                    setSelectedCampaignId(null);
                    setEditingCampaign(null);
                    setAnalyticsCampaignId(null);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                >
                  {merchants.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.status})
                    </option>
                  ))}
                </select>
              </div>

              {/* Snapshot Stats */}
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl border border-slate-200">
                  <div className="text-slate-500">Shop Campaigns</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {myCampaigns.length}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200">
                  <div className="text-slate-500">Pending Review</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-orange-700 mt-1">
                    {pendingCount}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200">
                  <div className="text-slate-500">Ongoing</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
                    {ongoingCount}
                  </div>
                </div>
              </div>

              {/* Enforced Rules Summary */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
                <div className="font-bold text-slate-900">Enforced Business Rules</div>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>Only partnered (approved & enabled) merchants can create official campaigns.</li>
                  <li>Every submitted campaign waits in <strong>Pending Review</strong> until Platform Admin approves it.</li>
                  <li>Rank Rewards support up to 5 non-overlapping tiers starting at Rank 1; tied users share the same rank and the next rank skips.</li>
                  <li>Random Draw automatically excludes Rank Rewards winners; each participant can win only once per campaign.</li>
                </ul>
              </div>

              {/* Cross-platform Jump Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveSystem('merchant_console')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
                >
                  <span>Open Merchant Web CMS</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSystem('platform_cms')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <span>Review in Platform CMS</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {expandedMode && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setExpandedMode(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Show Mobile + Companion Panel</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
