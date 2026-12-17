import type { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';

import { MaxContentWidth } from '@/lib/theme';

type StackScreenOptions = ComponentProps<typeof Stack>['screenOptions'];

type HeaderProps = {
  options: { title?: string };
  back?: unknown;
  navigation: { goBack: () => void };
};

/** Web header: same centred, width-limited column as the nav bar and page content. */
function WebHeader({ options, back, navigation }: HeaderProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: theme.colors.background, borderColor: theme.colors.outlineVariant },
      ]}>
      <View style={styles.inner}>
        {!!back && (
          <IconButton icon="arrow-left" size={22} onPress={navigation.goBack} style={styles.back} />
        )}
        <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onBackground }}>
          {options.title}
        </Text>
      </View>
    </View>
  );
}

const webOptions = { header: (props: HeaderProps) => <WebHeader {...props} /> };

export function useStackScreenOptions(): StackScreenOptions {
  return Platform.OS === 'web' ? (webOptions as StackScreenOptions) : undefined;
}

const styles = StyleSheet.create({
  bar: { borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'center' },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    minHeight: 52,
  },
  back: { marginLeft: -12 },
});
