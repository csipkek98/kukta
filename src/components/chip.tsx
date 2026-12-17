import { Chip as PaperChip, useTheme, type ChipProps } from 'react-native-paper';

import { useAppearance } from '@/lib/appearance';
import { hasTintedNeutrals } from '@/lib/theme';

/**
 * Paper draws a chip's icon in the theme's `primary`, however dark its background is. On a theme whose chip
 * background is a strong colour that hides the icon, so there the icon follows the chip's text colour instead.
 */
export function Chip(props: ChipProps) {
  const { themeId } = useAppearance();
  const theme = useTheme();
  if (!hasTintedNeutrals(themeId)) return <PaperChip {...props} />;
  return <PaperChip {...props} theme={{ colors: { primary: theme.colors.onSecondaryContainer } }} />;
}
