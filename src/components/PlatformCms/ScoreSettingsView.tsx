import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';

interface ToggleSwitchProps {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ id, checked, onChange, label }) => (
  <button
    id={id}
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500/40 ${
      checked ? 'bg-orange-600' : 'bg-slate-300'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

export const ScoreSettingsView: React.FC = () => {
  const { scoreSettings, updateScoreSettings, setActiveSystem, visibleSystems } = useTopGo();
  const [form, setForm] = useState(scoreSettings);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm(scoreSettings);
  }, [scoreSettings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateScoreSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Global Score Settings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure score rewards and daily limits.
          </p>
        </div>
        {visibleSystems.user_app && (
          <button
            type="button"
            onClick={() => setActiveSystem('user_app')}
            className="px-4 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors whitespace-nowrap w-fit"
          >
            Test in User App
          </button>
        )}
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100"
      >
        {/* Onboarding & Check-In Scores */}
        <div className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Onboarding & Check-In Scores</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Registration Score (pts)
              </label>
              <input
                type="number"
                min={0}
                value={form.registrationScore}
                onChange={(e) =>
                  setForm({ ...form, registrationScore: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Hourly Claim Score (pts)
              </label>
              <input
                type="number"
                min={0}
                value={form.hourlyScore}
                onChange={(e) => setForm({ ...form, hourlyScore: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Hourly Cooldown (minutes)
              </label>
              <input
                type="number"
                min={1}
                value={form.hourlyCooldownMinutes}
                onChange={(e) =>
                  setForm({ ...form, hourlyCooldownMinutes: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>
          </div>
        </div>

        {/* Referral & Invite Scores */}
        <div className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Referral & Invite Scores</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <div className="flex items-center justify-between min-h-[24px] mb-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Invite Friend Score (pts)
                </label>
              </div>
              <input
                type="number"
                min={0}
                value={form.inviteScore}
                onChange={(e) => setForm({ ...form, inviteScore: Number(e.target.value) })}
                className="w-full h-[38px] px-3 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 min-h-[24px] mb-1.5">
                <label
                  htmlFor="toggle-max-invites"
                  className="text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Max Scored Invites Per Day
                </label>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-slate-500">
                    {form.maxDailyInvitesEnabled ? 'Enabled' : 'Unlimited'}
                  </span>
                  <ToggleSwitch
                    id="toggle-max-invites"
                    checked={form.maxDailyInvitesEnabled}
                    onChange={(checked) =>
                      setForm({ ...form, maxDailyInvitesEnabled: checked })
                    }
                    label="Max Scored Invites Per Day"
                  />
                </div>
              </div>

              {form.maxDailyInvitesEnabled ? (
                <input
                  type="number"
                  min={1}
                  value={form.maxDailyInvites}
                  onChange={(e) =>
                    setForm({ ...form, maxDailyInvites: Number(e.target.value) })
                  }
                  className="w-full h-[38px] px-3 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
              ) : (
                <div className="w-full h-[38px] px-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>No daily limit · Anti-fraud active</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Comment Scoring Policy */}
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Comment Scoring Policy</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Same score for text, photo, or video (once per campaign/day).
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs font-medium text-slate-600">
                {form.commentScoringEnabled ? 'Enabled' : 'Disabled'}
              </span>
              <ToggleSwitch
                id="toggle-comment-scoring"
                checked={form.commentScoringEnabled}
                onChange={(checked) =>
                  setForm({ ...form, commentScoringEnabled: checked })
                }
                label="Enable Comment Scoring"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Score Per Campaign (pts)
              </label>
              <input
                type="number"
                min={0}
                disabled={!form.commentScoringEnabled}
                value={form.commentScore}
                onChange={(e) => setForm({ ...form, commentScore: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 disabled:bg-slate-100 disabled:text-slate-400"
              />
              <p className="text-[11px] text-slate-500 mt-1">1st eligible comment/campaign/day</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-orange-700 mb-1.5">
                Max Scored Campaigns / Day
              </label>
              <input
                type="number"
                min={0}
                max={50}
                disabled={!form.commentScoringEnabled}
                value={form.dailyCommentLimit}
                onChange={(e) =>
                  setForm({ ...form, dailyCommentLimit: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-orange-50/40 border border-orange-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/40 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200"
              />
              <p className="text-[11px] text-slate-500 mt-1">Each campaign counted once</p>
            </div>
          </div>
        </div>

        {/* Boost Rank Settings */}
        <div className="p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Boost Rank Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Minimum Score Per Boost (pts)
              </label>
              <input
                type="number"
                min={1}
                value={form.minBoostScore}
                onChange={(e) =>
                  setForm({ ...form, minBoostScore: Number(e.target.value) })
                }
                className="w-full h-[38px] px-3 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Min {Math.max(1, form.minBoostScore || 1)} pts required per boost
              </p>
            </div>
          </div>
        </div>

        {/* Save Footer */}
        <div className="px-6 py-4 bg-slate-50/50 flex items-center justify-between gap-4 rounded-b-xl">
          <div className="text-xs min-h-[20px]">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Score rules saved.</span>
              </span>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Score Rules</span>
          </button>
        </div>
      </form>
    </div>
  );
};
