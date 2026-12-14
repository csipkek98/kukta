import {
  TabList,
  TabSlot,
  TabTrigger,
  Tabs,
  type TabListProps,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Badge, Text, useTheme } from 'react-native-paper';

import { useCartRemaining } from '@/hooks/use-cart';
import { useMyInvites } from '@/hooks/use-cookbook-admin';
import { useT } from '@/i18n/i18n';
import { MaxContentWidth } from '@/lib/theme';

// Below this width the four sections need the whole bar, so the brand is left out.
const BRAND_BREAKPOINT = 520;

// Web navigation: a top bar with the brand and the four sections.
export default function AppTabs() {
  const t = useT();
  const invites = useMyInvites().data?.length ?? 0;
  const toBuy = useCartRemaining();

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
          <TabTrigger name="cart" href="/cart" asChild>
            <TabButton badge={toBuy}>{t('tab.cart')}</TabButton>
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <TabButton badge={invites}>{t('tab.settings')}</TabButton>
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
  const narrow = useWindowDimensions().width < BRAND_BREAKPOINT;
  return (
    <View
      {...props}
      style={{
        ...styles.bar,
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.outlineVariant,
      }}>
      <View style={[styles.inner, narrow && styles.innerNarrow]}>
        {!narrow && (
          <Text variant="titleLarge" style={{ ...styles.brand, color: theme.colors.primary }}>
            {t('app.name')}
          </Text>
        )}
        {children}
      </View>
    </View>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & { badge?: number };

function TabButton({ children, isFocused, badge, ...props }: TabButtonProps) {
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
      {!!badge && <Badge size={18}>{badge}</Badge>}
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
  // Wraps rather than cutting a section off on very small screens or with large text.
  innerNarrow: { flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: 4 },
  brand: {
    fontWeight: '700',
    marginRight: 'auto',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  slot: { flex: 1 },
});
