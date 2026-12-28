# Design

## Context

Greenfield repository: only `README.md`, a CommonJS stub `package.json` (no dependencies, no tests), and OpenSpec scaffolding. Local Node.js runtime is v24.17.0 with built-in `node:sqlite` (SQLite 3.53.0, `DatabaseSync`), `node:crypto`, and `node:test`. Verified defaults for `DatabaseSync`: `foreign_keys = 1`, `busy_timeout = 0`, `synchronous = 2` (FULL). No HTTP server or authentication is wanted; see proposal.md for motivation and `specs/*/spec.md` for the behavior contract.

## Goals / Non-Goals

**Goals:**
- Zero runtime dependencies and no build step: run directly with `node` on Node.js 24+.
- Clean separation between argument parsing, task rules, persistence, and output so each layer is unit-testable.
- Predictable error codes and machine-readable output suitable for shell scripts.

**Non-Goals:**
- HTTP API, authentication, multi-user ownership, sync, or remote databases.
- Interactive TUI, plugins, or custom query language.
- Supporting Node.js versions older than 24 (no `node:sqlite`).

## Decisions

### Runtime and module format
Use ESM (`"type": "module"`), plain `.js` files, `"engines": { "node": ">=24" }`, and a `bin` entry (`task-tracker` -> `bin/task-tracker.js` with a `#!/usr/bin/env node` shebang). Tests use `node --test`.

*Alternatives:* TypeScript with native type stripping would add types without a build step but introduces a syntax/tooling dependency for a small codebase; CommonJS would preserve the stub but conflicts with modern ESM examples and Node docs. Both rejected for simplicity.

### Storage engine
Use `node:sqlite` (`DatabaseSync`) with a single file-backed SQLite database. Configure on open:
- `PRAGMA journal_mode = WAL;` for concurrent readers and safer crash behavior.
- `PRAGMA busy_timeout = 5000;` because the Node 24 default is `0`, which fails immediately on write contention.
- `PRAGMA foreign_keys = ON;` (already default on this runtime, set explicitly for portability).
- Keep `synchronous = FULL` (default): safe against power loss, and CLI write volume is low.
- Explicit `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK` helper for multi-statement writes, since `node:sqlite` has no `.transaction()` wrapper.

Default database path: `$XDG_DATA_HOME/task-tracker/tasks.db` or `$HOME/.local/share/task-tracker/tasks.db`, overridden by `TASK_TRACKER_DB` and then `--db <path>`. Create the parent directory on demand.

*Alternatives:* `better-sqlite3` adds a native addon and install/build step; JSON files lack transactional integrity and indexed filtering; PostgreSQL requires a running server, violating the local-tool goal.

### Schema and migrations
Versioned SQL migrations tracked with `PRAGMA user_version`, applied at startup. Initial migration creates:
- `tasks(id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT, status TEXT NOT NULL, priority TEXT NOT NULL, due_date TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1)` with `CHECK` constraints for non-blank title, allowed status and priority values, and `due_date IS NULL OR date(due_date) = due_date`.
- `task_tags(task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, tag TEXT NOT NULL, PRIMARY KEY (task_id, tag))` with an index on `tag` for tag filtering.
- Indexes on `status`, `priority`, `created_at`, and `due_date` for common listing queries.

Tags are stored normalized in `task_tags`, not as a JSON blob, so tag filtering and uniqueness are enforced by SQL. Identifiers are UUIDv4 from `crypto.randomUUID()`; timestamps are UTC ISO-8601 strings.

### Layered architecture

```
bin/task-tracker.js  (shebang, calls run(argv))
        |
src/cli.js           (argv parsing, dispatch, exit codes)
        |
src/commands.js      (command handlers, load/store db per invocation)
        |
src/tasks/service.js (validation, status/due-date/tag rules, version checks)
        |
src/tasks/repository.js (parameterized SQL, transactions, row mapping)
        |
src/db.js            (open, pragmas, migrations)
src/format.js        (human text and JSON rendering)
src/errors.js        (typed AppError with code -> exit code mapping)
```

Service and formatting functions take explicit inputs and return values; only `commands.js` touches the database and streams. Validation and conflict checks use expected `version` in `UPDATE ... WHERE id = ? AND version = ?`, mapping zero affected rows to a `CONFLICT` or `NOT_FOUND` error based on whether the row exists.

*Alternatives:* A single-file script would be shorter but couples parsing, SQL, and formatting; introducing `commander` or `yargs` would add dependencies for a small fixed command grammar.

### CLI parsing and exit codes
Hand-rolled parser supporting `--flag value`, `--flag=value`, and boolean flags (`--json`, `--help`, `--version`) with a fixed allow-list per command. Unknown commands/flags and missing required arguments yield exit code 2; `VALIDATION`, `NOT_FOUND`, `CONFLICT`, and `STORAGE` errors yield exit code 1; success yields 0. All errors go to stderr, all results to stdout.

### Testing strategy
`node:test` + `node:assert/strict`: unit tests for parsing, validation, and formatting; integration tests that spawn the CLI against a temporary database directory (created and removed per test) to verify persistence, filters, JSON output, and exit codes.

## Risks / Trade-offs

- [Risk] `node:sqlite` is stability 1.2 (release candidate) on Node 24; `DatabaseSync` is renamed to `Database` in Node 26.11 → Mitigation: pin `"engines": { "node": ">=24" }`, encapsulate the import in `src/db.js`, and update on a deliberate Node upgrade.
- [Risk] `DatabaseSync` is synchronous, so slow queries block the process → Mitigation: queries are indexed and bounded by CLI scope; no long-lived server shares the event loop.
- [Risk] Concurrent CLI invocations can hit `SQLITE_BUSY` → Mitigation: `busy_timeout = 5000`, `BEGIN IMMEDIATE` for writes, and optimistic version checks.
- [Risk] Untrusted `--db` path or malformed existing database file → Mitigation: create parent directories on demand and map SQLite errors to a clear `STORAGE` error with exit code 1.
- [Risk] Case-insensitive search with user-supplied `%` or `_` wildcards → Mitigation: escape LIKE metacharacters and use `ESCAPE '\'` in parameterized queries.

## Migration Plan

Greenfield project with no existing data or deployed consumers. On first run, migrations create the database automatically; there is no rollback step beyond deleting the local database file. Future schema changes add ordered migration files and increment `user_version`.

## Open Questions

None.
