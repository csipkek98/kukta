import { ScrollView, StyleSheet, View } from 'react-native';
import { Chip, SegmentedButtons } from 'react-native-paper';

import type { Speed } from '@/hooks/use-recipes';
import { useCourseTypes } from '@/hooks/use-lookups';
import { useT } from '@/i18n/i18n';

type Props = {
  speed: Speed;
  onSpeedChange: (speed: Speed) => void;
  courseTypeId: number | null;
  onCourseTypeChange: (id: number | null) => void;
};

export function RecipeFilters({ speed, onSpeedChange, courseTypeId, onCourseTypeChange }: Props) {
  const t = useT();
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
      {/* Course types as chips: a scrollable row works on every screen size, unlike a long menu. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip
          selected={courseTypeId == null}
          showSelectedCheck={false}
          mode={courseTypeId == null ? 'flat' : 'outlined'}
          onPress={() => onCourseTypeChange(null)}>
          {t('recipe.course_any')}
        </Chip>
        {courseTypes.map((c) => (
          <Chip
            key={c.id}
            selected={c.id === courseTypeId}
            showSelectedCheck={false}
            mode={c.id === courseTypeId ? 'flat' : 'outlined'}
            onPress={() => onCourseTypeChange(c.id === courseTypeId ? null : c.id)}>
            {c.label}
          </Chip>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  speed: { maxWidth: 420 },
  chips: { gap: 8, paddingVertical: 2 },
});
