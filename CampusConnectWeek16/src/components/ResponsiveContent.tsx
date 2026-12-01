import type { ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

interface ResponsiveContentProps {
  children: ReactNode;
}

export function ResponsiveContent({ children }: ResponsiveContentProps) {
  const { width } = useWindowDimensions();
  const wide = width >= 700;

  return (
    <View style={[styles.container, wide && styles.wideContainer]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignSelf: 'center',
  },
  wideContainer: {
    maxWidth: 760,
    paddingHorizontal: 24,
  },
});
