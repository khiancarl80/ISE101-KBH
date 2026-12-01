import { getDatabase } from '@/db/localDatabase';
import { randomUUID } from 'expo-crypto';

export type LocalTask = {
  id: number;
  cloud_id: string;
  user_id: string;
  title: string;
  is_complete: number;
  created_at: string;
  updated_at: string;
  sync_status: 'pending' | 'synced' | 'failed';
  last_sync_error: string | null;
  deleted_at: string | null;
};

export async function claimUnownedLocalTasks(userId: string): Promise<void> {
  const db = await getDatabase();
  const legacyTasks = await db.getAllAsync<{ id: number }>(
    'SELECT id FROM local_tasks WHERE user_id IS NULL'
  );

  for (const task of legacyTasks) {
    await db.runAsync(
      `UPDATE local_tasks
       SET cloud_id = ?, user_id = ?, sync_status = 'pending'
       WHERE id = ? AND user_id IS NULL`,
      randomUUID(),
      userId,
      task.id
    );
  }
}

export async function getLocalTasks(userId: string): Promise<LocalTask[]> {
  const db = await getDatabase();
  return db.getAllAsync<LocalTask>(
    `SELECT id, cloud_id, user_id, title, is_complete, created_at, updated_at,
            sync_status, last_sync_error, deleted_at
     FROM local_tasks
     WHERE user_id = ? AND deleted_at IS NULL
     ORDER BY id DESC`,
    userId
  );
}

export async function getPendingLocalTasks(userId: string): Promise<LocalTask[]> {
  const db = await getDatabase();
  return db.getAllAsync<LocalTask>(
    `SELECT id, cloud_id, user_id, title, is_complete, created_at, updated_at,
            sync_status, last_sync_error, deleted_at
     FROM local_tasks
     WHERE user_id = ? AND sync_status IN ('pending', 'failed')
     ORDER BY id`,
    userId
  );
}

export async function addLocalTask(title: string, userId: string): Promise<number> {
  const cleanTitle = title.trim();
  if (!cleanTitle) {
    throw new Error('Task title is required.');
  }

  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO local_tasks
       (cloud_id, user_id, title, updated_at, sync_status)
     VALUES (?, ?, ?, ?, 'pending')`,
    randomUUID(),
    userId,
    cleanTitle,
    new Date().toISOString()
  );
  return Number(result.lastInsertRowId);
}

export async function setLocalTaskComplete(
  id: number,
  userId: string,
  complete: boolean
): Promise<void> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `UPDATE local_tasks
     SET is_complete = ?, updated_at = ?, sync_status = 'pending', last_sync_error = NULL
     WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
    complete ? 1 : 0,
    new Date().toISOString(),
    id,
    userId
  );
  if (result.changes === 0) {
    throw new Error('Task not found.');
  }
}

export async function removeLocalTask(id: number, userId: string): Promise<void> {
  const db = await getDatabase();
  const task = await db.getFirstAsync<{ cloud_id: string | null }>(
    `SELECT cloud_id FROM local_tasks
     WHERE id = ? AND user_id = ? AND deleted_at IS NULL`,
    id,
    userId
  );
  if (!task) {
    throw new Error('Task not found.');
  }

  if (!task.cloud_id) {
    await db.runAsync('DELETE FROM local_tasks WHERE id = ? AND user_id = ?', id, userId);
    return;
  }

  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE local_tasks
     SET deleted_at = ?, updated_at = ?, sync_status = 'pending', last_sync_error = NULL
     WHERE id = ? AND user_id = ?`,
    now,
    now,
    id,
    userId
  );
}

export async function markLocalTaskSynced(
  id: number,
  userId: string,
  deleted: boolean
): Promise<void> {
  const db = await getDatabase();
  if (deleted) {
    await db.runAsync(
      'DELETE FROM local_tasks WHERE id = ? AND user_id = ? AND deleted_at IS NOT NULL',
      id,
      userId
    );
    return;
  }

  await db.runAsync(
    `UPDATE local_tasks
     SET sync_status = 'synced', last_sync_error = NULL
     WHERE id = ? AND user_id = ?`,
    id,
    userId
  );
}

export async function markLocalTaskSyncFailed(
  id: number,
  userId: string
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE local_tasks
     SET sync_status = 'failed', last_sync_error = 'Sync failed. Try again when online.'
     WHERE id = ? AND user_id = ?`,
    id,
    userId
  );
}

export async function cacheRemoteTasks(
  tasks: {
    id: string;
    title: string;
    is_complete: boolean;
    created_at: string;
  }[],
  userId: string
): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const task of tasks) {
      await db.runAsync(
        `INSERT INTO local_tasks
           (cloud_id, user_id, title, is_complete, created_at, updated_at, sync_status)
         VALUES (?, ?, ?, ?, ?, ?, 'synced')
         ON CONFLICT(cloud_id) DO UPDATE SET
           title = excluded.title,
           is_complete = excluded.is_complete,
           created_at = excluded.created_at,
           sync_status = 'synced',
           last_sync_error = NULL
         WHERE local_tasks.user_id = excluded.user_id
           AND local_tasks.sync_status = 'synced'
           AND local_tasks.deleted_at IS NULL`,
        task.id,
        userId,
        task.title,
        task.is_complete ? 1 : 0,
        task.created_at,
        task.created_at
      );
    }

    const cachedTasks = await db.getAllAsync<{ id: number; cloud_id: string }>(
      `SELECT id, cloud_id FROM local_tasks
       WHERE user_id = ? AND sync_status = 'synced' AND deleted_at IS NULL`,
      userId
    );
    const remoteIds = new Set(tasks.map(task => task.id));
    for (const task of cachedTasks) {
      if (!remoteIds.has(task.cloud_id)) {
        await db.runAsync(
          `DELETE FROM local_tasks
           WHERE id = ? AND user_id = ? AND sync_status = 'synced'`,
          task.id,
          userId
        );
      }
    }
  });
}
