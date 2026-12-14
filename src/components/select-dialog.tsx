import { ScrollView } from 'react-native';
import { Button, Dialog, List, Portal } from 'react-native-paper';

import { useT } from '@/i18n/i18n';

export type SelectOption<V> = { value: V; label: string };

type Props<V> = {
  visible: boolean;
  title: string;
  options: SelectOption<V>[];
  selected: V;
  onSelect: (value: V) => void;
  onDismiss: () => void;
};

/**
 * A scrollable choice dialog. Used instead of a dropdown menu for longer lists,
 * because a menu near the screen edge can open partly off-screen.
 */
export function SelectDialog<V>({ visible, title, options, selected, onSelect, onDismiss }: Props<V>) {
  const t = useT();
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} style={{ maxWidth: 480, width: '90%', alignSelf: 'center' }}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.ScrollArea style={{ maxHeight: 400, paddingHorizontal: 0 }}>
          <ScrollView>
            {options.map((option) => (
              <List.Item
                key={String(option.value)}
                title={option.label}
                onPress={() => {
                  onSelect(option.value);
                  onDismiss();
                }}
                left={(props) => (
                  <List.Icon
                    {...props}
                    icon={option.value === selected ? 'radiobox-marked' : 'radiobox-blank'}
                  />
                )}
              />
            ))}
          </ScrollView>
        </Dialog.ScrollArea>
        <Dialog.Actions>
          <Button onPress={onDismiss}>{t('common.cancel')}</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
