import React from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  CalendarClock,
  CheckSquare,
  CreditCard,
  Database,
  Download,
  FileCheck2,
  History,
  Kanban,
  LayoutDashboard,
  Lock,
  PieChart,
  Settings,
  Shield,
  Sliders,
  TrendingUp,
  UserCheck,
  UserCircle,
  UserCog,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { ROLE_NAV_ITEMS } from '../../services/rbac';
import { NavSection } from '../../types/crm';

const NAV_ICON_MAP: Record<NavSection, React.ComponentType<{ className?: string }>> = {
  // Sales Rep
  'rep-dashboard': LayoutDashboard,
  'my-leads': Users,
  'property-catalogue': Building2,
  'my-activities': Activity,
  'my-site-visits': CalendarClock,
  'my-booking-requests': FileCheck2,
  // Sales Manager
  'mgr-dashboard': LayoutDashboard,
  'team-leads': Users,
  'sales-pipeline': Kanban,
  'lead-assignment': UserCog,
  'team-activities': Activity,
  'team-site-visits': CalendarClock,
  'booking-approvals': CheckSquare,
  'team-performance': UserCheck,
  // Revenue Operations
  'rev-dashboard': LayoutDashboard,
  'org-crm-analytics': BarChart3,
  'revenue-reports': TrendingUp,
  'lead-conversion-analytics': PieChart,
  'sales-performance-analytics': UserCheck,
  'payment-analytics': CreditCard,
  'data-quality': Database,
  'aggregate-exports': Download,
  // System Administrator
  'admin-dashboard': Shield,
  'user-management': Users,
  'create-users': UserPlus,
  'deactivate-users': UserX,
  'role-management': UserCog,
  'access-control': Lock,
  'audit-logs': History,
  'application-settings': Settings,
  'system-configuration': Sliders,
  // Shared
  'my-profile': UserCircle,
};

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const {
    activeNav,
    setActiveNav,
    data,
    userRole,
    activeUser,
    visibleVisits,
    visibleBookings,
  } = useCrm();

  const navItems = ROLE_NAV_ITEMS[userRole];

  const handleSelect = (id: NavSection) => {
    setActiveNav(id);
    onCloseMobile();
  };

  const getBadgeCount = (id: NavSection): number | null => {
    if (id === 'my-site-visits' || id === 'team-site-visits') {
      const c = visibleVisits.filter((v) => v.status === 'Scheduled').length;
      return c > 0 ? c : null;
    }
    if (id === 'booking-approvals') {
      const c = visibleBookings.filter((b) => b.approvalStatus === 'Exception Pending').length;
      return c > 0 ? c : null;
    }
    if (id === 'payment-analytics') {
      const c = data.payments.filter((p) => p.status === 'Overdue').length;
      return c > 0 ? c : null;
    }
    if (id === 'audit-logs') {
      const c = data.securityEvents.filter((s) => s.severity !== 'Info').length;
      return c > 0 ? c : null;
    }
    return null;
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0B162C] text-slate-200 border-r border-slate-800/80">
      {/* Brand Lockup */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect(navItems[0].id)}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white font-display font-bold text-sm tracking-tight">
            EF
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white whitespace-nowrap tracking-tight">
              EstateFlow AI
            </div>
            <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
              {data.settings.companyName}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Strictly Role-Scoped Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Role navigation">
        {navItems.map((item) => {
          const Icon = NAV_ICON_MAP[item.id] ?? LayoutDashboard;
          const isActive = activeNav === item.id;
          const countHint = getBadgeCount(item.id);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {countHint !== null && (
                <span
                  className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                    isActive
                      ? 'bg-blue-500/40 text-white'
                      : item.id === 'payment-analytics' || item.id === 'booking-approvals'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {countHint}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Role & User Summary */}
      <div className="p-4 border-t border-slate-800/80 text-xs text-slate-400 shrink-0">
        <div className="font-medium text-slate-200 truncate">{userRole}</div>
        <div className="mt-0.5 text-[11px] text-slate-400 truncate">
          {activeUser.name} · {activeUser.region}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full">{navContent}</aside>
        </div>
      )}
    </>
  );
}
