import { attendanceCard } from "../theme/tokens";

const normalizeColor = (color) => {
  if (typeof color === "number" || /^\d+$/.test(String(color ?? ""))) {
    return (
      { 1: "Green", 2: "Blue", 3: "Black", 4: "Yellow" }[Number(color)] ||
      "Green"
    );
  }

  const key = String(color || "Green").trim().toLowerCase();

  return key.charAt(0).toUpperCase() + key.slice(1);
};

export const getAttendanceCardStyle = (color) =>
  attendanceCard[normalizeColor(color)] || attendanceCard.Green;

export default getAttendanceCardStyle;
