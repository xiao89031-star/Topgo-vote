import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Upload,
  Lock,
  AlertCircle,
  Trophy,
  Dice5,
  Send,
  Save,
  Store,
  Info,
  ImageIcon,
  RefreshCw,
  ZoomIn,
  X,
  Gift,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, CampaignActivityType, RankRewardTier } from '../../types/topgo';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';
import {
  CAMPAIGN_IMAGE_PRESETS,
  formatCurrency,
  formatDateTimeDisplay,
  toDateTimeLocal,
  toIsoDate,
} from '../MerchantApp/helpers';

interface MerchantWebCreateWizardProps {
  initialCampaign?: Campaign | null;
  onComplete: (asDraft: boolean) => void;
  onGoShopProfile: () => void;
}

type WizardStep = 1 | 2 | 3 | 4;

interface TierDraft {
  id: string;
  rankFrom: number;
  rankTo: number;
  rewardType: 'Free' | 'Discount';
  discountPercent: number;
}

const RANK_STEPS: { id: WizardStep; displayNum: number; title: string; subtitle: string }[] = [
  { id: 1, displayNum: 1, title: 'Campaign Item', subtitle: 'Type, offer & schedule' },
  { id: 2, displayNum: 2, title: 'Rank Rewards', subtitle: 'Up to 5 tiers' },
  { id: 3, displayNum: 3, title: 'Random Draw', subtitle: 'Bonus winners' },
  { id: 4, displayNum: 4, title: 'Review & Submit', subtitle: 'Confirm & send' },
];

const POINTS_STEPS: { id: WizardStep; displayNum: number; title: string; subtitle: string }[] = [
  { id: 1, displayNum: 1, title: 'Campaign Item', subtitle: 'Type, offer & schedule' },
  { id: 2, displayNum: 2, title: 'Points Redemption', subtitle: 'Points & stock quota' },
  { id: 4, displayNum: 3, title: 'Review & Submit', subtitle: 'Confirm & send' },
];

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MIN_IMAGE_DIMENSION = 400;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png']);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png)$/i;

interface UploadedImageMeta {
  name: string;
  size: number;
  width: number;
  height: number;
  objectUrl: string;
}

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const MerchantWebCreateWizard: React.FC<MerchantWebCreateWizardProps> = ({
  initialCampaign,
  onComplete,
  onGoShopProfile,
}) => {
  const { activeMerchant, rewardSettings, submitCampaignForReview } = useTopGo();
  const isApproved = activeMerchant.status === 'approved' && activeMerchant.accountEnabled;
  const maxTiers = rewardSettings.maxRankRewardTiers || 5;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const today = new Date();
  const defaultStart = `${toIsoDate(today)}T01:00`;
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 14);
  const defaultEnd = `${toIsoDate(nextWeek)}T23:59`;

  const [step, setStep] = useState<WizardStep>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activityType, setActivityType] = useState<CampaignActivityType>(
    initialCampaign?.activityType === 'points_redemption' ? 'points_redemption' : 'rank'
  );
  const isPointsCampaign = activityType === 'points_redemption';
  const activeSteps = isPointsCampaign ? POINTS_STEPS : RANK_STEPS;

  // Step 1: Campaign Item (zero Shop Detail inputs — auto-loaded from Shop Profile)
  const [title, setTitle] = useState(initialCampaign?.campaignItem.title || '');
  const [itemName, setItemName] = useState(initialCampaign?.campaignItem.itemName || '');
  const [description, setDescription] = useState(initialCampaign?.campaignItem.description || '');
  const [retailValue, setRetailValue] = useState<string>(
    initialCampaign ? String(initialCampaign.campaignItem.retailValue) : '15'
  );
  const [imageUrl, setImageUrl] = useState(
    initialCampaign?.campaignItem.imageUrl || CAMPAIGN_IMAGE_PRESETS[0].url
  );
  const [uploadedImage, setUploadedImage] = useState<UploadedImageMeta | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [showImageLightbox, setShowImageLightbox] = useState(false);
  const activeObjectUrlRef = useRef<string | null>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (activeObjectUrlRef.current && !submittedRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!showImageLightbox) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setShowImageLightbox(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showImageLightbox]);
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

  // Step 2: Rank Rewards
  const [rankRewardsEnabled, setRankRewardsEnabled] = useState(
    initialCampaign ? initialCampaign.rankRewardsEnabled !== false : true
  );
  const [tiers, setTiers] = useState<TierDraft[]>(() => {
    if (initialCampaign?.rankRewards?.length) {
      return initialCampaign.rankRewards.map((t, idx) => {
        const pctMatch = t.prizeTitle.match(/(\d+)\s*%/i);
        const type: 'Free' | 'Discount' = t.rewardType || (pctMatch ? 'Discount' : 'Free');
        return {
          id: t.id || `tier_${idx}`,
          rankFrom: t.rankFrom,
          rankTo: t.rankTo,
          rewardType: type,
          discountPercent: t.discountPercent ?? (pctMatch ? Number(pctMatch[1]) : 30),
        };
      });
    }
    return [
      { id: 't_1', rankFrom: 1, rankTo: 1, rewardType: 'Free', discountPercent: 100 },
      { id: 't_2', rankFrom: 2, rankTo: 5, rewardType: 'Discount', discountPercent: 30 },
    ];
  });

  // Step 3: Random Draw
  const [drawEnabled, setDrawEnabled] = useState(initialCampaign?.randomDraw.enabled ?? true);
  const [drawRewardType, setDrawRewardType] = useState<'Free' | 'Discount'>(
    initialCampaign?.randomDraw.rewardType || 'Free'
  );
  const [drawDiscountPercent, setDrawDiscountPercent] = useState<string>(
    String(initialCampaign?.randomDraw.discountPercent ?? 30)
  );
  const [drawWinnerCount, setDrawWinnerCount] = useState<string>(
    String(initialCampaign?.randomDraw.winnerCount ?? 10)
  );

  // Points Redemption config (when activityType === 'points_redemption')
  const [prRewardItemName, setPrRewardItemName] = useState(
    initialCampaign?.pointsRedemption?.rewardItemName || initialCampaign?.campaignItem.itemName || ''
  );
  const [prRequiredPoints, setPrRequiredPoints] = useState<string>(
    String(initialCampaign?.pointsRedemption?.requiredPoints ?? 250)
  );
  const [prAvailableQty, setPrAvailableQty] = useState<string>(
    String(initialCampaign?.pointsRedemption?.availableQuantity ?? 50)
  );
  const [prValidityDays, setPrValidityDays] = useState<string>(
    String(initialCampaign?.pointsRedemption?.couponValidityDays ?? 14)
  );
  const [prCouponNotes, setPrCouponNotes] = useState(
    initialCampaign?.pointsRedemption?.couponNotes ||
      'Single-use QR coupon valid at the participating store. Cannot be combined with other in-store promotions.'
  );

  const revokeActiveObjectUrl = () => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input so selecting the same file again still triggers onChange
    e.target.value = '';
    if (!file) return;

    const mimeLower = file.type.toLowerCase();
    const isAllowedMime = mimeLower ? ALLOWED_MIME_TYPES.has(mimeLower) : ALLOWED_EXTENSIONS.test(file.name);
    const isAllowedExt = ALLOWED_EXTENSIONS.test(file.name);

    if (!isAllowedMime || !isAllowedExt) {
      setImageError('Unsupported file format. Please upload JPG or PNG.');
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('File size exceeds 5 MB. Please upload a smaller image.');
      return;
    }

    const candidateUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;

      if (width < MIN_IMAGE_DIMENSION || height < MIN_IMAGE_DIMENSION) {
        URL.revokeObjectURL(candidateUrl);
        setImageError('Image dimensions are too small. Minimum size is 400 × 400 px.');
        return;
      }

      revokeActiveObjectUrl();
      activeObjectUrlRef.current = candidateUrl;
      setImageError(null);
      setUploadedImage({
        name: file.name,
        size: file.size,
        width,
        height,
        objectUrl: candidateUrl,
      });
      setImageUrl(candidateUrl);
    };

    img.onerror = () => {
      URL.revokeObjectURL(candidateUrl);
      setImageError('Unable to read this image. Please upload a valid JPG or PNG file.');
    };

    img.src = candidateUrl;
  };

  const handleRemoveImage = () => {
    revokeActiveObjectUrl();
    setUploadedImage(null);
    setImageUrl('');
    setImageError(null);
    setShowImageLightbox(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSelectPreset = (presetUrl: string) => {
    revokeActiveObjectUrl();
    setUploadedImage(null);
    setImageUrl(presetUrl);
    setImageError(null);
  };

  const rankValidationError = useMemo(() => {
    if (!rankRewardsEnabled) return null;
    if (tiers.length === 0) return 'Add at least 1 rank reward tier or disable Rank Rewards.';
    if (tiers.length > maxTiers) return `Maximum ${maxTiers} reward tiers allowed.`;

    const sorted = [...tiers].sort((a, b) => a.rankFrom - b.rankFrom);
    if (sorted[0].rankFrom !== 1) {
      return 'The first reward tier must start at Rank 1.';
    }

    for (let i = 0; i < sorted.length; i++) {
      const t = sorted[i];
      if (!Number.isInteger(t.rankFrom) || !Number.isInteger(t.rankTo) || t.rankFrom < 1) {
        return 'Rank ranges must be positive whole numbers.';
      }
      if (t.rankFrom > t.rankTo) {
        return `Rank From (${t.rankFrom}) cannot be greater than Rank To (${t.rankTo}).`;
      }
      if (t.rewardType === 'Discount' && (t.discountPercent < 1 || t.discountPercent > 100 || Number.isNaN(t.discountPercent))) {
        return `Tier Rank ${t.rankFrom}–${t.rankTo}: Discount must be between 1% and 100%.`;
      }
      if (i > 0 && sorted[i].rankFrom <= sorted[i - 1].rankTo) {
        return `Rank range ${sorted[i].rankFrom}–${sorted[i].rankTo} overlaps with ${sorted[i - 1].rankFrom}–${sorted[i - 1].rankTo}.`;
      }
    }
    return null;
  }, [rankRewardsEnabled, tiers, maxTiers]);

  const estimatedRankWinners = useMemo(() => {
    if (!rankRewardsEnabled) return 0;
    return tiers.reduce((sum, t) => sum + Math.max(0, t.rankTo - t.rankFrom + 1), 0);
  }, [rankRewardsEnabled, tiers]);

  const estimatedDrawWinners = useMemo(() => {
    if (!drawEnabled) return 0;
    const n = Number(drawWinnerCount);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }, [drawEnabled, drawWinnerCount]);

  const validateStep = (targetStep: WizardStep): string | null => {
    if (targetStep === 1) {
      if (!title.trim()) return 'Please enter a Campaign Name.';
      const price = Number(retailValue);
      if (!Number.isFinite(price) || price <= 0) return 'Original Price must be greater than $0.';
      if (!startDate || !endDate) return 'Please choose campaign start and end date & time.';
      if (new Date(startDate).getTime() >= new Date(endDate).getTime()) {
        return 'Start Date & Time must be before End Date & Time.';
      }
      if (!imageUrl) return 'Please upload a campaign image or select a preset photo.';
    }
    if (targetStep === 2) {
      if (isPointsCampaign) {
        const pts = Number(prRequiredPoints);
        if (!Number.isInteger(pts) || pts < 1) {
          return 'Required Platform Points must be at least 1 pt.';
        }
        const qty = Number(prAvailableQty);
        if (!Number.isInteger(qty) || qty < 1) {
          return 'Available Quantity must be at least 1.';
        }
        const days = Number(prValidityDays);
        if (!Number.isInteger(days) || days < 1) {
          return 'Coupon Validity must be at least 1 day.';
        }
        return null;
      }
      return rankValidationError;
    }
    if (targetStep === 3 && !isPointsCampaign && drawEnabled) {
      const winners = Number(drawWinnerCount);
      if (!Number.isInteger(winners) || winners < 1) {
        return 'Requested Winners must be at least 1.';
      }
      if (drawRewardType === 'Discount') {
        const pct = Number(drawDiscountPercent);
        if (!Number.isFinite(pct) || pct < 1 || pct > 100) {
          return 'Discount Value must be between 1% and 100%.';
        }
      }
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    if (isPointsCampaign) {
      if (step === 1) setStep(2);
      else if (step === 2) setStep(4);
    } else if (step < 4) {
      setStep((step + 1) as WizardStep);
    }
  };

  const handleAddTier = () => {
    if (tiers.length >= maxTiers) return;
    const maxTo = tiers.reduce((m, t) => Math.max(m, t.rankTo), 0);
    const nextFrom = maxTo + 1;
    setTiers([
      ...tiers,
      {
        id: `t_${Date.now()}`,
        rankFrom: nextFrom,
        rankTo: nextFrom + 2,
        rewardType: 'Discount',
        discountPercent: 50,
      },
    ]);
  };

  const handleUpdateTier = (id: string, patch: Partial<TierDraft>) => {
    setTiers((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleRemoveTier = (id: string) => {
    setTiers((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSave = (asDraft: boolean) => {
    if (!isApproved) {
      setErrorMsg('Only approved and enabled merchant accounts can submit campaigns.');
      return;
    }
    if (!asDraft) {
      const stepsToValidate: WizardStep[] = isPointsCampaign ? [1, 2] : [1, 2, 3];
      for (const s of stepsToValidate) {
        const err = validateStep(s);
        if (err) {
          setStep(s);
          setErrorMsg(err);
          return;
        }
      }
    } else if (!title.trim()) {
      setStep(1);
      setErrorMsg('Please enter at least a Campaign Name before saving a draft.');
      return;
    }

    const priceNum = Number(retailValue) || 0;
    const sortedTiers = [...tiers].sort((a, b) => a.rankFrom - b.rankFrom);
    const resolvedItemName = itemName.trim() || title.trim() || 'Campaign Item';
    const builtRankRewards: RankRewardTier[] = rankRewardsEnabled
      ? sortedTiers.map((t) => ({
          id: t.id,
          rankFrom: t.rankFrom,
          rankTo: t.rankTo,
          rewardType: t.rewardType,
          discountPercent: t.rewardType === 'Discount' ? Math.round(t.discountPercent) : 100,
          quantity: Math.max(0, t.rankTo - t.rankFrom + 1),
          retailValue: priceNum,
          prizeTitle:
            t.rewardType === 'Free'
              ? `Free ${resolvedItemName}`
              : `${Math.round(t.discountPercent)}% OFF ${resolvedItemName}`,
        }))
      : [];

    const drawPct = drawRewardType === 'Discount' ? Math.round(Number(drawDiscountPercent) || 30) : 100;
    const drawTitle =
      drawRewardType === 'Free'
        ? `Free ${resolvedItemName}`
        : `${drawPct}% OFF ${resolvedItemName}`;

    const result = submitCampaignForReview({
      merchantId: activeMerchant.id,
      activityType,
      editingCampaignId: initialCampaign?.id,
      asDraft,
      // Auto-loaded silently from existing Shop Profile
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
        title: title.trim() || 'Untitled Campaign',
        itemName: isPointsCampaign ? prRewardItemName.trim() || resolvedItemName : resolvedItemName,
        description:
          description.trim() ||
          (isPointsCampaign
            ? `Redeem platform points directly for ${prRewardItemName.trim() || resolvedItemName} at ${activeMerchant.name}.`
            : `Participate and earn your chance to win ${resolvedItemName} at ${activeMerchant.name}.`),
        retailValue: priceNum,
        imageUrl: imageUrl || CAMPAIGN_IMAGE_PRESETS[0].url,
        startDate: startDate || defaultStart,
        endDate: endDate || defaultEnd,
      },
      rankRewardsEnabled: isPointsCampaign ? false : rankRewardsEnabled,
      rankRewards: isPointsCampaign ? [] : builtRankRewards,
      randomDraw: {
        enabled: isPointsCampaign ? false : drawEnabled,
        prizeTitle: isPointsCampaign ? '' : drawTitle,
        imageUrl: imageUrl || CAMPAIGN_IMAGE_PRESETS[0].url,
        retailValue: isPointsCampaign ? 0 : priceNum,
        winnerCount:
          !isPointsCampaign && drawEnabled
            ? Math.max(1, Math.floor(Number(drawWinnerCount) || 1))
            : 0,
        minScoreToEnter: isPointsCampaign ? 0 : 10,
        drawExecuted: false,
        rewardType: drawRewardType,
        discountPercent: drawPct,
      },
      pointsRedemption: isPointsCampaign
        ? {
            rewardItemName: prRewardItemName.trim() || resolvedItemName,
            requiredPoints: Math.max(1, Math.floor(Number(prRequiredPoints) || 1)),
            originalPrice: priceNum,
            availableQuantity: Math.max(1, Math.floor(Number(prAvailableQty) || 1)),
            totalRedeemed: initialCampaign?.pointsRedemption?.totalRedeemed ?? 0,
            couponValidityDays: Math.max(1, Math.floor(Number(prValidityDays) || 14)),
            couponNotes: prCouponNotes.trim(),
            couponSummary: initialCampaign?.pointsRedemption?.couponSummary ?? {
              issued: 0,
              available: 0,
              redeemed: 0,
              expired: 0,
              revoked: 0,
            },
            redemptionRecords: initialCampaign?.pointsRedemption?.redemptionRecords ?? [],
          }
        : undefined,
    });

    if (!result.ok) {
      setErrorMsg(result.message);
      return;
    }

    submittedRef.current = true;
    onComplete(asDraft);
  };

  if (!isApproved) {
    return (
      <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Campaign Creation Locked</h2>
        <p className="text-sm text-slate-600">
          Your merchant account ({activeMerchant.name}) is currently{' '}
          <span className="font-semibold capitalize">{activeMerchant.status}</span>. Only approved and
          enabled merchants can create and submit campaigns for Platform Admin review.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {initialCampaign ? 'Edit Campaign' : 'Create Campaign'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Shop details are automatically linked from your Shop Profile. Submitted campaigns go to Platform Admin for approval.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleSave(true)}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save Draft</span>
        </button>
      </div>

      {/* Stepper */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className={`grid grid-cols-1 gap-3 ${isPointsCampaign ? 'sm:grid-cols-3' : 'sm:grid-cols-4'}`}>
          {activeSteps.map((s) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) {
                    setErrorMsg(null);
                    setStep(s.id);
                  } else if (s.id > step) {
                    const err = validateStep(step);
                    const nextAllowed = isPointsCampaign
                      ? (step === 1 && s.id === 2) || (step === 2 && s.id === 4)
                      : s.id === step + 1;
                    if (!err && nextAllowed) {
                      setErrorMsg(null);
                      setStep(s.id);
                    }
                  }
                }}
                className={`flex items-center gap-3 p-2.5 rounded-lg text-left transition-colors ${
                  active
                    ? 'bg-orange-50 border border-orange-200'
                    : done
                    ? 'bg-emerald-50/50 border border-emerald-200/70 hover:bg-emerald-50'
                    : 'bg-slate-50 border border-transparent'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold font-mono shrink-0 ${
                    done
                      ? 'bg-emerald-600 text-white'
                      : active
                      ? 'bg-orange-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : s.displayNum}
                </div>
                <div className="min-w-0">
                  <div className={`text-xs font-semibold truncate ${active ? 'text-orange-700' : 'text-slate-900'}`}>
                    {s.title}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{s.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Alert */}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step Content Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        {/* STEP 1: Campaign Item */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Step 1 – Campaign Item</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose your activity type, then define the featured item, pricing, image, and active schedule.
              </p>
            </div>

            {/* Activity Type Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                Activity Type <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setActivityType('rank')}
                  className={`p-3.5 rounded-xl border text-left transition-colors flex items-start gap-3 ${
                    !isPointsCampaign
                      ? 'bg-orange-50/70 border-orange-300 ring-1 ring-orange-200'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      !isPointsCampaign ? 'bg-orange-100 text-orange-600' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Trophy className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">Rank Campaign</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Leaderboard competition with Rank Rewards tiers and optional Random Draw.
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setActivityType('points_redemption')}
                  className={`p-3.5 rounded-xl border text-left transition-colors flex items-start gap-3 ${
                    isPointsCampaign
                      ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-200'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isPointsCampaign ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Gift className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">Points Redemption Campaign</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Customers exchange platform points directly for a fixed-quantity voucher.
                    </div>
                  </div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Campaign Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Signature Iced Latte Challenge"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Original Price (USD) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-400">$</span>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={retailValue}
                    onChange={(e) => setRetailValue(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
                  />
                </div>
              </div>
              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Start Date &amp; Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
                  />
                  {startDate && (
                    <div className="text-[11px] text-slate-500 mt-1">
                      {formatDateTimeDisplay(startDate)}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    End Date &amp; Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
                  />
                  {endDate && (
                    <div className="text-[11px] text-slate-500 mt-1">
                      {formatDateTimeDisplay(endDate)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Image Picker */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Item Image <span className="text-rose-500">*</span>
                  </label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    JPG or PNG only · Max 5 MB · Recommended 1200 × 1200 px (1:1) · Min 400 × 400 px
                  </p>
                </div>
                {imageUrl && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Replace Image</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Image</span>
                    </button>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>

              {imageError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 px-3.5 py-2.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{imageError}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                {/* Main Preview Area or Empty Upload State */}
                {imageUrl ? (
                  <div className="w-full sm:w-48 shrink-0 space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowImageLightbox(true)}
                      aria-label="View larger image preview"
                      className="group relative block w-full aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                    >
                      <img
                        src={imageUrl}
                        alt="Campaign item preview"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/30 transition-colors flex items-center justify-center">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-[11px] font-medium">
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </span>
                      </span>
                    </button>

                    {uploadedImage ? (
                      <div className="px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] space-y-0.5">
                        <div className="font-medium text-slate-800 truncate" title={uploadedImage.name}>
                          {uploadedImage.name}
                        </div>
                        <div className="text-slate-500 font-mono tabular-nums">
                          {formatFileSize(uploadedImage.size)} · {uploadedImage.width} × {uploadedImage.height} px
                        </div>
                      </div>
                    ) : (
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 truncate">
                        Preset:{' '}
                        <span className="font-medium text-slate-800">
                          {CAMPAIGN_IMAGE_PRESETS.find((p) => p.url === imageUrl)?.label || 'Selected Image'}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full sm:w-48 aspect-square shrink-0 rounded-xl border-2 border-dashed border-slate-300 hover:border-orange-400 hover:bg-orange-50/40 bg-slate-50/70 transition-colors flex flex-col items-center justify-center gap-2 p-4 text-center"
                  >
                    <span className="w-10 h-10 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                      <ImageIcon className="w-5 h-5" />
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Image</span>
                    </span>
                    <span className="text-[11px] text-slate-500 leading-tight">
                      JPG or PNG · Max 5 MB
                    </span>
                  </button>
                )}

                {/* Preset Image Gallery */}
                <div className="flex-1 w-full">
                  <div className="text-[11px] text-slate-500 mb-2">Or select a preset photo:</div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {CAMPAIGN_IMAGE_PRESETS.map((preset) => {
                      const selected = !uploadedImage && imageUrl === preset.url;
                      return (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => handleSelectPreset(preset.url)}
                          className={`group relative rounded-lg overflow-hidden border-2 transition-colors ${
                            selected
                              ? 'border-orange-600 ring-2 ring-orange-500/20'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <img src={preset.url} alt={preset.label} className="w-full h-14 object-cover" />
                          {selected && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-sm">
                              <Check className="w-2.5 h-2.5" strokeWidth={3} />
                            </span>
                          )}
                          <div className="text-[10px] font-medium text-slate-700 truncate px-1 py-0.5 bg-white">
                            {preset.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Points Redemption Configuration */}
        {step === 2 && isPointsCampaign && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Step 2 – Points Redemption Configuration
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set how many platform points customers need to exchange for this reward voucher and how many vouchers are available.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Reward Item Name
                </label>
                <input
                  type="text"
                  value={prRewardItemName}
                  onChange={(e) => setPrRewardItemName(e.target.value)}
                  placeholder={title.trim() || 'e.g., Double-Shot Single-Origin Espresso Flight'}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Required Platform Points (pts) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  step={10}
                  value={prRequiredPoints}
                  onChange={(e) => setPrRequiredPoints(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Available Quantity <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={prAvailableQty}
                  onChange={(e) => setPrAvailableQty(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Coupon Validity (days) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={prValidityDays}
                  onChange={(e) => setPrValidityDays(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Original Retail Price (USD)
                </label>
                <div className="px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-700">
                  {formatCurrency(Number(retailValue) || 0)}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Coupon Information / Redemption Terms
                </label>
                <textarea
                  rows={3}
                  value={prCouponNotes}
                  onChange={(e) => setPrCouponNotes(e.target.value)}
                  placeholder="Describe redemption conditions or validity rules..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900">
              Rank Rewards and Random Draw do not apply to Points Redemption campaigns. Users will redeem directly using platform points until stock runs out or the campaign ends.
            </div>
          </div>
        )}

        {/* STEP 2: Rank Rewards */}
        {step === 2 && !isPointsCampaign && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Step 2 – Rank Rewards</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Reward top-ranked participants. Maximum {maxTiers} non-overlapping tiers starting from Rank 1.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={rankRewardsEnabled}
                onClick={() => setRankRewardsEnabled(!rankRewardsEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  rankRewardsEnabled ? 'bg-orange-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    rankRewardsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {!rankRewardsEnabled ? (
              <div className="py-10 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                Rank Rewards are disabled for this campaign. All participants will be eligible for Random Draw if enabled.
              </div>
            ) : (
              <>
                <div className="bg-sky-50/70 border border-sky-200 rounded-lg px-3.5 py-2.5 text-xs text-sky-900 flex items-start gap-2">
                  <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Tie-Rank Rule:</strong> Participants tied on the same points receive the exact same rank and reward. The next rank skips accordingly (e.g., Rank 1, 2, 2, 4).
                  </span>
                </div>

                <div className="space-y-3">
                  {tiers.map((tier, idx) => {
                    const qty = Math.max(0, tier.rankTo - tier.rankFrom + 1);
                    return (
                      <div
                        key={tier.id}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-700">
                            Tier {idx + 1}
                          </span>
                          {tiers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveTier(tier.id)}
                              className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-medium"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Rank From
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={tier.rankFrom}
                              onChange={(e) =>
                                handleUpdateTier(tier.id, { rankFrom: Math.max(1, Number(e.target.value)) })
                              }
                              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Rank To
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={tier.rankTo}
                              onChange={(e) =>
                                handleUpdateTier(tier.id, { rankTo: Math.max(1, Number(e.target.value)) })
                              }
                              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Reward Type
                            </label>
                            <select
                              value={tier.rewardType}
                              onChange={(e) =>
                                handleUpdateTier(tier.id, {
                                  rewardType: e.target.value as 'Free' | 'Discount',
                                  discountPercent: e.target.value === 'Free' ? 100 : tier.discountPercent === 100 ? 30 : tier.discountPercent,
                                })
                              }
                              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                            >
                              <option value="Free">Free</option>
                              <option value="Discount">Discount</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              {tier.rewardType === 'Discount' ? 'Discount (%)' : 'Reward Value'}
                            </label>
                            {tier.rewardType === 'Discount' ? (
                              <div className="relative">
                                <input
                                  type="number"
                                  min="1"
                                  max="100"
                                  value={tier.discountPercent}
                                  onChange={(e) =>
                                    handleUpdateTier(tier.id, {
                                      discountPercent: Math.min(100, Math.max(1, Number(e.target.value))),
                                    })
                                  }
                                  className="w-full pl-3 pr-7 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                                  %
                                </span>
                              </div>
                            ) : (
                              <div className="px-3 py-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg">
                                100% Free
                              </div>
                            )}
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Est. Winners
                            </label>
                            <div className="px-3 py-2 text-sm font-mono font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg">
                              {qty}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleAddTier}
                    disabled={tiers.length >= maxTiers}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 disabled:bg-slate-100 disabled:text-slate-400 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Tier ({tiers.length}/{maxTiers})</span>
                  </button>

                  <div className="text-sm text-slate-600">
                    Total Estimated Rank Winners:{' '}
                    <span className="font-bold font-mono tabular-nums text-slate-900">
                      {estimatedRankWinners}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* STEP 3: Random Draw */}
        {step === 3 && !isPointsCampaign && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                  <Dice5 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Step 3 – Random Draw</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Optionally award extra winners selected randomly from non-rank-winning participants.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={drawEnabled}
                onClick={() => setDrawEnabled(!drawEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  drawEnabled ? 'bg-orange-600' : 'bg-slate-200'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    drawEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {!drawEnabled ? (
              <div className="py-10 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                Random Draw is disabled and will be excluded from this campaign.
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Reward Type
                    </label>
                    <select
                      value={drawRewardType}
                      onChange={(e) => setDrawRewardType(e.target.value as 'Free' | 'Discount')}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
                    >
                      <option value="Free">Free</option>
                      <option value="Discount">Discount</option>
                    </select>
                  </div>

                  {drawRewardType === 'Discount' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Discount Value (%) <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={drawDiscountPercent}
                          onChange={(e) => setDrawDiscountPercent(e.target.value)}
                          placeholder="e.g., 30"
                          className="w-full pl-3 pr-7 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                          %
                        </span>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Requested Winners <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={drawWinnerCount}
                      onChange={(e) => setDrawWinnerCount(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs text-slate-600">
                  <div className="font-semibold text-slate-800">Random Draw Eligibility Rules</div>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Rank Rewards winners are automatically excluded from the Random Draw pool.</li>
                    <li>Each participant can win only once in the same campaign.</li>
                    <li>Actual winners awarded cannot exceed the number of eligible participants when executed.</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: Review & Submit */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Step {isPointsCampaign ? 3 : 4} – Review &amp; Submit
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Confirm your campaign details and reward rules before submitting for Platform Admin approval.
              </p>
            </div>

            {/* Auto-loaded Shop Profile (Read-Only) */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                  {activeMerchant.avatarUrl ? (
                    <img src={activeMerchant.avatarUrl} alt={activeMerchant.name} className="w-full h-full object-cover" />
                  ) : (
                    <Store className="w-5 h-5 text-slate-500" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-500">Auto-loaded from Shop Profile</div>
                  <div className="text-sm font-semibold text-slate-900 truncate">{activeMerchant.name}</div>
                  <div className="text-xs text-slate-500 truncate">{activeMerchant.address} · {activeMerchant.phone}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onGoShopProfile}
                className="text-xs font-semibold text-orange-600 hover:text-orange-700 shrink-0"
              >
                Manage in Shop Profile
              </button>
            </div>

            {/* Campaign Item Summary */}
            <div className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-4">
              <img
                src={imageUrl}
                alt={title}
                className="w-full sm:w-36 h-28 rounded-lg object-cover border border-slate-200 shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-base font-bold text-slate-900">{title || 'Untitled Campaign'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-medium text-orange-600 hover:text-orange-700 shrink-0"
                  >
                    Edit
                  </button>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600 pt-1">
                  <span>
                    Original Price:{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {formatCurrency(Number(retailValue) || 0)}
                    </span>
                  </span>
                  <div className="flex items-start gap-2">
                    <span>Campaign Period:</span>
                    <CampaignPeriodText
                      startDate={startDate}
                      endDate={endDate}
                      className="font-semibold"
                      startClassName="text-slate-900"
                      endClassName="text-slate-600"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Activity Type Badge in Review */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Activity Type:</span>
              {isPointsCampaign ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 font-semibold rounded-md border bg-emerald-50 text-emerald-700 border-emerald-200">
                  <Gift className="w-3.5 h-3.5" />
                  <span>Points Redemption Campaign</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 font-semibold rounded-md border bg-orange-50 text-orange-700 border-orange-200">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Rank Campaign</span>
                </span>
              )}
            </div>

            {/* Reward Summary */}
            {isPointsCampaign ? (
              <div className="p-4 rounded-xl border border-slate-200 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-slate-900">Points Redemption Configuration</div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-medium text-orange-600 hover:text-orange-700"
                  >
                    Edit
                  </button>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                  <div>
                    <dt className="text-slate-500">Reward Item</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {prRewardItemName.trim() || itemName.trim() || title.trim() || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Required Platform Points</dt>
                    <dd className="font-mono font-bold text-emerald-700 mt-0.5">
                      {Math.max(1, Number(prRequiredPoints) || 0).toLocaleString()} pts
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Available Quantity</dt>
                    <dd className="font-mono font-semibold text-slate-900 mt-0.5">
                      {Math.max(1, Number(prAvailableQty) || 0).toLocaleString()} vouchers
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Coupon Validity</dt>
                    <dd className="font-mono text-slate-800 mt-0.5">
                      {Math.max(1, Number(prValidityDays) || 14)} days after redemption
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-slate-900">Rank Rewards</div>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-xs font-medium text-orange-600 hover:text-orange-700"
                    >
                      Edit
                    </button>
                  </div>
                  {!rankRewardsEnabled ? (
                    <div className="text-xs text-slate-500">Disabled for this campaign.</div>
                  ) : (
                    <div className="space-y-2">
                      {[...tiers]
                        .sort((a, b) => a.rankFrom - b.rankFrom)
                        .map((t) => (
                          <div key={t.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                            <span className="font-mono text-slate-700">
                              Rank {t.rankFrom === t.rankTo ? t.rankFrom : `${t.rankFrom}–${t.rankTo}`}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {t.rewardType === 'Free' ? 'Free' : `${t.discountPercent}% OFF`}
                            </span>
                          </div>
                        ))}
                      <div className="text-xs font-medium text-slate-600 pt-1">
                        Est. Rank Winners: <span className="font-mono font-bold text-slate-900">{estimatedRankWinners}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-slate-900">Random Draw</div>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="text-xs font-medium text-orange-600 hover:text-orange-700"
                    >
                      Edit
                    </button>
                  </div>
                  {!drawEnabled ? (
                    <div className="text-xs text-slate-500">Disabled for this campaign.</div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-600">Reward Type</span>
                        <span className="font-semibold text-slate-900">
                          {drawRewardType === 'Free' ? 'Free' : `Discount (${drawDiscountPercent}% OFF)`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="text-slate-600">Requested Winners</span>
                        <span className="font-mono font-bold text-slate-900">{estimatedDrawWinners}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Total Summary Bar */}
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs text-orange-900">
                Submitting places this campaign in <strong>Pending Review</strong>. Platform Admin must approve it before going live.
              </div>
              <div className="text-sm font-bold text-orange-900 font-mono tabular-nums shrink-0">
                {isPointsCampaign
                  ? `Stock Quota: ${Math.max(1, Number(prAvailableQty) || 0)} · ${Math.max(1, Number(prRequiredPoints) || 0)} pts`
                  : `Est. Total Winners: ${estimatedRankWinners + estimatedDrawWinners}`}
              </div>
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              if (isPointsCampaign && step === 4) setStep(2);
              else if (step > 1) setStep((step - 1) as WizardStep);
            }}
            disabled={step === 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2.5">
            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
              >
                <span>Next Step</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit for Review</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Larger Image Preview Modal */}
      {showImageLightbox && imageUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
          onClick={() => setShowImageLightbox(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Campaign item image preview"
        >
          <div
            className="relative bg-white rounded-2xl overflow-hidden max-w-2xl w-full shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 truncate">
                  {uploadedImage
                    ? uploadedImage.name
                    : CAMPAIGN_IMAGE_PRESETS.find((p) => p.url === imageUrl)?.label || 'Campaign Item Image'}
                </div>
                {uploadedImage && (
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {formatFileSize(uploadedImage.size)} · {uploadedImage.width} × {uploadedImage.height} px
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowImageLightbox(false)}
                aria-label="Close preview"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-50 p-4 flex items-center justify-center">
              <img
                src={imageUrl}
                alt="Campaign item enlarged preview"
                className="max-h-[70vh] w-auto rounded-lg object-contain border border-slate-200 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
