/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GitMerge, RotateCcw, X, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { TopGoProvider, useTopGo } from './context/TopGoContext';
import { LoyaltyProvider, useLoyalty } from './context/LoyaltyContext';
import { SystemMode } from './types/topgo';
import { PlatformCmsApp } from './components/PlatformCms/PlatformCmsApp';
import { MerchantConsoleApp } from './components/MerchantConsole/MerchantConsoleApp';
import { MerchantMobileApp } from './components/MerchantApp/MerchantMobileApp';
import { TopGoUserApp } from './components/UserApp/TopGoUserApp';

const SYSTEM_OPTIONS: {
  id: SystemMode;
  label: string;
  desc: string;
  activeClass: string;
}[] = [
  {
    id: 'platform_cms',
    label: 'Platform CMS',
    desc: 'Operations, approvals, and global policies',
    activeClass: 'text-orange-700 bg-orange-50 font-semibold',
  },
  {
    id: 'merchant_console',
    label: 'Merchant Console',
    desc: 'Web campaign management and coupon redemption',
    activeClass: 'text-orange-700 bg-orange-50 font-semibold',
  },
  {
    id: 'merchant_app',
    label: 'Merchant App',
    desc: 'Mobile merchant companion preview',
    activeClass: 'text-orange-700 bg-orange-50 font-semibold',
  },
  {
    id: 'user_app',
    label: 'TopGo User App',
    desc: 'Customer-facing mobile app preview',
    activeClass: 'text-emerald-700 bg-emerald-50 font-semibold',
  },
];

const TopGoShell: React.FC = () => {
  const {
    activeSystem,
    setActiveSystem,
    visibleSystems,
    setSystemVisible,
    scoreSettings,
    rewardSettings,
    resetDemoData,
  } = useTopGo();
  const { resetLoyaltyData } = useLoyalty();
  const [showMap, setShowMap] = useState(false);

  const visibleCount = SYSTEM_OPTIONS.filter((s) => visibleSystems[s.id]).length;
  const firstVisibleSystem = SYSTEM_OPTIONS.find((s) => visibleSystems[s.id])?.id || 'platform_cms';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8 sticky top-0 z-40">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#topgo"
          onClick={(e) => {
            e.preventDefault();
            setActiveSystem(firstVisibleSystem);
          }}
          className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
        >
          TopGo
        </a>

        {/* Zone 2: System Switcher Navigation Links */}
        <nav className="flex items-center gap-2 sm:gap-6 text-xs sm:text-sm font-medium overflow-x-auto no-scrollbar">
          {SYSTEM_OPTIONS.filter((sys) => visibleSystems[sys.id]).map((sys) => (
            <button
              key={sys.id}
              onClick={() => setActiveSystem(sys.id)}
              className={`py-1.5 px-2.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeSystem === sys.id ? sys.activeClass : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sys.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="shrink-0">
          <button
            onClick={() => setShowMap(true)}
            className={`px-3.5 py-2 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
              activeSystem === 'user_app'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-orange-600 hover:bg-orange-700'
            }`}
          >
            <GitMerge className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">System Map</span>
            <span className="sm:hidden">Map</span>
          </button>
        </div>
      </header>

      {/* Active System Viewport */}
      <div className="flex-1">
        {activeSystem === 'platform_cms' && <PlatformCmsApp />}
        {activeSystem === 'merchant_console' && <MerchantConsoleApp />}
        {activeSystem === 'merchant_app' && <MerchantMobileApp />}
        {activeSystem === 'user_app' && <TopGoUserApp />}
      </div>

      {/* Connected Workflow & Feature Mapping Modal */}
      {showMap && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  TopGo Connected Systems & Business Rules Map
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  All three prototypes share live reactive state and enforce identical governance rules.
                </p>
              </div>
              <button
                onClick={() => setShowMap(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg"
                aria-label="Close system map"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3 Confirmed Business Rules */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="text-xs font-bold text-orange-700">01. Campaign Approval Gate</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Only Platform Admin-approved merchants can access the 4-step campaign builder. All
                  submitted campaigns wait in <strong>Pending Review</strong> until approved by
                  Platform Admin before appearing on the User App Homepage.
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="text-xs font-bold text-orange-700">
                  02. Dynamic Comment Cap (N = {scoreSettings.dailyCommentLimit})
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Users can submit unlimited comments. Platform CMS configures{' '}
                  <strong>N</strong> dynamically; only the first <strong>{scoreSettings.dailyCommentLimit}</strong>{' '}
                  eligible comments per day earn +{scoreSettings.commentScore} pts.
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <div className="text-xs font-bold text-orange-700">
                  03. Global Coupon Validity ({rewardSettings.globalCouponValidityDays}d)
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Platform Admin globally controls coupon expiration ({rewardSettings.globalCouponValidityDays} days).
                  Merchants see this as read-only and cannot override expiration dates.
                </p>
              </div>
            </div>

            {/* Feature Mapping Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-4">TopGo User App Feature</th>
                    <th className="py-2.5 px-4">Merchant Console Screen</th>
                    <th className="py-2.5 px-4">Platform CMS Governance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-emerald-700">Homepage & Campaign Details</td>
                    <td className="py-2.5 px-4">Create Campaign (4 Steps) & My Campaigns</td>
                    <td className="py-2.5 px-4">Merchant Approval & Campaign Review</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-emerald-700">Get Free & Boost Rank / Leaderboard</td>
                    <td className="py-2.5 px-4">Rank Rewards & Random Draw Execution</td>
                    <td className="py-2.5 px-4">Reward Settings (Tier Limits) & Reports</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-emerald-700">Earn Scores, Invite Friends, Comments</td>
                    <td className="py-2.5 px-4">Campaign Engagement & Media Proof</td>
                    <td className="py-2.5 px-4">Score Settings (Dynamic N, Cooldowns, Pts)</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-emerald-700">My Rewards & Coupon Redemption</td>
                    <td className="py-2.5 px-4">Coupon Redemption Verification Desk</td>
                    <td className="py-2.5 px-4">Global Coupon Validity Policy</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* System Visibility Permissions */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">System Visibility</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Choose which systems appear in the top navigation bar. Changes are saved automatically.
                  </p>
                </div>
                <span className="text-[11px] font-mono text-slate-500 shrink-0">
                  {visibleCount}/{SYSTEM_OPTIONS.length} visible
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SYSTEM_OPTIONS.map((sys) => {
                  const isVisible = visibleSystems[sys.id];
                  const isLastVisible = isVisible && visibleCount === 1;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      disabled={isLastVisible}
                      onClick={() => setSystemVisible(sys.id, !isVisible)}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                        isVisible
                          ? 'bg-white border-orange-200 hover:border-orange-300'
                          : 'bg-slate-100/70 border-slate-200 hover:border-slate-300'
                      } ${isLastVisible ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {sys.label}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{sys.desc}</div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                          isVisible
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{isVisible ? 'Visible' : 'Hidden'}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  resetDemoData();
                  resetLoyaltyData();
                  setShowMap(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo Data</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {visibleSystems.platform_cms && (
                  <button
                    onClick={() => {
                      setActiveSystem('platform_cms');
                      setShowMap(false);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg"
                  >
                    Platform CMS
                  </button>
                )}
                {visibleSystems.merchant_console && (
                  <button
                    onClick={() => {
                      setActiveSystem('merchant_console');
                      setShowMap(false);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg"
                  >
                    Merchant Console
                  </button>
                )}
                {visibleSystems.merchant_app && (
                  <button
                    onClick={() => {
                      setActiveSystem('merchant_app');
                      setShowMap(false);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg"
                  >
                    Merchant App
                  </button>
                )}
                {visibleSystems.user_app && (
                  <button
                    onClick={() => {
                      setActiveSystem('user_app');
                      setShowMap(false);
                    }}
                    className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                  >
                    <span>Open User App</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <TopGoProvider>
      <LoyaltyProvider>
        <TopGoShell />
      </LoyaltyProvider>
    </TopGoProvider>
  );
}
