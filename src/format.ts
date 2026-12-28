import type { Task } from './tasks/types.js';

export function formatTask(task: Task): string {
  return `[${task.completed ? 'x' : ' '}] ${task.id}  ${task.title}`;
}

export function formatTaskList(tasks: Task[]): string {
  if (tasks.length === 0) {
    return 'No tasks.';
  }
  return tasks.map(formatTask).join('\n');
}

export function formatHelp(): string {
  return [
    'Usage: task-tracker <command> [options]',
    '',
    'Commands:',
    '  add <title>      Add a new task',
    '  list             List all tasks',
    '  complete <id>    Mark a task as completed',
    '  delete <id>      Delete a task by ID',
    '  help             Show this help message',
    '',
    'Options:',
    '  --file <path>    Path to the JSON data file (or TASK_TRACKER_FILE)',
    '  --help, -h       Show this help message',
    '  --version, -v    Show the version',
  ].join('\n');
}
