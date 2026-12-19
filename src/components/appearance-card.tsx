import { Pressable, StyleSheet, View } from 'react-native';
import { Card, Icon, Text, useTheme } from 'react-native-paper';

import { ResponsiveSegmentedButtons } from '@/components/responsive-segmented-buttons';
import { useIsReadOnly } from '@/hooks/use-cookbooks';
import { useUpdateProfile } from '@/hooks/use-cookbook-admin';
import { useT } from '@/i18n/i18n';
import { useAppearance, type ColorMode } from '@/lib/appearance';
import { themeIds, themeSwatch, type ThemeId } from '@/lib/theme';

/** Settings card to pick the colour theme and light / dark mode. Stored on this device. */
export function AppearanceCard() {
  const t = useT();
  const theme = useTheme();
  const { themeId, setThemeId, mode, setMode, scheme } = useAppearance();
  const readOnly = useIsReadOnly();
  const updateProfile = useUpdateProfile();

  // The choice belongs to the account; a read-only account cannot write its profile and keeps it on this device.
  const chooseMode = (next: ColorMode) => {
    setMode(next);
    if (!readOnly) updateProfile.mutate({ color_mode: next });
  };
  const chooseTheme = (id: ThemeId) => {
    setThemeId(id);
    if (!readOnly) updateProfile.mutate({ theme: id });
  };

  return (
    <Card mode="outlined">
      <Card.Title title={t('settings.appearance')} titleVariant="titleMedium" />
      <Card.Content style={styles.content}>
        <ResponsiveSegmentedButtons
          value={mode}
          onValueChange={(value) => chooseMode(value as ColorMode)}
          buttons={[
            { value: 'system', label: t('appearance.system'), icon: 'theme-light-dark' },
            { value: 'light', label: t('appearance.light'), icon: 'white-balance-sunny' },
            { value: 'dark', label: t('appearance.dark'), icon: 'weather-night' },
          ]}
        />

        <View style={styles.swatches}>
          {themeIds.map((id) => {
            const selected = id === themeId;
            return (
              <Pressable
                key={id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={t(`theme.${id}`)}
                onPress={() => chooseTheme(id)}
                style={styles.swatch}>
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: themeSwatch(id, scheme),
                      borderColor: selected ? theme.colors.onSurface : theme.colors.outlineVariant,
                      borderWidth: selected ? 3 : 1,
                    },
                  ]}>
                  {selected && <Icon source="check" size={22} color={theme.colors.surface} />}
                </View>
                <Text variant="labelSmall" numberOfLines={1} style={{ color: theme.colors.onSurfaceVariant }}>
                  {t(`theme.${id}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  swatch: { alignItems: 'center', gap: 4, width: 84 },
  dot: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
