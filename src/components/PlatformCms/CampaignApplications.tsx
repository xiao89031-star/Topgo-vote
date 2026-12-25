import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Link2,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  Search,
  Store,
  UserPlus,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { CampaignStatus, CooperationStatus, RankRewardTier } from '../../types/topgo';
import { MediaFallback } from '../shared/MediaFallback';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';

export type ApplicationSubView = 'new' | 'negotiating' | 'partnered' | 'rejected' | 'on_hold';

interface CampaignApplicationsProps {
  subView: ApplicationSubView;
  onSubViewChange: (sub: ApplicationSubView) => void;
  selectedAppId: string | null;
  onSelectApp: (id: string | null) => void;
  onOpenLinkedCampaign: (campaignId: string) => void;
  onOpenMerchants: () => void;
}

const SUB_TABS: { id: ApplicationSubView; label: string; description: string }[] = [
  {
    id: 'new',
    label: 'New Applications',
    description: 'New campaign applications from merchants not yet partnered — review their proposals and reach out to begin onboarding.',
  },
  {
    id: 'negotiating',
    label: 'Under Negotiation',
    description: 'Merchants currently discussing reward budgets and partnership terms.',
  },
  {
    id: 'partnered',
    label: 'Partnered',
    description: 'Converted merchants with linked accounts and campaigns — no re-submission needed.',
  },
  {
    id: 'on_hold',
    label: 'On Hold',
    description: 'Applications temporarily paused while awaiting merchant schedule or details.',
  },
  {
    id: 'rejected',
    label: 'Rejected',
    description: 'Archived applications that did not proceed to partnership.',
  },
];

const COOP_META: Record<
  CooperationStatus,
  { label: string; textClass: string; badgeClass: string }
> = {
  new: {
    label: 'New Application',
    textClass: 'text-orange-700',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  negotiating: {
    label: 'Under Negotiation',
    textClass: 'text-sky-700',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  partnered: {
    label: 'Partnered',
    textClass: 'text-emerald-700',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  on_hold: {
    label: 'On Hold',
    textClass: 'text-amber-700',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  rejected: {
    label: 'Rejected',
    textClass: 'text-rose-700',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

const CAMPAIGN_STATUS_META: Record<CampaignStatus, { label: string; badgeClass: string }> = {
  draft: { label: 'Draft', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' },
  pending_review: {
    label: 'Pending Review',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  revision_requested: {
    label: 'Revision Requested',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  rejected: { label: 'Rejected', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
  upcoming: {
    label: 'Approved (Upcoming)',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  live: {
    label: 'Published (Live)',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  ended: { label: 'Completed', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' },
  cancelled: { label: 'Cancelled', badgeClass: 'bg-slate-100 text-slate-500 border-slate-200' },
};

const formatDateShort = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatCurrency = (amount: number) =>
  Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;

const getTierLabel = (tier: RankRewardTier) => {
  if (tier.rewardType === 'Free') return 'Free';
  if (tier.rewardType === 'Discount') return `${tier.discountPercent ?? 50}% OFF`;
  const m = tier.prizeTitle.match(/(\d+)\s*%/i);
  return m ? `${m[1]}% OFF` : 'Free';
};

export const CampaignApplications: React.FC<CampaignApplicationsProps> = ({
  subView,
  onSubViewChange,
  selectedAppId,
  onSelectApp,
  onOpenLinkedCampaign,
  onOpenMerchants,
}) => {
  const {
    applications,
    campaigns,
    merchants,
    updateApplicationStatus,
    addApplicationNote,
    createMerchantFromApplication,
  } = useTopGo();

  const [search, setSearch] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    appId: string;
    from: CooperationStatus;
    to: CooperationStatus;
  } | null>(null);
  const [statusChangeNote, setStatusChangeNote] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 5000);
  };

  const tabCounts = useMemo(() => {
    const counts: Record<ApplicationSubView, number> = {
      new: 0,
      negotiating: 0,
      partnered: 0,
      on_hold: 0,
      rejected: 0,
    };
    applications.forEach((a) => {
      counts[a.cooperationStatus] += 1;
    });
    return counts;
  }, [applications]);

  const filteredApps = useMemo(() => {
    return applications.filter((a) => {
      if (a.cooperationStatus !== subView) return false;
      const q = search.trim().toLowerCase();
      if (q) {
        return (
          a.shopInfo.shopName.toLowerCase().includes(q) ||
          a.shopInfo.ownerName.toLowerCase().includes(q) ||
          a.campaignProposal.title.toLowerCase().includes(q) ||
          a.shopInfo.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [applications, subView, search]);

  const selectedApp = selectedAppId
    ? applications.find((a) => a.id === selectedAppId) || null
    : null;

  const activeSubMeta = SUB_TABS.find((t) => t.id === subView) || SUB_TABS[0];

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !noteInput.trim()) return;
    addApplicationNote(selectedApp.id, noteInput.trim());
    setNoteInput('');
    showToast('Communication note saved.');
  };

  const handleConfirmStatusChange = () => {
    if (!pendingStatusChange || !selectedApp) return;
    const { appId, from, to } = pendingStatusChange;
    const noteText =
      statusChangeNote.trim() ||
      `Cooperation status changed from ${COOP_META[from].label} to ${COOP_META[to].label}.`;

    updateApplicationStatus(appId, to, noteText);
    setPendingStatusChange(null);
    setStatusChangeNote('');
    onSubViewChange(to);
    onSelectApp(appId);

    if (to === 'negotiating') {
      showToast(
        'Moved to Under Negotiation. No Merchant Account was created and the campaign was not linked or published.'
      );
    } else if (to === 'partnered' && !selectedApp.linkedMerchantId) {
      showToast(
        'Cooperation status updated to Partnered. Use "Create Merchant Account" to register the merchant and link the campaign to Pending Review.'
      );
    } else {
      showToast(`Cooperation status updated to ${COOP_META[to].label}.`);
    }
  };

  const handleCreateAccount = () => {
    if (!selectedApp) return;
    const res = createMerchantFromApplication(selectedApp.id);
    setConfirmCreateOpen(false);
    if (res.ok) {
      showToast(res.message);
      onSubViewChange('partnered');
      onSelectApp(selectedApp.id);
    } else {
      showToast(res.message);
    }
  };

  // Detail View
  if (selectedApp) {
    const meta = COOP_META[selectedApp.cooperationStatus];
    const hasLinkedAccount = Boolean(selectedApp.linkedMerchantId);
    const linkedCampaign = selectedApp.linkedCampaignId
      ? campaigns.find((c) => c.id === selectedApp.linkedCampaignId) || null
      : null;
    const matchingExistingMerchant = !hasLinkedAccount
      ? merchants.find(
          (m) => m.email.trim().toLowerCase() === selectedApp.shopInfo.email.trim().toLowerCase()
        ) || null
      : null;
    const campaignApprovalMeta = linkedCampaign
      ? CAMPAIGN_STATUS_META[linkedCampaign.status]
      : null;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => onSelectApp(null)}
              className="mt-0.5 p-2 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-slate-600 hover:text-slate-900 transition-colors shrink-0"
              aria-label="Back to applications"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  {selectedApp.shopInfo.shopName}
                </h1>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Submitted {formatDateShort(selectedApp.submittedAt)} · {selectedApp.shopInfo.category}{' '}
                · {selectedApp.shopInfo.ownerName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <label
                htmlFor="cooperation-status-select"
                className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 hidden md:inline"
              >
                Cooperation Status
              </label>
              <select
                id="cooperation-status-select"
                aria-label="Update cooperation status"
                value={selectedApp.cooperationStatus}
                onChange={(e) => {
                  const next = e.target.value as CooperationStatus;
                  if (next === selectedApp.cooperationStatus) return;
                  setStatusChangeNote('');
                  setPendingStatusChange({
                    appId: selectedApp.id,
                    from: selectedApp.cooperationStatus,
                    to: next,
                  });
                }}
                className="px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              >
                <option value="new">New Application</option>
                <option value="negotiating">Under Negotiation</option>
                <option value="partnered">Partnered</option>
                <option value="rejected">Rejected</option>
                <option value="on_hold">On Hold</option>
              </select>
            </div>

            {!hasLinkedAccount && (
              <button
                type="button"
                onClick={() => setConfirmCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Merchant Account</span>
              </button>
            )}
          </div>
        </div>

        {toastMsg && (
          <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Linked Account Banner */}
        {hasLinkedAccount && (
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-emerald-900">
              <Link2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Merchant Account Linked & Campaign Routed</div>
                <p className="text-emerald-800 mt-0.5">
                  The original campaign proposal is linked to the merchant account and managed
                  separately under Campaign Approval Status
                  {campaignApprovalMeta ? ` (${campaignApprovalMeta.label})` : ''} — no
                  re-creation required.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenMerchants}
                className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-white border border-emerald-200 hover:bg-emerald-50 rounded-lg transition-colors"
              >
                View Merchant
              </button>
              {selectedApp.linkedCampaignId && (
                <button
                  type="button"
                  onClick={() => onOpenLinkedCampaign(selectedApp.linkedCampaignId!)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                >
                  Open Linked Campaign
                </button>
              )}
            </div>
          </div>
        )}

        {/* Unlinked Partnered Hint */}
        {!hasLinkedAccount && selectedApp.cooperationStatus === 'partnered' && (
          <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-orange-900">
              <AlertCircle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Merchant Account Not Yet Created</div>
                <p className="text-orange-800 mt-0.5">
                  Cooperation status is set to Partnered, but formal merchant registration has not
                  been completed. Click <strong>Create Merchant Account</strong> to create or link
                  the Shop Profile and move this campaign to Pending Review.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmCreateOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors shrink-0"
            >
              Create Merchant Account
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Left 2 Columns: Proposed Campaign + Shop Info */}
          <div className="xl:col-span-2 space-y-6">
            {/* Proposed Campaign */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Submitted Campaign Application
                </h2>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="font-medium text-slate-500">Campaign Approval Status:</span>
                  {campaignApprovalMeta ? (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold border ${campaignApprovalMeta.badgeClass}`}
                    >
                      {campaignApprovalMeta.label}
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full font-semibold border bg-slate-100 text-slate-600 border-slate-200">
                      Not Linked to Review Queue
                    </span>
                  )}
                </div>
              </div>
              <div className="p-5 space-y-5">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="w-full sm:w-44 aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                    <MediaFallback
                      src={selectedApp.campaignProposal.imageUrl}
                      alt={selectedApp.campaignProposal.title}
                      className="w-full h-full object-cover"
                      fallbackLabel={selectedApp.campaignProposal.itemName}
                    />
                  </div>
                  <div className="space-y-2.5 flex-1">
                    <div>
                      <div className="text-base font-bold text-slate-900">
                        {selectedApp.campaignProposal.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {selectedApp.campaignProposal.itemName} · Original Price{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {formatCurrency(selectedApp.campaignProposal.retailValue)}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {selectedApp.campaignProposal.description}
                    </p>
                    <div className="inline-flex items-start gap-1.5 text-xs">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      <CampaignPeriodText
                        startDate={selectedApp.campaignProposal.startDate}
                        endDate={selectedApp.campaignProposal.endDate}
                        startClassName="text-slate-700"
                        endClassName="text-slate-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Proposed Rewards */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="text-xs font-semibold text-slate-700">
                    Proposed Reward Structure
                  </div>
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                          <th className="py-2.5 px-4">Rank Range</th>
                          <th className="py-2.5 px-4">Reward</th>
                          <th className="py-2.5 px-4 text-right">Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedApp.campaignProposal.rankRewards.map((t) => (
                          <tr key={t.id}>
                            <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                              Rank {t.rankFrom} – {t.rankTo}
                            </td>
                            <td className="py-2.5 px-4 text-slate-700">{getTierLabel(t)}</td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                              {t.quantity}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="text-xs text-slate-600 flex items-center justify-between px-1">
                    <span>Random Draw Proposal</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {selectedApp.campaignProposal.randomDraw.enabled
                        ? `Enabled · ${selectedApp.campaignProposal.randomDraw.winnerCount} winners`
                        : 'Disabled'}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Submitted Shop Information */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-slate-900">Submitted Shop Information</h2>
              </div>
              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="flex items-start gap-2.5">
                  <Store className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-slate-500">Shop & Owner</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {selectedApp.shopInfo.shopName}
                    </div>
                    <div className="text-slate-600">{selectedApp.shopInfo.ownerName}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-slate-500">Phone Number</div>
                    <div className="font-mono font-medium text-slate-900 mt-0.5">
                      {selectedApp.shopInfo.phone}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-slate-500">Email</div>
                    <div className="font-medium text-slate-900 mt-0.5">
                      {selectedApp.shopInfo.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-slate-500">Shop Address</div>
                    <div className="font-medium text-slate-900 mt-0.5">
                      {selectedApp.shopInfo.address}
                    </div>
                    {selectedApp.shopInfo.mapsUrl && (
                      <a
                        href={selectedApp.shopInfo.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-orange-600 hover:text-orange-700 font-medium mt-1"
                      >
                        <span>Open in Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Communication Notes */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900">Communication Notes</h2>
              <p className="text-xs text-slate-500 mt-0.5">Internal BD & review call log</p>
            </div>

            <div className="p-5 space-y-4">
              <form onSubmit={handleAddNote} className="space-y-2.5">
                <textarea
                  rows={3}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Record call summary, Telegram follow-up, or revised terms..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
                <button
                  type="submit"
                  disabled={!noteInput.trim()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 rounded-lg transition-colors"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Add Note</span>
                </button>
              </form>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                {selectedApp.notes.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No communication notes recorded yet.
                  </p>
                ) : (
                  [...selectedApp.notes]
                    .sort(
                      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                    )
                    .map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-lg bg-slate-50 border border-slate-200/70 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-800">{n.author}</span>
                          <span className="font-mono text-slate-400">
                            {formatDateTime(n.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">{n.note}</p>
                      </div>
                    ))
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Confirm Status Change Modal */}
        {pendingStatusChange && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
            <div
              role="dialog"
              aria-modal="true"
              className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Confirm Cooperation Status Change
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{selectedApp.shopInfo.shopName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingStatusChange(null);
                    setStatusChangeNote('');
                  }}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                  aria-label="Close status change dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold border ${
                    COOP_META[pendingStatusChange.from].badgeClass
                  }`}
                >
                  {COOP_META[pendingStatusChange.from].label}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold border ${
                    COOP_META[pendingStatusChange.to].badgeClass
                  }`}
                >
                  {COOP_META[pendingStatusChange.to].label}
                </span>
              </div>

              <div className="text-xs text-slate-600 leading-relaxed space-y-2">
                {pendingStatusChange.to === 'negotiating' && (
                  <>
                    <p>
                      This is a manual cooperation status update. The application will move from{' '}
                      <strong className="text-slate-900">
                        {COOP_META[pendingStatusChange.from].label}
                      </strong>{' '}
                      to <strong className="text-slate-900">Under Negotiation</strong>.
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600">
                      <li>A Merchant Account will <strong>not</strong> be created.</li>
                      <li>The campaign will <strong>not</strong> be linked or published.</li>
                    </ul>
                  </>
                )}
                {pendingStatusChange.to === 'on_hold' && (
                  <p>
                    This application will be moved to{' '}
                    <strong className="text-slate-900">On Hold</strong>. No Merchant Account will be
                    created and the campaign will not be linked or published.
                  </p>
                )}
                {pendingStatusChange.to === 'rejected' && (
                  <p>
                    This application will be moved to{' '}
                    <strong className="text-slate-900">Rejected</strong>. No Merchant Account will
                    be created and the campaign will not be linked or published.
                  </p>
                )}
                {pendingStatusChange.to === 'new' && (
                  <p>
                    This application will be moved back to{' '}
                    <strong className="text-slate-900">New Applications</strong>. Any existing
                    merchant account or campaign link remains unchanged.
                  </p>
                )}
                {pendingStatusChange.to === 'partnered' && !hasLinkedAccount && (
                  <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-orange-900 space-y-1">
                    <div className="font-semibold">Status update only</div>
                    <p className="text-orange-800">
                      Changing the dropdown to Partnered does <strong>not</strong> create a Merchant
                      Account or link the campaign. Use the <strong>Create Merchant Account</strong>{' '}
                      button after the merchant agrees to cooperate to formally register the account
                      and send the campaign to Pending Review.
                    </p>
                  </div>
                )}
                {pendingStatusChange.to === 'partnered' && hasLinkedAccount && (
                  <p>
                    This application will be moved back to{' '}
                    <strong className="text-slate-900">Partnered</strong>. Its linked merchant
                    account and campaign remain intact.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="status-change-note"
                  className="text-xs font-semibold text-slate-700"
                >
                  Note (optional)
                </label>
                <textarea
                  id="status-change-note"
                  rows={2}
                  value={statusChangeNote}
                  onChange={(e) => setStatusChangeNote(e.target.value)}
                  placeholder="Add context for this status update..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingStatusChange(null);
                    setStatusChangeNote('');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmStatusChange}
                  className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
                >
                  Confirm Status Change
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Create Merchant Account Modal */}
        {confirmCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
            <div
              role="dialog"
              aria-modal="true"
              className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Create Merchant Account</h3>
                  <p className="text-xs text-slate-500 mt-1">{selectedApp.shopInfo.shopName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmCreateOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                  aria-label="Close create merchant account dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Confirming this formal merchant registration action for{' '}
                <strong className="text-slate-900">{selectedApp.shopInfo.shopName}</strong> will:
              </p>
              <ul className="text-xs text-slate-700 space-y-1.5 bg-slate-50 border border-slate-200 rounded-xl p-3.5 list-disc pl-7">
                <li>
                  {matchingExistingMerchant ? (
                    <>
                      Link existing Merchant Account &amp; Shop Profile (
                      <strong>{matchingExistingMerchant.name}</strong>).
                    </>
                  ) : (
                    <>Create the Merchant Account and Shop Profile from submitted details.</>
                  )}
                </li>
                <li>
                  Set Merchant Cooperation Status to <strong>Partnered</strong> and move this
                  application to Partnered.
                </li>
                <li>
                  Link campaign <strong>“{selectedApp.campaignProposal.title}”</strong> into{' '}
                  <strong>Campaign Management → Pending Review</strong>.
                </li>
                <li>
                  Keep the campaign <strong>Pending Review</strong> (it will not be auto-approved or
                  published).
                </li>
              </ul>
              <p className="text-[11px] text-slate-500">
                The merchant will not need to recreate the campaign after onboarding.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmCreateOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateAccount}
                  className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
                >
                  Create &amp; Link Campaign
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // List View
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{activeSubMeta.label}</h1>
        <p className="text-sm text-slate-600 mt-1">{activeSubMeta.description}</p>
      </div>

      {/* Sub-view Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200">
        {SUB_TABS.map((tab) => {
          const active = subView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSubViewChange(tab.id)}
              className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
                active
                  ? 'border-orange-600 text-orange-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono tabular-nums text-[11px] text-slate-400">
                {tabCounts[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shop name, owner, or proposed campaign..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Shop</th>
                <th className="py-3 px-4">Proposed Campaign</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-4">Cooperation Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-slate-500">
                    No applications in {activeSubMeta.label.toLowerCase()}.
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => {
                  const linkedCamp = app.linkedCampaignId
                    ? campaigns.find((c) => c.id === app.linkedCampaignId) || null
                    : null;
                  return (
                    <tr
                      key={app.id}
                      onClick={() => onSelectApp(app.id)}
                      className="hover:bg-orange-50/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                            <MediaFallback
                              src={app.shopInfo.logoUrl}
                              alt={app.shopInfo.shopName}
                              className="w-full h-full object-cover"
                              fallbackLabel={app.shopInfo.shopName}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900">
                              {app.shopInfo.shopName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {app.shopInfo.category}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900 truncate max-w-[240px]">
                          {app.campaignProposal.title}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatCurrency(app.campaignProposal.retailValue)} · {app.notes.length}{' '}
                          notes
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-slate-800">{app.shopInfo.ownerName}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {app.shopInfo.phone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatDateShort(app.submittedAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`font-semibold ${COOP_META[app.cooperationStatus].textClass}`}
                        >
                          {COOP_META[app.cooperationStatus].label}
                        </span>
                        {app.linkedMerchantId && (
                          <div className="text-[11px] text-emerald-700 mt-0.5">
                            Account Linked
                            {linkedCamp ? ` · ${CAMPAIGN_STATUS_META[linkedCamp.status].label}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectApp(app.id);
                          }}
                          className="font-semibold text-orange-600 hover:text-orange-700"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
