import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from './database.types';

// The Docker image sets these at container start in /config.js (see docker/),
// so one web build works against any Supabase. Otherwise the build-time
// EXPO_PUBLIC_* values are used (local dev, native apps).
type RuntimeConfig = { supabaseUrl?: string; supabaseKey?: string };
const runtime = (globalThis as { __KUKTA_CONFIG__?: RuntimeConfig }).__KUKTA_CONFIG__;

const url = runtime?.supabaseUrl || process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = runtime?.supabaseKey || process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!url || !key) {
  throw new Error(
    'Missing Supabase settings. Locally: copy .env.example to .env.local and fill it in. ' +
      'Docker: set SUPABASE_URL and SUPABASE_KEY on the container.',
  );
}

// An expired or already used invitation link comes back with an error in the URL.
// Read it at load time, before the router rewrites the address.
export const inviteLinkFailed =
  Platform.OS === 'web' && typeof window !== 'undefined' && window.location.hash.includes('error_code=');

export const supabase = createClient<Database>(url, key, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
  },
});

// On native, refresh tokens only while the app is in the foreground.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
