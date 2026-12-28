import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { StorageError } from '../errors.js';
import { JsonTaskStore } from './json-store.js';
import type { Task } from './types.js';

const sampleTask: Task = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  title: 'Buy milk',
  completed: false,
};

describe('JsonTaskStore', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'task-tracker-'));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('returns an empty list and creates the data file on first save', () => {
    const filePath = join(directory, 'tasks.json');
    const store = new JsonTaskStore(filePath);

    expect(store.load()).toEqual([]);
    store.save([sampleTask]);

    expect(JSON.parse(readFileSync(filePath, 'utf8'))).toEqual([sampleTask]);
  });

  it('persists tasks across store instances', () => {
    const filePath = join(directory, 'tasks.json');
    new JsonTaskStore(filePath).save([sampleTask]);

    expect(new JsonTaskStore(filePath).load()).toEqual([sampleTask]);
  });

  it('creates missing parent directories for a custom nested path', () => {
    const filePath = join(directory, 'nested', 'dir', 'tasks.json');
    const store = new JsonTaskStore(filePath);

    store.save([sampleTask]);

    expect(store.load()).toEqual([sampleTask]);
  });

  it('reports malformed JSON and leaves the file untouched', () => {
    const filePath = join(directory, 'tasks.json');
    writeFileSync(filePath, '{not json', 'utf8');

    expect(() => new JsonTaskStore(filePath).load()).toThrow(StorageError);
    expect(readFileSync(filePath, 'utf8')).toBe('{not json');
  });

  it('reports invalid task structure and leaves the file untouched', () => {
    const filePath = join(directory, 'tasks.json');
    const content = JSON.stringify([{ id: 'abc', title: '', completed: false }]);
    writeFileSync(filePath, content, 'utf8');

    expect(() => new JsonTaskStore(filePath).load()).toThrow(StorageError);
    expect(readFileSync(filePath, 'utf8')).toBe(content);
  });

  it('reports an error when the parent path is not a directory', () => {
    const blocker = join(directory, 'blocker');
    writeFileSync(blocker, 'file', 'utf8');
    const store = new JsonTaskStore(join(blocker, 'tasks.json'));

    expect(() => store.save([sampleTask])).toThrow(StorageError);
  });

  it('reports an error when the target path is a directory and cleans up temp files', () => {
    const target = join(directory, 'tasks.json');
    mkdirSync(target);
    const store = new JsonTaskStore(target);

    expect(() => store.save([sampleTask])).toThrow(StorageError);
    expect(readdirSync(directory)).toEqual(['tasks.json']);
  });
});
