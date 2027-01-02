import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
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
  SlidersHorizontal,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, CampaignActivityType, RankRewardTier } from '../../types/topgo';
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

type WizardStep = 1 | 2 | 3;

interface TierDraft {
  id: string;
  rankFrom: number;
  rankTo: number;
  rewardType: 'Free' | 'Discount';
  discountPercent: number;
}

/**
 * Scalable registry for campaign activity types.
 * Future types (e.g., Lucky Draw, Check-in, Referral) can be registered here
 * along with their corresponding Step 2 config form and Step 3 review summary.
 */
interface ActivityTypeOption {
  value: CampaignActivityType;
  label: string;
  shortLabel: string;
  optionDescription: string;
  stepTitle: string;
  stepSubtitle: string;
  stepDescription: string;
  badgeClassName: string;
  iconBgClassName: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const ACTIVITY_TYPE_OPTIONS: ActivityTypeOption[] = [
  {
    value: 'rank',
    label: 'Rank Campaign',
    shortLabel: 'Rank',
    optionDescription: 'Leaderboard competition with Rank Rewards tiers and optional Random Draw.',
    stepTitle: 'Rank Configuration',
    stepSubtitle: 'Rewards & draw',
    stepDescription:
      'Configure leaderboard rank reward tiers and optionally include a bonus Random Draw for non-winning participants.',
    badgeClassName: 'bg-orange-50 text-orange-700 border-orange-200',
    iconBgClassName: 'bg-orange-50 text-orange-600',
    Icon: Trophy,
  },
  {
    value: 'points_redemption',
    label: 'Points Redemption Campaign',
    shortLabel: 'Points Redemption',
    optionDescription: 'Customers redeem TopGo Platform Points directly for a fixed-quantity reward.',
    stepTitle: 'Points Redemption Configuration',
    stepSubtitle: 'Reward, points & stock',
    stepDescription:
      'Choose the reward type, required TopGo Platform Points, and available voucher quantity.',
    badgeClassName: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBgClassName: 'bg-emerald-50 text-emerald-700',
    Icon: Gift,
  },
];

const getActivityTypeConfig = (value: CampaignActivityType | ''): ActivityTypeOption | undefined =>
  value ? ACTIVITY_TYPE_OPTIONS.find((opt) => opt.value === value) : undefined;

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

type FieldErrorKey =
  | 'activityType'
  | 'title'
  | 'retailValue'
  | 'startDate'
  | 'endDate'
  | 'imageUrl'
  | 'prRewardType'
  | 'prDiscountPercent'
  | 'prRequiredPoints'
  | 'prAvailableQty'
  | 'rankTiers'
  | 'drawWinnerCount'
  | 'drawDiscountPercent';

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getInputClassName = (hasError: boolean, extra?: string) =>
  `w-full px-3 py-2 text-sm rounded-lg border transition-colors focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/20'
      : 'border-slate-200 bg-white focus:border-orange-500 focus:ring-orange-500/25'
  } ${extra || ''}`;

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
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldErrorKey, string>>>({});

  const [activityType, setActivityType] = useState<CampaignActivityType | ''>(
    initialCampaign
      ? initialCampaign.activityType === 'points_redemption'
        ? 'points_redemption'
        : 'rank'
      : ''
  );

  const selectedActivityConfig = getActivityTypeConfig(activityType);
  const isPointsCampaign = activityType === 'points_redemption';
  const isRankCampaign = activityType === 'rank';

  const wizardSteps: { id: WizardStep; title: string; subtitle: string }[] = useMemo(
    () => [
      { id: 1, title: 'Campaign Item', subtitle: 'Type, offer & schedule' },
      {
        id: 2,
        title: selectedActivityConfig ? selectedActivityConfig.stepTitle : 'Activity Configuration',
        subtitle: selectedActivityConfig ? selectedActivityConfig.stepSubtitle : 'Select type first',
      },
      { id: 3, title: 'Review & Submit', subtitle: 'Confirm & send' },
    ],
    [selectedActivityConfig]
  );

  // Step 1: Campaign Item (Shop Profile is auto-loaded silently)
  const [title, setTitle] = useState(initialCampaign?.campaignItem.title || '');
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

  // Step 2 (Rank): Rank Rewards + optional Random Draw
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

  const [drawEnabled, setDrawEnabled] = useState(initialCampaign?.randomDraw.enabled ?? false);
  const [drawRewardType, setDrawRewardType] = useState<'Free' | 'Discount'>(
    initialCampaign?.randomDraw.rewardType || 'Free'
  );
  const [drawDiscountPercent, setDrawDiscountPercent] = useState<string>(
    String(initialCampaign?.randomDraw.discountPercent ?? 30)
  );
  const [drawWinnerCount, setDrawWinnerCount] = useState<string>(
    String(initialCampaign?.randomDraw.winnerCount ?? 10)
  );

  // Step 2 (Points Redemption): Campaign Name from Step 1 is the single source of truth
  const [prRewardType, setPrRewardType] = useState<'Free' | 'Discount' | ''>(
    initialCampaign
      ? initialCampaign.pointsRedemption?.rewardType || 'Free'
      : ''
  );
  const [prDiscountPercent, setPrDiscountPercent] = useState<string>(
    initialCampaign?.pointsRedemption?.discountPercent !== undefined
      ? String(initialCampaign.pointsRedemption.discountPercent)
      : ''
  );
  const [prRequiredPoints, setPrRequiredPoints] = useState<string>(
    String(initialCampaign?.pointsRedemption?.requiredPoints ?? 250)
  );
  const [prAvailableQty, setPrAvailableQty] = useState<string>(
    String(initialCampaign?.pointsRedemption?.availableQuantity ?? 50)
  );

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

  const clearFieldError = (key: FieldErrorKey) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const revokeActiveObjectUrl = () => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const mimeLower = file.type.toLowerCase();
    const isAllowedMime = mimeLower
      ? ALLOWED_MIME_TYPES.has(mimeLower)
      : ALLOWED_EXTENSIONS.test(file.name);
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
      clearFieldError('imageUrl');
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
    clearFieldError('imageUrl');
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
      if (
        t.rewardType === 'Discount' &&
        (t.discountPercent < 1 || t.discountPercent > 100 || Number.isNaN(t.discountPercent))
      ) {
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

  const collectStepErrors = (targetStep: WizardStep): Partial<Record<FieldErrorKey, string>> => {
    const errors: Partial<Record<FieldErrorKey, string>> = {};

    if (targetStep === 1) {
      if (!activityType) {
        errors.activityType = 'Please select an Activity Type.';
      }
      if (!title.trim()) {
        errors.title = 'Please enter a Campaign Name.';
      }
      const price = Number(retailValue);
      if (!retailValue.trim() || !Number.isFinite(price) || price <= 0) {
        errors.retailValue = 'Original Price must be greater than $0.';
      }
      if (!startDate) {
        errors.startDate = 'Please select a start date and time.';
      }
      if (!endDate) {
        errors.endDate = 'Please select an end date and time.';
      } else if (startDate && new Date(startDate).getTime() >= new Date(endDate).getTime()) {
        errors.endDate = 'End Date & Time must be after Start Date & Time.';
      }
      if (!imageUrl) {
        errors.imageUrl = 'Please upload a campaign image or select a preset photo.';
      }
    }

    if (targetStep === 2) {
      if (!activityType) {
        errors.activityType = 'Please select an Activity Type in Step 1.';
      } else if (isPointsCampaign) {
        if (!prRewardType) {
          errors.prRewardType = 'Please select a Reward Type.';
        } else if (prRewardType === 'Discount') {
          const pct = Number(prDiscountPercent);
          if (!prDiscountPercent.trim() || !Number.isFinite(pct) || pct <= 0 || pct > 100) {
            errors.prDiscountPercent =
              'Discount Percentage must be greater than 0 and no more than 100.';
          }
        }
        const pts = Number(prRequiredPoints);
        if (!prRequiredPoints.trim() || !Number.isInteger(pts) || pts < 1) {
          errors.prRequiredPoints = 'Required Platform Points must be a whole number of at least 1.';
        }
        const qty = Number(prAvailableQty);
        if (!prAvailableQty.trim() || !Number.isInteger(qty) || qty < 1) {
          errors.prAvailableQty = 'Available Quantity must be a whole number of at least 1.';
        }
      } else if (isRankCampaign) {
        if (rankValidationError) {
          errors.rankTiers = rankValidationError;
        }
        if (drawEnabled) {
          const winners = Number(drawWinnerCount);
          if (!drawWinnerCount.trim() || !Number.isInteger(winners) || winners < 1) {
            errors.drawWinnerCount = 'Requested Winners must be a whole number of at least 1.';
          }
          if (drawRewardType === 'Discount') {
            const pct = Number(drawDiscountPercent);
            if (!drawDiscountPercent.trim() || !Number.isFinite(pct) || pct < 1 || pct > 100) {
              errors.drawDiscountPercent = 'Discount Value must be between 1% and 100%.';
            }
          }
        }
      }
    }

    return errors;
  };

  const applyStepValidation = (targetStep: WizardStep): boolean => {
    const errs = collectStepErrors(targetStep);
    const messages = Object.values(errs).filter(Boolean) as string[];
    if (messages.length > 0) {
      setFieldErrors(errs);
      setErrorMsg(
        messages.length === 1
          ? messages[0]
          : 'Please fix the highlighted fields below before continuing.'
      );
      return false;
    }
    setFieldErrors({});
    setErrorMsg(null);
    return true;
  };

  const handleNext = () => {
    if (!applyStepValidation(step)) return;
    if (step < 3) {
      setStep((step + 1) as WizardStep);
    }
  };

  const handleStepperClick = (targetId: WizardStep) => {
    if (targetId < step) {
      setErrorMsg(null);
      setFieldErrors({});
      setStep(targetId);
      return;
    }
    if (targetId === step + 1) {
      handleNext();
    }
  };

  const handleAddTier = () => {
    if (tiers.length >= maxTiers) return;
    const maxTo = tiers.reduce((m, t) => Math.max(m, t.rankTo), 0);
    const nextFrom = maxTo + 1;
    clearFieldError('rankTiers');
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
    clearFieldError('rankTiers');
    setTiers((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleRemoveTier = (id: string) => {
    clearFieldError('rankTiers');
    setTiers((prev) => prev.filter((t) => t.id !== id));
  };

  const handleSave = (asDraft: boolean) => {
    if (!isApproved) {
      setErrorMsg('Only approved and enabled merchant accounts can submit campaigns.');
      return;
    }

    if (!asDraft) {
      const stepsToValidate: WizardStep[] = [1, 2];
      for (const s of stepsToValidate) {
        if (!applyStepValidation(s)) {
          setStep(s);
          return;
        }
      }
    } else if (!title.trim()) {
      setStep(1);
      setFieldErrors({ title: 'Please enter a Campaign Name before saving a draft.' });
      setErrorMsg('Please enter at least a Campaign Name before saving a draft.');
      return;
    }

    const resolvedActivityType: CampaignActivityType = activityType || 'rank';
    const saveAsPoints = resolvedActivityType === 'points_redemption';
    const priceNum = Number(retailValue) || 0;
    const sortedTiers = [...tiers].sort((a, b) => a.rankFrom - b.rankFrom);
    const resolvedItemName = title.trim() || 'Campaign Item';
    const resolvedPrRewardType: 'Free' | 'Discount' =
      prRewardType === 'Discount' ? 'Discount' : 'Free';
    const resolvedPrDiscountPercent =
      resolvedPrRewardType === 'Discount'
        ? Math.min(100, Math.max(0.01, Number(prDiscountPercent) || 0))
        : undefined;

    const builtRankRewards: RankRewardTier[] =
      !saveAsPoints && rankRewardsEnabled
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

    const drawPct =
      drawRewardType === 'Discount' ? Math.round(Number(drawDiscountPercent) || 30) : 100;
    const drawTitle =
      drawRewardType === 'Free'
        ? `Free ${resolvedItemName}`
        : `${drawPct}% OFF ${resolvedItemName}`;

    // Coupon validity is controlled globally by Platform Admin in Platform CMS
    const platformCouponValidityDays =
      initialCampaign?.pointsRedemption?.couponValidityDays ??
      rewardSettings.globalCouponValidityDays;

    const result = submitCampaignForReview({
      merchantId: activeMerchant.id,
      activityType: resolvedActivityType,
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
        title: title.trim() || 'Untitled Campaign',
        itemName: resolvedItemName,
        description:
          initialCampaign?.campaignItem.description ||
          (saveAsPoints
            ? `Redeem platform points directly for ${resolvedItemName} at ${activeMerchant.name}.`
            : `Participate and earn your chance to win ${resolvedItemName} at ${activeMerchant.name}.`),
        retailValue: priceNum,
        imageUrl: imageUrl || CAMPAIGN_IMAGE_PRESETS[0].url,
        startDate: startDate || defaultStart,
        endDate: endDate || defaultEnd,
      },
      rankRewardsEnabled: saveAsPoints ? false : rankRewardsEnabled,
      rankRewards: saveAsPoints ? [] : builtRankRewards,
      randomDraw: {
        enabled: saveAsPoints ? false : drawEnabled,
        prizeTitle: saveAsPoints ? '' : drawTitle,
        imageUrl: imageUrl || CAMPAIGN_IMAGE_PRESETS[0].url,
        retailValue: saveAsPoints ? 0 : priceNum,
        winnerCount:
          !saveAsPoints && drawEnabled
            ? Math.max(1, Math.floor(Number(drawWinnerCount) || 1))
            : 0,
        minScoreToEnter: saveAsPoints ? 0 : 10,
        drawExecuted: false,
        rewardType: drawRewardType,
        discountPercent: drawPct,
      },
      pointsRedemption: saveAsPoints
        ? {
            rewardItemName: resolvedItemName,
            rewardType: resolvedPrRewardType,
            discountPercent: resolvedPrDiscountPercent,
            requiredPoints: Math.max(1, Math.floor(Number(prRequiredPoints) || 1)),
            originalPrice: priceNum,
            availableQuantity: Math.max(1, Math.floor(Number(prAvailableQty) || 1)),
            totalRedeemed: initialCampaign?.pointsRedemption?.totalRedeemed ?? 0,
            couponValidityDays: platformCouponValidityDays,
            couponNotes: initialCampaign?.pointsRedemption?.couponNotes ?? '',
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
          <span className="font-semibold capitalize">{activeMerchant.status}</span>. Only approved
          and enabled merchants can create and submit campaigns for Platform Admin review.
        </p>
      </div>
    );
  }

  const ActiveTypeIcon = selectedActivityConfig?.Icon || SlidersHorizontal;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {initialCampaign ? 'Edit Campaign' : 'Create Campaign'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Shop details are automatically linked from your Shop Profile. Submitted campaigns go to
            Platform Admin for approval.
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

      {/* Unified 3-Step Stepper */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {wizardSteps.map((s) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleStepperClick(s.id)}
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
                  {done ? <Check className="w-3.5 h-3.5" /> : s.id}
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-xs font-semibold truncate ${
                      active ? 'text-orange-700' : 'text-slate-900'
                    }`}
                  >
                    {s.title}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{s.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step Content Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        {/* STEP 1: Campaign Item */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">Step 1 – Campaign Item</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select your campaign activity type, then define the featured item, pricing, image,
                and active schedule.
              </p>
            </div>

            {/* Scalable Activity Type Dropdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="campaign-activity-type"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Activity Type <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    id="campaign-activity-type"
                    value={activityType}
                    onChange={(e) => {
                      const nextType = e.target.value as CampaignActivityType | '';
                      setActivityType(nextType);
                      clearFieldError('activityType');
                      if (errorMsg && nextType) {
                        setErrorMsg(null);
                      }
                    }}
                    className={getInputClassName(
                      Boolean(fieldErrors.activityType),
                      `appearance-none pr-10 ${!activityType ? 'text-slate-400' : 'text-slate-900 font-medium'}`
                    )}
                  >
                    <option value="">Select Activity Type</option>
                    {ACTIVITY_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="text-slate-900">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
                {fieldErrors.activityType ? (
                  <p className="text-[11px] text-rose-600 mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldErrors.activityType}</span>
                  </p>
                ) : selectedActivityConfig ? (
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    {selectedActivityConfig.optionDescription}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Configuration options in Step 2 will adjust automatically based on your selection.
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="campaign-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Campaign Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="campaign-name"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    clearFieldError('title');
                  }}
                  placeholder="e.g., Signature Iced Latte Challenge"
                  className={getInputClassName(Boolean(fieldErrors.title))}
                />
                {fieldErrors.title && (
                  <p className="text-[11px] text-rose-600 mt-1.5">{fieldErrors.title}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="campaign-original-price"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Original Price (USD) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-400">
                    $
                  </span>
                  <input
                    id="campaign-original-price"
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={retailValue}
                    onChange={(e) => {
                      setRetailValue(e.target.value);
                      clearFieldError('retailValue');
                    }}
                    className={getInputClassName(
                      Boolean(fieldErrors.retailValue),
                      'pl-7 font-mono'
                    )}
                  />
                </div>
                {fieldErrors.retailValue && (
                  <p className="text-[11px] text-rose-600 mt-1.5">{fieldErrors.retailValue}</p>
                )}
              </div>

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="campaign-start-date"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Start Date &amp; Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="campaign-start-date"
                    type="datetime-local"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      clearFieldError('startDate');
                      clearFieldError('endDate');
                    }}
                    className={getInputClassName(Boolean(fieldErrors.startDate), 'font-mono')}
                  />
                  {fieldErrors.startDate ? (
                    <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.startDate}</p>
                  ) : (
                    startDate && (
                      <div className="text-[11px] text-slate-500 mt-1">
                        {formatDateTimeDisplay(startDate)}
                      </div>
                    )
                  )}
                </div>

                <div>
                  <label
                    htmlFor="campaign-end-date"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    End Date &amp; Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="campaign-end-date"
                    type="datetime-local"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      clearFieldError('endDate');
                    }}
                    className={getInputClassName(Boolean(fieldErrors.endDate), 'font-mono')}
                  />
                  {fieldErrors.endDate ? (
                    <p className="text-[11px] text-rose-600 mt-1">{fieldErrors.endDate}</p>
                  ) : (
                    endDate && (
                      <div className="text-[11px] text-slate-500 mt-1">
                        {formatDateTimeDisplay(endDate)}
                      </div>
                    )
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

              {(imageError || fieldErrors.imageUrl) && (
                <div
                  role="alert"
                  className="flex items-start gap-2 px-3.5 py-2.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{imageError || fieldErrors.imageUrl}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4 items-start">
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
                        <div
                          className="font-medium text-slate-800 truncate"
                          title={uploadedImage.name}
                        >
                          {uploadedImage.name}
                        </div>
                        <div className="text-slate-500 font-mono tabular-nums">
                          {formatFileSize(uploadedImage.size)} · {uploadedImage.width} ×{' '}
                          {uploadedImage.height} px
                        </div>
                      </div>
                    ) : (
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 truncate">
                        Preset:{' '}
                        <span className="font-medium text-slate-800">
                          {CAMPAIGN_IMAGE_PRESETS.find((p) => p.url === imageUrl)?.label ||
                            'Selected Image'}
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
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="w-full h-14 object-cover"
                          />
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

        {/* STEP 2: Dynamic Activity Configuration */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  selectedActivityConfig?.iconBgClassName || 'bg-slate-100 text-slate-600'
                }`}
              >
                <ActiveTypeIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900">
                  Step 2 –{' '}
                  {selectedActivityConfig
                    ? selectedActivityConfig.stepTitle
                    : 'Activity Configuration'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedActivityConfig
                    ? selectedActivityConfig.stepDescription
                    : 'Select an Activity Type in Step 1 to configure this campaign.'}
                </p>
              </div>
            </div>

            {/* Points Redemption Configuration (Simplified) */}
            {isPointsCampaign && (
              <div className="space-y-5">
                {/* Read-only Campaign Name reference from Step 1 */}
                <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="text-slate-500">Campaign Name</span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="font-semibold text-slate-900">
                      {title.trim() || 'Untitled Campaign'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-semibold text-orange-600 hover:text-orange-700 shrink-0"
                  >
                    Edit in Step 1
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Reward Type + Conditional Discount / Free Indicator */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div>
                      <label
                        htmlFor="pr-reward-type"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Reward Type <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <select
                          id="pr-reward-type"
                          value={prRewardType}
                          onChange={(e) => {
                            const next = e.target.value as 'Free' | 'Discount' | '';
                            setPrRewardType(next);
                            clearFieldError('prRewardType');
                            clearFieldError('prDiscountPercent');
                            if (next === 'Free') {
                              setPrDiscountPercent('');
                            }
                          }}
                          className={getInputClassName(
                            Boolean(fieldErrors.prRewardType),
                            `appearance-none pr-10 ${
                              !prRewardType ? 'text-slate-400' : 'text-slate-900 font-medium'
                            }`
                          )}
                        >
                          <option value="">Select Reward Type</option>
                          <option value="Free" className="text-slate-900">
                            Free
                          </option>
                          <option value="Discount" className="text-slate-900">
                            Discount (%)
                          </option>
                        </select>
                        <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                      </div>
                      {fieldErrors.prRewardType && (
                        <p className="text-[11px] text-rose-600 mt-1.5 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.prRewardType}</span>
                        </p>
                      )}
                    </div>

                    {prRewardType === 'Free' && (
                      <div>
                        <div className="block text-xs font-medium text-slate-700 mb-1.5">
                          Reward Value
                        </div>
                        <div className="h-[38px] px-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2">
                          <Check className="w-4 h-4 shrink-0" />
                          <span>Free Reward</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Customers redeem this item for free using TopGo Platform Points.
                        </p>
                      </div>
                    )}

                    {prRewardType === 'Discount' && (
                      <div>
                        <label
                          htmlFor="pr-discount-percent"
                          className="block text-xs font-medium text-slate-700 mb-1.5"
                        >
                          Discount Percentage (%) <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="pr-discount-percent"
                            type="number"
                            min={0.1}
                            max={100}
                            step="any"
                            value={prDiscountPercent}
                            onChange={(e) => {
                              setPrDiscountPercent(e.target.value);
                              clearFieldError('prDiscountPercent');
                            }}
                            placeholder="e.g., 20"
                            className={getInputClassName(
                              Boolean(fieldErrors.prDiscountPercent),
                              'pr-8 font-mono'
                            )}
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                            %
                          </span>
                        </div>
                        {fieldErrors.prDiscountPercent ? (
                          <p className="text-[11px] text-rose-600 mt-1.5">
                            {fieldErrors.prDiscountPercent}
                          </p>
                        ) : prDiscountPercent.trim() &&
                          Number(prDiscountPercent) > 0 &&
                          Number(prDiscountPercent) <= 100 ? (
                          <p className="text-[11px] font-semibold text-orange-700 mt-1">
                            {Number(prDiscountPercent)}% Discount
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-500 mt-1">
                            Enter a value greater than 0 and up to 100.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Required Platform Points & Available Quantity */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="pr-required-points"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Required Platform Points (pts) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="pr-required-points"
                        type="number"
                        min={1}
                        step={1}
                        value={prRequiredPoints}
                        onChange={(e) => {
                          setPrRequiredPoints(e.target.value);
                          clearFieldError('prRequiredPoints');
                        }}
                        className={getInputClassName(
                          Boolean(fieldErrors.prRequiredPoints),
                          'font-mono'
                        )}
                      />
                      {fieldErrors.prRequiredPoints ? (
                        <p className="text-[11px] text-rose-600 mt-1.5">
                          {fieldErrors.prRequiredPoints}
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500 mt-1">
                          TopGo Platform Points required per redemption.
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="pr-available-qty"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Available Quantity <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="pr-available-qty"
                        type="number"
                        min={1}
                        step={1}
                        value={prAvailableQty}
                        onChange={(e) => {
                          setPrAvailableQty(e.target.value);
                          clearFieldError('prAvailableQty');
                        }}
                        className={getInputClassName(
                          Boolean(fieldErrors.prAvailableQty),
                          'font-mono'
                        )}
                      />
                      {fieldErrors.prAvailableQty ? (
                        <p className="text-[11px] text-rose-600 mt-1.5">
                          {fieldErrors.prAvailableQty}
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500 mt-1">
                          Total vouchers available for customers to redeem.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    Customers can redeem this reward using TopGo Platform Points. Redemption is
                    available while stock lasts or until the campaign ends.
                  </span>
                </div>
              </div>
            )}

            {/* Rank Campaign Configuration (Rank Rewards + Optional Random Draw combined) */}
            {isRankCampaign && (
              <div className="space-y-8">
                {/* Rank Rewards Section */}
                <section className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-orange-600" />
                        <span>Rank Rewards</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Reward top-ranked participants. Maximum {maxTiers} non-overlapping tiers
                        starting from Rank 1.
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-label="Enable Rank Rewards"
                      aria-checked={rankRewardsEnabled}
                      onClick={() => {
                        setRankRewardsEnabled(!rankRewardsEnabled);
                        clearFieldError('rankTiers');
                      }}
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
                    <div className="py-6 px-4 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      Rank Rewards are disabled for this campaign. All participants will be eligible
                      for Random Draw if enabled below.
                    </div>
                  ) : (
                    <>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs text-slate-700 flex items-start gap-2">
                        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        <span>
                          <strong>Tie-Rank Rule:</strong> Participants tied on the same points
                          receive the exact same rank and reward. The next rank skips accordingly
                          (e.g., Rank 1, 2, 2, 4).
                        </span>
                      </div>

                      {fieldErrors.rankTiers && (
                        <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          <span>{fieldErrors.rankTiers}</span>
                        </div>
                      )}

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
                                      handleUpdateTier(tier.id, {
                                        rankFrom: Math.max(1, Number(e.target.value)),
                                      })
                                    }
                                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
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
                                      handleUpdateTier(tier.id, {
                                        rankTo: Math.max(1, Number(e.target.value)),
                                      })
                                    }
                                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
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
                                        discountPercent:
                                          e.target.value === 'Free'
                                            ? 100
                                            : tier.discountPercent === 100
                                            ? 30
                                            : tier.discountPercent,
                                      })
                                    }
                                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
                                  >
                                    <option value="Free">Free</option>
                                    <option value="Discount">Discount</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    {tier.rewardType === 'Discount'
                                      ? 'Discount (%)'
                                      : 'Reward Value'}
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
                                            discountPercent: Math.min(
                                              100,
                                              Math.max(1, Number(e.target.value))
                                            ),
                                          })
                                        }
                                        className="w-full pl-3 pr-7 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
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

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={handleAddTier}
                          disabled={tiers.length >= maxTiers}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 disabled:bg-slate-100 disabled:text-slate-400 rounded-lg transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          <span>
                            Add Tier ({tiers.length}/{maxTiers})
                          </span>
                        </button>

                        <div className="text-xs text-slate-600">
                          Total Estimated Rank Winners:{' '}
                          <span className="font-bold font-mono tabular-nums text-slate-900">
                            {estimatedRankWinners}
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </section>

                {/* Divider */}
                <div className="border-t border-slate-200" />

                {/* Optional Random Draw Section */}
                <section className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                        <Dice5 className="w-4 h-4 text-orange-600" />
                        <span>Random Draw</span>
                        <span className="text-[11px] font-normal text-slate-500">(Optional)</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Optionally award bonus winners selected randomly from non-rank-winning
                        participants.
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-label="Enable Random Draw"
                      aria-checked={drawEnabled}
                      onClick={() => {
                        setDrawEnabled(!drawEnabled);
                        clearFieldError('drawWinnerCount');
                        clearFieldError('drawDiscountPercent');
                      }}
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
                    <div className="py-5 px-4 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      Random Draw is off and will not appear in this campaign.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label
                            htmlFor="draw-reward-type"
                            className="block text-xs font-medium text-slate-700 mb-1.5"
                          >
                            Reward Type
                          </label>
                          <select
                            id="draw-reward-type"
                            value={drawRewardType}
                            onChange={(e) => {
                              setDrawRewardType(e.target.value as 'Free' | 'Discount');
                              clearFieldError('drawDiscountPercent');
                            }}
                            className={getInputClassName(false)}
                          >
                            <option value="Free">Free</option>
                            <option value="Discount">Discount</option>
                          </select>
                        </div>

                        {drawRewardType === 'Discount' && (
                          <div>
                            <label
                              htmlFor="draw-discount-percent"
                              className="block text-xs font-medium text-slate-700 mb-1.5"
                            >
                              Discount Value (%) <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                              <input
                                id="draw-discount-percent"
                                type="number"
                                min="1"
                                max="100"
                                value={drawDiscountPercent}
                                onChange={(e) => {
                                  setDrawDiscountPercent(e.target.value);
                                  clearFieldError('drawDiscountPercent');
                                }}
                                placeholder="e.g., 30"
                                className={getInputClassName(
                                  Boolean(fieldErrors.drawDiscountPercent),
                                  'pr-7 font-mono'
                                )}
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-400">
                                %
                              </span>
                            </div>
                            {fieldErrors.drawDiscountPercent && (
                              <p className="text-[11px] text-rose-600 mt-1">
                                {fieldErrors.drawDiscountPercent}
                              </p>
                            )}
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="draw-winner-count"
                            className="block text-xs font-medium text-slate-700 mb-1.5"
                          >
                            Requested Winners <span className="text-rose-500">*</span>
                          </label>
                          <input
                            id="draw-winner-count"
                            type="number"
                            min="1"
                            value={drawWinnerCount}
                            onChange={(e) => {
                              setDrawWinnerCount(e.target.value);
                              clearFieldError('drawWinnerCount');
                            }}
                            className={getInputClassName(
                              Boolean(fieldErrors.drawWinnerCount),
                              'font-mono'
                            )}
                          />
                          {fieldErrors.drawWinnerCount && (
                            <p className="text-[11px] text-rose-600 mt-1">
                              {fieldErrors.drawWinnerCount}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 space-y-1.5">
                        <div className="font-semibold text-slate-800">
                          Random Draw Eligibility Rules
                        </div>
                        <ul className="list-disc pl-4 space-y-1">
                          <li>
                            Rank Rewards winners are automatically excluded from the Random Draw
                            pool.
                          </li>
                          <li>Each participant can win only once in the same campaign.</li>
                          <li>
                            Actual winners awarded cannot exceed the number of eligible participants
                            when executed.
                          </li>
                        </ul>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* Scalable fallback for future registered activity types */}
            {activityType && !isPointsCampaign && !isRankCampaign && (
              <div className="py-10 px-6 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50 space-y-2">
                <div className="text-sm font-semibold text-slate-800">
                  Configuration Module Not Yet Available
                </div>
                <p className="text-xs text-slate-500">
                  Please choose another Activity Type in Step 1 to continue.
                </p>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: Review & Submit (Streamlined, No Duplicates) */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="pb-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">Step 3 – Review &amp; Submit</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Confirm your campaign details and activity configuration before submitting for
                Platform Admin approval.
              </p>
            </div>

            {/* Section A: Merchant Information */}
            <section className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Merchant Information
                </h3>
                <button
                  type="button"
                  onClick={onGoShopProfile}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 shrink-0"
                >
                  Manage in Shop Profile
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-11 h-11 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                  {activeMerchant.avatarUrl ? (
                    <img
                      src={activeMerchant.avatarUrl}
                      alt={activeMerchant.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Store className="w-5 h-5 text-slate-500" />
                  )}
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-2.5 flex-1 text-xs">
                  <div>
                    <dt className="text-slate-500">Merchant Name</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">{activeMerchant.name}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Address</dt>
                    <dd className="text-slate-800 mt-0.5">{activeMerchant.address}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="font-mono text-slate-800 mt-0.5">{activeMerchant.phone}</dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Section B: Campaign Information */}
            <section className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Campaign Information
                </h3>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 shrink-0"
                >
                  Edit
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <img
                  src={imageUrl}
                  alt={title || 'Campaign image'}
                  className="w-full sm:w-32 h-24 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 flex-1 w-full text-xs">
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-2.5">
                    <div>
                      <dt className="text-slate-500">Campaign Name</dt>
                      <dd className="text-sm font-bold text-slate-900 mt-0.5">
                        {title.trim() || 'Untitled Campaign'}
                      </dd>
                    </div>
                  </div>
                  <div>
                    <dt className="text-slate-500">Activity Type</dt>
                    <dd className="mt-1">
                      {selectedActivityConfig ? (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-semibold rounded-md border ${selectedActivityConfig.badgeClassName}`}
                        >
                          <ActiveTypeIcon className="w-3.5 h-3.5" />
                          <span>{selectedActivityConfig.label}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">Not selected</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Original Price</dt>
                    <dd className="font-mono font-semibold text-slate-900 mt-1">
                      {formatCurrency(Number(retailValue) || 0)}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Campaign Period</dt>
                    <dd className="font-mono text-slate-900 mt-0.5">
                      {startDate && endDate
                        ? `${formatDateTimeDisplay(startDate)} → ${formatDateTimeDisplay(endDate)}`
                        : '—'}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Section C: Activity Configuration */}
            <section className="rounded-xl border border-slate-200 p-4 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Activity Configuration
                </h3>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 shrink-0"
                >
                  Edit
                </button>
              </div>

              {/* Points Redemption Review (No duplicate Campaign Name) */}
              {isPointsCampaign && (
                <dl
                  className={`grid grid-cols-1 gap-x-6 gap-y-3 text-xs ${
                    prRewardType === 'Discount' ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
                  }`}
                >
                  <div>
                    <dt className="text-slate-500">Reward Type</dt>
                    <dd className="mt-0.5">
                      {prRewardType === 'Free' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                          Free Reward
                        </span>
                      ) : prRewardType === 'Discount' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200 font-semibold">
                          Discount (%)
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </dd>
                  </div>
                  {prRewardType === 'Discount' && (
                    <div>
                      <dt className="text-slate-500">Discount Percentage</dt>
                      <dd className="font-mono font-bold text-orange-700 mt-1">
                        {Number(prDiscountPercent) || 0}% Discount
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-slate-500">Required Platform Points</dt>
                    <dd className="font-mono font-bold text-emerald-700 mt-1">
                      {Math.max(1, Number(prRequiredPoints) || 0).toLocaleString()} pts
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Available Quantity</dt>
                    <dd className="font-mono font-semibold text-slate-900 mt-1">
                      {Math.max(1, Number(prAvailableQty) || 0).toLocaleString()} vouchers
                    </dd>
                  </div>
                </dl>
              )}

              {/* Rank Campaign Review */}
              {isRankCampaign && (
                <div className="space-y-4 text-xs">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">Rank Reward Tiers</span>
                      {rankRewardsEnabled && (
                        <span className="text-slate-500">
                          Est. Rank Winners:{' '}
                          <strong className="font-mono text-slate-900">
                            {estimatedRankWinners}
                          </strong>
                        </span>
                      )}
                    </div>

                    {!rankRewardsEnabled ? (
                      <div className="text-slate-500 bg-slate-50 rounded-lg px-3 py-2.5 border border-slate-100">
                        Rank Rewards are disabled for this campaign.
                      </div>
                    ) : (
                      <div className="rounded-lg border border-slate-200 overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <tr>
                              <th className="py-2 px-3 font-medium">Rank Range</th>
                              <th className="py-2 px-3 font-medium">Reward</th>
                              <th className="py-2 px-3 font-medium text-right">Est. Winners</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {[...tiers]
                              .sort((a, b) => a.rankFrom - b.rankFrom)
                              .map((t) => (
                                <tr key={t.id}>
                                  <td className="py-2 px-3 font-mono text-slate-800">
                                    Rank{' '}
                                    {t.rankFrom === t.rankTo
                                      ? t.rankFrom
                                      : `${t.rankFrom}–${t.rankTo}`}
                                  </td>
                                  <td className="py-2 px-3 font-semibold text-slate-900">
                                    {t.rewardType === 'Free'
                                      ? '100% Free'
                                      : `${t.discountPercent}% OFF`}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-right text-slate-900">
                                    {Math.max(0, t.rankTo - t.rankFrom + 1)}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Show Random Draw section ONLY when enabled */}
                  {drawEnabled && (
                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <div className="font-semibold text-slate-900">Random Draw</div>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                        <div>
                          <dt className="text-slate-500">Reward Type</dt>
                          <dd className="font-semibold text-slate-900 mt-0.5">
                            {drawRewardType === 'Free'
                              ? '100% Free'
                              : `Discount (${drawDiscountPercent}% OFF)`}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">Requested Winners</dt>
                          <dd className="font-mono font-bold text-slate-900 mt-0.5">
                            {estimatedDrawWinners}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Submission Workflow Notice */}
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-orange-900">
              <span>
                Submitting places this campaign in <strong>Pending Review</strong>. Platform Admin
                must approve it before it goes live.
              </span>
              {isRankCampaign && (
                <span className="font-mono font-bold shrink-0">
                  Est. Total Winners: {estimatedRankWinners + estimatedDrawWinners}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setFieldErrors({});
              if (step > 1) setStep((step - 1) as WizardStep);
            }}
            disabled={step === 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2.5">
            {step < 3 ? (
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
                    : CAMPAIGN_IMAGE_PRESETS.find((p) => p.url === imageUrl)?.label ||
                      'Campaign Item Image'}
                </div>
                {uploadedImage && (
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {formatFileSize(uploadedImage.size)} · {uploadedImage.width} ×{' '}
                    {uploadedImage.height} px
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
