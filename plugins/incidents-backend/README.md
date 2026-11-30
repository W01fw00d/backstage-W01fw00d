# Incidents backend

This backend plugin is registered in the workspace backend at
`packages/backend/src/index.ts` and is installed through the workspace package
dependency.

## Development

Start the workspace backend with `yarn workspace backend start` to use it with
the frontend. This plugin can also be started in a standalone mode from this
package with `yarn start`; that mode is most convenient when developing the
backend plugin itself.

If you want to run the entire project, including the frontend, run `yarn start` from the root directory.
