import React from 'react';
import { CheckCircle2, Clock, XCircle, Ban, Radio, Archive, CalendarClock, RotateCcw } from 'lucide-react';
import { CampaignStatus, CouponStatus, MerchantStatus } from '../../types/topgo';

export const StatusLabel: React.FC<{
  status: MerchantStatus | CampaignStatus | CouponStatus;
}> = ({ status }) => {
  const map: Record<
    string,
    { label: string; color: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    approved: { label: 'Approved', color: 'text-emerald-700', Icon: CheckCircle2 },
    live: { label: 'Live', color: 'text-emerald-700', Icon: Radio },
    active: { label: 'Active', color: 'text-emerald-700', Icon: CheckCircle2 },
    upcoming: { label: 'Upcoming', color: 'text-sky-700', Icon: CalendarClock },
    pending: { label: 'Pending Review', color: 'text-orange-700', Icon: Clock },
    pending_review: { label: 'Pending Review', color: 'text-orange-700', Icon: Clock },
    revision_requested: { label: 'Revision Required', color: 'text-amber-700', Icon: RotateCcw },
    draft: { label: 'Draft', color: 'text-slate-600', Icon: Archive },
    redeemed: { label: 'Redeemed', color: 'text-slate-600', Icon: CheckCircle2 },
    ended: { label: 'Completed', color: 'text-slate-500', Icon: Archive },
    cancelled: { label: 'Cancelled', color: 'text-slate-500', Icon: XCircle },
    expired: { label: 'Expired', color: 'text-rose-700', Icon: Clock },
    revoked: { label: 'Revoked', color: 'text-rose-700', Icon: Ban },
    rejected: { label: 'Rejected', color: 'text-rose-700', Icon: XCircle },
    disabled: { label: 'Disabled', color: 'text-slate-500', Icon: Ban },
  };

  const entry = map[status] || { label: status, color: 'text-slate-600', Icon: Clock };
  const Icon = entry.Icon;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${entry.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{entry.label}</span>
    </span>
  );
};
