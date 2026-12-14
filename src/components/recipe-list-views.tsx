import { StyleSheet, View } from 'react-native';
import { DataTable, Divider, Icon, IconButton, List, Text, useTheme } from 'react-native-paper';

import type { RecipeListRow } from '@/hooks/use-recipes';
import { useCourseTypes } from '@/hooks/use-lookups';
import { useT } from '@/i18n/i18n';

type Props = {
  rows: RecipeListRow[];
  onOpen: (id: string) => void;
  /** Present only when the user may delete recipes in this cookbook. */
  onDelete?: (row: RecipeListRow) => void;
};

/** Wide screens: a table with name, course, speed and side dishes. */
export function RecipeTable({ rows, onOpen, onDelete }: Props) {
  const t = useT();
  const { labelOf } = useCourseTypes();

  return (
    <>
      <DataTable.Header>
        <DataTable.Title style={styles.nameCol}>{t('recipe.name')}</DataTable.Title>
        <DataTable.Title>{t('recipe.course_type')}</DataTable.Title>
        <DataTable.Title>{t('recipe.speed')}</DataTable.Title>
        <DataTable.Title>{t('recipe.side_dishes')}</DataTable.Title>
        {onDelete && <DataTable.Title style={styles.actionCol}>{''}</DataTable.Title>}
      </DataTable.Header>
      {rows.map((recipe) => (
        <DataTable.Row key={recipe.id} onPress={() => onOpen(recipe.id)}>
          <DataTable.Cell style={styles.nameCol}>
            <Text variant="bodyLarge" numberOfLines={1}>
              {recipe.name}
            </Text>
          </DataTable.Cell>
          <DataTable.Cell>{labelOf(recipe.course_type_id) ?? '–'}</DataTable.Cell>
          <DataTable.Cell>
            {recipe.is_fast ? t('recipe.speed_fast') : t('recipe.speed_slow')}
          </DataTable.Cell>
          <DataTable.Cell>{recipe.side_dishes.join(', ') || '–'}</DataTable.Cell>
          {onDelete && (
            <View style={[styles.actionCol, styles.actionCell]}>
              <IconButton
                icon="delete-outline"
                size={20}
                onPress={() => onDelete(recipe)}
                accessibilityLabel={`${t('common.delete')}: ${recipe.name}`}
              />
            </View>
          )}
        </DataTable.Row>
      ))}
    </>
  );
}

/** Phones: a simplified list — name, plus course and side dishes on one line. */
export function RecipeCompactList({ rows, onOpen, onDelete }: Props) {
  const t = useT();
  const theme = useTheme();
  const { labelOf } = useCourseTypes();

  return (
    <View>
      {rows.map((recipe, index) => (
        <View key={recipe.id}>
          {index > 0 && <Divider />}
          <List.Item
            title={recipe.name}
            titleNumberOfLines={2}
            description={[labelOf(recipe.course_type_id), recipe.side_dishes.join(', ')]
              .filter(Boolean)
              .join(' · ')}
            onPress={() => onOpen(recipe.id)}
            style={styles.compactItem}
            right={() => (
              <View style={styles.compactRight}>
                {recipe.is_fast && (
                  <View accessibilityLabel={t('recipe.speed_fast')}>
                    <Icon source="lightning-bolt" size={20} color={theme.colors.primary} />
                  </View>
                )}
                {onDelete && (
                  <IconButton
                    icon="delete-outline"
                    size={20}
                    onPress={() => onDelete(recipe)}
                    accessibilityLabel={`${t('common.delete')}: ${recipe.name}`}
                  />
                )}
              </View>
            )}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  nameCol: { flex: 2 },
  actionCol: { flex: 0, width: 48 },
  actionCell: { justifyContent: 'center', alignItems: 'center' },
  compactItem: { paddingRight: 0 },
  compactRight: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40 },
});
