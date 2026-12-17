import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { compareVersions } from '@/lib/app-version';
import { supabase } from '@/lib/supabase';

/**
 * Whether this install is the Android APK, and if so whether a newer APK was
 * released. Web and other platforms are always up to date (nothing to install).
 */
export function useAppUpdate() {
  const isApk = Platform.OS === 'android';
  const version = Constants.expoConfig?.version ?? null;

  const release = useQuery({
    queryKey: ['app_release', 'android'],
    enabled: isApk,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('app_release')
        .select('latest_version, download_url')
        .eq('platform', 'android')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const latest = release.data?.latest_version ?? null;
  const outdated = isApk && !!version && !!latest && compareVersions(version, latest) < 0;

  return { isApk, version, latest, outdated, downloadUrl: release.data?.download_url ?? null };
}
