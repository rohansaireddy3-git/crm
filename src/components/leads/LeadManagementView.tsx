import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Edit2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { Lead, LeadSource, LeadStatus } from '../../types/crm';
import { downloadCSV, formatDateIN, formatINR, getTodayISO } from '../../utils/formatters';
import { ConfirmModal, StatusTag } from '../common/StatusTag';

const LEAD_STATUSES: LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'SITE_VISIT',
  'INTERESTED',
  'NEGOTIATION',
  'BOOKED',
  'LOST',
  'NURTURE',
];

const LEAD_SOURCES: LeadSource[] = [
  'MagicBricks',
  '99acres',
  'Housing.com',
  'Google Ads',
  'Meta Ads',
  'Channel Partner',
  'Walk-in',
  'Referral',
];

type SortField = 'customerName' | 'budget' | 'status' | 'lastContacted' | 'nextFollowUp';

export function LeadManagementView({ assignmentMode = false }: { assignmentMode?: boolean }) {
  const {
    data,
    userRole,
    activeUser,
    visibleLeads,
    managedReps,
    addLead,
    updateLead,
    deleteLead,
    setSelectedLeadId,
  } = useCrm();

  const isManager = userRole === 'Sales Manager';
  const isRep = userRole === 'Sales Representative';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [budgetFilter, setBudgetFilter] = useState<string>('ALL');
  const [repFilter, setRepFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<SortField>('nextFollowUp');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);

  const [formState, setFormState] = useState({
    customerName: '',
    phone: '',
    email: '',
    interestedPropertyId: data.properties[0]?.id ?? '',
    budget: '8500000',
    source: 'MagicBricks' as LeadSource,
    assignedRepId: activeUser.id,
    status: 'NEW' as LeadStatus,
    lastContacted: getTodayISO(),
    nextFollowUp: '2026-12-26',
    city: 'Bengaluru',
    notes: '',
  });
  const [formError, setFormError] = useState('');

  const openAddModal = () => {
    setEditingLead(null);
    setFormState({
      customerName: '',
      phone: '+91 ',
      email: '',
      interestedPropertyId: data.properties[0]?.id ?? '',
      budget: '8500000',
      source: 'MagicBricks',
      assignedRepId: isRep ? activeUser.id : (managedReps[0]?.id ?? activeUser.id),
      status: 'NEW',
      lastContacted: getTodayISO(),
      nextFollowUp: '2026-12-26',
      city: 'Bengaluru',
      notes: '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (lead: Lead) => {
    setEditingLead(lead);
    setFormState({
      customerName: lead.customerName,
      phone: lead.phone,
      email: lead.email,
      interestedPropertyId: lead.interestedPropertyId,
      budget: String(lead.budget),
      source: lead.source,
      assignedRepId: lead.assignedRepId,
      status: lead.status,
      lastContacted: lead.lastContacted,
      nextFollowUp: lead.nextFollowUp,
      city: lead.city,
      notes: lead.notes,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.customerName.trim() || !formState.phone.trim()) {
      setFormError('Customer name and phone number are required.');
      return;
    }
    const budgetNum = Number(formState.budget);
    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      setFormError('Please enter a valid budget amount in INR.');
      return;
    }
    const prop = data.properties.find((p) => p.id === formState.interestedPropertyId);
    const targetRepId = isRep ? activeUser.id : formState.assignedRepId;
    const rep = data.team.find((t) => t.id === targetRepId) ?? activeUser;

    const payload = {
      customerName: formState.customerName.trim(),
      phone: formState.phone.trim(),
      email: formState.email.trim() || 'prospect@example.in',
      interestedPropertyId: prop?.id ?? '',
      interestedPropertyName: prop?.projectName ?? 'General Inquiry',
      budget: budgetNum,
      source: formState.source,
      assignedRepId: rep.id,
      assignedRepName: rep.name,
      status: formState.status,
      lastContacted: formState.lastContacted,
      nextFollowUp: formState.nextFollowUp,
      city: formState.city.trim() || 'India',
      notes: formState.notes.trim(),
    };

    if (editingLead) {
      updateLead(editingLead.id, payload);
    } else {
      addLead(payload);
    }
    setModalOpen(false);
  };

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleLeads
      .filter((l) => {
        if (q) {
          const match =
            l.customerName.toLowerCase().includes(q) ||
            l.id.toLowerCase().includes(q) ||
            l.phone.toLowerCase().includes(q) ||
            l.email.toLowerCase().includes(q) ||
            l.interestedPropertyName.toLowerCase().includes(q);
          if (!match) return false;
        }
        if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
        if (sourceFilter !== 'ALL' && l.source !== sourceFilter) return false;
        if (isManager && repFilter !== 'ALL' && l.assignedRepId !== repFilter) return false;
        if (budgetFilter === 'LOW' && l.budget >= 7500000) return false;
        if (budgetFilter === 'MID' && (l.budget < 7500000 || l.budget > 15000000)) return false;
        if (budgetFilter === 'HIGH' && l.budget <= 15000000) return false;
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'budget') {
          cmp = a.budget - b.budget;
        } else {
          cmp = String(a[sortField]).localeCompare(String(b[sortField]));
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [
    visibleLeads,
    search,
    statusFilter,
    sourceFilter,
    budgetFilter,
    repFilter,
    isManager,
    sortField,
    sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedLeads = filteredLeads.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const handleExportCSV = () => {
    if (!isManager) return;
    const headers = [
      'Lead ID',
      'Customer Name',
      'Phone',
      'Email',
      'Interested Property',
      'Budget (INR)',
      'Lead Source',
      'Assigned Rep',
      'Status',
      'Last Contacted',
      'Next Follow-up',
    ];
    const rows = filteredLeads.map((l) => [
      l.id,
      l.customerName,
      l.phone,
      l.email,
      l.interestedPropertyName,
      l.budget,
      l.source,
      l.assignedRepName,
      l.status,
      l.lastContacted,
      l.nextFollowUp,
    ]);
    downloadCSV('team_leads_export.csv', headers, rows);
  };

  const pageTitle = assignmentMode
    ? 'Lead Assignment'
    : isRep
      ? 'My Leads'
      : 'Team Leads';

  const pageSubtitle = assignmentMode
    ? `Allocate and reassign leads strictly among your ${managedReps.length} directly managed sales representatives.`
    : isRep
      ? `Showing ${filteredLeads.length} leads assigned exclusively to ${activeUser.name}.`
      : `Showing ${filteredLeads.length} leads across your directly managed team (${activeUser.region}).`;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">{pageTitle}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{pageSubtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isManager && !assignmentMode && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Team CSV</span>
            </button>
          )}
          {!assignmentMode && (
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isRep ? 'Add My Lead' : 'Add Team Lead'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, phone, ID..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
          />
        </div>

        <select
          aria-label="Filter by lead status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500"
        >
          <option value="ALL">All Statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by lead source"
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500"
        >
          <option value="ALL">All Sources</option>
          {LEAD_SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by budget"
          value={budgetFilter}
          onChange={(e) => {
            setBudgetFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500"
        >
          <option value="ALL">All Budgets</option>
          <option value="LOW">Below ₹75 Lakhs</option>
          <option value="MID">₹75 Lakhs – ₹1.5 Cr</option>
          <option value="HIGH">Above ₹1.5 Cr</option>
        </select>

        {isManager ? (
          <select
            aria-label="Filter by managed representative"
            value={repFilter}
            onChange={(e) => {
              setRepFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Managed Reps ({managedReps.length})</option>
            {managedReps.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        ) : (
          <div className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-600 flex items-center">
            Owner: <strong className="ml-1 text-slate-900">{activeUser.name}</strong>
          </div>
        )}
      </div>

      {/* CRM Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">Lead ID</th>
                <th className="py-3 px-4 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('customerName')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Customer Name</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 px-4 whitespace-nowrap">Phone Number</th>
                <th className="py-3 px-4 whitespace-nowrap">Email</th>
                <th className="py-3 px-4 whitespace-nowrap">Interested Property</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('budget')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Budget</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 px-4 whitespace-nowrap">Lead Source</th>
                <th className="py-3 px-4 whitespace-nowrap">
                  {assignmentMode ? 'Reassign Within Team' : 'Assigned Rep'}
                </th>
                <th className="py-3 px-4 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Status</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 px-4 whitespace-nowrap">Last Contacted</th>
                <th className="py-3 px-4 whitespace-nowrap">Next Follow-up</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedLeads.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-500">
                    No permitted leads match your current filters.
                  </td>
                </tr>
              ) : (
                paginatedLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {lead.id}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedLeadId(lead.id)}
                        className="font-semibold text-blue-700 hover:underline text-left"
                      >
                        {lead.customerName}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                      {lead.phone}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-[170px] truncate">
                      {lead.email}
                    </td>
                    <td className="py-3 px-4 text-slate-800 whitespace-nowrap">
                      {lead.interestedPropertyName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      {formatINR(lead.budget)}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{lead.source}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {isManager && assignmentMode ? (
                        <select
                          aria-label={`Assign ${lead.customerName}`}
                          value={lead.assignedRepId}
                          onChange={(e) => {
                            const rep = managedReps.find((r) => r.id === e.target.value);
                            if (rep) {
                              updateLead(lead.id, {
                                assignedRepId: rep.id,
                                assignedRepName: rep.name,
                              });
                            }
                          }}
                          className="px-2 py-1 text-xs bg-white border border-blue-300 rounded-md text-slate-900 focus:outline-none"
                        >
                          {managedReps.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-slate-700">{lead.assignedRepName}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusTag status={lead.status} />
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {formatDateIN(lead.lastContacted)}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                      {formatDateIN(lead.nextFollowUp)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(lead)}
                          className="p-1.5 rounded text-slate-500 hover:text-blue-700 hover:bg-blue-50"
                          title="Edit lead"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        {isManager && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(lead)}
                            className="p-1.5 rounded text-slate-500 hover:text-red-700 hover:bg-red-50"
                            title="Remove lead"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span>
              Showing{' '}
              <strong className="font-mono text-slate-900">
                {filteredLeads.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filteredLeads.length)}
              </strong>{' '}
              of <strong className="font-mono text-slate-900">{filteredLeads.length}</strong> leads
            </span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="ml-2 px-2 py-1 bg-white border border-slate-200 rounded text-xs"
            >
              <option value={8}>8 / page</option>
              <option value={15}>15 / page</option>
              <option value={25}>25 / page</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium disabled:opacity-40 hover:bg-slate-50"
            >
              Previous
            </button>
            <span className="font-mono">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-medium disabled:opacity-40 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Lead Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {editingLead ? `Edit Lead · ${editingLead.id}` : 'Add New Lead'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveLead} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.customerName}
                    onChange={(e) => setFormState({ ...formState, customerName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.phone}
                    onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={formState.email}
                    onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={formState.city}
                    onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Interested Property
                  </label>
                  <select
                    value={formState.interestedPropertyId}
                    onChange={(e) =>
                      setFormState({ ...formState, interestedPropertyId: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                  >
                    {data.properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.projectName} ({p.type})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Budget (INR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={100000}
                    step={50000}
                    value={formState.budget}
                    onChange={(e) => setFormState({ ...formState, budget: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Lead Source</label>
                  <select
                    value={formState.source}
                    onChange={(e) =>
                      setFormState({ ...formState, source: e.target.value as LeadSource })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                  >
                    {LEAD_SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Assigned Sales Representative
                  </label>
                  {isManager ? (
                    <select
                      value={formState.assignedRepId}
                      onChange={(e) =>
                        setFormState({ ...formState, assignedRepId: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                    >
                      {managedReps.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.region})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      disabled
                      value={`${activeUser.name} (Self-assigned)`}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-100 text-slate-600"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Lead Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState({ ...formState, status: e.target.value as LeadStatus })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                  >
                    {LEAD_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Next Follow-up Date
                  </label>
                  <input
                    type="date"
                    value={formState.nextFollowUp}
                    onChange={(e) => setFormState({ ...formState, nextFollowUp: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={formState.notes}
                  onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                  placeholder="Buyer requirements, preferred floor/facing, loan status..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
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
                  {editingLead ? 'Save Changes' : 'Create Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Archive Lead"
        message={`Remove ${deleteTarget?.customerName} (${deleteTarget?.id}) from your managed team pipeline?`}
        confirmLabel="Remove Lead"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteLead(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
