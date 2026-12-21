import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Card, Divider, HelperText, List, Snackbar, Portal, Text, useTheme } from 'react-native-paper';

import { AppearanceCard } from '@/components/appearance-card';
import { TextPromptDialog } from '@/components/dialogs';
import { InviteUserCard } from '@/components/invite-user-card';
import { Screen } from '@/components/screen';
import { SelectDialog } from '@/components/select-dialog';
import { ValueEditDialog } from '@/components/value-edit-dialog';
import { useAppUpdate } from '@/hooks/use-app-update';
import {
  useAnswerInvite,
  useCreateCookbook,
  useLanguages,
  useMyInvites,
  useUpdateProfile,
} from '@/hooks/use-cookbook-admin';
import { useCanInvite, useCookbooks, useIsAdmin, useIsReadOnly, useProfile } from '@/hooks/use-cookbooks';
import { nicknameOf } from '@/hooks/use-nickname';
import { useI18n } from '@/i18n/i18n';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export default function SettingsScreen() {
  const { t, language, setLanguage } = useI18n();
  const { session } = useAuth();
  const profile = useProfile();
  const readOnly = useIsReadOnly();
  const canInvite = useCanInvite();
  const isAdmin = useIsAdmin();
  const cookbooks = useCookbooks();
  const languages = useLanguages();
  const invites = useMyInvites();
  const updateProfile = useUpdateProfile();
  const answerInvite = useAnswerInvite();
  const createCookbook = useCreateCookbook();
  const appUpdate = useAppUpdate();
  const theme = useTheme();

  const [picker, setPicker] = useState<'cookbook' | 'language' | null>(null);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [createKey, setCreateKey] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const list = cookbooks.data ?? [];
  const nickname = nicknameOf(profile.data?.display_name, session?.user.email);
  const defaultCookbook = list.find((c) => c.id === profile.data?.default_cookbook_id);

  const saveProfile = async (changes: Parameters<typeof updateProfile.mutateAsync>[0]) => {
    try {
      await updateProfile.mutateAsync(changes);
      setMessage(t('settings.saved'));
    } catch {
      setMessage(t('common.error'));
    }
  };

  const answer = async (id: string, accept: boolean) => {
    try {
      await answerInvite.mutateAsync({ id, accept });
    } catch {
      setMessage(t('common.error'));
    }
  };

  return (
    <Screen>
      {isAdmin && (
        <Card mode="outlined">
          <List.Item
            title={t('admin.panel_title')}
            left={(p) => <List.Icon {...p} icon="shield-account-outline" />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => router.push('/settings/admin')}
          />
        </Card>
      )}
      {/* Invites addressed to me come first: they need an answer. */}
      {!readOnly && (invites.data?.length ?? 0) > 0 && (
        <Card mode="contained">
          <Card.Title title={t('settings.invites')} titleVariant="titleMedium" left={(p) => <List.Icon {...p} icon="email-outline" />} />
          <Card.Content style={styles.gap}>
            {invites.data!.map((invite) => (
              <View key={invite.id} style={styles.invite}>
                <Text variant="bodyLarge">
                  {t('settings.invite_from', {
                    name: invite.invited_by_email ?? '?',
                    cookbook: invite.cookbook_name,
                  })}
                </Text>
                <Text variant="bodySmall">{t('settings.invite_role', { role: t(`role.${invite.role}`) })}</Text>
                <View style={styles.actions}>
                  <Button onPress={() => answer(invite.id, false)} disabled={answerInvite.isPending}>
                    {t('settings.decline')}
                  </Button>
                  <Button mode="contained" onPress={() => answer(invite.id, true)} disabled={answerInvite.isPending}>
                    {t('settings.accept')}
                  </Button>
                </View>
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      <Card mode="outlined">
        <List.Section>
          <List.Item
            title={t('nickname.label')}
            description={nickname}
            left={(p) => <List.Icon {...p} icon="account-outline" />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => setRenaming(true)}
            disabled={readOnly || !profile.data}
          />
          <Divider />
          <List.Item
            title={t('settings.default_cookbook')}
            description={defaultCookbook?.name ?? '–'}
            left={(p) => <List.Icon {...p} icon="star-outline" />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => setPicker('cookbook')}
            disabled={readOnly || list.length === 0}
          />
          <Divider />
          <List.Item
            title={t('settings.language')}
            description={t(`language.${language}`)}
            left={(p) => <List.Icon {...p} icon="translate" />}
            right={(p) => <List.Icon {...p} icon="chevron-right" />}
            onPress={() => setPicker('language')}
          />
        </List.Section>
      </Card>

      <AppearanceCard />

      <Card mode="outlined">
        <Card.Title title={t('settings.cookbooks')} titleVariant="titleMedium" />
        {cookbooks.isPending && <ActivityIndicator style={styles.loading} />}
        {cookbooks.error && <HelperText type="error">{t('common.error')}</HelperText>}
        {list.map((cookbook, index) => (
          <View key={cookbook.id}>
            {index > 0 && <Divider />}
            <List.Item
              title={cookbook.name}
              description={t(`role.${cookbook.role}`)}
              left={(p) => <List.Icon {...p} icon={cookbook.role === 'owner' ? 'book-account' : 'book-open-variant'} />}
              right={(p) => (
                <View style={styles.row}>
                  {cookbook.id === profile.data?.default_cookbook_id && <List.Icon {...p} icon="star" />}
                  <List.Icon {...p} icon="chevron-right" />
                </View>
              )}
              onPress={() =>
                router.push({ pathname: '/settings/cookbooks/[id]', params: { id: cookbook.id } })
              }
            />
          </View>
        ))}
        {!readOnly && (
          <Card.Actions>
            <Button
              icon="plus"
              onPress={() => {
                setCreateKey((k) => k + 1);
                setCreating(true);
              }}>
              {t('settings.new_cookbook')}
            </Button>
          </Card.Actions>
        )}
      </Card>


      {canInvite && <InviteUserCard />}

      <Card mode="outlined">
        <Card.Title title={t('settings.account')} titleVariant="titleMedium" />
        <Card.Content style={styles.gap}>
          <Text variant="labelMedium">{t('settings.signed_in_as')}</Text>
          <Text variant="bodyLarge">{session?.user.email}</Text>
        </Card.Content>
        <Card.Actions>
          <Button mode="outlined" icon="logout" onPress={() => supabase.auth.signOut()}>
            {t('auth.sign_out')}
          </Button>
        </Card.Actions>
      </Card>

      {renaming && (
        <ValueEditDialog
          visible
          title={t('nickname.label')}
          label={t('nickname.label')}
          initialValue={nickname}
          validate={(value) => (value.trim() ? null : t('nickname.required'))}
          busy={updateProfile.isPending}
          onSubmit={async (value) => {
            await saveProfile({ display_name: value.trim(), nickname_chosen: true });
            setRenaming(false);
          }}
          onDismiss={() => setRenaming(false)}
        />
      )}
      <SelectDialog
        visible={picker === 'cookbook'}
        title={t('settings.choose_default')}
        options={list.map((c) => ({ value: c.id as string | null, label: c.name }))}
        selected={profile.data?.default_cookbook_id ?? null}
        onSelect={(id) => saveProfile({ default_cookbook_id: id })}
        onDismiss={() => setPicker(null)}
      />
      <SelectDialog
        visible={picker === 'language'}
        title={t('settings.language')}
        options={(languages.data ?? [language]).map((code) => ({ value: code, label: t(`language.${code}`) }))}
        selected={language}
        onSelect={(code) => {
          setLanguage(code);
          // A read-only account keeps the choice on this device only.
          if (!readOnly) saveProfile({ language: code });
        }}
        onDismiss={() => setPicker(null)}
      />
      <TextPromptDialog
        key={createKey}
        visible={creating}
        title={t('settings.new_cookbook')}
        label={t('settings.cookbook_name')}
        busy={createCookbook.isPending}
        error={createCookbook.isError ? t('common.error') : null}
        onSubmit={async (name) => {
          try {
            const created = await createCookbook.mutateAsync(name);
            setCreating(false);
            router.push({ pathname: '/settings/cookbooks/[id]', params: { id: created.id } });
          } catch {
            // The dialog shows the error.
          }
        }}
        onDismiss={() => setCreating(false)}
      />

      {appUpdate.displayVersion && (
        <View style={styles.version}>
          {appUpdate.outdated && (
            <Text variant="bodyMedium" style={{ color: theme.colors.error }}>
              {t('update.outdated_short')}
            </Text>
          )}
          <Text variant="bodySmall" style={appUpdate.outdated ? { color: theme.colors.error } : undefined}>
            {t('settings.version', { version: appUpdate.displayVersion })}
          </Text>
          {appUpdate.outdated && appUpdate.downloadUrl && (
            <Button
              mode="contained"
              icon="download"
              onPress={() => Linking.openURL(appUpdate.downloadUrl!).catch(() => {})}>
              {t('update.download')}
            </Button>
          )}
        </View>
      )}

      {appUpdate.isMobileWeb && appUpdate.downloadUrl && (
        <View style={styles.version}>
          <Text variant="bodyMedium" style={styles.centered}>
            {t('update.web_hint')}
          </Text>
          <Button
            mode="contained"
            icon="download"
            onPress={() => Linking.openURL(appUpdate.downloadUrl!).catch(() => {})}>
            {t('update.download_apk')}
          </Button>
        </View>
      )}

      <Portal>
        <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3000}>
          {message ?? ''}
        </Snackbar>
      </Portal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 4 },
  invite: { gap: 2, paddingVertical: 4 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  version: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  centered: { textAlign: 'center' },
  loading: { padding: 16 },
});
