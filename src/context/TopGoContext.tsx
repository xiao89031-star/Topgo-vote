import React, { createContext, useContext, useState } from 'react';
import {
  INITIAL_ADMIN_USERS,
  INITIAL_CAMPAIGN_APPLICATIONS,
  INITIAL_CAMPAIGNS,
  INITIAL_CLAIMABLE_REWARDS,
  INITIAL_COMMENTS,
  INITIAL_COUPONS,
  INITIAL_LEADERBOARD,
  INITIAL_MERCHANTS,
  INITIAL_REWARD_SETTINGS,
  INITIAL_SCORE_SETTINGS,
  INITIAL_TRANSACTIONS,
  INITIAL_USER,
} from '../data/initialData';
import {
  AdminRole,
  AdminUser,
  Campaign,
  CampaignActivityType,
  CampaignApplication,
  CampaignComment,
  ClaimableReward,
  CooperationStatus,
  Coupon,
  LeaderboardEntry,
  Merchant,
  RewardSettings,
  ScoreSettings,
  ScoreTransaction,
  SystemMode,
  UserProfile,
} from '../types/topgo';

interface NewCampaignPayload {
  merchantId: string;
  activityType?: CampaignActivityType;
  shopDetails: Campaign['shopDetails'];
  campaignItem: Campaign['campaignItem'];
  rankRewardsEnabled?: boolean;
  rankRewards: Campaign['rankRewards'];
  randomDraw: Campaign['randomDraw'];
  pointsRedemption?: Campaign['pointsRedemption'];
  asDraft?: boolean;
  editingCampaignId?: string;
}

interface CommentSubmissionResult {
  ok: boolean;
  error?: string;
  earnedScore: number;
  withinDailyLimit: boolean;
  comment?: CampaignComment;
}

interface ActionResult {
  ok: boolean;
  message: string;
}

export type CouponVerificationStatusKey =
  | 'valid'
  | 'invalid'
  | 'wrong_merchant'
  | 'redeemed'
  | 'expired'
  | 'revoked';

export interface CouponVerificationResult {
  valid: boolean;
  statusKey: CouponVerificationStatusKey;
  message: string;
  coupon?: Coupon;
}

interface TopGoContextValue {
  activeSystem: SystemMode;
  setActiveSystem: (mode: SystemMode) => void;
  visibleSystems: Record<SystemMode, boolean>;
  setSystemVisible: (mode: SystemMode, visible: boolean) => void;
  activeMerchantId: string;
  setActiveMerchantId: (merchantId: string) => void;
  activeMerchant: Merchant;

  merchants: Merchant[];
  campaigns: Campaign[];
  applications: CampaignApplication[];
  adminUsers: AdminUser[];
  leaderboard: LeaderboardEntry[];
  comments: CampaignComment[];
  coupons: Coupon[];
  claimableRewards: ClaimableReward[];
  transactions: ScoreTransaction[];
  user: UserProfile;
  scoreSettings: ScoreSettings;
  rewardSettings: RewardSettings;

  // Derived helpers
  todayScoredCommentsCount: number;
  remainingScoredCommentsToday: number;
  getCouponEffectiveExpiry: (coupon: Coupon) => Date;
  getCouponComputedStatus: (coupon: Coupon) => Coupon['status'];
  getCampaignLeaderboard: (campaignId: string) => LeaderboardEntry[];
  getUserCampaignRank: (campaignId: string) => number | null;

  // Platform CMS actions
  approveMerchant: (merchantId: string, adminName?: string) => void;
  rejectMerchant: (merchantId: string, reason: string, adminName?: string) => void;
  disableMerchant: (merchantId: string, reason: string, adminName?: string) => void;
  enableMerchant: (merchantId: string, adminName?: string) => void;
  approveCampaign: (campaignId: string) => void;
  requestCampaignRevision: (campaignId: string, reason: string) => void;
  rejectCampaign: (campaignId: string, reason: string) => void;
  endCampaign: (campaignId: string) => void;
  updateApplicationStatus: (appId: string, status: CooperationStatus, note?: string, author?: string) => void;
  addApplicationNote: (appId: string, note: string, author?: string) => void;
  createMerchantFromApplication: (appId: string, adminName?: string) => ActionResult & { merchantId?: string; campaignId?: string };
  inviteAdminUser: (payload: { name: string; email: string; role: AdminRole; region: string }) => ActionResult;
  updateAdminRole: (adminId: string, role: AdminRole) => void;
  toggleAdminStatus: (adminId: string) => void;
  updateScoreSettings: (next: ScoreSettings) => void;
  updateRewardSettings: (next: RewardSettings) => void;

  // Merchant Console actions
  updateMerchantProfile: (merchantId: string, updates: Partial<Merchant>) => void;
  submitCampaignForReview: (payload: NewCampaignPayload) => ActionResult;
  duplicateCampaign: (campaignId: string) => ActionResult & { newCampaignId?: string };
  cancelCampaign: (campaignId: string) => ActionResult;
  setCampaignEnabled: (campaignId: string, enabled: boolean, actorName?: string) => ActionResult;
  runCampaignRandomDraw: (campaignId: string) => ActionResult;
  issueRankRewardCoupon: (campaignId: string, entry: LeaderboardEntry, prizeTitle: string, rank: number) => ActionResult;
  verifyCouponCode: (rawInput: string, merchantId?: string) => CouponVerificationResult;
  redeemCouponByCode: (code: string, merchantId?: string, staffName?: string) => ActionResult & { coupon?: Coupon };

  // User App actions
  claimReward: (rewardId: string) => ActionResult & { coupon?: Coupon };
  revokeCoupon: (couponId: string, reason?: string, adminName?: string) => ActionResult;
  claimHourlyScore: () => ActionResult & { earned?: number };
  simulateInviteFriend: (friendName: string) => ActionResult & { earned?: number };
  enterRandomDraw: (campaignId: string) => ActionResult;
  boostCampaignRank: (campaignId: string, pointsToSpend: number) => ActionResult;
  submitUserComment: (campaignId: string, text: string, mediaUrls: string[]) => CommentSubmissionResult;
  reverseCommentScore: (commentId: string) => ActionResult;

  // Reset
  resetDemoData: () => void;
}

const TopGoContext = createContext<TopGoContextValue | null>(null);

const isSameUtcDay = (isoA: string, dateB: Date) => {
  const a = new Date(isoA);
  return (
    a.getFullYear() === dateB.getFullYear() &&
    a.getMonth() === dateB.getMonth() &&
    a.getDate() === dateB.getDate()
  );
};

const VISIBLE_SYSTEMS_STORAGE_KEY = 'topgo_visible_systems';
const SYSTEM_MODE_ORDER: SystemMode[] = [
  'platform_cms',
  'merchant_console',
  'merchant_app',
  'user_app',
];
const DEFAULT_VISIBLE_SYSTEMS: Record<SystemMode, boolean> = {
  platform_cms: true,
  merchant_console: true,
  merchant_app: false,
  user_app: false,
};

const loadVisibleSystems = (): Record<SystemMode, boolean> => {
  try {
    const raw = window.localStorage.getItem(VISIBLE_SYSTEMS_STORAGE_KEY);
    if (!raw) return DEFAULT_VISIBLE_SYSTEMS;
    const parsed = JSON.parse(raw) as Partial<Record<SystemMode, boolean>>;
    const next: Record<SystemMode, boolean> = {
      platform_cms: typeof parsed.platform_cms === 'boolean' ? parsed.platform_cms : DEFAULT_VISIBLE_SYSTEMS.platform_cms,
      merchant_console:
        typeof parsed.merchant_console === 'boolean'
          ? parsed.merchant_console
          : DEFAULT_VISIBLE_SYSTEMS.merchant_console,
      merchant_app:
        typeof parsed.merchant_app === 'boolean' ? parsed.merchant_app : DEFAULT_VISIBLE_SYSTEMS.merchant_app,
      user_app: typeof parsed.user_app === 'boolean' ? parsed.user_app : DEFAULT_VISIBLE_SYSTEMS.user_app,
    };
    const anyVisible = SYSTEM_MODE_ORDER.some((m) => next[m]);
    return anyVisible ? next : DEFAULT_VISIBLE_SYSTEMS;
  } catch {
    return DEFAULT_VISIBLE_SYSTEMS;
  }
};

export const TopGoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [visibleSystems, setVisibleSystems] = useState<Record<SystemMode, boolean>>(loadVisibleSystems);
  const [activeSystem, setActiveSystem] = useState<SystemMode>(() => {
    const initial = loadVisibleSystems();
    return SYSTEM_MODE_ORDER.find((m) => initial[m]) || 'platform_cms';
  });

  const setSystemVisible = (mode: SystemMode, visible: boolean) => {
    setVisibleSystems((prev) => {
      const next = { ...prev, [mode]: visible };
      const remaining = SYSTEM_MODE_ORDER.filter((m) => next[m]);
      if (remaining.length === 0) return prev;
      try {
        window.localStorage.setItem(VISIBLE_SYSTEMS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      if (!visible && activeSystem === mode) {
        setActiveSystem(remaining[0]);
      }
      return next;
    });
  };
  const [merchants, setMerchants] = useState<Merchant[]>(INITIAL_MERCHANTS);
  const [activeMerchantId, setActiveMerchantId] = useState<string>('m_kopi');
  const [campaigns, setCampaigns] = useState<Campaign[]>(INITIAL_CAMPAIGNS);
  const [applications, setApplications] = useState<CampaignApplication[]>(INITIAL_CAMPAIGN_APPLICATIONS);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>(INITIAL_ADMIN_USERS);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(INITIAL_LEADERBOARD);
  const [comments, setComments] = useState<CampaignComment[]>(INITIAL_COMMENTS);
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [claimableRewards, setClaimableRewards] = useState<ClaimableReward[]>(INITIAL_CLAIMABLE_REWARDS);
  const [transactions, setTransactions] = useState<ScoreTransaction[]>(INITIAL_TRANSACTIONS);
  const [user, setUser] = useState<UserProfile>(INITIAL_USER);
  const [scoreSettings, setScoreSettings] = useState<ScoreSettings>(INITIAL_SCORE_SETTINGS);
  const [rewardSettings, setRewardSettings] = useState<RewardSettings>(INITIAL_REWARD_SETTINGS);

  const activeMerchant = merchants.find((m) => m.id === activeMerchantId) || merchants[0];

  const today = new Date();
  const todayScoredCampaignIds = new Set(
    comments
      .filter(
        (c) =>
          !c.isDeleted &&
          c.userId === user.id &&
          isSameUtcDay(c.createdAt, today) &&
          c.earnedScore > 0
      )
      .map((c) => c.campaignId)
  );
  const todayScoredCommentsCount = todayScoredCampaignIds.size;

  const remainingScoredCommentsToday = Math.max(
    0,
    scoreSettings.dailyCommentLimit - todayScoredCommentsCount
  );

  const getCouponEffectiveExpiry = (coupon: Coupon): Date => {
    const issued = new Date(coupon.issuedAt).getTime();
    return new Date(issued + rewardSettings.globalCouponValidityDays * 86400 * 1000);
  };

  const getCouponComputedStatus = (coupon: Coupon): Coupon['status'] => {
    if (coupon.status === 'redeemed') return 'redeemed';
    if (coupon.status === 'revoked') return 'revoked';
    if (coupon.forcedExpired || coupon.status === 'expired') return 'expired';
    if (Date.now() > getCouponEffectiveExpiry(coupon).getTime()) return 'expired';
    return 'active';
  };

  const getCampaignLeaderboard = (campaignId: string): LeaderboardEntry[] => {
    return leaderboard
      .filter((entry) => entry.campaignId === campaignId)
      .sort((a, b) => b.score - a.score);
  };

  const getUserCampaignRank = (campaignId: string): number | null => {
    const sorted = getCampaignLeaderboard(campaignId);
    const idx = sorted.findIndex((e) => e.userId === user.id);
    return idx >= 0 ? idx + 1 : null;
  };

  // Platform CMS Actions
  const approveMerchant = (merchantId: string, adminName = 'Admin A') => {
    const nowIso = new Date().toISOString();
    setMerchants((prev) =>
      prev.map((m) => {
        if (m.id !== merchantId || m.status !== 'pending') return m;
        return {
          ...m,
          status: 'approved',
          accountEnabled: true,
          reviewedBy: adminName,
          reviewedAt: nowIso,
          reviewNote: undefined,
          activityHistory: [
            {
              id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              activity: 'Approved',
              performedBy: adminName,
              dateTime: nowIso,
              reason: 'Application verified',
            },
            ...m.activityHistory,
          ],
        };
      })
    );
  };

  const rejectMerchant = (merchantId: string, reason: string, adminName = 'Admin A') => {
    const nowIso = new Date().toISOString();
    const cleanReason = reason.trim() || 'Application did not meet verification requirements.';
    setMerchants((prev) =>
      prev.map((m) => {
        if (m.id !== merchantId || m.status !== 'pending') return m;
        return {
          ...m,
          status: 'rejected',
          accountEnabled: false,
          reviewedBy: adminName,
          reviewedAt: nowIso,
          reviewNote: cleanReason,
          activityHistory: [
            {
              id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              activity: 'Rejected',
              performedBy: adminName,
              dateTime: nowIso,
              reason: cleanReason,
            },
            ...m.activityHistory,
          ],
        };
      })
    );
  };

  const disableMerchant = (merchantId: string, reason: string, adminName = 'Admin A') => {
    const nowIso = new Date().toISOString();
    const cleanReason = reason.trim() || 'Disabled by Platform Admin.';
    setMerchants((prev) =>
      prev.map((m) => {
        if (m.id !== merchantId || m.status !== 'approved') return m;
        return {
          ...m,
          status: 'disabled',
          accountEnabled: false,
          reviewedBy: adminName,
          reviewedAt: nowIso,
          reviewNote: cleanReason,
          activityHistory: [
            {
              id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              activity: 'Disabled',
              performedBy: adminName,
              dateTime: nowIso,
              reason: cleanReason,
            },
            ...m.activityHistory,
          ],
        };
      })
    );
  };

  const enableMerchant = (merchantId: string, adminName = 'Admin A') => {
    const nowIso = new Date().toISOString();
    setMerchants((prev) =>
      prev.map((m) => {
        if (m.id !== merchantId || m.status !== 'disabled') return m;
        return {
          ...m,
          status: 'approved',
          accountEnabled: true,
          reviewedBy: adminName,
          reviewedAt: nowIso,
          reviewNote: undefined,
          activityHistory: [
            {
              id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              activity: 'Enabled',
              performedBy: adminName,
              dateTime: nowIso,
              reason: 'Merchant reactivated',
            },
            ...m.activityHistory,
          ],
        };
      })
    );
  };

  const approveCampaign = (campaignId: string) => {
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              status: 'live',
              reviewedAt: new Date().toISOString(),
              reviewNote: undefined,
            }
          : c
      )
    );
  };

  const requestCampaignRevision = (campaignId: string, reason: string) => {
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              status: 'revision_requested',
              reviewedAt: new Date().toISOString(),
              reviewNote: reason.trim() || 'Please revise campaign details and resubmit for approval.',
            }
          : c
      )
    );
  };

  const rejectCampaign = (campaignId: string, reason: string) => {
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              status: 'rejected',
              reviewedAt: new Date().toISOString(),
              reviewNote: reason.trim() || 'Campaign details do not meet platform policy.',
            }
          : c
      )
    );
  };

  const endCampaign = (campaignId: string) => {
    setCampaigns((prev) =>
      prev.map((c) => (c.id === campaignId ? { ...c, status: 'ended' } : c))
    );
  };

  const updateApplicationStatus = (
    appId: string,
    status: CooperationStatus,
    note?: string,
    author = 'Sreynich Lim'
  ) => {
    const nowIso = new Date().toISOString();
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== appId) return app;
        const nextNotes = note?.trim()
          ? [
              ...app.notes,
              {
                id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                author,
                note: note.trim(),
                createdAt: nowIso,
              },
            ]
          : app.notes;
        return {
          ...app,
          cooperationStatus: status,
          updatedAt: nowIso,
          notes: nextNotes,
        };
      })
    );
  };

  const addApplicationNote = (appId: string, note: string, author = 'Sreynich Lim') => {
    const clean = note.trim();
    if (!clean) return;
    const nowIso = new Date().toISOString();
    setApplications((prev) =>
      prev.map((app) =>
        app.id === appId
          ? {
              ...app,
              updatedAt: nowIso,
              notes: [
                ...app.notes,
                {
                  id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  author,
                  note: clean,
                  createdAt: nowIso,
                },
              ],
            }
          : app
      )
    );
  };

  const createMerchantFromApplication = (
    appId: string,
    adminName = 'Sreynich Lim'
  ): ActionResult & { merchantId?: string; campaignId?: string } => {
    const app = applications.find((a) => a.id === appId);
    if (!app) return { ok: false, message: 'Application not found.' };
    if (app.linkedMerchantId) {
      return {
        ok: false,
        message: 'A merchant account has already been created and linked for this application.',
      };
    }

    const nowIso = new Date().toISOString();
    const existingMerchant = merchants.find(
      (m) => m.email.trim().toLowerCase() === app.shopInfo.email.trim().toLowerCase()
    );
    const merchantId = existingMerchant ? existingMerchant.id : `m_${Date.now()}`;
    const newCampaignId = `c_${Date.now() + 1}`;

    if (existingMerchant) {
      setMerchants((prev) =>
        prev.map((m) =>
          m.id === existingMerchant.id
            ? {
                ...m,
                status: 'approved',
                accountEnabled: true,
                reviewedBy: adminName,
                reviewedAt: nowIso,
                activityHistory: [
                  {
                    id: `act_${Date.now()}_link`,
                    activity: 'Approved',
                    performedBy: adminName,
                    dateTime: nowIso,
                    reason: `Linked existing Shop Profile from campaign application (${app.campaignProposal.title})`,
                  },
                  ...m.activityHistory,
                ],
              }
            : m
        )
      );
    } else {
      const newMerchant: Merchant = {
        id: merchantId,
        name: app.shopInfo.shopName,
        ownerName: app.shopInfo.ownerName,
        email: app.shopInfo.email,
        phone: app.shopInfo.phone,
        category: app.shopInfo.category,
        address: app.shopInfo.address,
        openingHours: app.shopInfo.openingHours,
        registrationNumber: `KH-PP-${String(Date.now()).slice(-5)}`,
        avatarUrl: app.shopInfo.logoUrl,
        mapsUrl: app.shopInfo.mapsUrl,
        coordinates: app.shopInfo.coordinates,
        status: 'approved',
        accountEnabled: true,
        submittedAt: app.submittedAt,
        reviewedBy: adminName,
        reviewedAt: nowIso,
        pickupInstructions: app.shopInfo.pickupInstructions,
        activityHistory: [
          {
            id: `act_${Date.now()}_2`,
            activity: 'Approved',
            performedBy: adminName,
            dateTime: nowIso,
            reason: 'Created from partnered campaign application',
          },
          {
            id: `act_${Date.now()}_1`,
            activity: 'Application Submitted',
            performedBy: app.shopInfo.ownerName,
            dateTime: app.submittedAt,
            reason: '-',
          },
        ],
      };
      setMerchants((prev) => [newMerchant, ...prev]);
    }

    const newCampaign: Campaign = {
      id: newCampaignId,
      merchantId,
      merchantName: existingMerchant ? existingMerchant.name : app.shopInfo.shopName,
      category: app.shopInfo.category,
      status: 'pending_review',
      submittedAt: app.submittedAt,
      shopDetails: {
        storeName: app.shopInfo.shopName,
        branchLocation: app.shopInfo.address,
        googleMapsUrl: app.shopInfo.mapsUrl,
        coordinates: app.shopInfo.coordinates,
        contactPhone: app.shopInfo.phone,
        openingHours: app.shopInfo.openingHours,
        pickupInstructions: app.shopInfo.pickupInstructions,
      },
      campaignItem: {
        title: app.campaignProposal.title,
        itemName: app.campaignProposal.itemName,
        description: app.campaignProposal.description,
        retailValue: app.campaignProposal.retailValue,
        imageUrl: app.campaignProposal.imageUrl,
        startDate: app.campaignProposal.startDate,
        endDate: app.campaignProposal.endDate,
      },
      rankRewardsEnabled: app.campaignProposal.rankRewards.length > 0,
      rankRewards: app.campaignProposal.rankRewards,
      randomDraw: app.campaignProposal.randomDraw,
      totalParticipants: 0,
      drawEntrantIds: [],
    };

    setCampaigns((prev) => [newCampaign, ...prev]);
    setApplications((prev) =>
      prev.map((a) =>
        a.id === appId
          ? {
              ...a,
              cooperationStatus: 'partnered',
              updatedAt: nowIso,
              linkedMerchantId: merchantId,
              linkedCampaignId: newCampaignId,
              notes: [
                ...a.notes,
                {
                  id: `note_${Date.now()}_link`,
                  author: adminName,
                  note: existingMerchant
                    ? `Existing merchant Shop Profile (${existingMerchant.name}) linked. Cooperation status set to Partnered. Original campaign "${app.campaignProposal.title}" moved to Campaign Management → Pending Review (not auto-approved).`
                    : `Merchant account and Shop Profile created for ${app.shopInfo.shopName}. Cooperation status set to Partnered. Original campaign "${app.campaignProposal.title}" moved to Campaign Management → Pending Review (not auto-approved).`,
                  createdAt: nowIso,
                },
              ],
            }
          : a
      )
    );

    return {
      ok: true,
      message: existingMerchant
        ? `Linked existing merchant account (${existingMerchant.name}) and moved "${app.campaignProposal.title}" to Pending Review.`
        : `Merchant account created for ${app.shopInfo.shopName} and "${app.campaignProposal.title}" moved to Pending Review.`,
      merchantId,
      campaignId: newCampaignId,
    };
  };

  const inviteAdminUser = (payload: {
    name: string;
    email: string;
    role: AdminRole;
    region: string;
  }): ActionResult => {
    if (!payload.name.trim() || !payload.email.trim()) {
      return { ok: false, message: 'Name and email are required.' };
    }
    const newAdmin: AdminUser = {
      id: `adm_${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim(),
      role: payload.role,
      status: 'invited',
      lastActive: new Date().toISOString(),
      region: payload.region.trim() || 'Phnom Penh HQ',
    };
    setAdminUsers((prev) => [newAdmin, ...prev]);
    return { ok: true, message: `Invitation sent to ${newAdmin.email}.` };
  };

  const updateAdminRole = (adminId: string, role: AdminRole) => {
    setAdminUsers((prev) => prev.map((u) => (u.id === adminId ? { ...u, role } : u)));
  };

  const toggleAdminStatus = (adminId: string) => {
    setAdminUsers((prev) =>
      prev.map((u) =>
        u.id === adminId
          ? { ...u, status: u.status === 'disabled' ? 'active' : 'disabled' }
          : u
      )
    );
  };

  const updateScoreSettings = (next: ScoreSettings) => {
    setScoreSettings({
      ...next,
      dailyCommentLimit: Math.max(0, Math.floor(next.dailyCommentLimit)),
      commentScore: Math.max(0, Math.floor(next.commentScore)),
      hourlyScore: Math.max(0, Math.floor(next.hourlyScore)),
      hourlyCooldownMinutes: Math.max(1, Math.floor(next.hourlyCooldownMinutes)),
      inviteScore: Math.max(0, Math.floor(next.inviteScore)),
      maxDailyInvites: Math.max(1, Math.floor(next.maxDailyInvites)),
      registrationScore: Math.max(0, Math.floor(next.registrationScore)),
      minBoostScore: Math.max(1, Math.floor(next.minBoostScore || 1)),
    });
  };

  const updateRewardSettings = (next: RewardSettings) => {
    const cleanPrefix = next.couponCodePrefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'TG';
    setRewardSettings({
      ...next,
      globalCouponValidityDays: Math.max(1, Math.min(365, Math.floor(next.globalCouponValidityDays || 14))),
      couponCodePrefix: cleanPrefix,
      maxRankRewardTiers: Math.max(1, Math.min(10, Math.floor(next.maxRankRewardTiers || 5))),
      allowMerchantOverride: false,
      requirePlatformReviewBeforeLive: true,
    });
  };

  // Merchant Console Actions
  const updateMerchantProfile = (merchantId: string, updates: Partial<Merchant>) => {
    setMerchants((prev) =>
      prev.map((m) => (m.id === merchantId ? { ...m, ...updates } : m))
    );
  };

  const submitCampaignForReview = (payload: NewCampaignPayload): ActionResult => {
    const merchant = merchants.find((m) => m.id === payload.merchantId);
    if (!merchant || merchant.status !== 'approved' || !merchant.accountEnabled) {
      return {
        ok: false,
        message: 'Only Approved and Enabled merchants can create and submit campaigns.',
      };
    }

    const nextStatus = payload.asDraft ? 'draft' : 'pending_review';
    const nowIso = new Date().toISOString();

    if (payload.editingCampaignId) {
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === payload.editingCampaignId && c.merchantId === merchant.id
            ? {
                ...c,
                activityType: payload.activityType || c.activityType || 'rank',
                status: nextStatus,
                submittedAt: nowIso,
                reviewNote: payload.asDraft ? c.reviewNote : undefined,
                shopDetails: payload.shopDetails,
                campaignItem: payload.campaignItem,
                rankRewardsEnabled:
                  payload.activityType === 'points_redemption'
                    ? false
                    : payload.rankRewardsEnabled ?? true,
                rankRewards:
                  payload.activityType === 'points_redemption' ? [] : payload.rankRewards,
                randomDraw:
                  payload.activityType === 'points_redemption'
                    ? { ...payload.randomDraw, enabled: false, drawExecuted: false }
                    : { ...payload.randomDraw, drawExecuted: false },
                pointsRedemption:
                  payload.activityType === 'points_redemption'
                    ? payload.pointsRedemption
                    : undefined,
              }
            : c
        )
      );
      return {
        ok: true,
        message: payload.asDraft
          ? 'Draft updated successfully.'
          : 'Campaign resubmitted for Platform Admin review.',
      };
    }

    const resolvedType: CampaignActivityType = payload.activityType || 'rank';
    const newCampaign: Campaign = {
      id: `c_${Date.now()}`,
      merchantId: merchant.id,
      merchantName: merchant.name,
      category: merchant.category,
      activityType: resolvedType,
      status: nextStatus, // Always requires Platform Admin approval before going live
      submittedAt: nowIso,
      shopDetails: payload.shopDetails,
      campaignItem: payload.campaignItem,
      rankRewardsEnabled:
        resolvedType === 'points_redemption' ? false : payload.rankRewardsEnabled ?? true,
      rankRewards: resolvedType === 'points_redemption' ? [] : payload.rankRewards,
      randomDraw:
        resolvedType === 'points_redemption'
          ? { ...payload.randomDraw, enabled: false, drawExecuted: false }
          : { ...payload.randomDraw, drawExecuted: false },
      pointsRedemption:
        resolvedType === 'points_redemption' ? payload.pointsRedemption : undefined,
      totalParticipants: 0,
      drawEntrantIds: [],
    };

    setCampaigns((prev) => [newCampaign, ...prev]);
    return {
      ok: true,
      message: payload.asDraft
        ? 'Campaign saved as Draft.'
        : 'Campaign submitted for Platform Admin review. It will go live once approved.',
    };
  };

  const duplicateCampaign = (campaignId: string): ActionResult & { newCampaignId?: string } => {
    const source = campaigns.find((c) => c.id === campaignId);
    if (!source) return { ok: false, message: 'Campaign not found.' };
    const newId = `c_${Date.now()}`;
    const cloned: Campaign = {
      ...source,
      id: newId,
      status: 'draft',
      submittedAt: new Date().toISOString(),
      reviewedAt: undefined,
      reviewNote: undefined,
      campaignItem: {
        ...source.campaignItem,
        title: `${source.campaignItem.title} (Copy)`,
      },
      rankRewards: source.rankRewards.map((r, i) => ({ ...r, id: `rr_dup_${Date.now()}_${i}` })),
      randomDraw: {
        ...source.randomDraw,
        drawExecuted: false,
        drawResults: undefined,
      },
      pointsRedemption: source.pointsRedemption
        ? {
            ...source.pointsRedemption,
            totalRedeemed: 0,
            couponSummary: { issued: 0, available: 0, redeemed: 0, expired: 0, revoked: 0 },
            redemptionRecords: [],
          }
        : undefined,
      totalParticipants: 0,
      drawEntrantIds: [],
    };
    setCampaigns((prev) => [cloned, ...prev]);
    return { ok: true, message: `Duplicated as Draft: "${cloned.campaignItem.title}".`, newCampaignId: newId };
  };

  const cancelCampaign = (campaignId: string): ActionResult => {
    const source = campaigns.find((c) => c.id === campaignId);
    if (!source) return { ok: false, message: 'Campaign not found.' };
    if (source.status === 'live' || source.status === 'ended' || source.status === 'cancelled') {
      return { ok: false, message: 'Only Draft, Pending Review, Revision Required, or Upcoming campaigns can be cancelled.' };
    }
    setCampaigns((prev) =>
      prev.map((c) => (c.id === campaignId ? { ...c, status: 'cancelled' } : c))
    );
    return { ok: true, message: `"${source.campaignItem.title}" has been cancelled.` };
  };

  const setCampaignEnabled = (
    campaignId: string,
    enabled: boolean,
    actorName?: string
  ): ActionResult => {
    const source = campaigns.find((c) => c.id === campaignId);
    if (!source) return { ok: false, message: 'Campaign not found.' };
    if (source.status !== 'live' && source.status !== 'upcoming') {
      return {
        ok: false,
        message: 'Only Approved (Upcoming or Live) campaigns can be enabled or disabled.',
      };
    }
    const currentlyEnabled = source.isEnabled !== false;
    if (currentlyEnabled === enabled) {
      return {
        ok: true,
        message: `"${source.campaignItem.title}" is already ${enabled ? 'enabled' : 'disabled'}.`,
      };
    }
    const merchant = merchants.find((m) => m.id === source.merchantId);
    const nowIso = new Date().toISOString();
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              isEnabled: enabled,
              disabledAt: enabled ? undefined : nowIso,
              disabledBy: enabled ? undefined : actorName || merchant?.ownerName || 'Merchant',
            }
          : c
      )
    );
    return {
      ok: true,
      message: enabled
        ? `"${source.campaignItem.title}" is enabled and visible on TopGo User App.`
        : `"${source.campaignItem.title}" has been disabled and hidden from TopGo User App.`,
    };
  };

  const generateCouponCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    const prefix = rewardSettings.couponCodePrefix.trim().toUpperCase() || 'TG';
    return `${prefix}-${suffix}`;
  };

  const runCampaignRandomDraw = (campaignId: string): ActionResult => {
    const campaign = campaigns.find((c) => c.id === campaignId);
    if (!campaign) return { ok: false, message: 'Campaign not found.' };
    if (!campaign.randomDraw.enabled) {
      return { ok: false, message: 'Random draw is not enabled for this campaign.' };
    }
    if (campaign.randomDraw.drawExecuted) {
      return { ok: false, message: 'Random draw has already been executed for this campaign.' };
    }

    const merchant = merchants.find((m) => m.id === campaign.merchantId);
    const lb = getCampaignLeaderboard(campaignId);
    const rankWinnerIds = new Set(
      lb
        .filter((_, idx) => {
          const rank = idx + 1;
          return campaign.rankRewards.some((r) => rank >= r.rankFrom && rank <= r.rankTo);
        })
        .map((e) => e.userId)
    );

    // Only users outside rank reward winning ranges are eligible for Random Draw
    const eligibleFromLeaderboard = lb.filter((e) => !rankWinnerIds.has(e.userId));
    const lbUserIds = new Set(lb.map((e) => e.userId));
    const extraEntrantIds = campaign.drawEntrantIds.filter(
      (uid) => !rankWinnerIds.has(uid) && !lbUserIds.has(uid)
    );

    const combinedPool = [
      ...eligibleFromLeaderboard.map((e) => ({
        userId: e.userId,
        userName: e.userName,
        userHandle: e.userHandle,
        originalRank: lb.findIndex((item) => item.userId === e.userId) + 1,
        score: e.score,
      })),
      ...extraEntrantIds.map((uid, idx) => ({
        userId: uid,
        userName: uid === user.id ? user.name : `Member ${uid.replace('u_', '').toUpperCase()}`,
        userHandle: uid === user.id ? user.handle : `@${uid.replace('u_', '')}`,
        originalRank: lb.length + idx + 1,
        score: 0,
      })),
    ];

    const poolEntries =
      combinedPool.length > 0
        ? combinedPool
        : [
            {
              userId: user.id,
              userName: user.name,
              userHandle: user.handle,
              originalRank: lb.length + 1,
              score: 0,
            },
          ];

    const shuffled = [...poolEntries].sort(() => Math.random() - 0.5);
    const selectedWinners = shuffled.slice(
      0,
      Math.min(campaign.randomDraw.winnerCount, shuffled.length)
    );

    const origPrice = campaign.randomDraw.retailValue || campaign.campaignItem.retailValue;
    const prizeImage = campaign.randomDraw.imageUrl || campaign.campaignItem.imageUrl;
    const isDiscountDraw = campaign.randomDraw.rewardType === 'Discount';
    const drawDiscountPct = isDiscountDraw
      ? Math.max(1, Math.min(100, campaign.randomDraw.discountPercent ?? 30))
      : 100;
    const nowIso = new Date().toISOString();

    // Create unclaimed rewards — Coupon Code is generated ONLY after the user taps Claim Reward
    const newRewards: ClaimableReward[] = selectedWinners.map((winner) => ({
      id: `rw_draw_${Date.now()}_${winner.userId}`,
      campaignId: campaign.id,
      campaignTitle: campaign.campaignItem.title,
      merchantId: campaign.merchantId,
      merchantName: campaign.merchantName,
      merchantAddress: merchant?.address || campaign.shopDetails.branchLocation,
      merchantLogoUrl: merchant?.avatarUrl || campaign.campaignItem.imageUrl,
      pickupInstructions: campaign.shopDetails.pickupInstructions,
      userId: winner.userId,
      prizeTitle: campaign.randomDraw.prizeTitle,
      rewardDescription: `Random Draw prize from ${campaign.campaignItem.title}.`,
      rewardImageUrl: prizeImage,
      rewardSource: 'Random Draw',
      rewardType: isDiscountDraw ? 'Discount' : 'Free',
      originalPrice: origPrice,
      discountPercent: drawDiscountPct,
      wonAt: nowIso,
      claimed: false,
    }));

    const drawResults = selectedWinners.map((winner, idx) => ({
      userId: winner.userId,
      userName: winner.userName,
      originalRank: winner.originalRank,
      score: winner.score,
      prizeTitle: campaign.randomDraw.prizeTitle,
      rewardId: newRewards[idx].id,
    }));

    setClaimableRewards((prev) => [...newRewards, ...prev]);
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              randomDraw: { ...c.randomDraw, drawExecuted: true, drawResults },
            }
          : c
      )
    );

    return {
      ok: true,
      message: `Random draw completed for ${selectedWinners.length} winner(s). Coupon codes will be generated after each winner claims their reward.`,
    };
  };

  const issueRankRewardCoupon = (
    campaignId: string,
    entry: LeaderboardEntry,
    prizeTitle: string,
    rank: number
  ): ActionResult => {
    const campaign = campaigns.find((c) => c.id === campaignId);
    if (!campaign) return { ok: false, message: 'Campaign not found.' };
    const existingCoupon = coupons.find(
      (cp) => cp.campaignId === campaignId && cp.userId === entry.userId && cp.rewardSource === 'Rank Reward'
    );
    if (existingCoupon) {
      return { ok: false, message: `Rank reward already claimed by ${entry.userName} (${existingCoupon.code}).` };
    }
    const existingReward = claimableRewards.find(
      (rw) => rw.campaignId === campaignId && rw.userId === entry.userId && rw.rewardSource === 'Rank Reward'
    );
    if (existingReward) {
      return { ok: false, message: `Rank reward already sent to ${entry.userName}. Waiting for user to claim.` };
    }
    const merchant = merchants.find((m) => m.id === campaign.merchantId);
    const matchingTier = campaign.rankRewards.find((r) => rank >= r.rankFrom && rank <= r.rankTo);
    const pctMatch = prizeTitle.match(/(\d+)%\s*off/i);
    const discountPercent =
      matchingTier?.rewardType === 'Discount'
        ? Math.min(100, matchingTier.discountPercent ?? 50)
        : matchingTier?.rewardType === 'Free'
        ? 100
        : pctMatch
        ? Math.min(100, Number(pctMatch[1]))
        : 100;
    const isFree = discountPercent === 100;
    const origPrice = matchingTier?.retailValue || campaign.campaignItem.retailValue;

    const reward: ClaimableReward = {
      id: `rw_rank_${Date.now()}_${entry.userId}`,
      campaignId: campaign.id,
      campaignTitle: campaign.campaignItem.title,
      merchantId: campaign.merchantId,
      merchantName: campaign.merchantName,
      merchantAddress: merchant?.address || campaign.shopDetails.branchLocation,
      merchantLogoUrl: merchant?.avatarUrl || campaign.campaignItem.imageUrl,
      pickupInstructions: campaign.shopDetails.pickupInstructions,
      userId: entry.userId,
      prizeTitle,
      rewardDescription: `Rank #${rank} reward from ${campaign.campaignItem.title}.`,
      rewardImageUrl: campaign.campaignItem.imageUrl,
      rewardSource: 'Rank Reward',
      rankAchieved: rank,
      rewardType: isFree ? 'Free' : 'Discount',
      originalPrice: origPrice,
      discountPercent,
      wonAt: new Date().toISOString(),
      claimed: false,
    };
    setClaimableRewards((prev) => [reward, ...prev]);
    return {
      ok: true,
      message: `Reward sent to ${entry.userName}. Coupon code will appear once the user clicks Claim.`,
    };
  };

  const parseCouponLookup = (rawInput: string): string => {
    const trimmed = rawInput.trim();
    if (!trimmed) return '';
    // Support scanned QR payload format: TOPGO|<couponId>|<couponCode>
    if (trimmed.toUpperCase().startsWith('TOPGO|')) {
      const parts = trimmed.split('|');
      return (parts[2] || parts[1] || '').trim().toUpperCase();
    }
    return trimmed.toUpperCase();
  };

  const verifyCouponCode = (
    rawInput: string,
    merchantId?: string
  ): CouponVerificationResult => {
    const normalized = parseCouponLookup(rawInput);
    if (!normalized) {
      return {
        valid: false,
        statusKey: 'invalid',
        message: 'Invalid Coupon Code.',
      };
    }

    const target = coupons.find(
      (c) => c.code.toUpperCase() === normalized || c.id.toUpperCase() === normalized
    );
    if (!target) {
      return {
        valid: false,
        statusKey: 'invalid',
        message: 'Invalid Coupon Code.',
      };
    }

    if (merchantId && target.merchantId !== merchantId) {
      return {
        valid: false,
        statusKey: 'wrong_merchant',
        message: 'This coupon does not belong to your shop.',
        coupon: target,
      };
    }

    const status = getCouponComputedStatus(target);
    if (status === 'redeemed') {
      return {
        valid: false,
        statusKey: 'redeemed',
        message: 'This coupon has already been redeemed.',
        coupon: target,
      };
    }
    if (status === 'revoked') {
      return {
        valid: false,
        statusKey: 'revoked',
        message: 'This coupon has been revoked.',
        coupon: target,
      };
    }
    if (status === 'expired') {
      return {
        valid: false,
        statusKey: 'expired',
        message: 'This coupon has expired.',
        coupon: target,
      };
    }

    return {
      valid: true,
      statusKey: 'valid',
      message: 'Coupon Verified Successfully',
      coupon: target,
    };
  };

  const redeemCouponByCode = (
    code: string,
    merchantId?: string,
    staffName?: string
  ): ActionResult & { coupon?: Coupon } => {
    const verification = verifyCouponCode(code, merchantId);
    if (!verification.valid || !verification.coupon) {
      return {
        ok: false,
        message: verification.message,
        coupon: verification.coupon,
      };
    }

    const target = verification.coupon;
    const merchant = merchants.find((m) => m.id === (merchantId || target.merchantId));
    const authorizedStaff = staffName?.trim() || `${merchant?.ownerName || 'Authorized Staff'} (Staff)`;

    const updated: Coupon = {
      ...target,
      status: 'redeemed',
      redeemedAt: new Date().toISOString(),
      redeemedBy: authorizedStaff,
      redeemedByMerchant: merchant?.name || target.merchantName,
    };
    setCoupons((prev) => prev.map((c) => (c.id === target.id ? updated : c)));
    return {
      ok: true,
      message: `Coupon ${target.code} redeemed successfully for ${target.userName}.`,
      coupon: updated,
    };
  };

  const generateUniqueCouponCode = () => {
    const existingCodes = new Set(coupons.map((c) => c.code.toUpperCase()));
    let candidate = generateCouponCode();
    let guard = 0;
    while (existingCodes.has(candidate.toUpperCase()) && guard < 20) {
      candidate = generateCouponCode();
      guard += 1;
    }
    return candidate;
  };

  const generateUniqueCouponId = () => {
    const existingIds = new Set(coupons.map((c) => c.id));
    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    let candidate = `CPN-${dateStamp}-${Math.floor(1000 + Math.random() * 9000)}`;
    let guard = 0;
    while (existingIds.has(candidate) && guard < 20) {
      candidate = `CPN-${dateStamp}-${Math.floor(1000 + Math.random() * 9000)}`;
      guard += 1;
    }
    return candidate;
  };

  const claimReward = (rewardId: string): ActionResult & { coupon?: Coupon } => {
    const target = claimableRewards.find((r) => r.id === rewardId);
    if (!target) {
      return { ok: false, message: 'Reward not found.' };
    }
    if (target.claimed || target.claimedCouponId) {
      const existing = coupons.find((c) => c.id === target.claimedCouponId);
      return {
        ok: false,
        message: 'This reward has already been claimed. Each reward can only generate one coupon.',
        coupon: existing,
      };
    }

    const isDiscount = target.rewardType === 'Discount';
    const pct = isDiscount ? Math.max(1, Math.min(100, target.discountPercent)) : 100;
    const discountAmount = Number(((target.originalPrice * pct) / 100).toFixed(2));
    const finalPayment = Number((target.originalPrice - discountAmount).toFixed(2));

    const newCoupon: Coupon = {
      id: generateUniqueCouponId(),
      code: generateUniqueCouponCode(),
      campaignId: target.campaignId,
      campaignTitle: target.campaignTitle,
      merchantId: target.merchantId,
      merchantName: target.merchantName,
      merchantAddress: target.merchantAddress,
      userId: target.userId,
      userName: user.name,
      customerHandle: user.handle,
      customerEmail: user.email,
      prizeTitle: target.prizeTitle,
      rewardImageUrl: target.rewardImageUrl,
      rewardSource: target.rewardSource,
      rankAchieved: target.rankAchieved,
      rewardType: target.rewardType,
      originalPrice: target.originalPrice,
      discountPercent: pct,
      discountAmount,
      finalPayment,
      status: 'active',
      issuedAt: new Date().toISOString(),
    };

    setCoupons((prev) => [newCoupon, ...prev]);
    setClaimableRewards((prev) =>
      prev.map((r) =>
        r.id === rewardId ? { ...r, claimed: true, claimedCouponId: newCoupon.id } : r
      )
    );
    if (target.rewardSource === 'Random Draw') {
      setCampaigns((prev) =>
        prev.map((c) => {
          if (c.id !== target.campaignId || !c.randomDraw.drawResults) return c;
          return {
            ...c,
            randomDraw: {
              ...c.randomDraw,
              drawResults: c.randomDraw.drawResults.map((w) =>
                w.userId === target.userId || w.rewardId === rewardId
                  ? { ...w, couponId: newCoupon.id, couponCode: newCoupon.code }
                  : w
              ),
            },
          };
        })
      );
    }

    return {
      ok: true,
      message: `Reward claimed! Coupon ${newCoupon.code} (${newCoupon.id}) is now ready in Available.`,
      coupon: newCoupon,
    };
  };

  const revokeCoupon = (
    couponId: string,
    reason?: string,
    adminName = 'Sreynich Lim (Super Admin)'
  ): ActionResult => {
    const target = coupons.find((c) => c.id === couponId);
    if (!target) return { ok: false, message: 'Coupon not found.' };
    if (target.status === 'redeemed') {
      return { ok: false, message: 'Already redeemed coupons cannot be revoked.' };
    }
    if (target.status === 'revoked') {
      return { ok: false, message: 'Coupon is already revoked.' };
    }
    const cleanReason = (reason || '').trim();
    if (!cleanReason) {
      return { ok: false, message: 'A revocation reason is required.' };
    }
    const nowIso = new Date().toISOString();
    setCoupons((prev) =>
      prev.map((c) =>
        c.id === couponId
          ? {
              ...c,
              status: 'revoked',
              revokedAt: nowIso,
              revokedBy: adminName,
              revokeReason: cleanReason,
            }
          : c
      )
    );
    return { ok: true, message: `Coupon ${target.code} has been revoked.` };
  };

  // User App Actions
  const claimHourlyScore = (): ActionResult & { earned?: number } => {
    if (user.lastHourlyClaimAt) {
      const elapsedMs = Date.now() - new Date(user.lastHourlyClaimAt).getTime();
      const cooldownMs = scoreSettings.hourlyCooldownMinutes * 60 * 1000;
      if (elapsedMs < cooldownMs) {
        const minsLeft = Math.ceil((cooldownMs - elapsedMs) / 60000);
        return { ok: false, message: `Hourly check-in available in ${minsLeft} min.` };
      }
    }
    const pts = scoreSettings.hourlyScore;
    const nowIso = new Date().toISOString();
    setUser((prev) => ({
      ...prev,
      scoreBalance: prev.scoreBalance + pts,
      lastHourlyClaimAt: nowIso,
    }));
    setTransactions((prev) => [
      {
        id: `tx_${Date.now()}`,
        userId: user.id,
        type: 'hourly',
        label: 'Hourly Check-in Claim',
        amount: pts,
        createdAt: nowIso,
      },
      ...prev,
    ]);
    return { ok: true, earned: pts, message: `+${pts} scores claimed!` };
  };

  const simulateInviteFriend = (friendName: string): ActionResult & { earned?: number } => {
    const cleanName = friendName.trim() || 'Jordan Lee';
    const nowDate = new Date();
    const todayInvitesCount = transactions.filter(
      (t) => t.userId === user.id && t.type === 'invite' && isSameUtcDay(t.createdAt, nowDate)
    ).length;

    const hitDailyCap =
      scoreSettings.maxDailyInvitesEnabled &&
      todayInvitesCount >= scoreSettings.maxDailyInvites;
    const pts = hitDailyCap ? 0 : scoreSettings.inviteScore;
    const nowIso = nowDate.toISOString();

    setUser((prev) => ({
      ...prev,
      scoreBalance: prev.scoreBalance + pts,
      invitesAccepted: prev.invitesAccepted + 1,
    }));
    setTransactions((prev) => [
      {
        id: `tx_${Date.now()}`,
        userId: user.id,
        type: 'invite',
        label:
          pts > 0
            ? `Friend Invited · ${cleanName} joined`
            : `Friend Invited · ${cleanName} (daily cap reached)`,
        amount: pts,
        createdAt: nowIso,
      },
      ...prev,
    ]);
    return {
      ok: true,
      earned: pts,
      message:
        pts > 0
          ? `${cleanName} joined with your code! +${pts} scores awarded.`
          : `${cleanName} joined! Daily referral cap (${scoreSettings.maxDailyInvites}/day) reached — 0 scores awarded.`,
    };
  };

  const enterRandomDraw = (campaignId: string): ActionResult => {
    const campaign = campaigns.find((c) => c.id === campaignId);
    if (!campaign || campaign.status !== 'live') {
      return { ok: false, message: 'Campaign is not currently live.' };
    }
    if (campaign.isEnabled === false) {
      return { ok: false, message: 'This campaign is currently disabled by the merchant.' };
    }
    if (campaign.drawEntrantIds.includes(user.id)) {
      return { ok: true, message: 'You are already entered in this Random Draw!' };
    }
    if (user.scoreBalance < campaign.randomDraw.minScoreToEnter) {
      return {
        ok: false,
        message: `Requires at least ${campaign.randomDraw.minScoreToEnter} scores to enter.`,
      };
    }

    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId
          ? {
              ...c,
              totalParticipants: c.drawEntrantIds.includes(user.id)
                ? c.totalParticipants
                : c.totalParticipants + 1,
              drawEntrantIds: [...c.drawEntrantIds, user.id],
            }
          : c
      )
    );
    setUser((prev) => ({
      ...prev,
      joinedCampaignIds: prev.joinedCampaignIds.includes(campaignId)
        ? prev.joinedCampaignIds
        : [...prev.joinedCampaignIds, campaignId],
    }));

    return { ok: true, message: 'Entered Random Draw! Watch My Rewards for draw results.' };
  };

  const boostCampaignRank = (campaignId: string, pointsToSpend: number): ActionResult => {
    const campaign = campaigns.find((c) => c.id === campaignId);
    if (!campaign || campaign.status !== 'live') {
      return { ok: false, message: 'Campaign is not live.' };
    }
    if (campaign.isEnabled === false) {
      return { ok: false, message: 'This campaign is currently disabled by the merchant.' };
    }
    if (pointsToSpend <= 0) {
      return { ok: false, message: 'Select a valid score amount to boost.' };
    }
    if (pointsToSpend < scoreSettings.minBoostScore) {
      return {
        ok: false,
        message: `Minimum ${scoreSettings.minBoostScore} scores required per Boost Rank.`,
      };
    }
    if (user.scoreBalance < pointsToSpend) {
      return { ok: false, message: 'Insufficient score balance.' };
    }

    const nowIso = new Date().toISOString();
    setUser((prev) => ({
      ...prev,
      scoreBalance: prev.scoreBalance - pointsToSpend,
      joinedCampaignIds: prev.joinedCampaignIds.includes(campaignId)
        ? prev.joinedCampaignIds
        : [...prev.joinedCampaignIds, campaignId],
    }));

    setLeaderboard((prev) => {
      const existing = prev.find((e) => e.campaignId === campaignId && e.userId === user.id);
      if (existing) {
        return prev.map((e) =>
          e.id === existing.id
            ? { ...e, score: e.score + pointsToSpend, boostedAt: nowIso }
            : e
        );
      }
      return [
        ...prev,
        {
          id: `lb_${Date.now()}`,
          campaignId,
          userId: user.id,
          userName: user.name,
          userHandle: user.handle,
          score: pointsToSpend,
          boostedAt: nowIso,
        },
      ];
    });

    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId && !user.joinedCampaignIds.includes(campaignId)
          ? { ...c, totalParticipants: c.totalParticipants + 1 }
          : c
      )
    );

    setTransactions((prev) => [
      {
        id: `tx_${Date.now()}`,
        userId: user.id,
        type: 'boost_spend',
        label: 'Boosted Leaderboard Rank',
        campaignTitle: campaign.campaignItem.title,
        amount: -pointsToSpend,
        createdAt: nowIso,
      },
      ...prev,
    ]);

    return { ok: true, message: `Boosted rank by +${pointsToSpend} points!` };
  };

  const submitUserComment = (
    campaignId: string,
    text: string,
    mediaUrls: string[]
  ): CommentSubmissionResult => {
    const cleanText = text.trim();
    if (!cleanText) {
      return {
        ok: false,
        error: 'Please enter a comment before submitting.',
        earnedScore: 0,
        withinDailyLimit: false,
      };
    }
    const campaign = campaigns.find((c) => c.id === campaignId);
    if (!campaign || campaign.status !== 'live') {
      return {
        ok: false,
        error: 'Comments can only be posted on live campaigns.',
        earnedScore: 0,
        withinDailyLimit: false,
      };
    }
    if (campaign.isEnabled === false) {
      return {
        ok: false,
        error: 'This campaign is currently disabled by the merchant.',
        earnedScore: 0,
        withinDailyLimit: false,
      };
    }

    const nowDate = new Date();
    const nowIso = nowDate.toISOString();

    const activeUserCommentsToday = comments.filter(
      (c) => !c.isDeleted && c.userId === user.id && isSameUtcDay(c.createdAt, nowDate)
    );
    const activeCampaignCommentsToday = activeUserCommentsToday.filter(
      (c) => c.campaignId === campaignId
    );

    // Duplicate / spam submission protection (no duplicate text rewarded or posted on same campaign today)
    const normalizedInput = cleanText.toLowerCase();
    const isDuplicateToday = activeCampaignCommentsToday.some(
      (c) => c.text.trim().toLowerCase() === normalizedInput
    );
    if (isDuplicateToday) {
      return {
        ok: false,
        error: 'Duplicate comment detected on this campaign today. Please share original feedback.',
        earnedScore: 0,
        withinDailyLimit: false,
      };
    }

    // Per-campaign, per-user, per-day independent eligibility + max scored campaigns per day
    const scoredCampaignIdsToday = new Set(
      activeUserCommentsToday.filter((c) => c.earnedScore > 0).map((c) => c.campaignId)
    );
    const campaignAlreadyScoredToday = scoredCampaignIdsToday.has(campaignId);
    const withinDailyCampaignLimit =
      campaignAlreadyScoredToday || scoredCampaignIdsToday.size < scoreSettings.dailyCommentLimit;

    const alreadyEarnedOnCampaign = activeCampaignCommentsToday.some(
      (c) => (c.baseScoreEarned ?? c.earnedScore) > 0
    );

    // Text, photo, and video comments earn the exact same score once per campaign per day
    const totalEarned =
      scoreSettings.commentScoringEnabled &&
      withinDailyCampaignLimit &&
      !alreadyEarnedOnCampaign
        ? scoreSettings.commentScore
        : 0;

    const newComment: CampaignComment = {
      id: `cm_${Date.now()}`,
      campaignId,
      campaignTitle: campaign.campaignItem.title,
      userId: user.id,
      userName: user.name,
      text: cleanText,
      mediaUrls,
      earnedScore: totalEarned,
      baseScoreEarned: totalEarned,
      withinDailyLimit: withinDailyCampaignLimit,
      dailyLimitSnapshot: scoreSettings.dailyCommentLimit,
      createdAt: nowIso,
    };

    setComments((prev) => [newComment, ...prev]);

    if (totalEarned > 0) {
      setUser((prev) => ({
        ...prev,
        scoreBalance: prev.scoreBalance + totalEarned,
        lastCommentAt: nowIso,
      }));
      setTransactions((prev) => [
        {
          id: `tx_${Date.now()}`,
          userId: user.id,
          type: 'comment',
          label: 'Campaign Comment Score',
          campaignTitle: campaign.campaignItem.title,
          amount: totalEarned,
          createdAt: nowIso,
        },
        ...prev,
      ]);
    } else {
      setUser((prev) => ({ ...prev, lastCommentAt: nowIso }));
    }

    return {
      ok: true,
      earnedScore: totalEarned,
      withinDailyLimit: withinDailyCampaignLimit,
      comment: newComment,
    };
  };

  const reverseCommentScore = (commentId: string): ActionResult => {
    const target = comments.find((c) => c.id === commentId);
    if (!target || target.isDeleted) {
      return { ok: false, message: 'Comment not found or already removed.' };
    }
    const ptsToReverse = target.earnedScore;
    const nowIso = new Date().toISOString();

    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? {
              ...c,
              isDeleted: true,
              earnedScore: 0,
              baseScoreEarned: 0,
            }
          : c
      )
    );

    if (ptsToReverse > 0 && target.userId === user.id) {
      setUser((prev) => ({
        ...prev,
        scoreBalance: Math.max(0, prev.scoreBalance - ptsToReverse),
      }));
      setTransactions((prev) => [
        {
          id: `tx_rev_${Date.now()}`,
          userId: user.id,
          type: 'comment',
          label: 'Comment Deleted · Score Reversed',
          campaignTitle: target.campaignTitle,
          amount: -ptsToReverse,
          createdAt: nowIso,
        },
        ...prev,
      ]);
    }

    return {
      ok: true,
      message:
        ptsToReverse > 0
          ? `Comment removed and ${ptsToReverse} earned points reversed.`
          : 'Comment removed.',
    };
  };

  const resetDemoData = () => {
    setMerchants(INITIAL_MERCHANTS);
    setActiveMerchantId('m_kopi');
    setCampaigns(INITIAL_CAMPAIGNS);
    setApplications(INITIAL_CAMPAIGN_APPLICATIONS);
    setAdminUsers(INITIAL_ADMIN_USERS);
    setLeaderboard(INITIAL_LEADERBOARD);
    setComments(INITIAL_COMMENTS);
    setCoupons(INITIAL_COUPONS);
    setClaimableRewards(INITIAL_CLAIMABLE_REWARDS);
    setTransactions(INITIAL_TRANSACTIONS);
    setUser(INITIAL_USER);
    setScoreSettings(INITIAL_SCORE_SETTINGS);
    setRewardSettings(INITIAL_REWARD_SETTINGS);
  };

  return (
    <TopGoContext.Provider
      value={{
        activeSystem,
        setActiveSystem,
        visibleSystems,
        setSystemVisible,
        activeMerchantId,
        setActiveMerchantId,
        activeMerchant,
        merchants,
        campaigns,
        applications,
        adminUsers,
        leaderboard,
        comments,
        coupons,
        claimableRewards,
        transactions,
        user,
        scoreSettings,
        rewardSettings,
        todayScoredCommentsCount,
        remainingScoredCommentsToday,
        getCouponEffectiveExpiry,
        getCouponComputedStatus,
        getCampaignLeaderboard,
        getUserCampaignRank,
        approveMerchant,
        rejectMerchant,
        disableMerchant,
        enableMerchant,
        approveCampaign,
        requestCampaignRevision,
        rejectCampaign,
        endCampaign,
        updateApplicationStatus,
        addApplicationNote,
        createMerchantFromApplication,
        inviteAdminUser,
        updateAdminRole,
        toggleAdminStatus,
        updateScoreSettings,
        updateRewardSettings,
        updateMerchantProfile,
        submitCampaignForReview,
        duplicateCampaign,
        cancelCampaign,
        setCampaignEnabled,
        runCampaignRandomDraw,
        issueRankRewardCoupon,
        verifyCouponCode,
        redeemCouponByCode,
        claimReward,
        revokeCoupon,
        claimHourlyScore,
        simulateInviteFriend,
        enterRandomDraw,
        boostCampaignRank,
        submitUserComment,
        reverseCommentScore,
        resetDemoData,
      }}
    >
      {children}
    </TopGoContext.Provider>
  );
};

export const useTopGo = () => {
  const ctx = useContext(TopGoContext);
  if (!ctx) throw new Error('useTopGo must be used within TopGoProvider');
  return ctx;
};
