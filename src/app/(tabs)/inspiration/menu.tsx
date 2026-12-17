import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Divider, HelperText, Icon, IconButton, List, Text, useTheme } from 'react-native-paper';

import { Chip } from '@/components/chip';
import { ChipRow } from '@/components/chip-row';
import { CookbookPicker, SpeedPicker } from '@/components/inspiration-controls';
import { Screen } from '@/components/screen';
import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import { MENU_MAX, MENU_MIN, useGenerateMenu } from '@/hooks/use-inspiration';
import { useCourseTypes } from '@/hooks/use-lookups';
import type { Speed } from '@/hooks/use-recipes';
import { useT } from '@/i18n/i18n';

export default function MenuGeneratorScreen() {
  const t = useT();
  const theme = useTheme();
  const active = useActiveCookbook();
  const { courseTypes, labelOf } = useCourseTypes();
  const generate = useGenerateMenu();

  const [pickedCookbookId, setCookbookId] = useState<string | null>(null);
  const cookbookId = pickedCookbookId ?? active.cookbook?.id;
  const [count, setCount] = useState(3);
  const [speed, setSpeed] = useState<Speed>(null);
  // Empty = any course type.
  const [courseTypeIds, setCourseTypeIds] = useState<number[]>([]);

  const toggleCourseType = (id: number) =>
    setCourseTypeIds((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));

  const run = () => {
    if (cookbookId) generate.mutate({ cookbookId, count, speed, courseTypeIds });
  };
  const menu = generate.data;

  return (
    <Screen>
      <Card mode="outlined">
        <Card.Content style={styles.controls}>
          <CookbookPicker value={cookbookId} onChange={setCookbookId} />

          <View style={styles.gap}>
            <Text variant="labelMedium">{t('inspiration.count')}</Text>
            <View style={styles.stepper}>
              <IconButton
                icon="minus"
                mode="outlined"
                disabled={count <= MENU_MIN}
                onPress={() => setCount((c) => Math.max(MENU_MIN, c - 1))}
                accessibilityLabel={t('inspiration.decrease')}
              />
              <Text variant="headlineSmall" style={styles.count}>
                {count}
              </Text>
              <IconButton
                icon="plus"
                mode="outlined"
                disabled={count >= MENU_MAX}
                onPress={() => setCount((c) => Math.min(MENU_MAX, c + 1))}
                accessibilityLabel={t('inspiration.increase')}
              />
            </View>
          </View>

          <View style={styles.gap}>
            <Text variant="labelMedium">{t('recipe.course_type')}</Text>
            <ChipRow gap={6}>
              <Chip
                selected={courseTypeIds.length === 0}
                showSelectedCheck={false}
                mode={courseTypeIds.length === 0 ? 'flat' : 'outlined'}
                onPress={() => setCourseTypeIds([])}>
                {t('recipe.course_any')}
              </Chip>
              {courseTypes.map((c) => {
                const selected = courseTypeIds.includes(c.id);
                return (
                  <Chip
                    key={c.id}
                    selected={selected}
                    showSelectedCheck={false}
                    mode={selected ? 'flat' : 'outlined'}
                    onPress={() => toggleCourseType(c.id)}>
                    {c.label}
                  </Chip>
                );
              })}
            </ChipRow>
          </View>

          <SpeedPicker value={speed} onChange={setSpeed} />

          <Button
            mode="contained"
            icon={menu ? 'refresh' : 'silverware-fork-knife'}
            onPress={run}
            loading={generate.isPending}
            disabled={!cookbookId || generate.isPending}
            style={styles.go}>
            {menu ? t('inspiration.again') : t('inspiration.generate')}
          </Button>
        </Card.Content>
      </Card>

      {generate.isError && <HelperText type="error">{t('common.error')}</HelperText>}

      {menu && (
        <Card mode="outlined">
          {menu.length === 0 ? (
            <Card.Content style={styles.message}>
              <Text variant="bodyLarge">{t('inspiration.no_match')}</Text>
            </Card.Content>
          ) : (
            <View>
              {/* Compare with the count of the run that produced this menu, not the current stepper value. */}
              {menu.length < (generate.variables?.count ?? 0) && (
                <HelperText type="info" style={styles.note}>
                  {t('inspiration.fewer_found', { count: menu.length })}
                </HelperText>
              )}
              {menu.map((recipe, index) => (
                <View key={recipe.id}>
                  {index > 0 && <Divider />}
                  <List.Item
                    title={recipe.name}
                    description={[labelOf(recipe.course_type_id), recipe.side_dishes.join(', ')]
                      .filter(Boolean)
                      .join(' · ')}
                    left={() => (
                      <Text variant="titleMedium" style={[styles.number, { color: theme.colors.primary }]}>
                        {index + 1}.
                      </Text>
                    )}
                    right={() =>
                      recipe.is_fast ? (
                        <View style={styles.center}>
                          <Icon source="lightning-bolt" size={20} color={theme.colors.primary} />
                        </View>
                      ) : null
                    }
                    // withAnchor: put the recipe list under it, so the recipe page has a back button.
                    onPress={() =>
                      router.push({ pathname: '/recipes/[id]', params: { id: recipe.id } }, { withAnchor: true })
                    }
                  />
                </View>
              ))}
            </View>
          )}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 16 },
  gap: { gap: 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  count: { minWidth: 32, textAlign: 'center' },
  go: { alignSelf: 'flex-start' },
  message: { alignItems: 'center', paddingVertical: 24 },
  note: { paddingHorizontal: 16, paddingTop: 8 },
  number: { alignSelf: 'center', marginLeft: 16, minWidth: 24 },
  center: { justifyContent: 'center' },
});
