import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { crmRepository } from '../services/crmStorage';
import {
  canAccessNav,
  canApproveBookingException,
  canConfigureDataQuality,
  canConfigureSystem,
  canManageUsers,
  canReassignLead,
  canUpdateLead,
  canViewLead,
  canViewSiteVisit,
  DEFAULT_NAV_BY_ROLE,
  getManagedRepIds,
} from '../services/rbac';
import {
  AccessControlConfig,
  ActivityLog,
  Booking,
  CompanySettings,
  CrmDataset,
  DateRangeFilter,
  Lead,
  LeadStatus,
  NavSection,
  PaymentRecord,
  Property,
  SecurityEvent,
  SiteVisit,
  TeamMember,
  UserRole,
} from '../types/crm';
import { getTodayISO } from '../utils/formatters';

interface CrmContextValue {
  data: CrmDataset;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  activeUser: TeamMember;
  activeRepId: string;
  setActiveRepId: (repId: string) => void;
  activeManagerId: string;
  setActiveManagerId: (mgrId: string) => void;
  dateRange: DateRangeFilter;
  setDateRange: (range: DateRangeFilter) => void;
  selectedLeadId: string | null;
  setSelectedLeadId: (id: string | null) => void;
  rbacNotice: string | null;
  clearRbacNotice: () => void;

  // Role-scoped data views
  visibleLeads: Lead[];
  visibleVisits: SiteVisit[];
  visibleBookings: Booking[];
  visibleActivities: ActivityLog[];
  managedReps: TeamMember[];

  // Lead CRUD & Activities
  addLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => Lead | null;
  updateLead: (id: string, patch: Partial<Lead>) => boolean;
  deleteLead: (id: string) => boolean;
  logLeadActivity: (
    leadId: string,
    channel: 'Call' | 'WhatsApp / SMS' | 'Email' | 'Follow-up',
    summary: string,
    nextFollowUp?: string
  ) => boolean;

  // Property CRUD (Read-only for Sales Rep / Manager)
  addProperty: (prop: Omit<Property, 'id'>) => Property | null;
  updateProperty: (id: string, patch: Partial<Property>) => boolean;

  // Site Visits
  addSiteVisit: (visit: Omit<SiteVisit, 'id'>) => SiteVisit | null;
  updateSiteVisit: (id: string, patch: Partial<SiteVisit>) => boolean;

  // Bookings & Approvals
  addBooking: (booking: Omit<Booking, 'id'>) => Booking | null;
  updateBooking: (id: string, patch: Partial<Booking>) => boolean;
  reviewBookingException: (bookingId: string, decision: 'Approved' | 'Rejected') => boolean;

  // Payments
  recordPayment: (paymentId: string, amountPaidNow: number, paymentMode: string) => boolean;
  addPaymentInstallment: (payment: Omit<PaymentRecord, 'id'>) => boolean;

  // RevOps Data Quality
  toggleDataQualityRule: (ruleId: string) => boolean;

  // System Admin User, Role & Security Management
  createUser: (user: Omit<TeamMember, 'id' | 'lastLogin'>) => boolean;
  toggleUserActive: (userId: string) => boolean;
  assignUserRole: (userId: string, role: UserRole, managerId?: string) => boolean;
  updateTeamTarget: (userId: string, monthlyTarget: number) => boolean;
  updateAccessControl: (patch: Partial<AccessControlConfig>) => boolean;
  updateSettings: (patch: Partial<CompanySettings>) => boolean;
  resetDemoData: () => boolean;
}

const CrmContext = createContext<CrmContextValue | null>(null);

export function CrmProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<CrmDataset>(() => crmRepository.load());
  const [userRole, setUserRoleState] = useState<UserRole>('Sales Representative');
  const [activeNav, setActiveNavState] = useState<NavSection>('rep-dashboard');
  const [activeRepId, setActiveRepId] = useState<string>('REP-01');
  const [activeManagerId, setActiveManagerId] = useState<string>('REP-04');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [selectedLeadId, setSelectedLeadIdState] = useState<string | null>(null);
  const [rbacNotice, setRbacNotice] = useState<string | null>(null);

  useEffect(() => {
    crmRepository.save(data);
  }, [data]);

  const activeUser: TeamMember = useMemo(() => {
    if (userRole === 'Sales Representative') {
      return (
        data.team.find((u) => u.id === activeRepId && u.role === 'Sales Representative') ??
        data.team.find((u) => u.role === 'Sales Representative') ??
        data.team[0]
      );
    }
    if (userRole === 'Sales Manager') {
      return (
        data.team.find((u) => u.id === activeManagerId && u.role === 'Sales Manager') ??
        data.team.find((u) => u.role === 'Sales Manager') ??
        data.team[0]
      );
    }
    if (userRole === 'Revenue Operations') {
      return (
        data.team.find((u) => u.role === 'Revenue Operations') ?? data.team[0]
      );
    }
    return data.team.find((u) => u.role === 'System Administrator') ?? data.team[0];
  }, [data.team, userRole, activeRepId, activeManagerId]);

  const logSecurityEvent = (
    eventType: SecurityEvent['eventType'],
    summary: string,
    severity: SecurityEvent['severity'] = 'Info',
    roleOverride?: UserRole,
    actorOverride?: string
  ): SecurityEvent => ({
    id: `SEC-${Date.now()}-${Math.floor(Math.random() * 900)}`,
    timestamp: new Date().toISOString(),
    eventType,
    actorName: actorOverride ?? activeUser.name,
    actorRole: roleOverride ?? userRole,
    summary,
    severity,
  });

  const denyAction = (reason: string) => {
    setRbacNotice(`Access Denied: ${reason}`);
    setData((prev) => ({
      ...prev,
      securityEvents: [
        logSecurityEvent('Access Denied', reason, 'Warning'),
        ...prev.securityEvents,
      ].slice(0, 60),
    }));
  };

  const setUserRole = (nextRole: UserRole) => {
    setUserRoleState(nextRole);
    setActiveNavState(DEFAULT_NAV_BY_ROLE[nextRole]);
    setSelectedLeadIdState(null);
    setRbacNotice(null);
  };

  const setActiveNav = (nav: NavSection) => {
    if (!canAccessNav(userRole, nav)) {
      denyAction(`${userRole} is not permitted to access "${nav}".`);
      setActiveNavState(DEFAULT_NAV_BY_ROLE[userRole]);
      return;
    }
    setActiveNavState(nav);
  };

  const setSelectedLeadId = (id: string | null) => {
    if (!id) {
      setSelectedLeadIdState(null);
      return;
    }
    const lead = data.leads.find((l) => l.id === id);
    if (!lead || !canViewLead(userRole, activeUser.id, lead, data.team, data.accessControl)) {
      denyAction(`${userRole} cannot inspect unrestricted record ${id}.`);
      return;
    }
    setSelectedLeadIdState(id);
  };

  const managedReps = useMemo(() => {
    if (userRole === 'Sales Manager') {
      const ids = getManagedRepIds(activeUser.id, data.team);
      return data.team.filter((u) => ids.has(u.id));
    }
    if (userRole === 'Sales Representative') {
      return [activeUser];
    }
    return [];
  }, [userRole, activeUser, data.team]);

  const visibleLeads = useMemo(() => {
    return data.leads.filter((l) =>
      canViewLead(userRole, activeUser.id, l, data.team, data.accessControl)
    );
  }, [data.leads, userRole, activeUser.id, data.team, data.accessControl]);

  const visibleVisits = useMemo(() => {
    return data.siteVisits.filter((v) =>
      canViewSiteVisit(userRole, activeUser.id, v, data.team)
    );
  }, [data.siteVisits, userRole, activeUser.id, data.team]);

  const visibleBookings = useMemo(() => {
    if (userRole === 'Sales Representative') {
      return data.bookings.filter((b) => b.assignedRepId === activeUser.id);
    }
    if (userRole === 'Sales Manager') {
      const managedIds = getManagedRepIds(activeUser.id, data.team);
      return data.bookings.filter((b) => managedIds.has(b.assignedRepId));
    }
    if (userRole === 'Revenue Operations') {
      return data.bookings; // Rendered strictly anonymized in RevOps UI
    }
    if (userRole === 'System Administrator') {
      return data.accessControl.adminCustomerDataAuthorized ? data.bookings : [];
    }
    return [];
  }, [data.bookings, userRole, activeUser.id, data.team, data.accessControl.adminCustomerDataAuthorized]);

  const visibleActivities = useMemo(() => {
    if (userRole === 'Sales Representative') {
      const myLeadIds = new Set(visibleLeads.map((l) => l.id));
      return data.activities.filter(
        (a) => a.actorId === activeUser.id || (a.entityId && myLeadIds.has(a.entityId))
      );
    }
    if (userRole === 'Sales Manager') {
      const managedIds = getManagedRepIds(activeUser.id, data.team);
      const teamLeadIds = new Set(visibleLeads.map((l) => l.id));
      return data.activities.filter(
        (a) =>
          (a.actorId && managedIds.has(a.actorId)) ||
          a.actorId === activeUser.id ||
          (a.entityId && teamLeadIds.has(a.entityId))
      );
    }
    if (userRole === 'System Administrator') {
      return data.activities; // Audit views explicitly redact PII fields
    }
    return [];
  }, [data.activities, userRole, activeUser.id, data.team, visibleLeads]);

  const makeActivity = (
    action: string,
    entityType: ActivityLog['entityType'],
    entityName: string,
    details: string,
    entityId?: string,
    channel: ActivityLog['channel'] = 'System'
  ): ActivityLog => ({
    id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    actor: activeUser.name,
    actorId: activeUser.id,
    actorRole: userRole,
    channel,
    action,
    entityType,
    entityId,
    entityName,
    details,
  });

  const addLead = (leadInput: Omit<Lead, 'id' | 'createdAt'>): Lead | null => {
    if (userRole !== 'Sales Representative' && userRole !== 'Sales Manager') {
      denyAction(`${userRole} cannot create customer leads.`);
      return null;
    }

    let finalRepId = leadInput.assignedRepId;
    let finalRepName = leadInput.assignedRepName;

    if (userRole === 'Sales Representative') {
      // Sales Rep can only create leads assigned to themselves
      finalRepId = activeUser.id;
      finalRepName = activeUser.name;
    } else if (userRole === 'Sales Manager') {
      const managedIds = getManagedRepIds(activeUser.id, data.team);
      if (!managedIds.has(finalRepId)) {
        denyAction('Sales Manager can only assign new leads to directly managed representatives.');
        return null;
      }
    }

    const num = 1001 + data.leads.length + Math.floor(Math.random() * 90);
    const newLead: Lead = {
      ...leadInput,
      assignedRepId: finalRepId,
      assignedRepName: finalRepName,
      id: `LD-${num}`,
      createdAt: getTodayISO(),
    };

    setData((prev) => ({
      ...prev,
      leads: [newLead, ...prev.leads],
      activities: [
        makeActivity(
          'Created Lead',
          'lead',
          newLead.customerName,
          `Assigned to ${newLead.assignedRepName} · ${newLead.interestedPropertyName}`,
          newLead.id,
          'Follow-up'
        ),
        ...prev.activities,
      ].slice(0, 60),
    }));
    return newLead;
  };

  const updateLead = (id: string, patch: Partial<Lead>): boolean => {
    const existing = data.leads.find((l) => l.id === id);
    if (!existing) return false;

    if (!canUpdateLead(userRole, activeUser.id, existing, data.team)) {
      denyAction(`${userRole} cannot modify lead ${id}.`);
      return false;
    }

    // Check reassignment attempt
    if (patch.assignedRepId && patch.assignedRepId !== existing.assignedRepId) {
      if (!canReassignLead(userRole, activeUser.id, existing, patch.assignedRepId, data.team)) {
        denyAction(`${userRole} cannot reassign lead ${id} outside managed team.`);
        return false;
      }
    }

    // Strip reassignment fields unless actor is an authorized Sales Manager
    const sanitizedPatch = { ...patch };
    if (userRole === 'Sales Representative') {
      delete sanitizedPatch.assignedRepId;
      delete sanitizedPatch.assignedRepName;
    }

    setData((prev) => {
      const updatedLeads = prev.leads.map((l) => (l.id === id ? { ...l, ...sanitizedPatch } : l));
      const statusChanged = patch.status && patch.status !== existing.status;
      const repChanged = patch.assignedRepId && patch.assignedRepId !== existing.assignedRepId;
      let nextActivities = prev.activities;
      if (repChanged) {
        nextActivities = [
          makeActivity(
            'Reassigned Lead',
            'lead',
            existing.customerName,
            `Reassigned from ${existing.assignedRepName} to ${patch.assignedRepName ?? ''}`,
            existing.id
          ),
          ...nextActivities,
        ].slice(0, 60);
      } else if (statusChanged) {
        nextActivities = [
          makeActivity(
            `Stage moved to ${patch.status}`,
            'lead',
            existing.customerName,
            `Updated from ${existing.status} to ${patch.status}`,
            existing.id
          ),
          ...nextActivities,
        ].slice(0, 60);
      }
      return { ...prev, leads: updatedLeads, activities: nextActivities };
    });
    return true;
  };

  const deleteLead = (id: string): boolean => {
    const existing = data.leads.find((l) => l.id === id);
    if (!existing) return false;
    if (userRole !== 'Sales Manager' || !canUpdateLead(userRole, activeUser.id, existing, data.team)) {
      denyAction(`${userRole} is not permitted to remove lead ${id}.`);
      return false;
    }
    setData((prev) => ({
      ...prev,
      leads: prev.leads.filter((l) => l.id !== id),
      activities: [
        makeActivity('Archived Lead', 'lead', existing.customerName, `Removed ${existing.id}`, existing.id),
        ...prev.activities,
      ].slice(0, 60),
    }));
    if (selectedLeadId === id) setSelectedLeadIdState(null);
    return true;
  };

  const logLeadActivity = (
    leadId: string,
    channel: 'Call' | 'WhatsApp / SMS' | 'Email' | 'Follow-up',
    summary: string,
    nextFollowUp?: string
  ): boolean => {
    const lead = data.leads.find((l) => l.id === leadId);
    if (!lead || !canUpdateLead(userRole, activeUser.id, lead, data.team)) {
      denyAction(`${userRole} cannot log activities for lead ${leadId}.`);
      return false;
    }
    setData((prev) => ({
      ...prev,
      leads: prev.leads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              lastContacted: getTodayISO(),
              nextFollowUp: nextFollowUp || l.nextFollowUp,
              notes: summary ? `${summary}\n• ${l.notes}` : l.notes,
            }
          : l
      ),
      activities: [
        makeActivity(`${channel} Logged`, 'lead', lead.customerName, summary, lead.id, channel),
        ...prev.activities,
      ].slice(0, 60),
    }));
    return true;
  };

  const addProperty = (propInput: Omit<Property, 'id'>): Property | null => {
    if (!canConfigureSystem(userRole)) {
      denyAction(`${userRole} has read-only access to Property Catalogue.`);
      return null;
    }
    const newProp: Property = {
      ...propInput,
      id: `PROP-${101 + data.properties.length + Math.floor(Math.random() * 50)}`,
    };
    setData((prev) => ({
      ...prev,
      properties: [newProp, ...prev.properties],
      activities: [
        makeActivity('Listed Property', 'property', newProp.projectName, `${newProp.totalUnits} units`),
        ...prev.activities,
      ].slice(0, 60),
    }));
    return newProp;
  };

  const updateProperty = (id: string, patch: Partial<Property>): boolean => {
    if (!canConfigureSystem(userRole)) {
      denyAction(`${userRole} has read-only access to Property Catalogue.`);
      return false;
    }
    setData((prev) => ({
      ...prev,
      properties: prev.properties.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
    return true;
  };

  const addSiteVisit = (visitInput: Omit<SiteVisit, 'id'>): SiteVisit | null => {
    const lead = data.leads.find((l) => l.id === visitInput.leadId);
    if (!lead || !canUpdateLead(userRole, activeUser.id, lead, data.team)) {
      denyAction(`${userRole} cannot schedule site visits for unassigned lead ${visitInput.leadId}.`);
      return null;
    }

    const assignedRepId =
      userRole === 'Sales Representative' ? activeUser.id : lead.assignedRepId;
    const assignedRepName =
      userRole === 'Sales Representative' ? activeUser.name : lead.assignedRepName;

    const newVisit: SiteVisit = {
      ...visitInput,
      assignedRepId,
      assignedRepName,
      id: `SV-${301 + data.siteVisits.length + Math.floor(Math.random() * 50)}`,
    };
    setData((prev) => ({
      ...prev,
      siteVisits: [newVisit, ...prev.siteVisits],
      leads: prev.leads.map((l) =>
        l.id === newVisit.leadId && (l.status === 'NEW' || l.status === 'CONTACTED' || l.status === 'QUALIFIED')
          ? { ...l, status: 'SITE_VISIT' as LeadStatus, nextFollowUp: newVisit.visitDate }
          : l
      ),
      activities: [
        makeActivity(
          'Scheduled Site Visit',
          'visit',
          newVisit.customerName,
          `${newVisit.propertyName} on ${newVisit.visitDate} at ${newVisit.visitTime}`,
          newVisit.leadId,
          'Follow-up'
        ),
        ...prev.activities,
      ].slice(0, 60),
    }));
    return newVisit;
  };

  const updateSiteVisit = (id: string, patch: Partial<SiteVisit>): boolean => {
    const existing = data.siteVisits.find((v) => v.id === id);
    if (!existing || !canViewSiteVisit(userRole, activeUser.id, existing, data.team)) {
      denyAction(`${userRole} cannot modify site visit ${id}.`);
      return false;
    }
    setData((prev) => ({
      ...prev,
      siteVisits: prev.siteVisits.map((v) => (v.id === id ? { ...v, ...patch } : v)),
      activities:
        patch.status && patch.status !== existing.status
          ? [
              makeActivity(
                `Visit ${patch.status}`,
                'visit',
                existing.customerName,
                `${existing.propertyName} (${existing.visitDate})`,
                existing.leadId
              ),
              ...prev.activities,
            ].slice(0, 60)
          : prev.activities,
    }));
    return true;
  };

  const addBooking = (bookingInput: Omit<Booking, 'id'>): Booking | null => {
    if (userRole !== 'Sales Representative' && userRole !== 'Sales Manager') {
      denyAction(`${userRole} cannot create booking requests.`);
      return null;
    }
    const lead = data.leads.find((l) => l.id === bookingInput.leadId);
    if (!lead || !canUpdateLead(userRole, activeUser.id, lead, data.team)) {
      denyAction('Cannot create booking for a lead outside your scope.');
      return null;
    }

    // Sales Rep cannot self-approve booking exceptions
    const finalApprovalStatus =
      userRole === 'Sales Representative'
        ? bookingInput.exceptionReason?.trim()
          ? 'Exception Pending'
          : 'Standard'
        : bookingInput.approvalStatus ?? 'Standard';

    const newBooking: Booking = {
      ...bookingInput,
      assignedRepId: lead.assignedRepId,
      assignedRepName: lead.assignedRepName,
      approvalStatus: finalApprovalStatus,
      id: `BK-${5001 + data.bookings.length + Math.floor(Math.random() * 50)}`,
    };

    const tokenPayment: PaymentRecord = {
      id: `PAY-${901 + data.payments.length + Math.floor(Math.random() * 50)}`,
      bookingId: newBooking.id,
      leadId: newBooking.leadId,
      customerName: newBooking.customerName,
      propertyName: newBooking.propertyName,
      unitNumber: newBooking.unitNumber,
      milestone: 'Booking Token Amount',
      totalAmount: newBooking.bookingAmount,
      paidAmount: newBooking.bookingAmount,
      outstandingAmount: 0,
      dueDate: newBooking.bookingDate,
      paidDate: newBooking.bookingDate,
      status: 'Paid',
      paymentMode: 'RTGS',
    };

    const remaining = Math.max(0, newBooking.totalValue - newBooking.bookingAmount);
    const nextMilestonePayment: PaymentRecord | null =
      remaining > 0
        ? {
            id: `PAY-${902 + data.payments.length + Math.floor(Math.random() * 50)}`,
            bookingId: newBooking.id,
            leadId: newBooking.leadId,
            customerName: newBooking.customerName,
            propertyName: newBooking.propertyName,
            unitNumber: newBooking.unitNumber,
            milestone: 'Agreement & Allotment Balance',
            totalAmount: remaining,
            paidAmount: 0,
            outstandingAmount: remaining,
            dueDate: '2027-01-15',
            status: 'Pending',
          }
        : null;

    setData((prev) => ({
      ...prev,
      bookings: [newBooking, ...prev.bookings],
      payments: nextMilestonePayment
        ? [tokenPayment, nextMilestonePayment, ...prev.payments]
        : [tokenPayment, ...prev.payments],
      leads: prev.leads.map((l) =>
        l.id === newBooking.leadId ? { ...l, status: 'BOOKED' as LeadStatus, lastContacted: getTodayISO() } : l
      ),
      properties: prev.properties.map((p) => {
        if (p.id !== newBooking.propertyId) return p;
        const nextAvailable = Math.max(0, p.availableUnits - 1);
        const nextSold = Math.min(p.totalUnits, p.soldUnits + 1);
        return {
          ...p,
          availableUnits: nextAvailable,
          soldUnits: nextSold,
          status: nextAvailable === 0 ? 'Sold Out' : p.status,
        };
      }),
      activities: [
        makeActivity(
          finalApprovalStatus === 'Exception Pending' ? 'Submitted Booking Exception' : 'Created Booking',
          'booking',
          `${newBooking.id} · ${newBooking.customerName}`,
          `${newBooking.propertyName} (${newBooking.unitNumber})`,
          newBooking.leadId
        ),
        ...prev.activities,
      ].slice(0, 60),
    }));
    return newBooking;
  };

  const updateBooking = (id: string, patch: Partial<Booking>): boolean => {
    const existing = data.bookings.find((b) => b.id === id);
    if (!existing) return false;
    if (userRole !== 'Sales Manager') {
      denyAction(`${userRole} cannot directly modify booking status.`);
      return false;
    }
    const managedIds = getManagedRepIds(activeUser.id, data.team);
    if (!managedIds.has(existing.assignedRepId)) {
      denyAction('Sales Manager cannot modify bookings outside directly managed team.');
      return false;
    }
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
    return true;
  };

  const reviewBookingException = (bookingId: string, decision: 'Approved' | 'Rejected'): boolean => {
    const booking = data.bookings.find((b) => b.id === bookingId);
    if (!booking) return false;
    if (!canApproveBookingException(userRole, activeUser.id, booking, data.team, data.accessControl)) {
      denyAction(`${userRole} is not authorized to approve booking exceptions.`);
      return false;
    }
    const nextApprovalStatus =
      decision === 'Approved' ? 'Exception Approved' : 'Exception Rejected';
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              approvalStatus: nextApprovalStatus,
              approvedBy: activeUser.name,
              status: decision === 'Rejected' ? 'Cancelled' : b.status,
            }
          : b
      ),
      activities: [
        makeActivity(
          `Booking Exception ${decision}`,
          'booking',
          booking.id,
          `${booking.propertyName} (${booking.unitNumber}) reviewed by ${activeUser.name}`,
          booking.leadId
        ),
        ...prev.activities,
      ].slice(0, 60),
    }));
    return true;
  };

  const recordPayment = (paymentId: string, amountPaidNow: number, paymentMode: string): boolean => {
    if (userRole !== 'Revenue Operations') {
      denyAction(`${userRole} cannot record financial payment receipts.`);
      return false;
    }
    setData((prev) => {
      const target = prev.payments.find((p) => p.id === paymentId);
      if (!target) return prev;
      const newPaid = Math.min(target.totalAmount, target.paidAmount + amountPaidNow);
      const newOutstanding = Math.max(0, target.totalAmount - newPaid);
      const newStatus = newOutstanding === 0 ? 'Paid' : 'Partial';
      return {
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === paymentId
            ? {
                ...p,
                paidAmount: newPaid,
                outstandingAmount: newOutstanding,
                status: newStatus,
                paidDate: getTodayISO(),
                paymentMode,
              }
            : p
        ),
        activities: [
          makeActivity(
            'Recorded Payment',
            'payment',
            `${target.bookingId}`,
            `Collected ₹${amountPaidNow.toLocaleString('en-IN')} via ${paymentMode}`
          ),
          ...prev.activities,
        ].slice(0, 60),
      };
    });
    return true;
  };

  const addPaymentInstallment = (payment: Omit<PaymentRecord, 'id'>): boolean => {
    if (userRole !== 'Revenue Operations') {
      denyAction(`${userRole} cannot create payment demand schedules.`);
      return false;
    }
    const record: PaymentRecord = {
      ...payment,
      id: `PAY-${901 + data.payments.length + Math.floor(Math.random() * 50)}`,
    };
    setData((prev) => ({
      ...prev,
      payments: [record, ...prev.payments],
    }));
    return true;
  };

  const toggleDataQualityRule = (ruleId: string): boolean => {
    if (!canConfigureDataQuality(userRole)) {
      denyAction(`${userRole} cannot configure organization-wide data quality rules.`);
      return false;
    }
    setData((prev) => ({
      ...prev,
      dataQualityRules: prev.dataQualityRules.map((r) =>
        r.id === ruleId ? { ...r, enabled: !r.enabled } : r
      ),
      securityEvents: [
        logSecurityEvent('Config Updated', `Toggled data quality rule ${ruleId}`),
        ...prev.securityEvents,
      ].slice(0, 60),
    }));
    return true;
  };

  const createUser = (user: Omit<TeamMember, 'id' | 'lastLogin'>): boolean => {
    if (!canManageUsers(userRole)) {
      denyAction(`${userRole} cannot create application users.`);
      return false;
    }
    const newUser: TeamMember = {
      ...user,
      id: `USR-${100 + data.team.length + Math.floor(Math.random() * 90)}`,
      lastLogin: 'Never',
    };
    setData((prev) => ({
      ...prev,
      team: [...prev.team, newUser],
      securityEvents: [
        logSecurityEvent('User Created', `Provisioned ${newUser.name} as ${newUser.role}`),
        ...prev.securityEvents,
      ].slice(0, 60),
    }));
    return true;
  };

  const toggleUserActive = (userId: string): boolean => {
    if (!canManageUsers(userRole)) {
      denyAction(`${userRole} cannot deactivate or reactivate users.`);
      return false;
    }
    const target = data.team.find((u) => u.id === userId);
    if (!target || target.id === activeUser.id) {
      denyAction('Cannot deactivate the currently active administrator session.');
      return false;
    }
    const nextActive = !target.active;
    setData((prev) => ({
      ...prev,
      team: prev.team.map((u) => (u.id === userId ? { ...u, active: nextActive } : u)),
      securityEvents: [
        logSecurityEvent(
          'User Deactivated',
          `${nextActive ? 'Reactivated' : 'Deactivated'} user account ${target.name} (${target.role})`,
          nextActive ? 'Info' : 'Warning'
        ),
        ...prev.securityEvents,
      ].slice(0, 60),
    }));
    return true;
  };

  const assignUserRole = (userId: string, role: UserRole, managerId?: string): boolean => {
    if (!canManageUsers(userRole)) {
      denyAction(`${userRole} cannot assign application roles.`);
      return false;
    }
    const target = data.team.find((u) => u.id === userId);
    if (!target) return false;
    setData((prev) => ({
      ...prev,
      team: prev.team.map((u) =>
        u.id === userId
          ? {
              ...u,
              role,
              managerId: role === 'Sales Representative' ? managerId : undefined,
            }
          : u
      ),
      securityEvents: [
        logSecurityEvent('Permission Grant', `Changed ${target.name} role to ${role}`),
        ...prev.securityEvents,
      ].slice(0, 60),
    }));
    return true;
  };

  const updateTeamTarget = (userId: string, monthlyTarget: number): boolean => {
    if (userRole !== 'Sales Manager') {
      denyAction(`${userRole} cannot adjust sales quota targets.`);
      return false;
    }
    const managedIds = getManagedRepIds(activeUser.id, data.team);
    if (!managedIds.has(userId)) {
      denyAction('Sales Manager can only adjust targets for directly managed representatives.');
      return false;
    }
    setData((prev) => ({
      ...prev,
      team: prev.team.map((u) => (u.id === userId ? { ...u, monthlyTarget } : u)),
    }));
    return true;
  };

  const updateAccessControl = (patch: Partial<AccessControlConfig>): boolean => {
    if (!canConfigureSystem(userRole)) {
      denyAction(`${userRole} cannot modify RBAC access control policies.`);
      return false;
    }
    setData((prev) => ({
      ...prev,
      accessControl: { ...prev.accessControl, ...patch },
      securityEvents: [
        logSecurityEvent(
          'Permission Grant',
          patch.adminCustomerDataAuthorized !== undefined
            ? `System Admin customer-record access ${
                patch.adminCustomerDataAuthorized ? 'AUTHORIZED' : 'REVOKED'
              }${patch.adminAuthorizationReason ? ` (${patch.adminAuthorizationReason})` : ''}`
            : 'Updated RBAC access control policy',
          patch.adminCustomerDataAuthorized ? 'Warning' : 'Info'
        ),
        ...prev.securityEvents,
      ].slice(0, 60),
    }));
    return true;
  };

  const updateSettings = (patch: Partial<CompanySettings>): boolean => {
    if (!canConfigureSystem(userRole)) {
      denyAction(`${userRole} cannot configure application settings.`);
      return false;
    }
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      securityEvents: [
        logSecurityEvent('Config Updated', 'Updated application settings.'),
        ...prev.securityEvents,
      ].slice(0, 60),
    }));
    return true;
  };

  const resetDemoData = (): boolean => {
    if (!canConfigureSystem(userRole)) {
      denyAction(`${userRole} cannot reset system data.`);
      return false;
    }
    const fresh = crmRepository.reset();
    setData(fresh);
    return true;
  };

  const value = useMemo<CrmContextValue>(
    () => ({
      data,
      activeNav,
      setActiveNav,
      userRole,
      setUserRole,
      activeUser,
      activeRepId,
      setActiveRepId,
      activeManagerId,
      setActiveManagerId,
      dateRange,
      setDateRange,
      selectedLeadId,
      setSelectedLeadId,
      rbacNotice,
      clearRbacNotice: () => setRbacNotice(null),
      visibleLeads,
      visibleVisits,
      visibleBookings,
      visibleActivities,
      managedReps,
      addLead,
      updateLead,
      deleteLead,
      logLeadActivity,
      addProperty,
      updateProperty,
      addSiteVisit,
      updateSiteVisit,
      addBooking,
      updateBooking,
      reviewBookingException,
      recordPayment,
      addPaymentInstallment,
      toggleDataQualityRule,
      createUser,
      toggleUserActive,
      assignUserRole,
      updateTeamTarget,
      updateAccessControl,
      updateSettings,
      resetDemoData,
    }),
    [
      data,
      activeNav,
      userRole,
      activeUser,
      activeRepId,
      activeManagerId,
      dateRange,
      selectedLeadId,
      rbacNotice,
      visibleLeads,
      visibleVisits,
      visibleBookings,
      visibleActivities,
      managedReps,
    ]
  );

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}

export function useCrm(): CrmContextValue {
  const ctx = useContext(CrmContext);
  if (!ctx) {
    throw new Error('useCrm must be used within CrmProvider');
  }
  return ctx;
}
