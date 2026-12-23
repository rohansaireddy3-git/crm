import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, CalendarClock } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { maskCustomerLabel } from '../../services/rbac';
import {
  formatDateIN,
  formatINR,
  formatINRCompact,
  isWithinDateRange,
} from '../../utils/formatters';
import { StatusTag } from '../common/StatusTag';

const FUNNEL_STAGES = [
  { key: 'NEW', label: 'New' },
  { key: 'CONTACTED', label: 'Contacted' },
  { key: 'QUALIFIED', label: 'Qualified' },
  { key: 'SITE_VISIT', label: 'Site Visit' },
  { key: 'INTERESTED', label: 'Interested' },
  { key: 'NEGOTIATION', label: 'Negotiation' },
  { key: 'BOOKED', label: 'Booked' },
];

const SOURCE_COLORS = ['#1d4ed8', '#0284c7', '#0f766e', '#d97706', '#4f46e5', '#64748b'];

export function DashboardView() {
  const {
    data,
    userRole,
    activeUser,
    managedReps,
    dateRange,
    setActiveNav,
    setSelectedLeadId,
    visibleLeads,
    visibleVisits,
    visibleBookings,
    visibleActivities,
  } = useCrm();

  const isRevOps = userRole === 'Revenue Operations';
  const isManager = userRole === 'Sales Manager';
  const isRep = userRole === 'Sales Representative';

  // RevOps analyzes aggregate org-wide metrics; Rep/Manager analyze strictly scoped records
  const scopedLeads = useMemo(() => {
    const base = isRevOps ? data.leads : visibleLeads;
    return base.filter((l) => isWithinDateRange(l.createdAt, dateRange));
  }, [isRevOps, data.leads, visibleLeads, dateRange]);

  const scopedVisits = useMemo(() => {
    const base = isRevOps ? data.siteVisits : visibleVisits;
    return base.filter((v) => isWithinDateRange(v.visitDate, dateRange));
  }, [isRevOps, data.siteVisits, visibleVisits, dateRange]);

  const scopedBookings = useMemo(() => {
    const base = isRevOps ? data.bookings : visibleBookings;
    return base.filter((b) => b.status !== 'Cancelled' && isWithinDateRange(b.bookingDate, dateRange));
  }, [isRevOps, data.bookings, visibleBookings, dateRange]);

  const totalLeads = scopedLeads.length;
  const newLeads = scopedLeads.filter((l) => l.status === 'NEW').length;
  const qualifiedLeads = scopedLeads.filter((l) =>
    ['QUALIFIED', 'SITE_VISIT', 'INTERESTED', 'NEGOTIATION', 'BOOKED'].includes(l.status)
  ).length;
  const siteVisitsCount = scopedVisits.length;
  const totalBookings = scopedBookings.length;
  const totalRevenue = scopedBookings.reduce((sum, b) => sum + b.totalValue, 0);
  const conversionRate = totalLeads > 0 ? ((totalBookings / totalLeads) * 100).toFixed(1) : '0.0';

  const collectedTotal = data.payments.reduce((sum, p) => sum + p.paidAmount, 0);
  const overdueTotal = data.payments
    .filter((p) => p.status === 'Overdue')
    .reduce((sum, p) => sum + p.outstandingAmount, 0);

  const monthlyRevenueData = useMemo(() => {
    const months = [
      { key: '2026-07', label: 'Jul' },
      { key: '2026-08', label: 'Aug' },
      { key: '2026-09', label: 'Sep' },
      { key: '2026-10', label: 'Oct' },
      { key: '2026-11', label: 'Nov' },
      { key: '2026-12', label: 'Dec' },
    ];
    return months.map((m) => {
      const monthBookings = scopedBookings.filter((b) => b.bookingDate.startsWith(m.key));
      const revenueCr = monthBookings.reduce((s, b) => s + b.totalValue, 0) / 10000000;
      return {
        month: m.label,
        revenueCr: Number(revenueCr.toFixed(2)),
        bookings: monthBookings.length,
      };
    });
  }, [scopedBookings]);

  const leadsBySourceData = useMemo(() => {
    const map = new Map<string, number>();
    scopedLeads.forEach((l) => {
      map.set(l.source, (map.get(l.source) ?? 0) + 1);
    });
    return Array.from(map.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);
  }, [scopedLeads]);

  const funnelData = useMemo(() => {
    return FUNNEL_STAGES.map((stage) => ({
      stage: stage.label,
      count: scopedLeads.filter((l) => l.status === stage.key).length,
    }));
  }, [scopedLeads]);

  // Scoped Rep Performance (Manager sees managed team; RevOps sees aggregate org reps; Rep sees personal vs target)
  const repPerformanceData = useMemo(() => {
    const reps = isRevOps
      ? data.team.filter((t) => t.role === 'Sales Representative')
      : managedReps;

    return reps.map((rep) => {
      const repBookings = (isRevOps ? data.bookings : visibleBookings).filter(
        (b) => b.assignedRepId === rep.id && b.status !== 'Cancelled'
      );
      const repLeads = (isRevOps ? data.leads : visibleLeads).filter(
        (l) => l.assignedRepId === rep.id
      );
      const revenueCr = repBookings.reduce((s, b) => s + b.totalValue, 0) / 10000000;
      return {
        id: rep.id,
        name: rep.name.split(' ')[0],
        fullName: rep.name,
        region: rep.region,
        revenueCr: Number(revenueCr.toFixed(2)),
        rev: repBookings.reduce((s, b) => s + b.totalValue, 0),
        bookingsCount: repBookings.length,
        leadsCount: repLeads.length,
        conversion: repLeads.length > 0 ? (repBookings.length / repLeads.length) * 100 : 0,
      };
    });
  }, [isRevOps, data.team, data.bookings, data.leads, managedReps, visibleBookings, visibleLeads]);

  const inventoryData = useMemo(() => {
    return data.properties.map((p) => ({
      project: p.projectName.split(' ').slice(0, 2).join(' '),
      sold: p.soldUnits,
      available: p.availableUnits,
    }));
  }, [data.properties]);

  const recentLeads = scopedLeads.slice(0, 5);
  const upcomingVisits = scopedVisits
    .filter((v) => v.status === 'Scheduled' || v.status === 'Rescheduled')
    .sort((a, b) => a.visitDate.localeCompare(b.visitDate))
    .slice(0, 5);
  const recentBookings = scopedBookings
    .slice()
    .sort((a, b) => b.bookingDate.localeCompare(a.bookingDate))
    .slice(0, 5);

  const headingTitle = isRep
    ? `Personal Dashboard · ${activeUser.name}`
    : isManager
      ? `Manager Dashboard · ${activeUser.region}`
      : 'Revenue Operations Dashboard';

  const headingSubtitle = isRep
    ? 'Strictly scoped to your personally assigned leads, site visits, follow-ups, and bookings.'
    : isManager
      ? `Scoped to your directly managed team (${managedReps.length} advisors). Other managers' teams are isolated.`
      : `Organization-wide revenue & pipeline analytics (${formatINRCompact(collectedTotal)} collected · ${formatINRCompact(overdueTotal)} overdue). Customer PII is anonymized.`;

  const kpiCards = [
    { label: isRep ? 'My Leads' : isManager ? 'Team Leads' : 'Org Leads', value: totalLeads.toLocaleString('en-IN'), sub: 'Active pipeline' },
    { label: 'New Leads', value: newLeads.toLocaleString('en-IN'), sub: 'Awaiting contact' },
    { label: 'Qualified Leads', value: qualifiedLeads.toLocaleString('en-IN'), sub: 'Verified buyer intent' },
    { label: 'Site Visits', value: siteVisitsCount.toLocaleString('en-IN'), sub: 'Scheduled & completed' },
    { label: 'Total Bookings', value: totalBookings.toLocaleString('en-IN'), sub: 'Unit allotments' },
    { label: 'Booking Revenue', value: formatINRCompact(totalRevenue), sub: formatINR(totalRevenue) },
    { label: 'Conversion Rate', value: `${conversionRate}%`, sub: 'Leads to bookings' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">{headingTitle}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{headingSubtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isRep && (
            <>
              <button
                type="button"
                onClick={() => setActiveNav('my-leads')}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                My Leads
              </button>
              <button
                type="button"
                onClick={() => setActiveNav('my-activities')}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Follow-ups
              </button>
            </>
          )}
          {isManager && (
            <>
              <button
                type="button"
                onClick={() => setActiveNav('lead-assignment')}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                Lead Assignment
              </button>
              <button
                type="button"
                onClick={() => setActiveNav('booking-approvals')}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Booking Approvals
              </button>
            </>
          )}
          {isRevOps && (
            <>
              <button
                type="button"
                onClick={() => setActiveNav('org-crm-analytics')}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                CRM Analytics
              </button>
              <button
                type="button"
                onClick={() => setActiveNav('data-quality')}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Data Quality
              </button>
            </>
          )}
        </div>
      </div>

      {/* 7 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3.5">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between"
          >
            <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
            <div className="mt-2 text-xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {kpi.value}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 truncate">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Row 1 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Monthly Revenue Trend</h2>
              <p className="text-xs text-slate-500">Booking deal value in INR Crores (Jul – Dec 2026)</p>
            </div>
            <span className="text-xs font-mono text-slate-600">
              Total: {formatINRCompact(totalRevenue)}
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenueData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}Cr`}
                />
                <Tooltip
                  formatter={(value) => [`₹${Number(value ?? 0).toFixed(2)} Cr`, 'Booking Revenue']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="revenueCr" stroke="#1d4ed8" strokeWidth={2.5} fill="url(#revFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Leads Generated by Source</h2>
            <p className="text-xs text-slate-500">Channel contribution within your role scope</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={leadsBySourceData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis dataKey="source" type="category" width={100} tick={{ fontSize: 11, fill: '#334155' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val) => [`${val ?? 0} leads`, 'Count']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={18}>
                  {leadsBySourceData.map((_, idx) => (
                    <Cell key={idx} fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Lead Conversion Funnel</h2>
            <p className="text-xs text-slate-500">Stage distribution</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} margin={{ top: 6, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  formatter={(val) => [`${val ?? 0} prospects`, 'Stage Volume']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#0f172a" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              {isRep ? 'My Closed Revenue' : isManager ? 'Managed Team Revenue' : 'Org Sales by Rep'}
            </h2>
            <p className="text-xs text-slate-500">Confirmed deal value (₹ Cr)</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={repPerformanceData} margin={{ top: 6, right: 10, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}Cr`} />
                <Tooltip
                  formatter={(value, name) =>
                    name === 'revenueCr' ? [`₹${value ?? 0} Cr`, 'Revenue'] : [value ?? 0, String(name ?? '')]
                  }
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="revenueCr" fill="#2563eb" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Property Inventory Status</h2>
            <p className="text-xs text-slate-500">Sold vs. available units across projects</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inventoryData} margin={{ top: 6, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="project" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="sold" name="Sold Units" stackId="inv" fill="#0f766e" />
                <Bar dataKey="available" name="Available" stackId="inv" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operational Lists (PII masked for RevOps) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {isRevOps ? 'Anonymized Pipeline Snapshot' : isRep ? 'My Recent Leads' : 'Recent Team Leads'}
            </h2>
            <button
              type="button"
              onClick={() =>
                setActiveNav(
                  isRevOps
                    ? 'lead-conversion-analytics'
                    : isManager
                      ? 'team-leads'
                      : 'my-leads'
                )
              }
              className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {recentLeads.map((l) =>
              isRevOps ? (
                <div key={l.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-medium text-slate-900">
                      {maskCustomerLabel(l.id)}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {l.interestedPropertyName} · {formatINRCompact(l.budget)} · {l.source}
                    </div>
                  </div>
                  <StatusTag status={l.status} />
                </div>
              ) : (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLeadId(l.id)}
                  className="w-full py-2.5 text-left hover:bg-slate-50/70 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 truncate">
                      {l.customerName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {l.interestedPropertyName} · {formatINRCompact(l.budget)}
                    </div>
                  </div>
                  <StatusTag status={l.status} />
                </button>
              )
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {isRevOps ? 'Scheduled Site Visit Volume' : 'Upcoming Site Visits'}
            </h2>
            {!isRevOps && (
              <button
                type="button"
                onClick={() => setActiveNav(isManager ? 'team-site-visits' : 'my-site-visits')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
              >
                <span>Schedule</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {upcomingVisits.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No upcoming site visits.</p>
            ) : (
              upcomingVisits.map((v) => (
                <div key={v.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 truncate">
                      {isRevOps ? `${v.id} (${maskCustomerLabel(v.leadId)})` : v.customerName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                      <CalendarClock className="h-3 w-3 text-slate-400 shrink-0" />
                      <span>
                        {formatDateIN(v.visitDate)} · {v.visitTime} · {v.propertyName}
                      </span>
                    </div>
                  </div>
                  <StatusTag status={v.status} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {isRevOps ? 'Recent Aggregate Bookings' : 'Recent Bookings'}
            </h2>
            <button
              type="button"
              onClick={() =>
                setActiveNav(
                  isRevOps
                    ? 'revenue-reports'
                    : isManager
                      ? 'booking-approvals'
                      : 'my-booking-requests'
                )
              }
              className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {recentBookings.map((b) => (
              <div key={b.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-900 truncate">
                    {isRevOps ? `${b.id} · ${maskCustomerLabel(b.leadId)}` : `${b.customerName} · ${b.unitNumber}`}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {b.propertyName} · {formatDateIN(b.bookingDate)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-semibold font-mono tabular-nums text-slate-900">
                    {formatINRCompact(b.totalValue)}
                  </div>
                  <div className="text-[10px] text-slate-500">{b.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Rep Leaderboard / Activities (RevOps sees Aggregate Rep Table only, no PII activities) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`${isRevOps ? 'lg:col-span-12' : 'lg:col-span-6'} bg-white border border-slate-200 rounded-xl p-5`}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {isRep
                ? 'My Performance Summary'
                : isManager
                  ? 'Directly Managed Team Performance'
                  : 'Aggregate Sales Performance'}
            </h2>
            {isManager && (
              <button
                type="button"
                onClick={() => setActiveNav('team-performance')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                Full team metrics
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500">
                  <th className="py-2 pr-3">Representative</th>
                  <th className="py-2 px-3 text-right">Leads</th>
                  <th className="py-2 px-3 text-right">Bookings</th>
                  <th className="py-2 px-3 text-right">Conv. Rate</th>
                  <th className="py-2 pl-3 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {repPerformanceData.map((rep) => (
                  <tr key={rep.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-slate-900">{rep.fullName}</div>
                      <div className="text-[11px] text-slate-500">{rep.region}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {rep.leadsCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {rep.bookingsCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-medium">
                      {rep.conversion.toFixed(1)}%
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatINRCompact(rep.rev)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {!isRevOps && (
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                {isRep ? 'My Recent Follow-ups' : 'Recent Team Activities'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveNav(isManager ? 'team-activities' : 'my-activities')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800"
              >
                View log
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {visibleActivities.slice(0, 5).map((act) => (
                <div key={act.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900">
                      {act.action} · <span className="text-blue-700">{act.entityName}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">{act.details}</div>
                  </div>
                  <div className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                    {act.actor.split(' ')[0]}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
