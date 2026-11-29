export const getColorByString = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = "#";
  for (let i = 0; i < 3; i++) {
    const value = (hash >> (i * 8)) & 0xff;
    color += "00" + value.toString(16);
  }
  return color;
};

const TermMap: Record<number, string> = {
  1: "1st (First)",
  2: "2nd (Second)",
  3: "3rd (Third)",
  4: "4th (Fourth)",
  5: "5th (Fifth)",
  6: "6th (Sixth)",
  7: "7th (Seventh)",
  8: "8th (Eighth)",
  9: "9th (Ninth)",
  10: "10th (Tenth)",
};

export const termToFormattedString = (item?: number | string) => {
  if (item) return TermMap[typeof item === "string" ? Number(item) : item];
  return "Invalid";
};

export const pad = (item: number) => {
  return item.toString().padStart(2, "0");
};

export const removeSpaces = (text: string) => {
  return text.replace(/\s+/g, "");
};

export function addSpacesAfterUppercase(text: string): string;
export function addSpacesAfterUppercase(text: string[]): string[];

export function addSpacesAfterUppercase(
  text: string | string[],
): string | string[] {
  if (Array.isArray(text)) {
    return text.map((item) => addSpacesAfterUppercase(item));
  }

  return text.replace(/([A-Z])/g, " $1").trim();
}

export const capitalizeFirstLettter = (text: string) =>
  `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

export const toIsoString = (
  val: number | Date | null | undefined,
): string | null => {
  if (!val) return null;
  if (typeof val === "number") return new Date(val).toISOString();
  if (val instanceof Date) return val.toISOString();
  return null;
};

export const formatElectiveTitle = (text?: string): string => {
  if (!text) return "Elective";

  const match = text.match(/(electives?.*)$/i);
  const cleanSlug = match ? match[1] : text;

  const parts = cleanSlug
    .trim()
    .split("_")
    .filter(Boolean)
    .map(
      (word) => `${word.charAt(0).toUpperCase()}${word.slice(1).toLowerCase()}`,
    );

  // Turn ["Electives", "4", "5"] into "Electives 4 & 5"
  if (parts[0] === "Electives" && parts.length > 2) {
    return `${parts[0]} ${parts.slice(1).join(" & ")}`;
  }

  return parts.join(" ");
};
