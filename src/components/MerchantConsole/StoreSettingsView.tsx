import React, { useState, useEffect, useRef } from 'react';
import { Save, CheckCircle2, Upload, MapPin, Store } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { StatusLabel } from '../shared/StatusLabel';

const LOGO_PRESETS = [
  './src/assets/images/reward_iced_latte_croissant_1797576852994.jpg',
  './src/assets/images/reward_espresso_drink_1797576853672.jpg',
  './src/assets/images/reward_matcha_latte_1797576856465.jpg',
  './src/assets/images/reward_botanical_serum_1797576856564.jpg',
];

export const StoreSettingsView: React.FC = () => {
  const { activeMerchant, updateMerchantProfile } = useTopGo();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    avatarUrl: activeMerchant.avatarUrl,
    name: activeMerchant.name,
    ownerName: activeMerchant.ownerName,
    phone: activeMerchant.phone,
    address: activeMerchant.address,
    mapsUrl: activeMerchant.mapsUrl,
    openingHours: activeMerchant.openingHours,
    pickupInstructions: activeMerchant.pickupInstructions,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm({
      avatarUrl: activeMerchant.avatarUrl,
      name: activeMerchant.name,
      ownerName: activeMerchant.ownerName,
      phone: activeMerchant.phone,
      address: activeMerchant.address,
      mapsUrl: activeMerchant.mapsUrl,
      openingHours: activeMerchant.openingHours,
      pickupInstructions: activeMerchant.pickupInstructions,
    });
  }, [activeMerchant]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, avatarUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateMerchantProfile(activeMerchant.id, form);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Shop Profile</h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage your shop logo, contact details, and map location. These details are automatically linked to every campaign you create.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {/* Shop Logo */}
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Shop Identity</h2>
            <StatusLabel status={activeMerchant.status} />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-20 h-20 rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
              {form.avatarUrl ? (
                <img src={form.avatarUrl} alt={form.name} className="w-full h-full object-cover" />
              ) : (
                <Store className="w-8 h-8 text-slate-400" />
              )}
            </div>
            <div className="space-y-2.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Logo</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <span className="text-xs text-slate-400">or choose preset:</span>
              </div>
              <div className="flex items-center gap-2">
                {LOGO_PRESETS.map((url) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, avatarUrl: url }))}
                    className={`w-10 h-10 rounded-lg overflow-hidden border-2 transition-colors ${
                      form.avatarUrl === url ? 'border-orange-600' : 'border-slate-200'
                    }`}
                  >
                    <img src={url} alt="Preset logo" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Store Details */}
        <div className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Contact & Location</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Shop Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Owner Name</label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Phone Number</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Business Registration #
              </label>
              <input
                type="text"
                readOnly
                value={activeMerchant.registrationNumber}
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 text-slate-500 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Shop Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>Map Location URL</span>
              </label>
              <input
                type="url"
                value={form.mapsUrl}
                onChange={(e) => setForm({ ...form, mapsUrl: e.target.value })}
                placeholder="https://maps.google.com/..."
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Opening Hours</label>
              <input
                type="text"
                value={form.openingHours}
                onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Default Pickup Instructions
            </label>
            <textarea
              rows={2}
              value={form.pickupInstructions}
              onChange={(e) => setForm({ ...form, pickupInstructions: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
            />
          </div>
        </div>

        <div className="px-6 py-4 flex items-center justify-between">
          <div className="text-xs">
            {saved && (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                Shop profile saved.
              </span>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Shop Profile</span>
          </button>
        </div>
      </form>
    </div>
  );
};
