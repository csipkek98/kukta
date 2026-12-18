import { PresetListScreen } from '@/components/preset-list-screen';
import { useAddUnit, useDeleteUnit, useUnitCodes } from '@/hooks/use-admin-settings';
import { useT } from '@/i18n/i18n';
import { unitLabel } from '@/lib/units';

/** Admin-only screen: the units suggested for ingredients. */
export default function UnitPresetsScreen() {
  const t = useT();
  const units = useUnitCodes();
  const add = useAddUnit();
  const remove = useDeleteUnit();

  return (
    <PresetListScreen
      hint={t('admin.units_hint')}
      addLabel={t('admin.unit_add')}
      invalidMessage={t('admin.unit_invalid')}
      maxLength={30}
      items={units.data?.map((code) => ({ id: code, title: unitLabel(t, code) ?? code }))}
      loading={units.isPending}
      failed={!!units.error}
      onAdd={(label) => add.mutateAsync(label)}
      onDelete={(code) => remove.mutateAsync(code)}
    />
  );
}
