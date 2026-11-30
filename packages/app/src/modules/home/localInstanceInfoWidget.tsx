import { MarkdownContent } from '@backstage/core-components';
import { HomePageWidgetBlueprint } from '@backstage/plugin-home-react/alpha';

const content = `
## Example Backstage Instance

This Backstage instance is an example environment for local testing and
exploration. Use it to try out the catalog, software templates, and other
Backstage features.

The content and configuration here are intended for experimentation, not
as a production service.
`;

export const localInstanceInfoWidget = HomePageWidgetBlueprint.make({
  name: 'local-instance-info',
  params: {
    name: 'LocalInstanceInfo',
    title: 'About This Instance',
    description: 'Information about this local example Backstage instance',
    components: async () => ({
      Content: () => <MarkdownContent content={content} />,
    }),
  },
});
