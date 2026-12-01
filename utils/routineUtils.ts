import { CurriculumSubject } from "@/types/academic";
import { LocalRoutinesData } from "@/types/localDbTypes";
import {
  ActiveSubjectInfo,
  RoutineListItem,
  RoutineMetadata,
  RoutineOption,
  SlotInfo,
} from "@/types/routines";
import { randomUUID } from "expo-crypto";
import { changeTimeMode, minutesToHours } from "./dateUtils";
import { formatElectiveTitle } from "./stringUtils";

interface GenerateRoutinesArrayParams {
  routineOption: RoutineOption;
  activeSubjectsInfo: ActiveSubjectInfo[];
  routineMetadata: RoutineMetadata;
  customDuration?: Record<number, number>;
  instituteId: string;
}

interface RangeToSubjectTimeProps {
  routineOption: RoutineOption | null;
  index: number;
  customDuration?: Record<number, number>;
}

interface DoesRoutineCollideParams {
  source: SlotInfo;
  checkAgainst: SlotInfo;
}

export const doesRoutineCollide = ({
  source,
  checkAgainst,
}: DoesRoutineCollideParams) => {
  if (
    source.endMinutes <= source.startMinutes ||
    checkAgainst.endMinutes <= checkAgainst.startMinutes
  )
    return false;

  return (
    source.startMinutes < checkAgainst.endMinutes &&
    source.endMinutes > checkAgainst.startMinutes
  );
};

export const getValidTeachingSlots = (
  routineOption: RoutineOption | null,
  customDuration: Record<number, number> = {},
) => {
  if (!routineOption || routineOption.periodDuration <= 0) return [];

  const {
    startMinutes,
    endMinutes,
    periodDuration: defaultDuration,
  } = routineOption;

  if (endMinutes <= startMinutes) return [];

  const hasValidBreak =
    routineOption.breakStartMinutes != null &&
    routineOption.breakEndMinutes != null &&
    routineOption.breakStartMinutes >= 0 &&
    routineOption.breakEndMinutes > routineOption.breakStartMinutes;

  const breakStart = hasValidBreak ? routineOption.breakStartMinutes! : -1;
  const breakEnd = hasValidBreak ? routineOption.breakEndMinutes! : -1;

  const validSlots: { start: number; end: number; duration: number }[] = [];
  let currentMin = startMinutes;
  let subjectIndex = 0;

  while (currentMin < endMinutes) {
    const currentDuration = customDuration[subjectIndex] ?? defaultDuration;
    if (currentDuration <= 0) break;

    const slotStart = currentMin;
    const slotEnd = slotStart + currentDuration;

    if (slotEnd > endMinutes) break;

    const overlapsBreak =
      hasValidBreak && slotStart < breakEnd && slotEnd > breakStart;

    if (overlapsBreak) {
      if (breakEnd <= currentMin) break;
      currentMin = breakEnd;
      continue;
    }

    validSlots.push({
      start: slotStart,
      end: slotEnd,
      duration: currentDuration,
    });

    currentMin = slotEnd;
    subjectIndex++;
  }
  console.log(validSlots);

  return validSlots;
};

export const RangeToSubjectTime = ({
  routineOption,
  index,
  customDuration = {},
}: RangeToSubjectTimeProps) => {
  const validSlots = getValidTeachingSlots(routineOption, customDuration);

  if (index >= validSlots.length) return null;

  const slot = validSlots[index];

  return {
    startTime: changeTimeMode(minutesToHours(slot.start), "12-hour"),
    endTime: changeTimeMode(minutesToHours(slot.end), "12-hour"),
    duration: slot.duration,
    totalSubjects: validSlots.length,
  };
};

export const generateRoutinesArray = ({
  routineOption,
  activeSubjectsInfo,
  routineMetadata,
  customDuration = {},
  instituteId,
}: GenerateRoutinesArrayParams): Partial<LocalRoutinesData>[] => {
  if (
    !routineOption ||
    !routineOption.activeDays ||
    routineOption.activeDays.length === 0
  )
    return [];

  const validSlots = getValidTeachingSlots(routineOption, customDuration);

  return activeSubjectsInfo
    .map((info, index) => {
      const slot = validSlots[index];
      if (!slot) return null;

      return {
        id: randomUUID(),

        // Routine metadata
        unitId: routineMetadata.unitId ?? undefined,
        programId: routineMetadata.programId,
        branchId: routineMetadata.branchId ?? null,
        semesterId: routineMetadata.academicLevelId,
        batchAndSection: routineMetadata.batchAndSection,

        // Routine time details
        startTime: changeTimeMode(minutesToHours(slot.start), "12-hour"),
        endTime: changeTimeMode(minutesToHours(slot.end), "12-hour"),
        days: routineOption.activeDays,

        // Routine entitities details
        subjectId: info.subjectId,
        teacherId: info.teacherId,
        instituteId: instituteId,

        // Not applicable details
        gradeId: null,
        streamId: null,

        // Sync metadata
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      } as Partial<LocalRoutinesData>;
    })
    .filter((item): item is Partial<LocalRoutinesData> => item !== null);
};

export const separateSubjectsByType = (
  rawSubjectsList: CurriculumSubject[],
): RoutineListItem[] => {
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
};
