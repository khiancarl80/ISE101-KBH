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

import { PrimaryButton } from '@/components/PrimaryButton';
import { StatusBadge } from '@/components/StatusBadge';
import { colors, spacing, typography } from '@/theme/tokens';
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
            accessibilityLabel={`${item.title}, ${item.is_complete === 1 ? 'completed' : 'not completed'}`}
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
              <StatusBadge
                status={item.sync_status}
                label={
                  item.sync_status === 'failed'
                    ? 'Sync failed - retry when online'
                    : item.sync_status === 'pending'
                      ? 'Pending sync'
                      : `Synced - ${new Date(item.updated_at).toLocaleDateString()}`
                }
              />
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
            <ActivityIndicator accessibilityLabel="Loading local tasks" color={colors.primary} />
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
          <Text style={styles.fieldLabel}>New local task</Text>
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
            <PrimaryButton
              title="Add"
              accessibilityLabel="Add local task"
              style={styles.addButton}
              disabled={busy || loading || authLoading || !userId || !title.trim()}
              onPress={handleAdd}
            />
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
              <PrimaryButton
                title="Sync Now"
                accessibilityLabel="Sync local tasks now"
                style={styles.syncButton}
                disabled={busy || loading || authLoading || !userId}
                onPress={() => void handleSync()}
              />
            </View>
          </View>
          {error ? (
            <Text accessibilityRole="alert" style={styles.errorText}>
              {error}
            </Text>
          ) : null}
          {message ? <Text style={styles.successText}>{message}</Text> : null}
          {busy ? (
            <ActivityIndicator accessibilityLabel="Saving local task" color={colors.primary} />
          ) : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    flexGrow: 1,
    gap: spacing.sm + spacing.xs,
    padding: spacing.lg,
    paddingTop: spacing.xl + spacing.md,
  },
  listHeader: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    gap: spacing.sm + spacing.xs,
    marginBottom: 8,
  },
  heading: {
    color: colors.text,
    fontSize: typography.title,
    fontWeight: '700',
  },
  description: {
    color: colors.mutedText,
    fontSize: 15,
    lineHeight: 22,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: typography.body,
  },
  addRow: {
    flexDirection: 'row',
    gap: 10,
  },
  taskInput: {
    flex: 1,
  },
  addButton: {
    minWidth: 76,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  toolbarActions: {
    flexDirection: 'row',
    gap: 8,
  },
  taskCount: {
    color: colors.mutedText,
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    backgroundColor: colors.surface,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  syncButton: {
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
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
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
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  checkmark: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '700',
  },
  taskText: {
    flex: 1,
    gap: 4,
  },
  taskTitle: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '600',
  },
  completedTitle: {
    color: colors.mutedText,
    textDecorationLine: 'line-through',
  },
  deleteButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  deleteText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  stateText: {
    color: colors.mutedText,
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
    color: colors.mutedText,
    fontSize: 15,
    textAlign: 'center',
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
    lineHeight: 20,
  },
  successText: {
    color: colors.success,
    fontSize: 14,
    lineHeight: 20,
  },
});
