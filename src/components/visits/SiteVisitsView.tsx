import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, List, Plus, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { SiteVisit, SiteVisitStatus } from '../../types/crm';
import { formatDateIN } from '../../utils/formatters';
import { StatusTag } from '../common/StatusTag';

const VISIT_STATUSES: SiteVisitStatus[] = ['Scheduled', 'Completed', 'Cancelled', 'Rescheduled'];

export function SiteVisitsView() {
  const {
    data,
    userRole,
    activeUser,
    visibleVisits,
    visibleLeads,
    addSiteVisit,
    updateSiteVisit,
  } = useCrm();

  const isRep = userRole === 'Sales Representative';
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(11);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVisit, setEditingVisit] = useState<SiteVisit | null>(null);

  const [formState, setFormState] = useState({
    leadId: visibleLeads[0]?.id ?? '',
    propertyId: visibleLeads[0]?.interestedPropertyId ?? data.properties[0]?.id ?? '',
    visitDate: '2026-12-26',
    visitTime: '11:00',
    status: 'Scheduled' as SiteVisitStatus,
    feedback: '',
  });

  const filteredVisits = useMemo(() => {
    return visibleVisits
      .filter((v) => (statusFilter === 'ALL' ? true : v.status === statusFilter))
      .sort((a, b) => a.visitDate.localeCompare(b.visitDate));
  }, [visibleVisits, statusFilter]);

  const openScheduleModal = (prefillDate?: string) => {
    setEditingVisit(null);
    const firstLead = visibleLeads[0];
    setFormState({
      leadId: firstLead?.id ?? '',
      propertyId: firstLead?.interestedPropertyId ?? data.properties[0]?.id ?? '',
      visitDate: prefillDate ?? '2026-12-26',
      visitTime: '11:00',
      status: 'Scheduled',
      feedback: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (visit: SiteVisit) => {
    setEditingVisit(visit);
    setFormState({
      leadId: visit.leadId,
      propertyId: visit.propertyId,
      visitDate: visit.visitDate,
      visitTime: visit.visitTime,
      status: visit.status,
      feedback: visit.feedback,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const lead = visibleLeads.find((l) => l.id === formState.leadId);
    if (!lead) return;
    const prop = data.properties.find((p) => p.id === formState.propertyId);

    const payload = {
      leadId: lead.id,
      customerName: lead.customerName,
      customerPhone: lead.phone,
      propertyId: prop?.id ?? lead.interestedPropertyId,
      propertyName: prop?.projectName ?? lead.interestedPropertyName,
      assignedRepId: lead.assignedRepId,
      assignedRepName: lead.assignedRepName,
      visitDate: formState.visitDate,
      visitTime: formState.visitTime,
      status: formState.status,
      feedback: formState.feedback.trim(),
    };

    if (editingVisit) {
      updateSiteVisit(editingVisit.id, payload);
    } else {
      addSiteVisit(payload);
    }
    setModalOpen(false);
  };

  const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayOffset = new Date(calYear, calMonth, 1).getDay();

  const shiftMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
    setSelectedDate(null);
  };

  const visitsByDate = useMemo(() => {
    const map = new Map<string, SiteVisit[]>();
    filteredVisits.forEach((v) => {
      const list = map.get(v.visitDate) ?? [];
      list.push(v);
      map.set(v.visitDate, list);
    });
    return map;
  }, [filteredVisits]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            {isRep ? 'My Site Visits' : 'Team Site Visits'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isRep
              ? `Site tours scheduled for ${activeUser.name}'s assigned leads.`
              : `Site tours across ${activeUser.name}'s directly managed team.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 ${
                viewMode === 'list' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 ${
                viewMode === 'calendar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              <span>Calendar</span>
            </button>
          </div>
          {visibleLeads.length > 0 && (
            <button
              type="button"
              onClick={() => openScheduleModal()}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Schedule Site Visit</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 w-fit">
        {['ALL', ...VISIT_STATUSES].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {st === 'ALL' ? 'All Visits' : st}
          </button>
        ))}
      </div>

      {viewMode === 'list' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 px-4">Visit ID</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Property Project</th>
                  <th className="py-3 px-4">Assigned Rep</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Feedback / Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredVisits.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      No permitted site visits match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredVisits.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {v.id}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{v.customerName}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {v.customerPhone}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-800 whitespace-nowrap">
                        {v.propertyName}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {v.assignedRepName}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-800 whitespace-nowrap">
                        {formatDateIN(v.visitDate)} · {v.visitTime}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          aria-label={`Visit status for ${v.customerName}`}
                          value={v.status}
                          onChange={(e) =>
                            updateSiteVisit(v.id, { status: e.target.value as SiteVisitStatus })
                          }
                          className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-500"
                        >
                          {VISIT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{v.feedback || '—'}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(v)}
                          className="px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded"
                        >
                          Edit Feedback
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900">{monthLabel}</h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500 pb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDayOffset }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-20 rounded-lg bg-slate-50/50" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const dateKey = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const dayVisits = visitsByDate.get(dateKey) ?? [];
                const isSelected = selectedDate === dateKey;
                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => setSelectedDate(dateKey)}
                    className={`h-20 rounded-lg border p-1.5 text-left flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/40'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <span className="text-xs font-mono font-medium text-slate-700">{day}</span>
                    <div className="space-y-0.5 overflow-hidden">
                      {dayVisits.slice(0, 2).map((dv) => (
                        <div
                          key={dv.id}
                          className="text-[10px] truncate px-1 py-0.5 rounded bg-blue-50 text-blue-800 font-medium"
                        >
                          {dv.visitTime} {dv.customerName.split(' ')[0]}
                        </div>
                      ))}
                      {dayVisits.length > 2 && (
                        <div className="text-[10px] text-slate-500">
                          +{dayVisits.length - 2} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                {selectedDate ? formatDateIN(selectedDate) : 'Select a date'}
              </h3>
              {selectedDate && visibleLeads.length > 0 && (
                <button
                  type="button"
                  onClick={() => openScheduleModal(selectedDate)}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  + Add on this day
                </button>
              )}
            </div>
            <div className="space-y-3 flex-1">
              {!selectedDate ? (
                <p className="text-xs text-slate-500">
                  Click any date on the calendar to inspect scheduled site visits.
                </p>
              ) : (visitsByDate.get(selectedDate) ?? []).length === 0 ? (
                <p className="text-xs text-slate-500">No site visits scheduled for this date.</p>
              ) : (
                (visitsByDate.get(selectedDate) ?? []).map((v) => (
                  <div key={v.id} className="p-3 rounded-lg border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-900">{v.customerName}</span>
                      <StatusTag status={v.status} />
                    </div>
                    <div className="text-xs text-slate-600">{v.propertyName}</div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {v.visitTime} · Rep: {v.assignedRepName}
                    </div>
                    {v.feedback && <p className="text-[11px] text-slate-500">{v.feedback}</p>}
                    <button
                      type="button"
                      onClick={() => openEditModal(v)}
                      className="text-[11px] font-medium text-blue-700 hover:underline"
                    >
                      Update Status / Feedback
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Schedule / Edit Visit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {editingVisit ? `Update Visit · ${editingVisit.id}` : 'Schedule Site Visit'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Customer (Permitted Leads Only)
                </label>
                <select
                  value={formState.leadId}
                  onChange={(e) => {
                    const lead = visibleLeads.find((l) => l.id === e.target.value);
                    setFormState({
                      ...formState,
                      leadId: e.target.value,
                      propertyId: lead?.interestedPropertyId ?? formState.propertyId,
                    });
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {visibleLeads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.customerName} ({l.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Property</label>
                <select
                  value={formState.propertyId}
                  onChange={(e) => setFormState({ ...formState, propertyId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {data.properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Visit Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formState.visitDate}
                    onChange={(e) => setFormState({ ...formState, visitDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Visit Time
                  </label>
                  <input
                    type="time"
                    required
                    value={formState.visitTime}
                    onChange={(e) => setFormState({ ...formState, visitTime: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Visit Status
                </label>
                <select
                  value={formState.status}
                  onChange={(e) =>
                    setFormState({ ...formState, status: e.target.value as SiteVisitStatus })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {VISIT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Visit Feedback / Notes
                </label>
                <textarea
                  rows={3}
                  value={formState.feedback}
                  onChange={(e) => setFormState({ ...formState, feedback: e.target.value })}
                  placeholder="Buyer impression, preferred tower/plot, follow-up action..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="pt-2 flex justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  {editingVisit ? 'Save Update' : 'Confirm Visit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
