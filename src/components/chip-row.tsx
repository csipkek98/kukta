import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

/**
 * A row of choice chips. Wraps on web, where a mouse cannot swipe a hidden
 * scrollbar; swipes sideways on phones to save height.
 */
export function ChipRow({ gap = 8, children }: { gap?: number; children: ReactNode }) {
  if (Platform.OS === 'web') {
    return <View style={[styles.wrap, { gap }]}>{children}</View>;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.row, { gap }]}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 2 },
  row: { paddingVertical: 2 },
});
