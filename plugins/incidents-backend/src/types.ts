export type IncidentStatus = 'Open' | 'Acknowledged' | 'Resolved';

export type IncidentSeverity = 'Low' | 'Medium' | 'High' | 'Critical';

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
}
