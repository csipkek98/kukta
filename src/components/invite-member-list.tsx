import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, HelperText, IconButton, List, TextInput } from 'react-native-paper';

import { ResponsiveSegmentedButtons } from '@/components/responsive-segmented-buttons';
import {
  errorCode,
  INVITE_ROLES,
  useInvite,
  useInvitableUsers,
  type Role,
} from '@/hooks/use-cookbook-admin';
import { useT } from '@/i18n/i18n';

/** Rows shown at once; the search field narrows down longer lists. */
const LIMIT = 8;

type Props = {
  cookbookId: string;
  onInvited: (name: string) => void;
};

/** Pick a registered user and invite them to the cookbook. */
export function InviteMemberList({ cookbookId, onInvited }: Props) {
  const t = useT();
  const users = useInvitableUsers(cookbookId);
  const invite = useInvite();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<Role>('editor');
  const [error, setError] = useState<string | null>(null);

  const all = users.data ?? [];
  const query = search.trim().toLowerCase();
  const matches = all.filter((u) => `${u.display_name ?? ''} ${u.email}`.toLowerCase().includes(query));

  const send = async (email: string, name: string) => {
    setError(null);
    try {
      await invite.mutateAsync({ cookbookId, email, role });
      setSearch('');
      onInvited(name);
    } catch (e) {
      setError(t(errorCode(e) === '23505' ? 'cookbook.already_invited' : 'common.error'));
    }
  };

  return (
    <View>
      <View style={styles.controls}>
        <ResponsiveSegmentedButtons
          value={role}
          onValueChange={(v) => setRole(v as Role)}
          buttons={INVITE_ROLES.map((r) => ({
            value: r,
            label: t(`role.${r}`),
            icon: r === 'editor' ? 'pencil' : r === 'viewer' ? 'eye-outline' : 'account',
          }))}
        />
        {all.length > LIMIT && (
          <TextInput
            mode="outlined"
            label={t('cookbook.search_user')}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
            left={<TextInput.Icon icon="magnify" />}
          />
        )}
        {error && <HelperText type="error">{error}</HelperText>}
        <HelperText type="info">{t('cookbook.invite_hint')}</HelperText>
      </View>

      {users.isPending && <ActivityIndicator style={styles.status} />}
      {users.error && <HelperText type="error">{t('common.error')}</HelperText>}
      {users.data && matches.length === 0 && (
        <HelperText type="info">{t(query ? 'cookbook.no_user_match' : 'cookbook.no_users')}</HelperText>
      )}
      {matches.slice(0, LIMIT).map((user) => {
        const name = user.display_name || user.email;
        return (
          <List.Item
            key={user.user_id}
            title={name}
            description={name !== user.email ? user.email : undefined}
            left={(p) => <List.Icon {...p} icon="account-outline" />}
            right={() => (
              <IconButton
                icon="account-plus-outline"
                accessibilityLabel={`${t('cookbook.invite')}: ${name}`}
                disabled={invite.isPending}
                onPress={() => send(user.email, name)}
              />
            )}
          />
        );
      })}
      {matches.length > LIMIT && (
        <HelperText type="info">{t('cookbook.more_users', { count: matches.length - LIMIT })}</HelperText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 8, paddingHorizontal: 16 },
  status: { padding: 16 },
});
