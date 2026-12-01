import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ActivityIndicator, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AnnouncementProvider } from '@/services/AnnouncementContext';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator accessibilityLabel="Restoring sign-in session" color="#174A7E" />
        <Text style={styles.loadingText}>Checking sign-in...</Text>
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Protected guard={!session} redirectTo="/">
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(session)} redirectTo="/login">
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="explore" />
        <Stack.Screen name="announcements/submit" options={{ title: 'Submit Announcement' }} />
        <Stack.Screen name="announcements/[id]" options={{ title: 'Announcement' }} />
        <Stack.Screen name="announcements/remote" options={{ title: 'Remote Announcements' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <AnnouncementProvider>
          <AnimatedSplashOverlay />
          <RootNavigator />
        </AnnouncementProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#F4F7FB',
  },
  loadingText: {
    color: '#526070',
    fontSize: 15,
  },
});
