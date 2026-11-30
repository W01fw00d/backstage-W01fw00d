import { createDevApp } from '@backstage/frontend-dev-utils';
import catalogPlugin from '@backstage/plugin-catalog/alpha';

import { incidentsPlugin, page } from '../src/plugin';

const devPlugin = incidentsPlugin.withOverrides({
  extensions: [page.override({ params: { path: '/' } })],
});

createDevApp({ features: [catalogPlugin, devPlugin] });
