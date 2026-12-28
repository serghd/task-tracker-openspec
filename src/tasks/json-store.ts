import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { StorageError } from '../errors.js';
import type { Task, TaskStore } from './types.js';

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    typeof record.title === 'string' &&
    record.title.trim().length > 0 &&
    typeof record.completed === 'boolean'
  );
}

export class JsonTaskStore implements TaskStore {
  constructor(private readonly filePath: string) {}

  load(): Task[] {
    let content: string;
    try {
      content = readFileSync(this.filePath, 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw new StorageError(`Failed to read data file '${this.filePath}': ${describeError(error)}`);
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch (error) {
      throw new StorageError(`Invalid JSON in data file '${this.filePath}': ${describeError(error)}`);
    }

    if (!Array.isArray(parsed) || !parsed.every(isTask)) {
      throw new StorageError(`Invalid task data in data file '${this.filePath}'`);
    }

    return parsed.map((task) => ({ ...task }));
  }

  save(tasks: Task[]): void {
    const directory = dirname(this.filePath);
    const temporaryPath = `${this.filePath}.${process.pid}.${randomUUID()}.tmp`;

    try {
      mkdirSync(directory, { recursive: true });
      writeFileSync(temporaryPath, `${JSON.stringify(tasks, null, 2)}\n`, 'utf8');
      renameSync(temporaryPath, this.filePath);
    } catch (error) {
      try {
        unlinkSync(temporaryPath);
      } catch {}
      throw new StorageError(`Failed to write data file '${this.filePath}': ${describeError(error)}`);
    }
  }
}
