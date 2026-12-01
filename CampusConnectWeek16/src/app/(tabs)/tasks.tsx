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
import { useAuth } from '@/contexts/AuthContext';
import { createTask, deleteTask, listTasks, updateTask } from '@/data/tasks';
import type { CampusTaskRecord } from '@/data/tasks';
import { logout } from '@/services/authService';
import { colors, spacing, typography } from '@/theme/tokens';

export default function TasksScreen() {
  const { session, loading: authLoading } = useAuth();
  const [tasks, setTasks] = useState<CampusTaskRecord[]>([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const requestId = useRef(0);
  const [tasksUserId, setTasksUserId] = useState<string | null>(null);
  const userId = session?.user.id;

  const loadTasks = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const result = await listTasks();
      if (currentRequestId === requestId.current) {
        setTasks(result);
        setTasksUserId(userId ?? null);
        return true;
      }
      return false;
    } catch (loadError) {
      if (currentRequestId === requestId.current) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load tasks.');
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

    const timeout = setTimeout(() => {
      void loadTasks();
    }, 0);
    return () => {
      clearTimeout(timeout);
      requestId.current += 1;
    };
  }, [authLoading, loadTasks, userId]);

  const handleSignOut = async () => {
    setBusy(true);
    setError('');
    try {
      await logout();
      setMessage('You have signed out.');
    } catch {
      setError('Unable to sign out. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const performTaskAction = async (action: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      if (await loadTasks()) {
        setMessage(successMessage);
      }
    } catch (actionError) {
      setError(
        actionError instanceof Error ? actionError.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator accessibilityLabel="Loading sign-in state" color={colors.primary} />
        <Text style={styles.stateText}>Checking sign-in...</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.stateText}>Returning to sign in...</Text>
      </View>
    );
  }

  const visibleTasks = tasksUserId === session.user.id ? tasks : [];

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.listContent}
      data={visibleTasks}
      keyExtractor={task => task.id}
      renderItem={({ item }) => (
        <View style={styles.taskCard}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={`${item.title}, ${item.is_complete ? 'completed' : 'not completed'}`}
            accessibilityState={{ checked: item.is_complete, disabled: busy }}
            disabled={busy}
            onPress={() =>
              void performTaskAction(
                async () => {
                  await updateTask(item.id, !item.is_complete);
                },
                item.is_complete ? 'Task marked incomplete.' : 'Task completed.'
              )
            }
            style={styles.taskDetails}>
            <View style={[styles.checkbox, item.is_complete && styles.checkedBox]}>
              {item.is_complete ? <Text style={styles.checkmark}>{'\u2713'}</Text> : null}
            </View>
            <View style={styles.taskText}>
              <Text style={[styles.taskTitle, item.is_complete && styles.completedTitle]}>
                {item.title}
              </Text>
              <Text style={styles.taskDate}>
                {new Date(item.created_at).toLocaleDateString()}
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
                  await deleteTask(item.id);
                },
                'Task deleted.'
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
            <ActivityIndicator accessibilityLabel="Loading tasks" color={colors.primary} />
            <Text style={styles.stateText}>Loading tasks...</Text>
          </View>
        ) : (
          <Text style={styles.emptyText}>No tasks yet. Add one above to get started.</Text>
        )
      }
      ListHeaderComponent={
        <View style={styles.listHeader}>
          <Text style={styles.heading}>Campus Tasks</Text>
          <Text style={styles.description}>
            Signed in as {session.user.email ?? 'your account'}. Your tasks are protected by
            Supabase Row Level Security.
          </Text>
          <Text style={styles.fieldLabel}>New task</Text>
          <View style={styles.addRow}>
            <TextInput
              accessibilityLabel="New task title"
              onChangeText={setTitle}
              onSubmitEditing={() =>
                void performTaskAction(
                  async () => {
                    await createTask(title);
                    setTitle('');
                  },
                  'Task added.'
                )
              }
              placeholder="What do you need to do?"
              returnKeyType="done"
              style={[styles.input, styles.taskInput]}
              value={title}
            />
            <PrimaryButton
              title="Add"
              accessibilityLabel="Add task"
              style={styles.addButton}
              disabled={busy || !title.trim()}
              onPress={() =>
                void performTaskAction(
                  async () => {
                    await createTask(title);
                    setTitle('');
                  },
                  'Task added.'
                )
              }
            />
          </View>
          <View style={styles.toolbar}>
            <Text style={styles.taskCount}>
              {visibleTasks.length} {visibleTasks.length === 1 ? 'task' : 'tasks'}
            </Text>
            <View style={styles.toolbarActions}>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void loadTasks()}
                style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Refresh</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void handleSignOut()}
                style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Sign out</Text>
              </Pressable>
            </View>
          </View>
          {error ? (
            <Text accessibilityRole="alert" style={styles.errorText}>
              {error}
            </Text>
          ) : null}
          {message ? <Text style={styles.successText}>{message}</Text> : null}
          {busy ? <ActivityIndicator accessibilityLabel="Saving task" color={colors.primary} /> : null}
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
    flexWrap: 'wrap',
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
  taskDate: {
    color: colors.mutedText,
    fontSize: 12,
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
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: colors.background,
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
