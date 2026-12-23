import React, { useState } from 'react';
import { Check, Lock, Shield, ShieldAlert, UserPlus, UserX } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { ALL_USER_ROLES, maskCustomerLabel, redactPIIFromText } from '../../services/rbac';
import { UserRole } from '../../types/crm';

export type AdminSectionMode =
  | 'admin-dashboard'
  | 'user-management'
  | 'create-users'
  | 'deactivate-users'
  | 'role-management'
  | 'access-control'
  | 'audit-logs';

const RBAC_MATRIX = [
  {
    capability: 'View Customer Leads & Contact PII',
    rep: 'Assigned Only',
    mgr: 'Managed Team Only',
    rev: 'Anonymized / Restricted',
    admin: 'Denied (Requires Separate Grant)',
  },
  {
    capability: 'Assign / Reassign Leads',
    rep: 'No',
    mgr: 'Within Managed Team',
    rev: 'No',
    admin: 'No',
  },
  {
    capability: 'Approve Booking Exceptions',
    rep: 'No (Request Only)',
    mgr: 'Yes (Managed Team)',
    rev: 'Only if Separately Authorized',
    admin: 'No',
  },
  {
    capability: 'Organization-wide Analytics & Data Quality',
    rep: 'No',
    mgr: 'Team Only',
    rev: 'Yes (Aggregated)',
    admin: 'No',
  },
  {
    capability: 'Create / Deactivate Users & Assign Roles',
    rep: 'No',
    mgr: 'No',
    rev: 'No',
    admin: 'Yes',
  },
  {
    capability: 'Audit Logs & System Configuration',
    rep: 'No',
    mgr: 'No',
    rev: 'No',
    admin: 'Yes (PII Redacted)',
  },
];

export function AdminView({ mode }: { mode: AdminSectionMode }) {
  const {
    data,
    activeUser,
    setActiveNav,
    createUser,
    toggleUserActive,
    assignUserRole,
    updateAccessControl,
  } = useCrm();

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    phone: '+91 ',
    role: 'Sales Representative' as UserRole,
    managerId: 'REP-04',
    region: 'Bengaluru South',
    monthlyTarget: '30000000',
  });
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);
  const [authReason, setAuthReason] = useState(data.accessControl.adminAuthorizationReason || '');

  const managers = data.team.filter((u) => u.role === 'Sales Manager' && u.active);
  const activeUsersCount = data.team.filter((u) => u.active).length;
  const deactivatedCount = data.team.filter((u) => !u.active).length;

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.name.trim() || !newUser.email.trim()) return;
    const parts = newUser.name.trim().split(/\s+/);
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
    const ok = createUser({
      name: newUser.name.trim(),
      email: newUser.email.trim(),
      phone: newUser.phone.trim() || '+91 98000 00000',
      role: newUser.role,
      managerId: newUser.role === 'Sales Representative' ? newUser.managerId : undefined,
      region: newUser.region.trim() || 'India',
      monthlyTarget:
        newUser.role === 'Sales Representative' || newUser.role === 'Sales Manager'
          ? Math.max(0, Number(newUser.monthlyTarget) || 30000000)
          : 0,
      avatarInitials: initials || 'US',
      active: true,
    });
    if (ok) {
      setCreatedBanner(`Provisioned ${newUser.name.trim()} (${newUser.role}).`);
      setNewUser({
        name: '',
        email: '',
        phone: '+91 ',
        role: 'Sales Representative',
        managerId: 'REP-04',
        region: 'Bengaluru South',
        monthlyTarget: '30000000',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            {mode === 'admin-dashboard' && 'Administration Dashboard'}
            {mode === 'user-management' && 'User Management'}
            {mode === 'create-users' && 'Create Application Users'}
            {mode === 'deactivate-users' && 'Deactivate Users'}
            {mode === 'role-management' && 'Role Management'}
            {mode === 'access-control' && 'Access Control & Data Authorization'}
            {mode === 'audit-logs' && 'Organization Audit Logs'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-slate-400" />
            <span>
              System Administration scope: user provisioning, RBAC governance, and redacted audit metadata. Customer PII is strictly restricted.
            </span>
          </p>
        </div>

        {mode === 'admin-dashboard' && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveNav('create-users')}
              className="px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create User</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('access-control')}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Access Control
            </button>
          </div>
        )}
      </div>

      {/* Administration Dashboard Summary */}
      {mode === 'admin-dashboard' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">Active Users</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {activeUsersCount}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {deactivatedCount} deactivated accounts
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">Configured Roles</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                4
              </div>
              <div className="mt-1 text-[11px] text-slate-500">Strict RBAC enforced</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">Security Events</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-amber-700">
                {data.securityEvents.length}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {data.securityEvents.filter((e) => e.eventType === 'Access Denied').length} blocked attempts
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">Customer PII Access</div>
              <div className="mt-2 text-sm font-semibold text-slate-900">
                {data.accessControl.adminCustomerDataAuthorized
                  ? 'Separately Authorized'
                  : 'Blocked (Default)'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                MFA: {data.accessControl.requireMfaForAdmins ? 'Required' : 'Optional'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Role Distribution ({data.team.length} users)
              </h2>
              <div className="space-y-3">
                {ALL_USER_ROLES.map((r) => {
                  const count = data.team.filter((u) => u.role === r).length;
                  const pct = Math.round((count / Math.max(1, data.team.length)) * 100);
                  return (
                    <div key={r}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium text-slate-800">{r}</span>
                        <span className="font-mono text-slate-600">{count} users</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-blue-700 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900">Recent Security Events</h2>
                <button
                  type="button"
                  onClick={() => setActiveNav('audit-logs')}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Open Audit Logs
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {data.securityEvents.slice(0, 5).map((ev) => (
                  <div key={ev.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900">
                        {ev.eventType} · {ev.actorName}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{redactPIIFromText(ev.summary)}</div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                      {ev.timestamp.slice(0, 10)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* User Management / Deactivate Users / Role Management */}
      {(mode === 'user-management' ||
        mode === 'deactivate-users' ||
        mode === 'role-management') && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Application User Directory ({data.team.length})
            </h2>
            <button
              type="button"
              onClick={() => setActiveNav('create-users')}
              className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create User</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 px-4">User ID</th>
                  <th className="py-3 px-4">Employee Name &amp; Corporate Email</th>
                  <th className="py-3 px-4">Region</th>
                  <th className="py-3 px-4">Assigned Role</th>
                  <th className="py-3 px-4">Reports To</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {data.team.map((u) => {
                  const mgr = u.managerId
                    ? data.team.find((m) => m.id === u.managerId)?.name ?? '—'
                    : '—';
                  const isSelf = u.id === activeUser.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-slate-500">{u.id}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{u.name}</div>
                        <div className="text-[11px] text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{u.region}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {mode === 'role-management' ? (
                          <select
                            aria-label={`Assign role for ${u.name}`}
                            value={u.role}
                            disabled={isSelf}
                            onChange={(e) =>
                              assignUserRole(
                                u.id,
                                e.target.value as UserRole,
                                e.target.value === 'Sales Representative'
                                  ? managers[0]?.id ?? 'REP-04'
                                  : undefined
                              )
                            }
                            className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md disabled:opacity-50"
                          >
                            {ALL_USER_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="font-medium text-slate-800">{u.role}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{mgr}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 text-[11px] font-medium rounded border ${
                            u.active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {u.active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => toggleUserActive(u.id)}
                          className={`px-3 py-1 text-xs font-medium rounded-md border disabled:opacity-40 inline-flex items-center gap-1 ${
                            u.active
                              ? 'text-red-700 bg-red-50 border-red-200 hover:bg-red-100'
                              : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          <UserX className="h-3 w-3" />
                          <span>{u.active ? 'Deactivate' : 'Reactivate'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create User Form */}
      {mode === 'create-users' && (
        <form
          onSubmit={handleCreateUser}
          className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Provision New User Account</h2>
            {createdBanner && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                <Check className="h-3.5 w-3.5" />
                <span>{createdBanner}</span>
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                placeholder="e.g. Tanvi Kulkarni"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Corporate Email *
              </label>
              <input
                type="email"
                required
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="tanvi@aureliarealty.in"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Application Role *
              </label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {ALL_USER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            {newUser.role === 'Sales Representative' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reporting Sales Manager
                </label>
                <select
                  value={newUser.managerId}
                  onChange={(e) => setNewUser({ ...newUser, managerId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.region})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Region</label>
              <input
                type="text"
                value={newUser.region}
                onChange={(e) => setNewUser({ ...newUser, region: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Work Phone
              </label>
              <input
                type="text"
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setActiveNav('user-management')}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
            >
              View Directory
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Provision User
            </button>
          </div>
        </form>
      )}

      {/* Access Control & Separate Customer Data Authorization */}
      {mode === 'access-control' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Shield className="h-4 w-4 text-blue-700" />
                  <span>Separate Explicit Customer Data Access Authorization</span>
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  By default, System Administrators do not receive unrestricted customer-record
                  access. Granting access requires an explicit audited justification.
                </p>
              </div>
              <span
                className={`px-2.5 py-1 text-xs font-medium rounded border shrink-0 ${
                  data.accessControl.adminCustomerDataAuthorized
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {data.accessControl.adminCustomerDataAuthorized
                  ? 'Explicitly Authorized'
                  : 'Restricted (Least Privilege)'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <input
                type="text"
                value={authReason}
                onChange={(e) => setAuthReason(e.target.value)}
                placeholder="Audit ticket or compliance justification (required to authorize)..."
                className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={() => {
                  const next = !data.accessControl.adminCustomerDataAuthorized;
                  if (next && !authReason.trim()) return;
                  updateAccessControl({
                    adminCustomerDataAuthorized: next,
                    adminAuthorizationReason: next ? authReason.trim() : '',
                  });
                }}
                className={`px-4 py-2 text-xs font-medium rounded-lg shrink-0 ${
                  data.accessControl.adminCustomerDataAuthorized
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-amber-600 text-white hover:bg-amber-700'
                }`}
              >
                {data.accessControl.adminCustomerDataAuthorized
                  ? 'Revoke Customer Access'
                  : 'Grant Separate Authorization'}
              </button>
            </div>
          </div>

          {/* RBAC Matrix */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Enforced Role-Based Access Control Matrix
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4">Capability / Resource</th>
                    <th className="py-3 px-4">Sales Representative</th>
                    <th className="py-3 px-4">Sales Manager</th>
                    <th className="py-3 px-4">Revenue Operations</th>
                    <th className="py-3 px-4">System Administrator</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {RBAC_MATRIX.map((row) => (
                    <tr key={row.capability}>
                      <td className="py-3 px-4 font-semibold text-slate-900">{row.capability}</td>
                      <td className="py-3 px-4 text-slate-700">{row.rep}</td>
                      <td className="py-3 px-4 text-slate-700">{row.mgr}</td>
                      <td className="py-3 px-4 text-slate-700">{row.rev}</td>
                      <td className="py-3 px-4 text-slate-700">{row.admin}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Audit Logs (Strictly Redacted PII) */}
      {mode === 'audit-logs' && (
        <div className="space-y-5">
          <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-slate-600 shrink-0" />
            <span>
              Audit logs display system security events and operational metadata only. Customer
              phone numbers, emails, and private records are automatically redacted.
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Security &amp; Access Control Events ({data.securityEvents.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Event Type</th>
                    <th className="py-3 px-4">Actor &amp; Role</th>
                    <th className="py-3 px-4">Summary</th>
                    <th className="py-3 px-4">Severity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {data.securityEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {ev.timestamp.replace('T', ' ').slice(0, 19)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {ev.eventType}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {ev.actorName} · {ev.actorRole}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{redactPIIFromText(ev.summary)}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 text-[11px] font-medium rounded border ${
                            ev.severity === 'Critical'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : ev.severity === 'Warning'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {ev.severity}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                Operational Activity Metadata (Customer PII Masked)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Entity Reference</th>
                    <th className="py-3 px-4">Metadata Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {data.activities.slice(0, 15).map((act) => (
                    <tr key={act.id}>
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {act.timestamp.slice(0, 10)}
                      </td>
                      <td className="py-3 px-4 text-slate-800 whitespace-nowrap">{act.actor}</td>
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {act.action}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {act.entityId ? maskCustomerLabel(act.entityId) : act.entityType}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {redactPIIFromText(act.details)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
