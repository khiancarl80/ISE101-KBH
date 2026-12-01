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
import type { Session } from '@supabase/supabase-js';

import { createTask, deleteTask, listTasks, updateTask } from '@/data/tasks';
import type { CampusTaskRecord } from '@/data/tasks';
import { getSupabaseClient } from '@/lib/supabase';

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
}

export default function TasksScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tasks, setTasks] = useState<CampusTaskRecord[]>([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const requestId = useRef(0);
  const activeUserId = useRef<string | null>(null);

  const loadTasks = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const result = await listTasks();
      if (currentRequestId === requestId.current) {
        setTasks(result);
        return true;
      }
      return false;
    } catch (loadError) {
      if (currentRequestId === requestId.current) {
        setError(getErrorMessage(loadError));
      }
      return false;
    } finally {
      if (currentRequestId === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  const syncSession = useCallback(
    (nextSession: Session | null) => {
      const nextUserId = nextSession?.user.id ?? null;
      if (activeUserId.current !== nextUserId) {
        activeUserId.current = nextUserId;
        requestId.current += 1;
        setTasks([]);
        setError('');
        if (!nextUserId) {
          setLoading(false);
        }
      }
      setSession(nextSession);
      setAuthError('');
      setAuthReady(true);
    },
    []
  );

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    const acceptSession = (nextSession: Session | null) => {
      const nextUserId = nextSession?.user.id ?? null;
      const userChanged = activeUserId.current !== nextUserId;
      syncSession(nextSession);

      if (userChanged && nextUserId) {
        setTimeout(() => {
          if (active && activeUserId.current === nextUserId) {
            void loadTasks();
          }
        }, 0);
      }
    };

    void Promise.resolve()
      .then(() => {
        if (!active) {
          return;
        }

        const supabase = getSupabaseClient();
        const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (active) {
            acceptSession(nextSession);
          }
        });
        unsubscribe = () => data.subscription.unsubscribe();

        return supabase.auth.getSession().then(({ data: sessionData, error: sessionError }) => {
          if (sessionError) {
            throw sessionError;
          }
          if (active) {
            acceptSession(sessionData.session);
          }
        });
      })
      .catch((sessionError: unknown) => {
        if (active) {
          setAuthError(getErrorMessage(sessionError));
          setAuthReady(true);
        }
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [loadTasks, syncSession]);

  const handleSignIn = async () => {
    setBusy(true);
    setAuthError('');
    setMessage('');
    try {
      const { error: signInError } = await getSupabaseClient().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        throw signInError;
      }
      setPassword('');
    } catch (signInError) {
      setAuthError(getErrorMessage(signInError));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setAuthError('');
    try {
      const { error: signOutError } = await getSupabaseClient().auth.signOut();
      if (signOutError) {
        throw signOutError;
      }
      setMessage('You have signed out.');
    } catch (signOutError) {
      setAuthError(getErrorMessage(signOutError));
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
      setError(getErrorMessage(actionError));
    } finally {
      setBusy(false);
    }
  };

  if (!authReady) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator accessibilityLabel="Loading sign-in state" color="#174A7E" />
        <Text style={styles.stateText}>Checking sign-in...</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.screen}>
        <View style={styles.authCard}>
          <Text style={styles.heading}>Campus Tasks</Text>
          <Text style={styles.description}>
            Sign in with an account enabled for your Supabase project to view your tasks.
          </Text>
          <TextInput
            accessibilityLabel="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="Email"
            style={styles.input}
            value={email}
          />
          <TextInput
            accessibilityLabel="Password"
            autoCapitalize="none"
            onChangeText={setPassword}
            onSubmitEditing={() => void handleSignIn()}
            placeholder="Password"
            secureTextEntry
            style={styles.input}
            value={password}
          />
          {authError ? (
            <Text accessibilityRole="alert" style={styles.errorText}>
              {authError}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            disabled={busy || !email.trim() || !password}
            onPress={() => void handleSignIn()}
            style={({ pressed }) => [
              styles.primaryButton,
              (busy || !email.trim() || !password) && styles.disabledButton,
              pressed && styles.pressedButton,
            ]}>
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Sign in</Text>
            )}
          </Pressable>
          <Text style={styles.helperText}>
            Create or enable test accounts in Supabase Auth before signing in.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.listContent}
      data={tasks}
      keyExtractor={task => task.id}
      renderItem={({ item }) => (
        <View style={styles.taskCard}>
          <Pressable
            accessibilityRole="checkbox"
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
            <ActivityIndicator accessibilityLabel="Loading tasks" color="#174A7E" />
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
            <Pressable
              accessibilityRole="button"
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
              style={({ pressed }) => [
                styles.primaryButton,
                styles.addButton,
                (busy || !title.trim()) && styles.disabledButton,
                pressed && styles.pressedButton,
              ]}>
              <Text style={styles.primaryButtonText}>Add</Text>
            </Pressable>
          </View>
          <View style={styles.toolbar}>
            <Text style={styles.taskCount}>
              {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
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
          {busy ? <ActivityIndicator accessibilityLabel="Saving task" color="#174A7E" /> : null}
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
  authCard: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: 14,
    margin: 24,
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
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
  helperText: {
    color: '#526070',
    fontSize: 13,
    lineHeight: 19,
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
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: '#F4F7FB',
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
