import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link } from 'expo-router';

import { useAuth } from '@/contexts/AuthContext';
import { login, register } from '@/services/authService';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ResponsiveContent } from '@/components/ResponsiveContent';
import { colors, spacing, typography } from '@/theme/tokens';

type AuthMode = 'login' | 'register';

export function AuthForm({ mode }: { mode: AuthMode }) {
  const { error: sessionError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isRegister = mode === 'register';

  const submit = async () => {
    const normalizedEmail = email.trim();
    setError('');
    setNotice('');

    if (!normalizedEmail || !password) {
      setError('Enter both your email and password.');
      return;
    }

    setBusy(true);
    try {
      if (isRegister) {
        const data = await register(normalizedEmail, password);
        if (!data.session) {
          setNotice('Account created. Check your email to confirm your account before signing in.');
        }
      } else {
        await login(normalizedEmail, password);
      }
    } catch {
      setError(
        isRegister
          ? 'Unable to create your account. Check your details and try again.'
          : 'Unable to sign in. Check your email and password, then try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ResponsiveContent>
          <View style={styles.card}>
            <Text style={styles.title}>{isRegister ? 'Create your account' : 'Welcome back'}</Text>
            <Text style={styles.description}>
              {isRegister
                ? 'Register for CampusConnect with your email and a password.'
                : 'Sign in to access your CampusConnect account.'}
            </Text>

            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              accessibilityLabel="Email"
              accessibilityHint="Enter the email address for your account."
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="Email"
              returnKeyType="next"
              style={styles.input}
              value={email}
            />
            <Text style={styles.fieldLabel}>Password</Text>
            <TextInput
              accessibilityLabel="Password"
              accessibilityHint={
                isRegister
                  ? 'Create a password for your account.'
                  : 'Enter your account password.'
              }
              autoCapitalize="none"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              onChangeText={setPassword}
              onSubmitEditing={() => void submit()}
              placeholder="Password"
              returnKeyType="done"
              secureTextEntry
              style={styles.input}
              value={password}
            />

            {sessionError ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {sessionError}
              </Text>
            ) : null}
            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}
            {notice ? (
              <Text accessibilityRole="alert" style={styles.notice}>
                {notice}
              </Text>
            ) : null}

            <PrimaryButton
              title={isRegister ? 'Create account' : 'Sign in'}
              accessibilityLabel={isRegister ? 'Create account' : 'Sign in'}
              onPress={() => void submit()}
              disabled={busy}
              loading={busy}
            />

            <View style={styles.linkRow}>
              <Text style={styles.linkPrompt}>
                {isRegister ? 'Already have an account?' : 'New to CampusConnect?'}
              </Text>
              <Link href={isRegister ? '/login' : '/register'} asChild>
                <Pressable accessibilityRole="link">
                  <Text style={styles.link}>{isRegister ? 'Sign in' : 'Register'}</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ResponsiveContent>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: spacing.sm + spacing.xs,
    padding: spacing.lg,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  title: {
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
    marginBottom: -spacing.xs,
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
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingTop: spacing.xs,
  },
  linkPrompt: {
    color: colors.mutedText,
    fontSize: 14,
  },
  link: {
    minHeight: 44,
    textAlignVertical: 'center',
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    lineHeight: 20,
  },
  notice: {
    color: colors.success,
    fontSize: 14,
    lineHeight: 20,
  },
});
