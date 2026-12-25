import { Campaign, LeaderboardEntry, RandomDrawConfig, RankRewardTier } from '../../types/topgo';

export type MerchantAppTab = 'home' | 'campaigns' | 'create' | 'coupons' | 'analytics' | 'profile';

export type CampaignListTab =
  | 'all'
  | 'draft'
  | 'pending_review'
  | 'revision_requested'
  | 'approved'
  | 'published'
  | 'ongoing'
  | 'ended';

export const CAMPAIGN_IMAGE_PRESETS: { label: string; url: string }[] = [
  { label: 'Iced Latte & Croissant', url: './src/assets/images/reward_iced_latte_croissant_1797576852994.jpg' },
  { label: 'Signature Espresso', url: './src/assets/images/reward_espresso_drink_1797576853672.jpg' },
  { label: 'Ceremonial Matcha', url: './src/assets/images/reward_matcha_latte_1797576856465.jpg' },
  { label: 'Botanical Serum', url: './src/assets/images/reward_botanical_serum_1797576856564.jpg' },
  { label: 'Artisan Coffee', url: './src/assets/images/campaign_artisan_coffee.svg' },
  { label: 'Sourdough Bakery', url: './src/assets/images/campaign_sourdough_bakery.svg' },
  { label: 'Wireless Earbuds', url: './src/assets/images/campaign_wireless_earbuds.svg' },
];

export const toIsoDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const toDateTimeLocal = (value: string, defaultTime: string = '01:00'): string => {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) {
    return value.slice(0, 16);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${value}T${defaultTime}`;
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${toIsoDate(d)}T${hh}:${mm}`;
};

export const formatDateTimeDisplay = (value: string, defaultTime?: string): string => {
  if (!value) return '—';
  const hasTime = /T\d{2}:\d{2}/.test(value);
  const normalized =
    !hasTime && defaultTime && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? `${value}T${defaultTime}`
      : value.length === 10
        ? `${value}T00:00:00`
        : value;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return value;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  if (!hasTime && !defaultTime) return `${day}/${month}/${year}`;
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const suffix = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12 || 12;
  return `${day}/${month}/${year} ${hours}:${minutes} ${suffix}`;
};

export const formatCampaignPeriod = (startDate: string, endDate: string): string => {
  if (!startDate && !endDate) return '—';
  return `${formatDateTimeDisplay(startDate, '01:00')} – ${formatDateTimeDisplay(endDate, '23:59')}`;
};

export const formatDateShort = (iso: string): string => {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  const datePart = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  if (!/T\d{2}:\d{2}/.test(iso)) return datePart;
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const suffix = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12 || 12;
  return `${datePart}, ${hours}:${minutes} ${suffix}`;
};

export const formatCurrency = (amount: number): string =>
  Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;

export const getTierRewardLabel = (tier: RankRewardTier): string => {
  if (tier.rewardType === 'Discount') {
    return `${tier.discountPercent ?? 50}% OFF`;
  }
  if (tier.rewardType === 'Free') return 'Free';
  const m = tier.prizeTitle.match(/(\d+)\s*%/i);
  return m ? `${m[1]}% OFF` : 'Free';
};

export const getRandomDrawRewardLabel = (draw: RandomDrawConfig): string => {
  if (draw.rewardType === 'Discount') {
    return `${draw.discountPercent ?? 50}% OFF`;
  }
  if (draw.rewardType === 'Free') return 'Free';
  const m = (draw.prizeTitle || '').match(/(\d+)\s*%/i);
  return m ? `${m[1]}% OFF` : 'Free';
};

export const getCampaignPrimaryStatus = (
  camp: Campaign,
  todayStr: string = toIsoDate(new Date())
): {
  key: 'draft' | 'pending_review' | 'revision_requested' | 'rejected' | 'approved' | 'ongoing' | 'ended';
  label: string;
  colorClass: string;
} => {
  if (camp.status === 'draft') {
    return { key: 'draft', label: 'Draft', colorClass: 'text-slate-600' };
  }
  if (camp.status === 'pending_review') {
    return { key: 'pending_review', label: 'Pending Review', colorClass: 'text-orange-700' };
  }
  if (camp.status === 'revision_requested') {
    return { key: 'revision_requested', label: 'Revision Required', colorClass: 'text-amber-700' };
  }
  if (camp.status === 'rejected') {
    return { key: 'rejected', label: 'Revision Required', colorClass: 'text-rose-700' };
  }
  const startDay = camp.campaignItem.startDate.slice(0, 10);
  const endDay = camp.campaignItem.endDate.slice(0, 10);
  if (camp.status === 'ended' || todayStr > endDay) {
    return { key: 'ended', label: 'Ended', colorClass: 'text-slate-500' };
  }
  if (camp.status === 'upcoming' || todayStr < startDay) {
    return { key: 'approved', label: 'Approved · Published', colorClass: 'text-sky-700' };
  }
  return { key: 'ongoing', label: 'Ongoing', colorClass: 'text-emerald-700' };
};

export const matchesCampaignTab = (
  camp: Campaign,
  tab: CampaignListTab,
  todayStr: string = toIsoDate(new Date())
): boolean => {
  if (tab === 'all') return true;
  const st = getCampaignPrimaryStatus(camp, todayStr).key;
  if (tab === 'draft') return st === 'draft';
  if (tab === 'pending_review') return st === 'pending_review';
  if (tab === 'revision_requested') return st === 'revision_requested' || st === 'rejected';
  if (tab === 'approved') return st === 'approved' || st === 'ongoing' || st === 'ended';
  if (tab === 'published') return st === 'approved' || st === 'ongoing' || st === 'ended';
  if (tab === 'ongoing') return st === 'ongoing';
  if (tab === 'ended') return st === 'ended';
  return true;
};

/**
 * Standard competition ranking (1, 2, 2, 4):
 * Tied participants receive the exact same rank, and the next rank skips accordingly.
 */
export interface RankedParticipant extends LeaderboardEntry {
  rank: number;
  isTied: boolean;
}

export const assignCompetitionRanks = (entries: LeaderboardEntry[]): RankedParticipant[] => {
  const sorted = [...entries].sort((a, b) => b.score - a.score);
  const scoreCounts = new Map<number, number>();
  sorted.forEach((e) => scoreCounts.set(e.score, (scoreCounts.get(e.score) || 0) + 1));

  let currentRank = 1;
  return sorted.map((entry, idx) => {
    if (idx > 0 && entry.score < sorted[idx - 1].score) {
      currentRank = idx + 1;
    }
    return {
      ...entry,
      rank: currentRank,
      isTied: (scoreCounts.get(entry.score) || 0) > 1,
    };
  });
};

export const estimateTotalRankWinners = (camp: Campaign): number => {
  if (camp.rankRewardsEnabled === false) return 0;
  return camp.rankRewards.reduce(
    (sum, t) => sum + Math.max(0, t.rankTo - t.rankFrom + 1),
    0
  );
};
