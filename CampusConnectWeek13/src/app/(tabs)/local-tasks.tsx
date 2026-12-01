import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { initializeLocalDatabase } from '@/db/localDatabase';
import {
  addLocalTask as createLocalTask,
  cacheRemoteTasks as cacheTasksLocally,
  claimUnownedLocalTasks as claimLegacyTasks,
  getLocalTasks as readLocalTasks,
  getPendingLocalTasks as readPendingTasks,
  markLocalTaskSyncFailed as markSyncFailed,
  markLocalTaskSynced as markSynced,
  removeLocalTask as deleteLocalTask,
  setLocalTaskComplete as updateLocalTask,
  type LocalTask,
} from '@/db/localTaskService';
import { useAuth } from '@/contexts/AuthContext';
import {
  deleteLocalTaskFromCloud as deleteCloudTask,
  listTasksForUser as listCloudTasks,
  upsertLocalTask as upsertCloudTask,
} from '@/data/tasks';

function getErrorMessage(error: unknown): string | null {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return null;
}

export default function LocalTasksScreen() {
  const { session, loading: authLoading } = useAuth();
  const userId = session?.user.id;
  const [tasks, setTasks] = useState<LocalTask[]>([]);
  const [tasksUserId, setTasksUserId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const requestId = useRef(0);

  const refreshTasks = useCallback(async () => {
    if (!userId) {
      return false;
    }
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const rows = await readLocalTasks(userId);
      if (currentRequestId === requestId.current) {
        setTasks(rows);
        setTasksUserId(userId);
        return true;
      }
      return false;
    } catch {
      if (currentRequestId === requestId.current) {
        setError('Unable to load local tasks.');
      }
      return false;
    } finally {
      if (currentRequestId === requestId.current) {
        setLoading(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    if (authLoading || !userId) {
      return;
    }
    let active = true;
    void (async () => {
      try {
        await initializeLocalDatabase();
        if (!active) return;
        await claimLegacyTasks(userId);
        if (!active) return;
        await refreshTasks();
      } catch {
        if (active) {
          setError('Unable to initialize local storage.');
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
      requestId.current += 1;
    };
  }, [authLoading, refreshTasks, userId]);

  const performTaskAction = async (
    action: () => Promise<void>,
    successMessage: string
  ) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      if (await refreshTasks()) {
        setMessage(successMessage);
      }
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = () =>
    void performTaskAction(
      async () => {
        if (!userId) throw new Error('Please sign in first.');
        await createLocalTask(title, userId);
        setTitle('');
      },
      'Local task added. Sync is pending.'
    );

  const handleSync = async () => {
    if (!userId) {
      setError('Please sign in before synchronizing tasks.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const pendingTasks = await readPendingTasks(userId);
      let failedCount = 0;
      let firstFailure: string | null = null;
      for (const task of pendingTasks) {
        try {
          if (task.deleted_at) {
            await deleteCloudTask(task.cloud_id, userId);
            await markSynced(task.id, userId, true);
          } else {
            await upsertCloudTask(task, userId);
            await markSynced(task.id, userId, false);
          }
        } catch (taskError) {
          await markSyncFailed(task.id, userId);
          failedCount += 1;
          firstFailure ??= getErrorMessage(taskError);
        }
      }

      const remoteTasks = await listCloudTasks(userId);
      await cacheTasksLocally(remoteTasks, userId);
      await refreshTasks();
      if (failedCount > 0) {
        setError(
          `${failedCount} task${failedCount === 1 ? '' : 's'} could not sync. Your local changes are saved and will remain available to retry.${firstFailure ? ` Details: ${firstFailure}` : ''}`
        );
      } else {
        setMessage(
          pendingTasks.length === 0
            ? 'Local cache refreshed. No pending changes.'
            : 'Sync complete. Local tasks are up to date.'
        );
      }
    } catch (syncError) {
      await refreshTasks();
      const message = getErrorMessage(syncError);
      setError(
        message
          ? `Unable to synchronize tasks. ${message}`
          : 'Unable to synchronize tasks. Your local changes are still saved.'
      );
    } finally {
      setBusy(false);
    }
  };

  const visibleTasks = tasksUserId === userId ? tasks : [];

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.listContent}
      data={visibleTasks}
      keyExtractor={task => String(task.id)}
      renderItem={({ item }) => (
        <View style={styles.taskCard}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.is_complete === 1, disabled: busy }}
            disabled={busy}
            onPress={() =>
              void performTaskAction(
                async () => {
                  if (!userId) throw new Error('Please sign in first.');
                  await updateLocalTask(item.id, userId, item.is_complete !== 1);
                },
                item.is_complete === 1
                  ? 'Local task marked incomplete.'
                  : 'Local task completed.'
              )
            }
            style={styles.taskDetails}>
            <View
              style={[
                styles.checkbox,
                item.is_complete === 1 && styles.checkedBox,
              ]}>
              {item.is_complete === 1 ? (
                <Text style={styles.checkmark}>{'\u2713'}</Text>
              ) : null}
            </View>
            <View style={styles.taskText}>
              <Text
                style={[
                  styles.taskTitle,
                  item.is_complete === 1 && styles.completedTitle,
                ]}>
                {item.title}
              </Text>
              <Text style={styles.taskDate}>
                {item.sync_status === 'failed'
                  ? 'Sync failed - retry when online'
                  : item.sync_status === 'pending'
                    ? 'Pending Sync'
                    : `Synced - ${new Date(item.updated_at).toLocaleDateString()}`}
              </Text>
            </View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Delete ${item.title}`}
            disabled={busy}
            onPress={() =>
              void performTaskAction(
                async () => {
                  if (!userId) throw new Error('Please sign in first.');
                  await deleteLocalTask(item.id, userId);
                },
                'Task deleted locally. Deletion sync is pending.'
              )
            }
            style={styles.deleteButton}>
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        </View>
      )}
      ListEmptyComponent={
        loading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator accessibilityLabel="Loading local tasks" color="#174A7E" />
            <Text style={styles.stateText}>Loading local tasks...</Text>
          </View>
        ) : (
          <Text style={styles.emptyText}>No local tasks yet. Add your first task.</Text>
        )
      }
      ListHeaderComponent={
        <View style={styles.listHeader}>
          <Text style={styles.heading}>Local Tasks</Text>
          <Text style={styles.description}>
            Tasks load from this device first. Changes stay in SQLite until you choose Sync
            Now; each account sees only its own local and cached tasks.
          </Text>
          <View style={styles.addRow}>
            <TextInput
              accessibilityLabel="New local task title"
              onChangeText={setTitle}
              onSubmitEditing={handleAdd}
              placeholder="Enter a local task title"
              returnKeyType="done"
              style={[styles.input, styles.taskInput]}
              value={title}
            />
            <Pressable
              accessibilityRole="button"
              disabled={busy || loading || authLoading || !userId || !title.trim()}
              onPress={handleAdd}
              style={({ pressed }) => [
                styles.primaryButton,
                styles.addButton,
                (busy || loading || authLoading || !userId || !title.trim()) &&
                  styles.disabledButton,
                pressed && styles.pressedButton,
              ]}>
              <Text style={styles.primaryButtonText}>Add</Text>
            </Pressable>
          </View>
          <View style={styles.toolbar}>
            <Text style={styles.taskCount}>
              {visibleTasks.length} {visibleTasks.length === 1 ? 'task' : 'tasks'}
            </Text>
            <View style={styles.toolbarActions}>
              <Pressable
                accessibilityRole="button"
                disabled={busy || loading}
                onPress={() => void refreshTasks()}
                style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Refresh</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={busy || loading || authLoading || !userId}
                onPress={() => void handleSync()}
                style={[styles.primaryButton, styles.syncButton]}>
                <Text style={styles.primaryButtonText}>Sync Now</Text>
              </Pressable>
            </View>
          </View>
          {error ? (
            <Text accessibilityRole="alert" style={styles.errorText}>
              {error}
            </Text>
          ) : null}
          {message ? <Text style={styles.successText}>{message}</Text> : null}
          {busy ? (
            <ActivityIndicator accessibilityLabel="Saving local task" color="#174A7E" />
          ) : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  listContent: {
    flexGrow: 1,
    gap: 12,
    padding: 24,
    paddingTop: 48,
  },
  listHeader: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    gap: 12,
    marginBottom: 8,
  },
  heading: {
    color: '#111111',
    fontSize: 26,
    fontWeight: '700',
  },
  description: {
    color: '#526070',
    fontSize: 15,
    lineHeight: 22,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#D5DDE8',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    color: '#111111',
    fontSize: 16,
  },
  addRow: {
    flexDirection: 'row',
    gap: 10,
  },
  taskInput: {
    flex: 1,
  },
  primaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: '#174A7E',
  },
  addButton: {
    minWidth: 76,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.5,
  },
  pressedButton: {
    opacity: 0.8,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toolbarActions: {
    flexDirection: 'row',
    gap: 8,
  },
  taskCount: {
    color: '#526070',
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryButton: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#D5DDE8',
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: {
    color: '#174A7E',
    fontSize: 14,
    fontWeight: '600',
  },
  syncButton: {
    minHeight: 38,
    paddingHorizontal: 12,
  },
  taskCard: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E4EAF2',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  taskDetails: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#8B98A8',
    borderRadius: 6,
  },
  checkedBox: {
    borderColor: '#174A7E',
    backgroundColor: '#174A7E',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  taskText: {
    flex: 1,
    gap: 4,
  },
  taskTitle: {
    color: '#111111',
    fontSize: 16,
    fontWeight: '600',
  },
  completedTitle: {
    color: '#788493',
    textDecorationLine: 'line-through',
  },
  taskDate: {
    color: '#788493',
    fontSize: 12,
  },
  deleteButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  deleteText: {
    color: '#B42318',
    fontSize: 14,
    fontWeight: '600',
  },
  stateText: {
    color: '#526070',
    fontSize: 15,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 32,
  },
  emptyText: {
    alignSelf: 'center',
    paddingVertical: 32,
    color: '#526070',
    fontSize: 15,
    textAlign: 'center',
  },
  errorText: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 20,
  },
  successText: {
    color: '#16703C',
    fontSize: 14,
    lineHeight: 20,
  },
});
