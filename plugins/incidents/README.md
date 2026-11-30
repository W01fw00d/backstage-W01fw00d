# incidents

Welcome to the incidents plugin!

_This plugin was created through the Backstage CLI_

## Getting started

Your plugin has been added to the app in this repository, meaning you'll be able
to access it by running `yarn start` in the root directory, and then navigating
to [/incidents](http://localhost:3000/incidents).

This plugin is built with Backstage's [frontend
system](https://backstage.io/docs/frontend-system/architecture/index), and you
can find more information about building plugins in the [plugin builder
documentation](https://backstage.io/docs/frontend-system/building-plugins/index).

You can also serve the plugin in isolation by running `yarn start` in the plugin directory.
This method of serving the plugin provides quicker iteration speed and a faster startup and hot reloads.
It is only meant for local development, and the setup for it can be found inside the [/dev](./dev) directory.
In this isolated app, the incidents page is the home page at
http://localhost:3000/. The workspace app continues to use `/incidents`.

To use the isolated app with the workspace backend, start the backend with
`yarn workspace backend start` and start this package in a second terminal with
`yarn workspace @internal/backstage-plugin-incidents start`. The dev app includes
the Catalog feature, and the plugin's `plugin://incidents` requests are resolved
through the backend discovery API. The workspace's `app-config.yaml` points
`backend.baseUrl` to `http://localhost:7007` by default.
