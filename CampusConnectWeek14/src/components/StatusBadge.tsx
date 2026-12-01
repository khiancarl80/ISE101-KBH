import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme/tokens';

type TaskSyncStatus = 'pending' | 'synced' | 'failed';

interface StatusBadgeProps {
  status: TaskSyncStatus;
  label: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.badge,
        status === 'pending' && styles.pending,
        status === 'synced' && styles.synced,
        status === 'failed' && styles.failed,
      ]}>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
  },
  pending: {
    backgroundColor: colors.pendingBackground,
  },
  synced: {
    backgroundColor: colors.successBackground,
  },
  failed: {
    backgroundColor: colors.dangerBackground,
  },
  label: {
    color: colors.text,
    fontSize: typography.caption,
    fontWeight: '600',
  },
});
