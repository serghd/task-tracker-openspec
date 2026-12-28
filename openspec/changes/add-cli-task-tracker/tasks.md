# Tasks

## 1. Project Setup

- [ ] 1.1 Convert `package.json` to ESM (`"type": "module"`), add `"engines": { "node": ">=24" }`, `bin` entry for `task-tracker`, and `start`/`test` scripts; verify `npm test` invokes `node --test` and `node -e "import('node:sqlite')"` succeeds on the local Node runtime
- [ ] 1.2 Create `bin/task-tracker.js` with a Node shebang and `src/errors.js` defining typed `AppError` codes (`VALIDATION`, `NOT_FOUND`, `CONFLICT`, `USAGE`, `STORAGE`) and exit-code mapping; verify `node bin/task-tracker.js --version` prints the package version and exits 0

## 2. Database Foundation

- [ ] 2.1 Implement `src/db.js` to resolve the database path (`$XDG_DATA_HOME`/`$HOME/.local/share` default), create parent directories, set WAL/busy_timeout/foreign_keys pragmas, and apply `user_version`-tracked migrations creating `tasks`, `task_tags`, `CHECK` constraints, and indexes; verify a test against a temporary directory confirms creation, idempotent reopen, and expected pragma values
- [ ] 2.2 Implement `src/tasks/repository.js` with parameterized create, getById, list (status/priority/tag/case-insensitive search with escaped LIKE, deterministic sort), update with `version` check, and delete, plus tag synchronization inside an explicit `BEGIN IMMEDIATE`/`COMMIT`/`ROLLBACK` transaction; verify repository tests against a temporary database cover CRUD, all filters, tag deduplication, and no partial writes on conflict

## 3. Domain Rules and CLI

- [ ] 3.1 Implement `src/tasks/service.js` for title/status/priority/due-date validation (real calendar dates), tag trimming and deduplication, UUIDv4 identifier generation, UTC ISO-8601 timestamps, and expected-version checks; verify unit tests cover blank titles, invalid enum values, `2026-02-30`, and stale-version conflicts
- [ ] 3.2 Implement `src/cli.js` argument parser (fixed flag allow-list, `--flag value` and `--flag=value`, `--db`, `TASK_TRACKER_DB` precedence, `--json`, `--help`, `--version`) and `src/commands.js` handlers for `add`, `list`, `show`, `update`, `done`, `delete`, `help`; verify CLI integration tests spawning the binary against a temporary database cover every command, output streams, and exit codes 0/1/2

## 4. Output, Documentation, and Integration Check

- [ ] 4.1 Implement `src/format.js` for human-readable task/list output and deterministic JSON rendering (object for single-task commands, array for `list`); verify tests assert stdout parses as JSON with `--json` and error text goes only to stderr on failure
- [ ] 4.2 Update `README.md` with installation, database configuration, and command/flag usage; verify each documented command runs successfully with `node bin/task-tracker.js --db <temp-file>`
- [ ] 4.3 Run `npm test` against the full suite and smoke-test the spec scenarios end to end; verify all tests pass and no HTTP server or authentication code is present
