import { CustomSvgProps } from "@/types/common";
import { FC } from "react";
import { Pressable, PressableProps, Switch } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { CustomText, CustomView } from "../primitives";

interface ThemedOptionsCardProps extends PressableProps {
  Icon?: FC<CustomSvgProps>;
  label: string;
  description?: string;
  switchValue?: boolean;
  switchOnValueChange?: () => void;
}

const ThemedOptionsCard = ({
  Icon,
  description,
  switchOnValueChange,
  switchValue,
  onPress,
  label,
  ...props
}: ThemedOptionsCardProps) => {
  const { theme } = useUnistyles();
  const colors = theme.colors;

  return (
    <Pressable
      onPress={onPress ? onPress : switchOnValueChange}
      style={styles.rootContainer}
      {...props}
    >
      {Icon && (
        <CustomView style={styles.icon}>
          <Icon height={24} width={24} fill={colors.primary} />
        </CustomView>
      )}
      <CustomView style={styles.textContainer}>
        <CustomText type="text" style={styles.labelText}>
          {label}
        </CustomText>
        {description && (
          <CustomText type="text" style={styles.sublabelText}>
            {description}
          </CustomText>
        )}
      </CustomView>
      {switchOnValueChange && (
        <Switch
          value={switchValue}
          onValueChange={switchOnValueChange}
          trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
          thumbColor={colors.accent}
          style={styles.switchStyle}
        />
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create(({ colors, spacing, radius, typography }) => ({
  rootContainer: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 32,
  },
  icon: { marginLeft: spacing.sm },
  textContainer: { flex: 1, marginLeft: 8 },
  labelText: typography.h3,
  sublabelText: typography.caption,
  switchStyle: { alignItems: "center", marginHorizontal: 8 },
}));

export default ThemedOptionsCard;
