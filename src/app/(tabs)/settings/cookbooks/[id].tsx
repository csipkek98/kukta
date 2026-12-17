import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Card,
  Divider,
  HelperText,
  IconButton,
  List,
  Portal,
  Snackbar,
  Text,
  useTheme,
} from 'react-native-paper';

import { ConfirmDialog, TextPromptDialog } from '@/components/dialogs';
import { InviteMemberList } from '@/components/invite-member-list';
import { Screen } from '@/components/screen';
import { SelectDialog } from '@/components/select-dialog';
import {
  errorCode,
  ROLES,
  useCancelInvite,
  useCookbookDetail,
  useCookbookInvites,
  useDeleteCookbook,
  useRemoveMember,
  useRenameCookbook,
  useSetMemberRole,
  useUpdateProfile,
} from '@/hooks/use-cookbook-admin';
import { useCanInvite, useIsReadOnly, useProfile } from '@/hooks/use-cookbooks';
import { useT } from '@/i18n/i18n';
import { useAuth } from '@/lib/auth';

type Member = NonNullable<ReturnType<typeof useCookbookDetail>['data']>['members'][number];
type Pending =
  | { kind: 'leave' }
  | { kind: 'delete' }
  | { kind: 'remove'; member: Member }
  | null;

export default function CookbookScreen() {
  const t = useT();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.user.id;

  const detail = useCookbookDetail(id);
  const myRole = detail.data?.members.find((m) => m.user_id === me)?.role;
  const readOnly = useIsReadOnly();
  const isOwner = myRole === 'owner' && !readOnly;
  const canInvite = useCanInvite();
  const profile = useProfile();
  const updateProfile = useUpdateProfile();
  const invites = useCookbookInvites(id, isOwner);

  const rename = useRenameCookbook();
  const remove = useDeleteCookbook();
  const cancelInvite = useCancelInvite();
  const setRole = useSetMemberRole();
  const removeMember = useRemoveMember();

  const [renaming, setRenaming] = useState(false);
  const [roleFor, setRoleFor] = useState<Member | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [pendingError, setPendingError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const explain = (error: unknown) =>
    errorCode(error) === 'P0001' ? t('cookbook.last_owner') : t('common.error');

  if (detail.isPending) {
    return (
      <Screen>
        <ActivityIndicator style={styles.loading} />
      </Screen>
    );
  }
  if (detail.error || !detail.data) {
    return (
      <Screen>
        <HelperText type="error">{detail.error ? t('common.error') : t('cookbook.not_found')}</HelperText>
      </Screen>
    );
  }

  const cookbook = detail.data;
  const isDefault = profile.data?.default_cookbook_id === cookbook.id;
  const memberName = (m: Member) => m.display_name || m.email || '?';

  const confirmPending = async () => {
    if (!pending) return;
    setPendingError(null);
    try {
      // After deleting or leaving, this page no longer exists: return to Settings
      // (dismissTo also works when the page was opened directly by URL).
      if (pending.kind === 'delete') {
        await remove.mutateAsync(cookbook.id);
        router.dismissTo('/settings');
      } else if (pending.kind === 'leave') {
        await removeMember.mutateAsync({ cookbookId: cookbook.id, userId: me! });
        router.dismissTo('/settings');
      } else {
        await removeMember.mutateAsync({ cookbookId: cookbook.id, userId: pending.member.user_id });
      }
      setPending(null);
    } catch (error) {
      setPendingError(explain(error));
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: cookbook.name }} />

      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text variant="headlineSmall">{cookbook.name}</Text>
          <Text variant="bodyMedium">
            {t('cookbook.recipe_count', { count: cookbook.recipeCount })} · {myRole ? t(`role.${myRole}`) : ''}
          </Text>
        </View>
        {isOwner && (
          <Button icon="pencil" onPress={() => setRenaming(true)}>
            {t('cookbook.rename')}
          </Button>
        )}
        {isDefault ? (
          <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
            {t('cookbook.is_default')}
          </Text>
        ) : (
          <Button
            icon="star-outline"
            mode="outlined"
            loading={updateProfile.isPending}
            disabled={updateProfile.isPending}
            onPress={async () => {
              try {
                await updateProfile.mutateAsync({ default_cookbook_id: cookbook.id });
              } catch {
                setMessage(t('common.error'));
              }
            }}
          >
            {t('cookbook.set_default')}
          </Button>
        )}
      </View>

      <Card mode="outlined">
        <Card.Title title={t('cookbook.members')} titleVariant="titleMedium" />
        {cookbook.members.map((member, index) => {
          const isMe = member.user_id === me;
          return (
            <View key={member.user_id}>
              {index > 0 && <Divider />}
              <List.Item
                title={`${memberName(member)}${isMe ? ` ${t('cookbook.you')}` : ''}`}
                description={[member.email !== memberName(member) ? member.email : null, t(`role.${member.role}`)]
                  .filter(Boolean)
                  .join(' · ')}
                left={(p) => <List.Icon {...p} icon={member.role === 'owner' ? 'crown-outline' : 'account-outline'} />}
                onPress={isOwner ? () => setRoleFor(member) : undefined}
                right={() =>
                  isOwner && !isMe ? (
                    <IconButton
                      icon="account-remove-outline"
                      accessibilityLabel={t('cookbook.remove_member')}
                      onPress={() => setPending({ kind: 'remove', member })}
                    />
                  ) : null
                }
              />
            </View>
          );
        })}
      </Card>

      {isOwner && canInvite && !cookbook.is_personal && (
        <Card mode="outlined">
          <Card.Title title={t('cookbook.invite')} titleVariant="titleMedium" />
          <InviteMemberList
            cookbookId={cookbook.id}
            onInvited={(name) => setMessage(t('cookbook.user_invited', { name }))}
          />

          {(invites.data?.length ?? 0) > 0 && (
            // A View, not a Fragment: Card passes an `index` prop to its children.
            <View>
              <Divider />
              <List.Subheader>{t('cookbook.pending_invites')}</List.Subheader>
              {invites.data!.map((inv) => (
                <List.Item
                  key={inv.id}
                  title={inv.email}
                  description={t(`role.${inv.role}`)}
                  left={(p) => <List.Icon {...p} icon="email-fast-outline" />}
                  right={() => (
                    <IconButton
                      icon="close"
                      accessibilityLabel={t('cookbook.cancel_invite')}
                      onPress={() => cancelInvite.mutate({ inviteId: inv.id, cookbookId: cookbook.id })}
                    />
                  )}
                />
              ))}
            </View>
          )}
        </Card>
      )}

      <View style={styles.danger}>
        {!readOnly && !cookbook.is_personal && (
          <Button icon="exit-run" mode="outlined" onPress={() => setPending({ kind: 'leave' })}>
            {t('cookbook.leave')}
          </Button>
        )}
        {isOwner && !cookbook.is_personal && (
          <Button icon="delete-outline" mode="outlined" textColor={theme.colors.error} onPress={() => setPending({ kind: 'delete' })}>
            {t('cookbook.delete')}
          </Button>
        )}
      </View>

      <TextPromptDialog
        key={`rename-${renaming}`}
        visible={renaming}
        title={t('cookbook.rename')}
        label={t('settings.cookbook_name')}
        initialValue={cookbook.name}
        busy={rename.isPending}
        error={rename.isError ? t('common.error') : null}
        onSubmit={async (name) => {
          try {
            await rename.mutateAsync({ id: cookbook.id, name });
            setRenaming(false);
          } catch {
            // The dialog shows the error.
          }
        }}
        onDismiss={() => setRenaming(false)}
      />

      <SelectDialog
        visible={!!roleFor}
        title={roleFor ? `${t('cookbook.change_role')}: ${memberName(roleFor)}` : ''}
        options={ROLES.map((r) => ({ value: r, label: t(`role.${r}`) }))}
        selected={roleFor?.role ?? 'viewer'}
        onSelect={async (role) => {
          if (!roleFor || role === roleFor.role) return;
          try {
            await setRole.mutateAsync({ cookbookId: cookbook.id, userId: roleFor.user_id, role });
          } catch (error) {
            setMessage(explain(error));
          }
        }}
        onDismiss={() => setRoleFor(null)}
      />

      <ConfirmDialog
        visible={!!pending}
        title={
          pending?.kind === 'delete'
            ? t('cookbook.delete')
            : pending?.kind === 'leave'
              ? t('cookbook.leave')
              : t('cookbook.remove_member')
        }
        message={
          pending?.kind === 'delete'
            ? t('cookbook.delete_confirm', { count: cookbook.recipeCount })
            : pending?.kind === 'leave'
              ? t('cookbook.leave_confirm')
              : pending
                ? t('cookbook.remove_member_confirm', { name: memberName(pending.member) })
                : ''
        }
        confirmLabel={pending?.kind === 'delete' ? t('common.delete') : t('common.yes')}
        destructive
        busy={remove.isPending || removeMember.isPending}
        error={pendingError}
        onConfirm={confirmPending}
        onDismiss={() => {
          setPending(null);
          setPendingError(null);
        }}
      />

      <Portal>
        <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={4000}>
          {message ?? ''}
        </Snackbar>
      </Portal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { padding: 24 },
  header: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  headerText: { flex: 1, minWidth: 200, gap: 2 },
  danger: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 24 },
});
