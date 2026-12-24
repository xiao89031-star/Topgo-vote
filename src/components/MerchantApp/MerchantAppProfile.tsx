import React from 'react';
import {
  ArrowUpRight,
  ChevronRight,
  Clock,
  History,
  MapPin,
  Phone,
  QrCode,
  ShieldCheck,
  Store,
  CheckCircle2,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { MediaFallback } from '../shared/MediaFallback';
import { MerchantAppCouponTab } from './MerchantAppCoupons';

interface MerchantAppProfileProps {
  onOpenCoupons?: (subTab: MerchantAppCouponTab) => void;
}

export const MerchantAppProfile: React.FC<MerchantAppProfileProps> = ({ onOpenCoupons }) => {
  const {
    activeMerchant,
    activeMerchantId,
    setActiveMerchantId,
    merchants,
    setActiveSystem,
  } = useTopGo();

  const isPartnered = activeMerchant.status === 'approved' && activeMerchant.accountEnabled;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Profile</h1>
        <p className="text-xs text-slate-500 mt-0.5">Shop account & partnership details</p>
      </div>

      {/* Shop Identity Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
            <MediaFallback
              src={activeMerchant.avatarUrl}
              alt={activeMerchant.name}
              className="w-full h-full object-cover"
              fallbackLabel={activeMerchant.name}
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 truncate">{activeMerchant.name}</h2>
            <div className="text-xs text-slate-500 mt-0.5">{activeMerchant.category}</div>
            <div
              className={`text-xs font-semibold mt-1 ${
                isPartnered
                  ? 'text-emerald-700'
                  : activeMerchant.status === 'pending'
                  ? 'text-orange-700'
                  : 'text-rose-700'
              }`}
            >
              {isPartnered
                ? 'Partnered · Verified Account'
                : activeMerchant.status === 'pending'
                ? 'Pending Partnership Approval'
                : activeMerchant.status === 'disabled'
                ? 'Account Disabled'
                : 'Application Rejected'}
            </div>
          </div>
        </div>

        <dl className="space-y-3 pt-3 border-t border-slate-100 text-xs">
          <div className="flex items-start gap-2.5">
            <Store className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <dt className="text-slate-500">Owner</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{activeMerchant.ownerName}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Phone className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <dt className="text-slate-500">Phone</dt>
              <dd className="font-mono font-medium text-slate-900 mt-0.5">{activeMerchant.phone}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <dt className="text-slate-500">Shop Address</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{activeMerchant.address}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <dt className="text-slate-500">Opening Hours</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{activeMerchant.openingHours}</dd>
            </div>
          </div>
        </dl>
      </div>

      {/* Coupon Management Menu */}
      {onOpenCoupons && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
          <div className="px-4 py-2.5 bg-slate-50 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
            Coupon Management
          </div>
          {(
            [
              { id: 'verify', label: 'Verify & Redeem', desc: 'Scan QR or enter code', Icon: QrCode },
              { id: 'redeemed', label: 'Redeemed Coupons', desc: 'Completed redemptions', Icon: CheckCircle2 },
              { id: 'history', label: 'Coupon History', desc: 'All issued coupons', Icon: History },
            ] as { id: MerchantAppCouponTab; label: string; desc: string; Icon: React.ComponentType<{ className?: string }> }[]
          ).map(({ id, label, desc, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onOpenCoupons(id)}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-orange-50/50 transition-colors text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">{label}</div>
                  <div className="text-[11px] text-slate-500">{desc}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Sync Info */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
          <ShieldCheck className="w-4 h-4 text-orange-600" />
          <span>Connected Platform Rules</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Campaigns created here sync instantly with the Merchant Web CMS and wait in Platform CMS
          Pending Review. Merchants can only view their own shop data.
        </p>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => setActiveSystem('merchant_console')}
            className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-orange-300 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1"
          >
            <span>Web CMS</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-orange-600" />
          </button>
          <button
            type="button"
            onClick={() => setActiveSystem('platform_cms')}
            className="min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-orange-300 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1"
          >
            <span>Platform CMS</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-orange-600" />
          </button>
        </div>
      </div>

      {/* Demo Account Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
        <label
          htmlFor="merchant-app-switcher"
          className="block text-xs font-bold text-slate-700"
        >
          Switch Merchant Account (Prototype)
        </label>
        <select
          id="merchant-app-switcher"
          value={activeMerchantId}
          onChange={(e) => setActiveMerchantId(e.target.value)}
          className="w-full min-h-[44px] px-3 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30"
        >
          {merchants.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.status})
            </option>
          ))}
        </select>
        <p className="text-[11px] text-slate-500">
          Select a pending or disabled store to verify that campaign creation is restricted to partnered merchants.
        </p>
      </div>
    </div>
  );
};
