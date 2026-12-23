import React, { useMemo } from 'react';
import { Award } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { formatINRCompact } from '../../utils/formatters';

export function SalesTeamView() {
  const {
    activeUser,
    managedReps,
    visibleLeads,
    visibleVisits,
    visibleBookings,
    updateTeamTarget,
  } = useCrm();

  const teamStats = useMemo(() => {
    return managedReps
      .map((member) => {
        const assignedLeads = visibleLeads.filter((l) => l.assignedRepId === member.id);
        const siteVisits = visibleVisits.filter((v) => v.assignedRepId === member.id);
        const bookings = visibleBookings.filter(
          (b) => b.assignedRepId === member.id && b.status !== 'Cancelled'
        );
        const revenue = bookings.reduce((s, b) => s + b.totalValue, 0);
        const conversionRate =
          assignedLeads.length > 0 ? (bookings.length / assignedLeads.length) * 100 : 0;
        const targetPct =
          member.monthlyTarget > 0
            ? Math.min(100, Math.round((revenue / member.monthlyTarget) * 100))
            : 0;

        return {
          ...member,
          leadsCount: assignedLeads.length,
          visitsCount: siteVisits.length,
          bookingsCount: bookings.length,
          revenue,
          conversionRate,
          targetPct,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [managedReps, visibleLeads, visibleVisits, visibleBookings]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Team Performance</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Monitoring {managedReps.length} directly managed representatives under {activeUser.name} (
          {activeUser.region}). User provisioning is restricted to System Administrators.
        </p>
      </div>

      {/* Managed Team Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {teamStats.map((rep, idx) => (
          <div key={rep.id} className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center justify-center">
                  {rep.avatarInitials}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">{rep.name}</div>
                  <div className="text-xs text-slate-500">{rep.region}</div>
                </div>
              </div>
              <div className="flex items-center gap-1 text-xs font-mono font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                <Award className="h-3.5 w-3.5" />
                <span>#{idx + 1}</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
              <div>
                <div className="text-[11px] text-slate-500">Revenue</div>
                <div className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                  {formatINRCompact(rep.revenue)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Bookings</div>
                <div className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                  {rep.bookingsCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Conv. Rate</div>
                <div className="text-sm font-semibold font-mono tabular-nums text-emerald-700">
                  {rep.conversionRate.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                <span>Quota Attainment ({formatINRCompact(rep.monthlyTarget)})</span>
                <span className="font-mono font-semibold">{rep.targetPct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-blue-700 rounded-full" style={{ width: `${rep.targetPct}%` }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Managed Team Roster & Quotas */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Managed Team Leaderboard &amp; Sales Targets
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Advisor</th>
                <th className="py-3 px-4">Region</th>
                <th className="py-3 px-4 text-right">Assigned Leads</th>
                <th className="py-3 px-4 text-right">Site Visits</th>
                <th className="py-3 px-4 text-right">Bookings</th>
                <th className="py-3 px-4 text-right">Conv. Rate</th>
                <th className="py-3 px-4 text-right">Revenue Generated</th>
                <th className="py-3 px-4 text-right">Monthly Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {teamStats.map((rep, idx) => (
                <tr key={rep.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-700">#{idx + 1}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-semibold text-slate-900">{rep.name}</div>
                    <div className="text-[11px] text-slate-500">{rep.email}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{rep.region}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                    {rep.leadsCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                    {rep.visitsCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {rep.bookingsCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                    {rep.conversionRate.toFixed(1)}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatINRCompact(rep.revenue)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => updateTeamTarget(rep.id, rep.monthlyTarget + 5000000)}
                      title="Click to increment monthly quota by ₹50 L"
                      className="font-mono text-slate-700 hover:text-blue-700 underline decoration-dotted"
                    >
                      {formatINRCompact(rep.monthlyTarget)}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
