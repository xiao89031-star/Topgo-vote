import React, { useState } from 'react';
import { Clock, MessageSquare, Users, Award, ChevronRight, CheckCircle2 } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';

interface UserEarnScoresProps {
  onOpenInvite: () => void;
  onOpenFirstCampaignComments: () => void;
  onOpenMyScores: () => void;
}

export const UserEarnScores: React.FC<UserEarnScoresProps> = ({
  onOpenInvite,
  onOpenFirstCampaignComments,
  onOpenMyScores,
}) => {
  const {
    user,
    scoreSettings,
    todayScoredCommentsCount,
    remainingScoredCommentsToday,
    claimHourlyScore,
  } = useTopGo();
  const [claimFeedback, setClaimFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleHourly = () => {
    const res = claimHourlyScore();
    setClaimFeedback(res);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Score Summary */}
      <div className="bg-emerald-600 text-white rounded-2xl p-4 flex items-center justify-between">
        <div>
          <div className="text-xs text-emerald-100">Your Total Score</div>
          <div className="text-3xl font-extrabold font-mono tabular-nums">{user.scoreBalance}</div>
        </div>
        <button
          onClick={onOpenMyScores}
          className="min-h-[40px] px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 rounded-xl text-xs font-semibold"
        >
          Score Ledger
        </button>
      </div>

      {/* Tasks List */}
      <div className="space-y-3">
        {/* Hourly Claim */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Hourly Check-In Score</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Claim +{scoreSettings.hourlyScore} pts every {scoreSettings.hourlyCooldownMinutes} min
                </div>
              </div>
            </div>
            <button
              onClick={handleHourly}
              className="min-h-[42px] px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shrink-0"
            >
              Claim +{scoreSettings.hourlyScore}
            </button>
          </div>
          {claimFeedback && (
            <div
              className={`p-2.5 rounded-xl text-xs font-medium ${
                claimFeedback.ok
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {claimFeedback.message}
            </div>
          )}
        </div>

        {/* Comments & Media */}
        <button
          onClick={onOpenFirstCampaignComments}
          className="w-full text-left bg-white border border-slate-200 hover:border-emerald-300 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Comment & Upload Media</div>
              <div className="text-xs text-slate-500 mt-0.5">
                {scoreSettings.commentScoringEnabled ? (
                  <>
                    +{scoreSettings.commentScore} pts per campaign ·{' '}
                    <span className="font-mono text-emerald-700 font-semibold">
                      {todayScoredCommentsCount}/{scoreSettings.dailyCommentLimit}
                    </span>{' '}
                    campaigns today ({remainingScoredCommentsToday} left)
                  </>
                ) : (
                  'Comment scoring currently paused'
                )}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {/* Invite Friends */}
        <button
          onClick={onOpenInvite}
          className="w-full text-left bg-white border border-slate-200 hover:border-emerald-300 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Invite Friends</div>
              <div className="text-xs text-slate-500 mt-0.5">
                +{scoreSettings.inviteScore} pts per friend ·{' '}
                {scoreSettings.maxDailyInvitesEnabled
                  ? `Max ${scoreSettings.maxDailyInvites}/day`
                  : 'No daily limit'}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {/* Registration Score */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Welcome Registration Bonus</div>
              <div className="text-xs text-slate-500 mt-0.5">
                +{scoreSettings.registrationScore} pts on sign-up
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            <span>Claimed</span>
          </span>
        </div>
      </div>
    </div>
  );
};
