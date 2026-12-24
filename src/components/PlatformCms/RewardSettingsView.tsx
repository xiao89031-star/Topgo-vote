import React, { useEffect, useState } from 'react';
import { Save, Lock, CheckCircle2 } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';

export const RewardSettingsView: React.FC = () => {
  const { rewardSettings, updateRewardSettings } = useTopGo();
  const [form, setForm] = useState(rewardSettings);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm(rewardSettings);
  }, [rewardSettings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateRewardSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const prefixPreview = form.couponCodePrefix.trim().toUpperCase() || 'TG';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Global Reward & Coupon Settings
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Platform-wide coupon validity and code prefix rules.
        </p>
      </div>

      {/* Simple Global Policy */}
      <div className="px-4 py-3 bg-orange-50/60 border border-orange-200 rounded-xl flex items-center gap-2.5 text-xs text-slate-700">
        <Lock className="w-4 h-4 text-orange-600 shrink-0" />
        <span>
          <strong className="text-slate-900">Global Policy:</strong> Enforced across all merchants
          with no overrides. Coupons expire immediately at their end time.
        </span>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100"
      >
        {/* Coupon Policy */}
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">Coupon Policy</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-700 whitespace-nowrap shrink-0">
              <Lock className="w-3.5 h-3.5" />
              <span>Merchant Override Disabled</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-orange-700 mb-1.5">
                Global Coupon Validity (Days)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={form.globalCouponValidityDays}
                onChange={(e) =>
                  setForm({ ...form, globalCouponValidityDays: Number(e.target.value) })
                }
                className="w-full h-[38px] px-3 text-sm font-mono tabular-nums bg-orange-50/40 border border-orange-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <p className="text-[11px] text-slate-500 mt-1.5">
                Applies to all Rank Reward & Random Draw coupons.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Coupon Code Prefix
              </label>
              <input
                type="text"
                maxLength={4}
                value={form.couponCodePrefix}
                onChange={(e) =>
                  setForm({ ...form, couponCodePrefix: e.target.value.toUpperCase() })
                }
                className="w-full h-[38px] px-3 text-sm font-mono uppercase bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
              <p className="text-[11px] text-slate-500 mt-1.5">
                Example:{' '}
                <span className="font-mono font-medium text-slate-700">
                  {prefixPreview}-KC8421
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Save Footer */}
        <div className="px-6 py-4 bg-slate-50/50 flex items-center justify-between gap-4 rounded-b-xl">
          <div className="text-xs min-h-[20px]">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Reward policy saved.</span>
              </span>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Reward Policy</span>
          </button>
        </div>
      </form>
    </div>
  );
};
