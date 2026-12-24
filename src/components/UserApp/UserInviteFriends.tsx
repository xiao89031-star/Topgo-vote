import React, { useState } from 'react';
import { Copy, Check, UserPlus } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';

export const UserInviteFriends: React.FC = () => {
  const { user, scoreSettings, simulateInviteFriend } = useTopGo();
  const [copied, setCopied] = useState(false);
  const [friendName, setFriendName] = useState('Taylor Brooks');
  const [feedback, setFeedback] = useState<string | null>(null);

  const shareUrl = `https://topgo.app/join/${user.referralCode}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSimulateInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const res = simulateInviteFriend(friendName);
    setFeedback(res.message);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white rounded-2xl p-5 space-y-2">
        <div className="text-xs font-semibold text-emerald-100">Referral Program</div>
        <h1 className="text-xl font-bold">
          Earn +{scoreSettings.inviteScore} Scores Per Friend
        </h1>
        <p className="text-xs text-emerald-100 leading-relaxed">
          Share your invite code. When a friend joins TopGo, you receive +{scoreSettings.inviteScore}{' '}
          scores immediately (
          {scoreSettings.maxDailyInvitesEnabled
            ? `up to ${scoreSettings.maxDailyInvites} invites per day`
            : 'unlimited daily invites with anti-fraud protection'}
          ).
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="text-xs font-semibold text-slate-600">Your Personal Referral Code</div>
        <div className="flex items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
          <span className="font-mono font-bold text-sm text-slate-900">{user.referralCode}</span>
          <button
            onClick={handleCopy}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>
        <div className="flex justify-between text-xs text-slate-500 pt-1">
          <span>Friends Joined</span>
          <span className="font-mono font-bold text-slate-900">{user.invitesAccepted}</span>
        </div>
      </div>

      {/* Interactive Prototype Simulator */}
      <form
        onSubmit={handleSimulateInvite}
        className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
      >
        <div className="text-xs font-bold text-slate-900">
          Test Referral Reward Flow
        </div>
        <p className="text-xs text-slate-500">
          Simulate a friend signing up with your referral link to verify Platform CMS invite scoring.
        </p>
        <input
          type="text"
          value={friendName}
          onChange={(e) => setFriendName(e.target.value)}
          placeholder="Friend's name"
          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
        />
        <button
          type="submit"
          className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
        >
          <UserPlus className="w-4 h-4" />
          <span>Simulate Friend Join (+{scoreSettings.inviteScore} pts)</span>
        </button>

        {feedback && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800">
            {feedback}
          </div>
        )}
      </form>
    </div>
  );
};
