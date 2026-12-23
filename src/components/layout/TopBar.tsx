import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  FileCheck2,
  Menu,
  Search,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import {
  ALL_USER_ROLES,
  getNavLabel,
  maskCustomerLabel,
  redactPIIFromText,
} from '../../services/rbac';
import { DateRangeFilter, NavSection, UserRole } from '../../types/crm';
import { formatDateIN, formatINRCompact, getTodayISO } from '../../utils/formatters';

const DATE_OPTIONS: { value: DateRangeFilter; label: string }[] = [
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
  { value: 'ytd', label: 'Year to Date' },
  { value: 'all', label: 'All Time' },
];

export function TopBar({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const {
    data,
    activeNav,
    setActiveNav,
    userRole,
    setUserRole,
    activeUser,
    activeRepId,
    setActiveRepId,
    activeManagerId,
    setActiveManagerId,
    dateRange,
    setDateRange,
    setSelectedLeadId,
    visibleLeads,
    visibleVisits,
    visibleBookings,
  } = useCrm();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const activeNavTitle = getNavLabel(userRole, activeNav);

  // Strictly role-scoped global search (never exposes restricted PII)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { leads: [], properties: [], bookings: [], users: [] };

    const canSeeProps = userRole === 'Sales Representative' || userRole === 'Sales Manager';
    const canSeeUsers = userRole === 'System Administrator';

    return {
      leads:
        userRole === 'Sales Representative' || userRole === 'Sales Manager'
          ? visibleLeads
              .filter(
                (l) =>
                  l.customerName.toLowerCase().includes(q) ||
                  l.id.toLowerCase().includes(q) ||
                  l.interestedPropertyName.toLowerCase().includes(q)
              )
              .slice(0, 4)
          : [],
      properties: canSeeProps
        ? data.properties
            .filter(
              (p) =>
                p.projectName.toLowerCase().includes(q) ||
                p.location.toLowerCase().includes(q) ||
                p.type.toLowerCase().includes(q)
            )
            .slice(0, 3)
        : [],
      bookings:
        userRole === 'Sales Representative' || userRole === 'Sales Manager'
          ? visibleBookings
              .filter(
                (b) =>
                  b.id.toLowerCase().includes(q) ||
                  b.customerName.toLowerCase().includes(q) ||
                  b.unitNumber.toLowerCase().includes(q)
              )
              .slice(0, 3)
          : [],
      users: canSeeUsers
        ? data.team
            .filter(
              (u) =>
                u.name.toLowerCase().includes(q) ||
                u.role.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q)
            )
            .slice(0, 4)
        : [],
    };
  }, [searchQuery, userRole, visibleLeads, visibleBookings, data.properties, data.team]);

  // Strictly role-scoped notifications
  const notifications = useMemo(() => {
    const today = getTodayISO();
    const list: {
      id: string;
      title: string;
      subtitle: string;
      targetNav: NavSection;
      leadId?: string;
    }[] = [];

    if (userRole === 'Sales Representative') {
      visibleVisits
        .filter((v) => v.status === 'Scheduled' && v.visitDate >= today)
        .slice(0, 3)
        .forEach((v) => {
          list.push({
            id: `notif-${v.id}`,
            title: `Site visit: ${v.customerName}`,
            subtitle: `${v.propertyName} · ${formatDateIN(v.visitDate)} at ${v.visitTime}`,
            targetNav: 'my-site-visits',
          });
        });

      visibleLeads
        .filter((l) => l.nextFollowUp <= today && l.status !== 'BOOKED' && l.status !== 'LOST')
        .slice(0, 3)
        .forEach((l) => {
          list.push({
            id: `notif-${l.id}`,
            title: `Follow-up due: ${l.customerName}`,
            subtitle: `${l.interestedPropertyName} · ${formatDateIN(l.nextFollowUp)}`,
            targetNav: 'my-leads',
            leadId: l.id,
          });
        });
    } else if (userRole === 'Sales Manager') {
      visibleBookings
        .filter((b) => b.approvalStatus === 'Exception Pending')
        .forEach((b) => {
          list.push({
            id: `notif-${b.id}`,
            title: `Approval needed: ${b.id}`,
            subtitle: `${b.assignedRepName} · ${b.propertyName} (${b.unitNumber})`,
            targetNav: 'booking-approvals',
          });
        });

      visibleVisits
        .filter((v) => v.status === 'Scheduled' && v.visitDate >= today)
        .slice(0, 3)
        .forEach((v) => {
          list.push({
            id: `notif-${v.id}`,
            title: `Team site visit: ${v.customerName}`,
            subtitle: `${v.assignedRepName} · ${formatDateIN(v.visitDate)}`,
            targetNav: 'team-site-visits',
          });
        });
    } else if (userRole === 'Revenue Operations') {
      data.payments
        .filter((p) => p.status === 'Overdue')
        .forEach((p) => {
          list.push({
            id: `notif-${p.id}`,
            title: `Overdue tranche: ${maskCustomerLabel(p.leadId)}`,
            subtitle: `${formatINRCompact(p.outstandingAmount)} due ${formatDateIN(p.dueDate)} · ${p.bookingId}`,
            targetNav: 'payment-analytics',
          });
        });
    } else if (userRole === 'System Administrator') {
      data.securityEvents.slice(0, 4).forEach((ev) => {
        list.push({
          id: ev.id,
          title: `${ev.eventType}: ${ev.actorRole}`,
          subtitle: redactPIIFromText(ev.summary),
          targetNav: 'audit-logs',
        });
      });
    }

    return list;
  }, [userRole, visibleVisits, visibleLeads, visibleBookings, data.payments, data.securityEvents]);

  const totalResults =
    searchResults.leads.length +
    searchResults.properties.length +
    searchResults.bookings.length +
    searchResults.users.length;

  const repsList = data.team.filter((t) => t.role === 'Sales Representative' && t.active);
  const managersList = data.team.filter((t) => t.role === 'Sales Manager' && t.active);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile toggle + Company / Module context */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
            <span className="font-medium text-slate-700 truncate max-w-[140px] sm:max-w-none">
              {data.settings.companyName}
            </span>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-semibold truncate">{activeNavTitle}</span>
          </div>
        </div>
      </div>

      {/* Right: Search, Date Filter, Role Selector, User Switcher, Notifications, Profile */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Search (role-scoped) */}
        <div ref={searchRef} className="relative hidden md:block w-52 xl:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder={
              userRole === 'System Administrator'
                ? 'Search users or roles...'
                : userRole === 'Revenue Operations'
                  ? 'Search restricted to aggregate...'
                  : 'Search permitted records...'
            }
            disabled={userRole === 'Revenue Operations'}
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 disabled:opacity-60 transition-colors"
          />
          {searchOpen && searchQuery.trim() !== '' && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50">
              {totalResults === 0 ? (
                <div className="px-4 py-3 text-xs text-slate-500">
                  No permitted records match your search.
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {searchResults.leads.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        setSelectedLeadId(l.id);
                        setActiveNav(userRole === 'Sales Manager' ? 'team-leads' : 'my-leads');
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center gap-2.5"
                    >
                      <User className="h-4 w-4 text-blue-600 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-slate-900 truncate">
                          {l.customerName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {l.id} · {l.interestedPropertyName}
                        </div>
                      </div>
                    </button>
                  ))}
                  {searchResults.properties.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setActiveNav('property-catalogue');
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center gap-2.5"
                    >
                      <Building2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-slate-900 truncate">
                          {p.projectName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {p.type} · {p.location}
                        </div>
                      </div>
                    </button>
                  ))}
                  {searchResults.bookings.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setActiveNav(
                          userRole === 'Sales Manager'
                            ? 'booking-approvals'
                            : 'my-booking-requests'
                        );
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center gap-2.5"
                    >
                      <FileCheck2 className="h-4 w-4 text-indigo-600 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-slate-900 truncate">
                          {b.id} · {b.customerName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {b.propertyName} · {b.unitNumber}
                        </div>
                      </div>
                    </button>
                  ))}
                  {searchResults.users.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setActiveNav('user-management');
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center gap-2.5"
                    >
                      <ShieldAlert className="h-4 w-4 text-slate-700 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-slate-900 truncate">{u.name}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {u.role} · {u.active ? 'Active' : 'Deactivated'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Date Range Filter */}
        <div className="hidden sm:flex items-center relative">
          <Calendar className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
          <select
            aria-label="Date range filter"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
            className="pl-8 pr-7 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:border-slate-300 focus:outline-none focus:border-blue-500 appearance-none cursor-pointer"
          >
            {DATE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 pointer-events-none" />
        </div>

        {/* Role Selector */}
        <div className="relative flex items-center">
          <select
            aria-label="Select user role"
            value={userRole}
            onChange={(e) => setUserRole(e.target.value as UserRole)}
            className="pl-3 pr-7 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800 hover:border-slate-300 focus:outline-none focus:border-blue-500 appearance-none cursor-pointer"
          >
            {ALL_USER_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 pointer-events-none" />
        </div>

        {/* Actor Selector for Rep or Manager to verify team/rep isolation */}
        {userRole === 'Sales Representative' && repsList.length > 0 && (
          <div className="hidden xl:flex items-center relative">
            <select
              aria-label="Active sales representative"
              value={activeRepId}
              onChange={(e) => {
                setActiveRepId(e.target.value);
                setSelectedLeadId(null);
              }}
              className="pl-2.5 pr-6 py-1.5 text-xs font-medium bg-blue-50 border border-blue-200 rounded-lg text-blue-800 focus:outline-none appearance-none cursor-pointer"
            >
              {repsList.map((rep) => (
                <option key={rep.id} value={rep.id}>
                  {rep.name}
                </option>
              ))}
            </select>
            <ChevronDown className="h-3.5 w-3.5 text-blue-600 absolute right-1.5 pointer-events-none" />
          </div>
        )}

        {userRole === 'Sales Manager' && managersList.length > 0 && (
          <div className="hidden xl:flex items-center relative">
            <select
              aria-label="Active sales manager"
              value={activeManagerId}
              onChange={(e) => {
                setActiveManagerId(e.target.value);
                setSelectedLeadId(null);
              }}
              className="pl-2.5 pr-6 py-1.5 text-xs font-medium bg-indigo-50 border border-indigo-200 rounded-lg text-indigo-800 focus:outline-none appearance-none cursor-pointer"
            >
              {managersList.map((mgr) => (
                <option key={mgr.id} value={mgr.id}>
                  {mgr.name}
                </option>
              ))}
            </select>
            <ChevronDown className="h-3.5 w-3.5 text-indigo-600 absolute right-1.5 pointer-events-none" />
          </div>
        )}

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {notifications.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-blue-700 text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                {notifications.length}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">Role Alerts</span>
                <span className="text-[11px] font-mono text-slate-500">
                  {notifications.length} items
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="px-4 py-4 text-xs text-slate-500">
                    No pending alerts for {userRole}.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        if (n.leadId) setSelectedLeadId(n.leadId);
                        setActiveNav(n.targetNav);
                        setNotifOpen(false);
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="text-xs font-medium text-slate-900">{n.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{n.subtitle}</div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Current User Profile */}
        <button
          type="button"
          onClick={() => setActiveNav('my-profile')}
          className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200 text-left hover:opacity-80"
        >
          <div className="h-8 w-8 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {activeUser.avatarInitials}
          </div>
          <div className="hidden lg:block leading-tight">
            <div className="text-xs font-semibold text-slate-900 whitespace-nowrap">
              {activeUser.name}
            </div>
            <div className="text-[11px] text-slate-500 whitespace-nowrap">{userRole}</div>
          </div>
        </button>
      </div>
    </header>
  );
}
