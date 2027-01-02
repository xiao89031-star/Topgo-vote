import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  DailyCheckinConfig,
  LoyaltyCheckinRecord,
  LoyaltyEarningMethod,
  LoyaltyMembershipLevel,
  LoyaltyReward,
  LoyaltyRewardStatus,
  LoyaltySettings,
  LoyaltyTransaction,
  LoyaltyUserProfile,
  LoyaltyVoucher,
} from '../types/loyalty';
import {
  getCambodiaDateIso,
  INITIAL_DAILY_CHECKIN_CONFIG,
  INITIAL_LOYALTY_CHECKIN_RECORDS,
  INITIAL_LOYALTY_EARNING_METHODS,
  INITIAL_LOYALTY_MEMBERSHIP_LEVELS,
  INITIAL_LOYALTY_REWARDS,
  INITIAL_LOYALTY_SETTINGS,
  INITIAL_LOYALTY_TRANSACTIONS,
  INITIAL_LOYALTY_USERS,
  INITIAL_LOYALTY_VOUCHERS,
} from '../data/loyaltyInitialData';

interface ActionResult {
  ok: boolean;
  message: string;
}

interface AdjustPointsPayload {
  userId: string;
  adjustmentType: 'add' | 'deduct';
  amount: number;
  reason: string;
  adminName: string;
}

interface SaveRewardPayload {
  id?: string;
  merchantId: string;
  merchantName: string;
  name: string;
  description: string;
  imageUrl: string;
  category: string;
  originalPrice: number;
  requiredPoints: number;
  totalQuantity: number;
  validFrom: string;
  validUntil: string;
  applicableBranches: string;
  howToRedeem: string;
  submitForApproval: boolean;
}

interface VerifyVoucherResult {
  ok: boolean;
  message: string;
  voucher?: LoyaltyVoucher;
}

interface RedeemRewardResult extends ActionResult {
  voucher?: LoyaltyVoucher;
}

interface LoyaltyContextValue {
  settings: LoyaltySettings;
  checkinConfig: DailyCheckinConfig;
  earningMethods: LoyaltyEarningMethod[];
  checkinRecords: LoyaltyCheckinRecord[];
  loyaltyUsers: LoyaltyUserProfile[];
  transactions: LoyaltyTransaction[];
  membershipLevels: LoyaltyMembershipLevel[];
  rewards: LoyaltyReward[];
  vouchers: LoyaltyVoucher[];
  cambodiaToday: string;

  updateSettings: (next: LoyaltySettings) => void;
  updateCheckinConfig: (next: DailyCheckinConfig) => void;
  updateEarningMethod: (id: string, patch: Partial<LoyaltyEarningMethod>) => void;

  getLevelForPoints: (totalEarned: number) => LoyaltyMembershipLevel | undefined;
  getNextLevelForPoints: (totalEarned: number) => LoyaltyMembershipLevel | undefined;
  getCheckinStateForUser: (userId: string) => {
    alreadyCheckedInToday: boolean;
    nextDay: 1 | 2 | 3 | 4 | 5 | 6 | 7;
    nextPoints: number;
    effectiveStreak: number;
    streakWasReset: boolean;
  };
  performDailyCheckin: (userId: string) => ActionResult;
  adjustUserPoints: (payload: AdjustPointsPayload) => ActionResult;

  saveMembershipLevel: (level: Omit<LoyaltyMembershipLevel, 'id'> & { id?: string }) => ActionResult;
  deleteMembershipLevel: (id: string) => ActionResult;
  toggleMembershipLevel: (id: string) => void;

  saveMerchantReward: (payload: SaveRewardPayload) => ActionResult;
  setMerchantRewardActive: (id: string, merchantId: string, active: boolean) => ActionResult;
  reviewLoyaltyReward: (
    id: string,
    action: 'approve' | 'reject' | 'activate' | 'deactivate',
    rejectionReason?: string
  ) => ActionResult;

  redeemLoyaltyReward: (userId: string, rewardId: string) => RedeemRewardResult;
  verifyLoyaltyVoucher: (codeOrQr: string, merchantId: string) => VerifyVoucherResult;
  confirmLoyaltyVoucherRedemption: (
    codeOrQr: string,
    merchantId: string,
    staffName?: string
  ) => VerifyVoucherResult;
  resetLoyaltyData: () => void;
}

const LoyaltyContext = createContext<LoyaltyContextValue | null>(null);

const generateVoucherCode = (merchantName: string): string => {
  const prefix = merchantName
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 2)
    .toUpperCase() || 'TG';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `LY-${prefix}${num}`;
};

const extractVoucherCode = (input: string): string => {
  const trimmed = input.trim();
  if (trimmed.startsWith('TOPGO_LOYALTY|')) {
    const parts = trimmed.split('|');
    return (parts[2] || trimmed).trim().toUpperCase();
  }
  return trimmed.toUpperCase();
};

export const LoyaltyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<LoyaltySettings>(INITIAL_LOYALTY_SETTINGS);
  const [checkinConfig, setCheckinConfig] = useState<DailyCheckinConfig>(
    INITIAL_DAILY_CHECKIN_CONFIG
  );
  const [earningMethods, setEarningMethods] = useState<LoyaltyEarningMethod[]>(
    INITIAL_LOYALTY_EARNING_METHODS
  );
  const [checkinRecords, setCheckinRecords] = useState<LoyaltyCheckinRecord[]>(
    INITIAL_LOYALTY_CHECKIN_RECORDS
  );
  const [loyaltyUsers, setLoyaltyUsers] = useState<LoyaltyUserProfile[]>(INITIAL_LOYALTY_USERS);
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>(
    INITIAL_LOYALTY_TRANSACTIONS
  );
  const [membershipLevels, setMembershipLevels] = useState<LoyaltyMembershipLevel[]>(
    INITIAL_LOYALTY_MEMBERSHIP_LEVELS
  );
  const [rewards, setRewards] = useState<LoyaltyReward[]>(INITIAL_LOYALTY_REWARDS);
  const [vouchers, setVouchers] = useState<LoyaltyVoucher[]>(INITIAL_LOYALTY_VOUCHERS);

  const cambodiaToday = useMemo(() => getCambodiaDateIso(0), []);
  const cambodiaYesterday = useMemo(() => getCambodiaDateIso(-1), []);

  const enabledSortedLevels = useMemo(
    () =>
      membershipLevels
        .filter((l) => l.enabled)
        .sort((a, b) => a.requiredPoints - b.requiredPoints || a.displayOrder - b.displayOrder),
    [membershipLevels]
  );

  const getLevelForPoints = (totalEarned: number): LoyaltyMembershipLevel | undefined => {
    let matched = enabledSortedLevels[0];
    for (const lvl of enabledSortedLevels) {
      if (totalEarned >= lvl.requiredPoints) matched = lvl;
    }
    return matched;
  };

  const getNextLevelForPoints = (totalEarned: number): LoyaltyMembershipLevel | undefined => {
    return enabledSortedLevels.find((lvl) => lvl.requiredPoints > totalEarned);
  };

  const updateSettings = (next: LoyaltySettings) => {
    setSettings({
      ...next,
      expirationPolicy: 'no_expiration', // Platform Points never expire
      dailyEarningLimit: Math.max(0, Math.floor(next.dailyEarningLimit || 0)),
      maxPointsPerUser: Math.max(100, Math.floor(next.maxPointsPerUser || 100000)),
    });
  };

  const updateCheckinConfig = (next: DailyCheckinConfig) => {
    setCheckinConfig({
      ...next,
      timezone: 'GMT+7',
      oneCheckinPerDay: true,
      repeatCycle: true,
      missedDayReset: true,
      schedule: next.schedule.map((s) => ({
        day: s.day,
        points: Math.max(1, Math.floor(s.points || 1)),
      })),
    });
  };

  const updateEarningMethod = (id: string, patch: Partial<LoyaltyEarningMethod>) => {
    setEarningMethods((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const getCheckinStateForUser = (userId: string) => {
    const profile = loyaltyUsers.find((u) => u.userId === userId);
    if (!profile) {
      return {
        alreadyCheckedInToday: false,
        nextDay: 1 as const,
        nextPoints: checkinConfig.schedule.find((s) => s.day === 1)?.points ?? 5,
        effectiveStreak: 0,
        streakWasReset: false,
      };
    }

    const alreadyCheckedInToday = profile.lastCheckinDate === cambodiaToday;
    if (alreadyCheckedInToday) {
      const nextDay = ((profile.lastCheckinDay % 7) + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
      return {
        alreadyCheckedInToday: true,
        nextDay,
        nextPoints: checkinConfig.schedule.find((s) => s.day === nextDay)?.points ?? 5,
        effectiveStreak: profile.currentStreak,
        streakWasReset: false,
      };
    }

    const checkedYesterday = profile.lastCheckinDate === cambodiaYesterday;
    if (checkedYesterday && profile.lastCheckinDay >= 1) {
      const nextDay = ((profile.lastCheckinDay % 7) + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
      return {
        alreadyCheckedInToday: false,
        nextDay,
        nextPoints: checkinConfig.schedule.find((s) => s.day === nextDay)?.points ?? 5,
        effectiveStreak: profile.currentStreak,
        streakWasReset: false,
      };
    }

    // Missed at least one day — reset next check-in to Day 1 without deducting previous points
    return {
      alreadyCheckedInToday: false,
      nextDay: 1 as const,
      nextPoints: checkinConfig.schedule.find((s) => s.day === 1)?.points ?? 5,
      effectiveStreak: 0,
      streakWasReset: Boolean(profile.lastCheckinDate && profile.currentStreak > 0),
    };
  };

  const performDailyCheckin = (userId: string): ActionResult => {
    if (!settings.enabled) {
      return { ok: false, message: 'Loyalty program is currently disabled by Platform Admin.' };
    }
    if (!checkinConfig.enabled) {
      return { ok: false, message: 'Daily Check-in is currently paused.' };
    }
    if (cambodiaToday < checkinConfig.startDate || cambodiaToday > checkinConfig.endDate) {
      return { ok: false, message: 'Daily Check-in is outside the configured campaign schedule.' };
    }

    const profile = loyaltyUsers.find((u) => u.userId === userId);
    if (!profile) return { ok: false, message: 'Loyalty profile not found.' };
    if (profile.accountStatus !== 'active') {
      return { ok: false, message: 'This account is suspended from earning Platform Points.' };
    }

    const state = getCheckinStateForUser(userId);
    if (state.alreadyCheckedInToday) {
      return { ok: false, message: 'You have already checked in today (GMT+7 Cambodia).' };
    }

    const reward = state.nextPoints;
    const nextBalance = profile.platformPointsBalance + reward;
    if (nextBalance > settings.maxPointsPerUser) {
      return {
        ok: false,
        message: `Maximum balance cap (${settings.maxPointsPerUser.toLocaleString()} pts) reached.`,
      };
    }

    const nextEarned = profile.totalPointsEarned + reward;
    const nextStreak = state.effectiveStreak + 1;
    const nextLevel = getLevelForPoints(nextEarned);

    setLoyaltyUsers((prev) =>
      prev.map((u) =>
        u.userId === userId
          ? {
              ...u,
              platformPointsBalance: nextBalance,
              totalPointsEarned: nextEarned,
              membershipLevelId: nextLevel?.id || u.membershipLevelId,
              currentStreak: nextStreak,
              lastCheckinDate: cambodiaToday,
              lastCheckinDay: state.nextDay,
            }
          : u
      )
    );

    const record: LoyaltyCheckinRecord = {
      id: `lcr_${Date.now()}`,
      userId: profile.userId,
      userName: profile.userName,
      checkinDate: cambodiaToday,
      checkinDay: state.nextDay,
      pointsEarned: reward,
      currentStreak: nextStreak,
      status: 'completed',
    };
    setCheckinRecords((prev) => [record, ...prev]);

    const tx: LoyaltyTransaction = {
      id: `LT-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: profile.userId,
      userName: profile.userName,
      transactionType: 'daily_checkin',
      label: `Daily Check-in (Day ${state.nextDay})`,
      pointsIn: reward,
      pointsOut: 0,
      previousBalance: profile.platformPointsBalance,
      newBalance: nextBalance,
      date: new Date().toISOString(),
      status: 'completed',
    };
    setTransactions((prev) => [tx, ...prev]);

    return {
      ok: true,
      message: `Day ${state.nextDay} check-in complete! +${reward} ${settings.pointsName} earned.`,
    };
  };

  const adjustUserPoints = ({
    userId,
    adjustmentType,
    amount,
    reason,
    adminName,
  }: AdjustPointsPayload): ActionResult => {
    const cleanAmount = Math.floor(Number(amount));
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      return { ok: false, message: 'Points amount must be a positive whole number.' };
    }
    if (!reason.trim()) {
      return { ok: false, message: 'A reason is required for manual point adjustments.' };
    }
    if (!adminName.trim()) {
      return { ok: false, message: 'Admin name is required.' };
    }

    const profile = loyaltyUsers.find((u) => u.userId === userId);
    if (!profile) return { ok: false, message: 'User not found.' };

    const previousBalance = profile.platformPointsBalance;
    if (adjustmentType === 'deduct' && previousBalance - cleanAmount < 0) {
      return {
        ok: false,
        message: `Cannot deduct ${cleanAmount} pts. Balance cannot go below 0 (current: ${previousBalance} pts).`,
      };
    }

    const newBalance =
      adjustmentType === 'add' ? previousBalance + cleanAmount : previousBalance - cleanAmount;
    const newEarned =
      adjustmentType === 'add'
        ? profile.totalPointsEarned + cleanAmount
        : profile.totalPointsEarned;
    const newRedeemed =
      adjustmentType === 'deduct'
        ? profile.totalPointsRedeemed + cleanAmount
        : profile.totalPointsRedeemed;
    const nextLevel = getLevelForPoints(newEarned);

    setLoyaltyUsers((prev) =>
      prev.map((u) =>
        u.userId === userId
          ? {
              ...u,
              platformPointsBalance: newBalance,
              totalPointsEarned: newEarned,
              totalPointsRedeemed: newRedeemed,
              membershipLevelId: nextLevel?.id || u.membershipLevelId,
            }
          : u
      )
    );

    const tx: LoyaltyTransaction = {
      id: `LT-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: profile.userId,
      userName: profile.userName,
      transactionType: adjustmentType === 'add' ? 'manual_add' : 'manual_deduct',
      label:
        adjustmentType === 'add'
          ? `Manual Adjustment (+${cleanAmount} pts)`
          : `Manual Adjustment (-${cleanAmount} pts)`,
      pointsIn: adjustmentType === 'add' ? cleanAmount : 0,
      pointsOut: adjustmentType === 'deduct' ? cleanAmount : 0,
      previousBalance,
      newBalance,
      date: new Date().toISOString(),
      status: 'completed',
      adminName: adminName.trim(),
      reason: reason.trim(),
    };
    setTransactions((prev) => [tx, ...prev]);

    return {
      ok: true,
      message: `${adjustmentType === 'add' ? 'Added' : 'Deducted'} ${cleanAmount} pts for ${profile.userName}. New balance: ${newBalance} pts.`,
    };
  };

  const saveMembershipLevel = (
    level: Omit<LoyaltyMembershipLevel, 'id'> & { id?: string }
  ): ActionResult => {
    if (!level.name.trim()) return { ok: false, message: 'Level name is required.' };
    if (level.requiredPoints < 0) {
      return { ok: false, message: 'Required points cannot be negative.' };
    }
    if (level.id) {
      setMembershipLevels((prev) =>
        prev.map((l) => (l.id === level.id ? { ...level, id: level.id! } : l))
      );
      return { ok: true, message: `Updated membership level "${level.name}".` };
    }
    const created: LoyaltyMembershipLevel = {
      ...level,
      id: `lvl_${Date.now()}`,
    };
    setMembershipLevels((prev) => [...prev, created]);
    return { ok: true, message: `Created membership level "${level.name}".` };
  };

  const deleteMembershipLevel = (id: string): ActionResult => {
    if (membershipLevels.length <= 1) {
      return { ok: false, message: 'At least one membership level must remain.' };
    }
    setMembershipLevels((prev) => prev.filter((l) => l.id !== id));
    return { ok: true, message: 'Membership level deleted.' };
  };

  const toggleMembershipLevel = (id: string) => {
    setMembershipLevels((prev) =>
      prev.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l))
    );
  };

  const saveMerchantReward = (payload: SaveRewardPayload): ActionResult => {
    if (!payload.name.trim()) return { ok: false, message: 'Reward Name is required.' };
    if (payload.requiredPoints < 1) {
      return { ok: false, message: 'Required Platform Points must be at least 1.' };
    }
    if (payload.totalQuantity < 1) {
      return { ok: false, message: 'Total Quantity must be at least 1.' };
    }
    if (payload.originalPrice <= 0) {
      return { ok: false, message: 'Original Price must be greater than $0.' };
    }
    if (!payload.validFrom || !payload.validUntil || payload.validFrom > payload.validUntil) {
      return { ok: false, message: 'Valid Until must be on or after Valid From.' };
    }

    const nextStatus: LoyaltyRewardStatus = payload.submitForApproval
      ? 'pending_approval'
      : 'draft';

    if (payload.id) {
      setRewards((prev) =>
        prev.map((r) => {
          if (r.id !== payload.id || r.merchantId !== payload.merchantId) return r;
          const used = r.redemptionCount;
          const newTotal = Math.max(used, Math.floor(payload.totalQuantity));
          return {
            ...r,
            name: payload.name.trim(),
            description: payload.description.trim(),
            imageUrl: payload.imageUrl,
            category: payload.category,
            originalPrice: payload.originalPrice,
            requiredPoints: Math.floor(payload.requiredPoints),
            totalQuantity: newTotal,
            availableQuantity: Math.max(0, newTotal - used),
            validFrom: payload.validFrom,
            validUntil: payload.validUntil,
            applicableBranches: payload.applicableBranches.trim(),
            howToRedeem: payload.howToRedeem.trim(),
            status: payload.submitForApproval ? 'pending_approval' : r.status === 'approved' ? 'approved' : 'draft',
            rejectionReason: undefined,
            updatedAt: cambodiaToday,
          };
        })
      );
      return {
        ok: true,
        message: payload.submitForApproval
          ? 'Reward submitted to Platform Admin for approval.'
          : 'Reward changes saved.',
      };
    }

    const created: LoyaltyReward = {
      id: `lr_${Date.now()}`,
      merchantId: payload.merchantId,
      merchantName: payload.merchantName,
      name: payload.name.trim(),
      description: payload.description.trim(),
      imageUrl: payload.imageUrl,
      category: payload.category,
      originalPrice: payload.originalPrice,
      requiredPoints: Math.floor(payload.requiredPoints),
      totalQuantity: Math.floor(payload.totalQuantity),
      availableQuantity: Math.floor(payload.totalQuantity),
      redemptionCount: 0,
      validFrom: payload.validFrom,
      validUntil: payload.validUntil,
      applicableBranches: payload.applicableBranches.trim(),
      howToRedeem: payload.howToRedeem.trim(),
      status: nextStatus,
      createdAt: cambodiaToday,
      updatedAt: cambodiaToday,
    };
    setRewards((prev) => [created, ...prev]);
    return {
      ok: true,
      message: payload.submitForApproval
        ? 'Reward created and submitted for Platform Admin approval.'
        : 'Reward saved as draft.',
    };
  };

  const setMerchantRewardActive = (
    id: string,
    merchantId: string,
    active: boolean
  ): ActionResult => {
    const target = rewards.find((r) => r.id === id && r.merchantId === merchantId);
    if (!target) return { ok: false, message: 'Reward not found for this merchant.' };
    if (target.status !== 'approved' && target.status !== 'inactive') {
      return { ok: false, message: 'Only approved rewards can be activated or deactivated.' };
    }
    setRewards((prev) =>
      prev.map((r) =>
        r.id === id && r.merchantId === merchantId
          ? { ...r, status: active ? 'approved' : 'inactive', updatedAt: cambodiaToday }
          : r
      )
    );
    return { ok: true, message: active ? 'Reward activated.' : 'Reward deactivated.' };
  };

  const reviewLoyaltyReward = (
    id: string,
    action: 'approve' | 'reject' | 'activate' | 'deactivate',
    rejectionReason?: string
  ): ActionResult => {
    const statusMap: Record<typeof action, LoyaltyRewardStatus> = {
      approve: 'approved',
      reject: 'rejected',
      activate: 'approved',
      deactivate: 'inactive',
    };
    setRewards((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              status: statusMap[action],
              rejectionReason: action === 'reject' ? rejectionReason?.trim() || 'Rejected by Platform Admin.' : undefined,
              updatedAt: cambodiaToday,
            }
          : r
      )
    );
    return {
      ok: true,
      message: `Reward ${
        action === 'approve'
          ? 'approved and published'
          : action === 'reject'
          ? 'rejected'
          : action === 'activate'
          ? 'activated'
          : 'deactivated'
      }.`,
    };
  };

  const redeemLoyaltyReward = (userId: string, rewardId: string): RedeemRewardResult => {
    if (!settings.enabled) {
      return { ok: false, message: 'Loyalty program is currently disabled.' };
    }
    const profile = loyaltyUsers.find((u) => u.userId === userId);
    if (!profile) return { ok: false, message: 'Loyalty account not found.' };
    if (profile.accountStatus !== 'active') {
      return { ok: false, message: 'Your loyalty account is suspended.' };
    }
    const reward = rewards.find((r) => r.id === rewardId);
    if (!reward) return { ok: false, message: 'Reward not found.' };
    if (reward.status !== 'approved') {
      return { ok: false, message: 'This reward is not currently available for redemption.' };
    }
    if (reward.availableQuantity <= 0) {
      return { ok: false, message: 'This reward is out of stock.' };
    }
    if (profile.platformPointsBalance < reward.requiredPoints) {
      return {
        ok: false,
        message: `Insufficient ${settings.pointsName}. You need ${reward.requiredPoints.toLocaleString()} pts (balance: ${profile.platformPointsBalance.toLocaleString()} pts).`,
      };
    }

    const previousBalance = profile.platformPointsBalance;
    const newBalance = previousBalance - reward.requiredPoints;

    setLoyaltyUsers((prev) =>
      prev.map((u) =>
        u.userId === userId
          ? {
              ...u,
              platformPointsBalance: newBalance,
              totalPointsRedeemed: u.totalPointsRedeemed + reward.requiredPoints,
            }
          : u
      )
    );

    setRewards((prev) =>
      prev.map((r) =>
        r.id === rewardId
          ? {
              ...r,
              availableQuantity: Math.max(0, r.availableQuantity - 1),
              redemptionCount: r.redemptionCount + 1,
            }
          : r
      )
    );

    const voucherId = `lv_${Date.now()}`;
    const code = generateVoucherCode(reward.merchantName);
    const voucher: LoyaltyVoucher = {
      id: voucherId,
      code,
      qrPayload: `TOPGO_LOYALTY|${voucherId}|${code}`,
      userId: profile.userId,
      userName: profile.userName,
      merchantId: reward.merchantId,
      merchantName: reward.merchantName,
      rewardId: reward.id,
      rewardName: reward.name,
      rewardImageUrl: reward.imageUrl,
      pointsUsed: reward.requiredPoints,
      createdAt: new Date().toISOString(),
      expiryDate: reward.validUntil,
      status: 'available',
    };
    setVouchers((prev) => [voucher, ...prev]);

    const tx: LoyaltyTransaction = {
      id: `LT-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: profile.userId,
      userName: profile.userName,
      transactionType: 'reward_redemption',
      label: `Redeemed: ${reward.name}`,
      pointsIn: 0,
      pointsOut: reward.requiredPoints,
      previousBalance,
      newBalance,
      date: new Date().toISOString(),
      status: 'completed',
    };
    setTransactions((prev) => [tx, ...prev]);

    return {
      ok: true,
      message: `Redeemed "${reward.name}"! Voucher ${code} added to My Vouchers.`,
      voucher,
    };
  };

  const verifyLoyaltyVoucher = (codeOrQr: string, merchantId: string): VerifyVoucherResult => {
    const code = extractVoucherCode(codeOrQr);
    if (!code) return { ok: false, message: 'Enter or scan a Loyalty Voucher code.' };

    const voucher = vouchers.find((v) => v.code.toUpperCase() === code);
    if (!voucher) {
      return { ok: false, message: `No Loyalty Voucher found with code "${code}".` };
    }
    if (voucher.merchantId !== merchantId) {
      return {
        ok: false,
        message: 'Access denied: this voucher belongs to a different merchant.',
      };
    }
    if (voucher.status === 'redeemed') {
      return {
        ok: false,
        message: `Voucher ${voucher.code} was already redeemed and cannot be used again.`,
        voucher,
      };
    }
    if (voucher.status === 'expired' || voucher.expiryDate < cambodiaToday) {
      return {
        ok: false,
        message: `Voucher ${voucher.code} has expired (${voucher.expiryDate}).`,
        voucher,
      };
    }

    return {
      ok: true,
      message: `Valid voucher for ${voucher.rewardName}. Ready to confirm redemption.`,
      voucher,
    };
  };

  const confirmLoyaltyVoucherRedemption = (
    codeOrQr: string,
    merchantId: string,
    staffName = 'Store Staff'
  ): VerifyVoucherResult => {
    const check = verifyLoyaltyVoucher(codeOrQr, merchantId);
    if (!check.ok || !check.voucher) return check;

    const updated: LoyaltyVoucher = {
      ...check.voucher,
      status: 'redeemed',
      redeemedAt: new Date().toISOString(),
      redeemedBy: staffName,
    };
    setVouchers((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));

    return {
      ok: true,
      message: `Voucher ${updated.code} successfully marked as Redeemed.`,
      voucher: updated,
    };
  };

  const resetLoyaltyData = () => {
    setSettings(INITIAL_LOYALTY_SETTINGS);
    setCheckinConfig(INITIAL_DAILY_CHECKIN_CONFIG);
    setEarningMethods(INITIAL_LOYALTY_EARNING_METHODS);
    setCheckinRecords(INITIAL_LOYALTY_CHECKIN_RECORDS);
    setLoyaltyUsers(INITIAL_LOYALTY_USERS);
    setTransactions(INITIAL_LOYALTY_TRANSACTIONS);
    setMembershipLevels(INITIAL_LOYALTY_MEMBERSHIP_LEVELS);
    setRewards(INITIAL_LOYALTY_REWARDS);
    setVouchers(INITIAL_LOYALTY_VOUCHERS);
  };

  return (
    <LoyaltyContext.Provider
      value={{
        settings,
        checkinConfig,
        earningMethods,
        checkinRecords,
        loyaltyUsers,
        transactions,
        membershipLevels,
        rewards,
        vouchers,
        cambodiaToday,
        updateSettings,
        updateCheckinConfig,
        updateEarningMethod,
        getLevelForPoints,
        getNextLevelForPoints,
        getCheckinStateForUser,
        performDailyCheckin,
        adjustUserPoints,
        saveMembershipLevel,
        deleteMembershipLevel,
        toggleMembershipLevel,
        saveMerchantReward,
        setMerchantRewardActive,
        reviewLoyaltyReward,
        redeemLoyaltyReward,
        verifyLoyaltyVoucher,
        confirmLoyaltyVoucherRedemption,
        resetLoyaltyData,
      }}
    >
      {children}
    </LoyaltyContext.Provider>
  );
};

export const useLoyalty = (): LoyaltyContextValue => {
  const ctx = useContext(LoyaltyContext);
  if (!ctx) {
    throw new Error('useLoyalty must be used within LoyaltyProvider');
  }
  return ctx;
};
