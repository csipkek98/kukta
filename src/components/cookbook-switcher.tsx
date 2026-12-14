import { useState } from 'react';
import { Button, Divider, Menu } from 'react-native-paper';

import { useActiveCookbook } from '@/hooks/use-active-cookbook';
import { useT } from '@/i18n/i18n';

type Props = {
  /** Whether every cookbook of the user is shown instead of the active one. */
  all: boolean;
  onAllChange: (all: boolean) => void;
};

/** Shows the active cookbook (or "all"); opens a menu to switch when there is more than one. */
export function CookbookSwitcher({ all, onAllChange }: Props) {
  const t = useT();
  const { cookbook, cookbooks, setCookbookId } = useActiveCookbook();
  const [open, setOpen] = useState(false);

  if (!cookbook) return null;
  const canSwitch = cookbooks.length > 1;
  const label = all ? t('recipe.all_cookbooks') : cookbook.name;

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
          accessibilityHint={label}>
          {canSwitch ? `${label}  ▾` : label}
        </Button>
      }>
      <Menu.Item
        title={t('recipe.all_cookbooks')}
        leadingIcon={all ? 'check' : undefined}
        onPress={() => {
          onAllChange(true);
          setOpen(false);
        }}
      />
      <Divider />
      {cookbooks.map((c) => (
        <Menu.Item
          key={c.id}
          title={c.name}
          leadingIcon={!all && c.id === cookbook.id ? 'check' : undefined}
          onPress={() => {
            setCookbookId(c.id);
            onAllChange(false);
            setOpen(false);
          }}
        />
      ))}
    </Menu>
  );
}
