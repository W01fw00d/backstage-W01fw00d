import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { createRouter } from './router';
import { incidentStoreServiceRef } from './services/IncidentStore';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';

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
        catalog: catalogServiceRef,
      },
      async init({ httpAuth, httpRouter, incidentStore, catalog }) {
        httpRouter.use(
          await createRouter({
            httpAuth,
            incidentStore,
            catalog,
          }),
        );
      },
    });
  },
});
