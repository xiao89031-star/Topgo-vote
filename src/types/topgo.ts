export type SystemMode = 'platform_cms' | 'merchant_console' | 'merchant_app' | 'user_app';

export type MerchantStatus = 'pending' | 'approved' | 'rejected' | 'disabled';

export type MerchantActivityType =
  | 'Application Submitted'
  | 'Approved'
  | 'Rejected'
  | 'Disabled'
  | 'Enabled';

export interface MerchantActivityRecord {
  id: string;
  activity: MerchantActivityType;
  performedBy: string;
  dateTime: string; // ISO string
  reason: string;
}

export type CampaignStatus =
  | 'draft'
  | 'pending_review'
  | 'revision_requested'
  | 'rejected'
  | 'upcoming'
  | 'live'
  | 'ended'
  | 'cancelled';

export type CouponStatus = 'active' | 'redeemed' | 'expired' | 'revoked';

export interface ClaimableReward {
  id: string;
  campaignId: string;
  campaignTitle: string;
  merchantId: string;
  merchantName: string;
  merchantAddress: string;
  merchantLogoUrl: string;
  pickupInstructions: string;
  userId: string;
  prizeTitle: string;
  rewardDescription: string;
  rewardImageUrl: string;
  rewardSource: 'Rank Reward' | 'Random Draw';
  rankAchieved?: number;
  rewardType: 'Free' | 'Discount';
  originalPrice: number;
  discountPercent: number;
  wonAt: string; // ISO string
  claimed: boolean;
  claimedCouponId?: string;
}

export type CooperationStatus = 'new' | 'negotiating' | 'partnered' | 'rejected' | 'on_hold';

export interface ApplicationNote {
  id: string;
  author: string;
  note: string;
  createdAt: string;
}

export interface CampaignApplication {
  id: string;
  cooperationStatus: CooperationStatus;
  submittedAt: string;
  updatedAt: string;
  shopInfo: {
    logoUrl: string;
    shopName: string;
    ownerName: string;
    email: string;
    phone: string;
    category: Merchant['category'];
    address: string;
    openingHours: string;
    mapsUrl: string;
    coordinates: { lat: number; lng: number };
    pickupInstructions: string;
  };
  campaignProposal: {
    title: string;
    itemName: string;
    description: string;
    retailValue: number;
    imageUrl: string;
    startDate: string;
    endDate: string;
    rankRewards: RankRewardTier[];
    randomDraw: RandomDrawConfig;
  };
  notes: ApplicationNote[];
  linkedMerchantId?: string;
  linkedCampaignId?: string;
}

export type AdminRole = 'Super Admin' | 'Campaign Reviewer' | 'Merchant Ops' | 'Analyst';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'active' | 'invited' | 'disabled';
  lastActive: string;
  region: string;
}

export interface Merchant {
  id: string;
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  category: 'Coffee & Cafe' | 'Bakery & Dining' | 'Tea & Beverage' | 'Tech & Audio' | 'Beauty & Care';
  address: string;
  openingHours: string;
  registrationNumber: string;
  avatarUrl: string;
  mapsUrl: string;
  coordinates: { lat: number; lng: number };
  status: MerchantStatus;
  accountEnabled: boolean;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  pickupInstructions: string;
  activityHistory: MerchantActivityRecord[];
}

export interface RankRewardTier {
  id: string;
  rankFrom: number;
  rankTo: number;
  prizeTitle: string;
  retailValue: number;
  quantity: number;
  rewardType?: 'Free' | 'Discount';
  discountPercent?: number;
}

export interface RandomDrawWinnerRecord {
  userId: string;
  userName: string;
  originalRank: number;
  score: number;
  prizeTitle: string;
  rewardId?: string;
  couponId?: string;
  couponCode?: string;
}

export interface RandomDrawConfig {
  enabled: boolean;
  prizeTitle: string;
  imageUrl?: string;
  retailValue: number;
  winnerCount: number;
  minScoreToEnter: number;
  drawExecuted: boolean;
  rewardType?: 'Free' | 'Discount';
  discountPercent?: number;
  drawResults?: RandomDrawWinnerRecord[];
}

export type CampaignActivityType = 'rank' | 'points_redemption';

export interface PointsRedemptionRecord {
  id: string;
  userId: string;
  userName: string;
  userHandle: string;
  pointsUsed: number;
  couponCode: string;
  couponStatus: CouponStatus;
  redeemedAt: string; // ISO string
}

export interface PointsRedemptionCouponSummary {
  issued: number;
  available: number;
  redeemed: number;
  expired: number;
  revoked: number;
}

export interface PointsRedemptionConfig {
  rewardItemName: string;
  rewardType?: 'Free' | 'Discount';
  discountPercent?: number;
  requiredPoints: number;
  originalPrice?: number;
  availableQuantity: number;
  totalRedeemed: number;
  couponValidityDays?: number;
  couponNotes?: string;
  couponSummary?: PointsRedemptionCouponSummary;
  redemptionRecords?: PointsRedemptionRecord[];
}

export interface Campaign {
  id: string;
  merchantId: string;
  merchantName: string;
  category: Merchant['category'];
  activityType?: CampaignActivityType; // Defaults to 'rank'
  status: CampaignStatus;
  isEnabled?: boolean; // Defaults to true; false = paused/disabled early by merchant
  disabledAt?: string;
  disabledBy?: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewNote?: string;
  // Step 1: Shop Details
  shopDetails: {
    storeName: string;
    branchLocation: string;
    googleMapsUrl?: string;
    coordinates?: { lat: number; lng: number };
    contactPhone: string;
    openingHours: string;
    pickupInstructions: string;
  };
  // Step 2: Campaign Item
  campaignItem: {
    title: string;
    itemName: string;
    description: string;
    retailValue: number;
    imageUrl: string;
    startDate: string;
    endDate: string;
  };
  // Step 3: Rank Rewards
  rankRewardsEnabled?: boolean;
  rankRewards: RankRewardTier[];
  // Step 4: Random Draw
  randomDraw: RandomDrawConfig;
  // Optional: Points Redemption configuration (used when activityType === 'points_redemption')
  pointsRedemption?: PointsRedemptionConfig;
  // Live engagement metrics
  totalParticipants: number;
  drawEntrantIds: string[];
}

export interface LeaderboardEntry {
  id: string;
  campaignId: string;
  userId: string;
  userName: string;
  userHandle: string;
  score: number;
  boostedAt: string;
}

export interface CampaignComment {
  id: string;
  campaignId: string;
  campaignTitle: string;
  userId: string;
  userName: string;
  text: string;
  mediaUrls: string[];
  earnedScore: number;
  baseScoreEarned?: number;
  isDeleted?: boolean;
  withinDailyLimit: boolean;
  dailyLimitSnapshot: number;
  createdAt: string; // ISO timestamp
}

export interface ScoreSettings {
  registrationScore: number;
  hourlyScore: number;
  hourlyCooldownMinutes: number;
  inviteScore: number;
  maxDailyInvitesEnabled: boolean;
  maxDailyInvites: number;
  commentScoringEnabled: boolean;
  commentScore: number;
  dailyCommentLimit: number; // Max scored campaigns per user per day
  minBoostScore: number; // Minimum scores required per Boost Rank action
}

export interface RewardSettings {
  globalCouponValidityDays: number; // Globally controlled by Platform Admin
  couponCodePrefix: string;
  allowMerchantOverride: false; // Explicitly non-overridable by merchants
  maxRankRewardTiers: number;
  requirePlatformReviewBeforeLive: true;
}

export interface Coupon {
  id: string;
  code: string;
  campaignId: string;
  campaignTitle: string;
  merchantId: string;
  merchantName: string;
  merchantAddress: string;
  userId: string;
  userName: string;
  customerHandle?: string;
  customerEmail?: string;
  customerPhone?: string;
  prizeTitle: string;
  rewardImageUrl: string;
  rewardSource: 'Rank Reward' | 'Random Draw';
  rankAchieved?: number;
  rewardType: 'Free' | 'Discount';
  originalPrice: number;
  discountPercent: number;
  discountAmount: number;
  finalPayment: number;
  status: CouponStatus;
  issuedAt: string; // ISO string
  redeemedAt?: string;
  redeemedBy?: string;
  redeemedByMerchant?: string;
  revokedAt?: string;
  revokedBy?: string;
  revokeReason?: string;
  forcedExpired?: boolean; // For demo expired coupon testing
}

export interface ScoreTransaction {
  id: string;
  userId: string;
  type: 'registration' | 'hourly' | 'comment' | 'media_bonus' | 'invite' | 'boost_spend';
  label: string;
  campaignTitle?: string;
  amount: number; // positive or negative
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  email: string;
  referralCode: string;
  scoreBalance: number;
  invitesAccepted: number;
  lastHourlyClaimAt: string | null;
  lastCommentAt: string | null;
  joinedCampaignIds: string[];
}
