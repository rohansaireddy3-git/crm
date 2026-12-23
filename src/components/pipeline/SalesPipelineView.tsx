import React, { useMemo, useState } from 'react';
import { Calendar, GripVertical, Search, User } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { LeadStatus } from '../../types/crm';
import { formatDateIN, formatINRCompact, getTodayISO } from '../../utils/formatters';

const PIPELINE_STAGES: { status: LeadStatus; label: string; headerTone: string }[] = [
  { status: 'NEW', label: 'New', headerTone: 'border-t-blue-600' },
  { status: 'CONTACTED', label: 'Contacted', headerTone: 'border-t-slate-500' },
  { status: 'QUALIFIED', label: 'Qualified', headerTone: 'border-t-indigo-600' },
  { status: 'SITE_VISIT', label: 'Site Visit', headerTone: 'border-t-amber-600' },
  { status: 'INTERESTED', label: 'Interested', headerTone: 'border-t-sky-600' },
  { status: 'NEGOTIATION', label: 'Negotiation', headerTone: 'border-t-orange-600' },
  { status: 'BOOKED', label: 'Booked', headerTone: 'border-t-emerald-600' },
  { status: 'LOST', label: 'Lost', headerTone: 'border-t-red-600' },
];

export function SalesPipelineView() {
  const {
    activeUser,
    visibleLeads,
    managedReps,
    updateLead,
    setSelectedLeadId,
    setActiveNav,
  } = useCrm();

  const [repFilter, setRepFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStatus | null>(null);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleLeads.filter((l) => {
      if (repFilter !== 'ALL' && l.assignedRepId !== repFilter) return false;
      if (q) {
        return (
          l.customerName.toLowerCase().includes(q) ||
          l.interestedPropertyName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [visibleLeads, repFilter, search]);

  const handleDrop = (stage: LeadStatus) => {
    if (draggedLeadId) {
      updateLead(draggedLeadId, {
        status: stage,
        lastContacted: getTodayISO(),
      });
    }
    setDraggedLeadId(null);
    setDragOverStage(null);
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Team Sales Pipeline
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Scoped strictly to {activeUser.name}&apos;s managed team ({managedReps.length} advisors).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter team deals..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
          <select
            aria-label="Filter pipeline by managed representative"
            value={repFilter}
            onChange={(e) => setRepFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Managed Reps</option>
            {managedReps.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setActiveNav('team-leads')}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
          >
            Manage Team Leads
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="overflow-x-auto pb-4">
        <div className="inline-flex gap-4 min-w-full">
          {PIPELINE_STAGES.map((stage) => {
            const stageLeads = filteredLeads.filter((l) => l.status === stage.status);
            const stageTotal = stageLeads.reduce((s, l) => s + l.budget, 0);
            const isOver = dragOverStage === stage.status;

            return (
              <div
                key={stage.status}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage.status);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={() => handleDrop(stage.status)}
                className={`w-72 shrink-0 rounded-xl border bg-slate-100/80 border-t-2 ${stage.headerTone} flex flex-col max-h-[calc(100vh-220px)] transition-colors ${
                  isOver ? 'border-blue-400 bg-blue-50/40' : 'border-slate-200'
                }`}
              >
                <div className="px-3.5 py-3 border-b border-slate-200/80 bg-white rounded-t-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">{stage.label}</span>
                    <span className="text-xs font-mono tabular-nums text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                      {stageLeads.length}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                    {formatINRCompact(stageTotal)} pipeline
                  </div>
                </div>

                <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                  {stageLeads.length === 0 ? (
                    <div className="py-8 text-center text-[11px] text-slate-400 border border-dashed border-slate-300 rounded-lg">
                      Drop lead card here
                    </div>
                  ) : (
                    stageLeads.map((lead) => (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={() => setDraggedLeadId(lead.id)}
                        onDragEnd={() => {
                          setDraggedLeadId(null);
                          setDragOverStage(null);
                        }}
                        className={`bg-white border border-slate-200 rounded-lg p-3 shadow-xs cursor-grab active:cursor-grabbing hover:border-blue-300 transition-colors ${
                          draggedLeadId === lead.id ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className="text-xs font-semibold text-slate-900 hover:text-blue-700 text-left truncate"
                          >
                            {lead.customerName}
                          </button>
                          <GripVertical className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                        </div>

                        <div className="mt-1 text-[11px] text-slate-600 truncate">
                          {lead.interestedPropertyName}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-xs font-semibold font-mono tabular-nums text-slate-900">
                            {formatINRCompact(lead.budget)}
                          </span>
                          <span className="text-[11px] text-slate-500">{lead.source}</span>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 truncate">
                              <User className="h-3 w-3 text-slate-400 shrink-0" />
                              <span className="truncate">{lead.assignedRepName}</span>
                            </span>
                            <span className="font-mono text-[10px]">
                              {formatDateIN(lead.lastContacted)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-slate-400 shrink-0" />
                              <span>Follow-up: {formatDateIN(lead.nextFollowUp)}</span>
                            </span>
                          </div>
                        </div>

                        <div className="mt-2">
                          <select
                            aria-label={`Move ${lead.customerName} stage`}
                            value={lead.status}
                            onChange={(e) =>
                              updateLead(lead.id, {
                                status: e.target.value as LeadStatus,
                                lastContacted: getTodayISO(),
                              })
                            }
                            className="w-full px-2 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded text-slate-700 focus:outline-none focus:border-blue-500"
                          >
                            {PIPELINE_STAGES.map((s) => (
                              <option key={s.status} value={s.status}>
                                Stage: {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
