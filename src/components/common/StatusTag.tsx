import React from 'react';
import {
  BookingStatus,
  LeadStatus,
  PaymentStatus,
  PropertyStatus,
  SiteVisitStatus,
} from '../../types/crm';

type AnyStatus = LeadStatus | PropertyStatus | SiteVisitStatus | BookingStatus | PaymentStatus | string;

const STATUS_STYLE_MAP: Record<string, { label: string; className: string }> = {
  // Lead Statuses
  NEW: { label: 'New', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  CONTACTED: { label: 'Contacted', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  QUALIFIED: { label: 'Qualified', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  SITE_VISIT: { label: 'Site Visit', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  INTERESTED: { label: 'Interested', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  NEGOTIATION: { label: 'Negotiation', className: 'bg-orange-50 text-orange-800 border-orange-200' },
  BOOKED: { label: 'Booked', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  LOST: { label: 'Lost', className: 'bg-red-50 text-red-700 border-red-200' },
  NURTURE: { label: 'Nurture', className: 'bg-slate-100 text-slate-600 border-slate-200' },

  // Property Statuses
  'Ready to Move': { label: 'Ready to Move', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  'Under Construction': { label: 'Under Construction', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  'Launching Soon': { label: 'Launching Soon', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  'Sold Out': { label: 'Sold Out', className: 'bg-slate-100 text-slate-600 border-slate-200' },

  // Site Visit Statuses
  Scheduled: { label: 'Scheduled', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  Completed: { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  Cancelled: { label: 'Cancelled', className: 'bg-red-50 text-red-700 border-red-200' },
  Rescheduled: { label: 'Rescheduled', className: 'bg-amber-50 text-amber-800 border-amber-200' },

  // Booking Statuses
  'Token Paid': { label: 'Token Paid', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  'Agreement Signed': { label: 'Agreement Signed', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  Registered: { label: 'Registered', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },

  // Payment Statuses
  Paid: { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  Partial: { label: 'Partial', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  Pending: { label: 'Pending', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  Overdue: { label: 'Overdue', className: 'bg-red-50 text-red-700 border-red-200' },
};

export function StatusTag({ status }: { status: AnyStatus }) {
  const cfg = STATUS_STYLE_MAP[status] ?? {
    label: status,
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-lg p-6">
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
