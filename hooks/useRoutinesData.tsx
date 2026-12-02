import { getSubjects } from "@/data/curricula/university/TU/tuHelpers";
import { useProfileStore } from "@/store/useProfileStore";
import { useRoutineStore } from "@/store/useRoutineStore";
import { CurriculumSubject } from "@/types/academic";
import { LocalProfilesData } from "@/types/localDbTypes";
import { ActiveSubjectInfo, RoutineListItem, SlotInfo } from "@/types/routines";
import {
  doesRoutineCollide,
  getValidTeachingSlots,
  separateSubjectsByType,
} from "@/utils/routineUtils";
import { useCallback, useEffect, useMemo, useState } from "react";

type RoutineError = {
  title: string;
  description: string;
};

type ActiveModalState =
  | { type: "none" }
  | { type: "error"; error: RoutineError }
  | { type: "assign"; subject: CurriculumSubject; index: number };

type RoutineCollisionResult = {
  conflictingInfo: ActiveSubjectInfo;
  conflictingSlot: SlotInfo;
};

type GetErrorParams = {
  subjectId?: string;
  index?: number;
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
        startMinutes: slot.start,
        endMinutes: slot.end,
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
    if (!rawSubjectsList || rawSubjectsList.length === 0) return [];

    return separateSubjectsByType(rawSubjectsList);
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

  const checkStateRoutineCollision = useCallback(
    (
      teacherId: string | undefined,
      targetSubjectId: string,
      targetIndex: number,
    ): RoutineCollisionResult | null => {
      const targetSlot = slotByIndexMap.get(targetIndex);
      if (!targetSlot) return null;

      for (const info of activeSubjectsInfo) {
        if (info.teacherId !== teacherId) continue;
        if (info.subjectId === targetSubjectId) continue;

        const existingSlot = slotByIndexMap.get(info.index);
        if (!existingSlot) continue;

        const collides = doesRoutineCollide({
          source: {
            startMinutes: existingSlot.startMinutes,
            endMinutes: existingSlot.endMinutes,
          },
          checkAgainst: {
            startMinutes: targetSlot.startMinutes,
            endMinutes: targetSlot.endMinutes,
          },
        });

        if (collides) {
          return {
            conflictingInfo: info,
            conflictingSlot: existingSlot,
          };
        }
      }

      return null;
    },
    [activeSubjectsInfo, slotByIndexMap],
  );

  const handleTeacherAssignment = useCallback(
    (subjectId: string, teacherId?: string) => {
      const meta = subjectMetaByIdMap.get(subjectId);
      if (!meta) return;

      const { subject, index } = meta;

      const assignmentError = getError({ subjectId: subject.id, index });

      setActiveModalState(
        assignmentError !== null
          ? { type: "error", error: assignmentError }
          : { type: "assign", subject: subject, index },
      );
    },
    [subjectMetaByIdMap, getError],
  );

  const onTeacherSelect = useCallback(
    async (profile: LocalProfilesData | null) => {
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

  const getTeacherInfo = useCallback(
    (subjectId: string) => {
      const assignment = assignmentBySubjectIdMap.get(subjectId);
      if (!assignment?.teacherId) return undefined;

      const teacher = approvedTeacherMap.get(assignment.teacherId);
      if (!teacher) return undefined;

      return {
        teacherId: assignment.teacherId,
        teacherName: teacher.fullName,
      };
    },
    [approvedTeacherMap, assignmentBySubjectIdMap],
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

  return {
    slotByIndexMap,
    handleTeacherAssignment,
    activeModalState,
    activeSubjectsInfo,
    routineListItems,
    closeModal,
    approvedProfiles,
    onTeacherSelect,
    selectedTeacherId,
    checkStateRoutineCollision,
    getTeacherInfo,
  };
};

export default useRoutinesData;
