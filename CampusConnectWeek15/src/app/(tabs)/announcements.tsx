import { Link } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { AnnouncementCard } from '@/components/AnnouncementCard';
import { SectionHeading } from '@/components/SectionHeading';
import { useAnnouncements } from '@/services/AnnouncementContext';

export default function AnnouncementsScreen() {
  const { announcements, toggleRead } = useAnnouncements();

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.container}
      data={announcements}
      keyExtractor={item => item.id}
      renderItem={({ item }) => (
        <View style={styles.feedItem}>
          <AnnouncementCard announcement={item} onToggleRead={toggleRead} />
        </View>
      )}
      ListHeaderComponent={
        <View style={styles.header}>
          <SectionHeading
            title="Announcements"
            subtitle="Browse campus updates and open an announcement for details."
          />
          <Link href="/announcements/submit" style={styles.submitLink}>
            Submit an announcement
          </Link>
          <Link href="/announcements/remote" style={styles.submitLink}>
            Browse sample remote announcements
          </Link>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 64,
    paddingBottom: 48,
  },
  header: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    marginBottom: 12,
  },
  submitLink: {
    alignSelf: 'flex-start',
    marginHorizontal: 20,
    marginBottom: 8,
    color: '#174A7E',
    fontSize: 16,
    fontWeight: '600',
  },
  feedItem: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    marginBottom: 12,
  },
});
