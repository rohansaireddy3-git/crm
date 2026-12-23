/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { ActivitiesView } from './components/activities/ActivitiesView';
import { AdminView } from './components/admin/AdminView';
import { BookingsView } from './components/bookings/BookingsView';
import { DashboardView } from './components/dashboard/DashboardView';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { LeadDetailDrawer } from './components/leads/LeadDetailDrawer';
import { LeadManagementView } from './components/leads/LeadManagementView';
import { PaymentsView } from './components/payments/PaymentsView';
import { SalesPipelineView } from './components/pipeline/SalesPipelineView';
import { ProfileView } from './components/profile/ProfileView';
import { PropertiesView } from './components/properties/PropertiesView';
import { ReportsView } from './components/reports/ReportsView';
import { DataQualityView } from './components/revops/DataQualityView';
import { SettingsView } from './components/settings/SettingsView';
import { SalesTeamView } from './components/team/SalesTeamView';
import { SiteVisitsView } from './components/visits/SiteVisitsView';
import { CrmProvider, useCrm } from './context/CrmContext';
import { canAccessNav } from './services/rbac';

function AppShell() {
  const { activeNav, userRole, rbacNotice, clearRbacNotice } = useCrm();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderPage = () => {
    // Hard Route-Level RBAC Guard
    if (!canAccessNav(userRole, activeNav)) {
      return (
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-2">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-red-700">
            <ShieldAlert className="h-4 w-4" />
            <span>Unauthorized Route</span>
          </div>
          <p className="text-xs text-slate-600">
            The current role ({userRole}) is not authorized to view this section.
          </p>
        </div>
      );
    }

    switch (activeNav) {
      // Dashboards
      case 'rep-dashboard':
      case 'mgr-dashboard':
      case 'rev-dashboard':
        return <DashboardView />;

      // Leads & Assignment
      case 'my-leads':
      case 'team-leads':
        return <LeadManagementView />;
      case 'lead-assignment':
        return <LeadManagementView assignmentMode />;

      // Pipeline
      case 'sales-pipeline':
        return <SalesPipelineView />;

      // Properties
      case 'property-catalogue':
        return <PropertiesView />;

      // Activities
      case 'my-activities':
      case 'team-activities':
        return <ActivitiesView />;

      // Site Visits
      case 'my-site-visits':
      case 'team-site-visits':
        return <SiteVisitsView />;

      // Bookings & Approvals
      case 'my-booking-requests':
      case 'booking-approvals':
        return <BookingsView />;

      // Team Performance (Sales Manager)
      case 'team-performance':
        return <SalesTeamView />;

      // Revenue Operations Analytics, Payments & Data Quality
      case 'org-crm-analytics':
        return <ReportsView mode="org-crm-analytics" />;
      case 'revenue-reports':
        return <ReportsView mode="revenue-reports" />;
      case 'lead-conversion-analytics':
        return <ReportsView mode="lead-conversion-analytics" />;
      case 'sales-performance-analytics':
        return <ReportsView mode="sales-performance-analytics" />;
      case 'aggregate-exports':
        return <ReportsView mode="aggregate-exports" />;
      case 'payment-analytics':
        return <PaymentsView />;
      case 'data-quality':
        return <DataQualityView />;

      // System Administrator
      case 'admin-dashboard':
        return <AdminView mode="admin-dashboard" />;
      case 'user-management':
        return <AdminView mode="user-management" />;
      case 'create-users':
        return <AdminView mode="create-users" />;
      case 'deactivate-users':
        return <AdminView mode="deactivate-users" />;
      case 'role-management':
        return <AdminView mode="role-management" />;
      case 'access-control':
        return <AdminView mode="access-control" />;
      case 'audit-logs':
        return <AdminView mode="audit-logs" />;
      case 'application-settings':
        return <SettingsView mode="application-settings" />;
      case 'system-configuration':
        return <SettingsView mode="system-configuration" />;

      // Shared Profile
      case 'my-profile':
        return <ProfileView />;

      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {rbacNotice && (
            <div className="mb-4 px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-600" />
                <span>{rbacNotice}</span>
              </div>
              <button
                type="button"
                onClick={clearRbacNotice}
                className="p-0.5 text-red-600 hover:text-red-900"
                aria-label="Dismiss access alert"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {renderPage()}
        </main>
      </div>

      <LeadDetailDrawer />
    </div>
  );
}

export default function App() {
  return (
    <CrmProvider>
      <AppShell />
    </CrmProvider>
  );
}
