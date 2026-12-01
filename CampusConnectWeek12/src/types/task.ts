export type CampusTask = {
  taskId: string;
  ownerId: string;
  title: string;
  description?: string;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
};

export const sampleCampusTask = {
  taskId: 'task-001',
  ownerId: 'user-001',
  title: 'Review biology notes',
  description: 'Prepare notes before the study group.',
  isCompleted: false,
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-01T09:00:00.000Z',
} satisfies CampusTask;
