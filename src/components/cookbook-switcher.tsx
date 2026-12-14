import { useState } from 'react';
import { Button, Menu } from 'react-native-paper';

import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import { useT } from '@/i18n/i18n';

/** Shows the active cookbook; opens a menu to switch when there is more than one. */
export function CookbookSwitcher() {
  const t = useT();
  const { cookbook, cookbooks, setCookbookId } = useActiveCookbook();
  const [open, setOpen] = useState(false);

  if (!cookbook) return null;
  const canSwitch = cookbooks.length > 1;

  return (
    <Menu
      visible={open}
      onDismiss={() => setOpen(false)}
      anchorPosition="bottom"
      anchor={
        <Button
          mode="contained-tonal"
          icon="book-open-variant"
          contentStyle={{ flexDirection: 'row-reverse' }}
          onPress={() => canSwitch && setOpen(true)}
          accessibilityLabel={t('recipe.switch_cookbook')}
          accessibilityHint={cookbook.name}>
          {canSwitch ? `${cookbook.name}  ▾` : cookbook.name}
        </Button>
      }>
      {cookbooks.map((c) => (
        <Menu.Item
          key={c.id}
          title={c.name}
          leadingIcon={c.id === cookbook.id ? 'check' : undefined}
          onPress={() => {
            setCookbookId(c.id);
            setOpen(false);
          }}
        />
      ))}
    </Menu>
  );
}
