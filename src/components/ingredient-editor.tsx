import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Controller,
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
} from "react-hook-form";
import { Platform, StyleSheet, View } from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import {
  Button,
  Chip,
  Divider,
  HelperText,
  IconButton,
  TextInput,
  useTheme,
} from "react-native-paper";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useUnitCodes } from "@/hooks/use-admin-settings";
import { useT } from "@/i18n/i18n";
import { emptyIngredient, type RecipeFormValues } from "@/lib/recipe-form";
import { unitLabel } from "@/lib/units";

type Props = {
  control: Control<RecipeFormValues>;
  errors: FieldErrors<RecipeFormValues>["ingredients"];
  wide: boolean;
  setValue: UseFormSetValue<RecipeFormValues>;
};

/** Structured ingredient rows: quantity, unit, name, note; reorder and remove. */
export function IngredientEditor({ control, errors, wide, setValue }: Props) {
  const t = useT();
  const units = useUnitCodes();
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "ingredients",
  });
  const ingredients = useWatch({ control, name: "ingredients" });
  const [unitText, setUnitText] = useState<Record<string, string>>({});
  const [focusedUnit, setFocusedUnit] = useState<number | null>(null);

  // Drag-to-reorder state, shared with the rows' gesture worklets.
  const drag: Drag = {
    from: useSharedValue(-1),
    to: useSharedValue(-1),
    dy: useSharedValue(0),
    heights: useSharedValue<number[]>([]),
  };
  const heightById = useRef<Record<string, number>>({});
  const resetPending = useRef(false);
  const syncHeights = () => {
    drag.heights.set(fields.map((f) => heightById.current[f.id] ?? 0));
  };
  useLayoutEffect(() => {
    syncHeights();
    // The reorder has been committed: drop the temporary drag offsets.
    if (resetPending.current) {
      resetPending.current = false;
      drag.from.set(-1);
      drag.to.set(-1);
      drag.dy.set(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields]);
  const onDrop = (from: number, to: number) => {
    if (from === to) {
      drag.from.set(-1);
      drag.to.set(-1);
      drag.dy.set(0);
      return;
    }
    resetPending.current = true;
    move(from, to);
  };

  const unitOptions = useMemo(
    () =>
      (units.data ?? []).map((code) => ({
        code,
        label: unitLabel(t, code) ?? code,
      })),
    [units.data, t],
  );

  /** A typed label maps back to its standard code; anything else is a custom unit. */
  const toCode = (text: string) => {
    const typed = text.trim();
    if (!typed) return null;
    const match = unitOptions.find(
      (o) => o.label.toLowerCase() === typed.toLowerCase(),
    );
    return match ? match.code : typed.slice(0, 30);
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      {fields.map((field, index) => {
        const rowErrors = errors?.[index];
        const removeButton = (
          <View style={styles.actions}>
            <IconButton
              icon="close"
              size={18}
              onPress={() => remove(index)}
              accessibilityLabel={t("recipe.remove")}
            />
          </View>
        );
        return (
          <DragRow
            key={field.id}
            index={index}
            drag={drag}
            onDrop={onDrop}
            onHeight={(h) => {
              heightById.current[field.id] = h + styles.container.gap;
              syncHeights();
            }}
          >
            {(handle) => (
              <>
                {index > 0 && <Divider style={styles.divider} />}
                <View style={styles.body}>
                  {handle}
                  <View
                    style={[
                      wide ? styles.fieldsWide : styles.fieldsNarrow,
                      styles.fields,
                    ]}
                  >
                    <View style={styles.amount}>
                      <Controller
                        control={control}
                        name={`ingredients.${index}.quantity`}
                        render={({ field: { value, onChange, onBlur } }) => (
                          <TextInput
                            mode="outlined"
                            dense
                            label={t("recipe.quantity")}
                            value={value}
                            onChangeText={(text) => {
                              // At most 4 digits (decimal/fraction separators don't count).
                              if ((text.match(/\d/g)?.length ?? 0) <= 4)
                                onChange(text);
                            }}
                            onBlur={onBlur}
                            error={!!rowErrors?.quantity}
                            keyboardType="numbers-and-punctuation"
                            style={
                              wide ? styles.quantity : styles.quantityNarrow
                            }
                          />
                        )}
                      />
                      <Controller
                        control={control}
                        name={`ingredients.${index}.unit_code`}
                        render={({ field: { value, onChange, onBlur } }) => (
                          <TextInput
                            mode="outlined"
                            dense
                            label={t("recipe.unit")}
                            value={
                              unitText[field.id] ?? unitLabel(t, value) ?? ""
                            }
                            onChangeText={(text) => {
                              setUnitText((prev) => ({
                                ...prev,
                                [field.id]: text,
                              }));
                              onChange(toCode(text));
                            }}
                            onFocus={() => setFocusedUnit(index)}
                            onBlur={() => {
                              onBlur();
                              setUnitText((prev) => {
                                const { [field.id]: _, ...rest } = prev;
                                return rest;
                              });
                              // Let a tap on a suggestion land before the list disappears.
                              setTimeout(
                                () =>
                                  setFocusedUnit((i) =>
                                    i === index ? null : i,
                                  ),
                                150,
                              );
                            }}
                            autoCapitalize="none"
                            style={wide ? styles.unit : styles.unitNarrow}
                          />
                        )}
                      />
                      {!wide && removeButton}
                    </View>
                    <View style={wide ? styles.textWide : styles.textNarrow}>
                      <Controller
                        control={control}
                        name={`ingredients.${index}.name`}
                        render={({ field: { value, onChange, onBlur } }) => (
                          <TextInput
                            mode="outlined"
                            dense
                            label={t("recipe.ingredient_name")}
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            error={!!rowErrors?.name}
                            style={wide ? styles.nameWide : styles.nameNarrow}
                          />
                        )}
                      />
                      <Controller
                        control={control}
                        name={`ingredients.${index}.note`}
                        render={({ field: { value, onChange, onBlur } }) => (
                          <TextInput
                            mode="outlined"
                            dense
                            label={t("recipe.note")}
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            style={wide ? styles.noteWide : styles.noteNarrow}
                          />
                        )}
                      />
                    </View>
                    {wide && removeButton}
                  </View>
                </View>
                {focusedUnit === index && (
                  <View style={styles.suggestions}>
                    {unitOptions
                      .filter((o) => {
                        const typed = (
                          unitText[field.id] ??
                          unitLabel(t, ingredients?.[index]?.unit_code) ??
                          ""
                        )
                          .trim()
                          .toLowerCase();
                        return (
                          o.label.toLowerCase().includes(typed) &&
                          o.label.toLowerCase() !== typed
                        );
                      })
                      .slice(0, 8)
                      .map((o) => (
                        <Chip
                          key={o.code}
                          compact
                          onPress={() => {
                            setValue(`ingredients.${index}.unit_code`, o.code, {
                              shouldDirty: true,
                            });
                            setUnitText((prev) => {
                              const { [field.id]: _, ...rest } = prev;
                              return rest;
                            });
                            setFocusedUnit(null);
                          }}
                        >
                          {o.label}
                        </Chip>
                      ))}
                  </View>
                )}
                {rowErrors?.quantity?.message && (
                  <HelperText type="error">
                    {t(rowErrors.quantity.message)}
                  </HelperText>
                )}
                {rowErrors?.name?.message && (
                  <HelperText type="error">
                    {t(rowErrors.name.message)}
                  </HelperText>
                )}
              </>
            )}
          </DragRow>
        );
      })}

      <Button
        icon="plus"
        mode="text"
        style={styles.add}
        onPress={() => append(emptyIngredient())}
      >
        {t("recipe.add_ingredient")}
      </Button>
    </GestureHandlerRootView>
  );
}

type Drag = {
  from: SharedValue<number>;
  to: SharedValue<number>;
  dy: SharedValue<number>;
  heights: SharedValue<number[]>;
};

type DragRowProps = {
  index: number;
  drag: Drag;
  onDrop: (from: number, to: number) => void;
  onHeight: (height: number) => void;
  children: (handle: ReactNode) => ReactNode;
};

/** A row that can be lifted by its handle and dragged over the others; the rest slide out of the way. */
function DragRow({ index, drag, onDrop, onHeight, children }: DragRowProps) {
  const theme = useTheme();
  const { from, to, dy, heights } = drag;

  const pan = Gesture.Pan()
    .minDistance(2)
    .onStart(() => {
      from.set(index);
      to.set(index);
      dy.set(0);
    })
    .onUpdate((e) => {
      const h = heights.get();
      let target = index;
      if (e.translationY > 0) {
        let acc = 0;
        for (let j = index + 1; j < h.length; j++) {
          if (e.translationY > acc + h[j] / 2) {
            target = j;
            acc += h[j];
          } else break;
        }
      } else {
        let acc = 0;
        for (let j = index - 1; j >= 0; j--) {
          if (-e.translationY > acc + h[j] / 2) {
            target = j;
            acc += h[j];
          } else break;
        }
      }
      dy.set(e.translationY);
      to.set(target);
    })
    .onEnd(() => {
      const h = heights.get();
      const target = to.get();
      let snap = 0;
      if (target > index)
        for (let j = index + 1; j <= target; j++) snap += h[j];
      else for (let j = target; j < index; j++) snap -= h[j];
      dy.set(
        withTiming(snap, { duration: 160 }, () => {
          scheduleOnRN(onDrop, index, target);
        }),
      );
    });

  const style = useAnimatedStyle(() => {
    const f = from.get();
    const t = to.get();
    if (f === index) {
      return {
        transform: [{ translateY: dy.get() }],
        zIndex: 10,
        opacity: 0.95,
      };
    }
    let shift = 0;
    if (f >= 0) {
      const hf = heights.get()[f] ?? 0;
      if (f < t && index > f && index <= t) shift = -hf;
      else if (f > t && index >= t && index < f) shift = hf;
    }
    return {
      // Animate only while dragging; when the drag state resets (the new order is already
      // laid out) the offset must drop to 0 at once, or the rows would jump.
      transform: [
        { translateY: f >= 0 ? withTiming(shift, { duration: 180 }) : 0 },
      ],
      zIndex: 0,
      opacity: 1,
    };
  });

  const handle = (
    <GestureDetector gesture={pan}>
      <View style={[webHandle, styles.handleArea]}>
        <IconButton icon="drag-vertical" size={20} style={styles.handle} />
      </View>
    </GestureDetector>
  );

  return (
    <Animated.View
      style={[styles.row, { backgroundColor: theme.colors.surface }, style]}
      onLayout={(e) => onHeight(e.nativeEvent.layout.height)}
    >
      {children(handle)}
    </Animated.View>
  );
}

const webHandle = (
  Platform.OS === "web" ? { cursor: "grab", touchAction: "none" } : undefined
) as object | undefined;

const styles = StyleSheet.create({
  handle: { margin: 0 },
  handleArea: { alignSelf: "stretch", justifyContent: "center" },
  body: { flexDirection: "row", alignItems: "stretch", gap: 4 },
  fields: { flex: 1 },
  container: { gap: 4 },
  row: { gap: 2 },
  divider: { marginVertical: 6 },
  fieldsNarrow: { flexDirection: "column", alignItems: "stretch", gap: 8 },
  fieldsWide: { flexDirection: "row", alignItems: "center", gap: 8 },
  amount: { flexDirection: "row", alignItems: "center", gap: 6 },
  quantity: { width: 112 },
  unit: { width: 96 },
  quantityNarrow: { width: 104 },
  unitNarrow: { width: 92 },
  textWide: { flex: 3, flexDirection: "row", alignItems: "center", gap: 8 },
  textNarrow: { flexDirection: "row", alignItems: "center", gap: 8 },
  nameNarrow: { flex: 5 },
  noteNarrow: { flex: 4 },
  actions: { flexDirection: "row", marginLeft: "auto" },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  nameWide: { flex: 2, minWidth: 140 },
  noteWide: { flex: 1, minWidth: 120 },
  add: { alignSelf: "flex-start" },
});
