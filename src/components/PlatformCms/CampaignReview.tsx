import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  StopCircle,
  Store,
  X,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Campaign, CampaignStatus, RankRewardTier } from '../../types/topgo';
import { StatusLabel } from '../shared/StatusLabel';
import { MediaFallback } from '../shared/MediaFallback';
import { CampaignPeriodText } from '../shared/CampaignPeriodText';

export type CampaignSubView = 'all' | 'pending_review' | 'published' | 'completed';

interface CampaignReviewProps {
  subView: CampaignSubView;
  onSubViewChange: (sub: CampaignSubView) => void;
  selectedCampaignId: string | null;
  onSelectCampaign: (id: string | null) => void;
}

type ModalAction = 'approve' | 'revision' | 'reject' | 'end' | null;

const formatCurrency = (amount: number) =>
  Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;

const formatDateShort = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const toIsoDate = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getEffectiveStatus = (camp: Campaign, todayStr: string): CampaignStatus => {
  if (
    camp.status === 'draft' ||
    camp.status === 'pending_review' ||
    camp.status === 'revision_requested' ||
    camp.status === 'rejected' ||
    camp.status === 'ended'
  ) {
    return camp.status;
  }
  if (todayStr < camp.campaignItem.startDate.slice(0, 10)) return 'upcoming';
  if (todayStr > camp.campaignItem.endDate.slice(0, 10)) return 'ended';
  return 'live';
};

const getTierTypeInfo = (
  tier: RankRewardTier
): { isFree: boolean; discountValue: string; typeLabel: 'Free' | 'Discount' } => {
  if (tier.rewardType === 'Free') {
    return { isFree: true, discountValue: '100% Free', typeLabel: 'Free' };
  }
  if (tier.rewardType === 'Discount') {
    const pct = tier.discountPercent ?? 50;
    return { isFree: false, discountValue: `${pct}% OFF`, typeLabel: 'Discount' };
  }
  const pctMatch = tier.prizeTitle.match(/(\d+)\s*%/i);
  if (pctMatch) {
    const pct = Math.min(99, Number(pctMatch[1]));
    return { isFree: false, discountValue: `${pct}% OFF`, typeLabel: 'Discount' };
  }
  return { isFree: true, discountValue: '100% Free', typeLabel: 'Free' };
};

const getRandomDrawTypeInfo = (
  prizeTitle: string,
  retailValue: number
): { typeLabel: 'Free' | 'Discount'; discountValue: string } => {
  const pctMatch = prizeTitle.match(/(\d+)\s*%/i);
  if (pctMatch) {
    return { typeLabel: 'Discount', discountValue: `${Math.min(99, Number(pctMatch[1]))}% OFF` };
  }
  if (retailValue === 0) {
    return { typeLabel: 'Free', discountValue: '100% Free' };
  }
  return { typeLabel: 'Free', discountValue: '100% Free' };
};

const SUB_TABS: { id: CampaignSubView; label: string; description: string }[] = [
  {
    id: 'all',
    label: 'All Campaigns',
    description: 'Every merchant campaign submitted across TopGo Cambodia.',
  },
  {
    id: 'pending_review',
    label: 'Pending Review',
    description: 'Campaigns awaiting admin approval or merchant revisions before going live.',
  },
  {
    id: 'published',
    label: 'Published Campaigns',
    description: 'Live and upcoming campaigns approved for the TopGo marketplace.',
  },
  {
    id: 'completed',
    label: 'Completed Campaigns',
    description: 'Ended campaigns archived with historical participation metrics.',
  },
];

export const CampaignReview: React.FC<CampaignReviewProps> = ({
  subView,
  onSubViewChange,
  selectedCampaignId,
  onSelectCampaign,
}) => {
  const {
    merchants,
    campaigns,
    applications,
    getCampaignLeaderboard,
    approveCampaign,
    requestCampaignRevision,
    rejectCampaign,
    endCampaign,
  } = useTopGo();

  const todayStr = toIsoDate(new Date());
  const [search, setSearch] = useState('');
  const [merchantFilter, setMerchantFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CampaignStatus>('all');
  const [modalAction, setModalAction] = useState<ModalAction>(null);
  const [actionReason, setActionReason] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const tabCounts = useMemo(() => {
    const counts: Record<CampaignSubView, number> = {
      all: campaigns.length,
      pending_review: 0,
      published: 0,
      completed: 0,
    };
    campaigns.forEach((c) => {
      const st = getEffectiveStatus(c, todayStr);
      if (st === 'pending_review' || st === 'revision_requested') counts.pending_review += 1;
      if (st === 'live' || st === 'upcoming') counts.published += 1;
      if (st === 'ended') counts.completed += 1;
    });
    return counts;
  }, [campaigns, todayStr]);

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      const st = getEffectiveStatus(c, todayStr);
      if (subView === 'pending_review' && st !== 'pending_review' && st !== 'revision_requested') {
        return false;
      }
      if (subView === 'published' && st !== 'live' && st !== 'upcoming') {
        return false;
      }
      if (subView === 'completed' && st !== 'ended') {
        return false;
      }
      if (subView === 'all' && statusFilter !== 'all' && st !== statusFilter) {
        return false;
      }
      if (merchantFilter !== 'all' && c.merchantId !== merchantFilter) {
        return false;
      }
      const q = search.trim().toLowerCase();
      if (q) {
        const hit =
          c.campaignItem.title.toLowerCase().includes(q) ||
          c.campaignItem.itemName.toLowerCase().includes(q) ||
          c.merchantName.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [campaigns, subView, statusFilter, merchantFilter, search, todayStr]);

  const selectedCampaign = selectedCampaignId
    ? campaigns.find((c) => c.id === selectedCampaignId) || null
    : null;

  const activeSubMeta = SUB_TABS.find((t) => t.id === subView) || SUB_TABS[0];

  const handleConfirmAction = () => {
    if (!selectedCampaign || !modalAction) return;
    if (modalAction === 'approve') {
      approveCampaign(selectedCampaign.id);
      showToast(`"${selectedCampaign.campaignItem.title}" has been approved and published.`);
    } else if (modalAction === 'revision') {
      requestCampaignRevision(
        selectedCampaign.id,
        actionReason.trim() || 'Please update campaign details and resubmit for review.'
      );
      showToast(`Revision requested for "${selectedCampaign.campaignItem.title}".`);
    } else if (modalAction === 'reject') {
      rejectCampaign(
        selectedCampaign.id,
        actionReason.trim() || 'Campaign does not meet TopGo marketplace guidelines.'
      );
      showToast(`"${selectedCampaign.campaignItem.title}" has been rejected.`);
    } else if (modalAction === 'end') {
      endCampaign(selectedCampaign.id);
      showToast(`"${selectedCampaign.campaignItem.title}" has been marked completed.`);
    }
    setModalAction(null);
    setActionReason('');
  };

  // Dedicated Campaign Review Detail Page
  if (selectedCampaign) {
    const effectiveStatus = getEffectiveStatus(selectedCampaign, todayStr);
    const merchant = merchants.find((m) => m.id === selectedCampaign.merchantId);
    const linkedApp = applications.find((a) => a.linkedCampaignId === selectedCampaign.id);
    const lb = getCampaignLeaderboard(selectedCampaign.id);
    const totalRankWinners = selectedCampaign.rankRewards.reduce(
      (sum, t) => sum + (t.quantity || t.rankTo - t.rankFrom + 1),
      0
    );
    const drawInfo = getRandomDrawTypeInfo(
      selectedCampaign.randomDraw.prizeTitle,
      selectedCampaign.randomDraw.retailValue
    );

    const cooperationLabel =
      merchant?.status === 'approved'
        ? 'Partnered'
        : merchant?.status === 'pending'
        ? 'Pending Verification'
        : merchant?.status === 'disabled'
        ? 'Disabled'
        : 'Not Partnered';

    const cooperationColor =
      merchant?.status === 'approved'
        ? 'text-emerald-700'
        : merchant?.status === 'pending'
        ? 'text-orange-700'
        : 'text-slate-600';

    const canApprove =
      effectiveStatus === 'pending_review' ||
      effectiveStatus === 'revision_requested' ||
      effectiveStatus === 'rejected';
    const canRequestRevision =
      effectiveStatus === 'pending_review' || effectiveStatus === 'upcoming';
    const canReject =
      effectiveStatus === 'pending_review' ||
      effectiveStatus === 'revision_requested' ||
      effectiveStatus === 'upcoming';

    const campaignImages = [
      selectedCampaign.campaignItem.imageUrl,
      ...(selectedCampaign.randomDraw.imageUrl &&
      selectedCampaign.randomDraw.imageUrl !== selectedCampaign.campaignItem.imageUrl
        ? [selectedCampaign.randomDraw.imageUrl]
        : []),
    ];

    return (
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => onSelectCampaign(null)}
              className="mt-0.5 p-2 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-slate-600 hover:text-slate-900 transition-colors shrink-0"
              aria-label="Back to campaigns list"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  {selectedCampaign.campaignItem.title}
                </h1>
                <StatusLabel status={effectiveStatus} />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Submitted {formatDateShort(selectedCampaign.submittedAt)} · {selectedCampaign.category}
                {linkedApp ? ' · Linked from Merchant Application' : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canReject && (
              <button
                type="button"
                onClick={() => {
                  setActionReason('');
                  setModalAction('reject');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reject</span>
              </button>
            )}
            {canRequestRevision && (
              <button
                type="button"
                onClick={() => {
                  setActionReason('');
                  setModalAction('revision');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Request Revision</span>
              </button>
            )}
            {canApprove && (
              <button
                type="button"
                onClick={() => setModalAction('approve')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Approve & Publish</span>
              </button>
            )}
            {effectiveStatus === 'live' && (
              <button
                type="button"
                onClick={() => setModalAction('end')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <StopCircle className="w-3.5 h-3.5" />
                <span>End Campaign</span>
              </button>
            )}
          </div>
        </div>

        {toastMsg && (
          <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {selectedCampaign.reviewNote && (
          <div
            className={`px-4 py-3.5 rounded-xl border text-xs ${
              effectiveStatus === 'revision_requested'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="font-semibold mb-0.5">
              {effectiveStatus === 'revision_requested' ? 'Revision Note Sent to Merchant' : 'Rejection Reason'}
            </div>
            <p>{selectedCampaign.reviewNote}</p>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Left 2 Columns: Campaign Info + Rewards */}
          <div className="xl:col-span-2 space-y-6">
            {/* Campaign Information */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Campaign Information</h2>
                <span className="text-xs font-mono text-slate-400">ID: {selectedCampaign.id}</span>
              </div>

              <div className="p-5 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Campaign Name
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-1">
                      {selectedCampaign.campaignItem.title}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Campaign Item
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-1">
                      {selectedCampaign.campaignItem.itemName}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Original Price
                    </div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {formatCurrency(selectedCampaign.campaignItem.retailValue)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                      Campaign Period
                    </div>
                    <div className="text-sm mt-1 flex items-start gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 mt-1 shrink-0" />
                      <CampaignPeriodText
                        startDate={selectedCampaign.campaignItem.startDate}
                        endDate={selectedCampaign.campaignItem.endDate}
                        startClassName="text-slate-900"
                        endClassName="text-slate-500"
                      />
                    </div>
                  </div>
                </div>

                {selectedCampaign.campaignItem.description && (
                  <div className="pt-4 border-t border-slate-100">
                    <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-1.5">
                      Description
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {selectedCampaign.campaignItem.description}
                    </p>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 uppercase tracking-wider mb-3">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Campaign Images ({campaignImages.length})</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {campaignImages.map((imgUrl, idx) => (
                      <div
                        key={imgUrl + idx}
                        className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50"
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden">
                          <MediaFallback
                            src={imgUrl}
                            alt={`${selectedCampaign.campaignItem.title} image ${idx + 1}`}
                            className="w-full h-full object-cover"
                            fallbackLabel={selectedCampaign.campaignItem.itemName}
                          />
                        </div>
                        <div className="px-3 py-2 text-xs text-slate-500 border-t border-slate-100 bg-white">
                          {idx === 0 ? 'Primary Campaign Visual' : 'Random Draw Prize Visual'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Reward Configuration */}
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">Reward Configuration</h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {totalRankWinners} rank winners
                  {selectedCampaign.randomDraw.enabled
                    ? ` · ${selectedCampaign.randomDraw.winnerCount} draw winners`
                    : ''}
                </span>
              </div>

              <div className="p-5 space-y-6">
                {/* Rank Rewards */}
                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-3">Rank Rewards</div>
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                          <th className="py-2.5 px-4">Rank From / To</th>
                          <th className="py-2.5 px-4">Reward Type</th>
                          <th className="py-2.5 px-4">Discount Value</th>
                          <th className="py-2.5 px-4 text-right">Quantity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedCampaign.rankRewards.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-slate-500">
                              No rank rewards configured.
                            </td>
                          </tr>
                        ) : (
                          selectedCampaign.rankRewards.map((tier) => {
                            const info = getTierTypeInfo(tier);
                            const qty = tier.quantity || tier.rankTo - tier.rankFrom + 1;
                            return (
                              <tr key={tier.id} className="bg-white">
                                <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900">
                                  Rank {tier.rankFrom} – {tier.rankTo}
                                </td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`font-semibold ${
                                      info.isFree ? 'text-emerald-700' : 'text-orange-700'
                                    }`}
                                  >
                                    {info.typeLabel}
                                  </span>
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                                  {info.discountValue}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 font-semibold">
                                  {qty}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Random Draw */}
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-xs font-semibold text-slate-700">Random Draw</div>
                    <span
                      className={`text-xs font-semibold ${
                        selectedCampaign.randomDraw.enabled ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {selectedCampaign.randomDraw.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>

                  {selectedCampaign.randomDraw.enabled ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                      <div>
                        <div className="text-slate-500">Reward Type</div>
                        <div className="font-semibold text-slate-900 mt-1">{drawInfo.typeLabel}</div>
                      </div>
                      <div>
                        <div className="text-slate-500">Discount Value</div>
                        <div className="font-mono font-semibold text-slate-900 mt-1">
                          {drawInfo.discountValue}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">Requested Winners</div>
                        <div className="font-mono font-bold text-slate-900 tabular-nums mt-1">
                          {selectedCampaign.randomDraw.winnerCount} winners
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Random draw is disabled for this campaign. Only Rank Rewards apply.
                    </p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Merchant Information + Live Summary */}
          <div className="space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-slate-900">Merchant Information</h2>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                    <MediaFallback
                      src={merchant?.avatarUrl || selectedCampaign.campaignItem.imageUrl}
                      alt={selectedCampaign.merchantName}
                      className="w-full h-full object-cover"
                      fallbackLabel={selectedCampaign.merchantName}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {merchant?.name || selectedCampaign.merchantName}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{selectedCampaign.category}</div>
                    <div className={`text-xs font-semibold mt-1 ${cooperationColor}`}>
                      {cooperationLabel}
                    </div>
                  </div>
                </div>

                <dl className="space-y-3 pt-4 border-t border-slate-100 text-xs">
                  <div className="flex items-start gap-2.5">
                    <Store className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-slate-500">Shop Name</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {selectedCampaign.shopDetails.storeName || selectedCampaign.merchantName}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-slate-500">Shop Address</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {selectedCampaign.shopDetails.branchLocation || merchant?.address || '—'}
                      </dd>
                      {(selectedCampaign.shopDetails.googleMapsUrl || merchant?.mapsUrl) && (
                        <a
                          href={selectedCampaign.shopDetails.googleMapsUrl || merchant?.mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-orange-600 hover:text-orange-700 font-medium mt-1"
                        >
                          <span>View on Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-slate-500">Phone Number</dt>
                      <dd className="font-mono font-medium text-slate-900 mt-0.5">
                        {selectedCampaign.shopDetails.contactPhone || merchant?.phone || '—'}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <dt className="text-slate-500">Opening Hours</dt>
                      <dd className="font-medium text-slate-900 mt-0.5">
                        {selectedCampaign.shopDetails.openingHours || merchant?.openingHours || '—'}
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>
            </section>

            {/* Participation Snapshot */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Participation Snapshot</h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-lg">
                  <div className="text-slate-500">Participants</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {selectedCampaign.totalParticipants.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200/70 rounded-lg">
                  <div className="text-slate-500">Ranked Users</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {lb.length}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Confirmation Modal */}
        {modalAction && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
            <div
              role="dialog"
              aria-modal="true"
              className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {modalAction === 'approve' && 'Confirm Approve & Publish'}
                    {modalAction === 'revision' && 'Request Campaign Revision'}
                    {modalAction === 'reject' && 'Confirm Campaign Rejection'}
                    {modalAction === 'end' && 'End Live Campaign'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedCampaign.campaignItem.title} · {selectedCampaign.merchantName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalAction(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {modalAction === 'approve' && (
                <p className="text-sm text-slate-600 leading-relaxed">
                  Approving will immediately publish this campaign to the TopGo Cambodia marketplace
                  so users can join, comment, and compete for rewards.
                </p>
              )}

              {modalAction === 'end' && (
                <p className="text-sm text-slate-600 leading-relaxed">
                  Ending this campaign stops new user joins and moves it to Completed Campaigns.
                  Existing winners keep their issued coupons.
                </p>
              )}

              {(modalAction === 'revision' || modalAction === 'reject') && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    {modalAction === 'revision'
                      ? 'Revision Instructions for Merchant'
                      : 'Rejection Reason'}
                  </label>
                  <textarea
                    rows={3}
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder={
                      modalAction === 'revision'
                        ? 'e.g., Please upload a clearer campaign photo and verify opening hours.'
                        : 'e.g., Reward terms do not comply with TopGo campaign guidelines.'
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalAction(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAction}
                  className={`px-4 py-2 text-xs font-semibold text-white rounded-lg transition-colors ${
                    modalAction === 'approve'
                      ? 'bg-orange-600 hover:bg-orange-700'
                      : modalAction === 'revision'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : modalAction === 'reject'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-slate-800 hover:bg-slate-900'
                  }`}
                >
                  {modalAction === 'approve' && 'Approve & Publish'}
                  {modalAction === 'revision' && 'Send Revision Request'}
                  {modalAction === 'reject' && 'Reject Campaign'}
                  {modalAction === 'end' && 'Mark Completed'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Campaign List View
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{activeSubMeta.label}</h1>
          <p className="text-sm text-slate-600 mt-1">{activeSubMeta.description}</p>
        </div>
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

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaign name, item, or merchant..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          />
        </div>

        <select
          aria-label="Filter by merchant"
          value={merchantFilter}
          onChange={(e) => setMerchantFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
        >
          <option value="all">All Merchants</option>
          {merchants.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {subView === 'all' && (
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | CampaignStatus)}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30"
          >
            <option value="all">All Statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="revision_requested">Revision Requested</option>
            <option value="live">Live</option>
            <option value="upcoming">Upcoming</option>
            <option value="ended">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        )}
      </div>

      {/* Campaigns Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Campaign</th>
                <th className="py-3 px-4">Merchant</th>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Rewards</th>
                <th className="py-3 px-4 text-right">Participants</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                    No campaigns found in this view.
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map((camp) => {
                  const st = getEffectiveStatus(camp, todayStr);
                  const rankSlots = camp.rankRewards.reduce(
                    (s, r) => s + (r.quantity || r.rankTo - r.rankFrom + 1),
                    0
                  );
                  return (
                    <tr
                      key={camp.id}
                      onClick={() => onSelectCampaign(camp.id)}
                      className="hover:bg-orange-50/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                            <MediaFallback
                              src={camp.campaignItem.imageUrl}
                              alt={camp.campaignItem.title}
                              className="w-full h-full object-cover"
                              fallbackLabel={camp.campaignItem.itemName}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate max-w-[240px]">
                              {camp.campaignItem.title}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                              {formatCurrency(camp.campaignItem.retailValue)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-800">{camp.merchantName}</div>
                        <div className="text-[11px] text-slate-500">{camp.category}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <CampaignPeriodText
                          startDate={camp.campaignItem.startDate}
                          endDate={camp.campaignItem.endDate}
                          className="text-xs"
                          startClassName="text-slate-700"
                          endClassName="text-slate-400"
                        />
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {rankSlots} rank
                        {camp.randomDraw.enabled ? ` · ${camp.randomDraw.winnerCount} draw` : ''}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {camp.totalParticipants.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusLabel status={st} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCampaign(camp.id);
                          }}
                          className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                        >
                          {st === 'pending_review' ? 'Review' : 'View'}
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
