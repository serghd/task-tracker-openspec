import { randomUUID } from 'node:crypto';
import { NotFoundError, ValidationError } from '../errors.js';
import type { Task, TaskStore } from './types.js';

export class TaskService {
  constructor(private readonly store: TaskStore) {}

  addTask(title: string): Task {
    const trimmed = title.trim();
    if (trimmed.length === 0) {
      throw new ValidationError('Task title must not be empty');
    }
    const tasks = this.store.load();
    const task: Task = { id: randomUUID(), title: trimmed, completed: false };
    this.store.save([...tasks, task]);
    return task;
  }

  listTasks(): Task[] {
    return this.store.load();
  }

  completeTask(id: string): Task {
    const tasks = this.store.load();
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) {
      throw new NotFoundError(`Task not found: ${id}`);
    }
    if (tasks[index].completed) {
      return tasks[index];
    }
    const updated: Task = { ...tasks[index], completed: true };
    const next = [...tasks];
    next[index] = updated;
    this.store.save(next);
    return updated;
  }

  deleteTask(id: string): void {
    const tasks = this.store.load();
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) {
      throw new NotFoundError(`Task not found: ${id}`);
    }
    this.store.save(tasks.filter((task) => task.id !== id));
  }
}
