import React, { useState } from 'react';
import { Bell, Lock, QrCode, CheckCircle2, Settings as SettingsIcon } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { MerchantCouponRedemption } from './MerchantCouponRedemption';

export const MerchantSettingsView: React.FC = () => {
  const { rewardSettings } = useTopGo();
  const [subTab, setSubTab] = useState<'preferences' | 'redemption'>('preferences');
  const [prefs, setPrefs] = useState({
    approvalAlerts: true,
    revisionAlerts: true,
    dailySummary: false,
    winnerReminder: true,
  });
  const [saved, setSaved] = useState(false);

  const handleSavePrefs = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure notifications, review platform policies, or redeem customer reward coupons.
          </p>
        </div>

        <div className="inline-flex bg-white border border-slate-200 rounded-lg p-0.5 shrink-0">
          <button
            onClick={() => setSubTab('preferences')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              subTab === 'preferences'
                ? 'bg-orange-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SettingsIcon className="w-3.5 h-3.5" />
            <span>Preferences & Policy</span>
          </button>
          <button
            onClick={() => setSubTab('redemption')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              subTab === 'redemption'
                ? 'bg-orange-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Coupon Redemption</span>
          </button>
        </div>
      </div>

      {subTab === 'redemption' ? (
        <MerchantCouponRedemption />
      ) : (
        <div className="max-w-4xl space-y-6">
          {/* Notifications */}
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Bell className="w-4 h-4 text-orange-600" />
                <span>Campaign Notifications</span>
              </div>
              <div className="space-y-3">
                {[
                  {
                    key: 'approvalAlerts' as const,
                    title: 'Campaign Approval Alerts',
                    desc: 'Receive updates when Platform Admin approves or rejects a submitted campaign.',
                  },
                  {
                    key: 'revisionAlerts' as const,
                    title: 'Revision Request Notifications',
                    desc: 'Notify immediately when a reviewer requests changes on your campaign.',
                  },
                  {
                    key: 'winnerReminder' as const,
                    title: 'Draw & Reward Reminders',
                    desc: 'Remind staff when a live campaign ends and random draw execution is pending.',
                  },
                  {
                    key: 'dailySummary' as const,
                    title: 'Daily Participation Digest',
                    desc: 'Summary of daily participants and coupon redemptions across your store.',
                  },
                ].map((item) => {
                  const enabled = prefs[item.key];
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 py-2"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-900">{item.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => setPrefs((p) => ({ ...p, [item.key]: !p[item.key] }))}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          enabled ? 'bg-orange-600' : 'bg-slate-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-6 py-4 flex items-center justify-between">
              <div className="text-xs">
                {saved && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    Notification preferences updated.
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleSavePrefs}
                className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
              >
                Save Preferences
              </button>
            </div>
          </div>

          {/* Read-only Platform Policies */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Lock className="w-4 h-4 text-orange-600" />
              <span>Platform-Governed Policies (Read-Only)</span>
            </div>
            <p className="text-xs text-slate-600">
              Controlled centrally by TopGo Platform Admin and applied uniformly to all partnered merchants.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-xs text-slate-500">Global Coupon Validity</div>
                <div className="text-lg font-bold font-mono text-slate-900 mt-1">
                  {rewardSettings.globalCouponValidityDays} days
                </div>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-xs text-slate-500">Approval Workflow</div>
                <div className="text-sm font-semibold text-slate-900 mt-2">
                  Platform Review Required
                </div>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-xs text-slate-500">Max Rank Reward Tiers</div>
                <div className="text-lg font-bold font-mono text-slate-900 mt-1">
                  {rewardSettings.maxRankRewardTiers} tiers
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
