import { AssignmentIcon } from "@/assets/icons";
import { AppLinearGradient, CustomText } from "@/components/ui";
import { CurriculumSubject } from "@/types/academic";
import { calculateFullPeriodTime } from "@/utils/dateUtils";
import { memo } from "react";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";

interface SubjectCardProps {
  subject: CurriculumSubject;
  durationInfo?: {
    startMinutes: number;
    endMinutes: number;
  };
  teacherInfo?: {
    teacherId: string;
    teacherName: string;
  };
  onAssignmentIconPress: (subjectId: string) => void;
}

const SubjectCard = ({
  subject,
  durationInfo,
  teacherInfo,
  onAssignmentIconPress,
}: SubjectCardProps) => {
  const { theme } = useUnistyles();
  const colors = theme.colors;

  return (
    <View style={styles.rootView}>
      {/* Gradient View for the subtle background in the card */}
      <AppLinearGradient
        type="surface"
        end={{ x: 0, y: 1 }}
        style={styles.cardContainer}
      >
        {/* Left column container (Subject info container) */}
        <View style={{ flex: 0.8 }}>
          {/* Subject Time */}
          <CustomText style={styles.timeContainer}>
            {!durationInfo
              ? "Time not selected"
              : calculateFullPeriodTime({
                  startMinutes: durationInfo.startMinutes,
                  endMinutes: durationInfo.endMinutes,
                })}
          </CustomText>

          {/*  Subject Name */}
          <CustomText style={styles.titleText}>{subject.name}</CustomText>

          {/*  Subject Code */}
          <CustomText style={styles.codeText}>{subject.code}</CustomText>

          {/* Assigned Status  */}
          <CustomText style={styles.teacherAssignedText}>
            {teacherInfo?.teacherId
              ? `Teacher: ${teacherInfo?.teacherName}`
              : "Not assigned"}
          </CustomText>
        </View>

        {/* Icon for selecting teachers */}
        <View
          style={{ flex: 0.2, alignItems: "center", justifyContent: "center" }}
        >
          <AssignmentIcon
            height={32}
            width={32}
            fillItem={!!teacherInfo}
            fill={colors.secondary}
            onPress={() => onAssignmentIconPress(subject.id)}
          />
        </View>
      </AppLinearGradient>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  rootView: {
    borderRadius: theme.radius.md,
    elevation: 2,
    shadowColor: theme.colors.border,
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    backgroundColor: "transparent",
  },
  cardContainer: {
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderMuted,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 12,
  },
  timeContainer: {
    fontWeight: "bold",
    fontSize: 16,
    color: theme.colors.primary,
  },
  titleText: {
    fontWeight: "600",
    fontSize: 14,
    opacity: 0.9,
  },
  codeText: { fontWeight: "400", fontSize: 14, opacity: 0.8 },
  teacherAssignedText: {
    fontSize: 12,
    color: theme.colors.primary,
    marginTop: 4,
  },
}));

export default memo(SubjectCard);
