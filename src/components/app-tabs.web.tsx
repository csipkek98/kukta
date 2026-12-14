import {
  TabList,
  TabSlot,
  TabTrigger,
  Tabs,
  type TabListProps,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { useT } from '@/i18n/i18n';
import { MaxContentWidth } from '@/lib/theme';

// Web navigation: a top bar with the brand and the three sections.
export default function AppTabs() {
  const t = useT();

  return (
    <Tabs>
      <TabList asChild>
        <TopBar>
          <TabTrigger name="recipes" href="/recipes" asChild>
            <TabButton>{t('tab.recipes')}</TabButton>
          </TabTrigger>
          <TabTrigger name="inspiration" href="/inspiration" asChild>
            <TabButton>{t('tab.inspiration')}</TabButton>
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <TabButton>{t('tab.settings')}</TabButton>
          </TabTrigger>
        </TopBar>
      </TabList>
      <TabSlot style={styles.slot} />
    </Tabs>
  );
}

// Receives TabList's props; sets its own style (Slot children must not get style arrays).
function TopBar({ children, style: _style, ...props }: TabListProps) {
  const t = useT();
  const theme = useTheme();
  return (
    <View
      {...props}
      style={{
        ...styles.bar,
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.outlineVariant,
      }}>
      <View style={styles.inner}>
        <Text variant="titleLarge" style={{ ...styles.brand, color: theme.colors.primary }}>
          {t('app.name')}
        </Text>
        {children}
      </View>
    </View>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'>;

function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      {...props}
      style={({ pressed }) => ({
        ...styles.button,
        backgroundColor: isFocused ? theme.colors.secondaryContainer : 'transparent',
        opacity: pressed ? 0.7 : 1,
      })}>
      <Text
        variant="labelLarge"
        style={{ color: isFocused ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant }}>
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  brand: {
    fontWeight: '700',
    marginRight: 'auto',
  },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  slot: { flex: 1 },
});
