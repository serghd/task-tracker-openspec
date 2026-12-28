import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const CLI_PATH = resolve('dist/cli.js');
const UUID_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;

function runCli(args: string[], env: Record<string, string> = {}) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    encoding: 'utf8',
    env: { ...process.env, TASK_TRACKER_FILE: '', ...env },
  });
}

describe('CLI', () => {
  let directory: string;
  let filePath: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'task-tracker-cli-'));
    filePath = join(directory, 'tasks.json');
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('prints help and version without creating the data file', () => {
    for (const args of [['help'], ['--help'], ['--version']]) {
      const result = runCli([...args, '--file', filePath]);
      expect(result.status).toBe(0);
      expect(result.stderr).toBe('');
      expect(result.stdout.trim().length).toBeGreaterThan(0);
      expect(existsSync(filePath)).toBe(false);
    }
  });

  it('supports add, list, complete, and delete across separate runs', () => {
    const empty = runCli(['list', '--file', filePath]);
    expect(empty.status).toBe(0);
    expect(empty.stdout.trim()).toBe('No tasks.');

    const added = runCli(['add', 'Buy milk', '--file', filePath]);
    expect(added.status).toBe(0);
    expect(added.stdout).toContain('[ ]');
    expect(added.stdout).toContain('Buy milk');
    const id = added.stdout.match(UUID_PATTERN)?.[0];
    expect(id).toBeDefined();

    const listed = runCli(['list', '--file', filePath]);
    expect(listed.status).toBe(0);
    expect(listed.stdout).toContain(id!);
    expect(listed.stdout).toContain('Buy milk');

    const completed = runCli(['complete', id!, '--file', filePath]);
    expect(completed.status).toBe(0);
    expect(completed.stdout).toContain('[x]');
    expect(completed.stdout).toContain(id!);

    const deleted = runCli(['delete', id!, '--file', filePath]);
    expect(deleted.status).toBe(0);
    expect(deleted.stdout).toContain('Deleted task');

    expect(runCli(['list', '--file', filePath]).stdout.trim()).toBe('No tasks.');
  });

  it('reads the data file from TASK_TRACKER_FILE and prioritizes --file', () => {
    const envFile = join(directory, 'env-tasks.json');
    const flagFile = join(directory, 'flag-tasks.json');

    const fromEnv = runCli(['add', 'From env'], { TASK_TRACKER_FILE: envFile });
    expect(fromEnv.status).toBe(0);
    expect(existsSync(envFile)).toBe(true);

    const fromFlag = runCli(['add', 'From flag', '--file', flagFile], {
      TASK_TRACKER_FILE: envFile,
    });
    expect(fromFlag.status).toBe(0);
    expect(JSON.parse(readFileSync(flagFile, 'utf8'))).toHaveLength(1);
    expect(JSON.parse(readFileSync(envFile, 'utf8'))).toHaveLength(1);
    expect(runCli(['list', '--file', flagFile]).stdout).toContain('From flag');
    expect(runCli(['list'], { TASK_TRACKER_FILE: envFile }).stdout).toContain('From env');
  });

  it('returns exit code 2 for usage errors without writing to stdout', () => {
    for (const args of [
      ['unknown'],
      ['add', '--file', filePath],
      ['complete', '--file', filePath],
      ['delete', '--file', filePath],
      ['list', 'extra', '--file', filePath],
      ['--unknown-flag'],
      ['--file'],
    ]) {
      const result = runCli(args);
      expect(result.status).toBe(2);
      expect(result.stdout).toBe('');
      expect(result.stderr).toContain('Error:');
      expect(existsSync(filePath)).toBe(false);
    }
  });

  it('returns exit code 1 for not-found and validation errors', () => {
    const added = runCli(['add', 'Buy milk', '--file', filePath]);
    const id = added.stdout.match(UUID_PATTERN)?.[0];

    const blank = runCli(['add', '   ', '--file', filePath]);
    expect(blank.status).toBe(1);
    expect(blank.stderr).toContain('Task title must not be empty');

    const completeMissing = runCli(['complete', 'missing-id', '--file', filePath]);
    expect(completeMissing.status).toBe(1);
    expect(completeMissing.stdout).toBe('');
    expect(completeMissing.stderr).toContain('Task not found');

    const deleteMissing = runCli(['delete', 'missing-id', '--file', filePath]);
    expect(deleteMissing.status).toBe(1);
    expect(deleteMissing.stderr).toContain('Task not found');

    expect(runCli(['list', '--file', filePath]).stdout).toContain(id!);
  });

  it('returns exit code 1 for malformed data without altering the file', () => {
    writeFileSync(filePath, '{broken', 'utf8');

    const result = runCli(['list', '--file', filePath]);

    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('Invalid JSON');
    expect(readFileSync(filePath, 'utf8')).toBe('{broken');
  });

  it('returns exit code 1 for filesystem errors', () => {
    const blocker = join(directory, 'blocker');
    writeFileSync(blocker, 'file', 'utf8');

    const result = runCli(['add', 'Buy milk', '--file', join(blocker, 'tasks.json')]);

    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toMatch(/Failed to (read|write) data file/);
  });
});
