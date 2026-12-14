import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip, Text, TextInput } from 'react-native-paper';

import { useT } from '@/i18n/i18n';
import { normalizeSideDish } from '@/lib/recipe-form';
import { supabase } from '@/lib/supabase';

type Props = {
  cookbookId: string;
  value: string[];
  onChange: (value: string[]) => void;
};

/** Side dishes as removable chips, with suggestions already used in the cookbook. */
export function SideDishInput({ cookbookId, value, onChange }: Props) {
  const t = useT();
  const [text, setText] = useState('');

  const suggestions = useQuery({
    queryKey: ['side_dish_options', cookbookId],
    enabled: !!cookbookId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('side_dish_options', { p_cookbook_id: cookbookId });
      if (error) throw error;
      return data;
    },
  });

  const add = (raw: string) => {
    const side = normalizeSideDish(raw);
    if (side && !value.includes(side)) onChange([...value, side]);
    setText('');
  };
  const remove = (side: string) => onChange(value.filter((s) => s !== side));
  const unused = (suggestions.data ?? []).filter((s) => !value.includes(s));

  return (
    <View style={styles.container}>
      <TextInput
        mode="outlined"
        label={t('recipe.side_dish_add')}
        placeholder={t('recipe.side_dish_placeholder')}
        value={text}
        onChangeText={setText}
        onSubmitEditing={() => add(text)}
        submitBehavior="submit"
        autoCapitalize="none"
        right={
          <TextInput.Icon
            icon="plus"
            disabled={!text.trim()}
            onPress={() => add(text)}
            accessibilityLabel={t('recipe.side_dish_add')}
          />
        }
      />
      {value.length > 0 && (
        <View style={styles.chips}>
          {value.map((side) => (
            <Chip key={side} onClose={() => remove(side)} closeIconAccessibilityLabel={t('recipe.remove')}>
              {side}
            </Chip>
          ))}
        </View>
      )}
      {unused.length > 0 && (
        <View style={styles.suggestions}>
          <Text variant="labelSmall">{t('recipe.side_dish_suggestions')}</Text>
          <View style={styles.chips}>
            {unused.map((side) => (
              <Chip key={side} icon="plus" mode="outlined" compact onPress={() => add(side)}>
                {side}
              </Chip>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  suggestions: { gap: 4 },
});
