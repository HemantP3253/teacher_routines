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
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, ListRenderItem, StatusBar } from "react-native";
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

type ActiveModalState =
  | { type: "none" }
  | { type: "error"; error: RoutineError }
  | { type: "assign"; subject: CurriculumSubject; index: number };

const EmptyRoutineComponent = () => (
  <CustomText
    style={{
      fontWeight: "600",
      fontSize: 16,
      padding: 4,
      marginHorizontal: 8,
    }}
    type="text"
  >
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

  const subjectList: CurriculumSubject[] = useMemo(() => {
    if (!selectedProgram || !selectedAcademicLevel) return [];

    return getSubjects(
      selectedProgram.id,
      selectedBranch?.id,
      selectedAcademicLevel.id,
    );
  }, [selectedProgram, selectedBranch?.id, selectedAcademicLevel]);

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
          subject={item}
          durationInfo={durationInfo}
          teacherInfo={teacherInfo}
          onAssignmentIconPress={() => {
            const error = getError({ subjectId: item.id, index });
            if (error !== null) {
              setActiveModalState({ type: "error", error: error });
            } else {
              setActiveModalState({
                type: "assign",
                subject: item,
                index,
              });
            }
          }}
        />
      );
    },
    [slotByIndexMap, approvedTeacherMap, assignmentBySubjectIdMap, getError],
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
        data={subjectList}
        extraData={activeSubjectsInfo}
        style={{
          flex: 1,
          backgroundColor: "transparent",
          paddingTop: StatusBar.currentHeight,
        }}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={RoutinesHeader}
        renderItem={renderSubjectCard}
        ListEmptyComponent={EmptyRoutineComponent}
        ListFooterComponent={RoutinesFooter}
        ListFooterComponentStyle={{ marginBottom: 128 }}
      />
      <AlertDialog
        visible={activeModalState.type === "error"}
        setVisible={(visible) => {
          if (!visible) {
            setActiveModalState({ type: "none" });
          }
        }}
        title={
          activeModalState.type === "error" ? activeModalState.error.title : ""
        }
        description={
          activeModalState.type === "error"
            ? activeModalState.error.description
            : ""
        }
        onClose={() => setActiveModalState({ type: "none" })}
        onConfirm={() => setActiveModalState({ type: "none" })}
      />
      <ModalMenu
        title="Assign Teacher"
        data={approvedProfiles}
        modalVisible={activeModalState.type === "assign"}
        setModalVisible={(visible) => {
          if (!visible) {
            setActiveModalState({ type: "none" });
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
          setActiveModalState({ type: "none" });
        }}
      />
    </AppLinearGradient>
  );
};

export default Routines;
