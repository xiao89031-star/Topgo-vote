import React, { useState } from 'react';
import { CheckCircle2, Globe, Save } from 'lucide-react';
import { ScoreSettingsView } from './ScoreSettingsView';

export const CmsSettingsView: React.FC = () => {
  const [marketplaceName, setMarketplaceName] = useState('TopGo Cambodia');
  const [country] = useState('Cambodia');
  const [primaryCurrency, setPrimaryCurrency] = useState('USD');
  const [secondaryCurrency, setSecondaryCurrency] = useState('KHR');
  const [exchangeRate, setExchangeRate] = useState('4080');
  const [timezone, setTimezone] = useState('Asia/Phnom_Penh (GMT+7)');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveRegion = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-5 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure Cambodia marketplace localization and platform-wide scoring policies.
          </p>
        </div>

        <form
          onSubmit={handleSaveRegion}
          className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100"
        >
          <div className="px-6 py-4 flex items-center gap-2.5">
            <Globe className="w-4 h-4 text-orange-600" />
            <h2 className="text-base font-semibold text-slate-900">Cambodia Marketplace Settings</h2>
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1.5">Marketplace Name</label>
              <input
                type="text"
                value={marketplaceName}
                onChange={(e) => setMarketplaceName(e.target.value)}
                className="w-full h-[38px] px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1.5">Operating Country</label>
              <input
                type="text"
                value={country}
                disabled
                className="w-full h-[38px] px-3 text-sm bg-slate-50 text-slate-600 border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1.5">Primary Currency</label>
              <select
                value={primaryCurrency}
                onChange={(e) => setPrimaryCurrency(e.target.value)}
                className="w-full h-[38px] px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              >
                <option value="USD">USD ($) — US Dollar</option>
                <option value="KHR">KHR (៛) — Cambodian Riel</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1.5">Secondary Display Currency</label>
              <select
                value={secondaryCurrency}
                onChange={(e) => setSecondaryCurrency(e.target.value)}
                className="w-full h-[38px] px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              >
                <option value="KHR">KHR (៛) — Cambodian Riel</option>
                <option value="USD">USD ($) — US Dollar</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1.5">
                Display Exchange Rate (KHR per $1 USD)
              </label>
              <input
                type="number"
                min={1}
                value={exchangeRate}
                onChange={(e) => setExchangeRate(e.target.value)}
                className="w-full h-[38px] px-3 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1.5">Timezone</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full h-[38px] px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              >
                <option value="Asia/Phnom_Penh (GMT+7)">Asia/Phnom_Penh (GMT+7)</option>
                <option value="UTC (GMT+0)">UTC (GMT+0)</option>
              </select>
            </div>
          </div>

          <div className="px-6 py-4 bg-slate-50/50 flex items-center justify-between gap-4 rounded-b-xl">
            <div className="text-xs min-h-[20px]">
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Marketplace settings saved.</span>
                </span>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Marketplace Settings</span>
            </button>
          </div>
        </form>
      </div>

      <div className="pt-6 border-t border-slate-200">
        <ScoreSettingsView />
      </div>
    </div>
  );
};
