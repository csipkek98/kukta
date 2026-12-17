import { StyleSheet, View } from 'react-native';
import { Chip, SegmentedButtons, useTheme } from 'react-native-paper';

import { ChipRow } from '@/components/chip-row';
import type { Source, Speed } from '@/hooks/use-recipes';
import { useCourseTypes } from '@/hooks/use-lookups';
import { useT } from '@/i18n/i18n';

type Props = {
  speed: Speed;
  onSpeedChange: (speed: Speed) => void;
  source: Source;
  onSourceChange: (source: Source) => void;
  courseTypeId: number | null;
  onCourseTypeChange: (id: number | null) => void;
};

export function RecipeFilters({
  speed,
  onSpeedChange,
  source,
  onSourceChange,
  courseTypeId,
  onCourseTypeChange,
}: Props) {
  const t = useT();
  const theme = useTheme();
  // A selected (flat) chip gets the same outline as the others so the row stays even.
  const selectedBorder = { borderWidth: 1, borderColor: theme.colors.outline };
  const { courseTypes } = useCourseTypes();

  return (
    <View style={styles.container}>
      <SegmentedButtons
        style={styles.speed}
        density="small"
        value={speed ?? 'any'}
        onValueChange={(value) => onSpeedChange(value === 'any' ? null : (value as Speed))}
        buttons={[
          { value: 'any', label: t('recipe.speed_any') },
          { value: 'fast', label: t('recipe.speed_fast'), icon: 'lightning-bolt' },
          { value: 'slow', label: t('recipe.speed_slow'), icon: 'clock-outline' },
        ]}
      />
      <SegmentedButtons
        style={styles.speed}
        density="small"
        value={source ?? 'any'}
        onValueChange={(value) => onSourceChange(value === 'any' ? null : (value as Source))}
        buttons={[
          { value: 'any', label: t('recipe.source_any') },
          { value: 'own', label: t('recipe.source_own'), icon: 'home-outline' },
          { value: 'imported', label: t('recipe.source_imported'), icon: 'download' },
        ]}
      />
      {/* Course types as chips: they work on every screen size, unlike a long menu. */}
      <ChipRow>
        <Chip
          selected={courseTypeId == null}
          showSelectedCheck={false}
          mode={courseTypeId == null ? 'flat' : 'outlined'}
          style={courseTypeId == null ? selectedBorder : undefined}
          onPress={() => onCourseTypeChange(null)}>
          {t('recipe.course_any')}
        </Chip>
        {courseTypes.map((c) => (
          <Chip
            key={c.id}
            selected={c.id === courseTypeId}
            showSelectedCheck={false}
            mode={c.id === courseTypeId ? 'flat' : 'outlined'}
            style={c.id === courseTypeId ? selectedBorder : undefined}
            onPress={() => onCourseTypeChange(c.id === courseTypeId ? null : c.id)}>
            {c.label}
          </Chip>
        ))}
      </ChipRow>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  speed: { maxWidth: 420 },
});
