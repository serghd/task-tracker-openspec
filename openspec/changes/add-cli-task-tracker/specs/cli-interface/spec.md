# Spec Delta

## Purpose

Define the command-line surface of the task tracker, including commands, flags, output formats, help, and error reporting, so the tool is predictable for interactive use and shell scripting.

## ADDED Requirements

### Requirement: CLI commands
The system SHALL provide `add`, `list`, `show`, `update`, `done`, and `delete` commands, plus `help` and `--version`, mapping each to the corresponding task operation.

#### Scenario: Add a task
- **WHEN** a user runs `add <title>`
- **THEN** a task is created with that title and its record is output

#### Scenario: Complete a task
- **WHEN** a user runs `done <id>`
- **THEN** the task's status is set to `done` and its updated record is output

#### Scenario: Delete a task
- **WHEN** a user runs `delete <id>`
- **THEN** the task is permanently removed and a confirmation is output

### Requirement: Command options
The system SHALL accept a global `--db <path>` option and `--json` output option, and command-specific options for title, description, status, priority, due date, tags, filters, and expected version. Environment variable `TASK_TRACKER_DB` SHALL provide the default database path when `--db` is not given.

#### Scenario: Override database path
- **WHEN** a user runs a command with `--db /tmp/my-tasks.db`
- **THEN** the command operates on that database file

#### Scenario: Environment database path
- **WHEN** `TASK_TRACKER_DB` is set and `--db` is omitted
- **THEN** the command operates on the path from the environment variable

#### Scenario: Flag precedence
- **WHEN** both `TASK_TRACKER_DB` and `--db` are set
- **THEN** `--db` takes precedence

### Requirement: Output formats
The system SHALL output human-readable text by default and structured JSON when `--json` is specified. Single-task commands SHALL output one JSON object, `list` SHALL output a JSON array, and errors SHALL never be written to stdout as successful results.

#### Scenario: Human-readable list
- **WHEN** a user runs `list` without `--json`
- **THEN** matching tasks are displayed in a readable form including identifier, status, priority, and title

#### Scenario: Machine-readable output
- **WHEN** a user runs `add`, `show`, `update`, or `done` with `--json`
- **THEN** stdout contains a single valid JSON object representing the task

#### Scenario: Machine-readable list
- **WHEN** a user runs `list --json`
- **THEN** stdout contains a valid JSON array of matching task objects

### Requirement: Help and version
The system SHALL display usage documentation for `help` or `--help` and the installed version for `--version`, both exiting successfully without creating or modifying a database file.

#### Scenario: Request help
- **WHEN** a user runs `help` or `--help`
- **THEN** available commands and options are printed to stdout and the process exits with code 0

#### Scenario: Request version
- **WHEN** a user runs `--version`
- **THEN** the package version is printed to stdout and the process exits with code 0

### Requirement: Usage errors and exit codes
The system SHALL exit with code 0 on success, code 2 on invalid command/flag usage or missing required arguments, and code 1 on operational errors such as not found, validation failure, conflict, or storage failure. Error messages SHALL be written to stderr.

#### Scenario: Unknown command
- **WHEN** a user runs an unrecognized command
- **THEN** an error message is written to stderr and the process exits with code 2

#### Scenario: Missing required argument
- **WHEN** a user runs `add` without a title or `show` without an identifier
- **THEN** an error message is written to stderr and the process exits with code 2

#### Scenario: Operational failure
- **WHEN** a requested task identifier is not found or an update conflicts
- **THEN** an error message is written to stderr and the process exits with code 1

#### Scenario: JSON error handling
- **WHEN** `--json` is set and a command fails
- **THEN** stderr contains the error message, stdout contains no task result, and the exit code is non-zero
