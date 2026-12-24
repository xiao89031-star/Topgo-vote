import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Gift,
  Lock,
  Plus,
  Save,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, RankRewardTier } from '../../types/topgo';
import { MediaFallback } from '../shared/MediaFallback';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';
import {
  CAMPAIGN_IMAGE_PRESETS,
  formatCurrency,
  formatDateTimeDisplay,
  toDateTimeLocal,
  toIsoDate,
} from './helpers';

interface MerchantAppCreateWizardProps {
  initialCampaign?: Campaign | null;
  onComplete: (submittedAsDraft: boolean) => void;
}

const STEP_LABELS = [
  { id: 1, title: 'Item' },
  { id: 2, title: 'Rank' },
  { id: 3, title: 'Draw' },
  { id: 4, title: 'Review' },
] as const;

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500/40 ${
      checked ? 'bg-orange-600' : 'bg-slate-300'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

export const MerchantAppCreateWizard: React.FC<MerchantAppCreateWizardProps> = ({
  initialCampaign,
  onComplete,
}) => {
  const { activeMerchant, rewardSettings, submitCampaignForReview } = useTopGo();
  const isPartnered = activeMerchant.status === 'approved' && activeMerchant.accountEnabled;
  const maxTiers = Math.min(5, rewardSettings.maxRankRewardTiers || 5);

  const today = new Date();
  const defaultStart = `${toIsoDate(new Date(today.getTime() + 86400 * 1000 * 2))}T01:00`;
  const defaultEnd = `${toIsoDate(new Date(today.getTime() + 86400 * 1000 * 16))}T23:59`;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1 – Campaign Item
  const [campaignName, setCampaignName] = useState(
    initialCampaign?.campaignItem.title || ''
  );
  const [itemName, setItemName] = useState(
    initialCampaign?.campaignItem.itemName || ''
  );
  const [originalPrice, setOriginalPrice] = useState(
    initialCampaign ? String(initialCampaign.campaignItem.retailValue) : '12'
  );
  const [imageUrl, setImageUrl] = useState(
    initialCampaign?.campaignItem.imageUrl || CAMPAIGN_IMAGE_PRESETS[0].url
  );
  const [startDate, setStartDate] = useState(
    initialCampaign?.campaignItem.startDate
      ? toDateTimeLocal(initialCampaign.campaignItem.startDate, '01:00')
      : defaultStart
  );
  const [endDate, setEndDate] = useState(
    initialCampaign?.campaignItem.endDate
      ? toDateTimeLocal(initialCampaign.campaignItem.endDate, '23:59')
      : defaultEnd
  );

  // Step 2 – Rank Rewards
  const [rankRewardsEnabled, setRankRewardsEnabled] = useState(
    initialCampaign ? initialCampaign.rankRewardsEnabled !== false && initialCampaign.rankRewards.length > 0 : true
  );
  const [tiers, setTiers] = useState<RankRewardTier[]>(() => {
    if (initialCampaign && initialCampaign.rankRewards.length > 0) {
      return initialCampaign.rankRewards.map((t) => ({
        ...t,
        rewardType: t.rewardType || (/(\d+)%/i.test(t.prizeTitle) ? 'Discount' : 'Free'),
        discountPercent:
          t.discountPercent ??
          (t.prizeTitle.match(/(\d+)%/i) ? Number(t.prizeTitle.match(/(\d+)%/i)![1]) : 100),
      }));
    }
    return [
      {
        id: 'tier_1',
        rankFrom: 1,
        rankTo: 1,
        prizeTitle: 'Free Featured Item',
        retailValue: 12,
        quantity: 1,
        rewardType: 'Free',
        discountPercent: 100,
      },
      {
        id: 'tier_2',
        rankFrom: 2,
        rankTo: 5,
        prizeTitle: '30% OFF Featured Item',
        retailValue: 12,
        quantity: 4,
        rewardType: 'Discount',
        discountPercent: 30,
      },
    ];
  });

  // Step 3 – Random Draw
  const [drawEnabled, setDrawEnabled] = useState(
    initialCampaign ? initialCampaign.randomDraw.enabled : true
  );
  const [drawRewardType, setDrawRewardType] = useState<'Free' | 'Discount'>(
    initialCampaign?.randomDraw.rewardType ||
      (initialCampaign && /(\d+)%/i.test(initialCampaign.randomDraw.prizeTitle) ? 'Discount' : 'Free')
  );
  const [drawDiscountPercent, setDrawDiscountPercent] = useState<string>(
    String(initialCampaign?.randomDraw.discountPercent ?? 30)
  );
  const [drawWinners, setDrawWinners] = useState<string>(
    String(initialCampaign?.randomDraw.winnerCount ?? 5)
  );

  // Validation for Rank Rewards
  const rankValidationError = useMemo(() => {
    if (!rankRewardsEnabled) return null;
    if (tiers.length === 0) return 'Add at least 1 reward tier or disable Rank Rewards.';
    if (tiers.length > maxTiers) return `Maximum ${maxTiers} reward tiers allowed.`;

    const sorted = [...tiers].sort((a, b) => a.rankFrom - b.rankFrom);
    if (sorted[0].rankFrom !== 1) {
      return 'First reward tier must start at Rank 1.';
    }

    for (let i = 0; i < sorted.length; i++) {
      const t = sorted[i];
      if (!Number.isFinite(t.rankFrom) || !Number.isFinite(t.rankTo) || t.rankFrom < 1) {
        return 'Ranks must be positive numbers starting at 1.';
      }
      if (t.rankFrom > t.rankTo) {
        return `Rank From (${t.rankFrom}) cannot be greater than Rank To (${t.rankTo}).`;
      }
      if (i > 0 && t.rankFrom <= sorted[i - 1].rankTo) {
        return `Rank ranges cannot overlap (Rank ${sorted[i - 1].rankFrom}–${sorted[i - 1].rankTo} overlaps with ${t.rankFrom}–${t.rankTo}).`;
      }
      if (t.rewardType === 'Discount') {
        const pct = Number(t.discountPercent);
        if (!Number.isFinite(pct) || pct < 1 || pct > 100) {
          return 'Discount value must be between 1% and 100%.';
        }
      }
    }
    return null;
  }, [rankRewardsEnabled, tiers, maxTiers]);

  const estimatedRankWinners = useMemo(() => {
    if (!rankRewardsEnabled) return 0;
    return tiers.reduce((sum, t) => sum + Math.max(0, t.rankTo - t.rankFrom + 1), 0);
  }, [rankRewardsEnabled, tiers]);

  const estimatedDrawWinners = drawEnabled ? Math.max(0, Math.floor(Number(drawWinners) || 0)) : 0;
  const totalEstimatedWinners = estimatedRankWinners + estimatedDrawWinners;

  // Lock screen for non-partnered merchants
  if (!isPartnered) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5 text-amber-700" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900">Partnered Merchants Only</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>{activeMerchant.name}</strong> is currently <strong>{activeMerchant.status}</strong>.
            Only approved and enabled partner merchants can create official TopGo campaigns.
          </p>
        </div>
        <p className="text-[11px] text-slate-500">
          Switch to an approved store in the Profile tab to test the 4-step campaign wizard.
        </p>
      </div>
    );
  }

  const addTier = () => {
    if (tiers.length >= maxTiers) return;
    const maxTo = tiers.reduce((m, t) => Math.max(m, t.rankTo), 0);
    const nextFrom = tiers.length === 0 ? 1 : maxTo + 1;
    const nextTo = nextFrom + 4;
    setTiers((prev) => [
      ...prev,
      {
        id: `tier_${Date.now()}`,
        rankFrom: nextFrom,
        rankTo: nextTo,
        prizeTitle: '20% OFF Featured Item',
        retailValue: Number(originalPrice) || 12,
        quantity: nextTo - nextFrom + 1,
        rewardType: 'Discount',
        discountPercent: 20,
      },
    ]);
  };

  const updateTier = (id: string, patch: Partial<RankRewardTier>) => {
    setTiers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...patch };
        next.quantity = Math.max(1, next.rankTo - next.rankFrom + 1);
        return next;
      })
    );
  };

  const removeTier = (id: string) => {
    setTiers((prev) => prev.filter((t) => t.id !== id));
  };

  const validateStep = (targetStep: 1 | 2 | 3): string | null => {
    if (targetStep === 1) {
      if (!campaignName.trim()) return 'Please enter a Campaign Name.';
      const price = Number(originalPrice);
      if (!Number.isFinite(price) || price <= 0) return 'Original Price must be greater than $0.';
      if (!startDate || !endDate) return 'Please select both start and end date & time.';
      if (new Date(startDate).getTime() >= new Date(endDate).getTime()) {
        return 'Start Date & Time must be before End Date & Time.';
      }
    }
    if (targetStep === 2) {
      if (rankValidationError) return rankValidationError;
    }
    if (targetStep === 3) {
      if (!rankRewardsEnabled && !drawEnabled) {
        return 'Enable at least Rank Rewards or Random Draw for your campaign.';
      }
      if (drawEnabled) {
        const w = Math.floor(Number(drawWinners) || 0);
        if (w < 1) return 'Requested Winners must be at least 1.';
        if (drawRewardType === 'Discount') {
          const pct = Number(drawDiscountPercent);
          if (!Number.isFinite(pct) || pct < 1 || pct > 100) {
            return 'Random Draw discount value must be between 1% and 100%.';
          }
        }
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step as 1 | 2 | 3);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    setStep((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4);
  };

  const handleSave = (asDraft: boolean) => {
    if (!asDraft) {
      const e1 = validateStep(1);
      const e2 = validateStep(2);
      const e3 = validateStep(3);
      if (e1 || e2 || e3) {
        setErrorMsg(e1 || e2 || e3);
        return;
      }
    }

    const priceNum = Math.max(0, Number(originalPrice) || 0);
    const drawPct = drawRewardType === 'Free' ? 100 : Math.min(100, Math.max(1, Number(drawDiscountPercent) || 30));

    const resolvedItemName = itemName.trim() || campaignName.trim() || 'Featured Item';
    const formattedTiers: RankRewardTier[] = rankRewardsEnabled
      ? [...tiers]
          .sort((a, b) => a.rankFrom - b.rankFrom)
          .map((t) => ({
            ...t,
            retailValue: priceNum,
            quantity: Math.max(1, t.rankTo - t.rankFrom + 1),
            discountPercent: t.rewardType === 'Free' ? 100 : Math.min(100, Math.max(1, Number(t.discountPercent) || 30)),
            prizeTitle:
              t.rewardType === 'Free'
                ? `Free ${resolvedItemName}`
                : `${Math.min(100, Math.max(1, Number(t.discountPercent) || 30))}% OFF ${resolvedItemName}`,
          }))
      : [];

    const res = submitCampaignForReview({
      merchantId: activeMerchant.id,
      editingCampaignId: initialCampaign?.id,
      asDraft,
      shopDetails: {
        storeName: activeMerchant.name,
        branchLocation: activeMerchant.address,
        googleMapsUrl: activeMerchant.mapsUrl,
        coordinates: activeMerchant.coordinates,
        contactPhone: activeMerchant.phone,
        openingHours: activeMerchant.openingHours,
        pickupInstructions: activeMerchant.pickupInstructions,
      },
      campaignItem: {
        title: campaignName.trim() || 'Untitled Draft Campaign',
        itemName: resolvedItemName,
        description: `Created via TopGo Merchant App by ${activeMerchant.name}.`,
        retailValue: priceNum,
        imageUrl,
        startDate,
        endDate,
      },
      rankRewardsEnabled,
      rankRewards: formattedTiers,
      randomDraw: {
        enabled: drawEnabled,
        prizeTitle:
          drawRewardType === 'Free'
            ? `Free ${resolvedItemName}`
            : `${drawPct}% OFF ${resolvedItemName}`,
        imageUrl,
        retailValue: priceNum,
        winnerCount: drawEnabled ? Math.max(1, Math.floor(Number(drawWinners) || 1)) : 0,
        minScoreToEnter: 0,
        drawExecuted: false,
        rewardType: drawRewardType,
        discountPercent: drawPct,
      },
    });

    if (res.ok) {
      setErrorMsg(null);
      onComplete(asDraft);
    } else {
      setErrorMsg(res.message);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          {initialCampaign ? 'Edit Campaign' : 'Create Campaign'}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Step {step} of 4 · Submitted campaigns require Platform Admin approval.
        </p>
      </div>

      {/* 4-Step Progress Bar */}
      <div className="grid grid-cols-4 gap-2">
        {STEP_LABELS.map((s) => {
          const active = step === s.id;
          const done = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id < step) {
                  setErrorMsg(null);
                  setStep(s.id);
                }
              }}
              className={`min-h-[44px] rounded-xl px-2 py-2 text-center border transition-colors ${
                active
                  ? 'bg-orange-50 border-orange-400 text-orange-700 font-bold'
                  : done
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-semibold'
                  : 'bg-white border-slate-200 text-slate-400 font-medium'
              }`}
            >
              <div className="text-[10px] font-mono">0{s.id}</div>
              <div className="text-xs">{s.title}</div>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* STEP 1 – Campaign Item */}
      {step === 1 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Step 1 – Campaign Item</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Campaign Name
            </label>
            <input
              type="text"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="e.g., Iced Latte & Croissant Weekend Drop"
              className="w-full min-h-[44px] px-3.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Item Image
            </label>
            <div className="aspect-[16/10] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 mb-2.5">
              <MediaFallback
                src={imageUrl}
                alt={campaignName || 'Campaign item preview'}
                className="w-full h-full object-cover"
                fallbackLabel={campaignName || 'Preview'}
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {CAMPAIGN_IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`shrink-0 w-14 h-14 rounded-xl overflow-hidden border-2 transition-colors ${
                    imageUrl === preset.url ? 'border-orange-600' : 'border-slate-200'
                  }`}
                  aria-label={`Select ${preset.label}`}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5">

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Original Price (USD)
              </label>
              <input
                type="number"
                min={0.5}
                step="0.5"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                className="w-full min-h-[44px] px-3.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Start Date &amp; Time <span className="text-rose-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
                {startDate && (
                  <div className="text-[11px] text-slate-500 mt-1">
                    {formatDateTimeDisplay(startDate)}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  End Date &amp; Time <span className="text-rose-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
                {endDate && (
                  <div className="text-[11px] text-slate-500 mt-1">
                    {formatDateTimeDisplay(endDate)}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2 – Rank Rewards */}
      {step === 2 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Step 2 – Rank Rewards</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Up to {maxTiers} non-overlapping tiers</p>
            </div>
            <ToggleSwitch
              checked={rankRewardsEnabled}
              onChange={setRankRewardsEnabled}
              label="Enable Rank Rewards"
            />
          </div>

          {rankRewardsEnabled ? (
            <>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed space-y-1">
                <div><strong className="text-slate-800">Ranking rules:</strong> Rank 1 starts from the first tier. Ranges cannot overlap.</div>
                <div><strong className="text-slate-800">Tie rule:</strong> Tied participants receive the same rank and reward; the next rank skips accordingly (e.g., 1, 2, 2, 4).</div>
              </div>

              <div className="space-y-3">
                {tiers.map((tier, idx) => {
                  const est = Math.max(0, tier.rankTo - tier.rankFrom + 1);
                  return (
                    <div
                      key={tier.id}
                      className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">Tier {idx + 1}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono tabular-nums text-slate-500">
                            {est} {est === 1 ? 'winner' : 'winners'}
                          </span>
                          {tiers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeTier(tier.id)}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center text-rose-600 hover:bg-rose-50 rounded-lg"
                              aria-label={`Remove tier ${idx + 1}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Rank From
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={tier.rankFrom}
                            onChange={(e) =>
                              updateTier(tier.id, { rankFrom: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Rank To
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={tier.rankTo}
                            onChange={(e) =>
                              updateTier(tier.id, { rankTo: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {(['Free', 'Discount'] as const).map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() =>
                              updateTier(tier.id, {
                                rewardType: type,
                                discountPercent: type === 'Free' ? 100 : tier.discountPercent && tier.discountPercent < 100 ? tier.discountPercent : 30,
                              })
                            }
                            className={`min-h-[42px] rounded-lg text-xs font-semibold border transition-colors ${
                              tier.rewardType === type
                                ? 'bg-orange-600 border-orange-600 text-white'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>

                      {tier.rewardType === 'Discount' && (
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Discount Value (1–100%)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={tier.discountPercent ?? 30}
                            onChange={(e) =>
                              updateTier(tier.id, {
                                discountPercent: Number(e.target.value),
                              })
                            }
                            className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {tiers.length < maxTiers && (
                <button
                  type="button"
                  onClick={addTier}
                  className="w-full min-h-[46px] rounded-xl border border-dashed border-orange-300 bg-orange-50/50 hover:bg-orange-50 text-orange-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Reward Tier ({tiers.length}/{maxTiers})</span>
                </button>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Estimated Rank Winners</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {estimatedRankWinners} winners
                </span>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500 py-4 text-center">
              Rank Rewards are disabled. You can still reward participants using Random Draw in Step 3.
            </p>
          )}
        </div>
      )}

      {/* STEP 3 – Random Draw */}
      {step === 3 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Step 3 – Random Draw</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Optional lucky draw for non-rank users</p>
            </div>
            <ToggleSwitch
              checked={drawEnabled}
              onChange={setDrawEnabled}
              label="Enable Random Draw"
            />
          </div>

          {drawEnabled ? (
            <>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed space-y-1">
                <div>· Rank Rewards winners are automatically excluded from Random Draw.</div>
                <div>· Each participant can win only once in the same campaign.</div>
                <div>· Actual winners cannot exceed eligible participants.</div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Reward Type
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['Free', 'Discount'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setDrawRewardType(type)}
                      className={`min-h-[46px] rounded-xl text-xs font-semibold border transition-colors ${
                        drawRewardType === type
                          ? 'bg-orange-600 border-orange-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {drawRewardType === 'Discount' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Discount Value (1–100%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={drawDiscountPercent}
                    onChange={(e) => setDrawDiscountPercent(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Requested Winners
                </label>
                <input
                  type="number"
                  min={1}
                  value={drawWinners}
                  onChange={(e) => setDrawWinners(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-500 py-4 text-center">
              Random Draw is disabled for this campaign.
            </p>
          )}
        </div>
      )}

      {/* STEP 4 – Review & Submit */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
              <MediaFallback
                src={imageUrl}
                alt={campaignName}
                className="w-full h-full object-cover"
                fallbackLabel={campaignName}
              />
            </div>
            <div className="p-4 space-y-2">
              <h2 className="text-base font-bold text-slate-900">{campaignName}</h2>
              <div className="text-xs text-slate-600">
                Original Price{' '}
                <strong className="font-mono text-slate-900">
                  {formatCurrency(Number(originalPrice) || 0)}
                </strong>
              </div>
              <div className="flex items-start gap-1.5 text-xs text-slate-500">
                <Calendar className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <CampaignPeriodText
                  startDate={startDate}
                  endDate={endDate}
                  startClassName="text-slate-700"
                  endClassName="text-slate-500"
                />
              </div>
            </div>
          </div>

          {/* Rewards Preview */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-orange-600" />
                Rank Rewards
              </span>
              <span className="font-mono tabular-nums">
                {rankRewardsEnabled ? `${estimatedRankWinners} winners` : 'Disabled'}
              </span>
            </div>
            {rankRewardsEnabled && (
              <div className="divide-y divide-slate-100">
                {[...tiers]
                  .sort((a, b) => a.rankFrom - b.rankFrom)
                  .map((t) => (
                    <div key={t.id} className="py-2 flex items-center justify-between">
                      <span className="font-mono font-medium text-slate-800">
                        Rank {t.rankFrom} – {t.rankTo}
                      </span>
                      <span className="font-semibold text-orange-700">
                        {t.rewardType === 'Free' ? 'Free' : `${t.discountPercent}% OFF`}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between font-bold text-slate-900">
              <span className="inline-flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-orange-600" />
                Random Draw
              </span>
              <span className="font-mono tabular-nums">
                {drawEnabled
                  ? `${estimatedDrawWinners} · ${drawRewardType === 'Free' ? 'Free' : `${drawDiscountPercent}% OFF`}`
                  : 'Disabled'}
              </span>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="font-semibold text-slate-700">Estimated Total Winners</span>
              <span className="text-base font-bold font-mono tabular-nums text-orange-700">
                {totalEstimatedWinners}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 flex items-start gap-2.5 text-xs text-orange-900 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
            <span>
              Submitting sends this campaign to <strong>Pending Review</strong>. Platform Admin must
              approve it before it goes live on TopGo.
            </span>
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center gap-2.5 pt-1">
        {step > 1 && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4);
            }}
            className="min-h-[48px] px-4 rounded-2xl bg-white border border-slate-200 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        )}

        {step < 4 ? (
          <button
            type="button"
            onClick={handleNext}
            className="flex-1 min-h-[48px] px-5 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <span>Next Step</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="flex-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="min-h-[48px] px-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="flex-1 min-h-[48px] px-4 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Submit</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
