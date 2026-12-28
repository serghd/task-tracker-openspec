export interface Task {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskStore {
  load(): Task[];
  save(tasks: Task[]): void;
}
