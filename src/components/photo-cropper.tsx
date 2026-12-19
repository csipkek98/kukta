import { Image } from 'expo-image';
import { Modal, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { Button, IconButton, Text } from 'react-native-paper';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useT } from '@/i18n/i18n';
import type { CropRect, PickedPhoto } from '@/lib/recipe-image';

/** The recipe photo is shown 4:3 everywhere (see photoStyle), so the crop frame is too. */
export const CROP_ASPECT = 4 / 3;
const MAX_ZOOM = 5;


type Props = {
  photo: PickedPhoto | null;
  onCancel: () => void;
  onConfirm: (rect: CropRect) => void;
};

/** Tinder-style framing: drag and pinch the photo under a fixed frame, then confirm. */
export function PhotoCropper({ photo, onCancel, onConfirm }: Props) {
  return (
    <Modal visible={!!photo} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <GestureHandlerRootView style={styles.root}>
        {photo && <Cropper photo={photo} onCancel={onCancel} onConfirm={onConfirm} />}
      </GestureHandlerRootView>
    </Modal>
  );
}

function Cropper({ photo, onCancel, onConfirm }: Props & { photo: PickedPhoto }) {
  const t = useT();
  const window = useWindowDimensions();
  const frameWidth = Math.min(window.width - 32, 480);
  const frameHeight = frameWidth / CROP_ASPECT;
  // Scale at which the photo just covers the frame; the user can only zoom in from there.
  const cover = Math.max(frameWidth / photo.width, frameHeight / photo.height);

  // The stage is larger than the frame so the parts that will be cut off stay visible (dimmed).
  const stageWidth = window.width;
  const stageHeight = Math.min(window.height * 0.62, frameHeight + 200);

  // Zoom multiplies `cover`; tx/ty move the photo's centre away from the stage (= frame) centre.
  const zoom = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const lastPanX = useSharedValue(0);
  const lastPanY = useSharedValue(0);
  const lastScale = useSharedValue(1);

  const clamp = (z: number, x: number, y: number) => {
    'worklet';
    const maxX = Math.max(0, (photo.width * cover * z - frameWidth) / 2);
    const maxY = Math.max(0, (photo.height * cover * z - frameHeight) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
  };

  /** Zooms to `next`, keeping the photo point under (fx, fy) (relative to the frame centre) in place. */
  const zoomAt = (next: number, fx: number, fy: number) => {
    'worklet';
    const z = Math.min(MAX_ZOOM, Math.max(1, next));
    const ratio = z / zoom.value;
    const c = clamp(z, fx - (fx - tx.value) * ratio, fy - (fy - ty.value) * ratio);
    zoom.value = z;
    tx.value = c.x;
    ty.value = c.y;
  };

  const pan = Gesture.Pan()
    .onStart(() => {
      lastPanX.value = 0;
      lastPanY.value = 0;
    })
    .onUpdate((e) => {
      const c = clamp(zoom.value, tx.value + e.translationX - lastPanX.value, ty.value + e.translationY - lastPanY.value);
      lastPanX.value = e.translationX;
      lastPanY.value = e.translationY;
      tx.value = c.x;
      ty.value = c.y;
    });

  const pinch = Gesture.Pinch()
    .onStart(() => {
      lastScale.value = 1;
    })
    .onUpdate((e) => {
      const step = e.scale / lastScale.value;
      lastScale.value = e.scale;
      zoomAt(zoom.value * step, e.focalX - stageWidth / 2, e.focalY - stageHeight / 2);
    });

  const gesture = Gesture.Simultaneous(pan, pinch);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: zoom.value }],
  }));

  // Mouse wheel on the web.
  const onWheel = (e: any) => {
    const { offsetX, offsetY, deltaY } = e.nativeEvent ?? e;
    if (typeof deltaY !== 'number') return;
    zoomAt(zoom.value * (deltaY < 0 ? 1.1 : 1 / 1.1), (offsetX ?? stageWidth / 2) - stageWidth / 2, (offsetY ?? stageHeight / 2) - stageHeight / 2);
  };

  // onWheel exists on react-native-web only; the native View type does not know it.
  const wheelProps = (Platform.OS === 'web' ? { onWheel } : {}) as object;

  const sideWidth = (stageWidth - frameWidth) / 2;
  const sideHeight = (stageHeight - frameHeight) / 2;

  const confirm = () => {
    const scale = cover * zoom.value;
    const width = frameWidth / scale;
    const height = frameHeight / scale;
    // Photo centre sits (tx, ty) from the frame centre, so the frame's top-left in photo pixels is:
    const originX = photo.width / 2 - (frameWidth / 2 + tx.value) / scale;
    const originY = photo.height / 2 - (frameHeight / 2 + ty.value) / scale;
    onConfirm({
      originX: Math.round(Math.min(Math.max(0, originX), photo.width - width)),
      originY: Math.round(Math.min(Math.max(0, originY), photo.height - height)),
      width: Math.round(Math.min(width, photo.width)),
      height: Math.round(Math.min(height, photo.height)),
    });
  };

  return (
    <View style={styles.backdrop}>
      <Text variant="titleMedium" style={styles.title}>
        {t('recipe.photo_crop_title')}
      </Text>
      <GestureDetector gesture={gesture}>
        <View style={{ width: stageWidth, height: stageHeight, overflow: 'hidden' }} {...wheelProps}>
          <View style={styles.center} pointerEvents="none">
            <Animated.View style={[{ width: photo.width * cover, height: photo.height * cover }, imageStyle]}>
              <Image source={{ uri: photo.uri }} contentFit="fill" style={StyleSheet.absoluteFill} />
            </Animated.View>
          </View>
          {/* Dim everything outside the frame so the cut-off parts are obvious. */}
          <View style={[styles.dim, { top: 0, left: 0, right: 0, height: sideHeight }]} pointerEvents="none" />
          <View style={[styles.dim, { bottom: 0, left: 0, right: 0, height: sideHeight }]} pointerEvents="none" />
          <View style={[styles.dim, { top: sideHeight, left: 0, width: sideWidth, height: frameHeight }]} pointerEvents="none" />
          <View style={[styles.dim, { top: sideHeight, right: 0, width: sideWidth, height: frameHeight }]} pointerEvents="none" />
          <View
            style={[styles.frame, { top: sideHeight, left: sideWidth, width: frameWidth, height: frameHeight }]}
            pointerEvents="none"
          />
        </View>
      </GestureDetector>
      <Text variant="bodySmall" style={styles.hint}>
        {t('recipe.photo_crop_hint')}
      </Text>
      <View style={styles.zoomButtons}>
        <IconButton icon="minus" iconColor="#fff" onPress={() => zoomAt(zoom.value / 1.3, 0, 0)} />
        <IconButton icon="plus" iconColor="#fff" onPress={() => zoomAt(zoom.value * 1.3, 0, 0)} />
      </View>
      <View style={styles.actions}>
        <Button textColor="#fff" onPress={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button mode="contained" onPress={confirm}>
          {t('recipe.photo_crop_done')}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center', gap: 12 },
  title: { color: '#fff' },
  center: { ...StyleSheet.absoluteFill as object, alignItems: 'center', justifyContent: 'center' },
  dim: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.65)' },
  frame: { position: 'absolute', borderWidth: 2, borderColor: '#fff', borderRadius: 4 },
  hint: { color: 'rgba(255,255,255,0.7)' },
  zoomButtons: { flexDirection: 'row', gap: 8 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
});
