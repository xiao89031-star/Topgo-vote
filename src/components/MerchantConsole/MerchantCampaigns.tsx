import React, { useMemo, useState } from 'react';
import {
  Search,
  PlusCircle,
  Eye,
  Pencil,
  Copy,
  XCircle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, CampaignStatus } from '../../types/topgo';
import { StatusLabel } from '../shared/StatusLabel';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';
import {
  formatCurrency,
  formatDateShort,
  toIsoDate,
} from '../MerchantApp/helpers';
import { MerchantCampaignDetail } from './MerchantCampaignDetail';
import { MerchantCampaignSubView } from './MerchantDashboard';

interface MerchantCampaignsProps {
  subView: MerchantCampaignSubView;
  onSubViewChange: (sub: MerchantCampaignSubView) => void;
  selectedCampaignId: string | null;
  onSelectCampaign: (campaignId: string | null) => void;
  onCreateCampaign: () => void;
  onEditCampaign: (campaignId: string) => void;
}

const SUB_TABS: { id: MerchantCampaignSubView; label: string }[] = [
  { id: 'all', label: 'All Campaigns' },
  { id: 'pending_review', label: 'Pending Review' },
  { id: 'published', label: 'Published Campaigns' },
  { id: 'completed', label: 'Completed Campaigns' },
];

export const MerchantCampaigns: React.FC<MerchantCampaignsProps> = ({
  subView,
  onSubViewChange,
  selectedCampaignId,
  onSelectCampaign,
  onCreateCampaign,
  onEditCampaign,
}) => {
  const { activeMerchant, campaigns, duplicateCampaign, cancelCampaign } = useTopGo();
  const isApproved = activeMerchant.status === 'approved' && activeMerchant.accountEnabled;
  const todayStr = toIsoDate(new Date());

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | CampaignStatus>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Campaign | null>(null);

  const myCampaigns = useMemo(
    () => campaigns.filter((c) => c.merchantId === activeMerchant.id),
    [campaigns, activeMerchant.id]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myCampaigns.filter((c) => {
      // Sub-view scope
      if (subView === 'pending_review' && c.status !== 'pending_review') return false;
      if (
        subView === 'published' &&
        !(c.status === 'upcoming' || c.status === 'live')
      ) {
        return false;
      }
      if (
        subView === 'completed' &&
        !(c.status === 'ended' || (c.status === 'live' && todayStr > c.campaignItem.endDate.slice(0, 10)))
      ) {
        return false;
      }

      // Status dropdown filter
      if (statusFilter === 'published') {
        if (!(c.status === 'upcoming' || c.status === 'live' || c.status === 'ended')) return false;
      } else if (statusFilter !== 'all' && c.status !== statusFilter) {
        return false;
      }

      // Search filter
      if (
        q &&
        !c.campaignItem.title.toLowerCase().includes(q) &&
        !c.campaignItem.itemName.toLowerCase().includes(q)
      ) {
        return false;
      }

      // Date range filter (campaign overlap)
      if (dateFrom && c.campaignItem.endDate.slice(0, 10) < dateFrom) return false;
      if (dateTo && c.campaignItem.startDate.slice(0, 10) > dateTo) return false;

      return true;
    });
  }, [myCampaigns, subView, statusFilter, search, dateFrom, dateTo, todayStr]);

  const showToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 3500);
  };

  const handleDuplicate = (campaignId: string) => {
    const res = duplicateCampaign(campaignId);
    showToast(res.ok, res.message);
  };

  const handleConfirmCancel = (campaignId: string) => {
    const res = cancelCampaign(campaignId);
    setCancelTarget(null);
    showToast(res.ok, res.message);
  };

  const selectedCampaign = selectedCampaignId
    ? myCampaigns.find((c) => c.id === selectedCampaignId) || null
    : null;

  if (selectedCampaign) {
    return (
      <MerchantCampaignDetail
        campaign={selectedCampaign}
        onBack={() => onSelectCampaign(null)}
        onEdit={onEditCampaign}
        onDuplicate={handleDuplicate}
        onCancel={handleConfirmCancel}
      />
    );
  }

  const pageTitle =
    SUB_TABS.find((t) => t.id === subView)?.label || 'All Campaigns';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage campaign submissions, track participants, and review approval status.
          </p>
        </div>

        <button
          onClick={onCreateCampaign}
          disabled={!isApproved}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors shrink-0 ${
            isApproved
              ? 'bg-orange-600 hover:bg-orange-700 text-white'
              : 'bg-slate-200 text-slate-500 cursor-not-allowed'
          }`}
        >
          <PlusCircle className="w-4 h-4" />
          <span>Create Campaign</span>
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border flex items-center gap-2 ${
            toast.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {toast.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Sub-view Tabs + Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="border-b border-slate-200 px-4 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {SUB_TABS.map((tab) => {
              const active = subView === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    onSubViewChange(tab.id);
                    setStatusFilter('all');
                  }}
                  className={`px-3.5 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-orange-600 text-orange-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaign name or item..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25 focus:border-orange-500"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | CampaignStatus)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/25"
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="pending_review">Pending Review</option>
              <option value="revision_requested">Revision Required</option>
              <option value="upcoming">Approved</option>
              <option value="published">Published</option>
              <option value="live">Ongoing</option>
              <option value="ended">Ended</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              title="From date"
              className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div className="md:col-span-2">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              title="To date"
              className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Campaign Name</th>
                <th className="py-3 px-4">Campaign Period</th>
                <th className="py-3 px-4 text-right">Total Participants</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-slate-500">
                    No campaigns match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const canEdit =
                    c.status === 'draft' ||
                    c.status === 'revision_requested' ||
                    c.status === 'rejected';
                  const canCancel =
                    c.status === 'draft' ||
                    c.status === 'pending_review' ||
                    c.status === 'revision_requested' ||
                    c.status === 'upcoming';

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <img
                            src={c.campaignItem.imageUrl}
                            alt={c.campaignItem.title}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <button
                              onClick={() => onSelectCampaign(c.id)}
                              className="font-semibold text-slate-900 hover:text-orange-600 text-left line-clamp-1 block"
                            >
                              {c.campaignItem.title}
                            </button>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                              {formatCurrency(c.campaignItem.retailValue)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <CampaignPeriodText
                          startDate={c.campaignItem.startDate}
                          endDate={c.campaignItem.endDate}
                          startClassName="text-slate-700"
                          endClassName="text-slate-400"
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {c.totalParticipants.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel status={c.status} />
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                        {formatDateShort(c.submittedAt)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onSelectCampaign(c.id)}
                            title="View details"
                            className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-md transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onEditCampaign(c.id)}
                            disabled={!canEdit}
                            title={canEdit ? 'Edit campaign' : 'Only Draft, Revision Required, or Rejected campaigns can be edited'}
                            className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 disabled:opacity-30 disabled:cursor-not-allowed rounded-md transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDuplicate(c.id)}
                            title="Duplicate as Draft"
                            className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-md transition-colors"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setCancelTarget(c)}
                            disabled={!canCancel}
                            title={canCancel ? 'Cancel campaign' : 'Cannot cancel live, ended, or already cancelled campaigns'}
                            className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed rounded-md transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Cancel Campaign?</h3>
            <p className="text-sm text-slate-600">
              Cancel <strong>{cancelTarget.campaignItem.title}</strong>? Its status will change to Cancelled.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                Keep
              </button>
              <button
                onClick={() => handleConfirmCancel(cancelTarget.id)}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
