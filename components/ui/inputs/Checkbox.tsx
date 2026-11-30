import {
  ArrowDownIcon,
  CheckedCheckBox,
  UncheckedCheckBoxIcon,
} from "@/assets/icons";
import { useState } from "react";
import { Pressable, StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { CustomText } from "../primitives";

interface CheckboxProps {
  label: string;
  alwaysShowSubLabel?: boolean;
  subLabel?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  isChecked?: boolean;
}

const Checkbox = ({
  label,
  alwaysShowSubLabel = false,
  subLabel,
  style,
  onPress,
  isChecked: controlledIsChecked,
}: CheckboxProps) => {
  const [internalIsChecked, setInternalIsChecked] = useState<boolean>(
    controlledIsChecked ?? false,
  );
  const [isExpanded, setIsExpanded] = useState<boolean>(alwaysShowSubLabel);

  const isControlled = controlledIsChecked !== undefined;
  const isChecked = isControlled ? controlledIsChecked : internalIsChecked;

  const { colors } = useUnistyles().theme;
  const currentColor = isChecked ? colors.primary : colors.neutral600;

  return (
    <View>
      <Pressable
        onPress={() => {
          if (isControlled) onPress?.();
          else setInternalIsChecked(!internalIsChecked);
        }}
        onLongPress={() => !alwaysShowSubLabel && setIsExpanded(!isExpanded)}
        style={[
          style,
          styles.rootContainer,
          isChecked && styles.checkedContainer,
        ]}
      >
        <View style={styles.leftContainer}>
          {isChecked ? (
            <CheckedCheckBox fill={currentColor} />
          ) : (
            <UncheckedCheckBoxIcon fill={currentColor} />
          )}
        </View>
        <View style={styles.rightContainer}>
          <View style={styles.labelContainer}>
            <CustomText style={[styles.labelText]}>{label}</CustomText>
            {!alwaysShowSubLabel && subLabel && (
              <ArrowDownIcon
                fill={currentColor}
                transform={[{ rotate: isExpanded ? "180deg" : "0deg" }]}
                onPress={() => setIsExpanded(!isExpanded)}
              />
            )}
          </View>
          <View style={styles.subLabelContainer}>
            {(alwaysShowSubLabel || isExpanded) && subLabel && (
              <CustomText
                style={[
                  styles.subLabelText,
                  isChecked && styles.checkedSublabelText,
                ]}
              >
                {subLabel}
              </CustomText>
            )}
          </View>
        </View>
      </Pressable>
    </View>
  );
};

export default Checkbox;

const styles = StyleSheet.create(({ colors, spacing, typography }) => ({
  rootContainer: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: spacing.sm,
    flexDirection: "row",
    gap: spacing.xs,
    backgroundColor: "transparent",
  },
  checkedContainer: { backgroundColor: colors.primaryContainer },
  leftContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  rightContainer: {
    justifyContent: "center",
    flex: 1,
  },
  labelContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  labelText: {
    ...typography.body,
    flexShrink: 1,
    paddingRight: spacing.md,
    flexWrap: "wrap",
  },
  subLabelContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  subLabelText: {
    fontSize: 14,
    opacity: 0.8,
    lineHeight: 18,
    flexWrap: "wrap",
  },
  checkedSublabelText: { color: colors.onPrimaryContainer },
}));
