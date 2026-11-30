# Incident Management Plugin Design

## Purpose

Build a learning-focused Backstage plugin for reporting and triaging incidents
against catalog Components. The project is a small end-to-end feature intended
to exercise Backstage's current frontend and backend systems.

## Learning goals

- Create and wire separate frontend and backend plugin packages.
- Add a global frontend page and a Component entity-page extension.
- Connect the frontend to a backend API through a plugin API client.
- Develop the frontend plugin in isolation with a hot-reloading dev app.
- Use backend services for authentication, catalog integration, and database
  access.
- Persist domain data with the Backstage database service and migrations.
- Test frontend flows, backend routes, and persistence behavior.

## Package boundaries

Create separate frontend and backend packages under `plugins/`.

The backend package owns the public, types-only DTO contract used by the
frontend. The frontend may import those types, but must not import backend
runtime code. Use string-literal unions for shared values such as status and
severity so the contract does not require runtime enum imports.

The backend exposes a small REST API through its Backstage backend router. The
frontend defines a Backstage API client and uses the discovery and fetch APIs
to call it. Do not hard-code the backend URL or use raw fetch throughout UI
components. The DTO types are manually maintained; this version does not use
OpenAPI or generated clients.

## User experience

Provide two views over the same incident records:

- A global triage page, defaulting to Open and Acknowledged incidents, with
  filters for status, severity, Component, and assignee. Resolved incidents
  remain accessible by selecting that status.
- An incidents panel on each catalog Component page, showing incidents for
  that Component.

Creation is available from both surfaces. The Component page preselects and
locks its Component. The global page requires the user to select a catalog
Component. Both surfaces use the same form and backend API.

The frontend uses Backstage's Catalog API to load Component and User choices.
The backend validates submitted Component and User references through its
catalog service.

## HTTP API

- `GET /incidents` lists incidents and supports status, severity, Component,
  and assignee filters. With no status filter, the backend returns all
  statuses. The global queue explicitly requests Open and Acknowledged by
  default; users can select Resolved to view resolved records.
- `POST /incidents` creates an incident.
- `PATCH /incidents/:id` updates assignment or status only. An omitted
  `assignee` means unchanged; `assignee: null` clears it.

List responses use bounded limit/offset pagination and include a total count.
The default ordering is most recently updated first, with a stable ID
tie-breaker. Errors use appropriate HTTP status codes and a JSON body with a
stable error code and human-readable message.

## Incident model

Each incident belongs to exactly one catalog Component and contains:

- Title and required description.
- Required severity: Low, Medium, High, or Critical.
- Status: Open, Acknowledged, or Resolved.
- Reporter, represented by a canonical Backstage User entity reference.
- Optional assignee, represented by a canonical Backstage User entity
  reference.
- Server-generated creation and update timestamps.

Derive the reporter from the authenticated request identity. Offer catalog
Users as assignee choices. Validate Component and User references when writing
incidents. If a Component is removed from the catalog later, retain its
incidents and display the Component reference as unresolved.

## Lifecycle and access

The only allowed status transitions are:

```text
Open -> Acknowledged -> Resolved
```

All authenticated users have equal access to create incidents and update
assignment or status. After creation, the Component, title, description,
severity, and reporter are immutable. Do not support deletion or reopening.

Assignment can be changed or cleared at any time. Status transitions are
checked atomically against the current status; stale or invalid transitions
return HTTP 409. Assignment updates are last-write-wins.

Do not add an ownership-aware permission model, comments, an activity history,
Backstage notifications, or external paging integrations in this version.
`updatedAt` changes when assignment or status changes; only the current record
state is retained.

The Guest provider is allowed to mutate incidents too. This plugin is
explicitly for local learning and demo use: Guest is a shared identity, so
reporter attribution is not individual, and anyone who can access the app can
make changes. Do not treat this access model as production-ready.

## Persistence and catalog integration

Persist incidents through Backstage's backend database service and migrations,
using the database configured for the environment. Do not access database
files or connections directly from the frontend.

Write portable migrations that work with the configured SQLite and PostgreSQL
databases. Focused persistence tests use SQLite; do not add a PostgreSQL test
service in this version.

Use catalog data to select and validate Component and User references. Keep
incident records if a referenced Component is removed after creation.

## Development workflow

The frontend package includes a `dev/` app using Backstage's `createDevApp`
helper. Starting the frontend package should run the plugin in an isolated
Backstage app with hot reloading. Include the Catalog feature and any other
frontend features required by the plugin.

For end-to-end development against real data, run the workspace backend with
the incidents backend plugin registered and configure the dev app to use that
local backend. This allows the global page and Component panel to be exercised
against the real API and catalog; backend and frontend package tests remain
separate.

Follow the [Backstage frontend plugin dev server guide](https://backstage.io/docs/frontend-system/building-plugins/index/#running-a-dev-server).

## Verification

- Backend tests cover route behavior and persistent incident operations.
- Frontend tests cover the create, global-list, and Component-panel flows with
  the plugin API mocked.
- Run type checking and builds for the affected packages.
- Defer browser end-to-end tests until the vertical slice is stable.
