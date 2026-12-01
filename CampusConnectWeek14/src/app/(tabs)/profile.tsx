import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/contexts/AuthContext';
import { logout } from '@/services/authService';

export default function ProfileScreen() {
  const { session, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleLogout = async () => {
    setBusy(true);
    setError('');
    try {
      await logout();
    } catch {
      setError('Unable to sign out. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator accessibilityLabel="Loading profile" color="#174A7E" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Student Profile</Text>
      <Text style={styles.description}>Welcome to your Campus Connect profile.</Text>
      <Text style={styles.identity}>
        Signed in as {session?.user.email ?? session?.user.id ?? 'your account'}
      </Text>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() => void handleLogout()}
        style={({ pressed }) => [styles.logoutButton, pressed && styles.pressedButton]}>
        {busy ? (
          <ActivityIndicator accessibilityLabel="Signing out" color="#FFFFFF" />
        ) : (
          <Text style={styles.logoutText}>Sign out</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F4F7FB',
  },
  title: {
    color: '#111111',
    fontSize: 26,
    fontWeight: '700',
  },
  description: {
    marginTop: 8,
    color: '#526070',
    fontSize: 15,
  },
  identity: {
    marginTop: 16,
    color: '#526070',
    fontSize: 15,
  },
  error: {
    marginTop: 12,
    color: '#B42318',
    fontSize: 14,
  },
  logoutButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: '#174A7E',
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  pressedButton: {
    opacity: 0.8,
  },
});
