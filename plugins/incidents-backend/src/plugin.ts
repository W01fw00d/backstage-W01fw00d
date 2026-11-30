import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { createRouter } from './router';
import { incidentStoreServiceRef } from './services/IncidentStore';

/**
 * incidentsPlugin backend plugin
 *
 * @public
 */
export const incidentsPlugin = createBackendPlugin({
  pluginId: 'incidents',
  register(env) {
    env.registerInit({
      deps: {
        httpAuth: coreServices.httpAuth,
        httpRouter: coreServices.httpRouter,
        incidentStore: incidentStoreServiceRef,
      },
      async init({ httpAuth, httpRouter, incidentStore }) {
        httpRouter.use(
          await createRouter({
            httpAuth,
            incidentStore,
          }),
        );
      },
    });
  },
});
