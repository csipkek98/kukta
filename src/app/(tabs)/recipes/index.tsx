import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  ActivityIndicator,
  Badge,
  Button,
  Card,
  Chip,
  DataTable,
  Dialog,
  HelperText,
  Portal,
  Searchbar,
  Snackbar,
  Text,
  useTheme,
} from 'react-native-paper';

import { CookbookSwitcher } from '@/components/cookbook-switcher';
import { RecipeFilters } from '@/components/recipe-filters';
import { RecipeCompactList, RecipeTable } from '@/components/recipe-list-views';
import { Screen } from '@/components/screen';
import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import { useDebounced } from '@/hooks/use-debounced';
import {
  PAGE_SIZES,
  useDeleteRecipe,
  useRecipeList,
  type PageSize,
  type RecipeListRow,
  type Speed,
} from '@/hooks/use-recipes';
import { useT } from '@/i18n/i18n';
import { canEdit } from '@/lib/permissions';

const WIDE_BREAKPOINT = 768;

export default function RecipesScreen() {
  const t = useT();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const theme = useTheme();
  const active = useActiveCookbook();

  const [searchInput, setSearchInput] = useState('');
  const search = useDebounced(searchInput.trim(), 300);
  const [speed, setSpeed] = useState<Speed>(null);
  const [courseTypeId, setCourseTypeId] = useState<number | null>(null);
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // The page resets to the first one whenever the cookbook, filters or page size change.
  const filterKey = JSON.stringify([active.cookbook?.id, search, speed, courseTypeId, pageSize]);
  const [pageState, setPageState] = useState({ key: filterKey, page: 0 });
  const page = pageState.key === filterKey ? pageState.page : 0;
  const setPage = (next: number) => setPageState({ key: filterKey, page: next });

  const list = useRecipeList({
    cookbookId: active.cookbook?.id,
    search,
    speed,
    courseTypeId,
    page,
    pageSize,
  });

  const activeFilterCount = (speed ? 1 : 0) + (courseTypeId != null ? 1 : 0);
  const hasFilters = activeFilterCount > 0 || search !== '';
  const count = list.data?.count ?? 0;
  const rows = list.data?.rows ?? [];
  const numberOfPages = Math.max(1, Math.ceil(count / pageSize));
  const from = count === 0 ? 0 : page * pageSize + 1;
  const to = Math.min(count, (page + 1) * pageSize);

  const clearFilters = () => {
    setSearchInput('');
    setSpeed(null);
    setCourseTypeId(null);
  };
  const openRecipe = (id: string) => router.push({ pathname: '/recipes/[id]', params: { id } });

  const editable = canEdit(active.cookbook?.role);
  const deleteRecipe = useDeleteRecipe();
  const [toDelete, setToDelete] = useState<RecipeListRow | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const confirmDelete = async () => {
    if (!toDelete) return;
    const target = toDelete;
    try {
      await deleteRecipe.mutateAsync(target.id);
      // Removing the only row of the last page: step back, so the page is not empty.
      if (rows.length === 1 && page > 0) setPage(page - 1);
      setMessage(t('recipe.deleted', { name: target.name }));
    } catch {
      setMessage(t('recipe.delete_failed'));
    }
    setToDelete(null);
  };

  if (active.isPending) {
    return (
      <Screen>
        <ActivityIndicator style={styles.loading} />
      </Screen>
    );
  }
  if (active.error) {
    return (
      <Screen>
        <HelperText type="error">{t('common.error')}</HelperText>
      </Screen>
    );
  }
  if (!active.cookbook) {
    return (
      <Screen>
        <Text variant="bodyLarge">{t('recipe.no_cookbook')}</Text>
      </Screen>
    );
  }

  const filters = (
    <RecipeFilters
      speed={speed}
      onSpeedChange={setSpeed}
      courseTypeId={courseTypeId}
      onCourseTypeChange={setCourseTypeId}
    />
  );

  return (
    <Screen>
      <View style={styles.toolbar}>
        <CookbookSwitcher />
        <View style={styles.spacer} />
        {editable && (
          <Button mode="contained" icon="plus" onPress={() => router.push('/recipes/new')}>
            {t('recipe.new')}
          </Button>
        )}
        {!wide && (
          <View>
            <Button
              mode={filtersOpen ? 'contained-tonal' : 'text'}
              icon="filter-variant"
              onPress={() => setFiltersOpen((open) => !open)}>
              {t('recipe.filters')}
            </Button>
            {activeFilterCount > 0 && <Badge style={styles.badge}>{activeFilterCount}</Badge>}
          </View>
        )}
      </View>

      <Searchbar
        placeholder={t('recipe.search')}
        value={searchInput}
        onChangeText={setSearchInput}
        loading={list.isFetching && searchInput.trim() !== ''}
        autoCapitalize="none"
        autoCorrect={false}
      />

      {(wide || filtersOpen) && filters}

      <Card mode="outlined">
        {list.error ? (
          <Card.Content style={styles.message}>
            <HelperText type="error">{t('common.error')}</HelperText>
            <Button onPress={() => list.refetch()}>{t('common.retry')}</Button>
          </Card.Content>
        ) : list.isPending ? (
          <ActivityIndicator style={styles.loading} />
        ) : rows.length === 0 ? (
          <Card.Content style={styles.message}>
            <Text variant="bodyLarge">
              {hasFilters ? t('recipe.no_results') : t('recipe.empty')}
            </Text>
            {hasFilters && (
              <Button icon="filter-remove-outline" onPress={clearFilters}>
                {t('recipe.clear_filters')}
              </Button>
            )}
          </Card.Content>
        ) : (
          <View style={list.isPlaceholderData ? styles.stale : undefined}>
            {wide ? (
              <RecipeTable rows={rows} onOpen={openRecipe} onDelete={editable ? setToDelete : undefined} />
            ) : (
              <RecipeCompactList
                rows={rows}
                onOpen={openRecipe}
                onDelete={editable ? setToDelete : undefined}
              />
            )}
          </View>
        )}

        {count > 0 && (
          <View style={styles.pager}>
            {/* Page size as chips: Paper's dropdown grabs focus on mount and scrolls the page. */}
            <View style={styles.pageSizes}>
              {wide && <Text variant="bodySmall">{t('recipe.per_page')}</Text>}
              {PAGE_SIZES.map((size) => (
                <Chip
                  key={size}
                  compact
                  selected={size === pageSize}
                  showSelectedCheck={false}
                  mode={size === pageSize ? 'flat' : 'outlined'}
                  onPress={() => setPageSize(size)}>
                  {size}
                </Chip>
              ))}
            </View>
            <DataTable.Pagination
              style={styles.pagination}
              page={page}
              numberOfPages={numberOfPages}
              onPageChange={setPage}
              label={t('recipe.page_range', { from, to, count })}
              showFastPaginationControls={wide}
            />
          </View>
        )}
      </Card>

      <Portal>
        <Dialog visible={!!toDelete} onDismiss={() => !deleteRecipe.isPending && setToDelete(null)}>
          <Dialog.Title>{t('recipe.delete_title')}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text variant="bodyLarge">{t('recipe.delete_confirm')}</Text>
            <Text variant="titleMedium">{toDelete?.name}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setToDelete(null)} disabled={deleteRecipe.isPending}>
              {t('common.cancel')}
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              onPress={confirmDelete}
              loading={deleteRecipe.isPending}
              disabled={deleteRecipe.isPending}>
              {t('common.delete')}
            </Button>
          </Dialog.Actions>
        </Dialog>
        <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={4000}>
          {message ?? ''}
        </Snackbar>
      </Portal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  badge: { position: 'absolute', top: -4, right: -4 },
  spacer: { flexGrow: 1 },
  dialogContent: { gap: 8 },
  loading: { padding: 24 },
  message: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  stale: { opacity: 0.6 },
  pager: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
  },
  pageSizes: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 },
  pagination: { paddingHorizontal: 0, flexGrow: 1 },
});
