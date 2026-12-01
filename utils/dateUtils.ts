type TimeDisplayMode = "12-hour" | "24-hour";

type CalculatePeriodRoutineParams =
  | {
      startMinutes: number;
      minutesToAdd: number;
      endMinutes?: never;
      mode?: TimeDisplayMode;
    }
  | {
      startMinutes: number;
      minutesToAdd?: never;
      endMinutes: number;
      mode?: TimeDisplayMode;
    };

export const calculateFullPeriodTime = (
  params: CalculatePeriodRoutineParams,
): string => {
  const mode = params.mode ?? "12-hour";
  const start = minutesToHours(params.startMinutes, mode);

  const resolvedEndMinutes =
    params.endMinutes !== undefined
      ? params.endMinutes
      : params.startMinutes + params.minutesToAdd;

  const end = minutesToHours(resolvedEndMinutes, mode);

  return `${start} - ${end}`;
};

export const changeTimeMode = (
  time: string,
  targetMode?: TimeDisplayMode | "change",
  showSeconds: boolean = false,
) => {
  if (!time) return "";

  const currentMode = is12HourTime(time) ? "12-hour" : "24-hour";

  if (!targetMode || targetMode === "change") {
    targetMode = currentMode === "12-hour" ? "24-hour" : "12-hour";
  }

  if (currentMode === targetMode) return time;

  if (currentMode === "24-hour") {
    const parts = time.split(":");
    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];

    const seconds = showSeconds && parts[2] ? `:${parts[2]}` : "";

    const dayPeriod = hours >= 12 ? "PM" : "AM";

    hours = hours % 12;
    if (hours === 0) hours = 12;

    const formattedHours = String(hours).padStart(2, "0");

    return `${formattedHours}:${minutes}${seconds} ${dayPeriod}`;
  }

  if (currentMode === "12-hour") {
    const isPM = time.includes("PM");
    const cleanTime = time.replace(/ (AM|PM)/i, "");
    const parts = cleanTime.split(":");

    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    const seconds = showSeconds && parts[2] ? `:${parts[2]}` : "";

    if (isPM && hours !== 12) hours += 12;
    if (!isPM && hours === 12) hours = 0;

    const formattedHours = String(hours).padStart(2, "0");

    return `${formattedHours}:${minutes}${seconds}`;
  }

  return "";
};

export const is12HourTime = (time: string) => {
  return /[AM|PM]/i.test(time);
};

export const hoursToMinutes = (timeString: string) => {
  const is12hour = is12HourTime(timeString);
  timeString = is12hour ? changeTimeMode(timeString, "24-hour") : timeString;
  const [hours, minutes] = timeString.split(":").map(Number);
  return hours * 60 + minutes;
};

export const minutesToHours = (
  minutes: number,
  convertToMode: TimeDisplayMode = "12-hour",
): string => {
  const normalizedMinutes = ((minutes % 1440) + 1440) % 1440;
  const mins = (normalizedMinutes % 60).toString().padStart(2, "0");

  if (convertToMode === "24-hour") {
    const hours24 = Math.floor(normalizedMinutes / 60)
      .toString()
      .padStart(2, "0");
    return `${hours24}:${mins}`;
  }

  const period = normalizedMinutes >= 720 ? "PM" : "AM";
  const rawHours12 = Math.floor((normalizedMinutes % 720) / 60);
  const hours12 = (rawHours12 === 0 ? 12 : rawHours12)
    .toString()
    .padStart(2, "0");

  return `${hours12}:${mins} ${period}`;
};

export const dateToFormattedTimeString = (
  date: Date,
  hideSeconds: boolean = false,
  is24Hour: boolean = false,
) => {
  if (!(date instanceof Date) || isNaN(date.getTime())) return "";

  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();

  const pad = (num: number) => String(num).padStart(2, "0");
  const secondsStr = hideSeconds ? "" : `:${pad(seconds)}`;

  if (is24Hour) {
    return `${pad(hours)}:${pad(minutes)}${secondsStr}`;
  }

  const ampm = hours >= 12 ? "PM" : "AM";
  let displayHours = hours % 12;
  if (displayHours === 0) displayHours = 12;

  return `${pad(displayHours)}:${pad(minutes)}${secondsStr} ${ampm}`;
};

export const timeStringToDateObject = (
  time: string,
  date: Date,
  setDate: React.Dispatch<React.SetStateAction<Date>>,
) => {
  const hours = Number(
    time.slice(0, 2) + (time[time.length - 1] === "A") ? 0 : 12,
  );
  const minutes = Number(time.slice(3, 5));
  const seconds = time.length > 7 ? Number(time.slice(6, 8)) : undefined;
  const dateString = date.toString();

  setDate(
    new Date(
      new Date(dateString).setHours(hours, minutes, seconds ? seconds : 0),
    ),
  );
};

export const calculateAgeByDOB = (dob: string) => {
  const today = new Date();
  const birthDate = new Date(dob);

  let age: number = today.getFullYear() - birthDate.getFullYear();
  let monthDifference: number = today.getMonth() - birthDate.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }
  return age;
};
