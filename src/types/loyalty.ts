// Independent Loyalty Management Data Models
// Completely separated from Vote Score and Campaign Coupon models.

export type LoyaltyPointsIcon = 'coins' | 'star' | 'sparkles' | 'gem' | 'crown';

export interface LoyaltySettings {
  enabled: boolean;
  pointsName: string;
  pointsIcon: LoyaltyPointsIcon;
  expirationPolicy: 'no_expiration'; // Platform Points never expire
  dailyEarningLimit: number;
  maxPointsPerUser: number;
  membershipEnabled: boolean;
}

export interface DailyCheckinDayReward {
  day: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  points: number;
}

export interface DailyCheckinConfig {
  enabled: boolean;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  eligibleUsers: 'all' | 'verified' | 'members';
  userGroups: string[];
  timezone: 'GMT+7'; // GMT+7 Cambodia
  oneCheckinPerDay: true;
  schedule: DailyCheckinDayReward[]; // 7-day schedule only, no bonus fields
  repeatCycle: true; // After Day 7, restart from Day 1
  missedDayReset: true; // Missing 1 day resets next check-in to Day 1
}

export type LoyaltyEarningMethodKey =
  | 'daily_checkin'
  | 'write_review'
  | 'upload_photos'
  | 'complete_booking'
  | 'referral'
  | 'campaign';

export interface LoyaltyEarningMethod {
  id: string;
  key: LoyaltyEarningMethodKey;
  name: string;
  description: string;
  enabled: boolean;
  pointsAmount: number;
  dailyLimit: number; // Max times or points per day
  maxEarningCount: number; // Lifetime or campaign cap (0 = unlimited)
  eligibility: string;
  conditions: string;
}

export interface LoyaltyCheckinRecord {
  id: string;
  userId: string;
  userName: string;
  checkinDate: string; // YYYY-MM-DD (GMT+7)
  checkinDay: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  pointsEarned: number;
  currentStreak: number;
  status: 'completed';
}

export interface LoyaltyUserProfile {
  userId: string;
  userName: string;
  phone: string;
  email: string;
  platformPointsBalance: number;
  totalPointsEarned: number;
  totalPointsRedeemed: number;
  membershipLevelId: string;
  accountStatus: 'active' | 'suspended';
  currentStreak: number;
  lastCheckinDate: string | null; // YYYY-MM-DD (GMT+7)
  lastCheckinDay: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  joinedDate: string;
}

export type LoyaltyTransactionType =
  | 'daily_checkin'
  | 'write_review'
  | 'upload_photos'
  | 'complete_booking'
  | 'referral'
  | 'campaign_reward'
  | 'reward_redemption'
  | 'manual_add'
  | 'manual_deduct';

export interface LoyaltyTransaction {
  id: string;
  userId: string;
  userName: string;
  transactionType: LoyaltyTransactionType;
  label: string;
  pointsIn: number;
  pointsOut: number;
  previousBalance: number;
  newBalance: number;
  date: string; // ISO string
  status: 'completed' | 'reversed';
  adminName?: string;
  reason?: string;
}

export interface LoyaltyMembershipLevel {
  id: string;
  name: string;
  requiredPoints: number;
  benefits: string[];
  displayOrder: number;
  enabled: boolean;
  color: 'slate' | 'amber' | 'orange' | 'emerald';
}

export type LoyaltyRewardStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'inactive';

export interface LoyaltyReward {
  id: string;
  merchantId: string;
  merchantName: string;
  name: string;
  description: string;
  imageUrl: string;
  category: string;
  originalPrice: number;
  requiredPoints: number;
  totalQuantity: number;
  availableQuantity: number;
  redemptionCount: number;
  validFrom: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD
  applicableBranches: string;
  howToRedeem: string;
  status: LoyaltyRewardStatus;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type LoyaltyVoucherStatus = 'available' | 'redeemed' | 'expired';

export interface LoyaltyVoucher {
  id: string;
  code: string; // e.g., LY-KP4821 (distinct from TG-* campaign coupons)
  qrPayload: string;
  userId: string;
  userName: string;
  merchantId: string;
  merchantName: string;
  rewardId: string;
  rewardName: string;
  rewardImageUrl: string;
  pointsUsed: number;
  createdAt: string; // ISO string
  expiryDate: string; // YYYY-MM-DD
  status: LoyaltyVoucherStatus;
  redeemedAt?: string;
  redeemedBy?: string;
}
