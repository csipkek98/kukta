import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Button, HelperText } from 'react-native-paper';

import { photoStyle, RecipeImage } from '@/components/recipe-image';
import { useT } from '@/i18n/i18n';
import { PhotoCropper } from '@/components/photo-cropper';
import { cropPhoto, pickPhoto, type CropRect, type NewImage, type PickedPhoto } from '@/lib/recipe-image';

type Props = {
  path: string | null;
  newImage: NewImage | null;
  onChange: (path: string | null, newImage: NewImage | null) => void;
};

/** Form field: preview plus choose / take / remove. The upload happens on save. */
export function PhotoInput({ path, newImage, onChange }: Props) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<PickedPhoto | null>(null);
  const hasPhoto = !!(path || newImage);

  const pick = async (source: 'library' | 'camera') => {
    setError(null);
    setBusy(true);
    try {
      const photo = await pickPhoto(source);
      if (photo === 'denied') setError(t('recipe.photo_no_camera'));
      else if (photo) setPicked(photo);
    } catch {
      setError(t('recipe.photo_failed'));
    }
    setBusy(false);
  };

  const crop = async (rect: CropRect) => {
    if (!picked) return;
    setBusy(true);
    try {
      onChange(path, await cropPhoto(picked, rect));
      setPicked(null);
    } catch {
      setPicked(null);
      setError(t('recipe.photo_failed'));
    }
    setBusy(false);
  };

  return (
    <View style={styles.container}>
      {hasPhoto && <RecipeImage path={path ?? undefined} localUri={newImage?.uri} style={photoStyle} />}
      <View style={styles.buttons}>
        <Button mode="outlined" icon="image-plus" loading={busy} disabled={busy} onPress={() => pick('library')}>
          {t('recipe.photo_choose')}
        </Button>
        {Platform.OS !== 'web' && (
          <Button mode="outlined" icon="camera" disabled={busy} onPress={() => pick('camera')}>
            {t('recipe.photo_take')}
          </Button>
        )}
        {hasPhoto && (
          <Button icon="delete-outline" disabled={busy} onPress={() => onChange(null, null)}>
            {t('recipe.photo_remove')}
          </Button>
        )}
      </View>
      <PhotoCropper photo={picked} onCancel={() => setPicked(null)} onConfirm={crop} />
      {error && <HelperText type="error">{error}</HelperText>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
