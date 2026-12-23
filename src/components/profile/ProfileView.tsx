import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { ROLE_NAV_ITEMS } from '../../services/rbac';
import { formatINRCompact } from '../../utils/formatters';

export function ProfileView() {
  const { data, userRole, activeUser, visibleLeads, visibleBookings } = useCrm();

  const manager = activeUser.managerId
    ? data.team.find((t) => t.id === activeUser.managerId)
    : null;

  const allowedNavs = ROLE_NAV_ITEMS[userRole];
  const closedVal = visibleBookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((s, b) => s + b.totalValue, 0);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 tracking-tight">My Profile</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Account identity, reporting hierarchy, and active RBAC permissions.
        </p>
      </div>

      {/* Identity Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-xl bg-slate-900 text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
            {activeUser.avatarInitials}
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">{activeUser.name}</h2>
            <div className="text-xs text-slate-600 mt-0.5">
              {userRole} · {activeUser.region}
            </div>
            <div className="text-xs font-mono text-slate-500 mt-1">
              {activeUser.email} · {activeUser.phone}
            </div>
          </div>
        </div>
        <div className="text-xs text-right">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{activeUser.active ? 'Active Account' : 'Deactivated'}</span>
          </span>
          <div className="mt-1.5 text-[11px] text-slate-400 font-mono">
            ID: {activeUser.id}
          </div>
        </div>
      </div>

      {/* Reporting & Quota Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Reporting Manager</div>
          <div className="mt-1.5 text-sm font-semibold text-slate-900">
            {manager ? manager.name : 'Executive Leadership'}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {manager ? manager.region : data.settings.companyName}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Monthly Sales Quota</div>
          <div className="mt-1.5 text-sm font-semibold font-mono text-slate-900">
            {activeUser.monthlyTarget > 0 ? formatINRCompact(activeUser.monthlyTarget) : 'N/A (Non-Quota)'}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {userRole === 'Sales Representative' || userRole === 'Sales Manager'
              ? `${visibleLeads.length} scoped leads`
              : 'Governance / Operations role'}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Scoped Deal Value</div>
          <div className="mt-1.5 text-sm font-semibold font-mono text-slate-900">
            {userRole === 'System Administrator' ? 'Restricted' : formatINRCompact(closedVal)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Last login: {activeUser.lastLogin}
          </div>
        </div>
      </div>

      {/* Active Navigation Permissions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          Permitted Workspace Sections ({allowedNavs.length})
        </h3>
        <div className="flex flex-wrap gap-2">
          {allowedNavs.map((item) => (
            <span
              key={item.id}
              className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-700"
            >
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
