import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from './supabase';

const BUCKET = 'recipe-images';
const MAX_SIDE = 1600;

/** A photo chosen in the form and not uploaded yet: a shrunk JPEG. */
export type NewImage = { uri: string; base64: string };

/** Opens the gallery or the camera; null when the user cancels. */
export async function pickImage(source: 'library' | 'camera'): Promise<NewImage | null | 'denied'> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return 'denied';
  }
  const launch = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await launch({ mediaTypes: 'images' });
  if (result.canceled) return null;

  // Phone photos are several megabytes; shrink before uploading.
  const { uri, width, height } = result.assets[0];
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_SIDE) {
    context.resize(width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  return { uri: saved.uri, base64: saved.base64! };
}

/** Uploads into the cookbook's folder; resolves to the object path. */
export async function uploadRecipeImage(cookbookId: string, image: NewImage): Promise<string> {
  // Math.random is enough: the name only has to be unique, access is checked by RLS.
  const path = `${cookbookId}/${randomUuid()}.jpg`;
  const bytes = Uint8Array.from(atob(image.base64), (c) => c.charCodeAt(0));
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, bytes.buffer, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw error;
  return path;
}

/** Best effort: a leftover file is harmless, so a failure does not fail the caller. */
export async function removeRecipeImage(path: string) {
  await supabase.storage.from(BUCKET).remove([path]);
}

/** Short-lived URLs for a private bucket, keyed by object path. */
export async function signedImageUrls(paths: string[], expiresInSeconds: number) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, expiresInSeconds);
  if (error) throw error;
  const urls: Record<string, string> = {};
  for (const item of data) {
    if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;
  }
  return urls;
}

function randomUuid() {
  return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
}
