import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, HelpCircle } from 'lucide-react';
import {
  CHECKIN_USER_GROUPS,
  DailyCheckinConfig,
  LoyaltyEarningMethod,
  LoyaltyPointsSettings,
  computeCheckinCycleTotal,
} from '../../context/LoyaltyPrototypeContext';

interface EarnPointsSettingsPanelProps {
  pointsSettings: LoyaltyPointsSettings;
  checkinConfig: DailyCheckinConfig;
  earningMethods: LoyaltyEarningMethod[];
  onSavePointsSettings: (next: LoyaltyPointsSettings) => void;
  onSaveCheckinConfig: (next: DailyCheckinConfig) => { ok: boolean; error?: string };
  onSaveEarningMethod: (updated: LoyaltyEarningMethod) => void;
}

const INPUT_BASE =
  'h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-900 tabular-nums transition-colors hover:border-slate-300 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-500/15';

const ADVANCED_INPUT =
  'w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 tabular-nums transition-colors hover:border-slate-300 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-500/15';

const METHOD_HINTS: Record<string, string> = {
  write_review: 'Verified review after visit',
  upload_photos: 'Venue or dish photo attached',
  complete_booking: 'Confirmed or completed booking',
  referral: 'Friend signs up via referral',
};

function nonNegativeInt(raw: string): number {
  if (raw === '') return 0;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.floor(num);
}

function OrangeSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
        checked ? 'bg-orange-500' : 'bg-slate-200'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transform transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function InlineNumber({
  value,
  ariaLabel,
  onChange,
  widthClass = 'w-16',
  max,
  disabled,
}: {
  value: number;
  ariaLabel: string;
  onChange: (val: number) => void;
  widthClass?: string;
  max?: number;
  disabled?: boolean;
}) {
  return (
    <input
      type="number"
      min={0}
      max={max}
      step={1}
      disabled={disabled}
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(nonNegativeInt(e.target.value))}
      className={`${INPUT_BASE} ${widthClass} text-center disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed`}
    />
  );
}

function ExpandButton({
  isOpen,
  onClick,
  ariaLabel,
}: {
  isOpen: boolean;
  onClick: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={isOpen}
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
        isOpen
          ? 'bg-orange-50 text-orange-600'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
      }`}
    >
      <span>More</span>
      <ChevronDown
        className={`w-3.5 h-3.5 transition-transform duration-200 ${
          isOpen ? 'rotate-180 text-orange-500' : ''
        }`}
      />
    </button>
  );
}

function HelpTip({
  text,
  align = 'center',
}: {
  text: string;
  align?: 'left' | 'center' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const posClass =
    align === 'left'
      ? 'left-0'
      : align === 'right'
      ? 'right-0'
      : 'left-1/2 -translate-x-1/2';

  return (
    <span
      className="relative inline-flex items-center align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={text}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        onBlur={() => setOpen(false)}
        className="text-slate-400 hover:text-orange-500 focus:text-orange-500 focus:outline-none transition-colors cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className={`absolute bottom-full mb-2 ${posClass} z-30 w-56 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-normal leading-relaxed normal-case tracking-normal text-white shadow-lg pointer-events-none`}
        >
          {text}
        </span>
      )}
    </span>
  );
}

export const EarnPointsSettingsPanel: React.FC<EarnPointsSettingsPanelProps> = ({
  pointsSettings,
  checkinConfig,
  earningMethods,
  onSavePointsSettings,
  onSaveCheckinConfig,
  onSaveEarningMethod,
}) => {
  const configurableMethods = useMemo(
    () =>
      earningMethods.filter(
        (m) =>
          m.methodKey !== 'daily_checkin' &&
          m.methodKey !== 'consecutive_checkin' &&
          m.methodKey !== 'campaign'
      ),
    [earningMethods]
  );

  const [settingsDraft, setSettingsDraft] = useState<LoyaltyPointsSettings>(() => ({
    ...pointsSettings,
  }));

  const [checkinDraft, setCheckinDraft] = useState<DailyCheckinConfig>(() => ({
    ...checkinConfig,
    streakEnabled: true,
    selectedUserGroups: [...checkinConfig.selectedUserGroups],
    dayRewards: [...checkinConfig.dayRewards] as DailyCheckinConfig['dayRewards'],
  }));

  const [methodsDraft, setMethodsDraft] = useState<Record<string, LoyaltyEarningMethod>>(() => {
    const map: Record<string, LoyaltyEarningMethod> = {};
    for (const m of configurableMethods) {
      map[m.id] = { ...m };
    }
    return map;
  });

  // Start collapsed so all 6 rules + inline Points / Max inputs fit cleanly in one glance
  const [openKey, setOpenKey] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [dirty, setDirty] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const cycleTotal = useMemo(() => computeCheckinCycleTotal(checkinDraft), [checkinDraft]);

  const toggleAdvanced = (key: string) => {
    setOpenKey((prev) => (prev === key ? '' : key));
  };

  const markDirty = () => {
    setDirty(true);
    if (errorMsg) setErrorMsg('');
    if (savedNotice) setSavedNotice(false);
  };

  const patchSettings = (partial: Partial<LoyaltyPointsSettings>) => {
    setSettingsDraft((prev) => ({ ...prev, ...partial }));
    markDirty();
  };

  const patchCheckin = (partial: Partial<DailyCheckinConfig>) => {
    setCheckinDraft((prev) => ({ ...prev, ...partial }));
    markDirty();
  };

  const patchMethod = (id: string, partial: Partial<LoyaltyEarningMethod>) => {
    setMethodsDraft((prev) => {
      const current = prev[id];
      if (!current) return prev;
      return { ...prev, [id]: { ...current, ...partial } };
    });
    markDirty();
  };

  const handleToggleUserGroup = (group: string) => {
    setCheckinDraft((prev) => {
      const exists = prev.selectedUserGroups.includes(group);
      return {
        ...prev,
        selectedUserGroups: exists
          ? prev.selectedUserGroups.filter((g) => g !== group)
          : [...prev.selectedUserGroups, group],
      };
    });
    markDirty();
  };

  const handleDayRewardChange = (idx: number, val: number) => {
    setCheckinDraft((prev) => {
      const nextRewards = [...prev.dayRewards] as DailyCheckinConfig['dayRewards'];
      nextRewards[idx] = val;
      return { ...prev, dayRewards: nextRewards };
    });
    markDirty();
  };

  const handleCancel = () => {
    setSettingsDraft({ ...pointsSettings });
    setCheckinDraft({
      ...checkinConfig,
      streakEnabled: true,
      selectedUserGroups: [...checkinConfig.selectedUserGroups],
      dayRewards: [...checkinConfig.dayRewards] as DailyCheckinConfig['dayRewards'],
    });
    const resetMap: Record<string, LoyaltyEarningMethod> = {};
    for (const m of configurableMethods) {
      resetMap[m.id] = { ...m };
    }
    setMethodsDraft(resetMap);
    setDirty(false);
    setErrorMsg('');
    setSavedNotice(false);
  };

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();

    if (!checkinDraft.startDate || !checkinDraft.endDate) {
      setOpenKey('daily_checkin');
      setErrorMsg('Daily Check-in Rewards: Start Date and End Date are required.');
      return;
    }
    if (checkinDraft.endDate < checkinDraft.startDate) {
      setOpenKey('daily_checkin');
      setErrorMsg('Daily Check-in Rewards: End Date cannot be earlier than Start Date.');
      return;
    }
    if (
      checkinDraft.eligibleUsers === 'selected_groups' &&
      checkinDraft.selectedUserGroups.length === 0
    ) {
      setOpenKey('daily_checkin');
      setErrorMsg('Daily Check-in Rewards: Select at least one eligible user group.');
      return;
    }

    for (const m of configurableMethods) {
      const draft = methodsDraft[m.id];
      if (!draft) continue;
      if (draft.pointsAmount < 0 || draft.dailyLimit < 0 || draft.monthlyLimit < 0) {
        setOpenKey(draft.methodKey);
        setErrorMsg(`${draft.label}: Values cannot be negative.`);
        return;
      }
      if (draft.startDate && draft.endDate && draft.endDate < draft.startDate) {
        setOpenKey(draft.methodKey);
        setErrorMsg(`${draft.label}: End Date cannot be earlier than Start Date.`);
        return;
      }
    }

    const trimmedPointsName = settingsDraft.pointsName.trim() || 'TopGo Points';
    if (settingsDraft.dailyEarningLimit < 0 || settingsDraft.maxPointsPerUser < 0) {
      setErrorMsg('Global Points Policy: Limits cannot be negative.');
      return;
    }

    onSavePointsSettings({
      ...settingsDraft,
      pointsName: trimmedPointsName,
      pointsExpiration: 'No Expiration',
      automaticExpiration: 'Disabled',
    });

    const res = onSaveCheckinConfig({ ...checkinDraft, streakEnabled: true });
    if (!res.ok) {
      setOpenKey('daily_checkin');
      setErrorMsg(res.error ?? 'Could not save Daily Check-in Rewards.');
      return;
    }

    for (const m of configurableMethods) {
      const draft = methodsDraft[m.id];
      if (!draft) continue;
      if (JSON.stringify(draft) !== JSON.stringify(m)) {
        onSaveEarningMethod(draft);
      }
    }

    setDirty(false);
    setErrorMsg('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-5 max-w-5xl">
      <div>
        <h1 className="font-display font-bold text-slate-900 text-2xl tracking-tight">
          Earn Points Settings
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Edit points and daily limits directly inline. Open More on any row for schedule or
          advanced rules.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200">
        {/* 0. Global Points Policy (merged from Points Settings) */}
        <section className="rounded-t-2xl px-6 py-5 space-y-4">
          <div className="flex items-start sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-[15px] text-slate-900">
                  Global Points Policy
                </h2>
                <HelpTip
                  align="left"
                  text="Controls the entire TopGo Points program. Earned points never expire automatically."
                />
              </div>
              <p
                className={`text-xs mt-0.5 ${
                  settingsDraft.enabled ? 'text-slate-500' : 'text-amber-600 font-medium'
                }`}
              >
                {settingsDraft.enabled
                  ? 'Points never expire · Applies across User App & Merchant CMS'
                  : 'Program paused — earning & redemptions are temporarily disabled'}
              </p>
            </div>
            <OrangeSwitch
              checked={settingsDraft.enabled}
              label="Enable Loyalty Points Program"
              onChange={(enabled) => patchSettings({ enabled })}
            />
          </div>

          <div
            className={`grid grid-cols-1 sm:grid-cols-3 gap-4 transition-opacity ${
              settingsDraft.enabled ? '' : 'opacity-55'
            }`}
          >
            <label className="block">
              <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                Points Name
              </span>
              <input
                type="text"
                required
                value={settingsDraft.pointsName}
                onChange={(e) => patchSettings({ pointsName: e.target.value })}
                className={ADVANCED_INPUT}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 mb-1.5 flex items-center gap-1.5">
                <span>Daily Total Limit (pts/day)</span>
                <HelpTip
                  align="left"
                  text="Maximum total points a user can earn per day across all activities combined."
                />
              </span>
              <input
                type="number"
                min={0}
                step={1}
                value={settingsDraft.dailyEarningLimit}
                onChange={(e) =>
                  patchSettings({ dailyEarningLimit: nonNegativeInt(e.target.value) })
                }
                className={ADVANCED_INPUT}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 mb-1.5 flex items-center gap-1.5">
                <span>Max Balance per User</span>
                <HelpTip
                  align="right"
                  text="Maximum total points balance a single user account can hold."
                />
              </span>
              <input
                type="number"
                min={0}
                step={1}
                value={settingsDraft.maxPointsPerUser}
                onChange={(e) =>
                  patchSettings({ maxPointsPerUser: nonNegativeInt(e.target.value) })
                }
                className={ADVANCED_INPUT}
              />
            </label>
          </div>
        </section>

        {/* 1. Daily Check-in Rewards (Inline Day 1–7 Schedule + Collapsible General/Streak Rules) */}
        <section>
          <div className="px-6 py-5 space-y-4">
            <div className="flex items-start sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h2 className="font-display font-bold text-[15px] text-slate-900">
                    Daily Check-in Rewards
                  </h2>
                  <span className="text-xs font-semibold text-orange-600 tabular-nums">
                    7-day total: {cycleTotal} pts
                  </span>
                  <HelpTip
                    align="left"
                    text="Each day awards the exact points entered below (Day 7 has no extra bonus). The 7-day total updates automatically."
                  />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {checkinDraft.startDate} → {checkinDraft.endDate} · Cambodia (GMT+7)
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <ExpandButton
                  isOpen={openKey === 'daily_checkin'}
                  onClick={() => toggleAdvanced('daily_checkin')}
                  ariaLabel="Toggle Daily Check-in advanced settings"
                />
                <OrangeSwitch
                  checked={checkinDraft.enabled}
                  label="Enable Daily Check-in Rewards"
                  onChange={(enabled) => patchCheckin({ enabled })}
                />
              </div>
            </div>

            <div
              className={`grid grid-cols-4 sm:grid-cols-7 gap-2.5 transition-opacity ${
                checkinDraft.enabled ? '' : 'opacity-55'
              }`}
            >
              {checkinDraft.dayRewards.map((pts, idx) => {
                const dayNum = idx + 1;
                return (
                  <label key={dayNum} className="block">
                    <span
                      className={`text-[11px] font-medium mb-1 block ${
                        dayNum === 7 ? 'text-orange-600' : 'text-slate-500'
                      }`}
                    >
                      Day {dayNum}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      aria-label={`Day ${dayNum} points`}
                      value={pts}
                      onChange={(e) => handleDayRewardChange(idx, nonNegativeInt(e.target.value))}
                      className={`${ADVANCED_INPUT} text-center ${
                        dayNum === 7 ? 'border-orange-300' : ''
                      }`}
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {openKey === 'daily_checkin' && (
            <div className="px-6 py-5 bg-slate-50/70 border-t border-slate-100 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                    Eligible Users
                  </span>
                  <select
                    value={checkinDraft.eligibleUsers}
                    onChange={(e) =>
                      patchCheckin({
                        eligibleUsers: e.target.value as 'all' | 'selected_groups',
                      })
                    }
                    className={ADVANCED_INPUT}
                  >
                    <option value="all">All Registered Users</option>
                    <option value="selected_groups">Selected User Groups</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                    Start Date
                  </span>
                  <input
                    type="date"
                    value={checkinDraft.startDate}
                    onChange={(e) => patchCheckin({ startDate: e.target.value })}
                    className={ADVANCED_INPUT}
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                    End Date
                  </span>
                  <input
                    type="date"
                    value={checkinDraft.endDate}
                    onChange={(e) => patchCheckin({ endDate: e.target.value })}
                    className={ADVANCED_INPUT}
                  />
                </label>
              </div>

              {checkinDraft.eligibleUsers === 'selected_groups' && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  {CHECKIN_USER_GROUPS.map((group) => (
                    <label
                      key={group}
                      className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checkinDraft.selectedUserGroups.includes(group)}
                        onChange={() => handleToggleUserGroup(group)}
                        className="accent-orange-500 w-3.5 h-3.5 rounded"
                      />
                      <span>{group}</span>
                    </label>
                  ))}
                </div>
              )}

              <div className="bg-white rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-800">Repeat Cycle</p>
                    <p className="text-[11px] text-slate-400">Restart Day 1 after Day 7</p>
                  </div>
                  <OrangeSwitch
                    checked={checkinDraft.repeatCycle}
                    label="Repeat Cycle"
                    onChange={(repeatCycle) => patchCheckin({ repeatCycle })}
                  />
                </div>

                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-800">Missed-Day Reset</p>
                    <p className="text-[11px] text-slate-400">Reset to Day 1 if missed</p>
                  </div>
                  <OrangeSwitch
                    checked={checkinDraft.missedDayReset}
                    label="Missed-Day Reset"
                    onChange={(missedDayReset) => patchCheckin({ missedDayReset })}
                  />
                </div>

                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-800">One Check-in Per Day</p>
                    <p className="text-[11px] text-slate-400">Prevent duplicate rewards</p>
                  </div>
                  <OrangeSwitch
                    checked={checkinDraft.oneCheckinPerDay}
                    label="One Check-in Per Day"
                    onChange={(oneCheckinPerDay) => patchCheckin({ oneCheckinPerDay })}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Column Header for Inline Activity Rules (desktop) */}
        <div className="hidden lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1.6fr)_150px_132px] gap-4 px-6 py-2.5 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          <span>Earning Rule</span>
          <span>Reward Points</span>
          <span className="inline-flex items-center gap-1">
            <span>Daily Limit</span>
            <HelpTip
              align="right"
              text="Max number of rewarded actions per day (count, not points). Example: Max 3 / day = first 3 actions earn points."
            />
          </span>
          <span className="text-right">Status</span>
        </div>

        {/* 2–6. Inline Quick-Edit Earning Rules */}
        {configurableMethods.map((orig) => {
          const m = methodsDraft[orig.id] ?? orig;
          const isOpen = openKey === m.methodKey;

          return (
            <section key={m.id}>
              <div className="px-6 py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1.6fr)_150px_132px] gap-3.5 lg:gap-4 items-center">
                {/* Rule Name & Hint */}
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-[15px] text-slate-900 leading-snug">
                    {m.label}
                  </h2>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {METHOD_HINTS[m.methodKey] ?? m.triggerConditions}
                  </p>
                </div>

                {/* Inline Reward Points */}
                <div
                  className={`flex flex-wrap items-center gap-2 transition-opacity ${
                    m.enabled ? '' : 'opacity-50'
                  }`}
                >
                  {m.methodKey === 'write_review' && (
                    <>
                      <InlineNumber
                        value={m.pointsAmount}
                        ariaLabel="Write a Review points"
                        onChange={(val) => patchMethod(m.id, { pointsAmount: val })}
                      />
                      <span className="text-xs text-slate-500">pts / review</span>
                    </>
                  )}

                  {m.methodKey === 'upload_photos' && (
                    <>
                      <InlineNumber
                        value={m.pointsAmount}
                        ariaLabel="Upload Photos points"
                        onChange={(val) => patchMethod(m.id, { pointsAmount: val })}
                      />
                      <span className="text-xs text-slate-500">pts / photo</span>
                    </>
                  )}

                  {m.methodKey === 'complete_booking' && (
                    <>
                      <InlineNumber
                        value={m.pointsAmount}
                        ariaLabel="Complete Booking points"
                        onChange={(val) =>
                          patchMethod(m.id, {
                            pointsAmount: val,
                            bookingCalculationMode: 'fixed',
                          })
                        }
                      />
                      <span className="text-xs text-slate-500">pts / booking</span>
                    </>
                  )}

                  {m.methodKey === 'referral' && (
                    <>
                      <InlineNumber
                        value={m.newUserReward ?? 30}
                        ariaLabel="Referral new user points"
                        onChange={(val) => patchMethod(m.id, { newUserReward: val })}
                      />
                      <span className="text-xs text-slate-500">pts new user</span>
                    </>
                  )}

                </div>

                {/* Inline Daily Limit */}
                <div
                  className={`flex items-center gap-2 transition-opacity ${
                    m.enabled ? '' : 'opacity-50'
                  }`}
                >
                  <span className="text-xs text-slate-500">Max</span>
                  <InlineNumber
                    value={m.dailyLimit}
                    widthClass="w-14"
                    ariaLabel={`${m.label} max per day`}
                    onChange={(val) => patchMethod(m.id, { dailyLimit: val })}
                  />
                  <span className="text-xs text-slate-500">/ day</span>
                </div>

                {/* More + Enabled Toggle */}
                <div className="flex items-center justify-between lg:justify-end gap-2.5">
                  <ExpandButton
                    isOpen={isOpen}
                    onClick={() => toggleAdvanced(m.methodKey)}
                    ariaLabel={`Toggle ${m.label} advanced settings`}
                  />
                  <OrangeSwitch
                    checked={m.enabled}
                    label={`Enable ${m.label}`}
                    onChange={(enabled) => patchMethod(m.id, { enabled })}
                  />
                </div>
              </div>

              {/* Advanced Dropdown Drawer */}
              {isOpen && (
                <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 space-y-4">
                  {(m.methodKey === 'write_review' || m.methodKey === 'upload_photos') && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block">
                        <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                          Start Date
                        </span>
                        <input
                          type="date"
                          value={m.startDate}
                          onChange={(e) => patchMethod(m.id, { startDate: e.target.value })}
                          className={ADVANCED_INPUT}
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                          End Date
                        </span>
                        <input
                          type="date"
                          value={m.endDate}
                          onChange={(e) => patchMethod(m.id, { endDate: e.target.value })}
                          className={ADVANCED_INPUT}
                        />
                      </label>
                    </div>
                  )}

                  {m.methodKey === 'complete_booking' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <label className="block">
                        <span className="text-xs font-medium text-slate-700 mb-1.5 flex items-center gap-1.5">
                          <span>Qualifying Status</span>
                          <HelpTip
                            align="left"
                            text="Completed: points awarded after the booking/visit finishes. Confirmed: points awarded once the merchant confirms."
                          />
                        </span>
                        <select
                          value={m.qualifyingBookingStatus ?? 'Completed'}
                          onChange={(e) =>
                            patchMethod(m.id, {
                              qualifyingBookingStatus: e.target.value as
                                | 'Confirmed'
                                | 'Completed',
                            })
                          }
                          className={ADVANCED_INPUT}
                        >
                          <option value="Completed">Completed</option>
                          <option value="Confirmed">Confirmed</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                          Start Date
                        </span>
                        <input
                          type="date"
                          value={m.startDate}
                          onChange={(e) => patchMethod(m.id, { startDate: e.target.value })}
                          className={ADVANCED_INPUT}
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                          End Date
                        </span>
                        <input
                          type="date"
                          value={m.endDate}
                          onChange={(e) => patchMethod(m.id, { endDate: e.target.value })}
                          className={ADVANCED_INPUT}
                        />
                      </label>
                    </div>
                  )}

                  {m.methodKey === 'referral' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block">
                        <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                          Start Date
                        </span>
                        <input
                          type="date"
                          value={m.startDate}
                          onChange={(e) => patchMethod(m.id, { startDate: e.target.value })}
                          className={ADVANCED_INPUT}
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs font-medium text-slate-700 mb-1.5 block">
                          End Date
                        </span>
                        <input
                          type="date"
                          value={m.endDate}
                          onChange={(e) => patchMethod(m.id, { endDate: e.target.value })}
                          className={ADVANCED_INPUT}
                        />
                      </label>
                    </div>
                  )}

                </div>
              )}
            </section>
          );
        })}

        {/* Sticky-style Clean Action Footer */}
        <div className="px-6 py-4 bg-slate-50/70 rounded-b-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            {savedNotice ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-emerald-700 font-medium">
                  Saved and synced live to the User App
                </span>
              </>
            ) : dirty ? (
              <span className="text-orange-600 font-medium">You have unsaved changes</span>
            ) : (
              <span className="text-slate-500">All changes sync live to the User App</span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            {dirty && (
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Reset
              </button>
            )}
            <button
              type="submit"
              disabled={!dirty}
              className={`px-5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                dirty
                  ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-xs cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};
