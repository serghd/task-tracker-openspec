#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { TaskTrackerError, UsageError } from './errors.js';
import { formatHelp, formatTask, formatTaskList } from './format.js';
import { JsonTaskStore } from './tasks/json-store.js';
import { TaskService } from './tasks/service.js';

interface ParsedArgs {
  command?: string;
  args: string[];
  file?: string;
  help: boolean;
  version: boolean;
}

function parseArgs(argv: string[]): ParsedArgs {
  const parsed: ParsedArgs = { args: [], help: false, version: false };
  let positionalOnly = false;

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (positionalOnly) {
      parsed.args.push(token);
      continue;
    }

    if (token === '--') {
      positionalOnly = true;
      continue;
    }

    if (token === '--help' || token === '-h') {
      parsed.help = true;
      continue;
    }

    if (token === '--version' || token === '-v') {
      parsed.version = true;
      continue;
    }

    if (token === '--file') {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith('-')) {
        throw new UsageError('Missing value for --file');
      }
      parsed.file = value;
      index += 1;
      continue;
    }

    if (token.startsWith('--file=')) {
      const value = token.slice('--file='.length);
      if (value.length === 0) {
        throw new UsageError('Missing value for --file');
      }
      parsed.file = value;
      continue;
    }

    if (token.startsWith('-')) {
      throw new UsageError(`Unknown option: ${token}`);
    }

    if (parsed.command === undefined) {
      parsed.command = token;
    } else {
      parsed.args.push(token);
    }
  }

  return parsed;
}

function getVersion(): string {
  const packagePath = new URL('../package.json', import.meta.url);
  const pkg = JSON.parse(readFileSync(packagePath, 'utf8')) as { version?: string };
  return pkg.version ?? '0.0.0';
}

function execute(parsed: ParsedArgs): string {
  const filePath = parsed.file ?? process.env.TASK_TRACKER_FILE ?? 'tasks.json';
  const service = new TaskService(new JsonTaskStore(filePath));

  switch (parsed.command) {
    case 'add': {
      if (parsed.args.length === 0) {
        throw new UsageError('Missing required argument: <title>');
      }
      return formatTask(service.addTask(parsed.args.join(' ')));
    }
    case 'list': {
      if (parsed.args.length > 0) {
        throw new UsageError(`Unexpected argument: ${parsed.args[0]}`);
      }
      return formatTaskList(service.listTasks());
    }
    case 'complete': {
      if (parsed.args.length === 0) {
        throw new UsageError('Missing required argument: <id>');
      }
      if (parsed.args.length > 1) {
        throw new UsageError(`Unexpected argument: ${parsed.args[1]}`);
      }
      return formatTask(service.completeTask(parsed.args[0]));
    }
    case 'delete': {
      if (parsed.args.length === 0) {
        throw new UsageError('Missing required argument: <id>');
      }
      if (parsed.args.length > 1) {
        throw new UsageError(`Unexpected argument: ${parsed.args[1]}`);
      }
      service.deleteTask(parsed.args[0]);
      return `Deleted task ${parsed.args[0]}`;
    }
    default:
      throw new UsageError(`Unknown command: ${parsed.command ?? ''}`);
  }
}

export function run(argv: string[]): number {
  let parsed: ParsedArgs;
  try {
    parsed = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`Error: ${error instanceof Error ? error.message : String(error)}\n`);
    return error instanceof TaskTrackerError && error.code === 'USAGE' ? 2 : 1;
  }

  if (parsed.help || parsed.command === 'help' || parsed.command === '--help') {
    process.stdout.write(`${formatHelp()}\n`);
    return 0;
  }

  if (parsed.version) {
    process.stdout.write(`${getVersion()}\n`);
    return 0;
  }

  try {
    process.stdout.write(`${execute(parsed)}\n`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n`);
    return error instanceof TaskTrackerError && error.code === 'USAGE' ? 2 : 1;
  }
}

process.exitCode = run(process.argv.slice(2));
