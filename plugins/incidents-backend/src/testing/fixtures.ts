import { mockCredentials } from '@backstage/backend-test-utils';
import type { Incident } from '../types';

export const mockIncident: Incident = {
  id: '123',
  componentRef: 'component:default/payments',
  assigneeRef: null,
  status: 'Open',
  reporterRef: mockCredentials.user().principal.userEntityRef,
  title: 'Payment requests failing',
  description: 'Checkout requests return 500 responses.',
  severity: 'High',
  createdAt: '2026-11-30T18:00:00.000Z',
  updatedAt: '2026-11-30T18:00:00.000Z',
};
