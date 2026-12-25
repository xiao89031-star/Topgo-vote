import React, { useMemo, useRef, useState } from 'react';
import {
  Lock,
  Check,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  X,
  AlertCircle,
  Trophy,
  Sparkles,
  Calendar,
  Package,
  Pencil,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, RankRewardTier } from '../../types/topgo';
import { StatusLabel } from '../shared/StatusLabel';
import { MediaFallback } from '../shared/MediaFallback';

interface CreateCampaignWizardProps {
  initialCampaign?: Campaign | null;
  onComplete: () => void;
  onGoSettings: () => void;
}

const MAX_RANK_TIERS = 5;

const PRESET_IMAGES = [
  {
    label: 'Craft Iced Coffee & Croissant',
    url: './src/assets/images/campaign_artisan_coffee.svg',
  },
  {
    label: 'Artisan Pistachio Bakery',
    url: './src/assets/images/campaign_sourdough_bakery.svg',
  },
  {
    label: 'Ceremonial Matcha Set',
    url: './src/assets/images/campaign_matcha_set.svg',
  },
  {
    label: 'Sage Wireless Earbuds',
    url: './src/assets/images/campaign_wireless_earbuds.svg',
  },
  {
    label: 'Botanical Facial Serum',
    url: './src/assets/images/campaign_skincare_serum.svg',
  },
];

interface TierValidation {
  invalidRange: boolean;
  overlappingWith: number[];
  invalidDiscount: boolean;
  messages: string[];
}

interface MockCampaignParticipant {
  id: string;
  name: string;
  handle: string;
  rank: number;
  score: number;
}

const MOCK_CAMPAIGN_PARTICIPANTS: MockCampaignParticipant[] = [
  { id: 'u_01', name: 'Ava Lin', handle: '@avalin', rank: 1, score: 420 },
  { id: 'u_02', name: 'Marcus Chen', handle: '@marcusc', rank: 2, score: 395 },
  { id: 'u_03', name: 'Sofia Patel', handle: '@sofiap', rank: 3, score: 370 },
  { id: 'u_04', name: 'Liam Brooks', handle: '@liamb', rank: 4, score: 345 },
  { id: 'u_05', name: 'Chloe Kim', handle: '@chloek', rank: 5, score: 318 },
  { id: 'u_06', name: 'Noah Rivera', handle: '@noahr', rank: 6, score: 295 },
  { id: 'u_07', name: 'Maya Tran', handle: '@mayat', rank: 7, score: 274 },
  { id: 'u_08', name: 'Ethan Wu', handle: '@ethanw', rank: 8, score: 256 },
  { id: 'u_09', name: 'Zoe Alvarez', handle: '@zoea', rank: 9, score: 240 },
  { id: 'u_10', name: 'Lucas Park', handle: '@lucasp', rank: 10, score: 222 },
  { id: 'u_11', name: 'Hannah Cho', handle: '@hannahc', rank: 11, score: 205 },
  { id: 'u_12', name: 'Owen Miller', handle: '@owenm', rank: 12, score: 192 },
  { id: 'u_13', name: 'Nora Davis', handle: '@norad', rank: 13, score: 180 },
  { id: 'u_14', name: 'Caleb Ross', handle: '@calebr', rank: 14, score: 165 },
  { id: 'u_15', name: 'Ruby Flores', handle: '@rubyf', rank: 15, score: 154 },
  { id: 'u_16', name: 'Julian Ng', handle: '@juliann', rank: 16, score: 142 },
  { id: 'u_17', name: 'Grace Ortiz', handle: '@graceo', rank: 17, score: 130 },
  { id: 'u_18', name: 'Leo Bennett', handle: '@leob', rank: 18, score: 118 },
  { id: 'u_19', name: 'Iris Wang', handle: '@irisw', rank: 19, score: 104 },
  { id: 'u_20', name: 'Henry Zhao', handle: '@henryz', rank: 20, score: 95 },
  { id: 'u_21', name: 'Ella Gomez', handle: '@ellag', rank: 21, score: 82 },
  { id: 'u_22', name: 'Mason Reed', handle: '@masonr', rank: 22, score: 70 },
  { id: 'u_23', name: 'Aria Foster', handle: '@ariaf', rank: 23, score: 58 },
  { id: 'u_24', name: 'Daniel Cruz', handle: '@danielc', rank: 24, score: 45 },
  { id: 'u_25', name: 'Lily Nguyen', handle: '@lilyn', rank: 25, score: 32 },
];

export const CreateCampaignWizard: React.FC<CreateCampaignWizardProps> = ({
  initialCampaign,
  onComplete,
  onGoSettings,
}) => {
  const { activeMerchant, submitCampaignForReview, setActiveSystem } = useTopGo();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitFeedback, setSubmitFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [rewardsAttemptedNext, setRewardsAttemptedNext] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Silent Shop Details payload (auto-populated from active merchant, not shown in Create Campaign UI)
  const shopDetails = {
    storeName: initialCampaign?.shopDetails.storeName || activeMerchant.name,
    branchLocation: initialCampaign?.shopDetails.branchLocation || activeMerchant.address,
    googleMapsUrl:
      initialCampaign?.shopDetails.googleMapsUrl ||
      activeMerchant.mapsUrl ||
      'https://www.google.com/maps/search/?api=1&query=37.7662,-122.4219',
    coordinates: initialCampaign?.shopDetails.coordinates ||
      activeMerchant.coordinates || { lat: 37.7662, lng: -122.4219 },
    contactPhone: initialCampaign?.shopDetails.contactPhone || activeMerchant.phone,
    openingHours: initialCampaign?.shopDetails.openingHours || activeMerchant.openingHours,
    pickupInstructions:
      initialCampaign?.shopDetails.pickupInstructions || activeMerchant.pickupInstructions,
  };

  // Step 2: Campaign Item
  const [campaignItem, setCampaignItem] = useState({
    title: initialCampaign?.campaignItem.title || 'Signature Seasonal Tasting Drop',
    description:
      initialCampaign?.campaignItem.description ||
      'Limited-batch seasonal tasting item crafted fresh in store. Climb the leaderboard or join the random draw to win.',
    retailValue: initialCampaign?.campaignItem.retailValue ?? 28,
    imageUrl: initialCampaign?.campaignItem.imageUrl || PRESET_IMAGES[2].url,
    startDate: initialCampaign?.campaignItem.startDate || '2026-12-20',
    endDate: initialCampaign?.campaignItem.endDate || '2027-01-08',
  });

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCampaignItem((prev) => ({ ...prev, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Step 3A: Rank Rewards
  const [rankRewards, setRankRewards] = useState<RankRewardTier[]>(() => {
    if (initialCampaign?.rankRewards.length) {
      return initialCampaign.rankRewards.slice(0, MAX_RANK_TIERS).map((tier) => {
        const pctMatch = tier.prizeTitle.match(/(\d+)\s*%/i);
        const inferredType: 'Free' | 'Discount' =
          tier.rewardType || (pctMatch ? 'Discount' : 'Free');
        const inferredDiscount =
          inferredType === 'Discount'
            ? tier.discountPercent ?? (pctMatch ? Number(pctMatch[1]) : 30)
            : 100;
        const qty =
          tier.rankFrom >= 1 && tier.rankTo >= tier.rankFrom
            ? tier.rankTo - tier.rankFrom + 1
            : 0;
        return {
          ...tier,
          rewardType: inferredType,
          discountPercent: inferredDiscount,
          quantity: qty,
        };
      });
    }
    return [
      {
        id: 'tier_1',
        rankFrom: 1,
        rankTo: 1,
        rewardType: 'Free',
        discountPercent: 100,
        prizeTitle: 'Free Signature Item',
        retailValue: 28,
        quantity: 1,
      },
      {
        id: 'tier_2',
        rankFrom: 2,
        rankTo: 5,
        rewardType: 'Discount',
        discountPercent: 30,
        prizeTitle: '30% OFF Signature Item',
        retailValue: 28,
        quantity: 4,
      },
      {
        id: 'tier_3',
        rankFrom: 6,
        rankTo: 10,
        rewardType: 'Discount',
        discountPercent: 50,
        prizeTitle: '50% OFF Signature Item',
        retailValue: 28,
        quantity: 5,
      },
    ];
  });

  // Step 3B: Random Draw (combined on Step 3)
  const [randomDraw, setRandomDraw] = useState(() => {
    const initialTitle =
      initialCampaign?.randomDraw.prizeTitle || 'Free Signature Tasting Item';
    const pctMatch = initialTitle.match(/(\d+)\s*%/i);
    return {
      enabled: initialCampaign?.randomDraw.enabled ?? true,
      winnerCount: initialCampaign?.randomDraw.winnerCount ?? 5,
      rewardType: (pctMatch ? 'Discount' : 'Free') as 'Free' | 'Discount',
      discountPercent: pctMatch ? Math.min(99, Math.max(1, Number(pctMatch[1]))) : 30,
      retailValue: initialCampaign?.randomDraw.retailValue ?? 28,
      minScoreToEnter: initialCampaign?.randomDraw.minScoreToEnter ?? 0,
    };
  });

  // Validate Rank Reward Tiers (no rankFrom > rankTo, no overlapping ranges, valid discount %)
  const tierValidations = useMemo<TierValidation[]>(() => {
    return rankRewards.map((tier, idx) => {
      const messages: string[] = [];
      const fromValid = Number.isInteger(tier.rankFrom) && tier.rankFrom >= 1;
      const toValid = Number.isInteger(tier.rankTo) && tier.rankTo >= 1;
      const invalidRange = !fromValid || !toValid || tier.rankFrom > tier.rankTo;

      if (!fromValid || !toValid) {
        messages.push('Rank From and Rank To must be whole numbers of at least 1.');
      } else if (tier.rankFrom > tier.rankTo) {
        messages.push(
          `Rank From (${tier.rankFrom}) cannot be greater than Rank To (${tier.rankTo}).`
        );
      }

      const overlappingWith: number[] = [];
      if (!invalidRange) {
        rankRewards.forEach((other, j) => {
          if (j === idx) return;
          const otherValid =
            Number.isInteger(other.rankFrom) &&
            Number.isInteger(other.rankTo) &&
            other.rankFrom >= 1 &&
            other.rankTo >= other.rankFrom;
          if (!otherValid) return;
          if (tier.rankFrom <= other.rankTo && other.rankFrom <= tier.rankTo) {
            overlappingWith.push(j + 1);
          }
        });
      }

      if (overlappingWith.length > 0) {
        messages.push(
          `Ranking range overlaps with Tier ${overlappingWith.join(', Tier ')}.`
        );
      }

      const invalidDiscount =
        tier.rewardType === 'Discount' &&
        (!tier.discountPercent || tier.discountPercent < 1 || tier.discountPercent > 99);
      if (invalidDiscount) {
        messages.push('Discount percentage must be between 1% and 99%.');
      }

      return {
        invalidRange,
        overlappingWith,
        invalidDiscount,
        messages,
      };
    });
  }, [rankRewards]);

  // Compute Random Draw Eligibility (Mock Data: auto-exclude any participant who won a Rank Reward)
  const eligibleDrawParticipants = useMemo(() => {
    return MOCK_CAMPAIGN_PARTICIPANTS.filter((participant) => {
      const wonRankReward = rankRewards.some(
        (tier) =>
          Number.isInteger(tier.rankFrom) &&
          Number.isInteger(tier.rankTo) &&
          tier.rankFrom >= 1 &&
          tier.rankTo >= tier.rankFrom &&
          participant.rank >= tier.rankFrom &&
          participant.rank <= tier.rankTo
      );
      return !wonRankReward;
    });
  }, [rankRewards]);

  const eligibleParticipantsCount = eligibleDrawParticipants.length;

  const hasRankValidationErrors = tierValidations.some((v) => v.messages.length > 0);

  const randomDrawValidation = useMemo(() => {
    if (!randomDraw.enabled) {
      return {
        invalidWinners: false,
        invalidDiscount: false,
        messages: [] as string[],
      };
    }

    const messages: string[] = [];
    const invalidWinnerNumber =
      !Number.isInteger(randomDraw.winnerCount) || randomDraw.winnerCount < 1;
    const exceedsEligible = randomDraw.winnerCount > eligibleParticipantsCount;
    const invalidWinners = invalidWinnerNumber || exceedsEligible;

    if (invalidWinnerNumber) {
      messages.push('Number of winners must be at least 1.');
    } else if (exceedsEligible) {
      messages.push(
        `Number of winners (${randomDraw.winnerCount}) cannot exceed eligible participants (${eligibleParticipantsCount}).`
      );
    }

    const invalidDiscount =
      randomDraw.rewardType === 'Discount' &&
      (!Number.isInteger(randomDraw.discountPercent) ||
        randomDraw.discountPercent < 1 ||
        randomDraw.discountPercent > 99);
    if (invalidDiscount) {
      messages.push('Discount Value must be between 1% and 99%.');
    }

    return {
      invalidWinners,
      invalidDiscount,
      messages,
    };
  }, [randomDraw, eligibleParticipantsCount]);

  const randomDrawInvalid = randomDrawValidation.messages.length > 0;

  const totalRankRewardQuantity = rankRewards.reduce((sum, tier) => {
    const qty =
      tier.rankFrom >= 1 && tier.rankTo >= tier.rankFrom
        ? tier.rankTo - tier.rankFrom + 1
        : 0;
    return sum + qty;
  }, 0);

  // Strict Business Rule #1: Only Approved and Enabled merchants can access campaign creation
  if (activeMerchant.status !== 'approved' || !activeMerchant.accountEnabled) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Campaign Creation Locked</h1>
          <div className="mt-2 flex items-center justify-center gap-2 text-xs text-slate-500">
            <span>{activeMerchant.name}</span>
            <span aria-hidden="true">·</span>
            <StatusLabel status={activeMerchant.status} />
          </div>
          <p className="text-sm text-slate-600 mt-3 max-w-md mx-auto">
            Only Platform Admin-approved merchants can create campaigns. Unapproved, pending, or
            rejected merchants cannot access the campaign builder.
          </p>
          {activeMerchant.reviewNote && (
            <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 text-left">
              <strong>Platform Review Note:</strong> {activeMerchant.reviewNote}
            </div>
          )}
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onGoSettings}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Review Store Settings
          </button>
          <button
            onClick={() => setActiveSystem('platform_cms')}
            className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
          >
            Open Platform CMS to Approve
          </button>
        </div>
      </div>
    );
  }

  const computeTierPrizeTitle = (
    rewardType: 'Free' | 'Discount',
    discountPercent?: number
  ) => {
    const itemTitle = campaignItem.title.trim() || 'Campaign Item';
    return rewardType === 'Free'
      ? `Free ${itemTitle}`
      : `${discountPercent ?? 30}% OFF ${itemTitle}`;
  };

  const addTier = () => {
    if (rankRewards.length >= MAX_RANK_TIERS) return;
    const maxRankTo = rankRewards.reduce(
      (max, t) => Math.max(max, Number.isFinite(t.rankTo) ? t.rankTo : 0),
      0
    );
    const nextFrom = maxRankTo + 1;
    const nextTo = maxRankTo + 5;
    setRankRewards((prev) => [
      ...prev,
      {
        id: `tier_${Date.now()}`,
        rankFrom: nextFrom,
        rankTo: nextTo,
        rewardType: 'Discount',
        discountPercent: 20,
        prizeTitle: computeTierPrizeTitle('Discount', 20),
        retailValue: campaignItem.retailValue,
        quantity: nextTo - nextFrom + 1,
      },
    ]);
  };

  const removeTier = (id: string) => {
    if (rankRewards.length <= 1) return;
    setRankRewards((prev) => prev.filter((t) => t.id !== id));
  };

  const updateTier = (
    idx: number,
    updater: (tier: RankRewardTier) => RankRewardTier
  ) => {
    setRankRewards((prev) =>
      prev.map((tier, i) => {
        if (i !== idx) return tier;
        const next = updater(tier);
        const type = next.rewardType || 'Free';
        const pct = type === 'Free' ? 100 : next.discountPercent ?? 30;
        const qty =
          Number.isInteger(next.rankFrom) &&
          Number.isInteger(next.rankTo) &&
          next.rankFrom >= 1 &&
          next.rankTo >= next.rankFrom
            ? next.rankTo - next.rankFrom + 1
            : 0;
        return {
          ...next,
          rewardType: type,
          discountPercent: pct,
          quantity: qty,
          retailValue: campaignItem.retailValue,
          prizeTitle: computeTierPrizeTitle(type, pct),
        };
      })
    );
  };

  const handleNextStep = () => {
    if (step === 2) {
      setRewardsAttemptedNext(true);
      if (hasRankValidationErrors || randomDrawInvalid) {
        return;
      }
    }
    setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s));
  };

  const handleSubmit = () => {
    if (hasRankValidationErrors || randomDrawInvalid) {
      setSubmitFeedback({
        ok: false,
        message: 'Please resolve the validation errors in Step 2 before submitting for review.',
      });
      return;
    }

    const normalizedTiers: RankRewardTier[] = rankRewards.map((tier) => {
      const type = tier.rewardType || 'Free';
      const pct = type === 'Free' ? 100 : tier.discountPercent ?? 30;
      const qty = Math.max(1, tier.rankTo - tier.rankFrom + 1);
      return {
        ...tier,
        rewardType: type,
        discountPercent: pct,
        quantity: qty,
        retailValue: campaignItem.retailValue,
        prizeTitle: computeTierPrizeTitle(type, pct),
      };
    });

    const itemTitle = campaignItem.title.trim() || 'Campaign Item';
    const formattedDrawPrizeTitle = randomDraw.enabled
      ? randomDraw.rewardType === 'Discount'
        ? `${randomDraw.discountPercent}% OFF ${itemTitle}`
        : `Free ${itemTitle}`
      : '';

    const result = submitCampaignForReview({
      merchantId: activeMerchant.id,
      shopDetails,
      campaignItem: {
        ...campaignItem,
        itemName: campaignItem.title,
      },
      rankRewards: normalizedTiers,
      randomDraw: randomDraw.enabled
        ? {
            enabled: true,
            prizeTitle: formattedDrawPrizeTitle,
            retailValue: randomDraw.retailValue || campaignItem.retailValue,
            winnerCount: Math.max(1, randomDraw.winnerCount),
            minScoreToEnter: randomDraw.minScoreToEnter,
            drawExecuted: false,
          }
        : {
            enabled: false,
            prizeTitle: '',
            retailValue: 0,
            winnerCount: 0,
            minScoreToEnter: 0,
            drawExecuted: false,
          },
    });

    if (result.ok) {
      setSubmitFeedback({
        ok: true,
        message: 'Campaign submitted! Status is now Pending Review.',
      });
      setTimeout(() => {
        onComplete();
      }, 1100);
    } else {
      setSubmitFeedback({ ok: false, message: result.message });
    }
  };

  const steps = [
    { num: 1, title: 'Campaign Item' },
    { num: 2, title: 'Rank & Draw Rewards' },
    { num: 3, title: 'Review' },
  ] as const;

  const formatTierRankLabel = (tier: RankRewardTier) =>
    tier.rankFrom === tier.rankTo
      ? `Rank ${tier.rankFrom}`
      : `Rank ${tier.rankFrom}–${tier.rankTo}`;

  const formatTierRewardLabel = (tier: RankRewardTier) =>
    tier.rewardType === 'Discount' ? `${tier.discountPercent ?? 30}% OFF` : 'Free';

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create Campaign</h1>
        <p className="text-sm text-slate-600 mt-1">
          Complete all 3 steps and review your campaign details before submitting for Platform Admin approval.
        </p>
      </div>

      {/* 3-Step Progress Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {steps.map((s) => {
            const isCurrent = step === s.num;
            const isDone = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`flex items-center gap-2.5 p-2.5 rounded-lg text-left transition-colors ${
                  isCurrent
                    ? 'bg-orange-50 text-orange-800 border border-orange-200'
                    : isDone
                    ? 'bg-slate-50 text-slate-800 hover:bg-slate-100'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 font-mono ${
                    isCurrent
                      ? 'bg-orange-600 text-white'
                      : isDone
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : s.num}
                </span>
                <span className="text-xs font-semibold whitespace-nowrap truncate">{s.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        {/* STEP 1: CAMPAIGN ITEM */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">01. Campaign Item</h2>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Campaign Title
              </label>
              <input
                type="text"
                value={campaignItem.title}
                onChange={(e) => setCampaignItem({ ...campaignItem, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={campaignItem.description}
                onChange={(e) => setCampaignItem({ ...campaignItem, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Retail Value ($)
                </label>
                <input
                  type="number"
                  min={1}
                  value={campaignItem.retailValue}
                  onChange={(e) =>
                    setCampaignItem({ ...campaignItem, retailValue: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Start Date</label>
                <input
                  type="date"
                  value={campaignItem.startDate}
                  onChange={(e) => setCampaignItem({ ...campaignItem, startDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">End Date</label>
                <input
                  type="date"
                  value={campaignItem.endDate}
                  onChange={(e) => setCampaignItem({ ...campaignItem, endDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Product Photography
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />

              <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 bg-slate-50/60 flex flex-col sm:flex-row items-center gap-4">
                {campaignItem.imageUrl ? (
                  <div className="w-28 h-24 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0 relative">
                    <MediaFallback
                      src={campaignItem.imageUrl}
                      alt={campaignItem.title}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCampaignItem({ ...campaignItem, imageUrl: '' });
                        setUploadedFileName(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      title="Remove image"
                      className="absolute top-1 right-1 p-1 bg-slate-900/70 hover:bg-slate-900 text-white rounded-full"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="w-28 h-24 rounded-lg border border-slate-200 bg-white shrink-0 flex items-center justify-center text-slate-400">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                )}

                <div className="flex-1 text-center sm:text-left space-y-2">
                  <div className="text-xs font-semibold text-slate-900">
                    {uploadedFileName
                      ? `Uploaded: ${uploadedFileName}`
                      : campaignItem.imageUrl
                      ? 'Campaign product photo ready'
                      : 'Upload campaign product image'}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    JPG, PNG, SVG, or WebP recommended (square or 4:3).
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{campaignItem.imageUrl ? 'Upload New Photo' : 'Upload Photo'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: RANK REWARDS + RANDOM DRAW */}
        {step === 2 && (
          <div className="space-y-8">
            {/* Section 1: Rank Rewards */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-orange-600" />
                    <h2 className="text-base font-semibold text-slate-900">
                      02. Rank Rewards
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure up to {MAX_RANK_TIERS} ranking tiers. Reward quantities calculate automatically from each rank range.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md font-mono">
                    {rankRewards.length}/{MAX_RANK_TIERS} Tiers · {totalRankRewardQuantity} Total Qty
                  </span>
                  <button
                    type="button"
                    onClick={addTier}
                    disabled={rankRewards.length >= MAX_RANK_TIERS}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Tier</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {rankRewards.map((tier, idx) => {
                  const validation = tierValidations[idx];
                  const hasError = validation.messages.length > 0;
                  const calculatedQty =
                    tier.rankFrom >= 1 && tier.rankTo >= tier.rankFrom
                      ? tier.rankTo - tier.rankFrom + 1
                      : 0;

                  return (
                    <div
                      key={tier.id}
                      className={`p-4 rounded-xl border transition-colors space-y-3 ${
                        hasError
                          ? 'border-rose-300 bg-rose-50/40'
                          : 'border-slate-200 bg-slate-50/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-700">
                            Tier {idx + 1}
                          </span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs font-semibold text-orange-600">
                            {!validation.invalidRange
                              ? `${formatTierRankLabel(tier)}: ${formatTierRewardLabel(tier)}`
                              : 'Invalid range'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeTier(tier.id)}
                          disabled={rankRewards.length <= 1}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600 disabled:opacity-40 disabled:hover:text-slate-500 transition-colors"
                          aria-label={`Remove Tier ${idx + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
                        <div className="col-span-1 sm:col-span-2">
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Rank From
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={tier.rankFrom}
                            onChange={(e) => {
                              const val = Math.floor(Number(e.target.value));
                              updateTier(idx, (t) => ({ ...t, rankFrom: val }));
                            }}
                            className={`w-full px-2.5 py-2 text-sm font-mono bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
                              validation.invalidRange || validation.overlappingWith.length > 0
                                ? 'border-rose-400'
                                : 'border-slate-200'
                            }`}
                          />
                        </div>

                        <div className="col-span-1 sm:col-span-2">
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Rank To
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={tier.rankTo}
                            onChange={(e) => {
                              const val = Math.floor(Number(e.target.value));
                              updateTier(idx, (t) => ({ ...t, rankTo: val }));
                            }}
                            className={`w-full px-2.5 py-2 text-sm font-mono bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
                              validation.invalidRange || validation.overlappingWith.length > 0
                                ? 'border-rose-400'
                                : 'border-slate-200'
                            }`}
                          />
                        </div>

                        <div className="col-span-2 sm:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Reward Type
                          </label>
                          <select
                            aria-label={`Tier ${idx + 1} Reward Type`}
                            value={tier.rewardType || 'Free'}
                            onChange={(e) => {
                              const nextType = e.target.value as 'Free' | 'Discount';
                              updateTier(idx, (t) => ({
                                ...t,
                                rewardType: nextType,
                                discountPercent:
                                  nextType === 'Free'
                                    ? 100
                                    : t.discountPercent && t.discountPercent < 100
                                    ? t.discountPercent
                                    : 30,
                              }));
                            }}
                            className="w-full px-2.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                          >
                            <option value="Free">Free</option>
                            <option value="Discount">Discount</option>
                          </select>
                        </div>

                        {tier.rewardType === 'Discount' ? (
                          <div className="col-span-1 sm:col-span-2">
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Discount (%)
                            </label>
                            <div className="relative">
                              <input
                                type="number"
                                min={1}
                                max={99}
                                value={tier.discountPercent ?? 30}
                                onChange={(e) => {
                                  const val = Math.floor(Number(e.target.value));
                                  updateTier(idx, (t) => ({ ...t, discountPercent: val }));
                                }}
                                className={`w-full pl-2.5 pr-7 py-2 text-sm font-mono bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
                                  validation.invalidDiscount
                                    ? 'border-rose-400'
                                    : 'border-slate-200'
                                }`}
                              />
                              <span className="text-xs font-mono text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2">
                                %
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="hidden sm:block sm:col-span-2" />
                        )}

                        <div className="col-span-1 sm:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Reward Quantity (Auto)
                          </label>
                          <div className="px-3 py-2 text-sm font-mono font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg tabular-nums">
                            {calculatedQty} {calculatedQty === 1 ? 'winner' : 'winners'}
                          </div>
                        </div>
                      </div>

                      {hasError && (
                        <div className="flex items-start gap-1.5 text-xs text-rose-700 pt-0.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            {validation.messages.map((msg, mIdx) => (
                              <div key={mIdx}>{msg}</div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {rewardsAttemptedNext && hasRankValidationErrors && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>
                    Please fix the ranking range or discount errors above before continuing to Review.
                  </span>
                </div>
              )}
            </div>

            <hr className="border-slate-200" />

            {/* Section 2: Random Draw */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-orange-600" />
                    <h2 className="text-base font-semibold text-slate-900">Random Draw</h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Give participants outside top ranking tiers a chance to win via lucky draw.
                  </p>
                </div>

                {/* Enable / Disable Toggle */}
                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100 w-fit">
                  <button
                    type="button"
                    onClick={() => setRandomDraw((prev) => ({ ...prev, enabled: true }))}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      randomDraw.enabled
                        ? 'bg-orange-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Enable
                  </button>
                  <button
                    type="button"
                    onClick={() => setRandomDraw((prev) => ({ ...prev, enabled: false }))}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      !randomDraw.enabled
                        ? 'bg-slate-700 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Disable
                  </button>
                </div>
              </div>

              {randomDraw.enabled && (
                <div
                  className={`p-4 rounded-xl border space-y-4 transition-colors ${
                    randomDrawInvalid
                      ? 'border-rose-300 bg-rose-50/40'
                      : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Number of Winners (Max {eligibleParticipantsCount})
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={randomDraw.winnerCount}
                        onChange={(e) => {
                          const val = Math.floor(Number(e.target.value));
                          setRandomDraw((prev) => ({
                            ...prev,
                            winnerCount: val,
                          }));
                        }}
                        className={`w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
                          randomDrawValidation.invalidWinners
                            ? 'border-rose-400'
                            : 'border-slate-200'
                        }`}
                      />
                    </div>

                    <div
                      className={
                        randomDraw.rewardType === 'Discount'
                          ? 'sm:col-span-4'
                          : 'sm:col-span-8'
                      }
                    >
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Reward Type
                      </label>
                      <select
                        aria-label="Random Draw Reward Type"
                        value={randomDraw.rewardType}
                        onChange={(e) => {
                          const nextType = e.target.value as 'Free' | 'Discount';
                          setRandomDraw((prev) => ({
                            ...prev,
                            rewardType: nextType,
                            discountPercent:
                              nextType === 'Discount'
                                ? prev.discountPercent >= 1 && prev.discountPercent <= 99
                                  ? prev.discountPercent
                                  : 30
                                : prev.discountPercent,
                          }));
                        }}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                      >
                        <option value="Free">Free</option>
                        <option value="Discount">Discount</option>
                      </select>
                    </div>

                    {randomDraw.rewardType === 'Discount' && (
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Discount Value (%)
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min={1}
                            max={99}
                            placeholder="e.g. 20, 30, 50"
                            value={randomDraw.discountPercent}
                            onChange={(e) => {
                              const val = Math.floor(Number(e.target.value));
                              setRandomDraw((prev) => ({
                                ...prev,
                                discountPercent: val,
                              }));
                            }}
                            className={`w-full pl-3 pr-7 py-2 text-sm font-mono bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
                              randomDrawValidation.invalidDiscount
                                ? 'border-rose-400'
                                : 'border-slate-200'
                            }`}
                          />
                          <span className="text-xs font-mono text-slate-400 absolute right-3 top-1/2 -translate-y-1/2">
                            %
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {randomDrawValidation.messages.length > 0 &&
                    (rewardsAttemptedNext ||
                      randomDrawValidation.invalidWinners ||
                      randomDrawValidation.invalidDiscount) && (
                      <div className="flex items-start gap-1.5 text-xs text-rose-700 pt-0.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          {randomDrawValidation.messages.map((msg, mIdx) => (
                            <div key={mIdx}>{msg}</div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: REVIEW */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">03. Review Campaign</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verify all campaign information below before submitting for Platform Admin review.
                </p>
              </div>
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200 w-fit">
                Status on Submit: Pending Review
              </span>
            </div>

            {(hasRankValidationErrors || randomDrawInvalid) && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>
                    Step 2 (Rank & Draw Rewards) has invalid or incomplete fields.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-2.5 py-1 text-xs font-semibold bg-white border border-rose-200 rounded-md text-rose-700 hover:bg-rose-100 shrink-0"
                >
                  Fix in Step 2
                </button>
              </div>
            )}

            {/* Summary 1: Campaign Item & Campaign Period */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Package className="w-4 h-4 text-orange-600" />
                    <span>Campaign Item</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <div className="w-24 h-20 rounded-lg overflow-hidden border border-slate-200 bg-white shrink-0">
                    <MediaFallback
                      src={campaignItem.imageUrl}
                      alt={campaignItem.title}
                      className="w-full h-full object-cover"
                      fallbackLabel={campaignItem.title}
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-semibold text-slate-900">{campaignItem.title}</div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {campaignItem.description}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Calendar className="w-4 h-4 text-orange-600" />
                    <span>Campaign Period</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Start Date</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {campaignItem.startDate}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">End Date</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {campaignItem.endDate}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 pt-1 border-t border-slate-100">
                    <dt className="text-slate-500">Retail Value</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      ${campaignItem.retailValue}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Summary 2: Rank Rewards & Random Draw */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Rank Rewards Summary */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Trophy className="w-4 h-4 text-orange-600" />
                    <span>Rank Rewards ({totalRankRewardQuantity} Winners)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-white overflow-hidden">
                  {rankRewards.map((tier, idx) => {
                    const qty =
                      tier.rankFrom >= 1 && tier.rankTo >= tier.rankFrom
                        ? tier.rankTo - tier.rankFrom + 1
                        : 0;
                    return (
                      <div
                        key={tier.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-400">#{idx + 1}</span>
                          <span className="font-semibold text-slate-800">
                            {formatTierRankLabel(tier)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-700 font-semibold">
                            {formatTierRewardLabel(tier)}
                          </span>
                          <span className="font-mono text-slate-600">Qty: {qty}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Random Draw Summary */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <Sparkles className="w-4 h-4 text-orange-600" />
                    <span>Random Draw</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>

                {randomDraw.enabled ? (
                  <dl className="space-y-1.5 text-xs">
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Status</dt>
                      <dd className="font-semibold text-emerald-700">Enabled</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Eligible Participants</dt>
                      <dd className="font-mono font-semibold text-slate-900">
                        {eligibleParticipantsCount}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Number of Winners</dt>
                      <dd className="font-mono font-semibold text-slate-900">
                        {randomDraw.winnerCount}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Reward Type</dt>
                      <dd className="font-semibold text-orange-700">{randomDraw.rewardType}</dd>
                    </div>
                    {randomDraw.rewardType === 'Discount' && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-slate-500">Discount Value</dt>
                        <dd className="font-mono font-semibold text-orange-700">
                          {randomDraw.discountPercent}% OFF
                        </dd>
                      </div>
                    )}
                  </dl>
                ) : (
                  <div className="text-xs text-slate-500 py-2">
                    Disabled — Excluded from this campaign.
                  </div>
                )}
              </div>
            </div>

            {submitFeedback && (
              <div
                className={`p-3 rounded-lg text-xs font-medium border ${
                  submitFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {submitFeedback.message}
              </div>
            )}
          </div>
        )}

        {/* Wizard Footer Navigation */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
            >
              <span>Next Step</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={hasRankValidationErrors || randomDrawInvalid}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 rounded-lg transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Submit for Review</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
