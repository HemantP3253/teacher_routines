import { getSubjects } from "@/data/curricula/university/TU/tuHelpers";
import { useProfileStore } from "@/store/useProfileStore";
import { useRoutineStore } from "@/store/useRoutineStore";
import { CurriculumSubject } from "@/types/academic";
import { LocalProfilesData } from "@/types/localDbTypes";
import { ActiveSubjectInfo, RoutineListItem } from "@/types/routines";
import { changeTimeMode, minutesToHours } from "@/utils/dateUtils";
import { getValidTeachingSlots } from "@/utils/routineUtils";
import { formatElectiveTitle } from "@/utils/stringUtils";
import { useCallback, useEffect, useMemo, useState } from "react";

type RoutineError = {
  title: string;
  description: string;
};

type ActiveModalState =
  | { type: "none" }
  | { type: "error"; error: RoutineError }
  | { type: "assign"; subject: CurriculumSubject; index: number };

type GetErrorParams = {
  subjectId?: string;
  index?: number;
};

type SlotInfo = {
  startTime: string;
  duration: number;
};

const useRoutinesData = () => {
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
  const closeModal = useCallback(
    () => setActiveModalState({ type: "none" }),
    [],
  );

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

  const onTeacherSelect = useCallback(
    (profile: LocalProfilesData | null) => {
      if (activeModalState.type !== "assign") {
        return;
      }

      if (profile) {
        upsertActiveSubjectInfo({
          index: activeModalState.index,
          subjectId: activeModalState.subject.id,
          teacherId: profile.id,
        });
      } else {
        removeActiveSubjectInfo(activeModalState.subject.id);
      }

      closeModal();
    },
    [
      activeModalState,
      removeActiveSubjectInfo,
      upsertActiveSubjectInfo,
      closeModal,
    ],
  );

  const selectedTeacherId =
    activeModalState.type === "assign"
      ? assignmentBySubjectIdMap.get(activeModalState.subject.id)?.teacherId
      : undefined;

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

  return {
    assignmentBySubjectIdMap,
    approvedTeacherMap,
    slotByIndexMap,
    handleTeacherAssignment,
    activeModalState,
    activeSubjectsInfo,
    routineListItems,
    closeModal,
    approvedProfiles,
    upsertActiveSubjectInfo,
    removeActiveSubjectInfo,
    onTeacherSelect,
    selectedTeacherId,
  };
};

export default useRoutinesData;
