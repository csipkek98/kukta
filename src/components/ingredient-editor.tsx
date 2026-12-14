import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Controller,
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
} from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { Button, Divider, HelperText, IconButton, TextInput } from 'react-native-paper';

import { SelectDialog } from '@/components/select-dialog';
import { useT } from '@/i18n/i18n';
import { emptyIngredient, type RecipeFormValues } from '@/lib/recipe-form';
import { supabase } from '@/lib/supabase';

type Props = {
  control: Control<RecipeFormValues>;
  errors: FieldErrors<RecipeFormValues>['ingredients'];
  wide: boolean;
  setValue: UseFormSetValue<RecipeFormValues>;
};

function useUnits() {
  return useQuery({
    queryKey: ['units'],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.from('units').select('code').order('sort_order');
      if (error) throw error;
      return data.map((u) => u.code);
    },
  });
}

/** Structured ingredient rows: quantity, unit, name, note; reorder and remove. */
export function IngredientEditor({ control, errors, wide, setValue }: Props) {
  const t = useT();
  const units = useUnits();
  const { fields, append, remove, move } = useFieldArray({ control, name: 'ingredients' });
  const ingredients = useWatch({ control, name: 'ingredients' });
  const [unitPickerFor, setUnitPickerFor] = useState<number | null>(null);

  const unitOptions = [
    { value: null as string | null, label: t('recipe.no_unit') },
    ...(units.data ?? []).map((code) => ({ value: code as string | null, label: t(`unit.${code}`) })),
  ];

  return (
    <View style={styles.container}>
      {fields.map((field, index) => {
        const rowErrors = errors?.[index];
        return (
          <View key={field.id} style={styles.row}>
            {index > 0 && <Divider style={styles.divider} />}
            <View style={[styles.fields, wide && styles.fieldsWide]}>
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
                      onChangeText={onChange}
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
                  render={({ field: { value } }) => (
                    <Button
                      mode="outlined"
                      compact
                      style={styles.unit}
                      onPress={() => setUnitPickerFor(index)}
                      accessibilityLabel={t('recipe.unit')}>
                      {value ? t(`unit.${value}`) : '–'}
                    </Button>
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
                    style={styles.name}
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
                    style={styles.note}
                  />
                )}
              />
              <View style={styles.actions}>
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

      <SelectDialog
        visible={unitPickerFor !== null}
        title={t('recipe.unit')}
        options={unitOptions}
        selected={unitPickerFor !== null ? (ingredients?.[unitPickerFor]?.unit_code ?? null) : null}
        onSelect={(code) => {
          if (unitPickerFor === null) return;
          setValue(`ingredients.${unitPickerFor}.unit_code`, code, { shouldDirty: true });
        }}
        onDismiss={() => setUnitPickerFor(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  row: { gap: 2 },
  divider: { marginVertical: 6 },
  fields: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  fieldsWide: { flexWrap: 'nowrap' },
  amount: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quantity: { width: 112 },
  unit: { minWidth: 72, marginTop: 6 },
  name: { flexGrow: 2, flexBasis: 160, minWidth: 140 },
  note: { flexGrow: 1, flexBasis: 120, minWidth: 120 },
  actions: { flexDirection: 'row', marginLeft: 'auto' },
  add: { alignSelf: 'flex-start' },
});
