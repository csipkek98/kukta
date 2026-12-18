import { PresetListScreen } from '@/components/preset-list-screen';
import {
  useAddSideDishPreset,
  useDeleteSideDishPreset,
  useSideDishPresets,
} from '@/hooks/use-admin-settings';
import { useT } from '@/i18n/i18n';

/** Admin-only screen: the side dishes suggested when editing a recipe. */
export default function SideDishPresetsScreen() {
  const t = useT();
  const presets = useSideDishPresets();
  const add = useAddSideDishPreset();
  const remove = useDeleteSideDishPreset();

  return (
    <PresetListScreen
      hint={t('admin.side_dishes_hint')}
      addLabel={t('admin.side_dish_add')}
      invalidMessage={t('admin.side_dish_invalid')}
      maxLength={60}
      items={presets.data?.map((name) => ({ id: name, title: name }))}
      loading={presets.isPending}
      failed={!!presets.error}
      onAdd={(name) => add.mutateAsync(name)}
      onDelete={(name) => remove.mutateAsync(name)}
    />
  );
}
