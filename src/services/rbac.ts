import {
  AccessControlConfig,
  Booking,
  Lead,
  NavSection,
  SiteVisit,
  TeamMember,
  UserRole,
} from '../types/crm';

export interface RoleNavConfig {
  id: NavSection;
  label: string;
}

export const ALL_USER_ROLES: UserRole[] = [
  'Sales Representative',
  'Sales Manager',
  'Revenue Operations',
  'System Administrator',
];

export const ROLE_NAV_ITEMS: Record<UserRole, RoleNavConfig[]> = {
  'Sales Representative': [
    { id: 'rep-dashboard', label: 'Personal Dashboard' },
    { id: 'my-leads', label: 'My Leads' },
    { id: 'property-catalogue', label: 'Property Catalogue' },
    { id: 'my-activities', label: 'My Activities & Follow-ups' },
    { id: 'my-site-visits', label: 'My Site Visits' },
    { id: 'my-booking-requests', label: 'My Booking Requests' },
    { id: 'my-profile', label: 'My Profile' },
  ],
  'Sales Manager': [
    { id: 'mgr-dashboard', label: 'Manager Dashboard' },
    { id: 'team-leads', label: 'Team Leads' },
    { id: 'sales-pipeline', label: 'Sales Pipeline' },
    { id: 'lead-assignment', label: 'Lead Assignment' },
    { id: 'team-activities', label: 'Team Activities' },
    { id: 'team-site-visits', label: 'Team Site Visits' },
    { id: 'booking-approvals', label: 'Booking Approvals' },
    { id: 'team-performance', label: 'Team Performance' },
    { id: 'property-catalogue', label: 'Property Catalogue' },
    { id: 'my-profile', label: 'My Profile' },
  ],
  'Revenue Operations': [
    { id: 'rev-dashboard', label: 'Revenue Dashboard' },
    { id: 'org-crm-analytics', label: 'Organization-wide CRM Analytics' },
    { id: 'revenue-reports', label: 'Revenue Reports' },
    { id: 'lead-conversion-analytics', label: 'Lead Conversion Analytics' },
    { id: 'sales-performance-analytics', label: 'Sales Performance Analytics' },
    { id: 'payment-analytics', label: 'Payment Analytics' },
    { id: 'data-quality', label: 'Data Quality Management' },
    { id: 'aggregate-exports', label: 'Aggregate Report Exports' },
    { id: 'my-profile', label: 'My Profile' },
  ],
  'System Administrator': [
    { id: 'admin-dashboard', label: 'Administration Dashboard' },
    { id: 'user-management', label: 'User Management' },
    { id: 'create-users', label: 'Create Users' },
    { id: 'deactivate-users', label: 'Deactivate Users' },
    { id: 'role-management', label: 'Role Management' },
    { id: 'access-control', label: 'Access Control' },
    { id: 'audit-logs', label: 'Audit Logs' },
    { id: 'application-settings', label: 'Application Settings' },
    { id: 'system-configuration', label: 'System Configuration' },
    { id: 'my-profile', label: 'My Profile' },
  ],
};

export const DEFAULT_NAV_BY_ROLE: Record<UserRole, NavSection> = {
  'Sales Representative': 'rep-dashboard',
  'Sales Manager': 'mgr-dashboard',
  'Revenue Operations': 'rev-dashboard',
  'System Administrator': 'admin-dashboard',
};

export function canAccessNav(role: UserRole, nav: NavSection): boolean {
  return ROLE_NAV_ITEMS[role].some((item) => item.id === nav);
}

export function getNavLabel(role: UserRole, nav: NavSection): string {
  return ROLE_NAV_ITEMS[role].find((item) => item.id === nav)?.label ?? 'Dashboard';
}

export function getManagedRepIds(managerId: string, users: TeamMember[]): Set<string> {
  return new Set(
    users
      .filter((u) => u.role === 'Sales Representative' && u.managerId === managerId)
      .map((u) => u.id)
  );
}

export function canViewLead(
  role: UserRole,
  actorId: string,
  lead: Lead,
  users: TeamMember[],
  accessControl: AccessControlConfig
): boolean {
  if (role === 'Sales Representative') {
    return lead.assignedRepId === actorId;
  }
  if (role === 'Sales Manager') {
    const managedReps = getManagedRepIds(actorId, users);
    return managedReps.has(lead.assignedRepId);
  }
  if (role === 'Revenue Operations') {
    // RevOps accesses aggregate analytics only, not individual unrestricted lead records
    return false;
  }
  if (role === 'System Administrator') {
    // System Administrator requires explicit separate authorization to access customer records
    return accessControl.adminCustomerDataAuthorized;
  }
  return false;
}

export function canUpdateLead(
  role: UserRole,
  actorId: string,
  lead: Lead,
  users: TeamMember[]
): boolean {
  if (role === 'Sales Representative') {
    return lead.assignedRepId === actorId;
  }
  if (role === 'Sales Manager') {
    const managedReps = getManagedRepIds(actorId, users);
    return managedReps.has(lead.assignedRepId);
  }
  return false;
}

export function canReassignLead(
  role: UserRole,
  actorId: string,
  lead: Lead,
  targetRepId: string,
  users: TeamMember[]
): boolean {
  if (role !== 'Sales Manager') return false;
  const managedReps = getManagedRepIds(actorId, users);
  return managedReps.has(lead.assignedRepId) && managedReps.has(targetRepId);
}

export function canViewSiteVisit(
  role: UserRole,
  actorId: string,
  visit: SiteVisit,
  users: TeamMember[]
): boolean {
  if (role === 'Sales Representative') {
    return visit.assignedRepId === actorId;
  }
  if (role === 'Sales Manager') {
    const managedReps = getManagedRepIds(actorId, users);
    return managedReps.has(visit.assignedRepId);
  }
  return false;
}

export function canViewBooking(
  role: UserRole,
  actorId: string,
  booking: Booking,
  users: TeamMember[],
  accessControl: AccessControlConfig
): boolean {
  if (role === 'Sales Representative') {
    return booking.assignedRepId === actorId;
  }
  if (role === 'Sales Manager') {
    const managedReps = getManagedRepIds(actorId, users);
    return managedReps.has(booking.assignedRepId);
  }
  if (role === 'Revenue Operations') {
    return true; // Only anonymized / aggregate projection is rendered in UI
  }
  if (role === 'System Administrator') {
    return accessControl.adminCustomerDataAuthorized;
  }
  return false;
}

export function canApproveBookingException(
  role: UserRole,
  actorId: string,
  booking: Booking,
  users: TeamMember[],
  accessControl: AccessControlConfig
): boolean {
  if (role === 'Sales Manager') {
    const managedReps = getManagedRepIds(actorId, users);
    return managedReps.has(booking.assignedRepId);
  }
  if (role === 'Revenue Operations') {
    return accessControl.revOpsBookingApprovalAuthorized;
  }
  return false;
}

export function canViewCustomerPII(
  role: UserRole,
  accessControl: AccessControlConfig
): boolean {
  if (role === 'Sales Representative' || role === 'Sales Manager') return true;
  if (role === 'System Administrator') return accessControl.adminCustomerDataAuthorized;
  return false; // Revenue Operations always restricted from customer PII
}

export function canManageUsers(role: UserRole): boolean {
  return role === 'System Administrator';
}

export function canAssignRoles(role: UserRole): boolean {
  return role === 'System Administrator';
}

export function canConfigureSystem(role: UserRole): boolean {
  return role === 'System Administrator';
}

export function canViewAuditMetadata(role: UserRole): boolean {
  return role === 'System Administrator';
}

export function canConfigureDataQuality(role: UserRole): boolean {
  return role === 'Revenue Operations';
}

export function maskCustomerLabel(leadOrBookingId: string): string {
  return `Account ${leadOrBookingId}`;
}

export function redactPIIFromText(text: string): string {
  return text
    .replace(/\+91[\s-]?\d{5}[\s-]?\d{5}/g, '[PHONE REDACTED]')
    .replace(/\b\d{10}\b/g, '[PHONE REDACTED]')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL REDACTED]');
}
