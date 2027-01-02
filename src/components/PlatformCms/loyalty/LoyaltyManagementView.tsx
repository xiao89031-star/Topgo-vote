import React from 'react';
import {
  LoyaltyDashboardSection,
  EarnPointsSettingsSection,
} from './LoyaltyDashboardAndSettings';
import { PointsLedgerSection, MembershipManagementSection } from './LoyaltyUsersAndLevels';
import {
  RewardsAndRedemptionSection,
  LoyaltyVouchersSection,
} from './LoyaltyRewardsAndVouchers';

export type LoyaltySubView =
  | 'dashboard'
  | 'earn_settings'
  | 'ledger'
  | 'membership'
  | 'rewards'
  | 'vouchers';

interface LoyaltyManagementViewProps {
  subView: LoyaltySubView;
  onSubViewChange: (sub: LoyaltySubView) => void;
}

export const LoyaltyManagementView: React.FC<LoyaltyManagementViewProps> = ({
  subView,
  onSubViewChange,
}) => {
  switch (subView) {
    case 'earn_settings':
      return <EarnPointsSettingsSection />;
    case 'ledger':
      return <PointsLedgerSection />;
    case 'membership':
      return <MembershipManagementSection />;
    case 'rewards':
      return <RewardsAndRedemptionSection />;
    case 'vouchers':
      return <LoyaltyVouchersSection />;
    default:
      return <LoyaltyDashboardSection onNavigate={(target) => onSubViewChange(target)} />;
  }
};
