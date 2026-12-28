# Design

## Context

Greenfield repository containing only `README.md`, a CommonJS stub `package.json` (`"type": "commonjs"`, `main: index.js`, failing `test` script, no dependencies), and OpenSpec scaffolding with no configured project context or specs. Verified local runtime: Node.js v24.17.0 with npm 11.13.0; the npm registry is reachable (`typescript` 7.1.2, `vitest` 5.1.2, `tsx` 4.23.16, `@types/node` 26.6.12 available). See proposal.md for motivation and `specs/*/spec.md` for the behavior contract.

## Goals / Non-Goals

**Goals:**
- Four commands only: add, list, complete, delete, plus help/version.
- Business logic and storage fully independent of argument parsing and console output, so each is testable in isolation with Vitest.
- Small dependency footprint: only TypeScript toolchain and Vitest as dev dependencies, zero runtime dependencies.

**Non-Goals:**
- HTTP API, authentication, Docker, external databases, or locking across processes.
- Extra task metadata, filtering, editing titles, JSON output mode, or a TUI.

## Decisions

### TypeScript toolchain
Convert `package.json` to ESM (`"type": "module"`, `"engines": { "node": ">=24" }`) and add dev dependencies `typescript`, `tsx`, `vitest`, and `@types/node@^24` (matching the verified runtime). `tsconfig.json` uses `strict: true`, `module: "NodeNext"`, `moduleResolution: "NodeNext"`, `target: "ES2022"`, `rootDir: "src"`, `outDir: "dist"`. Scripts: `build` (`tsc`), `typecheck` (`tsc --noEmit`), `start` (`tsx src/cli.ts`), `test` (`vitest run`). The `bin` entry points at `dist/cli.js` with a shebang preserved from `src/cli.ts`.

*Alternatives:* Node 24 native type stripping would remove `tsx` and `tsc`, but requires extension-aware imports and forgoes compile-time typechecking; compiling with `tsc` plus `tsx` for local execution is conventional and keeps the build deterministic. Vitest 5 requires Node `^22.12 || ^24 || >=26`, satisfied by the local runtime.

### Module boundaries

```
src/cli.ts             argv parsing, command dispatch, exit codes, stderr/stdout
src/format.ts          human-readable task rendering
src/errors.ts          typed errors (ValidationError, NotFoundError, StorageError, UsageError)
src/tasks/types.ts     Task interface and TaskStore port
src/tasks/service.ts   addTask, listTasks, completeTask, deleteTask (pure business rules)
src/tasks/json-store.ts load/save JSON file, path resolution, data validation
```

`service.ts` accepts a `TaskStore` (`load(): Task[]`, `save(tasks: Task[]): void`) and never imports filesystem or console APIs; unit tests inject an in-memory store. `cli.ts` composes `JsonTaskStore` + `TaskService` and maps `errors.ts` codes to exit codes (0 success, 2 `UsageError`, 1 all other errors). This satisfies the required separation without introducing classes, DI containers, or frameworks.

*Alternatives:* A single `cli.ts` with inline file reads would be fewer files but makes business rules and filesystem handling impossible to test independently; a repository/entity/use-case layered architecture adds unnecessary complexity for four operations.

### Data format and UUIDs
The JSON file holds a top-level array of flat objects: `[{ "id": "<uuid>", "title": "...", "completed": false }]`. Identifiers are UUIDv4 strings from `node:crypto.randomUUID()`. Titles are trimmed and checked for non-emptiness in the service before saving. On load, the store validates that the parsed value is an array of records with string `id`, non-empty string `title`, and boolean `completed`; invalid content raises `StorageError` (or a distinct data error) without modifying the file.

*Alternatives:* A versioned envelope (`{ version, tasks }`) supports future migrations but adds parsing logic not needed now; sequential integer IDs conflict with the explicit UUID requirement.

### File path and atomic writes
Default file path is `tasks.json` in the current working directory, overridden by `TASK_TRACKER_FILE` and then `--file <path>`. Parent directories of a custom path are created with `mkdirSync(dirname(path), { recursive: true })`; failures surface as `StorageError`. Saves write to a temporary file in the same directory and `renameSync` it over the target; on any error the temporary file is removed, leaving the previous content intact. A missing file is treated as `[]` on load.

*Alternatives:* Direct `writeFileSync` is simpler but can truncate or corrupt the file if the process fails mid-write or the disk is full.

### Testing
Vitest unit tests for `service.ts` (with in-memory store) and `json-store.ts` (with temp directories): CRUD behavior, blank titles, duplicate titles, UUID validity, completion idempotency, persistence across loads, malformed JSON, and unwritable paths. CLI tests execute the built `dist/cli.js` via `execFileSync`/`spawnSync` with a temp `--file` to verify output and exit codes.

## Risks / Trade-offs

- [Risk] Concurrent CLI processes overwrite each other's changes (last writer wins) → Mitigation: document single-process/single-user scope; atomic rename prevents corrupted files, though not lost updates. File locking is deliberately out of scope.
- [Risk] `dist/` must be built before the `bin` entry works → Mitigation: add a `prepublishOnly`/`prepare`-style build step or run `npm run build` as part of verification; `npm start` uses `tsx` directly without a build.
- [Risk] Plain-array JSON has no schema version → Mitigation: validation on load rejects unexpected shapes clearly; a future change can introduce a versioned envelope with a migration.
- [Risk] `--file` path pointing at a directory or read-only location fails → Mitigation: map `ENOENT`, `EACCES`, `EISDIR`, `ENOSPC`, and JSON parse errors to clear `StorageError` messages on stderr with exit code 1.

## Migration Plan

Greenfield: no existing data or deployed users. Delete `tasks.json` to reset state. The earlier in-flight `add-cli-task-tracker` change (SQLite/plain JavaScript) must be superseded or archived before applying this change to avoid conflicting plans.

## Open Questions

None.
