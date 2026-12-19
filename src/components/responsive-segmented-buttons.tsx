import { useState } from 'react';
import { View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';

type Button = { value: string; label: string; icon: string };

type Props = {
  value: string;
  onValueChange: (value: string) => void;
  buttons: Button[];
  density?: 'regular' | 'small' | 'medium' | 'high';
  style?: StyleProp<ViewStyle>;
};

/** Width one labelled button needs; below this the labels are dropped and only the icons stay. */
const MIN_WIDTH_PER_BUTTON = 110;

/** SegmentedButtons that shows icons only when the row is too narrow for the labels (e.g. a small phone). */
export function ResponsiveSegmentedButtons({ buttons, style, ...rest }: Props) {
  const [width, setWidth] = useState<number | null>(null);
  const iconsOnly = width != null && width < buttons.length * MIN_WIDTH_PER_BUTTON;

  return (
    <View style={style} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      <SegmentedButtons
        {...rest}
        buttons={buttons.map((b) => ({
          value: b.value,
          icon: b.icon,
          label: iconsOnly ? undefined : b.label,
          accessibilityLabel: b.label,
        }))}
      />
    </View>
  );
}
