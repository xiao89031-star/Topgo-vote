import React from 'react';
import { formatDateTimeDisplay } from '../MerchantApp/helpers';

interface CampaignPeriodTextProps {
  startDate: string;
  endDate: string;
  className?: string;
  startClassName?: string;
  endClassName?: string;
}

export const CampaignPeriodText: React.FC<CampaignPeriodTextProps> = ({
  startDate,
  endDate,
  className = '',
  startClassName = 'text-slate-700',
  endClassName = 'text-slate-500',
}) => {
  if (!startDate && !endDate) {
    return <span className={className}>—</span>;
  }

  return (
    <div className={`font-mono tabular-nums leading-snug whitespace-nowrap ${className}`}>
      <div className={startClassName}>{formatDateTimeDisplay(startDate, '01:00')}</div>
      <div className={endClassName}>{formatDateTimeDisplay(endDate, '23:59')}</div>
    </div>
  );
};
