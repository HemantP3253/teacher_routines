import { ErrorIcon, SuccessIcon } from "@/assets/icons";
import { IconProperties } from "@/types/common";
import React, { useState } from "react";
import { Pressable, Text, TextInput, TextInputProps, View } from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from "react-native-reanimated";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { CustomView } from "../primitives";
import { StatusCard } from "../status";

interface CustomTextInputProps extends TextInputProps {
  title: string;
  dateEntry?: boolean;
  dateValue?: Date;
  setDateValue?: any;
  ref?: React.Ref<TextInput> | undefined;
  secureTextEntry?: boolean;
  error?: boolean;
  customComponent?: React.ReactNode;
  Icon?: IconProperties["Icon"];
  errorText?: string;
  infoText?: string;
  hideErrorText?: boolean;
  blendColor?: string;
  timeValues?: {
    time?: Date;
    setTime?: any;
    use24Hours?: boolean;
  };
}

const CustomTextInput = ({
  style,
  ref,
  title,
  errorText,
  secureTextEntry,
  Icon,
  customComponent,
  infoText,
  hideErrorText,
  blendColor,
  ...otherProps
}: CustomTextInputProps) => {
  const { theme } = useUnistyles();
  const colors = theme.colors;

  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const hasError = !!errorText && errorText !== "" && errorText !== "Success!";
  const hasSuccess = errorText === "Success!";

  const textColor = hasError
    ? colors.error
    : focused
      ? colors.primary
      : hasSuccess
        ? colors.success
        : colors.text;

  const activeStatus = hasError
    ? !hideErrorText && errorText
      ? { variant: "error" as const, message: errorText }
      : null
    : infoText
      ? { variant: "info" as const, message: infoText }
      : null;

  const isFloating = focused || !!otherProps.value;
  const progress = useDerivedValue(() =>
    withTiming(isFloating ? 1 : 0, { duration: 200 }),
  );

  const animatedLabelContainerStyle = useAnimatedStyle(() => {
    return {
      top: interpolate(progress.value, [0, 1], [14, -10]),
    };
  });

  const animatedBackgroundStyle = useAnimatedStyle(() => {
    const startColor = colors.surface;
    const endColor = blendColor ?? colors.background;

    return {
      backgroundColor: interpolateColor(
        progress.value,
        [0, 1],
        [startColor, endColor],
      ),
      transform: [
        {
          scaleY: interpolate(progress.value, [0, 1], [1, 1.3]),
        },
        { translateY: interpolate(progress.value, [0, 1], [0, -1.5]) },
      ],
    };
  });

  const animatedLabelStyle = useAnimatedStyle(() => {
    return {
      fontSize: interpolate(progress.value, [0, 1], [16, 14]),
    };
  });

  return (
    <View>
      <CustomView
        style={[
          styles.rootContainer,
          focused && styles.focusedContainer,
          hasError && styles.errorContainer,
          hasSuccess && styles.successContainer,
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              left: Icon ? 35 : 10,
              zIndex: 2,
            },
            animatedLabelContainerStyle,
          ]}
        >
          <Animated.View
            style={[StyleSheet.absoluteFillObject, animatedBackgroundStyle]}
          />

          <Animated.Text
            style={[
              {
                paddingHorizontal: 4,
                color: textColor,
              },
              animatedLabelStyle,
            ]}
          >
            {title}
          </Animated.Text>
        </Animated.View>

        {Icon && (
          <Icon
            fill={textColor}
            style={{
              alignSelf: "center",
              marginLeft: 8,
            }}
          />
        )}

        <TextInput
          {...otherProps}
          ref={ref}
          style={[styles.input, style]}
          placeholderTextColor={colors.text}
          autoCapitalize={otherProps.autoCapitalize ?? "none"}
          secureTextEntry={secureTextEntry && !passwordVisible}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />

        {hasError && (
          <ErrorIcon
            width={28}
            height={28}
            fill={colors.error}
            style={styles.statusIcon}
          />
        )}

        {hasSuccess && (
          <SuccessIcon
            width={28}
            height={28}
            fill={colors.success}
            style={styles.statusIcon}
          />
        )}

        {secureTextEntry && (
          <Pressable
            style={styles.trailing}
            onPress={() => setPasswordVisible((v) => !v)}
          >
            <Text style={{ color: textColor }}>
              {passwordVisible ? "Hide" : "Show"}
            </Text>
          </Pressable>
        )}

        {customComponent}
      </CustomView>

      {activeStatus && (
        <StatusCard
          variant={activeStatus.variant}
          message={activeStatus.message}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create(({ colors, spacing, radius }) => ({
  rootContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    margin: spacing.md,
  },
  errorContainer: { borderColor: colors.error },
  successContainer: { borderColor: colors.success },
  focusedContainer: { borderColor: colors.primary },
  input: {
    flex: 1,
    padding: spacing.lg,
    color: colors.text,
  },
  trailing: {
    justifyContent: "center",
    padding: spacing.md,
  },
  statusIcon: {
    alignSelf: "center",
    marginHorizontal: spacing.xs,
  },
}));

export default CustomTextInput;
