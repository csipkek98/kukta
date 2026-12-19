import { useState } from 'react';
import { View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { ResponsiveSegmentedButtons } from '@/components/responsive-segmented-buttons';
import { SelectDialog } from '@/components/select-dialog';
import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import type { Source, Speed } from '@/hooks/use-recipes';
import { useT } from '@/i18n/i18n';

/** Picks a cookbook from the ones the user can read. */
export function CookbookPicker({ value, onChange }: { value: string | undefined; onChange: (id: string) => void }) {
  const t = useT();
  const { cookbooks } = useActiveCookbook();
  const [open, setOpen] = useState(false);
  const name = cookbooks.find((c) => c.id === value)?.name ?? t('recipe.choose');

  return (
    <View style={{ gap: 4 }}>
      <Text variant="labelMedium">{t('recipe.cookbook')}</Text>
      <Button
        mode="contained-tonal"
        icon="book-open-variant"
        style={{ alignSelf: 'flex-start' }}
        onPress={() => setOpen(true)}
        disabled={cookbooks.length < 2}>
        {name}
      </Button>
      <SelectDialog
        visible={open}
        title={t('recipe.cookbook')}
        options={cookbooks.map((c) => ({ value: c.id, label: c.name }))}
        selected={value ?? ''}
        onSelect={onChange}
        onDismiss={() => setOpen(false)}
      />
    </View>
  );
}

/** Any / fast / slow. */
export function SpeedPicker({ value, onChange }: { value: Speed; onChange: (speed: Speed) => void }) {
  const t = useT();
  return (
    <View style={{ gap: 4 }}>
      <Text variant="labelMedium">{t('recipe.speed')}</Text>
      <ResponsiveSegmentedButtons
        style={{ maxWidth: 420 }}
        density="small"
        value={value ?? 'any'}
        onValueChange={(v) => onChange(v === 'any' ? null : (v as Speed))}
        buttons={[
          { value: 'any', label: t('recipe.speed_any'), icon: 'all-inclusive' },
          { value: 'fast', label: t('recipe.speed_fast'), icon: 'lightning-bolt' },
          { value: 'slow', label: t('recipe.speed_slow'), icon: 'clock-outline' },
        ]}
      />
    </View>
  );
}

/** Any / own / imported. */
export function SourcePicker({ value, onChange }: { value: Source; onChange: (source: Source) => void }) {
  const t = useT();
  return (
    <View style={{ gap: 4 }}>
      <Text variant="labelMedium">{t('recipe.source')}</Text>
      <ResponsiveSegmentedButtons
        style={{ maxWidth: 420 }}
        density="small"
        value={value ?? 'any'}
        onValueChange={(v) => onChange(v === 'any' ? null : (v as Source))}
        buttons={[
          { value: 'any', label: t('recipe.source_any'), icon: 'all-inclusive' },
          { value: 'own', label: t('recipe.source_own'), icon: 'home-outline' },
          { value: 'imported', label: t('recipe.source_imported'), icon: 'download' },
        ]}
      />
    </View>
  );
}
