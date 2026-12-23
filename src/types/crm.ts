export type UserRole =
  | 'Sales Representative'
  | 'Sales Manager'
  | 'Revenue Operations'
  | 'System Administrator';

export type NavSection =
  // Sales Representative
  | 'rep-dashboard'
  | 'my-leads'
  | 'property-catalogue'
  | 'my-activities'
  | 'my-site-visits'
  | 'my-booking-requests'
  // Sales Manager
  | 'mgr-dashboard'
  | 'team-leads'
  | 'sales-pipeline'
  | 'lead-assignment'
  | 'team-activities'
  | 'team-site-visits'
  | 'booking-approvals'
  | 'team-performance'
  // Revenue Operations
  | 'rev-dashboard'
  | 'org-crm-analytics'
  | 'revenue-reports'
  | 'lead-conversion-analytics'
  | 'sales-performance-analytics'
  | 'payment-analytics'
  | 'data-quality'
  | 'aggregate-exports'
  // System Administrator
  | 'admin-dashboard'
  | 'user-management'
  | 'create-users'
  | 'deactivate-users'
  | 'role-management'
  | 'access-control'
  | 'audit-logs'
  | 'application-settings'
  | 'system-configuration'
  // Shared
  | 'my-profile';

export type DateRangeFilter = '30d' | '90d' | 'ytd' | 'all';

export type LeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'SITE_VISIT'
  | 'INTERESTED'
  | 'NEGOTIATION'
  | 'BOOKED'
  | 'LOST'
  | 'NURTURE';

export type LeadSource =
  | 'MagicBricks'
  | '99acres'
  | 'Housing.com'
  | 'Google Ads'
  | 'Meta Ads'
  | 'Channel Partner'
  | 'Walk-in'
  | 'Referral';

export type PropertyCategory =
  | 'Apartments'
  | 'Villas'
  | 'Residential Plots'
  | 'Commercial Properties'
  | 'Open Plots';

export type PropertyStatus = 'Launching Soon' | 'Under Construction' | 'Ready to Move' | 'Sold Out';

export type SiteVisitStatus = 'Scheduled' | 'Completed' | 'Cancelled' | 'Rescheduled';

export type BookingStatus = 'Token Paid' | 'Agreement Signed' | 'Registered' | 'Cancelled';

export type BookingApprovalStatus =
  | 'Standard'
  | 'Exception Pending'
  | 'Exception Approved'
  | 'Exception Rejected';

export type PaymentStatus = 'Paid' | 'Partial' | 'Pending' | 'Overdue';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  managerId?: string;
  region: string;
  monthlyTarget: number; // INR
  avatarInitials: string;
  active: boolean;
  lastLogin: string;
}

export interface Property {
  id: string;
  projectName: string;
  location: string;
  city: string;
  type: PropertyCategory;
  totalUnits: number;
  availableUnits: number;
  soldUnits: number;
  minPrice: number; // INR
  maxPrice: number; // INR
  priceRangeLabel: string;
  status: PropertyStatus;
  reraId: string;
  imageUrl: string;
  configurations: string;
}

export interface Lead {
  id: string;
  customerName: string;
  phone: string;
  email: string;
  interestedPropertyId: string;
  interestedPropertyName: string;
  budget: number; // INR
  source: LeadSource;
  assignedRepId: string;
  assignedRepName: string;
  status: LeadStatus;
  lastContacted: string; // YYYY-MM-DD
  nextFollowUp: string; // YYYY-MM-DD
  createdAt: string; // YYYY-MM-DD
  notes: string;
  city: string;
}

export interface SiteVisit {
  id: string;
  leadId: string;
  customerName: string;
  customerPhone: string;
  propertyId: string;
  propertyName: string;
  assignedRepId: string;
  assignedRepName: string;
  visitDate: string; // YYYY-MM-DD
  visitTime: string; // HH:mm
  status: SiteVisitStatus;
  feedback: string;
}

export interface Booking {
  id: string;
  leadId: string;
  customerName: string;
  customerPhone: string;
  propertyId: string;
  propertyName: string;
  unitNumber: string;
  bookingDate: string; // YYYY-MM-DD
  totalValue: number; // INR
  bookingAmount: number; // INR
  assignedRepId: string;
  assignedRepName: string;
  status: BookingStatus;
  paymentPlan: string;
  approvalStatus: BookingApprovalStatus;
  exceptionReason?: string;
  approvedBy?: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  leadId: string;
  customerName: string;
  propertyName: string;
  unitNumber: string;
  milestone: string;
  totalAmount: number; // INR
  paidAmount: number; // INR
  outstandingAmount: number; // INR
  dueDate: string; // YYYY-MM-DD
  paidDate?: string;
  status: PaymentStatus;
  paymentMode?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string; // ISO string
  actor: string;
  actorId?: string;
  actorRole?: UserRole;
  channel?: 'Call' | 'WhatsApp / SMS' | 'Email' | 'Follow-up' | 'System';
  action: string;
  entityType: 'lead' | 'property' | 'visit' | 'booking' | 'payment' | 'team' | 'security';
  entityId?: string;
  entityName: string;
  details: string;
}

export interface DataQualityRule {
  id: string;
  name: string;
  description: string;
  field: 'phone' | 'email' | 'budget' | 'nextFollowUp' | 'staleContact';
  enabled: boolean;
  severity: 'High' | 'Medium' | 'Low';
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  eventType:
    | 'Role Switch'
    | 'Access Denied'
    | 'User Created'
    | 'User Deactivated'
    | 'Permission Grant'
    | 'Config Updated';
  actorName: string;
  actorRole: UserRole;
  summary: string;
  severity: 'Info' | 'Warning' | 'Critical';
}

export interface AccessControlConfig {
  adminCustomerDataAuthorized: boolean;
  adminAuthorizationReason: string;
  revOpsBookingApprovalAuthorized: boolean;
  requireMfaForAdmins: boolean;
  sessionTimeoutMinutes: number;
  strictFieldMasking: boolean;
}

export interface CompanySettings {
  companyName: string;
  city: string;
  reraPrefix: string;
  gstNumber: string;
  defaultFollowUpDays: number;
  compactTables: boolean;
}

export interface CrmDataset {
  leads: Lead[];
  properties: Property[];
  siteVisits: SiteVisit[];
  bookings: Booking[];
  payments: PaymentRecord[];
  team: TeamMember[];
  activities: ActivityLog[];
  dataQualityRules: DataQualityRule[];
  securityEvents: SecurityEvent[];
  accessControl: AccessControlConfig;
  settings: CompanySettings;
}
