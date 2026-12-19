import { Image } from 'expo-image';
import { StyleSheet, type StyleProp, type ImageStyle } from 'react-native';
import { useTheme } from 'react-native-paper';

import { useRecipeImageUrls } from '@/hooks/use-recipe-images';

type Props = {
  /** Storage object path, or a local URI for a photo not uploaded yet. */
  path?: string;
  localUri?: string;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
};

/** A recipe photo; shows a plain placeholder box until it has loaded. */
export function RecipeImage({ path, localUri, style, accessibilityLabel }: Props) {
  const theme = useTheme();
  const urls = useRecipeImageUrls(localUri || !path ? [] : [path]);
  const url = path ? urls[path] : undefined;

  return (
    <Image
      // cacheKey: the signed URL changes on every request, the file behind a path never does.
      source={localUri ? { uri: localUri } : url ? { uri: url, cacheKey: path } : null}
      contentFit="cover"
      transition={150}
      accessibilityLabel={accessibilityLabel}
      style={[styles.image, { backgroundColor: theme.colors.surfaceVariant }, style]}
    />
  );
}

/**
 * Photo for a recipe page. Always 4:3 like the crop frame, so nothing the user framed is cut off
 * again (a maxHeight on a wide screen would crop the photo a second time).
 */
export const photoStyle: ImageStyle = { width: '100%', maxWidth: 480, aspectRatio: 4 / 3 };

const styles = StyleSheet.create({
  image: { borderRadius: 12 },
});
