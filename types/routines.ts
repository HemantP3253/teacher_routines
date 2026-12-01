import { CurriculumSubject } from "./academic";

export type Days =
  | "Sunday"
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday";

export type ActiveSubjectInfo = {
  index: number;
  subjectId: string;
  teacherId: string;
};

export type MenuSteps = "Program" | "Branch" | "Academic Level";

export type RoutineListItem =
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

export type SlotInfo = {
  startMinutes: number;
  endMinutes: number;
};

export interface RoutineMetadata {
  unitId: string | null;
  programId: string | null;
  branchId: string | null;
  academicLevelId: string | null;
  batchAndSection: string;
}

export interface RoutineOption {
  id: number;
  label: string;
  startMinutes: number;
  endMinutes: number;
  breakStartMinutes?: number;
  breakEndMinutes?: number;
  periodDuration: number;
  activeDays: Days[];
}
