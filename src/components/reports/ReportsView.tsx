import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Lock } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { DateRangeFilter } from '../../types/crm';
import { downloadCSV, formatINR, formatINRCompact, isWithinDateRange } from '../../utils/formatters';

export type ReportsSectionMode =
  | 'org-crm-analytics'
  | 'revenue-reports'
  | 'lead-conversion-analytics'
  | 'sales-performance-analytics'
  | 'aggregate-exports';

const SECTION_META: Record<ReportsSectionMode, { title: string; subtitle: string }> = {
  'org-crm-analytics': {
    title: 'Organization-wide CRM Analytics',
    subtitle: 'Cross-portfolio funnel, source, revenue, and inventory analytics (customer PII anonymized).',
  },
  'revenue-reports': {
    title: 'Revenue Reports',
    subtitle: 'Monthly deal revenue growth, project realizations, and booking value trends.',
  },
  'lead-conversion-analytics': {
    title: 'Lead Conversion Analytics',
    subtitle: 'Aggregate funnel conversion rates and lead source ROI across India.',
  },
  'sales-performance-analytics': {
    title: 'Sales Performance Analytics',
    subtitle: 'Aggregate representative conversion, revenue attainment, and regional output.',
  },
  'aggregate-exports': {
    title: 'Aggregate Report Exports',
    subtitle: 'Download anonymized business intelligence CSV datasets without customer PII.',
  },
};

export function ReportsView({ mode = 'org-crm-analytics' }: { mode?: ReportsSectionMode }) {
  const { data } = useCrm();
  const [range, setRange] = useState<DateRangeFilter>('all');

  const scopedLeads = useMemo(
    () => data.leads.filter((l) => isWithinDateRange(l.createdAt, range)),
    [data.leads, range]
  );

  const scopedBookings = useMemo(
    () =>
      data.bookings.filter(
        (b) => b.status !== 'Cancelled' && isWithinDateRange(b.bookingDate, range)
      ),
    [data.bookings, range]
  );

  const monthlySalesData = useMemo(() => {
    const months = [
      { key: '2026-07', label: 'Jul 26' },
      { key: '2026-08', label: 'Aug 26' },
      { key: '2026-09', label: 'Sep 26' },
      { key: '2026-10', label: 'Oct 26' },
      { key: '2026-11', label: 'Nov 26' },
      { key: '2026-12', label: 'Dec 26' },
    ];
    return months.map((m) => {
      const mBookings = scopedBookings.filter((b) => b.bookingDate.startsWith(m.key));
      const mLeads = scopedLeads.filter((l) => l.createdAt.startsWith(m.key));
      const revCr = mBookings.reduce((s, b) => s + b.totalValue, 0) / 10000000;
      return {
        month: m.label,
        bookings: mBookings.length,
        leads: mLeads.length,
        revenueCr: Number(revCr.toFixed(2)),
      };
    });
  }, [scopedBookings, scopedLeads]);

  const sourceEffectiveness = useMemo(() => {
    const sources = Array.from(new Set(scopedLeads.map((l) => l.source)));
    return sources
      .map((src) => {
        const leads = scopedLeads.filter((l) => l.source === src);
        const booked = leads.filter((l) => l.status === 'BOOKED');
        const pipelineVal = leads.reduce((s, l) => s + l.budget, 0);
        const convPct = leads.length > 0 ? (booked.length / leads.length) * 100 : 0;
        return {
          source: src,
          totalLeads: leads.length,
          bookedCount: booked.length,
          convPct: Number(convPct.toFixed(1)),
          pipelineVal,
        };
      })
      .sort((a, b) => b.bookedCount - a.bookedCount || b.totalLeads - a.totalLeads);
  }, [scopedLeads]);

  const propertyPerformance = useMemo(() => {
    return data.properties.map((p) => {
      const pLeads = scopedLeads.filter((l) => l.interestedPropertyId === p.id);
      const pBookings = scopedBookings.filter((b) => b.propertyId === p.id);
      const rev = pBookings.reduce((s, b) => s + b.totalValue, 0);
      return {
        id: p.id,
        projectName: p.projectName,
        type: p.type,
        leadsCount: pLeads.length,
        bookingsCount: pBookings.length,
        soldUnits: p.soldUnits,
        availableUnits: p.availableUnits,
        revenue: rev,
      };
    });
  }, [data.properties, scopedLeads, scopedBookings]);

  const repReport = useMemo(() => {
    return data.team
      .filter((t) => t.role === 'Sales Representative')
      .map((rep) => {
        const rLeads = scopedLeads.filter((l) => l.assignedRepId === rep.id);
        const rBookings = scopedBookings.filter((b) => b.assignedRepId === rep.id);
        const rev = rBookings.reduce((s, b) => s + b.totalValue, 0);
        return {
          name: rep.name,
          region: rep.region,
          leads: rLeads.length,
          bookings: rBookings.length,
          convPct: rLeads.length > 0 ? ((rBookings.length / rLeads.length) * 100).toFixed(1) : '0.0',
          revenue: rev,
        };
      });
  }, [data.team, scopedLeads, scopedBookings]);

  const exportPropertyReport = () => {
    downloadCSV(
      'aggregate_property_revenue_report.csv',
      ['Project ID', 'Project Name', 'Category', 'Active Leads', 'Period Bookings', 'Sold Units', 'Available Units', 'Period Revenue (INR)'],
      propertyPerformance.map((p) => [
        p.id,
        p.projectName,
        p.type,
        p.leadsCount,
        p.bookingsCount,
        p.soldUnits,
        p.availableUnits,
        p.revenue,
      ])
    );
  };

  const exportSourceReport = () => {
    downloadCSV(
      'aggregate_lead_source_conversion.csv',
      ['Lead Source', 'Total Leads', 'Bookings', 'Conversion %', 'Aggregate Pipeline (INR)'],
      sourceEffectiveness.map((s) => [s.source, s.totalLeads, s.bookedCount, s.convPct, s.pipelineVal])
    );
  };

  const exportRepReport = () => {
    downloadCSV(
      'aggregate_sales_performance.csv',
      ['Representative', 'Region', 'Leads', 'Bookings', 'Conversion %', 'Revenue (INR)'],
      repReport.map((r) => [r.name, r.region, r.leads, r.bookings, r.convPct, r.revenue])
    );
  };

  const meta = SECTION_META[mode];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">{meta.title}</h1>
          <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-slate-400" />
            <span>{meta.subtitle}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            {[
              { id: '30d', label: '30 Days' },
              { id: '90d', label: '90 Days' },
              { id: 'ytd', label: 'YTD 2026' },
              { id: 'all', label: 'All Time' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id as DateRangeFilter)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  range === opt.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={exportPropertyReport}
            className="px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Aggregate CSV</span>
          </button>
        </div>
      </div>

      {/* Dedicated Aggregate Exports Panel when in aggregate-exports mode */}
      {mode === 'aggregate-exports' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Property Revenue Dataset</h2>
              <p className="text-xs text-slate-500 mt-1">
                Project-wise inventory absorption, booking counts, and gross INR realizations.
              </p>
            </div>
            <button
              type="button"
              onClick={exportPropertyReport}
              className="mt-4 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center justify-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Property CSV</span>
            </button>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Lead Source Conversion Dataset</h2>
              <p className="text-xs text-slate-500 mt-1">
                Channel-level volume, conversion rates, and aggregate pipeline value (no PII).
              </p>
            </div>
            <button
              type="button"
              onClick={exportSourceReport}
              className="mt-4 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center justify-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Source CSV</span>
            </button>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Sales Team Performance Dataset</h2>
              <p className="text-xs text-slate-500 mt-1">
                Representative lead counts, closed units, conversion rates, and revenue.
              </p>
            </div>
            <button
              type="button"
              onClick={exportRepReport}
              className="mt-4 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center justify-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Rep CSV</span>
            </button>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Monthly Revenue &amp; Booking Trends
            </h2>
            <p className="text-xs text-slate-500">Deal revenue (₹ Cr) vs. unit booking volume</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlySalesData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}Cr`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar yAxisId="left" dataKey="revenueCr" name="Revenue (₹ Cr)" fill="#1d4ed8" radius={[4, 4, 0, 0]} barSize={26} />
                <Line yAxisId="right" type="monotone" dataKey="bookings" name="Bookings" stroke="#0f766e" strokeWidth={2.5} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Lead Source Effectiveness</h2>
            <p className="text-xs text-slate-500">Total leads vs. confirmed bookings by channel</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceEffectiveness} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="source" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="totalLeads" name="Total Leads" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="bookedCount" name="Bookings" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Property-wise Performance Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Property-Wise Performance Report</h2>
          <span className="text-xs text-slate-500">
            {scopedBookings.length} bookings in selected period
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Leads</th>
                <th className="py-3 px-4 text-right">Period Bookings</th>
                <th className="py-3 px-4 text-right">Sold / Avail Units</th>
                <th className="py-3 px-4 text-right">Booking Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {propertyPerformance.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-semibold text-slate-900">{p.projectName}</td>
                  <td className="py-3 px-4 text-slate-600">{p.type}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{p.leadsCount}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                    {p.bookingsCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                    {p.soldUnits} / {p.availableUnits}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatINR(p.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Representative & Source Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Aggregate Sales Performance by Representative
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Representative</th>
                  <th className="py-2.5 px-4 text-right">Leads</th>
                  <th className="py-2.5 px-4 text-right">Bookings</th>
                  <th className="py-2.5 px-4 text-right">Conv %</th>
                  <th className="py-2.5 px-4 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {repReport.map((r) => (
                  <tr key={r.name}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{r.name}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{r.leads}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{r.bookings}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-emerald-700 font-semibold">
                      {r.convPct}%
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900">
                      {formatINRCompact(r.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Lead Source Conversion Table</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Channel</th>
                  <th className="py-2.5 px-4 text-right">Leads</th>
                  <th className="py-2.5 px-4 text-right">Booked</th>
                  <th className="py-2.5 px-4 text-right">Conv %</th>
                  <th className="py-2.5 px-4 text-right">Pipeline Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {sourceEffectiveness.map((s) => (
                  <tr key={s.source}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{s.source}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{s.totalLeads}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{s.bookedCount}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-emerald-700 font-semibold">
                      {s.convPct}%
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900">
                      {formatINRCompact(s.pipelineVal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
