import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

// Paprika red as the brand colour.
export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#B3261E',
    onPrimary: '#FFFFFF',
    primaryContainer: '#FFDAD5',
    onPrimaryContainer: '#410001',
    secondary: '#77574F',
    secondaryContainer: '#FFDAD3',
  },
};

export const darkTheme: MD3Theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#FFB4A9',
    onPrimary: '#690002',
    primaryContainer: '#930006',
    onPrimaryContainer: '#FFDAD5',
    secondary: '#E7BDB4',
    secondaryContainer: '#5D3F39',
  },
};

export const MaxContentWidth = 900;
