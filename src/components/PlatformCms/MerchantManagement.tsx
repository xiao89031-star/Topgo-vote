import React, { useMemo, useState } from 'react';
import {
  Search,
  Check,
  X,
  Ban,
  Power,
  ArrowLeft,
  MapPin,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  History,
  FileText,
  Store,
} from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { Merchant, MerchantActivityType, MerchantStatus } from '../../types/topgo';
import { MediaFallback } from '../shared/MediaFallback';

type ModalAction =
  | { type: 'approve'; merchant: Merchant }
  | { type: 'reject'; merchant: Merchant }
  | { type: 'disable'; merchant: Merchant }
  | { type: 'enable'; merchant: Merchant };

const STATUS_META: Record<
  MerchantStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  pending: {
    label: 'Pending Review',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    dotClass: 'bg-orange-500',
  },
  approved: {
    label: 'Approved',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
  disabled: {
    label: 'Disabled',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400',
  },
};

const ACTIVITY_BADGE: Record<MerchantActivityType, string> = {
  'Application Submitted': 'bg-orange-50 text-orange-700 border-orange-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Disabled: 'bg-slate-100 text-slate-700 border-slate-200',
  Enabled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const StatusBadge: React.FC<{ status: MerchantStatus }> = ({ status }) => {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${meta.badgeClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`} />
      <span>{meta.label}</span>
    </span>
  );
};

const formatDateTime = (iso?: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const datePart = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
};

const formatDateOnly = (iso?: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const MerchantManagement: React.FC = () => {
  const {
    merchants,
    campaigns,
    approveMerchant,
    rejectMerchant,
    disableMerchant,
    enableMerchant,
  } = useTopGo();

  const [statusFilter, setStatusFilter] = useState<'all' | MerchantStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedMerchantId, setSelectedMerchantId] = useState<string | null>(null);

  const [modalAction, setModalAction] = useState<ModalAction | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(merchants.map((m) => m.category))),
    [merchants]
  );

  const filteredMerchants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return merchants.filter((m) => {
      const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || m.category === categoryFilter;
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.ownerName.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q);
      return matchesStatus && matchesCategory && matchesSearch;
    });
  }, [merchants, statusFilter, categoryFilter, search]);

  const activeMerchantDetail = useMemo(
    () =>
      selectedMerchantId
        ? merchants.find((m) => m.id === selectedMerchantId) || null
        : null,
    [merchants, selectedMerchantId]
  );

  const showSuccess = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const openModal = (action: ModalAction) => {
    setModalAction(action);
    setActionReason('');
    setReasonError('');
  };

  const closeModal = () => {
    setModalAction(null);
    setActionReason('');
    setReasonError('');
  };

  const handleConfirmModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalAction) return;

    const { type, merchant } = modalAction;

    if (type === 'reject' || type === 'disable') {
      if (!actionReason.trim()) {
        setReasonError(
          type === 'reject'
            ? 'Please enter a rejection reason.'
            : 'Please enter a reason for disabling this merchant.'
        );
        return;
      }
    }

    if (type === 'approve') {
      approveMerchant(merchant.id, 'Admin A');
      showSuccess(`${merchant.name} has been approved and enabled.`);
    } else if (type === 'reject') {
      rejectMerchant(merchant.id, actionReason, 'Admin A');
      showSuccess(`${merchant.name} application has been rejected.`);
    } else if (type === 'disable') {
      disableMerchant(merchant.id, actionReason, 'Admin A');
      showSuccess(`${merchant.name} has been disabled.`);
    } else if (type === 'enable') {
      enableMerchant(merchant.id, 'Admin A');
      showSuccess(`${merchant.name} has been re-enabled and approved.`);
    }

    closeModal();
  };

  const renderModal = () => {
    if (!modalAction) return null;
    const { type, merchant } = modalAction;
    const requiresReason = type === 'reject' || type === 'disable';

    const titleMap = {
      approve: 'Approve Merchant Application',
      reject: 'Reject Merchant Application',
      disable: 'Disable Merchant Account',
      enable: 'Enable Merchant Account',
    };

    const descMap = {
      approve: `Approve ${merchant.name} and enable campaign creation access?`,
      reject: `Reject ${merchant.name}'s application? Rejected merchants cannot create campaigns.`,
      disable: `Disable ${merchant.name}? While disabled, this merchant cannot create new campaigns.`,
      enable: `Re-enable ${merchant.name}? Account status will be set to Enabled (Approved).`,
    };

    const confirmLabelMap = {
      approve: 'Confirm Approve',
      reject: 'Confirm Reject',
      disable: 'Confirm Disable',
      enable: 'Confirm Enable',
    };

    const confirmBtnClass =
      type === 'reject'
        ? 'bg-rose-600 hover:bg-rose-700 text-white'
        : type === 'disable'
        ? 'bg-slate-800 hover:bg-slate-900 text-white'
        : 'bg-orange-600 hover:bg-orange-700 text-white';

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]">
        <div
          className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">{titleMap[type]}</h3>
              <p className="text-xs text-slate-600 mt-1">{descMap[type]}</p>
            </div>
            <button
              type="button"
              onClick={closeModal}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg overflow-hidden bg-white border border-slate-200 shrink-0">
              <MediaFallback
                src={merchant.avatarUrl}
                alt={merchant.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 truncate">
                {merchant.name}
              </div>
              <div className="text-xs text-slate-500">
                Owner: {merchant.ownerName} · {merchant.category}
              </div>
            </div>
          </div>

          <form onSubmit={handleConfirmModal} className="space-y-4">
            {requiresReason && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {type === 'reject' ? 'Rejection Reason' : 'Reason for Disabling'}{' '}
                  <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={3}
                  value={actionReason}
                  onChange={(e) => {
                    setActionReason(e.target.value);
                    if (reasonError) setReasonError('');
                  }}
                  placeholder={
                    type === 'reject'
                      ? 'e.g. Storefront verification photo is unclear...'
                      : 'e.g. Temporary account closure requested by merchant...'
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                />
                {reasonError && (
                  <p className="text-xs text-rose-600 mt-1 font-medium">{reasonError}</p>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${confirmBtnClass}`}
              >
                {confirmLabelMap[type]}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // DETAIL VIEW
  if (activeMerchantDetail) {
    const m = activeMerchantDetail;
    const sortedHistory = [...m.activityHistory].sort(
      (a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime()
    );

    const latestApprovalRecord = sortedHistory.find((h) => h.activity === 'Approved');
    const latestRejectionRecord = sortedHistory.find((h) => h.activity === 'Rejected');
    const latestDisabledRecord = sortedHistory.find((h) => h.activity === 'Disabled');

    const hasBeenReviewed =
      Boolean(latestApprovalRecord || latestRejectionRecord) ||
      m.status === 'approved' ||
      m.status === 'rejected' ||
      m.status === 'disabled';

    return (
      <div className="space-y-6">
        {renderModal()}

        {notice && (
          <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3 text-xs font-medium text-emerald-800">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{notice}</span>
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-emerald-700 hover:text-emerald-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Top Navigation & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedMerchantId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Merchants</span>
            </button>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">{m.name}</h1>
                <StatusBadge status={m.status} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {m.status === 'pending' && (
              <>
                <button
                  type="button"
                  onClick={() => openModal({ type: 'approve', merchant: m })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => openModal({ type: 'reject', merchant: m })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              </>
            )}
            {m.status === 'approved' && (
              <button
                type="button"
                onClick={() => openModal({ type: 'disable', merchant: m })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Disable Merchant</span>
              </button>
            )}
            {m.status === 'disabled' && (
              <button
                type="button"
                onClick={() => openModal({ type: 'enable', merchant: m })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
              >
                <Power className="w-3.5 h-3.5" />
                <span>Enable Merchant</span>
              </button>
            )}
          </div>
        </div>

        {/* 3 Core Detail Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Section A – Store Profile */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Store className="w-4 h-4 text-orange-600" />
              <h2 className="text-base font-semibold text-slate-900">Store Profile</h2>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                <MediaFallback
                  src={m.avatarUrl}
                  alt={m.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="text-lg font-bold text-slate-900">{m.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">{m.category}</div>
                <div className="mt-2">
                  <StatusBadge status={m.status} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-sm">
              <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-100">
                <div className="text-[11px] font-medium text-slate-500">Owner Name</div>
                <div className="font-semibold text-slate-900 mt-0.5">{m.ownerName}</div>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-100">
                <div className="text-[11px] font-medium text-slate-500">Category</div>
                <div className="font-semibold text-slate-900 mt-0.5">{m.category}</div>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-100">
                <div className="text-[11px] font-medium text-slate-500">Phone Number</div>
                <div className="font-mono font-medium text-slate-900 mt-0.5">{m.phone}</div>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-100">
                <div className="text-[11px] font-medium text-slate-500">Business Hours</div>
                <div className="font-medium text-slate-900 mt-0.5">{m.openingHours}</div>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-100">
                <div className="text-[11px] font-medium text-slate-500">Application Date</div>
                <div className="font-medium text-slate-900 mt-0.5">
                  {formatDateOnly(m.submittedAt)}
                </div>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-100">
                <div className="text-[11px] font-medium text-slate-500">Current Status</div>
                <div className="mt-1">
                  <StatusBadge status={m.status} />
                </div>
              </div>
              <div className="sm:col-span-2 p-3 bg-slate-50/70 rounded-lg border border-slate-100">
                <div className="text-[11px] font-medium text-slate-500">Store Address</div>
                <div className="font-medium text-slate-900 mt-0.5">{m.address}</div>
              </div>
            </div>
          </div>

          {/* Right Column: Section B (Store Location) + Section C (Approval & Status Management) */}
          <div className="space-y-6">
            {/* Section B – Store Location */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <MapPin className="w-4 h-4 text-orange-600" />
                <h2 className="text-base font-semibold text-slate-900">Store Location</h2>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-slate-500 font-medium mb-1">Complete Store Address</div>
                  <div className="text-sm font-medium text-slate-900 leading-snug">
                    {m.address}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                  <div className="text-[11px] text-slate-500 font-medium">
                    Google Maps Location Link
                  </div>
                  <a
                    href={m.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-mono text-orange-700 hover:underline break-all block"
                  >
                    {m.mapsUrl}
                  </a>
                  <div className="text-[11px] text-slate-500 font-mono">
                    Coordinates: {m.coordinates.lat.toFixed(4)}, {m.coordinates.lng.toFixed(4)}
                  </div>
                </div>

                <a
                  href={m.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>View on Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Section C – Merchant Approval Information & Status Management */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <FileText className="w-4 h-4 text-orange-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Approval Information
                </h2>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Application Submitted</span>
                  <span className="font-medium text-slate-900 text-right">
                    {formatDateTime(m.submittedAt)}
                  </span>
                </div>

                {!hasBeenReviewed ? (
                  <div className="p-3 bg-orange-50/70 border border-orange-200 rounded-lg text-orange-800 flex items-start gap-2">
                    <Clock className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                    <span>
                      This application has not been approved or rejected yet. Awaiting Platform
                      Admin review.
                    </span>
                  </div>
                ) : (
                  <>
                    {(m.status === 'approved' || latestApprovalRecord) && (
                      <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-lg space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-emerald-800 font-medium">Approved By</span>
                          <span className="font-semibold text-emerald-950">
                            {latestApprovalRecord?.performedBy || m.reviewedBy || 'Admin A'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-emerald-800 font-medium">Approval Date & Time</span>
                          <span className="font-medium text-emerald-950">
                            {formatDateTime(latestApprovalRecord?.dateTime || m.reviewedAt)}
                          </span>
                        </div>
                      </div>
                    )}

                    {m.status === 'rejected' && (
                      <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-lg space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-rose-800 font-medium">Rejected By</span>
                          <span className="font-semibold text-rose-950">
                            {latestRejectionRecord?.performedBy || m.reviewedBy || 'Admin B'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-rose-800 font-medium">Rejection Date & Time</span>
                          <span className="font-medium text-rose-950">
                            {formatDateTime(latestRejectionRecord?.dateTime || m.reviewedAt)}
                          </span>
                        </div>
                        <div className="pt-1 border-t border-rose-200/70">
                          <div className="text-rose-800 font-medium mb-0.5">Rejection Reason</div>
                          <div className="text-rose-950">
                            {latestRejectionRecord?.reason || m.reviewNote || '—'}
                          </div>
                        </div>
                      </div>
                    )}

                    {m.status === 'disabled' && latestDisabledRecord && (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-600 font-medium">Disabled By</span>
                          <span className="font-semibold text-slate-900">
                            {latestDisabledRecord.performedBy}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-600 font-medium">Disabled Date & Time</span>
                          <span className="font-medium text-slate-900">
                            {formatDateTime(latestDisabledRecord.dateTime)}
                          </span>
                        </div>
                        <div className="pt-1 border-t border-slate-200">
                          <div className="text-slate-600 font-medium mb-0.5">Disable Reason</div>
                          <div className="text-slate-900">{latestDisabledRecord.reason}</div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Merchant Status Management (Approved / Disabled) */}
                {(m.status === 'approved' || m.status === 'disabled') && (
                  <div className="pt-3 mt-2 border-t border-slate-100 space-y-3">
                    <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-orange-600" />
                      <span>Account Status Management</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                        <div className="text-[11px] text-slate-500">Current Status</div>
                        <div className="font-semibold text-slate-900 mt-0.5">
                          {STATUS_META[m.status].label}
                        </div>
                      </div>
                      <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                        <div className="text-[11px] text-slate-500">Account Status</div>
                        <div
                          className={`font-semibold mt-0.5 ${
                            m.status === 'approved' ? 'text-emerald-700' : 'text-slate-600'
                          }`}
                        >
                          {m.status === 'approved' ? 'Enabled' : 'Disabled'}
                        </div>
                      </div>
                    </div>

                    {m.status === 'approved' ? (
                      <button
                        type="button"
                        onClick={() => openModal({ type: 'disable', merchant: m })}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Disable Merchant</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openModal({ type: 'enable', merchant: m })}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors"
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>Enable Merchant</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Section 4 – Merchant Activity History */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-orange-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Merchant Activity History
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Chronological audit log (newest first · read-only)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-6">Activity</th>
                  <th className="py-3 px-6">Performed By</th>
                  <th className="py-3 px-6">Date & Time</th>
                  <th className="py-3 px-6">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          ACTIVITY_BADGE[item.activity]
                        }`}
                      >
                        {item.activity}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-slate-900 font-medium whitespace-nowrap">
                      {item.performedBy}
                    </td>
                    <td className="py-3.5 px-6 text-xs font-mono text-slate-600 whitespace-nowrap">
                      {formatDateTime(item.dateTime)}
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-600">{item.reason || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // LIST PAGE
  const statusTabs: { id: 'all' | MerchantStatus; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending Review' },
    { id: 'approved', label: 'Approved' },
    { id: 'rejected', label: 'Rejected' },
    { id: 'disabled', label: 'Disabled' },
  ];

  return (
    <div className="space-y-6">
      {renderModal()}

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Merchant Management & Approval
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Review merchant applications, manage store status, and inspect activity history.
        </p>
      </div>

      {notice && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3 text-xs font-medium text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Status Filter Tabs + Search + Category Filter */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit max-w-full overflow-x-auto">
          {statusTabs.map((tab) => {
            const count =
              tab.id === 'all'
                ? merchants.length
                : merchants.filter((m) => m.status === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search merchant, owner, or phone..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
            />
          </div>
        </div>
      </div>

      {/* Merchant Table (Exact 7 Columns) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-500">
                <th className="py-3 px-4">Store Avatar</th>
                <th className="py-3 px-4">Merchant Name</th>
                <th className="py-3 px-4">Owner Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Campaigns</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredMerchants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    No merchants match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredMerchants.map((m) => {
                  const campCount = campaigns.filter((c) => c.merchantId === m.id).length;
                  return (
                    <tr
                      key={m.id}
                      onClick={() => setSelectedMerchantId(m.id)}
                      className="cursor-pointer hover:bg-orange-50/30 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                          <MediaFallback
                            src={m.avatarUrl}
                            alt={m.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {m.name}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {m.ownerName}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {m.category}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {campCount}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={m.status} />
                      </td>
                      <td
                        className="py-3.5 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {m.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openModal({ type: 'approve', merchant: m })}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-md transition-colors whitespace-nowrap"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openModal({ type: 'reject', merchant: m })}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-md transition-colors whitespace-nowrap"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}

                          {m.status === 'approved' && (
                            <button
                              type="button"
                              onClick={() => openModal({ type: 'disable', merchant: m })}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Disable</span>
                            </button>
                          )}

                          {m.status === 'disabled' && (
                            <button
                              type="button"
                              onClick={() => openModal({ type: 'enable', merchant: m })}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-md transition-colors whitespace-nowrap"
                            >
                              <Power className="w-3.5 h-3.5" />
                              <span>Enable</span>
                            </button>
                          )}

                          {m.status === 'rejected' && (
                            <span className="text-xs text-slate-400">—</span>
                          )}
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
    </div>
  );
};
