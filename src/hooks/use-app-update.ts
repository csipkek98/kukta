import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { compareVersions } from '@/lib/app-version';

// The CI workflow keeps one fixed GitHub Release up to date: its title carries the
// version ("Kukta Android 1.2.3") and its asset is the APK. The repo is public, so
// the API needs no token.
const RELEASE_API = 'https://api.github.com/repos/csipkek98/kukta/releases/tags/android-latest';

/**
 * Whether this install is the Android APK, and if so whether a newer APK was
 * released. Web and other platforms are always up to date (nothing to install); an Android
 * browser additionally gets the APK link (`isMobileWeb`).
 */
export function useAppUpdate() {
  const isApk = Platform.OS === 'android';
  // The APK only runs on Android, so an Android browser is the one worth nudging.
  const isMobileWeb =
    Platform.OS === 'web' && typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
  const version = Constants.expoConfig?.version ?? null;
  // Dev builds show the full "-SNAPSHOT" version (they may hold unreleased changes);
  // production builds and APKs show the plain release version.
  const fullVersion = Constants.expoConfig?.extra?.fullVersion;
  const displayVersion = __DEV__ && typeof fullVersion === 'string' ? fullVersion : version;

  const release = useQuery({
    queryKey: ['app_release', 'android'],
    enabled: isApk || isMobileWeb,
    queryFn: async () => {
      const res = await fetch(RELEASE_API, { headers: { Accept: 'application/vnd.github+json' } });
      if (res.status === 404) return null; // no release published yet
      if (!res.ok) throw new Error(`GitHub release lookup failed: ${res.status}`);
      const json = (await res.json()) as {
        name?: string;
        assets?: { name: string; browser_download_url: string }[];
      };
      const latest_version = json.name?.match(/\d+\.\d+\.\d+/)?.[0] ?? null;
      const download_url =
        json.assets?.find((a) => a.name.endsWith('.apk'))?.browser_download_url ?? null;
      return latest_version ? { latest_version, download_url } : null;
    },
  });

  const latest = release.data?.latest_version ?? null;
  const outdated = isApk && !!version && !!latest && compareVersions(version, latest) < 0;

  return { isApk, isMobileWeb, version, displayVersion, latest, outdated, downloadUrl: release.data?.download_url ?? null };
}
