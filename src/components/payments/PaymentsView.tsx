import React, { useMemo, useState } from 'react';
import { Download, IndianRupee, Lock, Plus, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { maskCustomerLabel } from '../../services/rbac';
import { PaymentRecord, PaymentStatus } from '../../types/crm';
import { downloadCSV, formatDateIN, formatINR, formatINRCompact } from '../../utils/formatters';
import { StatusTag } from '../common/StatusTag';

const PAYMENT_STATUSES: ('ALL' | PaymentStatus)[] = ['ALL', 'Paid', 'Partial', 'Pending', 'Overdue'];

export function PaymentsView() {
  const { data, recordPayment, addPaymentInstallment } = useCrm();
  const [statusFilter, setStatusFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const [activePayment, setActivePayment] = useState<PaymentRecord | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('RTGS');
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [newInst, setNewInst] = useState({
    bookingId: data.bookings[0]?.id ?? '',
    milestone: 'Floor Slab Demand',
    totalAmount: '1500000',
    dueDate: '2027-01-20',
  });

  const totalCollected = data.payments.reduce((s, p) => s + p.paidAmount, 0);
  const pendingTotal = data.payments
    .filter((p) => p.status === 'Pending' || p.status === 'Partial')
    .reduce((s, p) => s + p.outstandingAmount, 0);
  const overdueTotal = data.payments
    .filter((p) => p.status === 'Overdue')
    .reduce((s, p) => s + p.outstandingAmount, 0);
  const upcomingInstallmentsCount = data.payments.filter(
    (p) => p.status === 'Pending' || p.status === 'Partial'
  ).length;

  const filteredPayments = useMemo(() => {
    return data.payments
      .filter((p) => (statusFilter === 'ALL' ? true : p.status === statusFilter))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [data.payments, statusFilter]);

  const openRecordModal = (payment: PaymentRecord) => {
    setActivePayment(payment);
    setPayAmount(String(payment.outstandingAmount));
    setPayMode('RTGS');
  };

  const handleRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePayment) return;
    const amt = Math.max(1, Number(payAmount) || 0);
    recordPayment(activePayment.id, amt, payMode);
    setActivePayment(null);
  };

  const handleAddInstallment = (e: React.FormEvent) => {
    e.preventDefault();
    const booking = data.bookings.find((b) => b.id === newInst.bookingId);
    if (!booking) return;
    const amt = Math.max(10000, Number(newInst.totalAmount) || 500000);
    addPaymentInstallment({
      bookingId: booking.id,
      leadId: booking.leadId,
      customerName: booking.customerName,
      propertyName: booking.propertyName,
      unitNumber: booking.unitNumber,
      milestone: newInst.milestone.trim() || 'Installment Demand',
      totalAmount: amt,
      paidAmount: 0,
      outstandingAmount: amt,
      dueDate: newInst.dueDate,
      status: 'Pending',
    });
    setAddModalOpen(false);
  };

  // Strictly anonymized export (no customer names, phones, or emails)
  const handleExport = () => {
    downloadCSV(
      'estateflow_anonymized_payment_analytics.csv',
      [
        'Payment ID',
        'Anonymized Account',
        'Booking ID',
        'Property',
        'Milestone',
        'Total (INR)',
        'Paid (INR)',
        'Outstanding (INR)',
        'Due Date',
        'Status',
      ],
      filteredPayments.map((p) => [
        p.id,
        maskCustomerLabel(p.leadId),
        p.bookingId,
        p.propertyName,
        p.milestone,
        p.totalAmount,
        p.paidAmount,
        p.outstandingAmount,
        p.dueDate,
        p.status,
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Payment Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Organization-wide collections &amp; receivables with customer PII anonymized.
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Anonymized CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Demand</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Total Amount Collected</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-emerald-700">
            {formatINRCompact(totalCollected)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">{formatINR(totalCollected)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Pending Payments</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {formatINRCompact(pendingTotal)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">{formatINR(pendingTotal)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Overdue Payments</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-red-700">
            {formatINRCompact(overdueTotal)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {data.payments.filter((p) => p.status === 'Overdue').length} overdue accounts
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Upcoming Installments</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {upcomingInstallmentsCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Scheduled demand tranches</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 w-fit">
        {PAYMENT_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {st === 'ALL' ? 'All Records' : st}
          </button>
        ))}
      </div>

      {/* Anonymized Payment Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-3 px-4">Anonymized Account</th>
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-4">Milestone</th>
                <th className="py-3 px-4 text-right">Total Amount</th>
                <th className="py-3 px-4 text-right">Paid Amount</th>
                <th className="py-3 px-4 text-right">Outstanding</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredPayments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-mono font-semibold text-slate-900">
                      {maskCustomerLabel(p.leadId)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {p.propertyName} · {p.unitNumber}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                    {p.bookingId}
                  </td>
                  <td className="py-3 px-4 text-slate-700 max-w-[200px] truncate">
                    {p.milestone}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {formatINR(p.totalAmount)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                    {formatINR(p.paidAmount)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatINR(p.outstandingAmount)}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                    {formatDateIN(p.dueDate)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <StatusTag status={p.status} />
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {p.outstandingAmount > 0 ? (
                      <button
                        type="button"
                        onClick={() => openRecordModal(p)}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1"
                      >
                        <IndianRupee className="h-3 w-3" />
                        <span>Record</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {activePayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Record Payment · {activePayment.bookingId}
              </h2>
              <button
                type="button"
                onClick={() => setActivePayment(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleRecordSubmit} className="p-6 space-y-4">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="font-mono font-semibold text-slate-900">
                  {maskCustomerLabel(activePayment.leadId)}
                </div>
                <div className="text-slate-600">{activePayment.milestone}</div>
                <div className="font-mono text-slate-700">
                  Outstanding: {formatINR(activePayment.outstandingAmount)}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Amount Received Now (INR) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={activePayment.outstandingAmount}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Payment Mode
                </label>
                <select
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option>RTGS</option>
                  <option>NEFT</option>
                  <option>IMPS / UPI</option>
                  <option>Cheque</option>
                  <option>Bank Loan Disbursement</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActivePayment(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  Confirm Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Installment Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Add Payment Demand</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddInstallment} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Booking</label>
                <select
                  value={newInst.bookingId}
                  onChange={(e) => setNewInst({ ...newInst, bookingId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {data.bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} · {maskCustomerLabel(b.leadId)} ({b.unitNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Milestone Description *
                </label>
                <input
                  type="text"
                  required
                  value={newInst.milestone}
                  onChange={(e) => setNewInst({ ...newInst, milestone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Demand Amount (INR)
                  </label>
                  <input
                    type="number"
                    required
                    min={10000}
                    step={50000}
                    value={newInst.totalAmount}
                    onChange={(e) => setNewInst({ ...newInst, totalAmount: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newInst.dueDate}
                    onChange={(e) => setNewInst({ ...newInst, dueDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  Create Demand
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
