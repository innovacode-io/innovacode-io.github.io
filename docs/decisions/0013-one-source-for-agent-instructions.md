# 0013. Keep AGENTS.md and .agents/ as the one source of agent instructions

- Status: accepted
- Date: 2026-12-08
- Deciders: owner

## Context

The site is built and maintained with several coding assistants. Each reads instructions from a different file, and copies drift.

## Decision

`AGENTS.md` and `.agents/` are the source. `scripts/agents-sync.mjs` (vendored, excluded from ESLint and Prettier) generates `CLAUDE.md` (an `@AGENTS.md` import), `.gemini/settings.json` and the generated-files list for Claude Code, Cursor, Codex, Gemini CLI and Antigravity. `npm run agents:check` runs in CI. Nothing is generated under `.claude/` while there are no rules, commands or skills in `.agents/`. Details: [AGENT-SUPPORT.md](../AGENT-SUPPORT.md).

## Alternatives considered

| Option                         | Why not                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------ |
| One hand-written file per tool | The copies drift.                                                              |
| AGENTS.md only                 | Tools that do not read it (Claude Code, Gemini CLI) would see no instructions. |

## Consequences

- Edit the source and run `npm run agents:sync`; never edit generated files.
- Project rules stay in `AGENTS.md` (Project rules) until a rule needs a file scope.

## Revisit when

A tool is added or dropped, or rules need path-specific scopes.
