"use client";

import React from "react";
import { Lock } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAdminConsole } from "./AdminConsoleContext";
import {
  BlocksPanel,
  LiveGridPanel,
  OverviewPanel,
  WalkInPanel,
} from "./AdminOpsPanels";
import {
  CmsSettingsPanel,
  CoachesAdminPanel,
  OpenPlayInquiriesPanel,
  PaymentsLedgerPanel,
  PlayersAdminPanel,
  PricingPromosPanel,
} from "./AdminManagePanels";

function AdminOnlyGuard({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAdminConsole();
  const { t } = useLanguage();
  if (!isAdmin) {
    return (
      <div className="surface-card p-8 text-center space-y-2">
        <Lock className="w-8 h-8 text-[#ED187A] mx-auto" />
        <p className="text-sm font-bold text-white">{t("admin.staffRestricted")}</p>
      </div>
    );
  }
  return <>{children}</>;
}

export function AdminOverviewRouteView() {
  const { overview } = useAdminConsole();
  return <OverviewPanel data={overview} />;
}

export function AdminGridRouteView() {
  const { notify, reloadOverview } = useAdminConsole();
  return <LiveGridPanel onNotify={notify} onRefreshOverview={reloadOverview} />;
}

export function AdminWalkInRouteView() {
  const { courts, notify, reloadOverview } = useAdminConsole();
  return <WalkInPanel courts={courts} onNotify={notify} onRefreshOverview={reloadOverview} />;
}

export function AdminBlocksRouteView() {
  const { courts, notify, reloadOverview } = useAdminConsole();
  return <BlocksPanel courts={courts} onNotify={notify} onRefreshOverview={reloadOverview} />;
}

export function AdminPricingRouteView() {
  const { notify } = useAdminConsole();
  return (
    <AdminOnlyGuard>
      <PricingPromosPanel onNotify={notify} />
    </AdminOnlyGuard>
  );
}

export function AdminCoachesRouteView() {
  const { isAdmin, notify } = useAdminConsole();
  return <CoachesAdminPanel isAdmin={isAdmin} onNotify={notify} />;
}

export function AdminPlayersRouteView() {
  const { isAdmin, notify, reloadOverview } = useAdminConsole();
  return (
    <PlayersAdminPanel isAdmin={isAdmin} onNotify={notify} onRefreshOverview={reloadOverview} />
  );
}

export function AdminPaymentsRouteView() {
  const { isAdmin, notify } = useAdminConsole();
  return <PaymentsLedgerPanel isAdmin={isAdmin} onNotify={notify} />;
}

export function AdminOpenPlayRouteView() {
  const { courts, isAdmin, notify } = useAdminConsole();
  return <OpenPlayInquiriesPanel courts={courts} isAdmin={isAdmin} onNotify={notify} />;
}

export function AdminCmsRouteView() {
  const { notify, reloadOverview } = useAdminConsole();
  return (
    <AdminOnlyGuard>
      <CmsSettingsPanel onNotify={notify} onRefreshOverview={reloadOverview} />
    </AdminOnlyGuard>
  );
}

