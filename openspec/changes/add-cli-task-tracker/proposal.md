# Proposal

## Why

The repository is a greenfield Node.js project with no application code, and there is no way to record, track, and complete tasks locally from the terminal. A small, dependency-light CLI gives a fast, offline-first task tracker that can be used immediately and tested without standing up a server.

## What Changes

- Add a local CLI application for creating, listing, viewing, updating, completing, and deleting tasks.
- Persist tasks in a local SQLite database file with a configurable location (`--db` flag or `TASK_TRACKER_DB` environment variable).
- Support task fields: id, title, description, status (`todo`, `in_progress`, `done`), priority (`low`, `medium`, `high`), due date, tags, created/updated timestamps, and an optimistic concurrency version.
- Support listing with status/priority/tag filters, text search, sorting, and optional JSON output for scripting.
- Provide `--help`, `--version`, clear validation errors, and stable exit codes.
- Add automated tests using the built-in Node.js test runner against temporary databases.
- Switch `package.json` to ESM and add an executable bin entry point.
- Out of scope: HTTP endpoints, authentication, multi-user support, syncing, and remote databases.

## Capabilities

### New Capabilities
- `task-management`: Task data model, validation, SQLite persistence, CRUD operations, status transitions, filtering, and concurrency protection.
- `cli-interface`: Command and flag parsing, help/version output, result formatting (human-readable and JSON), error reporting, and exit codes.

### Modified Capabilities
None.

## Impact

- New `src/` layout (CLI entry point, command handlers, domain rules, SQLite repository, migrations).
- `package.json`: ESM (`"type": "module"`), `bin` entry, Node `>=24` engine constraint, scripts for start/test.
- `README.md`: installation and CLI usage documentation.
- Zero runtime npm dependencies; relies on Node.js built-ins (`node:sqlite`, `node:crypto`, `node:test`, `node:assert`).
- Requires Node.js 24 or newer for `node:sqlite`.
