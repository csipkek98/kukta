import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button, Card, Chip, HelperText, Switch, Text, TextInput } from 'react-native-paper';

import { IngredientEditor } from '@/components/ingredient-editor';
import { PhotoInput } from '@/components/photo-input';
import { SelectDialog } from '@/components/select-dialog';
import { SideDishInput } from '@/components/side-dish-input';
import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import { useCourseTypes } from '@/hooks/use-lookups';
import { useT } from '@/i18n/i18n';
import { canEdit } from '@/lib/permissions';
import { recipeFormSchema, type RecipeFormValues } from '@/lib/recipe-form';

type Props = {
  defaultValues: RecipeFormValues;
  onSubmit: (values: RecipeFormValues) => Promise<void>;
  onCancel: () => void;
};

export function RecipeForm({ defaultValues, onSubmit, onCancel }: Props) {
  const t = useT();
  const { width } = useWindowDimensions();
  const wide = width >= 768;
  const { cookbooks } = useActiveCookbook();
  const { courseTypes } = useCourseTypes();
  const [cookbookPickerOpen, setCookbookPickerOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Keep the cursor (and so the visible area) at the start of a long text until the user focuses it.
  const [instructionsSelection, setInstructionsSelection] = useState<{ start: number; end: number } | undefined>({
    start: 0,
    end: 0,
  });

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RecipeFormValues>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues,
  });
  const cookbookId = useWatch({ control, name: 'cookbook_id' });
  const [imagePath, newImage] = useWatch({ control, name: ['image_path', 'new_image'] });

  // Only cookbooks the user may write to; keep the current one listed even if not.
  const writable = cookbooks.filter((c) => canEdit(c.role) || c.id === defaultValues.cookbook_id);
  const cookbookName = cookbooks.find((c) => c.id === cookbookId)?.name;

  const submit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      // The database refuses oversized values (errcode 54000) with a message naming the limit.
      const limit = (error as { code?: string; message?: string } | null)?.code === '54000';
      const detail = limit ? (error as { message: string }).message : null;
      setSubmitError(detail ? `${t('recipe.save_failed')} ${detail}` : t('recipe.save_failed'));
    }
  });

  const errorText = (message: string | undefined) =>
    message ? <HelperText type="error">{t(message)}</HelperText> : null;

  return (
    <View style={styles.form}>
      <Card mode="outlined">
        <Card.Title title={t('recipe.basics')} titleVariant="titleMedium" />
        <Card.Content style={styles.section}>
          <Controller
            control={control}
            name="name"
            render={({ field: { value, onChange, onBlur } }) => (
              <TextInput
                mode="outlined"
                label={`${t('recipe.name')} *`}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={!!errors.name}
                autoFocus={!value}
              />
            )}
          />
          {errorText(errors.name?.message)}

          <View>
            <Text variant="labelMedium">{`${t('recipe.cookbook')} *`}</Text>
            <Button
              mode="outlined"
              icon="book-open-variant"
              style={styles.picker}
              contentStyle={styles.pickerContent}
              onPress={() => setCookbookPickerOpen(true)}>
              {cookbookName ?? t('recipe.choose')}
            </Button>
            {errorText(errors.cookbook_id?.message)}
          </View>

          <Controller
            control={control}
            name="description"
            render={({ field: { value, onChange, onBlur } }) => (
              <TextInput
                mode="outlined"
                label={t('recipe.description')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                multiline
                numberOfLines={2}
              />
            )}
          />

          <View style={styles.inline}>
            <Controller
              control={control}
              name="is_fast"
              render={({ field: { value, onChange } }) => (
                <View style={styles.switchRow}>
                  <Switch value={value} onValueChange={onChange} />
                  <Text variant="bodyLarge">{t('recipe.is_fast')}</Text>
                </View>
              )}
            />
            <Controller
              control={control}
              name="servings"
              render={({ field: { value, onChange, onBlur } }) => (
                <TextInput
                  mode="outlined"
                  dense
                  label={t('recipe.servings')}
                  value={value}
                  onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, 2))}
                  onBlur={onBlur}
                  maxLength={2}
                  keyboardType="number-pad"
                  error={!!errors.servings}
                  style={styles.servings}
                />
              )}
            />
          </View>
          {errorText(errors.servings?.message)}

          <View style={styles.section}>
            <Text variant="labelMedium">{t('recipe.course_type')}</Text>
            <Controller
              control={control}
              name="course_type_id"
              render={({ field: { value, onChange } }) => (
                <View style={styles.chips}>
                  <Chip
                    selected={value == null}
                    showSelectedCheck={false}
                    mode={value == null ? 'flat' : 'outlined'}
                    onPress={() => onChange(null)}>
                    {t('recipe.course_none')}
                  </Chip>
                  {courseTypes.map((c) => (
                    <Chip
                      key={c.id}
                      selected={c.id === value}
                      showSelectedCheck={false}
                      mode={c.id === value ? 'flat' : 'outlined'}
                      onPress={() => onChange(c.id)}>
                      {c.label}
                    </Chip>
                  ))}
                </View>
              )}
            />
          </View>
        </Card.Content>
      </Card>

      <Card mode="outlined">
        <Card.Title title={t('recipe.photo')} titleVariant="titleMedium" />
        <Card.Content>
          <PhotoInput
            path={imagePath}
            newImage={newImage}
            onChange={(path, picked) => {
              setValue('image_path', path, { shouldDirty: true });
              setValue('new_image', picked, { shouldDirty: true });
            }}
          />
        </Card.Content>
      </Card>

      <Card mode="outlined">
        <Card.Title title={t('recipe.side_dishes')} titleVariant="titleMedium" />
        <Card.Content>
          <Controller
            control={control}
            name="side_dishes"
            render={({ field: { value, onChange } }) => (
              <SideDishInput value={value} onChange={onChange} />
            )}
          />
        </Card.Content>
      </Card>

      <Card mode="outlined">
        <Card.Title title={t('recipe.ingredients')} titleVariant="titleMedium" />
        <Card.Content>
          <IngredientEditor control={control} errors={errors.ingredients} wide={wide} setValue={setValue} />
        </Card.Content>
      </Card>

      <Card mode="outlined">
        <Card.Title title={t('recipe.instructions')} titleVariant="titleMedium" />
        <Card.Content>
          <Controller
            control={control}
            name="instructions"
            render={({ field: { value, onChange, onBlur } }) => (
              <TextInput
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                multiline
                numberOfLines={8}
                textAlignVertical="top"
                selection={instructionsSelection}
                onFocus={() => setInstructionsSelection(undefined)}
                style={styles.instructions}
              />
            )}
          />
        </Card.Content>
      </Card>

      {submitError && <HelperText type="error">{submitError}</HelperText>}
      <View style={styles.buttons}>
        <Button mode="text" onPress={onCancel} disabled={isSubmitting}>
          {t('common.cancel')}
        </Button>
        <Button mode="contained" icon="content-save" onPress={() => submit()} loading={isSubmitting} disabled={isSubmitting}>
          {t('common.save')}
        </Button>
      </View>

      <SelectDialog
        visible={cookbookPickerOpen}
        title={t('recipe.cookbook')}
        options={writable.map((c) => ({ value: c.id, label: c.name }))}
        selected={cookbookId}
        onSelect={(id) => setValue('cookbook_id', id, { shouldValidate: true, shouldDirty: true })}
        onDismiss={() => setCookbookPickerOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  section: { gap: 8 },
  picker: { alignSelf: 'flex-start', marginTop: 4 },
  pickerContent: { justifyContent: 'flex-start' },
  inline: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 24 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  servings: { width: 120 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  instructions: { minHeight: 160 },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingBottom: 24 },
});
