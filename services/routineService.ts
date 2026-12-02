import { database } from "@/db";
import { LocalRoutinesData } from "@/types/localDbTypes";
import { SlotInfo } from "@/types/routines";
import { doesRoutineCollide } from "@/utils/routineUtils";
import { Q } from "@nozbe/watermelondb";
import { Observable } from "@nozbe/watermelondb/utils/rx";
import { randomUUID } from "expo-crypto";
import { map } from "rxjs/operators";

interface RoutineFilterOptions {
  teacherId?: string;
  instituteId?: string;
  unitId?: string;
  programId?: string;
  branchId?: string;
  academicLevelId?: string;
  batchAndSection?: string;
  streamId?: string;
}

const routinesCollection = database.get<LocalRoutinesData>("routines");

export const observeBatchesByProgramId = (
  programId: string,
): Observable<string[]> => {
  return routinesCollection
    .query(Q.where("program_id", programId))
    .observeWithColumns(["batch_and_section"])
    .pipe(
      map((routines) =>
        Array.from(
          new Set(routines.map((r) => r.batchAndSection).filter(Boolean)),
        ),
      ),
    );
};

export const fetchRoutines = async (
  options: RoutineFilterOptions,
): Promise<LocalRoutinesData[]> => {
  const filters: [string | undefined, string][] = [
    [options.teacherId, "teacher_id"],
    [options.instituteId, "institute_id"],
    [options.unitId, "unit_id"],
    [options.batchAndSection, "batch_and_section"],
    [options.branchId, "branch_id"],
    [options.programId, "program_id"],
    [options.academicLevelId, "academic_level_id"],
    [options.streamId, "stream_id"],
  ];

  const clauses = filters
    .filter((entry): entry is [string, string] => Boolean(entry[0]))
    .map(([value, column]) => Q.where(column, value));

  return await routinesCollection.query(...clauses).fetch();
};

export const prepareRoutineCreations = (
  routines: Partial<LocalRoutinesData>[],
): LocalRoutinesData[] => {
  return routines
    .filter((item): item is Partial<LocalRoutinesData> => item != null)
    .map((item) =>
      routinesCollection.prepareCreate((routine) => {
        routine._raw.id = item.id || randomUUID();

        routine.batchAndSection = item.batchAndSection ?? "";
        routine.days = item.days ?? [];
        routine.endMinutes = item.endMinutes ?? 0;
        routine.instituteId = item.instituteId ?? "";
        routine.programId = item.programId ?? null;
        routine.academicLevelId = item.academicLevelId ?? "";
        routine.startMinutes = item.startMinutes ?? 0;
        routine.streamId = item.streamId ?? null;
        routine.subjectId = item.subjectId ?? "";
        routine.syllabusId = item.syllabusId ?? null;
        routine.teacherId = item.teacherId ?? "";
        routine.unitId = item.unitId ?? "";

        routine.createdAt = item.createdAt
          ? new Date(item.createdAt)
          : new Date();
        routine.updatedAt = item.updatedAt
          ? new Date(item.updatedAt)
          : new Date();

        routine.deletedAt = item.deletedAt ? new Date(item.deletedAt) : null;
      }),
    );
};

export const prepareRoutineUpdates = (
  existingRoutines: LocalRoutinesData[],
  incomingRoutines: Partial<LocalRoutinesData>[],
): LocalRoutinesData[] => {
  const existingMap = new Map(existingRoutines.map((r) => [r.id, r]));
  const updates: LocalRoutinesData[] = [];

  for (const item of incomingRoutines) {
    if (item.id && existingMap.has(item.id)) {
      const routine = existingMap.get(item.id)!;

      updates.push(
        routine.prepareUpdate((r) => {
          if (item.batchAndSection !== undefined)
            r.batchAndSection = item.batchAndSection;
          if (item.days !== undefined) r.days = item.days;
          if (item.startMinutes !== undefined)
            r.startMinutes = item.startMinutes;
          if (item.endMinutes !== undefined) r.endMinutes = item.endMinutes;
          if (item.subjectId !== undefined) r.subjectId = item.subjectId;
          if (item.teacherId !== undefined) r.teacherId = item.teacherId;
          if (item.unitId !== undefined) r.unitId = item.unitId;
          if (item.instituteId !== undefined) r.instituteId = item.instituteId;
          if (item.programId !== undefined) r.programId = item.programId;
          if (item.streamId !== undefined) r.streamId = item.streamId;
          if (item.academicLevelId !== undefined)
            r.academicLevelId = item.academicLevelId;
          if (item.syllabusId !== undefined) r.syllabusId = item.syllabusId;

          r.updatedAt = new Date();
        }),
      );
    }
  }

  return updates;
};

export const saveRoutinesByBatch = async (
  batch: string,
  routines: Partial<LocalRoutinesData>[],
): Promise<void> => {
  await database.write(async () => {
    const existingRoutines = await fetchRoutines({ batchAndSection: batch });

    const existingIds = new Set(existingRoutines.map((routine) => routine.id));

    const newItems = routines.filter(
      (item) => !item.id || !existingIds.has(item.id),
    );
    const existingItems = routines.filter(
      (item) => item.id && existingIds.has(item.id),
    );

    const creations = prepareRoutineCreations(newItems);
    const updates = prepareRoutineUpdates(existingRoutines, existingItems);

    const incomingIds = new Set(
      routines.map((item) => item.id).filter(Boolean),
    );
    const deletions = existingRoutines
      .filter((existing) => !incomingIds.has(existing.id))
      .map((existing) => existing.prepareMarkAsDeleted());

    await database.batch(...deletions, ...creations, ...updates);
  });
};

export const checkDBRoutineCollision = async (
  slotInfo: SlotInfo,
  teacherId?: string,
) => {
  try {
    const routines = await fetchRoutines({ teacherId });

    for (const routine of routines) {
      const collision = doesRoutineCollide({
        source: {
          startMinutes: slotInfo.startMinutes,
          endMinutes: slotInfo.endMinutes,
        },
        checkAgainst: {
          startMinutes: routine.startMinutes,
          endMinutes: routine.endMinutes,
        },
      });

      if (collision) {
        return { collision: true, collidingRoutine: routine };
      }
    }

    return { collision: false, collidingRoutine: null };
  } catch (error) {
    throw new Error(
      "Unknown error occurred while checking for routine collision.",
      { cause: error },
    );
  }
};
