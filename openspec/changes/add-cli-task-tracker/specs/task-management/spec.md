# Spec Delta

## Purpose

Provide durable local storage and well-defined behavior for creating, reading, filtering, updating, and deleting tasks with predictable validation and concurrency protection.

## ADDED Requirements

### Requirement: Task record structure
The system SHALL represent each task with a unique immutable identifier, a required non-empty title, an optional description, a status of `todo`, `in_progress`, or `done`, a priority of `low`, `medium`, or `high`, an optional due date in `YYYY-MM-DD` format, a list of string tags, creation and update timestamps in UTC ISO-8601 format, and an integer version starting at 1.

#### Scenario: Default values on creation
- **WHEN** a task is created with only a title
- **THEN** it has a generated unique identifier, status `todo`, priority `medium`, an empty tag list, no description or due date, UTC ISO-8601 timestamps, and version 1

#### Scenario: Full field creation
- **WHEN** a task is created with a description, status, priority, due date, and tags
- **THEN** all supplied fields are stored and returned verbatim, with tags normalized to unique trimmed strings

### Requirement: Task creation validation
The system SHALL reject task creation when the title is missing, empty, or whitespace-only, when status or priority is outside the allowed values, when the due date is not a valid `YYYY-MM-DD` calendar date, or when any tag is empty, without persisting a partial record.

#### Scenario: Missing or blank title
- **WHEN** a user attempts to create a task with no title or a whitespace-only title
- **THEN** the system reports a validation error and creates no task

#### Scenario: Invalid enumerated field
- **WHEN** a user supplies status `archived` or priority `urgent`
- **THEN** the system reports a validation error listing the allowed values and creates no task

#### Scenario: Invalid due date
- **WHEN** a user supplies `2026-02-30` as the due date
- **THEN** the system reports a validation error and creates no task

### Requirement: Task retrieval by identifier
The system SHALL retrieve a single task by its identifier and SHALL report a not-found condition when no task with that identifier exists.

#### Scenario: Existing task
- **WHEN** a task identifier that exists is requested
- **THEN** the complete task record is returned

#### Scenario: Unknown task
- **WHEN** a task identifier that does not exist is requested
- **THEN** the system reports a not-found error without creating or modifying any record

### Requirement: Task listing, filtering, and sorting
The system SHALL list tasks with optional filters for status, priority, tag, and case-insensitive title/description substring search, and SHALL support deterministic sorting by creation time, update time, due date, or priority. An empty result set SHALL be returned as an empty collection rather than an error.

#### Scenario: Filter by status and priority
- **WHEN** tasks are listed with status `todo` and priority `high`
- **THEN** only tasks matching both filters are returned

#### Scenario: Search text
- **WHEN** tasks are listed with a search term
- **THEN** tasks whose title or description contains the term, ignoring case, are returned

#### Scenario: No matching tasks
- **WHEN** filters match no tasks
- **THEN** an empty collection is returned without error

### Requirement: Task updates and optimistic concurrency
The system SHALL allow updating any mutable task field, SHALL refresh the update timestamp and increment the version on each successful update, and SHALL reject an update whose supplied expected version does not match the stored version.

#### Scenario: Successful update
- **WHEN** a task's title or status is updated with the current version
- **THEN** the new values are persisted, `updatedAt` reflects the update time, and the version is incremented by 1

#### Scenario: Stale version conflict
- **WHEN** an update supplies an expected version lower than the stored version
- **THEN** the system reports a conflict error and leaves the stored task unchanged

#### Scenario: Invalid field value on update
- **WHEN** an update supplies an invalid status, priority, due date, or empty title
- **THEN** the system reports a validation error and leaves the stored task unchanged

### Requirement: Task deletion
The system SHALL permanently delete a task by its identifier and SHALL report a not-found condition when the identifier does not exist.

#### Scenario: Delete existing task
- **WHEN** an existing task is deleted
- **THEN** subsequent retrieval of that identifier reports not found

#### Scenario: Delete unknown task
- **WHEN** a non-existent task identifier is deleted
- **THEN** the system reports a not-found error

### Requirement: Local database initialization and durability
The system SHALL store tasks in a local database file at a configurable path, SHALL create the file and its required schema automatically if absent, and SHALL preserve all task data across separate process invocations. No network service SHALL be required.

#### Scenario: First invocation
- **WHEN** the configured database file does not yet exist
- **THEN** the system creates the file and initializes the schema so tasks can be stored immediately

#### Scenario: Data persists across runs
- **WHEN** a task is created in one invocation and listed in a later invocation using the same database path
- **THEN** the task is present with unchanged fields

#### Scenario: Custom database location
- **WHEN** a different database file path is configured
- **THEN** tasks are read from and written to that file without affecting other database files
