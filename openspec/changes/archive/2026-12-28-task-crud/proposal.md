# Proposal

## Why

The project is a greenfield stub with no working application, and the user needs a minimal local CLI task tracker written in TypeScript that stores tasks in a plain JSON file. This delivers the four essential operations without a database server, web layer, or framework overhead.

## What Changes

- Add a TypeScript CLI with `add <title>`, `list`, `complete <id>`, and `delete <id>` commands, plus `--help` and `--version`.
- Represent each task as an immutable UUID identifier, a non-empty text title, and a completion flag.
- Persist tasks in a local JSON file that is created on first use and reloaded on each invocation, with a configurable file path.
- Keep business logic and JSON file storage in modules independent of argument parsing and console output.
- Validate user input and handle malformed data files and filesystem errors with clear messages and non-zero exit codes.
- Replace the failing `npm test` stub with a Vitest test suite covering business logic, storage, and CLI behavior.
- Update `package.json` for TypeScript, build/run scripts, and the CLI entry point; document usage in `README.md`.
- Out of scope: HTTP API, authentication, Docker, external databases, and extra task fields (priority, due dates, tags).

## Capabilities

### New Capabilities
- `task-management`: Task model, UUID generation, add/list/complete/delete business rules, validation, and durable local JSON storage with error handling.
- `cli-interface`: Command and flag parsing, help/version output, task rendering, error reporting, and exit codes.

### Modified Capabilities
None.

## Impact

- New `src/` modules split into business logic/storage (`src/tasks/`) and CLI layer (`src/cli.ts`, `src/format.ts`), with compiled output in `dist/` and an executable bin entry.
- `package.json`: convert to ESM, add dev dependencies (`typescript`, `tsx`, `vitest`, `@types/node`), add `build`, `typecheck`, `start`, and `test` scripts, and declare `bin`.
- `README.md`: installation and CLI usage.
- Existing `add-cli-task-tracker` change proposes a conflicting SQLite/plain-JavaScript design; that change is left untouched and should be superseded or archived before applying this one.
