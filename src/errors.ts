export class TaskTrackerError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = new.target.name;
  }
}

export class UsageError extends TaskTrackerError {
  constructor(message: string) {
    super('USAGE', message);
  }
}

export class ValidationError extends TaskTrackerError {
  constructor(message: string) {
    super('VALIDATION', message);
  }
}

export class NotFoundError extends TaskTrackerError {
  constructor(message: string) {
    super('NOT_FOUND', message);
  }
}

export class StorageError extends TaskTrackerError {
  constructor(message: string) {
    super('STORAGE', message);
  }
}

export type AppError =
  | UsageError
  | ValidationError
  | NotFoundError
  | StorageError;
