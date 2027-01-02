import React, { useState } from 'react';
import {
  Megaphone,
  ChevronDown,
  ChevronRight,
  Lock,
  Menu,
  X,
  QrCode,
  Store,
  BarChart3,
  Settings,
  Gift,
  Award,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign } from '../../types/topgo';
import type { MerchantCampaignSubView } from './MerchantDashboard';
import { MerchantCampaigns } from './MerchantCampaigns';
import { MerchantWebCreateWizard } from './MerchantWebCreateWizard';
import { MerchantAnalyticsView } from './MerchantAnalyticsView';
import { StoreSettingsView } from './StoreSettingsView';
import { MerchantSettingsView } from './MerchantSettingsView';
import {
  MerchantCouponManagementView,
  MerchantCouponSubView,
} from './MerchantCouponManagementView';
import {
  MerchantLoyaltyView,
  MerchantLoyaltySubView,
} from './loyalty/MerchantLoyaltyView';

type MerchantSection =
  | 'campaigns'
  | 'create'
  | 'coupons'
  | 'loyalty'
  | 'analytics'
  | 'shop_profile'
  | 'settings';

export const MerchantConsoleApp: React.FC = () => {
  const { merchants, campaigns, activeMerchant, activeMerchantId, setActiveMerchantId } = useTopGo();

  const [section, setSection] = useState<MerchantSection>('campaigns');
  const [campaignSubView, setCampaignSubView] = useState<MerchantCampaignSubView>('all');
  const [campaignMenuOpen, setCampaignMenuOpen] = useState(true);
  const [storeMenuOpen, setStoreMenuOpen] = useState(true);
  const [rewardsMenuOpen, setRewardsMenuOpen] = useState(true);
  const [loyaltyMenuOpen, setLoyaltyMenuOpen] = useState(true);
  const [couponSubView, setCouponSubView] = useState<MerchantCouponSubView>('verify');
  const [loyaltySubView, setLoyaltySubView] = useState<MerchantLoyaltySubView>('dashboard');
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

  const openCouponsSection = (sub: MerchantCouponSubView = 'verify') => {
    setCouponSubView(sub);
    setSection('coupons');
    setMobileNavOpen(false);
  };

  const activeBreadcrumb = () => {
    if (section === 'create') return editingCampaign ? 'Edit Campaign' : 'Create Campaign';
    if (section === 'coupons') return 'Verify & Redeem';
    if (section === 'loyalty') {
      const labels: Record<MerchantLoyaltySubView, string> = {
        dashboard: 'Loyalty Dashboard',
        rewards: 'My Loyalty Rewards',
        vouchers: 'Loyalty Vouchers',
        analytics: 'Loyalty Analytics',
      };
      return `Loyalty Management / ${labels[loyaltySubView]}`;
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
      {/* Campaign Center: existing campaign pages and analytics */}
      <div>
        <button
          type="button"
          onClick={() => setCampaignMenuOpen((prev) => !prev)}
          aria-expanded={campaignMenuOpen}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            section === 'campaigns' || section === 'create' || section === 'analytics'
              ? 'text-orange-700 bg-orange-50/60 font-semibold'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Megaphone className="w-4 h-4 shrink-0" />
            <span>Campaign Center</span>
          </span>
          {campaignMenuOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
        </button>
        {campaignMenuOpen && (
          <div className="mt-1 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
            {campaignSubItems.map((sub) => (
              <button key={sub.id} type="button" onClick={sub.onClick}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  sub.isActive ? 'bg-orange-50 text-orange-700 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}>
                <span className="truncate">{sub.label}</span>
                {sub.locked ? <Lock className="w-3 h-3 text-slate-400 shrink-0" /> : sub.badge !== undefined ? (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-orange-100 text-orange-700 rounded-full">{sub.badge}</span>
                ) : null}
              </button>
            ))}
            <button type="button" onClick={() => { setSection('analytics'); setMobileNavOpen(false); }}
              className={`w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                section === 'analytics' ? 'bg-orange-50 text-orange-700 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}>
              <BarChart3 className="w-3.5 h-3.5" /> Campaign Analytics
            </button>
          </div>
        )}
      </div>

      {/* Store Management: existing shop profile and account settings */}
      <div>
        <button type="button" onClick={() => setStoreMenuOpen((v) => !v)} aria-expanded={storeMenuOpen}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            section === 'shop_profile' || section === 'settings' ? 'text-orange-700 bg-orange-50/60 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}>
          <span className="flex items-center gap-2.5"><Store className="w-4 h-4 shrink-0" /><span>Store Management</span></span>
          {storeMenuOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
        </button>
        {storeMenuOpen && (
          <div className="mt-1 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
            <button type="button" onClick={() => { setSection('shop_profile'); setMobileNavOpen(false); }}
              className={`w-full text-left px-2.5 py-2 text-xs rounded-lg transition-colors ${
                section === 'shop_profile' ? 'bg-orange-50 text-orange-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'
              }`}>Shop Profile</button>
            <button type="button" onClick={() => { setSection('settings'); setMobileNavOpen(false); }}
              className={`w-full text-left px-2.5 py-2 text-xs rounded-lg transition-colors ${
                section === 'settings' ? 'bg-orange-50 text-orange-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'
              }`}>Account Settings</button>
          </div>
        )}
      </div>

      {/* Rewards & Coupons: preserve existing coupon verification workflow */}
      <div>
        <button type="button" onClick={() => setRewardsMenuOpen((v) => !v)} aria-expanded={rewardsMenuOpen}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            section === 'coupons' ? 'text-orange-700 bg-orange-50/60 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}>
          <span className="flex items-center gap-2.5"><Gift className="w-4 h-4 shrink-0" /><span>Rewards &amp; Coupons</span></span>
          {rewardsMenuOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
        </button>
        {rewardsMenuOpen && (
          <div className="mt-1 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
            <button type="button" onClick={() => openCouponsSection('verify')}
              className={`w-full text-left px-2.5 py-2 text-xs rounded-lg transition-colors ${
                section === 'coupons' ? 'bg-orange-50 text-orange-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'
              }`}>Verify &amp; Redeem</button>
          </div>
        )}
      </div>
      {/* Loyalty Management: Platform Points rewards & Loyalty Vouchers */}
      <div>
        <button type="button" onClick={() => setLoyaltyMenuOpen((v) => !v)} aria-expanded={loyaltyMenuOpen}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
            section === 'loyalty' ? 'text-orange-700 bg-orange-50/60 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}>
          <span className="flex items-center gap-2.5"><Award className="w-4 h-4 shrink-0" /><span>Loyalty Management</span></span>
          {loyaltyMenuOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
        </button>
        {loyaltyMenuOpen && (
          <div className="mt-1 ml-4 pl-3 border-l border-slate-200 space-y-0.5">
            {(
              [
                ['dashboard', 'Loyalty Dashboard'],
                ['rewards', 'My Loyalty Rewards'],
                ['vouchers', 'Loyalty Vouchers'],
                ['analytics', 'Loyalty Analytics'],
              ] as [MerchantLoyaltySubView, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setLoyaltySubView(id);
                  setSection('loyalty');
                  setMobileNavOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 text-xs rounded-lg transition-colors ${
                  section === 'loyalty' && loyaltySubView === id
                    ? 'bg-orange-50 text-orange-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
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

          {section === 'loyalty' && (
            <MerchantLoyaltyView
              subView={loyaltySubView}
              onSubViewChange={setLoyaltySubView}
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
