# cli-interface Specification

## Purpose

Define the command-line commands, options, output, and exit behavior so users can add, list, complete, and delete tasks from a terminal with predictable feedback.

## Requirements

### Requirement: CLI commands
The system SHALL expose `add <title>`, `list`, `complete <id>`, and `delete <id>` commands, along with `help`, `--help`, and `--version`.

#### Scenario: Add command
- **WHEN** a user runs `add "Buy milk"`
- **THEN** a task is created and its identifier, title, and incomplete status are printed to stdout

#### Scenario: List command
- **WHEN** a user runs `list`
- **THEN** all tasks are printed to stdout with identifier, completion marker, and title

#### Scenario: Complete command
- **WHEN** a user runs `complete <id>`
- **THEN** the task is marked completed and a confirmation is printed to stdout

#### Scenario: Delete command
- **WHEN** a user runs `delete <id>`
- **THEN** the task is removed and a confirmation is printed to stdout

#### Scenario: Empty task list
- **WHEN** a user runs `list` with no stored tasks
- **THEN** stdout indicates there are no tasks and the process exits with code 0

### Requirement: Data file configuration
The system SHALL accept a global `--file <path>` option to select the JSON data file and SHALL use the `TASK_TRACKER_FILE` environment variable when `--file` is omitted.

#### Scenario: Explicit file option
- **WHEN** a command runs with `--file /tmp/my-tasks.json`
- **THEN** tasks are read from and written to that file

#### Scenario: Environment variable fallback
- **WHEN** `TASK_TRACKER_FILE` is set and `--file` is omitted
- **THEN** tasks are read from and written to the path from the environment variable

#### Scenario: Option precedence
- **WHEN** both `TASK_TRACKER_FILE` and `--file` are set
- **THEN** `--file` takes precedence

### Requirement: Help and version output
The system SHALL print usage instructions for `help` or `--help` and the package version for `--version`, exiting with code 0 without reading or creating the data file.

#### Scenario: Show help
- **WHEN** a user runs `help` or `--help`
- **THEN** the available commands and options are printed to stdout and the process exits with code 0

#### Scenario: Show version
- **WHEN** a user runs `--version`
- **THEN** the package version is printed to stdout and the process exits with code 0

### Requirement: Error reporting and exit codes
The system SHALL exit with code 0 on success, code 2 for usage errors (unknown command, unknown or missing flags, missing arguments), and code 1 for validation, not-found, or filesystem errors. Error messages SHALL be written to stderr and no success output SHALL be written to stdout.

#### Scenario: Unknown command
- **WHEN** a user runs an unrecognized command
- **THEN** an error is written to stderr and the process exits with code 2

#### Scenario: Missing command argument
- **WHEN** a user runs `add` without a title or `complete` without an identifier
- **THEN** an error is written to stderr and the process exits with code 2

#### Scenario: Task not found
- **WHEN** a user runs `complete` or `delete` with an unknown identifier
- **THEN** an error is written to stderr and the process exits with code 1

#### Scenario: Filesystem failure
- **WHEN** the data file cannot be read or written
- **THEN** an error is written to stderr and the process exits with code 1
