import type { SQLiteDatabase } from 'expo-sqlite';

let dbPromise: Promise<SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = import('expo-sqlite')
      .then(({ openDatabaseAsync }) => openDatabaseAsync('campus_connect.db'))
      .catch(error => {
        dbPromise = null;
        throw error;
      });
  }
  return dbPromise;
}

let initializationPromise: Promise<void> | null = null;

export async function initializeLocalDatabase(): Promise<void> {
  if (!initializationPromise) {
    initializationPromise = migrateLocalDatabase().catch(error => {
      initializationPromise = null;
      throw error;
    });
  }
  return initializationPromise;
}

async function migrateLocalDatabase(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS local_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      is_complete INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      cloud_id TEXT,
      user_id TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      sync_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (sync_status IN ('pending', 'synced', 'failed')),
      last_sync_error TEXT,
      deleted_at TEXT
    );
  `);

  const columns = await db.getAllAsync<{ name: string }>(
    'PRAGMA table_info(local_tasks)'
  );
  const existingColumns = new Set(columns.map(column => column.name));
  const migrations: [string, string][] = [
    ['cloud_id', 'TEXT'],
    ['user_id', 'TEXT'],
    ['updated_at', "TEXT NOT NULL DEFAULT ''"],
    [
      'sync_status',
      "TEXT NOT NULL DEFAULT 'pending' CHECK (sync_status IN ('pending', 'synced', 'failed'))",
    ],
    ['last_sync_error', 'TEXT'],
    ['deleted_at', 'TEXT'],
  ];

  for (const [name, definition] of migrations) {
    if (!existingColumns.has(name)) {
      await db.execAsync(`ALTER TABLE local_tasks ADD COLUMN ${name} ${definition}`);
    }
  }

  await db.execAsync(`
    UPDATE local_tasks
    SET updated_at = COALESCE(NULLIF(updated_at, ''), created_at, CURRENT_TIMESTAMP);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_local_tasks_cloud_id
      ON local_tasks(cloud_id);
  `);
}
