import { describe, expect, it } from 'vitest';
import { NotFoundError, ValidationError } from '../errors.js';
import { TaskService } from './service.js';
import type { Task, TaskStore } from './types.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

class InMemoryTaskStore implements TaskStore {
  private tasks: Task[] = [];

  load(): Task[] {
    return this.tasks.map((task) => ({ ...task }));
  }

  save(tasks: Task[]): void {
    this.tasks = tasks.map((task) => ({ ...task }));
  }
}

describe('TaskService', () => {
  it('adds a task with a UUID, trimmed title, and incomplete status', () => {
    const service = new TaskService(new InMemoryTaskStore());

    const task = service.addTask('  Buy milk  ');

    expect(task.id).toMatch(UUID_PATTERN);
    expect(task.title).toBe('Buy milk');
    expect(task.completed).toBe(false);
  });

  it('rejects a blank title without changing stored tasks', () => {
    const store = new InMemoryTaskStore();
    const service = new TaskService(store);
    service.addTask('Keep me');

    expect(() => service.addTask('   ')).toThrow(ValidationError);
    expect(service.listTasks()).toHaveLength(1);
  });

  it('assigns distinct UUIDs to tasks with the same title', () => {
    const service = new TaskService(new InMemoryTaskStore());

    const first = service.addTask('Duplicate');
    const second = service.addTask('Duplicate');

    expect(first.id).not.toBe(second.id);
    expect(service.listTasks()).toHaveLength(2);
  });

  it('lists tasks in insertion order and returns empty when none exist', () => {
    const service = new TaskService(new InMemoryTaskStore());
    expect(service.listTasks()).toEqual([]);

    const first = service.addTask('First');
    const second = service.addTask('Second');

    expect(service.listTasks().map((task) => task.id)).toEqual([first.id, second.id]);
  });

  it('completes a task without changing other tasks', () => {
    const service = new TaskService(new InMemoryTaskStore());
    const target = service.addTask('Target');
    const other = service.addTask('Other');

    const completed = service.completeTask(target.id);

    expect(completed.completed).toBe(true);
    expect(service.listTasks().find((task) => task.id === target.id)?.completed).toBe(true);
    expect(service.listTasks().find((task) => task.id === other.id)?.completed).toBe(false);
  });

  it('succeeds when completing an already completed task', () => {
    const service = new TaskService(new InMemoryTaskStore());
    const task = service.addTask('Target');
    service.completeTask(task.id);

    expect(service.completeTask(task.id).completed).toBe(true);
  });

  it('throws NotFoundError when completing an unknown identifier', () => {
    const service = new TaskService(new InMemoryTaskStore());
    const task = service.addTask('Target');

    expect(() => service.completeTask('missing-id')).toThrow(NotFoundError);
    expect(service.listTasks()).toEqual([task]);
  });

  it('deletes a task by identifier', () => {
    const service = new TaskService(new InMemoryTaskStore());
    const target = service.addTask('Delete me');
    const other = service.addTask('Keep me');

    service.deleteTask(target.id);

    expect(service.listTasks()).toEqual([other]);
  });

  it('throws NotFoundError when deleting an unknown identifier', () => {
    const service = new TaskService(new InMemoryTaskStore());
    const task = service.addTask('Keep me');

    expect(() => service.deleteTask('missing-id')).toThrow(NotFoundError);
    expect(service.listTasks()).toEqual([task]);
  });
});
