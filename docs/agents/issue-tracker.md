# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

The repository is `W01fw00d/backstage-W01fw00d`.

## Conventions

- **Create an issue**: `gh issue create --repo W01fw00d/backstage-W01fw00d --title "..." --body "..."`
- **Read an issue**: `gh issue view <number> --repo W01fw00d/backstage-W01fw00d --json number,title,body,labels,comments`
- **List issues**: `gh issue list --repo W01fw00d/backstage-W01fw00d --state open --json number,title,body,labels,comments`
- **Comment on an issue**: `gh issue comment <number> --repo W01fw00d/backstage-W01fw00d --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --repo W01fw00d/backstage-W01fw00d --add-label "..."` / `--remove-label "..."`
- **Close**: post the explanation with `gh issue comment`, then `gh issue close <number> --repo W01fw00d/backstage-W01fw00d`
- **Make an issue a sub-issue**: use `gh issue create --parent <parent>` or `gh issue edit <parent> --add-sub-issue <child>` with gh 2.94+, or link the child with `Part of #<parent>` where sub-issues are unavailable.
- **Blocking**: use native issue dependencies when available. Otherwise put `Blocked by: #<n>, #<n>` at the top of the child body. A ticket is unblocked when every blocker is closed.

File issues only into `W01fw00d/backstage-W01fw00d`. In a fork, verify `gh repo view --json nameWithOwner` before the first issue create.

## Pull requests as a triage surface

**PRs as a request surface: no.**

Set this flag to `yes` only if this repo intends to treat external pull requests as feature requests. `/triage` then reads pull requests alongside issues using the `gh pr` equivalents.
