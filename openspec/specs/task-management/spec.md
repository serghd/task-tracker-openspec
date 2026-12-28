# task-management Specification

## Purpose

Define the task data model, CRUD operations, and durable local JSON persistence so tasks survive between runs while invalid input and filesystem failures produce clear errors without corrupting stored data.

## Requirements

### Requirement: Task record structure
The system SHALL represent a task with a UUID identifier, a non-empty title string, and a boolean `completed` flag. The title SHALL be trimmed of leading and trailing whitespace and the identifier SHALL be immutable once assigned.

#### Scenario: Created task shape
- **WHEN** a task is created with title "Buy milk"
- **THEN** the task has a valid UUID identifier, title "Buy milk", and `completed` set to `false`

#### Scenario: Whitespace around title
- **WHEN** a task is created with title "  Write tests  "
- **THEN** the stored title is "Write tests"

### Requirement: Add task
The system SHALL add a new task with a user-supplied text title, SHALL generate a unique UUID for it, and SHALL reject a missing, empty, or whitespace-only title without changing stored tasks.

#### Scenario: Add a valid task
- **WHEN** a non-empty title is supplied
- **THEN** a new incomplete task is persisted with a generated UUID

#### Scenario: Duplicate titles
- **WHEN** two tasks are added with the same title
- **THEN** both tasks are stored with distinct UUID identifiers

#### Scenario: Blank title
- **WHEN** an empty or whitespace-only title is supplied
- **THEN** a validation error is reported and no task is added

### Requirement: List all tasks
The system SHALL return all stored tasks in a stable order and SHALL return an empty collection when no tasks exist.

#### Scenario: Tasks after multiple additions
- **WHEN** tasks are listed after several additions
- **THEN** every stored task is returned in insertion order

#### Scenario: Empty store
- **WHEN** tasks are listed before any task has been added
- **THEN** an empty collection is returned without error

### Requirement: Complete task
The system SHALL mark an existing task as completed by its UUID and SHALL report a not-found error when no task matches that UUID.

#### Scenario: Complete an incomplete task
- **WHEN** a task's UUID is marked completed
- **THEN** that task's `completed` flag becomes `true` and all other tasks are unchanged

#### Scenario: Complete an already completed task
- **WHEN** an already completed task's UUID is marked completed
- **THEN** the operation succeeds and the task remains completed

#### Scenario: Complete unknown identifier
- **WHEN** an identifier that does not exist is marked completed
- **THEN** a not-found error is reported and stored tasks are unchanged

### Requirement: Delete task
The system SHALL permanently delete a task by its UUID and SHALL report a not-found error when no task matches that UUID.

#### Scenario: Delete an existing task
- **WHEN** an existing task's UUID is deleted
- **THEN** the task is removed from storage and subsequent listings omit it

#### Scenario: Delete unknown identifier
- **WHEN** an identifier that does not exist is deleted
- **THEN** a not-found error is reported and stored tasks are unchanged

### Requirement: JSON file persistence
The system SHALL store tasks in a local JSON file at a configurable path, SHALL create the file when it does not exist, and SHALL preserve all tasks across separate invocations without using an external database or network service.

#### Scenario: First invocation
- **WHEN** an operation runs and the configured JSON file does not exist
- **THEN** the file is created with valid JSON representing the resulting task state

#### Scenario: Persistence across runs
- **WHEN** a task is added in one invocation and tasks are listed in a later invocation with the same file path
- **THEN** the task is present with its identifier, title, and completion status unchanged

#### Scenario: Custom file path
- **WHEN** a different JSON file path is configured
- **THEN** tasks are read from and written to that file without affecting other files

### Requirement: Data and filesystem error handling
The system SHALL report a clear error when the data file contains malformed JSON or an invalid task structure, and SHALL report filesystem errors such as unreadable, unwritable, or missing parent paths without overwriting existing data or partially applying an operation.

#### Scenario: Corrupted data file
- **WHEN** the data file contains invalid JSON
- **THEN** an error describing the data problem is reported and the file is left untouched

#### Scenario: Unwritable destination
- **WHEN** the configured path cannot be written due to permissions or an invalid directory
- **THEN** a filesystem error is reported, the existing file content is preserved, and no operation succeeds

#### Scenario: Missing parent directory
- **WHEN** a custom file path points into a directory that does not exist
- **THEN** the directory is created if possible, or a clear filesystem error is reported
