# task-tracker-openspec

A local command-line task tracker written in TypeScript with JSON file persistence.

## Requirements

- Node.js 24 or newer

## Installation

```bash
npm install
npm run build
```

Run directly without building:

```bash
npm start -- <command> [options]
```

Or after building:

```bash
node dist/cli.js <command> [options]
```

## Commands

| Command | Description |
| --- | --- |
| `add <title>` | Add a new incomplete task with a generated UUID |
| `list` | List all tasks in insertion order |
| `complete <id>` | Mark a task as completed |
| `delete <id>` | Delete a task by its UUID |
| `help`, `--help` | Show usage information |
| `--version` | Show the package version |

## Options

| Option | Description |
| --- | --- |
| `--file <path>` | Path to the JSON data file (default: `tasks.json` in the current directory) |
| `--help`, `-h` | Show usage information |
| `--version`, `-v` | Show the package version |

`TASK_TRACKER_FILE` sets the default data file path when `--file` is omitted; `--file` takes precedence. The file is created on first use and tasks persist between runs.

## Example

```bash
node dist/cli.js add "Buy milk"
node dist/cli.js list
node dist/cli.js complete <id>
node dist/cli.js delete <id>
```

## Exit codes

- `0`: success
- `1`: validation, task-not-found, or filesystem/data error
- `2`: usage error (unknown command or option, missing argument)

Errors are written to stderr.

## Development

```bash
npm run typecheck
npm run build
npm test
```
