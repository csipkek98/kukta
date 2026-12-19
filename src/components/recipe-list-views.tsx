import { StyleSheet, View } from 'react-native';
import { DataTable, Divider, Icon, IconButton, List, Text, useTheme } from 'react-native-paper';

import { RecipeImage } from '@/components/recipe-image';
import type { RecipeListRow, RecipeSort, SortColumn } from '@/hooks/use-recipes';
import { useCourseTypes } from '@/hooks/use-lookups';
import { useT } from '@/i18n/i18n';

type Props = {
  rows: RecipeListRow[];
  /** The column the rows are ordered by, and in which direction. */
  sort: RecipeSort;
  /** A column header was pressed. */
  onSort: (column: SortColumn) => void;
  /** Present only when rows of several cookbooks are listed together. */
  cookbookName?: (row: RecipeListRow) => string | undefined;
  /** Whether the user may edit and delete this row. */
  canModify: (row: RecipeListRow) => boolean;
  onOpen: (id: string) => void;
  /** Present only when the user may edit at least one of the rows. */
  onEdit?: (id: string) => void;
  /** Present only when the user may delete at least one of the rows. */
  onDelete?: (row: RecipeListRow) => void;
};

/** Header props of a sortable column: the arrow shows only on the sorted one. */
function sortable(column: SortColumn, sort: RecipeSort, onSort: Props['onSort']) {
  return {
    sortDirection:
      sort.column !== column ? undefined : sort.ascending ? ('ascending' as const) : ('descending' as const),
    onPress: () => onSort(column),
    accessibilityRole: 'button' as const,
  };
}

/** Wide screens: a table with name, course, speed and side dishes. */
export function RecipeTable({
  rows,
  sort,
  onSort,
  cookbookName,
  canModify,
  onOpen,
  onEdit,
  onDelete,
}: Props) {
  const t = useT();
  const { labelOf } = useCourseTypes();

  return (
    <>
      <DataTable.Header>
        <DataTable.Title style={styles.nameCol} {...sortable('name', sort, onSort)}>
          {t('recipe.name')}
        </DataTable.Title>
        {cookbookName && (
          <DataTable.Title {...sortable('cookbook', sort, onSort)}>{t('recipe.cookbook')}</DataTable.Title>
        )}
        <DataTable.Title {...sortable('course_type', sort, onSort)}>
          {t('recipe.course_type')}
        </DataTable.Title>
        <DataTable.Title {...sortable('speed', sort, onSort)}>{t('recipe.speed')}</DataTable.Title>
        <DataTable.Title {...sortable('side_dishes', sort, onSort)}>
          {t('recipe.side_dishes')}
        </DataTable.Title>
        <DataTable.Title {...sortable('source', sort, onSort)}>{t('recipe.source')}</DataTable.Title>
        {onEdit && <DataTable.Title style={styles.actionCol}>{''}</DataTable.Title>}
        {onDelete && <DataTable.Title style={styles.actionCol}>{''}</DataTable.Title>}
      </DataTable.Header>
      {rows.map((recipe) => (
        <DataTable.Row key={recipe.id} onPress={() => onOpen(recipe.id)}>
          <DataTable.Cell style={styles.nameCol}>
            <View style={styles.nameCell}>
              {recipe.image_path && <RecipeImage path={recipe.image_path} style={styles.thumbSmall} />}
              <Text variant="bodyLarge" numberOfLines={1} style={styles.name}>
                {recipe.name}
              </Text>
            </View>
          </DataTable.Cell>
          {cookbookName && <DataTable.Cell>{cookbookName(recipe) ?? '–'}</DataTable.Cell>}
          <DataTable.Cell>{labelOf(recipe.course_type_id) ?? '–'}</DataTable.Cell>
          <DataTable.Cell>
            {recipe.is_fast ? t('recipe.speed_fast') : t('recipe.speed_slow')}
          </DataTable.Cell>
          <DataTable.Cell>{recipe.side_dishes.join(', ') || '–'}</DataTable.Cell>
          <DataTable.Cell>{recipe.is_imported ? t('recipe.source_imported') : t('recipe.source_own')}</DataTable.Cell>
          {onEdit && (
            <View style={[styles.actionCol, styles.actionCell]}>
              {canModify(recipe) && (
                <IconButton
                  icon="pencil-outline"
                  size={20}
                  onPress={() => onEdit(recipe.id)}
                  accessibilityLabel={`${t('common.edit')}: ${recipe.name}`}
                />
              )}
            </View>
          )}
          {onDelete && (
            <View style={[styles.actionCol, styles.actionCell]}>
              {canModify(recipe) && (
                <IconButton
                  icon="delete-outline"
                  size={20}
                  onPress={() => onDelete(recipe)}
                  accessibilityLabel={`${t('common.delete')}: ${recipe.name}`}
                />
              )}
            </View>
          )}
        </DataTable.Row>
      ))}
    </>
  );
}

/** Phones: a simplified list — name, plus course and side dishes on one line. */
export function RecipeCompactList({
  rows,
  sort,
  onSort,
  cookbookName,
  canModify,
  onOpen,
  onEdit,
  onDelete,
}: Props) {
  const t = useT();
  const theme = useTheme();
  const { labelOf } = useCourseTypes();

  return (
    <View>
      {/* No columns here, but the main ones can still be sorted by. */}
      <DataTable.Header>
        <DataTable.Title {...sortable('name', sort, onSort)}>{t('recipe.name')}</DataTable.Title>
        <DataTable.Title {...sortable('course_type', sort, onSort)}>
          {t('recipe.course_type')}
        </DataTable.Title>
        <DataTable.Title {...sortable('speed', sort, onSort)}>{t('recipe.speed')}</DataTable.Title>
      </DataTable.Header>
      {rows.map((recipe, index) => (
        <View key={recipe.id}>
          {index > 0 && <Divider />}
          <List.Item
            title={recipe.name}
            titleNumberOfLines={2}
            description={[
              cookbookName?.(recipe),
              labelOf(recipe.course_type_id),
              recipe.side_dishes.join(', '),
            ]
              .filter(Boolean)
              .join(' · ')}
            onPress={() => onOpen(recipe.id)}
            style={styles.compactItem}
            left={
              recipe.image_path
                ? () => <RecipeImage path={recipe.image_path!} style={styles.thumb} />
                : undefined
            }
            right={() => (
              <View style={styles.compactRight}>
                {recipe.is_imported && (
                  <View accessibilityLabel={t('recipe.source_imported')}>
                    <Icon source="download" size={20} color={theme.colors.primary} />
                  </View>
                )}
                {recipe.is_fast && (
                  <View accessibilityLabel={t('recipe.speed_fast')}>
                    <Icon source="lightning-bolt" size={20} color={theme.colors.primary} />
                  </View>
                )}
                {onEdit && canModify(recipe) && (
                  <IconButton
                    icon="pencil-outline"
                    size={20}
                    onPress={() => onEdit(recipe.id)}
                    accessibilityLabel={`${t('common.edit')}: ${recipe.name}`}
                  />
                )}
                {onDelete && canModify(recipe) && (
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
  nameCell: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  name: { flexShrink: 1 },
  thumbSmall: { width: 48, height: 36, borderRadius: 6 },
  thumb: { width: 72, height: 54, marginLeft: 16, alignSelf: 'center', borderRadius: 8 },
  // Not `flex: 0`: on web that means a zero basis, which ignores the width and stacks the buttons.
  actionCol: { flexGrow: 0, flexShrink: 0, flexBasis: 48 },
  actionCell: { justifyContent: 'center', alignItems: 'center' },
  compactItem: { paddingRight: 0 },
  compactRight: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40 },
});
