import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { useAnnouncements } from '@/services/AnnouncementContext';

export default function AnnouncementDetailsScreen() {
  const { id: routeId } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = typeof routeId === 'string' ? routeId : undefined;
  const { announcements, toggleRead } = useAnnouncements();
  const [shareMessage, setShareMessage] = useState('');
  const announcement = id ? announcements.find(item => item.id === id) : undefined;

  if (!announcement) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.title}>Announcement not found</Text>
        <Text style={styles.body}>
          This announcement may have been removed or the link may be incorrect.
        </Text>
        <ActionButton label="Go Back" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{announcement.title}</Text>
      <Text style={styles.body}>Category: {announcement.category}</Text>
      <Text style={styles.body}>{announcement.details}</Text>
      <Text style={styles.body}>Status: {announcement.read ? 'Read' : 'Unread'}</Text>
      <ActionButton
        label={`Mark as ${announcement.read ? 'Unread' : 'Read'}`}
        accessibilityLabel={`Mark ${announcement.title} as ${announcement.read ? 'unread' : 'read'}`}
        onPress={() => toggleRead(announcement.id)}
      />
      <ActionButton
        label="Share Announcement"
        accessibilityLabel={`Share announcement: ${announcement.title}`}
        onPress={() => {
          void shareAnnouncement(
            announcement.title,
            announcement.category,
            announcement.details
          );
        }}
      />
      {shareMessage ? (
        <Text accessibilityLiveRegion="polite" style={styles.feedback}>
          {shareMessage}
        </Text>
      ) : null}
      <ActionButton label="Back to Previous Screen" onPress={() => router.back()} />
    </ScrollView>
  );

  async function shareAnnouncement(title: string, category: string, details: string) {
    try {
      const result = await Share.share({
        title: `Campus Connect: ${title}`,
        message: `Campus Connect announcement\n${title}\nCategory: ${category}\n${details}`,
      });

      if (result.action === Share.dismissedAction) {
        setShareMessage('Sharing cancelled.');
      } else if (result.action === Share.sharedAction) {
        setShareMessage('Announcement ready to share.');
      } else {
        setShareMessage('Share sheet closed.');
      }
    } catch {
      setShareMessage('Unable to open the share sheet. Please try again.');
    }
  }
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    gap: 16,
    padding: 24,
    backgroundColor: '#F4F7FB',
  },
  notFound: {
    flex: 1,
    justifyContent: 'center',
    gap: 8,
    padding: 24,
    backgroundColor: '#F4F7FB',
  },
  title: {
    color: '#111111',
    fontSize: 24,
    fontWeight: '700',
  },
  body: {
    color: '#526070',
    fontSize: 16,
    lineHeight: 24,
  },
  feedback: {
    color: '#174A7E',
    fontSize: 15,
    lineHeight: 22,
  },
});
