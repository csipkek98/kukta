import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { supabase } from '@/lib/supabase';

import { hu } from './hu';

export const DEFAULT_LANGUAGE = 'hu';

type Dict = Record<string, string>;
type Dicts = { current: Dict; fallback: Dict };
type Params = Record<string, string | number>;

type I18nState = {
  language: string;
  setLanguage: (language: string) => void;
  /** Lookup order: univ[language] → univ[hu] → hardcoded hu.ts → the key itself. */
  t: (key: string, params?: Params) => string;
  /** True once cached or fetched texts are in place (or loading failed). */
  ready: boolean;
  /** Fetches the texts again (after an admin edited them). */
  reload: () => void;
};

const I18nContext = createContext<I18nState | null>(null);

const cacheKey = (language: string) => `kukta.univ.${language}`;

async function readCache(language: string): Promise<Dicts | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(language));
    return raw ? (JSON.parse(raw) as Dicts) : null;
  } catch {
    return null;
  }
}

async function fetchUniv(language: string): Promise<Dicts | null> {
  const languages = language === DEFAULT_LANGUAGE ? [language] : [language, DEFAULT_LANGUAGE];
  const { data, error } = await supabase.from('univ').select('key, lang, text').in('lang', languages);
  if (error || !data) return null;

  const dicts: Dicts = { current: {}, fallback: {} };
  for (const row of data) {
    if (row.lang === language) dicts.current[row.key] = row.text;
    else dicts.fallback[row.key] = row.text;
  }
  return dicts;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
  const [dicts, setDicts] = useState<Dicts>({ current: {}, fallback: {} });
  const [ready, setReady] = useState(false);
  const [reloads, setReloads] = useState(0);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      // Cached texts first, so the app starts fast and offline.
      const cached = await readCache(language);
      if (cancelled) return;
      if (cached) {
        setDicts(cached);
        setReady(true);
      }

      // Then refresh from the univ table.
      const fresh = await fetchUniv(language);
      if (cancelled) return;
      if (fresh) {
        setDicts(fresh);
        AsyncStorage.setItem(cacheKey(language), JSON.stringify(fresh)).catch(() => {});
      }
      setReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [language, reloads]);

  const t = useCallback(
    (key: string, params?: Params) => {
      const text = dicts.current[key] ?? dicts.fallback[key] ?? hu[key] ?? key;
      if (!params) return text;
      return text.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in params ? String(params[name]) : match,
      );
    },
    [dicts],
  );

  const reload = useCallback(() => setReloads((n) => n + 1), []);
  const value = useMemo(() => ({ language, setLanguage, t, ready, reload }), [language, t, ready, reload]);

  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const context = use(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}

export function useT() {
  return useI18n().t;
}
