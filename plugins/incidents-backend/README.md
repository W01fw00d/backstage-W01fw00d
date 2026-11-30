# Incidents backend

This backend plugin is registered in the workspace backend at
`packages/backend/src/index.ts` and is installed through the workspace package
dependency.

## Database naming

The incident database schema uses `snake_case` column names, while the
TypeScript store and API DTOs use `camelCase` properties. Knex identifier and
response hooks convert names between these conventions at the database
boundary, so store queries and returned records stay in `camelCase`.

## Development

Start the workspace backend with `yarn workspace backend start` to use it with
the frontend. This plugin can also be started in a standalone mode from this
package with `yarn start`; that mode is most convenient when developing the
backend plugin itself.

If you want to run the entire project, including the frontend, run `yarn start` from the root directory.

### HTTP request examples

The development requests are in
[`dev/mock-requests/incident.http`](./dev/mock-requests/incident.http). Start the
standalone backend with `yarn start` from this package, then use an HTTP client
that supports `.http` files, such as VS Code REST Client, to send the requests.
The standalone setup uses mock auth and sample catalog entities, so no token is
needed. Run the create request first; its response supplies the incident ID
used by the assignment and status-update requests.
