import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { MediaFallback } from '../shared/MediaFallback';

export const UserMyComments: React.FC = () => {
  const {
    user,
    comments,
    scoreSettings,
    todayScoredCommentsCount,
    remainingScoredCommentsToday,
    reverseCommentScore,
  } = useTopGo();
  const [notice, setNotice] = useState<string | null>(null);

  const myComments = comments.filter((c) => !c.isDeleted && c.userId === user.id);

  const handleDelete = (commentId: string) => {
    const res = reverseCommentScore(commentId);
    setNotice(res.message);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900">
        <div className="flex items-center justify-between font-bold">
          <span>Today&apos;s Scored Campaigns</span>
          <span className="font-mono tabular-nums">
            {todayScoredCommentsCount} / {scoreSettings.dailyCommentLimit}
          </span>
        </div>
        <div className="mt-1 text-emerald-800">
          {remainingScoredCommentsToday > 0
            ? `${remainingScoredCommentsToday} campaign(s) remaining for comment scoring today.`
            : 'Daily scored campaign limit reached. Extra comments post normally with 0 pts.'}
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700">
          {notice}
        </div>
      )}

      {myComments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
          You have not posted any comments yet.
        </div>
      ) : (
        <div className="space-y-3">
          {myComments.map((c) => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-emerald-700 truncate">{c.campaignTitle}</span>
                <span
                  className={`font-mono font-semibold shrink-0 ${
                    c.earnedScore > 0 ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {c.earnedScore > 0 ? `+${c.earnedScore} pts` : '0 pts (limit)'}
                </span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">{c.text}</p>
              {c.mediaUrls.length > 0 && (
                <div className="flex gap-2">
                  {c.mediaUrls.map((url, idx) => (
                    <MediaFallback
                      key={idx}
                      src={url}
                      alt="Uploaded media"
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                    />
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[10px] text-slate-400">
                  {new Date(c.createdAt).toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{c.earnedScore > 0 ? 'Delete & Reverse Score' : 'Delete'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
