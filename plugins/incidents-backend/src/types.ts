export const INCIDENT_STATUSES = ['Open', 'Acknowledged', 'Resolved'] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const INCIDENT_SEVERITIES = [
  'Low',
  'Medium',
  'High',
  'Critical',
] as const;
export type IncidentSeverity = (typeof INCIDENT_SEVERITIES)[number];

export interface Incident {
  id: string;
  componentRef: string;
  assigneeRef: string | null;
  status: IncidentStatus;
  reporterRef: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  createdAt: string;
  updatedAt: string;
}

export interface IncidentListResponse {
  items: Incident[];
  total: number;
  limit: number;
  offset: number;
}

export interface CreateIncidentRequest {
  componentRef: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
}

export interface UpdateIncidentRequest {
  assigneeRef?: string | null;
  status?: IncidentStatus;
  expectedStatus?: IncidentStatus;
}
