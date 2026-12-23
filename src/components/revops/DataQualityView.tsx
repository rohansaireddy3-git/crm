import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Lock } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { maskCustomerLabel } from '../../services/rbac';
import { getTodayISO } from '../../utils/formatters';

export function DataQualityView() {
  const { data, toggleDataQualityRule } = useCrm();
  const today = getTodayISO();

  const qualityAudit = useMemo(() => {
    const enabledRules = new Set(data.dataQualityRules.filter((r) => r.enabled).map((r) => r.id));

    const issues: {
      accountId: string;
      repName: string;
      issue: string;
      severity: 'High' | 'Medium' | 'Low';
    }[] = [];

    data.leads.forEach((l) => {
      if (enabledRules.has('DQ-01') && !/^\+91\s?\d{5}\s?\d{5}$/.test(l.phone.trim())) {
        issues.push({
          accountId: maskCustomerLabel(l.id),
          repName: l.assignedRepName,
          issue: 'Invalid or non-standard +91 mobile format',
          severity: 'High',
        });
      }
      if (
        enabledRules.has('DQ-02') &&
        ['QUALIFIED', 'SITE_VISIT', 'INTERESTED', 'NEGOTIATION', 'BOOKED'].includes(l.status) &&
        !l.email.includes('@')
      ) {
        issues.push({
          accountId: maskCustomerLabel(l.id),
          repName: l.assignedRepName,
          issue: 'Missing verified email address for qualified stage',
          severity: 'Medium',
        });
      }
      if (enabledRules.has('DQ-03') && l.budget < 2000000) {
        issues.push({
          accountId: maskCustomerLabel(l.id),
          repName: l.assignedRepName,
          issue: 'Budget below ₹20 L minimum threshold',
          severity: 'High',
        });
      }
      if (enabledRules.has('DQ-04') && l.status !== 'BOOKED' && l.status !== 'LOST' && !l.nextFollowUp) {
        issues.push({
          accountId: maskCustomerLabel(l.id),
          repName: l.assignedRepName,
          issue: 'Missing next follow-up date on open lead',
          severity: 'Medium',
        });
      }
      if (enabledRules.has('DQ-05') && l.status !== 'BOOKED' && l.status !== 'LOST') {
        const diff =
          (new Date(today).getTime() - new Date(l.lastContacted).getTime()) / (1000 * 60 * 60 * 24);
        if (diff >= 7) {
          issues.push({
            accountId: maskCustomerLabel(l.id),
            repName: l.assignedRepName,
            issue: `No contact logged in ${Math.round(diff)} days (7-day SLA)`,
            severity: 'Low',
          });
        }
      }
    });

    const completenessRate =
      data.leads.length > 0
        ? Math.max(
            0,
            Math.round(((data.leads.length - Math.min(data.leads.length, issues.length)) / data.leads.length) * 100)
          )
        : 100;

    return { issues, completenessRate };
  }, [data.leads, data.dataQualityRules, today]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
          Data Quality Management
        </h1>
        <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-slate-400" />
          <span>
            Configure organization-wide CRM hygiene rules and inspect anonymized quality anomalies.
          </span>
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Overall CRM Hygiene Score</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {qualityAudit.completenessRate}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Across {data.leads.length} active pipeline records
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Active Quality Rules</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-blue-700">
            {data.dataQualityRules.filter((r) => r.enabled).length} / {data.dataQualityRules.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Enforced organization-wide</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Flagged Anomalies</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-amber-700">
            {qualityAudit.issues.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Anonymized for privacy compliance</div>
        </div>
      </div>

      {/* Organization-wide Data Quality Rules */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Organization-wide Data Quality Rules
          </h2>
          <p className="text-xs text-slate-500">
            Toggle rules enforced across all sales teams.
          </p>
        </div>
        <div className="divide-y divide-slate-100">
          {data.dataQualityRules.map((rule) => (
            <div key={rule.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-400">{rule.id}</span>
                  <span className="text-xs font-semibold text-slate-900">{rule.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${
                      rule.severity === 'High'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : rule.severity === 'Medium'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {rule.severity}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{rule.description}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleDataQualityRule(rule.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors shrink-0 ${
                  rule.enabled
                    ? 'bg-blue-700 text-white border-blue-700 hover:bg-blue-800'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {rule.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Anonymized Anomaly Queue */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Anonymized Data Hygiene Exceptions
          </h2>
          <span className="text-[11px] text-slate-500">Customer contact PII masked</span>
        </div>
        {qualityAudit.issues.length === 0 ? (
          <div className="p-8 text-center text-xs text-emerald-700 flex flex-col items-center gap-2">
            <CheckCircle2 className="h-6 w-6" />
            <span>No data quality issues detected under current rules.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 px-4">Anonymized Account</th>
                  <th className="py-3 px-4">Assigned Rep</th>
                  <th className="py-3 px-4">Rule Violation</th>
                  <th className="py-3 px-4">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {qualityAudit.issues.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">
                      {item.accountId}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{item.repName}</td>
                    <td className="py-3 px-4 text-slate-700 flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      <span>{item.issue}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded border font-medium ${
                          item.severity === 'High'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : item.severity === 'Medium'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {item.severity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
