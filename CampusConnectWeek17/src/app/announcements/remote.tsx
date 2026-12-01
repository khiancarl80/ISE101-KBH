import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { getAnnouncements } from '@/services/announcementApi';
import type { ApiPost } from '@/types/apiPost';

export default function RemoteAnnouncementsScreen() {
  const [items, setItems] = useState<ApiPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async (isActive: () => boolean = () => true) => {
    setLoading(true);
    setError('');

    try {
      const result = await getAnnouncements();
      if (isActive()) {
        setItems(result);
      }
    } catch (requestError) {
      if (isActive()) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Unable to load announcements.'
        );
      }
    } finally {
      if (isActive()) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => loadData(() => active));

    return () => {
      active = false;
    };
  }, [loadData]);

  if (loading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator accessibilityLabel="Loading announcements" />
        <Text style={styles.stateText}>Loading announcements...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.stateContainer}>
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void loadData()}
          style={styles.retryButton}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.stateText}>No announcements are available.</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.listContent}
      data={items}
      keyExtractor={item => String(item.id)}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.body}>{item.body}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  listContent: {
    flexGrow: 1,
    gap: 12,
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    gap: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E4EAF2',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  title: {
    color: '#111111',
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    color: '#526070',
    fontSize: 15,
    lineHeight: 22,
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
    fontSize: 16,
    textAlign: 'center',
  },
  errorText: {
    color: '#B42318',
    fontSize: 16,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#174A7E',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
