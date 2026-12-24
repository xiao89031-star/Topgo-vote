import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';

export const UserMyScores: React.FC = () => {
  const { user, transactions } = useTopGo();
  const myTx = transactions.filter((t) => t.userId === user.id);

  return (
    <div className="space-y-4 pb-8">
      <div className="bg-emerald-600 text-white rounded-2xl p-4">
        <div className="text-xs text-emerald-100">Current Balance</div>
        <div className="text-3xl font-extrabold font-mono tabular-nums mt-0.5">
          {user.scoreBalance}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
        <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-900">
          Score Ledger ({myTx.length})
        </div>
        {myTx.map((tx) => {
          const positive = tx.amount > 0;
          return (
            <div key={tx.id} className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    positive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {positive ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">{tx.label}</div>
                  {tx.campaignTitle && (
                    <div className="text-[11px] text-slate-500 truncate">{tx.campaignTitle}</div>
                  )}
                  <div className="text-[10px] text-slate-400">
                    {new Date(tx.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
              <span
                className={`text-sm font-bold font-mono tabular-nums shrink-0 ${
                  positive ? 'text-emerald-700' : 'text-slate-700'
                }`}
              >
                {positive ? `+${tx.amount}` : tx.amount}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
