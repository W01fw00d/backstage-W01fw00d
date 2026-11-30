## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `W01fw00d/backstage-W01fw00d`. See `docs/agents/issue-tracker.md`.

### Triage labels

Triage uses `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Domain documentation uses a single-context layout. See `docs/agents/domain.md`.

## Generated Backstage data

`packages/backend/data/` contains runtime SQLite databases. For ordinary source-code tasks, work from the source and configuration files; leave the database files unopened and out of context. Inspect or query them only when the user explicitly asks for database-level work.
