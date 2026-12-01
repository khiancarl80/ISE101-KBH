import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { useAnnouncements } from '@/services/AnnouncementContext';

export default function AnnouncementDetailsScreen() {
  const { id: routeId } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = typeof routeId === 'string' ? routeId : undefined;
  const { announcements, toggleRead } = useAnnouncements();
  const [shareMessage, setShareMessage] = useState('');
  const [showSharePreview, setShowSharePreview] = useState(false);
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
        label="Preview & Share"
        accessibilityLabel={`Preview sharing for announcement: ${announcement.title}`}
        onPress={() => {
          setShareMessage('');
          setShowSharePreview(true);
        }}
      />
      {showSharePreview ? (
        <View style={styles.preview} accessibilityRole="summary">
          <Text style={styles.previewLabel}>Safe sharing preview</Text>
          <Text style={styles.previewText}>Campus Connect announcement</Text>
          <Text style={styles.previewText}>{announcement.title}</Text>
          <Text style={styles.previewText}>Category: {announcement.category}</Text>
          <Text style={styles.privacyNote}>
            Only the title and category will be shared. Announcement details and private
            account information are excluded.
          </Text>
          <View style={styles.previewActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel sharing"
              onPress={() => {
                setShowSharePreview(false);
                setShareMessage('Sharing cancelled.');
              }}
              style={[styles.previewButton, styles.cancelButton]}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Confirm and share announcement"
              onPress={() => {
                void shareAnnouncement(announcement.title, announcement.category);
              }}
              style={[styles.previewButton, styles.confirmButton]}>
              <Text style={styles.confirmButtonText}>Share</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      {shareMessage ? (
        <Text accessibilityLiveRegion="polite" style={styles.feedback}>
          {shareMessage}
        </Text>
      ) : null}
      <ActionButton label="Back to Previous Screen" onPress={() => router.back()} />
    </ScrollView>
  );

  async function shareAnnouncement(title: string, category: string) {
    try {
      const result = await Share.share({
        title: `Campus Connect: ${title}`,
        message: `Campus Connect announcement\n${title}\nCategory: ${category}`,
      });

      setShowSharePreview(false);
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
  preview: {
    gap: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#B7C6D6',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  previewLabel: {
    color: '#174A7E',
    fontSize: 16,
    fontWeight: '700',
  },
  previewText: {
    color: '#111111',
    fontSize: 15,
    lineHeight: 22,
  },
  privacyNote: {
    color: '#526070',
    fontSize: 13,
    lineHeight: 19,
  },
  previewActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  previewButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 9,
  },
  cancelButton: {
    borderColor: '#B7C6D6',
    backgroundColor: '#FFFFFF',
  },
  cancelButtonText: {
    color: '#526070',
    fontWeight: '600',
  },
  confirmButton: {
    borderColor: '#174A7E',
    backgroundColor: '#174A7E',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
