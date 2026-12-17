import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import {
  Controller,
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
} from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, HelperText, IconButton, TextInput } from 'react-native-paper';

import { useT } from '@/i18n/i18n';
import { emptyIngredient, type RecipeFormValues } from '@/lib/recipe-form';
import { supabase } from '@/lib/supabase';
import { unitLabel } from '@/lib/units';

type Props = {
  control: Control<RecipeFormValues>;
  errors: FieldErrors<RecipeFormValues>['ingredients'];
  wide: boolean;
  setValue: UseFormSetValue<RecipeFormValues>;
};

/** Standard units (sorted) followed by custom units already used in recipes. */
function useUnits() {
  return useQuery({
    queryKey: ['units'],
    staleTime: 60_000,
    queryFn: async () => {
      const [standard, used] = await Promise.all([
        supabase.from('units').select('code').order('sort_order'),
        supabase.from('recipe_ingredients').select('unit_code').not('unit_code', 'is', null).limit(1000),
      ]);
      if (standard.error) throw standard.error;
      const codes = standard.data.map((u) => u.code);
      const custom = new Set<string>();
      for (const row of used.data ?? []) {
        if (row.unit_code && !codes.includes(row.unit_code)) custom.add(row.unit_code);
      }
      return [...codes, ...[...custom].sort((a, b) => a.localeCompare(b, 'hu'))];
    },
  });
}

/** Structured ingredient rows: quantity, unit, name, note; reorder and remove. */
export function IngredientEditor({ control, errors, wide, setValue }: Props) {
  const t = useT();
  const units = useUnits();
  const { fields, append, remove, move } = useFieldArray({ control, name: 'ingredients' });
  const ingredients = useWatch({ control, name: 'ingredients' });
  const [unitText, setUnitText] = useState<Record<string, string>>({});
  const [focusedUnit, setFocusedUnit] = useState<number | null>(null);

  const unitOptions = useMemo(
    () => (units.data ?? []).map((code) => ({ code, label: unitLabel(t, code) ?? code })),
    [units.data, t],
  );

  /** A typed label maps back to its standard code; anything else is a custom unit. */
  const toCode = (text: string) => {
    const typed = text.trim();
    if (!typed) return null;
    const match = unitOptions.find((o) => o.label.toLowerCase() === typed.toLowerCase());
    return match ? match.code : typed.slice(0, 30);
  };

  return (
    <View style={styles.container}>
      {fields.map((field, index) => {
        const rowErrors = errors?.[index];
        return (
          <View key={field.id} style={styles.row}>
            {index > 0 && <Divider style={styles.divider} />}
            <View style={wide ? styles.fieldsWide : styles.fieldsNarrow}>
              <View style={styles.amount}>
                <Controller
                  control={control}
                  name={`ingredients.${index}.quantity`}
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInput
                      mode="outlined"
                      dense
                      label={t('recipe.quantity')}
                      value={value}
                      onChangeText={(text) => {
                        // At most 4 digits (decimal/fraction separators don't count).
                        if ((text.match(/\d/g)?.length ?? 0) <= 4) onChange(text);
                      }}
                      onBlur={onBlur}
                      error={!!rowErrors?.quantity}
                      keyboardType="numbers-and-punctuation"
                      style={styles.quantity}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name={`ingredients.${index}.unit_code`}
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInput
                      mode="outlined"
                      dense
                      label={t('recipe.unit')}
                      value={unitText[field.id] ?? unitLabel(t, value) ?? ''}
                      onChangeText={(text) => {
                        setUnitText((prev) => ({ ...prev, [field.id]: text }));
                        onChange(toCode(text));
                      }}
                      onFocus={() => setFocusedUnit(index)}
                      onBlur={() => {
                        onBlur();
                        setUnitText((prev) => {
                          const { [field.id]: _, ...rest } = prev;
                          return rest;
                        });
                        // Let a tap on a suggestion land before the list disappears.
                        setTimeout(() => setFocusedUnit((i) => (i === index ? null : i)), 150);
                      }}
                      autoCapitalize="none"
                      style={styles.unit}
                    />
                  )}
                />
              </View>
              <Controller
                control={control}
                name={`ingredients.${index}.name`}
                render={({ field: { value, onChange, onBlur } }) => (
                  <TextInput
                    mode="outlined"
                    dense
                    label={t('recipe.ingredient_name')}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={!!rowErrors?.name}
                    style={wide ? styles.nameWide : undefined}
                  />
                )}
              />
              <Controller
                control={control}
                name={`ingredients.${index}.note`}
                render={({ field: { value, onChange, onBlur } }) => (
                  <TextInput
                    mode="outlined"
                    dense
                    label={t('recipe.note')}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    style={wide ? styles.noteWide : undefined}
                  />
                )}
              />
              <View style={wide ? styles.actionsWide : styles.actionsNarrow}>
                <IconButton
                  icon="arrow-up"
                  size={18}
                  disabled={index === 0}
                  onPress={() => move(index, index - 1)}
                  accessibilityLabel={t('recipe.move_up')}
                />
                <IconButton
                  icon="arrow-down"
                  size={18}
                  disabled={index === fields.length - 1}
                  onPress={() => move(index, index + 1)}
                  accessibilityLabel={t('recipe.move_down')}
                />
                <IconButton
                  icon="close"
                  size={18}
                  onPress={() => remove(index)}
                  accessibilityLabel={t('recipe.remove')}
                />
              </View>
            </View>
            {focusedUnit === index && (
              <View style={styles.suggestions}>
                {unitOptions
                  .filter((o) => {
                    const typed = (unitText[field.id] ?? unitLabel(t, ingredients?.[index]?.unit_code) ?? '')
                      .trim()
                      .toLowerCase();
                    return o.label.toLowerCase().includes(typed) && o.label.toLowerCase() !== typed;
                  })
                  .slice(0, 8)
                  .map((o) => (
                    <Chip
                      key={o.code}
                      compact
                      onPress={() => {
                        setValue(`ingredients.${index}.unit_code`, o.code, { shouldDirty: true });
                        setUnitText((prev) => {
                          const { [field.id]: _, ...rest } = prev;
                          return rest;
                        });
                        setFocusedUnit(null);
                      }}>
                      {o.label}
                    </Chip>
                  ))}
              </View>
            )}
            {rowErrors?.quantity?.message && (
              <HelperText type="error">{t(rowErrors.quantity.message)}</HelperText>
            )}
            {rowErrors?.name?.message && (
              <HelperText type="error">{t(rowErrors.name.message)}</HelperText>
            )}
          </View>
        );
      })}

      <Button icon="plus" mode="text" style={styles.add} onPress={() => append(emptyIngredient())}>
        {t('recipe.add_ingredient')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  row: { gap: 2 },
  divider: { marginVertical: 6 },
  fieldsNarrow: { flexDirection: 'column', alignItems: 'stretch', gap: 8 },
  fieldsWide: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  amount: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quantity: { width: 112 },
  unit: { width: 96 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  nameWide: { flex: 2, minWidth: 140 },
  noteWide: { flex: 1, minWidth: 120 },
  actionsWide: { flexDirection: 'row', marginLeft: 'auto' },
  actionsNarrow: { flexDirection: 'row', justifyContent: 'flex-end' },
  add: { alignSelf: 'flex-start' },
});
