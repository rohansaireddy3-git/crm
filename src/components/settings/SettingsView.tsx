import React, { useState } from 'react';
import { Check, Download, RotateCcw } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { ConfirmModal } from '../common/StatusTag';

export function SettingsView({
  mode = 'application-settings',
}: {
  mode?: 'application-settings' | 'system-configuration';
}) {
  const { data, updateSettings, updateAccessControl, resetDemoData } = useCrm();
  const [form, setForm] = useState(data.settings);
  const [sysForm, setSysForm] = useState({
    requireMfaForAdmins: data.accessControl.requireMfaForAdmins,
    sessionTimeoutMinutes: String(data.accessControl.sessionTimeoutMinutes),
    strictFieldMasking: data.accessControl.strictFieldMasking,
  });
  const [savedNotice, setSavedNotice] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const handleSaveApp = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleSaveSys = (e: React.FormEvent) => {
    e.preventDefault();
    updateAccessControl({
      requireMfaForAdmins: sysForm.requireMfaForAdmins,
      sessionTimeoutMinutes: Math.max(5, Number(sysForm.sessionTimeoutMinutes) || 30),
      strictFieldMasking: sysForm.strictFieldMasking,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleExportSystemConfigBackup = () => {
    const safeMetadataBackup = {
      settings: data.settings,
      accessControl: data.accessControl,
      dataQualityRules: data.dataQualityRules,
      usersCount: data.team.length,
    };
    const blob = new Blob([JSON.stringify(safeMetadataBackup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'estateflow_system_config_backup.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
          {mode === 'system-configuration' ? 'System Configuration' : 'Application Settings'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {mode === 'system-configuration'
            ? 'Security session timeouts, MFA enforcement, field masking, and configuration backups.'
            : 'Developer organization profile, RERA defaults, and operational preferences.'}
        </p>
      </div>

      {mode === 'application-settings' ? (
        <form
          onSubmit={handleSaveApp}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Developer Organization Profile</h2>
              <p className="text-xs text-slate-500">
                Displayed across workspace headers and RERA listings.
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                <Check className="h-3.5 w-3.5" />
                <span>Saved</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Headquarters City
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Default RERA Prefix
              </label>
              <input
                type="text"
                value={form.reraPrefix}
                onChange={(e) => setForm({ ...form, reraPrefix: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">GSTIN</label>
              <input
                type="text"
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Default Follow-up Window (Days)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={form.defaultFollowUpDays}
                onChange={(e) =>
                  setForm({ ...form, defaultFollowUpDays: Number(e.target.value) || 3 })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Save Application Settings
            </button>
          </div>
        </form>
      ) : (
        <>
          <form
            onSubmit={handleSaveSys}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Security &amp; Session Policies
                </h2>
                <p className="text-xs text-slate-500">
                  System-level controls enforced across all active roles.
                </p>
              </div>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                  <Check className="h-3.5 w-3.5" />
                  <span>Updated</span>
                </span>
              )}
            </div>

            <div className="space-y-3 pt-2 text-xs">
              <label className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200">
                <div>
                  <div className="font-semibold text-slate-900">
                    Require MFA for System Administrators
                  </div>
                  <div className="text-slate-500">
                    Enforces hardware/TOTP verification before role or access control changes.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={sysForm.requireMfaForAdmins}
                  onChange={(e) =>
                    setSysForm({ ...sysForm, requireMfaForAdmins: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-700"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200">
                <div>
                  <div className="font-semibold text-slate-900">
                    Strict Field-Level PII Masking
                  </div>
                  <div className="text-slate-500">
                    Redacts customer phone numbers and emails from Revenue Operations &amp; Audit logs.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={sysForm.strictFieldMasking}
                  onChange={(e) =>
                    setSysForm({ ...sysForm, strictFieldMasking: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-700"
                />
              </label>

              <div className="p-3.5 rounded-lg border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900">Idle Session Timeout (Minutes)</div>
                  <div className="text-slate-500">Automatically locks inactive sessions.</div>
                </div>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={sysForm.sessionTimeoutMinutes}
                  onChange={(e) =>
                    setSysForm({ ...sysForm, sessionTimeoutMinutes: e.target.value })
                  }
                  className="w-24 px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg text-right"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                Save System Configuration
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Configuration Backup &amp; Reset
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Export sanitized system configuration metadata (without customer PII) or restore
                initial prototype data.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExportSystemConfigBackup}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Config Metadata</span>
              </button>
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="px-4 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 inline-flex items-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Sample Data</span>
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmModal
        open={resetOpen}
        title="Reset Prototype Data"
        message="This will restore all leads, properties, site visits, bookings, payments, and RBAC settings to the initial dataset."
        confirmLabel="Reset Data"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setResetOpen(false);
        }}
      />
    </div>
  );
}
