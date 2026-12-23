import React, { useState } from 'react';
import { Calendar, Mail, MapPin, Phone, ShieldAlert, UserCheck, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { canUpdateLead, canViewCustomerPII, canViewLead } from '../../services/rbac';
import { LeadStatus } from '../../types/crm';
import { formatDateIN, formatINR } from '../../utils/formatters';
import { StatusTag } from '../common/StatusTag';

const ALL_STATUSES: LeadStatus[] = [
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

export function LeadDetailDrawer() {
  const {
    data,
    userRole,
    activeUser,
    managedReps,
    selectedLeadId,
    setSelectedLeadId,
    updateLead,
    logLeadActivity,
    addSiteVisit,
    setActiveNav,
  } = useCrm();

  const [channel, setChannel] = useState<'Call' | 'WhatsApp / SMS' | 'Email' | 'Follow-up'>('Call');
  const [noteText, setNoteText] = useState('');
  const [visitDate, setVisitDate] = useState('2026-12-26');
  const [visitTime, setVisitTime] = useState('11:00');
  const [showVisitForm, setShowVisitForm] = useState(false);

  const lead = data.leads.find((l) => l.id === selectedLeadId);
  if (!lead) return null;

  const allowedToView = canViewLead(userRole, activeUser.id, lead, data.team, data.accessControl);
  if (!allowedToView) {
    return (
      <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
        <div className="w-full max-w-md bg-white h-full shadow-xl border-l border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
                <ShieldAlert className="h-4 w-4" />
                <span>Access Restricted</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLeadId(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 text-xs text-slate-600">
              Your current role ({userRole}) does not have permission to view this individual customer record.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const canEdit = canUpdateLead(userRole, activeUser.id, lead, data.team);
  const canSeePII = canViewCustomerPII(userRole, data.accessControl);
  const relatedVisits = data.siteVisits.filter((v) => v.leadId === lead.id);
  const relatedBookings = data.bookings.filter((b) => b.leadId === lead.id);

  const handleSaveNotes = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim() || !canEdit) return;
    logLeadActivity(lead.id, channel, noteText.trim());
    setNoteText('');
  };

  const handleQuickVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    addSiteVisit({
      leadId: lead.id,
      customerName: lead.customerName,
      customerPhone: lead.phone,
      propertyId: lead.interestedPropertyId,
      propertyName: lead.interestedPropertyName,
      assignedRepId: lead.assignedRepId,
      assignedRepName: lead.assignedRepName,
      visitDate,
      visitTime,
      status: 'Scheduled',
      feedback: 'Scheduled from Lead Profile Drawer.',
    });
    setShowVisitForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <div className="w-full max-w-xl bg-white h-full shadow-xl border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono">{lead.id}</span>
              <span aria-hidden="true">·</span>
              <span>Created {formatDateIN(lead.createdAt)}</span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 truncate">
              {canSeePII ? lead.customerName : `Account ${lead.id}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSelectedLeadId(null)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close lead profile"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Status & Budget */}
          <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <div className="text-xs text-slate-500">Pipeline Stage</div>
              <div className="mt-1.5">
                {canEdit ? (
                  <select
                    value={lead.status}
                    onChange={(e) => updateLead(lead.id, { status: e.target.value as LeadStatus })}
                    className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-500"
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                ) : (
                  <StatusTag status={lead.status} />
                )}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Expected Budget</div>
              <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-slate-900">
                {formatINR(lead.budget)}
              </div>
            </div>
          </div>

          {/* Contact & Assignment */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-900">Customer &amp; Assignment</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="font-mono text-xs">
                  {canSeePII ? lead.phone : 'Restricted'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-700 min-w-0">
                <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="text-xs truncate">
                  {canSeePII ? lead.email : 'Restricted'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="text-xs">
                  {lead.city || 'India'} · Source: {lead.source}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <UserCheck className="h-4 w-4 text-slate-400 shrink-0" />
                {userRole === 'Sales Manager' ? (
                  <select
                    aria-label="Reassign lead within team"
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
                    className="px-2 py-1 text-xs bg-white border border-slate-300 rounded text-slate-900"
                  >
                    {managedReps.map((r) => (
                      <option key={r.id} value={r.id}>
                        Rep: {r.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs">Rep: {lead.assignedRepName}</span>
                )}
              </div>
            </div>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span>
                Interested Project:{' '}
                <strong className="text-slate-900">{lead.interestedPropertyName}</strong>
              </span>
              <span>
                Next Follow-up:{' '}
                <strong className="text-slate-900 font-mono">
                  {formatDateIN(lead.nextFollowUp)}
                </strong>
              </span>
            </div>
          </div>

          {/* Quick Actions (only for Rep / Manager) */}
          {canEdit && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowVisitForm((v) => !v)}
                className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
              >
                Schedule Site Visit
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedLeadId(null);
                  setActiveNav(
                    userRole === 'Sales Manager' ? 'booking-approvals' : 'my-booking-requests'
                  );
                }}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                {userRole === 'Sales Manager' ? 'Booking Approvals' : 'Request Booking'}
              </button>
            </div>
          )}

          {showVisitForm && canEdit && (
            <form
              onSubmit={handleQuickVisit}
              className="p-4 rounded-xl border border-blue-200 bg-blue-50/50 space-y-3"
            >
              <div className="text-xs font-semibold text-slate-900">Quick Site Visit Booking</div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-600 mb-1">Visit Date</label>
                  <input
                    type="date"
                    required
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-1">Time</label>
                  <input
                    type="time"
                    required
                    value={visitTime}
                    onChange={(e) => setVisitTime(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowVisitForm(false)}
                  className="px-3 py-1 text-xs text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  Confirm Visit
                </button>
              </div>
            </form>
          )}

          {/* Notes & Activity Log */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-900">Notes &amp; Interaction Log</h3>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-line">
              {lead.notes || 'No follow-up notes recorded yet.'}
            </div>
            {canEdit && (
              <form onSubmit={handleSaveNotes} className="flex flex-col sm:flex-row gap-2">
                <select
                  aria-label="Activity channel"
                  value={channel}
                  onChange={(e) =>
                    setChannel(e.target.value as 'Call' | 'WhatsApp / SMS' | 'Email' | 'Follow-up')
                  }
                  className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Call">Call</option>
                  <option value="WhatsApp / SMS">WhatsApp / SMS</option>
                  <option value="Email">Email</option>
                  <option value="Follow-up">Follow-up</option>
                </select>
                <input
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Log call, message, or follow-up summary..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                >
                  Log
                </button>
              </form>
            )}
          </div>

          {/* Site Visits History */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-900">
              Site Visits ({relatedVisits.length})
            </h3>
            {relatedVisits.length === 0 ? (
              <p className="text-xs text-slate-500">No site visits logged for this customer.</p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {relatedVisits.map((v) => (
                  <div key={v.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-slate-900 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          {formatDateIN(v.visitDate)} at {v.visitTime}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{v.feedback}</div>
                    </div>
                    <StatusTag status={v.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bookings History */}
          {relatedBookings.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-900">
                Bookings ({relatedBookings.length})
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {relatedBookings.map((b) => (
                  <div key={b.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-slate-900">
                        {b.id} · {b.unitNumber}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {formatINR(b.totalValue)} · {b.approvalStatus}
                      </div>
                    </div>
                    <StatusTag status={b.status} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
