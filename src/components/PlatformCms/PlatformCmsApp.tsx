import React, { useState } from 'react';
import {
  LayoutDashboard,
  Megaphone,
  FilePlus2,
  Store,
  BarChart3,
  ShieldCheck,
  Settings,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Ticket,
  Award,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { LoyaltyManagementView, LoyaltySubView } from './loyalty/LoyaltyManagementView';
import { CmsDashboard } from './CmsDashboard';
import { CampaignReview, CampaignSubView } from './CampaignReview';
import { CampaignApplications, ApplicationSubView } from './CampaignApplications';
import { MerchantManagement } from './MerchantManagement';
import { ReportsAnalytics } from './ReportsAnalytics';
import {
  CouponManagementView,
  PlatformCouponSubView,
} from './CouponManagementView';
import { AdminUsersPermissions } from './AdminUsersPermissions';
import { CmsSettingsView } from './CmsSettingsView';

export type CmsTab =
  | 'dashboard'
  | 'campaigns'
  | 'applications'
  | 'merchants'
  | 'analytics'
  | 'coupons'
  | 'loyalty'
  | 'admins'
  | 'settings';

export const PlatformCmsApp: React.FC = () => {
  const { merchants, campaigns, applications } = useTopGo();
  const [activeTab, setActiveTab] = useState<CmsTab>('dashboard');
  const [campaignSub, setCampaignSub] = useState<CampaignSubView>('all');
  const [appSub, setAppSub] = useState<ApplicationSubView>('new');
  const [couponSub, setCouponSub] = useState<PlatformCouponSubView>('all');
  const [loyaltySub, setLoyaltySub] = useState<LoyaltySubView>('dashboard');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);
  const [selectedCouponId, setSelectedCouponId] = useState<string | null>(null);
  const [campaignsOpen, setCampaignsOpen] = useState(true);
  const [appsOpen, setAppsOpen] = useState(true);
  const [couponsOpen, setCouponsOpen] = useState(true);
  const [loyaltyOpen, setLoyaltyOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const pendingCampaignsCount = campaigns.filter(
    (c) => c.status === 'pending_review' || c.status === 'revision_requested'
  ).length;
  const newAppsCount = applications.filter((a) => a.cooperationStatus === 'new').length;
  const negotiatingAppsCount = applications.filter(
    (a) => a.cooperationStatus === 'negotiating'
  ).length;
  const onHoldAppsCount = applications.filter((a) => a.cooperationStatus === 'on_hold').length;
  const pendingMerchantsCount = merchants.filter((m) => m.status === 'pending').length;

  const navigate = (tab: string, sub?: string) => {
    setActiveTab(tab as CmsTab);
    if (tab === 'campaigns') {
      setCampaignSub((sub as CampaignSubView) || 'all');
      setSelectedCampaignId(null);
      setCampaignsOpen(true);
    } else if (tab === 'applications') {
      setAppSub((sub as ApplicationSubView) || 'new');
      setSelectedApplicationId(null);
      setAppsOpen(true);
    } else if (tab === 'coupons') {
      setCouponSub((sub as PlatformCouponSubView) || 'all');
      setSelectedCouponId(null);
      setCouponsOpen(true);
    } else if (tab === 'loyalty') {
      setLoyaltySub((sub as LoyaltySubView) || 'dashboard');
      setLoyaltyOpen(true);
    }
    setMobileNavOpen(false);
  };

  const openCampaignDetail = (campaignId: string, sub?: CampaignSubView) => {
    setActiveTab('campaigns');
    if (sub) setCampaignSub(sub);
    setSelectedCampaignId(campaignId);
    setCampaignsOpen(true);
  };

  const breadcrumb = (() => {
    if (activeTab === 'dashboard') return 'Dashboard';
    if (activeTab === 'campaigns') {
      const subLabels: Record<CampaignSubView, string> = {
        all: 'All Campaigns',
        pending_review: 'Pending Review',
        published: 'Published Campaigns',
        completed: 'Completed Campaigns',
      };
      return selectedCampaignId
        ? `Campaign Management / ${subLabels[campaignSub]} / Review Detail`
        : `Campaign Management / ${subLabels[campaignSub]}`;
    }
    if (activeTab === 'applications') {
      const subLabels: Record<ApplicationSubView, string> = {
        new: 'New Applications',
        negotiating: 'Under Negotiation',
        partnered: 'Partnered',
        rejected: 'Rejected',
        on_hold: 'On Hold',
      };
      return selectedApplicationId
        ? `Campaign Applications / ${subLabels[appSub]} / Detail`
        : `Campaign Applications / ${subLabels[appSub]}`;
    }
    if (activeTab === 'coupons') {
      const subLabels: Record<PlatformCouponSubView, string> = {
        all: 'All Coupons',
        active: 'Available Coupons',
        redeemed: 'Redeemed Coupons',
        expired: 'Expired Coupons',
        revoked: 'Revoked Coupons',
        policy: 'Coupon Policy',
      };
      return selectedCouponId
        ? `Coupon Management / ${subLabels[couponSub]} / Detail`
        : `Coupon Management / ${subLabels[couponSub]}`;
    }
    if (activeTab === 'loyalty') {
      const subLabels: Record<LoyaltySubView, string> = {
        dashboard: 'Loyalty Dashboard',
        earn_settings: 'Earn Points Settings',
        ledger: 'Points Ledger',
        membership: 'Membership Management',
        rewards: 'Rewards & Redemption',
        vouchers: 'Loyalty Vouchers',
      };
      return `Loyalty Management / ${subLabels[loyaltySub]}`;
    }
    const labels: Record<CmsTab, string> = {
      dashboard: 'Dashboard',
      campaigns: 'Campaign Management',
      applications: 'Campaign Applications',
      merchants: 'Merchant Management',
      analytics: 'Campaign Analytics',
      coupons: 'Coupon Management',
      loyalty: 'Loyalty Management',
      admins: 'Admin Users & Permissions',
      settings: 'Settings',
    };
    return labels[activeTab];
  })();

  const renderSidebarNav = () => (
    <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
      {/* 1. Dashboard */}
      <button
        type="button"
        onClick={() => navigate('dashboard')}
        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
          activeTab === 'dashboard'
            ? 'bg-orange-50 text-orange-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <LayoutDashboard
          className={`w-4 h-4 shrink-0 ${
            activeTab === 'dashboard' ? 'text-orange-600' : 'text-slate-400'
          }`}
        />
        <span>Dashboard</span>
      </button>

      {/* 2. Campaign Management */}
      <div>
        <button
          type="button"
          onClick={() => setCampaignsOpen((o) => !o)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'campaigns'
              ? 'text-orange-700 font-semibold bg-orange-50/50'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Megaphone
              className={`w-4 h-4 shrink-0 ${
                activeTab === 'campaigns' ? 'text-orange-600' : 'text-slate-400'
              }`}
            />
            <span className="truncate">Campaign Management</span>
          </span>
          {campaignsOpen ? (
            <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          )}
        </button>

        {campaignsOpen && (
          <div className="mt-1 ml-6 pl-3 border-l border-slate-200 space-y-0.5">
            {(
              [
                { id: 'all', label: 'All Campaigns' },
                { id: 'pending_review', label: 'Pending Review', count: pendingCampaignsCount },
                { id: 'published', label: 'Published Campaigns' },
                { id: 'completed', label: 'Completed Campaigns' },
              ] as { id: CampaignSubView; label: string; count?: number }[]
            ).map((sub) => {
              const active = activeTab === 'campaigns' && campaignSub === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => navigate('campaigns', sub.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-orange-50 text-orange-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{sub.label}</span>
                  {typeof sub.count === 'number' && sub.count > 0 && (
                    <span className="font-mono tabular-nums font-semibold text-orange-700">
                      {sub.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Campaign Applications */}
      <div>
        <button
          type="button"
          onClick={() => setAppsOpen((o) => !o)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'applications'
              ? 'text-orange-700 font-semibold bg-orange-50/50'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <FilePlus2
              className={`w-4 h-4 shrink-0 ${
                activeTab === 'applications' ? 'text-orange-600' : 'text-slate-400'
              }`}
            />
            <span className="truncate">Campaign Applications</span>
          </span>
          {appsOpen ? (
            <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          )}
        </button>

        {appsOpen && (
          <div className="mt-1 ml-6 pl-3 border-l border-slate-200 space-y-0.5">
            {(
              [
                { id: 'new', label: 'New Applications', count: newAppsCount },
                { id: 'negotiating', label: 'Under Negotiation', count: negotiatingAppsCount },
                { id: 'partnered', label: 'Partnered' },
                { id: 'on_hold', label: 'On Hold', count: onHoldAppsCount },
                { id: 'rejected', label: 'Rejected' },
              ] as { id: ApplicationSubView; label: string; count?: number }[]
            ).map((sub) => {
              const active = activeTab === 'applications' && appSub === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => navigate('applications', sub.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-orange-50 text-orange-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{sub.label}</span>
                  {typeof sub.count === 'number' && sub.count > 0 && (
                    <span className="font-mono tabular-nums font-semibold text-orange-700">
                      {sub.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Merchant Management */}
      <button
        type="button"
        onClick={() => navigate('merchants')}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
          activeTab === 'merchants'
            ? 'bg-orange-50 text-orange-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Store
            className={`w-4 h-4 shrink-0 ${
              activeTab === 'merchants' ? 'text-orange-600' : 'text-slate-400'
            }`}
          />
          <span className="truncate">Merchant Management</span>
        </span>
        {pendingMerchantsCount > 0 && (
          <span className="text-xs font-mono tabular-nums font-semibold text-orange-700">
            {pendingMerchantsCount}
          </span>
        )}
      </button>

      {/* 5. Campaign Analytics */}
      <button
        type="button"
        onClick={() => navigate('analytics')}
        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
          activeTab === 'analytics'
            ? 'bg-orange-50 text-orange-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <BarChart3
          className={`w-4 h-4 shrink-0 ${
            activeTab === 'analytics' ? 'text-orange-600' : 'text-slate-400'
          }`}
        />
        <span>Campaign Analytics</span>
      </button>

      {/* 6. Coupon Management (Collapsible) */}
      <div>
        <button
          type="button"
          onClick={() => setCouponsOpen((o) => !o)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'coupons'
              ? 'text-orange-700 font-semibold bg-orange-50/50'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Ticket
              className={`w-4 h-4 shrink-0 ${
                activeTab === 'coupons' ? 'text-orange-600' : 'text-slate-400'
              }`}
            />
            <span className="truncate">Coupon Management</span>
          </span>
          {couponsOpen ? (
            <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          )}
        </button>

        {couponsOpen && (
          <div className="mt-1 ml-6 pl-3 border-l border-slate-200 space-y-0.5">
            {(
              [
                { id: 'all', label: 'All Coupons' },
                { id: 'active', label: 'Available Coupons' },
                { id: 'redeemed', label: 'Redeemed Coupons' },
                { id: 'expired', label: 'Expired Coupons' },
                { id: 'revoked', label: 'Revoked Coupons' },
                { id: 'policy', label: 'Coupon Policy' },
              ] as { id: PlatformCouponSubView; label: string }[]
            ).map((sub) => {
              const active = activeTab === 'coupons' && couponSub === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => navigate('coupons', sub.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-orange-50 text-orange-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{sub.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 7. Loyalty Management (Collapsible) */}
      <div>
        <button
          type="button"
          onClick={() => setLoyaltyOpen((o) => !o)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'loyalty'
              ? 'text-orange-700 font-semibold bg-orange-50/50'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Award
              className={`w-4 h-4 shrink-0 ${
                activeTab === 'loyalty' ? 'text-orange-600' : 'text-slate-400'
              }`}
            />
            <span className="truncate">Loyalty Management</span>
          </span>
          {loyaltyOpen ? (
            <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
          )}
        </button>

        {loyaltyOpen && (
          <div className="mt-1 ml-6 pl-3 border-l border-slate-200 space-y-0.5">
            {(
              [
                { id: 'dashboard', label: 'Loyalty Dashboard' },
                { id: 'earn_settings', label: 'Earn Points Settings' },
                { id: 'ledger', label: 'Points Ledger' },
                { id: 'membership', label: 'Membership Management' },
                { id: 'vouchers', label: 'Loyalty Vouchers' },
              ] as { id: LoyaltySubView; label: string; count?: number }[]
            ).map((sub) => {
              const active = activeTab === 'loyalty' && loyaltySub === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => navigate('loyalty', sub.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-orange-50 text-orange-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{sub.label}</span>
                  {typeof sub.count === 'number' && sub.count > 0 && (
                    <span className="font-mono tabular-nums font-semibold text-orange-700">
                      {sub.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 8. Admin Users & Permissions */}
      <button
        type="button"
        onClick={() => navigate('admins')}
        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
          activeTab === 'admins'
            ? 'bg-orange-50 text-orange-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <ShieldCheck
          className={`w-4 h-4 shrink-0 ${
            activeTab === 'admins' ? 'text-orange-600' : 'text-slate-400'
          }`}
        />
        <span className="truncate">Admin Users & Permissions</span>
      </button>

      {/* 8. Settings */}
      <button
        type="button"
        onClick={() => navigate('settings')}
        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
          activeTab === 'settings'
            ? 'bg-orange-50 text-orange-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <Settings
          className={`w-4 h-4 shrink-0 ${
            activeTab === 'settings' ? 'text-orange-600' : 'text-slate-400'
          }`}
        />
        <span>Settings</span>
      </button>
    </nav>
  );

  return (
    <div className="min-h-[calc(100vh-56px)] flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-slate-200">
        <div className="px-5 py-4 border-b border-slate-100">
          <div className="text-xs font-semibold text-orange-600">TopGo Cambodia</div>
          <div className="text-sm font-bold text-slate-900 mt-0.5">Platform Admin CMS</div>
        </div>

        {renderSidebarNav()}

        <div className="p-4 border-t border-slate-100 text-xs text-slate-500">
          <div className="font-semibold text-slate-800">Sreynich Lim</div>
          <div className="mt-0.5">Super Admin · Phnom Penh HQ</div>
        </div>
      </aside>

      {/* Mobile Drawer Nav */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileNavOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
              <div>
                <div className="text-xs font-semibold text-orange-600">TopGo Cambodia</div>
                <div className="text-sm font-bold text-slate-900">Platform Admin CMS</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
                aria-label="Close CMS menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarNav()}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg shrink-0"
              aria-label="Open CMS menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-slate-500 flex items-center gap-2 truncate">
              <span className="font-medium text-orange-600 shrink-0">Platform CMS</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{breadcrumb}</span>
            </div>
          </div>
          <div className="text-xs text-slate-500 hidden sm:block whitespace-nowrap shrink-0">
            Cambodia Marketplace · USD / GMT+7
          </div>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full">
          {activeTab === 'dashboard' && (
            <CmsDashboard
              onOpenCampaign={(id, sub) => openCampaignDetail(id, sub)}
              onNavigateTab={navigate}
            />
          )}
          {activeTab === 'campaigns' && (
            <CampaignReview
              subView={campaignSub}
              onSubViewChange={(sub) => {
                setCampaignSub(sub);
                setSelectedCampaignId(null);
              }}
              selectedCampaignId={selectedCampaignId}
              onSelectCampaign={setSelectedCampaignId}
            />
          )}
          {activeTab === 'applications' && (
            <CampaignApplications
              subView={appSub}
              onSubViewChange={(sub) => {
                setAppSub(sub);
                setSelectedApplicationId(null);
              }}
              selectedAppId={selectedApplicationId}
              onSelectApp={setSelectedApplicationId}
              onOpenLinkedCampaign={(id) => {
                const camp = campaigns.find((c) => c.id === id);
                const sub: CampaignSubView =
                  camp?.status === 'live' || camp?.status === 'upcoming'
                    ? 'published'
                    : camp?.status === 'ended' || camp?.status === 'cancelled' || camp?.status === 'rejected'
                      ? 'completed'
                      : 'pending_review';
                openCampaignDetail(id, sub);
              }}
              onOpenMerchants={() => navigate('merchants')}
            />
          )}
          {activeTab === 'merchants' && <MerchantManagement />}
          {activeTab === 'analytics' && <ReportsAnalytics />}
          {activeTab === 'coupons' && (
            <CouponManagementView
              subView={couponSub}
              onSubViewChange={(sub) => {
                setCouponSub(sub);
                setSelectedCouponId(null);
              }}
              selectedCouponId={selectedCouponId}
              onSelectCoupon={setSelectedCouponId}
            />
          )}
          {activeTab === 'loyalty' && (
            <LoyaltyManagementView subView={loyaltySub} onSubViewChange={setLoyaltySub} />
          )}
          {activeTab === 'admins' && <AdminUsersPermissions />}
          {activeTab === 'settings' && <CmsSettingsView />}
        </main>
      </div>
    </div>
  );
};
