import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AnnouncementProvider } from '@/services/AnnouncementContext';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnnouncementProvider>
        <AnimatedSplashOverlay />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="announcements/submit" options={{ title: 'Submit Announcement' }} />
          <Stack.Screen name="announcements/[id]" options={{ title: 'Announcement' }} />
          <Stack.Screen name="announcements/remote" options={{ title: 'Remote Announcements' }} />
        </Stack>
      </AnnouncementProvider>
    </ThemeProvider>
  );
}
