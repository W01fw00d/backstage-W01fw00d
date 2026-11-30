export const INCIDENT_STATUS_OPEN = 'Open' as const;
export const INCIDENT_STATUS_ACKNOWLEDGED = 'Acknowledged' as const;
export const INCIDENT_STATUS_RESOLVED = 'Resolved' as const;

export const INCIDENT_STATUSES = [
  INCIDENT_STATUS_OPEN,
  INCIDENT_STATUS_ACKNOWLEDGED,
  INCIDENT_STATUS_RESOLVED,
] as const;

export const INCIDENT_SEVERITIES = [
  'Low',
  'Medium',
  'High',
  'Critical',
] as const;

export const INCIDENTS_TABLE_NAME = 'incidents';
