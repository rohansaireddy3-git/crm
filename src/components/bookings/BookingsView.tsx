import React, { useMemo, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { Booking, BookingStatus } from '../../types/crm';
import { formatDateIN, formatINR, formatINRCompact, getTodayISO } from '../../utils/formatters';
import { StatusTag } from '../common/StatusTag';

const BOOKING_STATUSES: BookingStatus[] = [
  'Token Paid',
  'Agreement Signed',
  'Registered',
  'Cancelled',
];

export function BookingsView() {
  const {
    data,
    userRole,
    activeUser,
    visibleBookings,
    visibleLeads,
    addBooking,
    updateBooking,
    reviewBookingException,
  } = useCrm();

  const isRep = userRole === 'Sales Representative';
  const isManager = userRole === 'Sales Manager';

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [formState, setFormState] = useState({
    leadId: visibleLeads[0]?.id ?? '',
    propertyId: visibleLeads[0]?.interestedPropertyId ?? data.properties[0]?.id ?? '',
    unitNumber: '',
    bookingDate: getTodayISO(),
    totalValue: '9500000',
    bookingAmount: '1000000',
    status: 'Token Paid' as BookingStatus,
    paymentPlan: 'Construction Linked Plan (CLP)',
    exceptionReason: '',
  });

  const activeBookings = visibleBookings.filter((b) => b.status !== 'Cancelled');
  const totalDealValue = activeBookings.reduce((s, b) => s + b.totalValue, 0);
  const totalTokenCollected = activeBookings.reduce((s, b) => s + b.bookingAmount, 0);
  const pendingExceptionsCount = visibleBookings.filter(
    (b) => b.approvalStatus === 'Exception Pending'
  ).length;

  const filteredBookings = useMemo(() => {
    return visibleBookings
      .filter((b) => {
        if (statusFilter === 'EXCEPTION_PENDING') return b.approvalStatus === 'Exception Pending';
        if (statusFilter === 'ALL') return true;
        return b.status === statusFilter;
      })
      .sort((a, b) => b.bookingDate.localeCompare(a.bookingDate));
  }, [visibleBookings, statusFilter]);

  const openCreateModal = () => {
    const candidateLead =
      visibleLeads.find((l) => l.status !== 'BOOKED' && l.status !== 'LOST') ?? visibleLeads[0];
    setFormState({
      leadId: candidateLead?.id ?? '',
      propertyId: candidateLead?.interestedPropertyId ?? data.properties[0]?.id ?? '',
      unitNumber: 'Tower A - 1104',
      bookingDate: getTodayISO(),
      totalValue: String(candidateLead?.budget ?? 9500000),
      bookingAmount: String(Math.round((candidateLead?.budget ?? 9500000) * 0.1)),
      status: 'Token Paid',
      paymentPlan: 'Construction Linked Plan (CLP)',
      exceptionReason: '',
    });
    setModalOpen(true);
  };

  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const lead = visibleLeads.find((l) => l.id === formState.leadId);
    if (!lead) return;
    const prop = data.properties.find((p) => p.id === formState.propertyId);
    const totalVal = Math.max(100000, Number(formState.totalValue) || 1000000);
    const tokenVal = Math.min(totalVal, Math.max(50000, Number(formState.bookingAmount) || 500000));
    const hasException = formState.exceptionReason.trim().length > 0;

    addBooking({
      leadId: lead.id,
      customerName: lead.customerName,
      customerPhone: lead.phone,
      propertyId: prop?.id ?? lead.interestedPropertyId,
      propertyName: prop?.projectName ?? lead.interestedPropertyName,
      unitNumber: formState.unitNumber.trim() || 'Unit 101',
      bookingDate: formState.bookingDate,
      totalValue: totalVal,
      bookingAmount: tokenVal,
      assignedRepId: lead.assignedRepId,
      assignedRepName: lead.assignedRepName,
      status: formState.status,
      paymentPlan: formState.paymentPlan,
      approvalStatus: hasException ? 'Exception Pending' : 'Standard',
      exceptionReason: hasException ? formState.exceptionReason.trim() : undefined,
    });
    setModalOpen(false);
  };

  const selectedBookingPayments = selectedBooking
    ? data.payments.filter((p) => p.bookingId === selectedBooking.id)
    : [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            {isRep ? 'My Booking Requests' : 'Booking Approvals & Team Deals'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isRep
              ? `Submit booking requests for ${activeUser.name}'s assigned customers. Exceptions require Sales Manager approval.`
              : `Review and approve booking exceptions for ${activeUser.name}'s directly managed team.`}
          </p>
        </div>
        {visibleLeads.length > 0 && (
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isRep ? 'New Booking Request' : 'New Team Booking'}</span>
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">
            {isRep ? 'My Bookings' : 'Team Bookings'}
          </div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {activeBookings.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Active unit allotments</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Deal Value</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {formatINRCompact(totalDealValue)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">{formatINR(totalDealValue)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Booking Advances</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-emerald-700">
            {formatINRCompact(totalTokenCollected)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Token amounts collected</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Exceptions Pending</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-amber-700">
            {pendingExceptionsCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Awaiting manager review</div>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 w-fit">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          All Bookings
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('EXCEPTION_PENDING')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            statusFilter === 'EXCEPTION_PENDING'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600'
          }`}
        >
          Exceptions Pending ({pendingExceptionsCount})
        </button>
        {BOOKING_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Bookings Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Property</th>
                <th className="py-3 px-4">Unit</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Total Value</th>
                <th className="py-3 px-4">Sales Rep</th>
                <th className="py-3 px-4">Approval Status</th>
                <th className="py-3 px-4">Deal Status</th>
                {isManager && <th className="py-3 px-4 text-right">Approval Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={isManager ? 10 : 9} className="py-12 text-center text-slate-500">
                    No bookings found in this view.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => (
                  <tr
                    key={b.id}
                    onClick={() => setSelectedBooking(b)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-medium text-blue-700 whitespace-nowrap">
                      {b.id}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {b.customerName}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {b.propertyName}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                      {b.unitNumber}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {formatDateIN(b.bookingDate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatINR(b.totalValue)}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {b.assignedRepName}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 text-[11px] font-medium rounded border ${
                          b.approvalStatus === 'Exception Pending'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : b.approvalStatus === 'Exception Approved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : b.approvalStatus === 'Exception Rejected'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {b.approvalStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusTag status={b.status} />
                    </td>
                    {isManager && (
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {b.approvalStatus === 'Exception Pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => reviewBookingException(b.id, 'Approved')}
                              className="px-2.5 py-1 text-[11px] font-medium text-white bg-emerald-700 rounded hover:bg-emerald-800 inline-flex items-center gap-1"
                            >
                              <Check className="h-3 w-3" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => reviewBookingException(b.id, 'Rejected')}
                              className="px-2.5 py-1 text-[11px] font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {b.approvedBy ? `By ${b.approvedBy}` : '—'}
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Detail Drawer */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="w-full max-w-lg bg-white h-full shadow-xl border-l border-slate-200 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-slate-500">{selectedBooking.id}</div>
                <h2 className="text-base font-semibold text-slate-900">
                  {selectedBooking.customerName} · {selectedBooking.unitNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <div className="text-xs text-slate-500">Total Property Value</div>
                  <div className="mt-1 text-base font-semibold font-mono text-slate-900">
                    {formatINR(selectedBooking.totalValue)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Token / Booking Amount</div>
                  <div className="mt-1 text-base font-semibold font-mono text-emerald-700">
                    {formatINR(selectedBooking.bookingAmount)}
                  </div>
                </div>
              </div>

              {selectedBooking.exceptionReason && (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs space-y-1">
                  <div className="font-semibold text-amber-900">
                    Exception Request ({selectedBooking.approvalStatus})
                  </div>
                  <div className="text-amber-800">{selectedBooking.exceptionReason}</div>
                  {isManager && selectedBooking.approvalStatus === 'Exception Pending' && (
                    <div className="pt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          reviewBookingException(selectedBooking.id, 'Approved');
                          setSelectedBooking({
                            ...selectedBooking,
                            approvalStatus: 'Exception Approved',
                            approvedBy: activeUser.name,
                          });
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-md"
                      >
                        Approve Exception
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          reviewBookingException(selectedBooking.id, 'Rejected');
                          setSelectedBooking({
                            ...selectedBooking,
                            approvalStatus: 'Exception Rejected',
                            status: 'Cancelled',
                            approvedBy: activeUser.name,
                          });
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Project</span>
                  <span className="font-medium text-slate-900">{selectedBooking.propertyName}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Booking Date</span>
                  <span className="font-mono text-slate-900">
                    {formatDateIN(selectedBooking.bookingDate)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Payment Plan</span>
                  <span className="font-medium text-slate-900">{selectedBooking.paymentPlan}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Sales Representative</span>
                  <span className="font-medium text-slate-900">
                    {selectedBooking.assignedRepName}
                  </span>
                </div>
              </div>

              {isManager && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Update Booking Status
                  </label>
                  <select
                    value={selectedBooking.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as BookingStatus;
                      updateBooking(selectedBooking.id, { status: nextStatus });
                      setSelectedBooking({ ...selectedBooking, status: nextStatus });
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {BOOKING_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold text-slate-900 mb-2">
                  Linked Payment Milestones ({selectedBookingPayments.length})
                </h3>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {selectedBookingPayments.map((p) => (
                    <div key={p.id} className="p-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-slate-900">{p.milestone}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Due {formatDateIN(p.dueDate)} · Paid {formatINRCompact(p.paidAmount)} /{' '}
                          {formatINRCompact(p.totalAmount)}
                        </div>
                      </div>
                      <StatusTag status={p.status} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Booking Request Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {isRep ? 'Submit Booking Request' : 'Create Team Booking'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateBooking} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Customer (Permitted Leads Only)
                </label>
                <select
                  value={formState.leadId}
                  onChange={(e) => {
                    const l = visibleLeads.find((item) => item.id === e.target.value);
                    setFormState({
                      ...formState,
                      leadId: e.target.value,
                      propertyId: l?.interestedPropertyId ?? formState.propertyId,
                      totalValue: l ? String(l.budget) : formState.totalValue,
                    });
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {visibleLeads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.customerName} ({l.id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Property</label>
                  <select
                    value={formState.propertyId}
                    onChange={(e) => setFormState({ ...formState, propertyId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {data.properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.projectName} ({p.availableUnits} avail)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unit / Plot Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.unitNumber}
                    onChange={(e) => setFormState({ ...formState, unitNumber: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Total Deal Value (INR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={100000}
                    step={50000}
                    value={formState.totalValue}
                    onChange={(e) => setFormState({ ...formState, totalValue: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Booking Token (INR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={25000}
                    step={25000}
                    value={formState.bookingAmount}
                    onChange={(e) => setFormState({ ...formState, bookingAmount: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Payment Plan
                </label>
                <select
                  value={formState.paymentPlan}
                  onChange={(e) => setFormState({ ...formState, paymentPlan: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option>Construction Linked Plan (CLP)</option>
                  <option>20-40-40 Milestone Plan</option>
                  <option>Possession Linked (80:20)</option>
                  <option>Self-Funded Down Payment</option>
                  <option>Plot 30-70 Registration Plan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Exception Request Reason (optional — requires Sales Manager approval)
                </label>
                <input
                  type="text"
                  value={formState.exceptionReason}
                  onChange={(e) => setFormState({ ...formState, exceptionReason: e.target.value })}
                  placeholder="e.g. Floor-rise waiver or staggered booking token..."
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
                  {isRep ? 'Submit Booking Request' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
