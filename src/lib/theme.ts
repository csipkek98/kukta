import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

export const MaxContentWidth = 900;

export type Scheme = 'light' | 'dark';

/** The colours that make a theme; everything else is derived from them. */
type Accent = {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
};

type ThemeDefinition = { light: Accent; dark: Accent };

/** Add a theme here (and its `theme.<id>` text in univ) and it shows up in Settings. */
const definitions = {
  // Paprika red: the brand colour and the default.
  paprika: {
    light: {
      primary: '#B3261E',
      onPrimary: '#FFFFFF',
      primaryContainer: '#FFDAD5',
      onPrimaryContainer: '#410001',
      secondary: '#77574F',
      secondaryContainer: '#FFDAD3',
      onSecondaryContainer: '#2C150F',
    },
    dark: {
      primary: '#FFB4A9',
      onPrimary: '#690002',
      primaryContainer: '#930006',
      onPrimaryContainer: '#FFDAD5',
      secondary: '#E7BDB4',
      secondaryContainer: '#5D3F39',
      onSecondaryContainer: '#FFDAD3',
    },
  },
  forest: {
    light: {
      primary: '#2D6A3E',
      onPrimary: '#FFFFFF',
      primaryContainer: '#B1F1B8',
      onPrimaryContainer: '#00210B',
      secondary: '#516350',
      secondaryContainer: '#D4E8D1',
      onSecondaryContainer: '#0F1F10',
    },
    dark: {
      primary: '#96D49E',
      onPrimary: '#00391A',
      primaryContainer: '#14522A',
      onPrimaryContainer: '#B1F1B8',
      secondary: '#B8CCB5',
      secondaryContainer: '#3A4B3A',
      onSecondaryContainer: '#D4E8D1',
    },
  },
  ocean: {
    light: {
      primary: '#00629D',
      onPrimary: '#FFFFFF',
      primaryContainer: '#CEE5FF',
      onPrimaryContainer: '#001D33',
      secondary: '#51606F',
      secondaryContainer: '#D4E4F6',
      onSecondaryContainer: '#0D1D2A',
    },
    dark: {
      primary: '#98CBFF',
      onPrimary: '#003354',
      primaryContainer: '#004A77',
      onPrimaryContainer: '#CEE5FF',
      secondary: '#B8C8DA',
      secondaryContainer: '#3A4857',
      onSecondaryContainer: '#D4E4F6',
    },
  },
  lavender: {
    light: {
      primary: '#6750A4',
      onPrimary: '#FFFFFF',
      primaryContainer: '#EADDFF',
      onPrimaryContainer: '#21005D',
      secondary: '#625B71',
      secondaryContainer: '#E8DEF8',
      onSecondaryContainer: '#1D192B',
    },
    dark: {
      primary: '#D0BCFF',
      onPrimary: '#381E72',
      primaryContainer: '#4F378B',
      onPrimaryContainer: '#EADDFF',
      secondary: '#CCC2DC',
      secondaryContainer: '#4A4458',
      onSecondaryContainer: '#E8DEF8',
    },
  },
  sunset: {
    light: {
      primary: '#8B5000',
      onPrimary: '#FFFFFF',
      primaryContainer: '#FFDCBE',
      onPrimaryContainer: '#2C1600',
      secondary: '#725A42',
      secondaryContainer: '#FFDCBE',
      onSecondaryContainer: '#291806',
    },
    dark: {
      primary: '#FFB870',
      onPrimary: '#4A2800',
      primaryContainer: '#693C00',
      onPrimaryContainer: '#FFDCBE',
      secondary: '#E1C1A4',
      secondaryContainer: '#5A432C',
      onSecondaryContainer: '#FFDCBE',
    },
  },
  rose: {
    light: {
      primary: '#984061',
      onPrimary: '#FFFFFF',
      primaryContainer: '#FFD9E2',
      onPrimaryContainer: '#3E001D',
      secondary: '#74565F',
      secondaryContainer: '#FFD9E2',
      onSecondaryContainer: '#2B151C',
    },
    dark: {
      primary: '#FFB1C8',
      onPrimary: '#5E1133',
      primaryContainer: '#7B2949',
      onPrimaryContainer: '#FFD9E2',
      secondary: '#E3BDC6',
      secondaryContainer: '#5A3F47',
      onSecondaryContainer: '#FFD9E2',
    },
  },
  teal: {
    light: {
      primary: '#006A6A',
      onPrimary: '#FFFFFF',
      primaryContainer: '#6FF7F6',
      onPrimaryContainer: '#002020',
      secondary: '#4A6363',
      secondaryContainer: '#CCE8E7',
      onSecondaryContainer: '#051F1F',
    },
    dark: {
      primary: '#4CDADA',
      onPrimary: '#003737',
      primaryContainer: '#004F50',
      onPrimaryContainer: '#6FF7F6',
      secondary: '#B0CCCB',
      secondaryContainer: '#324B4B',
      onSecondaryContainer: '#CCE8E7',
    },
  },
  // Pure red (#FF0000).
  red: {
    light: {
      primary: '#FF0000',
      onPrimary: '#FFFFFF',
      // Containers are tints of pure red (hue 0°), not the orange-leaning Material salmon.
      primaryContainer: '#FF2626',
      onPrimaryContainer: '#FFFFFF',
      secondary: '#8A3A3A',
      secondaryContainer: '#FF2626',
      onSecondaryContainer: '#FFFFFF',
    },
    dark: {
      primary: '#FF0000',
      onPrimary: '#FFFFFF',
      primaryContainer: '#93000A',
      onPrimaryContainer: '#FFDAD6',
      secondary: '#E7BDB6',
      secondaryContainer: '#7A1A1A',
      onSecondaryContainer: '#FFDAD6',
    },
  },
  // Klein-style deep blue (#012FA7).
  blue: {
    light: {
      primary: '#012FA7',
      onPrimary: '#FFFFFF',
      primaryContainer: '#2A4BB8',
      onPrimaryContainer: '#FFFFFF',
      secondary: '#585E71',
      secondaryContainer: '#2A4BB8',
      onSecondaryContainer: '#FFFFFF',
    },
    dark: {
      // #012FA7 is unreadable as text/icons on a dark surface, so dark mode uses a lighter blue of the same hue.
      primary: '#3F5FE0',
      onPrimary: '#FFFFFF',
      primaryContainer: '#1A3C9E',
      onPrimaryContainer: '#DBE1FF',
      secondary: '#C0C6DC',
      secondaryContainer: '#1B3A91',
      onSecondaryContainer: '#DCE2F9',
    },
  },
} satisfies Record<string, ThemeDefinition>;

export type ThemeId = keyof typeof definitions;

export const DEFAULT_THEME_ID: ThemeId = 'paprika';
export const themeIds = Object.keys(definitions) as ThemeId[];

export const isThemeId = (value: unknown): value is ThemeId =>
  typeof value === 'string' && Object.hasOwn(definitions, value);

/** The swatch colour shown in the theme picker. */
export const themeSwatch = (id: ThemeId, scheme: Scheme) => definitions[id][scheme].primary;

/** Reads `#RRGGBB` or `rgb(a)(r, g, b, …)`: Paper's built-in colours use the latter. */
function hexToRgb(color: string): [number, number, number] {
  if (color.startsWith('#')) {
    const n = Number.parseInt(color.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const [r, g, b] = (color.match(/[\d.]+/g) ?? []).map(Number);
  return [r, g, b];
}

/** Blend `tint` into `base` by `amount` (0–1). */
function mix(base: string, tint: string, amount: number): string {
  const a = hexToRgb(base);
  const b = hexToRgb(tint);
  const [r, g, bl] = a.map((channel, i) => Math.round(channel + (b[i] - channel) * amount));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1).toUpperCase()}`;
}

/** Themes whose neutral greys follow the accent instead of Paper's default purple-grey. */
const tintedNeutrals = new Set<ThemeId>(['red', 'blue']);
export const hasTintedNeutrals = (id: ThemeId) => tintedNeutrals.has(id);

function build(id: ThemeId, scheme: Scheme): MD3Theme {
  const base = scheme === 'dark' ? MD3DarkTheme : MD3LightTheme;
  const accent = definitions[id][scheme];
  const dark = scheme === 'dark';

  // Neutral surfaces get a hint of the accent so each theme feels different, not just its buttons.
  const neutral = dark ? '#141218' : '#FFFBFE';
  const tint = (amount: number) => mix(neutral, accent.primary, amount);
  const step = dark ? 0.05 : 0.03;

  // Paper's default greys (icons, outlines, secondary text) have a purple cast; pull them toward this theme's hue.
  const neutrals = tintedNeutrals.has(id)
    ? {
        onSurface: mix(base.colors.onSurface, accent.secondary, 0.15),
        onSurfaceVariant: mix(base.colors.onSurfaceVariant, accent.secondary, 0.5),
        outline: mix(base.colors.outline, accent.secondary, 0.4),
        outlineVariant: mix(base.colors.outlineVariant, accent.secondary, 0.4),
      }
    : {};
  // Table rows and dividers use this; tinting it with the (very light or very dark) primary leaves them almost invisible.
  const surfaceVariant = tintedNeutrals.has(id)
    ? mix(neutral, accent.secondary, dark ? 0.2 : 0.35)
    : tint(dark ? 0.12 : 0.1);

  return {
    ...base,
    colors: {
      ...base.colors,
      ...neutrals,
      ...accent,
      background: tint(dark ? 0.02 : 0.015),
      surface: tint(dark ? 0.03 : 0.015),
      surfaceVariant,
      elevation: {
        level0: 'transparent',
        level1: tint(step),
        level2: tint(step * 1.6),
        level3: tint(step * 2.2),
        level4: tint(step * 2.5),
        level5: tint(step * 3),
      },
    },
  };
}

const cache = new Map<string, MD3Theme>();

export function getTheme(id: ThemeId, scheme: Scheme): MD3Theme {
  const key = `${id}.${scheme}`;
  let theme = cache.get(key);
  if (!theme) {
    theme = build(id, scheme);
    cache.set(key, theme);
  }
  return theme;
}
