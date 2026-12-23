import React, { useMemo, useState } from 'react';
import { Calendar, MessageSquare, Phone, Plus } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { formatDateIN, getTodayISO } from '../../utils/formatters';
import { StatusTag } from '../common/StatusTag';

export function ActivitiesView() {
  const {
    userRole,
    activeUser,
    visibleLeads,
    visibleActivities,
    logLeadActivity,
    setSelectedLeadId,
  } = useCrm();

  const isRep = userRole === 'Sales Representative';
  const today = getTodayISO();

  const [leadId, setLeadId] = useState(visibleLeads[0]?.id ?? '');
  const [channel, setChannel] = useState<'Call' | 'WhatsApp / SMS' | 'Email' | 'Follow-up'>('Call');
  const [summary, setSummary] = useState('');
  const [nextFollowUp, setNextFollowUp] = useState('2026-12-26');

  const dueFollowUps = useMemo(() => {
    return visibleLeads
      .filter((l) => l.status !== 'BOOKED' && l.status !== 'LOST')
      .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
  }, [visibleLeads]);

  const handleLog = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = leadId || visibleLeads[0]?.id;
    if (!targetId || !summary.trim()) return;
    logLeadActivity(targetId, channel, summary.trim(), nextFollowUp);
    setSummary('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
          {isRep ? 'My Activities & Follow-ups' : 'Team Activities & Follow-ups'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isRep
            ? `Log calls, messages, and follow-up tasks for ${activeUser.name}'s assigned leads.`
            : `Monitor calls, messages, and follow-up adherence across ${activeUser.name}'s directly managed team.`}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Log Interaction Form + Follow-up Queue */}
        <div className="lg:col-span-5 space-y-5">
          {visibleLeads.length > 0 && (
            <form
              onSubmit={handleLog}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Plus className="h-4 w-4 text-blue-700" />
                <span>Log Call, Message, or Follow-up</span>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Customer Lead
                </label>
                <select
                  value={leadId || visibleLeads[0]?.id || ''}
                  onChange={(e) => setLeadId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {visibleLeads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.customerName} ({l.interestedPropertyName})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Channel</label>
                  <select
                    value={channel}
                    onChange={(e) =>
                      setChannel(
                        e.target.value as 'Call' | 'WhatsApp / SMS' | 'Email' | 'Follow-up'
                      )
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Call">Call</option>
                    <option value="WhatsApp / SMS">WhatsApp / SMS</option>
                    <option value="Email">Email</option>
                    <option value="Follow-up">Follow-up</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Next Follow-up
                  </label>
                  <input
                    type="date"
                    value={nextFollowUp}
                    onChange={(e) => setNextFollowUp(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interaction Summary *
                </label>
                <textarea
                  rows={2}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Discussed pricing sheet, shared RERA link, scheduled call..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                Save Activity
              </button>
            </form>
          )}

          {/* Upcoming Follow-up Schedule */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Follow-up Schedule ({dueFollowUps.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {dueFollowUps.slice(0, 6).map((l) => {
                const isDue = l.nextFollowUp <= today;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setSelectedLeadId(l.id)}
                    className="w-full py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {l.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {l.interestedPropertyName} · Rep: {l.assignedRepName}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`text-[11px] font-mono ${
                          isDue ? 'text-red-700 font-semibold' : 'text-slate-600'
                        }`}
                      >
                        {formatDateIN(l.nextFollowUp)}
                      </div>
                      <StatusTag status={l.status} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Scoped Activity Feed */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Logged Calls, Messages &amp; Updates ({visibleActivities.length})
            </h2>
          </div>
          {visibleActivities.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No activities logged in this scope yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {visibleActivities.map((act) => (
                <div key={act.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                      {act.channel === 'Call' ? (
                        <Phone className="h-3.5 w-3.5" />
                      ) : act.channel === 'WhatsApp / SMS' ? (
                        <MessageSquare className="h-3.5 w-3.5" />
                      ) : (
                        <Calendar className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900">
                        {act.action} · <span className="text-blue-700">{act.entityName}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{act.details}</p>
                      <div className="text-[11px] text-slate-400 mt-1">
                        By {act.actor} · {act.channel ?? 'Update'}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0">
                    {act.timestamp.slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
