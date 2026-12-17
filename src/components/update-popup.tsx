import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { Button, Dialog, Portal, Text } from 'react-native-paper';

import { useAppUpdate } from '@/hooks/use-app-update';
import { useT } from '@/i18n/i18n';

const SEEN_KEY = 'kukta.update_notice_seen';

/**
 * Tells an outdated APK install to update. Shown once per released version; after
 * that the warning only stays in Settings.
 */
export function UpdatePopup() {
  const t = useT();
  const { outdated, latest, downloadUrl } = useAppUpdate();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!outdated || !latest) return;
    let cancelled = false;
    AsyncStorage.getItem(SEEN_KEY)
      .then((seen) => {
        if (!cancelled && seen !== latest) setVisible(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [outdated, latest]);

  if (!visible || !latest) return null;

  const close = () => {
    setVisible(false);
    AsyncStorage.setItem(SEEN_KEY, latest).catch(() => {});
  };

  return (
    <Portal>
      <Dialog visible onDismiss={close} style={{ maxWidth: 480, width: '90%', alignSelf: 'center' }}>
        <Dialog.Icon icon="cellphone-arrow-down" />
        <Dialog.Title>{t('update.title')}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyLarge">{t('update.outdated')}</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={close}>{t('update.ok')}</Button>
          {downloadUrl && (
            <Button
              mode="contained"
              onPress={() => {
                close();
                Linking.openURL(downloadUrl).catch(() => {});
              }}>
              {t('update.download')}
            </Button>
          )}
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
