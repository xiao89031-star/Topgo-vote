import React, { useState } from 'react';
import {
  LayoutDashboard,
  Megaphone,
  BarChart3,
  Store,
  Settings,
  ChevronDown,
  ChevronRight,
  Lock,
  Menu,
  X,
  QrCode,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign } from '../../types/topgo';
import { MerchantDashboard, MerchantCampaignSubView } from './MerchantDashboard';
import { MerchantCampaigns } from './MerchantCampaigns';
import { MerchantWebCreateWizard } from './MerchantWebCreateWizard';
import { MerchantAnalyticsView } from './MerchantAnalyticsView';
import { StoreSettingsView } from './StoreSettingsView';
import { MerchantSettingsView } from './MerchantSettingsView';
import {
  MerchantCouponManagementView,
  MerchantCouponSubView,
} from './MerchantCouponManagementView';

type MerchantSection =
  | 'dashboard'
  | 'campaigns'
  | 'create'
  | 'coupons'
  | 'analytics'
  | 'shop_profile'
  | 'settings';

export const MerchantConsoleApp: React.FC = () => {
  const { merchants, campaigns, activeMerchant, activeMerchantId, setActiveMerchantId } = useTopGo();

  const [section, setSection] = useState<MerchantSection>('dashboard');
  const [campaignSubView, setCampaignSubView] = useState<MerchantCampaignSubView>('all');
  const [campaignMenuOpen, setCampaignMenuOpen] = useState(true);
  const [couponSubView, setCouponSubView] = useState<MerchantCouponSubView>('verify');
  const [couponMenuOpen, setCouponMenuOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null);

  const isApproved = activeMerchant.status === 'approved' && activeMerchant.accountEnabled;

  const editingCampaign: Campaign | null = editingCampaignId
    ? campaigns.find((c) => c.id === editingCampaignId && c.merchantId === activeMerchant.id) || null
    : null;

  const pendingCount = campaigns.filter(
    (c) => c.merchantId === activeMerchant.id && c.status === 'pending_review'
  ).length;

  const handleSwitchStore = (merchantId: string) => {
    setActiveMerchantId(merchantId);
    setSelectedCampaignId(null);
    setEditingCampaignId(null);
  };

  const openCampaignsList = (sub: MerchantCampaignSubView) => {
    setCampaignSubView(sub);
    setSelectedCampaignId(null);
    setSection('campaigns');
    setMobileNavOpen(false);
  };

  const openCreateWizard = (campaignId?: string) => {
    setEditingCampaignId(campaignId || null);
    setSection('create');
    setMobileNavOpen(false);
  };

  const openCampaignDetail = (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    setCampaignSubView('all');
    setSection('campaigns');
    setMobileNavOpen(false);
  };

  const campaignSubItems: {
    id: string;
    label: string;
    isActive: boolean;
    onClick: () => void;
    badge?: number;
    locked?: boolean;
  }[] = [
    {
      id: 'all',
      label: 'All Campaigns',
      isActive: section === 'campaigns' && campaignSubView === 'all',
      onClick: () => openCampaignsList('all'),
    },
    {
      id: 'create',
      label: 'Create Campaign',
      isActive: section === 'create',
      onClick: () => openCreateWizard(),
      locked: !isApproved,
    },
    {
      id: 'pending_review',
      label: 'Pending Review',
      isActive: section === 'campaigns' && campaignSubView === 'pending_review',
      onClick: () => openCampaignsList('pending_review'),
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    {
      id: 'published',
      label: 'Published Campaigns',
      isActive: section === 'campaigns' && campaignSubView === 'published',
      onClick: () => openCampaignsList('published'),
    },
    {
      id: 'completed',
      label: 'Completed Campaigns',
      isActive: section === 'campaigns' && campaignSubView === 'completed',
      onClick: () => openCampaignsList('completed'),
    },
  ];

  const openCouponsSection = (sub: MerchantCouponSubView) => {
    setCouponSubView(sub);
    setSection('coupons');
    setMobileNavOpen(false);
  };

  const couponSubItems: { id: MerchantCouponSubView; label: string }[] = [
    { id: 'verify', label: 'Verify & Redeem' },
    { id: 'redeemed', label: 'Redeemed Coupons' },
    { id: 'history', label: 'Coupon History' },
  ];

  const activeBreadcrumb = () => {
    if (section === 'dashboard') return 'Dashboard';
    if (section === 'create') return editingCampaign ? 'Edit Campaign' : 'Create Campaign';
    if (section === 'coupons') {
      return couponSubItems.find((i) => i.id === couponSubView)?.label || 'Verify & Redeem';
    }
    if (section === 'analytics') return 'Campaign Analytics';
    if (section === 'shop_profile') return 'Shop Profile';
    if (section === 'settings') return 'Settings';
    if (selectedCampaignId) return 'Campaign Detail';
    const match = campaignSubItems.find((i) => i.id === campaignSubView);
    return match ? match.label : 'All Campaigns';
  };

  const renderNav = () => (
    <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
      {/* 1. Dashboard */}
      <button
        onClick={() => {
          setSection('dashboard');
          setMobileNavOpen(false);
        }}
        className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
          section === 'dashboard'
            ? 'bg-orange-50 text-orange-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <LayoutDashboard
          className={`w-4 h-4 shrink-0 ${section === 'dashboard' ? 'text-orange-600' : 'text-slate-400'}`}
        />
        <span>Dashboard</span>
      </button>

      {/* 2. Campaign Management (Collapsible) */}
      <div>
        <button
          onClick={() => setCampaignMenuOpen((prev) => !prev)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            section === 'campaigns' || section === 'create'
              ? 'text-slate-900 bg-slate-50 font-semibold'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Megaphone
              className={`w-4 h-4 shrink-0 ${
                section === 'campaigns' || section === 'create' ? 'text-orange-600' : 'text-slate-400'
              }`}
            />
            <span>Campaign Management</span>
          </span>
          {campaignMenuOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          )}
        </button>

        {campaignMenuOpen && (
          <div className="mt-1 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
            {campaignSubItems.map((sub) => (
              <button
                key={sub.id}
                onClick={sub.onClick}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  sub.isActive
                    ? 'bg-orange-50 text-orange-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="truncate">{sub.label}</span>
                {sub.locked ? (
                  <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                ) : sub.badge !== undefined ? (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-orange-100 text-orange-700 rounded-full">
                    {sub.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. Coupon Management (Collapsible) */}
      <div>
        <button
          onClick={() => setCouponMenuOpen((prev) => !prev)}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            section === 'coupons'
              ? 'text-slate-900 bg-slate-50 font-semibold'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <QrCode
              className={`w-4 h-4 shrink-0 ${
                section === 'coupons' ? 'text-orange-600' : 'text-slate-400'
              }`}
            />
            <span>Coupon Management</span>
          </span>
          {couponMenuOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          )}
        </button>

        {couponMenuOpen && (
          <div className="mt-1 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
            {couponSubItems.map((sub) => (
              <button
                key={sub.id}
                onClick={() => openCouponsSection(sub.id)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  section === 'coupons' && couponSubView === sub.id
                    ? 'bg-orange-50 text-orange-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="truncate">{sub.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4. Campaign Analytics */}
      <button
        onClick={() => {
          setSection('analytics');
          setMobileNavOpen(false);
        }}
        className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
          section === 'analytics'
            ? 'bg-orange-50 text-orange-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <BarChart3
          className={`w-4 h-4 shrink-0 ${section === 'analytics' ? 'text-orange-600' : 'text-slate-400'}`}
        />
        <span>Campaign Analytics</span>
      </button>

      {/* 4. Shop Profile */}
      <button
        onClick={() => {
          setSection('shop_profile');
          setMobileNavOpen(false);
        }}
        className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
          section === 'shop_profile'
            ? 'bg-orange-50 text-orange-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <Store
          className={`w-4 h-4 shrink-0 ${section === 'shop_profile' ? 'text-orange-600' : 'text-slate-400'}`}
        />
        <span>Shop Profile</span>
      </button>

      {/* 5. Settings */}
      <button
        onClick={() => {
          setSection('settings');
          setMobileNavOpen(false);
        }}
        className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
          section === 'settings'
            ? 'bg-orange-50 text-orange-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <Settings
          className={`w-4 h-4 shrink-0 ${section === 'settings' ? 'text-orange-600' : 'text-slate-400'}`}
        />
        <span>Settings</span>
      </button>
    </nav>
  );

  return (
    <div className="min-h-[calc(100vh-56px)] flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-slate-200">
        <div className="px-5 py-4 border-b border-slate-100 space-y-2.5">
          <div className="text-xs font-semibold text-orange-600">Merchant Web CMS</div>
          <div className="flex items-center gap-2.5">
            <img
              src={activeMerchant.avatarUrl}
              alt={activeMerchant.name}
              className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-50"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">{activeMerchant.name}</div>
              <div className="text-[11px] text-slate-500 capitalize truncate">{activeMerchant.status}</div>
            </div>
          </div>
        </div>

        {renderNav()}

        <div className="p-4 border-t border-slate-100 text-xs text-slate-500">
          <div className="font-medium text-slate-700 truncate">{activeMerchant.ownerName}</div>
          <div className="mt-0.5 truncate">{activeMerchant.email}</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileNavOpen(false)} />
          <div className="relative w-72 bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <span className="text-sm font-bold text-slate-900">Merchant Web CMS</span>
              <button
                onClick={() => setMobileNavOpen(false)}
                className="p-1 text-slate-500 hover:bg-slate-100 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 py-3 border-b border-slate-100">
              <label className="block text-[11px] text-slate-500 mb-1">Active Store</label>
              <select
                value={activeMerchantId}
                onChange={(e) => handleSwitchStore(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-lg"
              >
                {merchants.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.status})
                  </option>
                ))}
              </select>
            </div>
            {renderNav()}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
              aria-label="Open Merchant menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-slate-500 flex items-center gap-2 truncate">
              <span className="font-medium text-orange-600">Merchant CMS</span>
              <span aria-hidden="true">/</span>
              <span className="truncate hidden sm:inline">{activeMerchant.name}</span>
              <span aria-hidden="true" className="hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">{activeBreadcrumb()}</span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 shrink-0">
            <span>Switch Store:</span>
            <select
              value={activeMerchantId}
              onChange={(e) => handleSwitchStore(e.target.value)}
              className="px-2.5 py-1 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500/25"
            >
              {merchants.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.status})
                </option>
              ))}
            </select>
          </div>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full">
          {section === 'dashboard' && (
            <MerchantDashboard
              onCreateCampaign={() => openCreateWizard()}
              onOpenCampaigns={openCampaignsList}
              onViewCampaign={openCampaignDetail}
            />
          )}

          {section === 'campaigns' && (
            <MerchantCampaigns
              subView={campaignSubView}
              onSubViewChange={(sub) => {
                setCampaignSubView(sub);
                setSelectedCampaignId(null);
              }}
              selectedCampaignId={selectedCampaignId}
              onSelectCampaign={setSelectedCampaignId}
              onCreateCampaign={() => openCreateWizard()}
              onEditCampaign={openCreateWizard}
            />
          )}

          {section === 'create' && (
            <MerchantWebCreateWizard
              key={editingCampaign?.id || `new_${activeMerchant.id}`}
              initialCampaign={editingCampaign}
              onComplete={(asDraft) => {
                setEditingCampaignId(null);
                setSelectedCampaignId(null);
                setCampaignSubView(asDraft ? 'all' : 'pending_review');
                setSection('campaigns');
              }}
              onGoShopProfile={() => setSection('shop_profile')}
            />
          )}

          {section === 'coupons' && (
            <MerchantCouponManagementView
              key={activeMerchant.id}
              subView={couponSubView}
              onSubViewChange={setCouponSubView}
            />
          )}

          {section === 'analytics' && <MerchantAnalyticsView />}
          {section === 'shop_profile' && <StoreSettingsView />}
          {section === 'settings' && <MerchantSettingsView />}
        </main>
      </div>
    </div>
  );
};
