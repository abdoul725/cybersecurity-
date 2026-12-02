export type AppRoute =
  | 'landing'
  | 'login'
  | 'report'
  | 'incidents'
  | 'incident-detail'
  | 'soc'
  | 'analytics';

export type UserRole = 'reporter' | 'analyst' | 'admin';

export type SeverityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type IncidentStatus =
  | 'Submitted'
  | 'Triaged'
  | 'Investigating'
  | 'Contained'
  | 'Resolved'
  | 'Closed';

export interface Profile {
  id: string;
  uid: string | null;
  email: string;
  fullName: string;
  role: UserRole | string;
  affiliation: string;
  departmentOrFaculty: string;
  staffOrRegNo: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface Incident {
  id: string;
  trackingCode: string;
  reporterId: string;
  assignedAnalystId: string | null;
  title: string;
  category: string;
  severity: SeverityLevel;
  status: IncidentStatus;
  affectedSystem: string;
  campusLocation: string;
  description: string;
  iocNotes: string | null;
  resolutionSummary: string | null;
  createdAt: string;
  updatedAt: string;
  reporter?: Profile | null;
  assignedAnalyst?: Profile | null;
}

export interface IncidentUpdate {
  id: string;
  incidentId: string;
  actorId: string;
  updateType: 'Status Change' | 'Investigation Note' | 'Containment Action' | 'Resolution' | string;
  message: string;
  isInternalOnly: boolean;
  createdAt: string;
  actor?: Profile | null;
}

export interface SecurityAdvisory {
  id: string;
  title: string;
  severity: SeverityLevel;
  summary: string;
  recommendedAction: string;
  publishedAt: string;
}

export interface SocOverview {
  kpis: {
    openIncidents: number;
    criticalHighActive: number;
    avgResolveHours: number;
    totalReports: number;
  };
  incidents: Incident[];
  analysts: Profile[];
  advisories: SecurityAdvisory[];
}

export interface AnalyticsData {
  totals: {
    totalIncidents: number;
    openIncidents: number;
    resolvedCount: number;
    resolutionRate: number;
  };
  byCategory: Array<{ name: string; count: number }>;
  bySeverity: Array<{ name: string; count: number }>;
  byStatus: Array<{ name: string; count: number }>;
  byLocation: Array<{ name: string; count: number }>;
}
