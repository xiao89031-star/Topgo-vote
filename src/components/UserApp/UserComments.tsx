import React, { useState } from 'react';
import { Camera, Send, X, CheckCircle2, Info } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { MediaFallback } from '../shared/MediaFallback';

interface UserCommentsProps {
  campaignId: string;
}

const SAMPLE_MEDIA = [
  {
    label: 'Cafe Photo',
    url: './src/assets/images/campaign_artisan_coffee.svg',
  },
  {
    label: 'Bakery Shot',
    url: './src/assets/images/campaign_sourdough_bakery.svg',
  },
  {
    label: 'Matcha Shot',
    url: './src/assets/images/campaign_matcha_set.svg',
  },
];

export const UserComments: React.FC<UserCommentsProps> = ({ campaignId }) => {
  const {
    campaigns,
    comments,
    scoreSettings,
    todayScoredCommentsCount,
    remainingScoredCommentsToday,
    submitUserComment,
  } = useTopGo();

  const [text, setText] = useState('');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    earned: number;
    withinLimit: boolean;
  } | null>(null);

  const campaign = campaigns.find((c) => c.id === campaignId);
  if (!campaign) return null;

  const campaignComments = comments.filter((c) => !c.isDeleted && c.campaignId === campaign.id);

  const nowDate = new Date();
  const myCampaignCommentsToday = campaignComments.filter((c) => {
    const d = new Date(c.createdAt);
    return (
      c.userId === 'u_alex' &&
      d.getFullYear() === nowDate.getFullYear() &&
      d.getMonth() === nowDate.getMonth() &&
      d.getDate() === nowDate.getDate()
    );
  });

  const earnedOnCampaignToday = myCampaignCommentsToday.some(
    (c) => (c.baseScoreEarned ?? c.earnedScore) > 0
  );
  const withinCampaignQuota =
    earnedOnCampaignToday || remainingScoredCommentsToday > 0;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaUrls((prev) => [...prev.slice(0, 2), reader.result as string]);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleSampleMedia = (url: string) => {
    setMediaUrls((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev.slice(0, 2), url]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitUserComment(campaign.id, text, mediaUrls);
    if (res.ok) {
      setText('');
      setMediaUrls([]);
      setShowMediaPicker(false);
      setFeedback({
        message:
          res.earnedScore > 0
            ? `Comment posted! Earned +${res.earnedScore} scores.`
            : res.withinDailyLimit
            ? 'Comment posted! Today’s score for this campaign has already been claimed.'
            : `Comment posted! Daily campaign limit (${scoreSettings.dailyCommentLimit}/${scoreSettings.dailyCommentLimit}) reached — 0 scores earned.`,
        earned: res.earnedScore,
        withinLimit: res.earnedScore > 0,
      });
    } else if (res.error) {
      setFeedback({ message: res.error, earned: 0, withinLimit: false });
    }
  };

  const potentialPts =
    scoreSettings.commentScoringEnabled && withinCampaignQuota && !earnedOnCampaignToday
      ? scoreSettings.commentScore
      : 0;
  const canStillEarnOnCampaign = potentialPts > 0;

  return (
    <div className="space-y-4 pb-8">
      {/* Dynamic Daily Limit Policy Banner */}
      <div
        className={`rounded-2xl p-4 border text-xs space-y-1 ${
          canStillEarnOnCampaign
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-slate-100 border-slate-200 text-slate-700'
        }`}
      >
        <div className="flex items-center justify-between font-bold">
          <span>Daily Scored Campaigns</span>
          <span className="font-mono tabular-nums">
            {todayScoredCommentsCount} / {scoreSettings.dailyCommentLimit} campaigns today
          </span>
        </div>
        <p className="leading-relaxed">
          {!scoreSettings.commentScoringEnabled
            ? 'Comment scoring is currently disabled by Platform Admin. Comments still post publicly.'
            : !withinCampaignQuota
            ? `Daily limit (${scoreSettings.dailyCommentLimit} campaigns/day) reached. Additional comments post with 0 pts.`
            : !earnedOnCampaignToday
            ? `First comment on this campaign today earns +${scoreSettings.commentScore} pts (same for text, photo, or video).`
            : 'You have already earned today’s comment score on this campaign. Extra comments post with 0 pts.'}
        </p>
      </div>

      {/* Composer + Media Upload */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
      >
        <div className="text-sm font-bold text-slate-900">Write a Comment</div>
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Share your review, tasting notes, or store feedback..."
          className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:bg-white"
        />

        {/* Selected Media Previews */}
        {mediaUrls.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {mediaUrls.map((url, i) => (
              <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200">
                <MediaFallback src={url} alt="Uploaded media" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setMediaUrls((prev) => prev.filter((_, idx) => idx !== i))}
                  className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center"
                  aria-label="Remove media"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {showMediaPicker && (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Attach Photo or Video</span>
              <label className="text-emerald-700 underline cursor-pointer">
                Upload from device
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SAMPLE_MEDIA.map((m) => {
                const picked = mediaUrls.includes(m.url);
                return (
                  <button
                    key={m.url}
                    type="button"
                    onClick={() => toggleSampleMedia(m.url)}
                    className={`rounded-lg overflow-hidden border text-left ${
                      picked ? 'border-emerald-600 ring-2 ring-emerald-500/30' : 'border-slate-200'
                    }`}
                  >
                    <MediaFallback src={m.url} alt={m.label} className="w-full h-14 object-cover" />
                    <div className="px-1.5 py-1 text-[10px] font-medium text-slate-700 truncate">
                      {m.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setShowMediaPicker((v) => !v)}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Camera className="w-4 h-4 text-emerald-600" />
            <span>{showMediaPicker ? 'Hide Media' : 'Add Photo'}</span>
          </button>

          <button
            type="submit"
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{potentialPts > 0 ? `Post (+${potentialPts} pts)` : 'Post (0 pts)'}</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.withinLimit
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {feedback.withinLimit ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-slate-500 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </form>

      {/* Comments Feed */}
      <div className="space-y-3">
        <div className="text-sm font-bold text-slate-900">
          Community Comments ({campaignComments.length})
        </div>

        {campaignComments.map((c) => (
          <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900">{c.userName}</span>
              <span
                className={`font-mono font-semibold ${
                  c.earnedScore > 0 ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {c.earnedScore > 0 ? `+${c.earnedScore} pts` : '0 pts (limit reached)'}
              </span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{c.text}</p>
            {c.mediaUrls.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {c.mediaUrls.map((url, idx) => (
                  <MediaFallback
                    key={idx}
                    src={url}
                    alt="Comment attachment"
                    className="w-20 h-20 rounded-xl object-cover border border-slate-200"
                  />
                ))}
              </div>
            )}
            <div className="text-[11px] text-slate-400">
              {new Date(c.createdAt).toLocaleString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
