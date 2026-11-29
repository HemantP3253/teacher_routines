import { CustomText } from "@/components/ui";
import { LocalProfilesData } from "@/types/localDbTypes";
import { memo } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

interface TeacherSelectionCardProps {
  profile: Pick<LocalProfilesData, "id" | "fullName" | "username" | "phone">;
  selected?: boolean;
}

const TeacherSelectionCard = memo(function TeacherSelectionCard({
  profile,
  selected = false,
}: TeacherSelectionCardProps) {
  return (
    <View style={[styles.optionRow, selected && styles.selectedOptionRow]}>
      {/* 36x36 expo-image or initials circle */}
      <View style={styles.optionTextContainer}>
        <CustomText
          type="text"
          style={[styles.optionName, selected && styles.selectedOptionName]}
          numberOfLines={1}
        >
          {profile.fullName}
        </CustomText>
        <CustomText type="text" style={styles.optionSubtext} numberOfLines={1}>
          @{profile.username} • {profile.phone}
        </CustomText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create(({ colors, spacing, radius }) => ({
  optionRow: {
    backgroundColor: colors.surfaceElevated,
    padding: spacing.xs,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedOptionRow: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryContainer,
  },
  optionTextContainer: {
    padding: spacing.xs,
    gap: spacing.xs,
  },
  optionName: {
    fontSize: 16,
  },
  selectedOptionName: {
    color: colors.primary,
  },
  optionSubtext: {
    fontSize: 13,
    opacity: 0.8,
  },
}));

export default TeacherSelectionCard;
