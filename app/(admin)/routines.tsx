import {
  RoutinesFooter,
  RoutinesHeader,
  SubjectCard,
  TeacherSelectionCard,
} from "@/components/features/routines";
import {
  AlertDialog,
  AppLinearGradient,
  CustomText,
  ModalMenu,
} from "@/components/ui";
import { getSubjects } from "@/data/curricula/university/TU/tuHelpers";
import { useProfileStore } from "@/store/useProfileStore";
import { useRoutineStore } from "@/store/useRoutineStore";
import { CurriculumSubject } from "@/types/academic";
import { LocalProfilesData } from "@/types/localDbTypes";
import { ActiveSubjectInfo } from "@/types/routines";
import { changeTimeMode, minutesToHours } from "@/utils/dateUtils";
import { getValidTeachingSlots } from "@/utils/routineUtils";
import { formatElectiveTitle } from "@/utils/stringUtils";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, ListRenderItem, StatusBar, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

type RoutineError = {
  title: string;
  description: string;
};

interface GetErrorParams {
  subjectId?: string;
  index?: number;
}

interface SlotInfo {
  startTime: string;
  duration: number;
}

type RoutineListItem =
  | {
      type: "required";
      id: string;
      subject: CurriculumSubject;
      slotIndex: number;
    }
  | {
      type: "elective";
      id: string;
      title: string;
      subjects: { subject: CurriculumSubject; slotIndex: number }[];
    };

type ActiveModalState =
  | { type: "none" }
  | { type: "error"; error: RoutineError }
  | { type: "assign"; subject: CurriculumSubject; index: number };

const EmptyRoutineComponent = () => (
  <CustomText style={styles.emptyRoutineText} type="text">
    Please select program details.
  </CustomText>
);

const Routines = () => {
  const allProfiles = useProfileStore((state) => state.allProfiles);
  const statusMap = useProfileStore((state) => state.statusMap);
  const selectedProgram = useRoutineStore((state) => state.selectedProgram);
  const selectedBranch = useRoutineStore((state) => state.selectedBranch);
  const selectedAcademicLevel = useRoutineStore(
    (state) => state.selectedAcademicLevel,
  );
  const selectedBatchAndSection = useRoutineStore(
    (state) => state.selectedBatchAndSection,
  );
  const activeSubjectsInfo = useRoutineStore(
    (state) => state.activeSubjectsInfo,
  );
  const selectedRoutineOption = useRoutineStore(
    (state) => state.selectedRoutineOption,
  );
  const trimActiveSubjectsInfo = useRoutineStore(
    (state) => state.trimActiveSubjectsInfo,
  );
  const upsertActiveSubjectInfo = useRoutineStore(
    (state) => state.upsertActiveSubjectInfo,
  );
  const removeActiveSubjectInfo = useRoutineStore(
    (state) => state.removeActiveSubjectInfo,
  );

  const [activeModalState, setActiveModalState] = useState<ActiveModalState>({
    type: "none",
  });
  const closeModal = () => setActiveModalState({ type: "none" });

  const { approvedProfiles, approvedTeacherMap } = useMemo(() => {
    const list: LocalProfilesData[] = [];
    const map = new Map<string, LocalProfilesData>();

    for (const profile of allProfiles) {
      if (statusMap.get(profile.id) === "approved") {
        list.push(profile);
        map.set(profile.id, profile);
      }
    }

    return { approvedProfiles: list, approvedTeacherMap: map };
  }, [allProfiles, statusMap]);

  const assignmentBySubjectIdMap = useMemo(() => {
    const map = new Map<string, ActiveSubjectInfo>();
    for (const info of activeSubjectsInfo) {
      map.set(info.subjectId, info);
    }
    return map;
  }, [activeSubjectsInfo]);

  const slotByIndexMap = useMemo(() => {
    const map = new Map<number, SlotInfo>();
    const timeSlots = getValidTeachingSlots(selectedRoutineOption);

    timeSlots.forEach((slot, idx) => {
      map.set(idx, {
        startTime: changeTimeMode(minutesToHours(slot.start), "12-hour"),
        duration: slot.duration,
      });
    });
    return map;
  }, [selectedRoutineOption]);

  const maxSubjects = slotByIndexMap.size;

  const rawSubjectsList: CurriculumSubject[] = useMemo(() => {
    if (!selectedProgram || !selectedAcademicLevel) return [];

    return getSubjects(
      selectedProgram.id,
      selectedBranch?.id,
      selectedAcademicLevel.id,
    );
  }, [selectedProgram, selectedBranch?.id, selectedAcademicLevel]);

  const routineListItems = useMemo<RoutineListItem[]>(() => {
    const requiredItems: Extract<RoutineListItem, { type: "required" }>[] = [];
    const electiveMap = new Map<
      string,
      Extract<RoutineListItem, { type: "elective" }>
    >();

    let slotIndex = 0;

    // Assign slotIndex to required subjects and group electives
    const rawElectiveGroups = new Map<string, CurriculumSubject[]>();

    for (const subject of rawSubjectsList) {
      if (subject.type === "elective") {
        const groupId = subject.elective_group || "elective";
        const list = rawElectiveGroups.get(groupId) ?? [];
        list.push(subject);
        rawElectiveGroups.set(groupId, list);
      } else {
        requiredItems.push({
          type: "required",
          id: subject.id,
          subject,
          slotIndex: slotIndex++,
        });
      }
    }

    // Assign sequential slotIndex to each elective group's subjects
    for (const [groupId, subjects] of rawElectiveGroups.entries()) {
      electiveMap.set(groupId, {
        type: "elective",
        id: groupId,
        title: formatElectiveTitle(groupId),
        subjects: subjects.map((subject) => ({
          subject,
          slotIndex: slotIndex++,
        })),
      });
    }

    return [...requiredItems, ...electiveMap.values()];
  }, [rawSubjectsList]);

  const subjectMetaByIdMap = useMemo(() => {
    const map = new Map<
      string,
      { subject: CurriculumSubject; index: number }
    >();

    for (const row of routineListItems) {
      if (row.type === "required") {
        map.set(row.id, { subject: row.subject, index: row.slotIndex });
      } else {
        for (const entry of row.subjects) {
          map.set(entry.subject.id, {
            subject: entry.subject,
            index: entry.slotIndex,
          });
        }
      }
    }

    return map;
  }, [routineListItems]);

  const getError = useCallback(
    ({ subjectId, index }: GetErrorParams = {}) => {
      if (!selectedBatchAndSection) {
        return {
          title: "No batch selected",
          description:
            "Please select batch before assigning teachers to subjects",
        };
      }

      if (!selectedRoutineOption) {
        return {
          title: "No routine option selected",
          description:
            "Please select a routine option before assigning teachers to subjects",
        };
      }

      const isOutOfSlotRange = index !== undefined && index >= maxSubjects;
      const isAlreadyAssigned = subjectId
        ? assignmentBySubjectIdMap.has(subjectId)
        : false;
      const isNewSubjectOverLimit =
        !isAlreadyAssigned && activeSubjectsInfo.length >= maxSubjects;

      if (isOutOfSlotRange || isNewSubjectOverLimit) {
        return {
          title: "Subject limit exceeded",
          description: `The selected routine option can only have ${maxSubjects} subjects. Please remove one of the subjects first or select a different routine option.`,
        };
      }

      return null;
    },
    [
      activeSubjectsInfo.length,
      selectedBatchAndSection,
      selectedRoutineOption,
      maxSubjects,
      assignmentBySubjectIdMap,
    ],
  );

  const handleTeacherAssignment = useCallback(
    (subjectId: string) => {
      const meta = subjectMetaByIdMap.get(subjectId);
      if (!meta) return;

      const { subject, index } = meta;

      const error = getError({ subjectId: subject.id, index });

      setActiveModalState(
        error !== null
          ? { type: "error", error }
          : { type: "assign", subject: subject, index },
      );
    },
    [subjectMetaByIdMap, getError],
  );

  // TODO: Change this to render using the actual subject index and display an error if the user tries to set user to a subject which isn't in the max subjects range. This is to be done when actually using draggable flatlist.
  const renderSubjectCard = useCallback(
    ({ item, index }: { item: CurriculumSubject; index: number }) => {
      const assignment = assignmentBySubjectIdMap.get(item.id);

      const teacher = assignment?.teacherId
        ? approvedTeacherMap.get(assignment.teacherId)
        : undefined;

      const teacherInfo =
        assignment && teacher
          ? { teacherId: assignment.teacherId, teacherName: teacher.fullName }
          : undefined;

      const currentTimeSlot = slotByIndexMap.get(index);
      const durationInfo =
        assignment && currentTimeSlot ? currentTimeSlot : undefined;

      return (
        <SubjectCard
          key={item.id}
          subject={item}
          durationInfo={durationInfo}
          teacherInfo={teacherInfo}
          onAssignmentIconPress={handleTeacherAssignment}
        />
      );
    },
    [
      slotByIndexMap,
      approvedTeacherMap,
      assignmentBySubjectIdMap,
      handleTeacherAssignment,
    ],
  );

  const renderSubjectCardRow = useCallback(
    ({ item }: { item: RoutineListItem }) => {
      if (item.type === "required") {
        return renderSubjectCard({ item: item.subject, index: item.slotIndex });
      }

      return (
        <View style={styles.electiveSubjectsContainer}>
          <CustomText style={styles.electiveTitle} type="text">
            {item.title}
          </CustomText>
          <View style={styles.electiveSubjects}>
            {item.subjects.map(({ subject, slotIndex }) =>
              renderSubjectCard({ item: subject, index: slotIndex }),
            )}
          </View>
        </View>
      );
    },
    [renderSubjectCard],
  );

  const selectedTeacherId =
    activeModalState.type === "assign"
      ? assignmentBySubjectIdMap.get(activeModalState.subject.id)?.teacherId
      : undefined;

  const renderUserOption = useCallback<ListRenderItem<LocalProfilesData>>(
    ({ item }) => (
      <TeacherSelectionCard
        profile={item}
        selected={selectedTeacherId === item.id}
      />
    ),
    [selectedTeacherId],
  );

  useEffect(() => {
    if (selectedRoutineOption && activeSubjectsInfo.length > maxSubjects) {
      trimActiveSubjectsInfo(maxSubjects);
    }
  }, [
    selectedRoutineOption,
    maxSubjects,
    activeSubjectsInfo.length,
    trimActiveSubjectsInfo,
  ]);

  return (
    <AppLinearGradient style={StyleSheet.absoluteFillObject}>
      <FlatList
        data={routineListItems}
        extraData={activeSubjectsInfo}
        style={styles.subjectList}
        keyExtractor={(item) => `${item.type}-${item.id}`}
        contentContainerStyle={styles.listContainer}
        ListHeaderComponent={RoutinesHeader}
        renderItem={renderSubjectCardRow}
        ListEmptyComponent={EmptyRoutineComponent}
        ListFooterComponent={RoutinesFooter}
        ListFooterComponentStyle={styles.listFooter}
      />
      <AlertDialog
        visible={activeModalState.type === "error"}
        setVisible={(visible) => {
          if (!visible) closeModal();
        }}
        title={
          activeModalState.type === "error" ? activeModalState.error.title : ""
        }
        description={
          activeModalState.type === "error"
            ? activeModalState.error.description
            : ""
        }
        onClose={() => closeModal()}
        onConfirm={() => closeModal()}
      />
      <ModalMenu
        title="Assign Teacher"
        data={approvedProfiles}
        modalVisible={activeModalState.type === "assign"}
        setModalVisible={(visible) => {
          if (!visible) {
            closeModal();
          }
        }}
        listProps={{
          windowSize: 5,
          removeClippedSubviews: true,
          initialNumToRender: 10,
          maxToRenderPerBatch: 5,
          extraData: selectedTeacherId,
        }}
        buttonProperties={{ clearable: true, cancelable: true }}
        getId={(profile) => profile.id}
        getLabel={(profile) => profile.fullName}
        renderOption={renderUserOption}
        onItemSelect={(profile) => {
          if (profile && activeModalState.type === "assign") {
            upsertActiveSubjectInfo({
              index: activeModalState.index,
              subjectId: activeModalState.subject.id,
              teacherId: profile.id,
            });
          }
          if (profile === null && activeModalState.type === "assign") {
            removeActiveSubjectInfo(activeModalState.subject.id);
          }
          closeModal();
        }}
      />
    </AppLinearGradient>
  );
};

const styles = StyleSheet.create(({ colors, spacing, radius }) => ({
  emptyRoutineText: {
    fontWeight: "600",
    fontSize: 16,
    padding: spacing.xs,
    marginHorizontal: spacing.sm,
  },
  electiveSubjectsContainer: {
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
    borderColor: colors.border,
  },
  electiveTitle: {
    fontWeight: "600",
    fontSize: 16,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  electiveSubjects: { paddingLeft: spacing.md, gap: spacing.sm },
  listContainer: { gap: spacing.sm, padding: spacing.sm },
  subjectList: {
    flex: 1,
    backgroundColor: "transparent",
    paddingTop: StatusBar.currentHeight,
  },
  listFooter: { marginBottom: 128 },
}));

export default Routines;
