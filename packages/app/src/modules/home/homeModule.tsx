import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { gettingStartedWidget } from './gettingStartedWidget';
import { localInstanceInfoWidget } from './localInstanceInfoWidget';

export const homeModule = createFrontendModule({
  pluginId: 'home',
  extensions: [gettingStartedWidget, localInstanceInfoWidget],
});
