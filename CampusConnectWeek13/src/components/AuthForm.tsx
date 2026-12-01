import { useState } from 'react';
import {
  ActivityIndicator,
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
        <View style={styles.card}>
          <Text style={styles.title}>{isRegister ? 'Create your account' : 'Welcome back'}</Text>
          <Text style={styles.description}>
            {isRegister
              ? 'Register for CampusConnect with your email and a password.'
              : 'Sign in to access your CampusConnect account.'}
          </Text>

          <TextInput
            accessibilityLabel="Email"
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
          <TextInput
            accessibilityLabel="Password"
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

          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => void submit()}
            style={({ pressed }) => [
              styles.submitButton,
              busy && styles.disabledButton,
              pressed && styles.pressedButton,
            ]}>
            {busy ? (
              <ActivityIndicator accessibilityLabel="Submitting" color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>{isRegister ? 'Create account' : 'Sign in'}</Text>
            )}
          </Pressable>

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
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: 14,
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  title: {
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
  submitButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: '#174A7E',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.6,
  },
  pressedButton: {
    opacity: 0.8,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 4,
  },
  linkPrompt: {
    color: '#526070',
    fontSize: 14,
  },
  link: {
    color: '#174A7E',
    fontSize: 14,
    fontWeight: '700',
  },
  error: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 20,
  },
  notice: {
    color: '#16703C',
    fontSize: 14,
    lineHeight: 20,
  },
});
