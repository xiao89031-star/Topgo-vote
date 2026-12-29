import React, { useMemo, useState } from 'react';
import { Award, Search, SlidersHorizontal } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Coupon, CouponStatus } from '../../types/topgo';
import { StatusLabel } from '../shared/StatusLabel';
import { MediaFallback } from '../shared/MediaFallback';
import { RewardSettingsView } from './RewardSettingsView';

const formatCurrency = (amount: number) =>
  Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;

const formatDateShort = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const RewardManagementView: React.FC = () => {
  const { coupons, campaigns, getCouponComputedStatus } = useTopGo();
  const [activeTab, setActiveTab] = useState<'coupons' | 'policy'>('coupons');
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'Rank Reward' | 'Random Draw'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CouponStatus>('all');

  const getCouponImageUrl = (cp: Coupon) => {
    const matchedCampaign = campaigns.find((c) => c.id === cp.campaignId);
    return cp.rewardImageUrl || matchedCampaign?.campaignItem.imageUrl || '';
  };

  const stats = useMemo(() => {
    const rankCount = coupons.filter((c) => c.rewardSource === 'Rank Reward').length;
    const drawCount = coupons.filter((c) => c.rewardSource === 'Random Draw').length;
    const redeemedCount = coupons.filter((c) => getCouponComputedStatus(c) === 'redeemed').length;
    const activeCount = coupons.filter((c) => getCouponComputedStatus(c) === 'active').length;
    return { rankCount, drawCount, redeemedCount, activeCount };
  }, [coupons, getCouponComputedStatus]);

  const filteredCoupons = useMemo(() => {
    return coupons.filter((cp) => {
      const computed = getCouponComputedStatus(cp);
      if (sourceFilter !== 'all' && cp.rewardSource !== sourceFilter) return false;
      if (statusFilter !== 'all' && computed !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (q) {
        return (
          cp.code.toLowerCase().includes(q) ||
          cp.userName.toLowerCase().includes(q) ||
          cp.merchantName.toLowerCase().includes(q) ||
          cp.campaignTitle.toLowerCase().includes(q) ||
          cp.prizeTitle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [coupons, sourceFilter, statusFilter, search, getCouponComputedStatus]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reward Management</h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor issued Rank Reward and Random Draw coupons and manage platform-wide coupon policies.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('coupons')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'coupons'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-orange-600" />
            <span>Issued Coupons & Winners</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('policy')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'policy'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-orange-600" />
            <span>Reward Policy</span>
          </button>
        </div>
      </div>

      {activeTab === 'policy' ? (
        <RewardSettingsView />
      ) : (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">Rank Reward Coupons</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
                {stats.rankCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Issued to top leaderboard ranks</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">Random Draw Coupons</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
                {stats.drawCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Issued to eligible non-rank users</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">Active Unredeemed</div>
              <div className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-2">
                {stats.activeCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Ready for in-store pickup</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">Redeemed Coupons</div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-2">
                {stats.redeemedCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Verified by partner merchants</div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search coupon code, winner, campaign, or merchant..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              />
            </div>

            <select
              aria-label="Filter by reward source"
              value={sourceFilter}
              onChange={(e) =>
                setSourceFilter(e.target.value as 'all' | 'Rank Reward' | 'Random Draw')
              }
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            >
              <option value="all">All Sources</option>
              <option value="Rank Reward">Rank Reward</option>
              <option value="Random Draw">Random Draw</option>
            </select>

            <select
              aria-label="Filter by coupon status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | CouponStatus)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="redeemed">Redeemed</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Coupon Code</th>
                    <th className="py-3 px-4">Winner</th>
                    <th className="py-3 px-4">Campaign & Merchant</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Reward</th>
                    <th className="py-3 px-4 text-right">Value</th>
                    <th className="py-3 px-4">Issued</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredCoupons.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-sm text-slate-500">
                        No coupons match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredCoupons.map((cp) => (
                      <tr key={cp.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {cp.code}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">{cp.userName}</div>
                          {cp.customerHandle && (
                            <div className="text-[11px] text-slate-500">{cp.customerHandle}</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <MediaFallback
                              src={getCouponImageUrl(cp)}
                              alt={cp.campaignTitle}
                              className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                              fallbackLabel={cp.campaignTitle}
                            />
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 truncate max-w-[200px]">
                                {cp.campaignTitle}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                                {cp.merchantName}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                          {cp.rewardSource}
                          {cp.rankAchieved ? ` · #${cp.rankAchieved}` : ''}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              cp.rewardType === 'Free' ? 'text-emerald-700' : 'text-orange-700'
                            }`}
                          >
                            {cp.rewardType === 'Free' ? 'Free' : `${cp.discountPercent}% OFF`}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 font-semibold whitespace-nowrap">
                          {formatCurrency(cp.discountAmount)}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {formatDateShort(cp.issuedAt)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusLabel status={getCouponComputedStatus(cp)} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
