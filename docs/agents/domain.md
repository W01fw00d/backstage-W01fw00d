# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- `GLOSSARY.md` at the repo root, if it exists
- `docs/adr/`, for ADRs that touch the area being worked in

If these files do not exist, proceed silently. Do not flag their absence or suggest creating them upfront. `/domain-modeling` creates them lazily when terms or decisions actually get resolved.

## File structure

This is a single-context repository:

```
/
├── GLOSSARY.md
├── docs/
│   ├── agents/
│   └── adr/
└── packages/
```

## Use the glossary's vocabulary

When output names a domain concept, use the term as defined in `GLOSSARY.md`. If a concept is not in the glossary, reassess whether it uses project language or represents a real vocabulary gap to resolve with `/domain-modeling`.

## Flag ADR conflicts

If output contradicts an existing ADR, surface it explicitly rather than silently overriding the decision.
