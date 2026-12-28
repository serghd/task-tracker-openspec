# Tasks

## 1. Project Tooling Setup

- [x] 1.1 Convert `package.json` to ESM (`"type": "module"`), set `"engines": { "node": ">=24" }`, add `bin` pointing to `dist/cli.js`, add `build`, `typecheck`, `start`, and `test` scripts, add dev dependencies `typescript`, `tsx`, `vitest`, and `@types/node@^24`, create `tsconfig.json` (`strict`, `NodeNext`, `src` to `dist`) and `.gitignore` (`node_modules`, `dist`, `tasks.json`); verify `npm install` succeeds and `npx vitest --version` reports the installed version

## 2. Business Logic

- [x] 2.1 Create `src/tasks/types.ts`, `src/errors.ts`, and `src/tasks/service.ts` implementing `addTask`, `listTasks`, `completeTask`, and `deleteTask` against a `TaskStore` interface using `node:crypto.randomUUID()`, title trimming/validation, completion idempotency, and `ValidationError`/`NotFoundError`; add Vitest unit tests in `src/tasks/service.test.ts` using an in-memory store covering UUID validity, blank titles, duplicate titles, completion, and deletion; verify `npx vitest run src/tasks/service.test.ts` passes

## 3. JSON File Storage

- [x] 3.1 Create `src/tasks/json-store.ts` implementing load/save of a flat task array, shape validation on load, missing-file handling, parent directory creation, atomic temp-file-plus-rename writes, and `StorageError` mapping for malformed JSON and filesystem failures; add Vitest tests in `src/tasks/json-store.test.ts` using temporary directories covering first run, persistence across loads, corrupted files, nested custom paths, and unwritable destinations; verify `npx vitest run src/tasks/json-store.test.ts` passes

## 4. CLI Interface and Integration Check

- [x] 4.1 Create `src/format.ts` and `src/cli.ts` for `add`, `list`, `complete`, `delete`, `help`/`--help`, `--version`, and `--file` (with `TASK_TRACKER_FILE` fallback and `--file` precedence), mapping errors to stderr and exit codes 0/1/2 without touching the data file for help/version; add Vitest CLI integration tests spawning `dist/cli.js` against temporary files; verify `npm run build && npx vitest run src/cli.test.ts` passes
- [x] 4.2 Update `README.md` with installation, build, and command/flag usage; verify each documented command runs successfully via `node dist/cli.js --file <temp-file>`
- [x] 4.3 Run `npm run typecheck`, `npm run build`, and `npm test`; verify all checks pass and the project contains no HTTP server, authentication, or external database code
