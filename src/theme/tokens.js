// Design tokens for the Smart WorkSpace interface.
// Every screen reads its colours, radii and spacing from here so the product
// keeps one look: navy navigation, a single blue accent, white cards on a light
// canvas, and status colours used only for meaning.

export const brand = {
  navy: "#17365D",
  navyDark: "#102945",
  navyLight: "#244B78",
  blue: "#2563EB",
  blueDark: "#1D4ED8",
  blueTint: "#EFF6FF",
};

export const surface = {
  canvas: "#F5F7FB",
  card: "#FFFFFF",
  sunken: "#F8FAFC",
  muted: "#F1F5F9",
  border: "#E2E8F0",
  borderSoft: "#EDF1F7",
  borderControl: "#D9E1EC",
};

export const text = {
  primary: "#172B4D",
  secondary: "#64748B",
  muted: "#94A3B8",
  onNavy: "#FFFFFF",
  onNavyMuted: "rgba(255,255,255,0.66)",
};

// Status colours are reserved for meaning: a tinted background with a darker
// text colour, never a tint used as decoration.
export const tone = {
  success: { fg: "#15803D", bg: "#DCFCE7", solid: "#16A34A" },
  warning: { fg: "#B45309", bg: "#FEF3C7", solid: "#F59E0B" },
  error: { fg: "#B91C1C", bg: "#FEE2E2", solid: "#DC2626" },
  info: { fg: "#1D4ED8", bg: "#DBEAFE", solid: "#2563EB" },
  neutral: { fg: "#475569", bg: "#F1F5F9", solid: "#94A3B8" },
};

// Attendance cards: a card colour always travels with its text label, so the
// meaning never depends on colour alone.
export const attendanceCard = {
  Green: {
    label: "Green",
    fg: "#15803D",
    bg: "#DCFCE7",
    border: "#BBF7D0",
    solid: "#16A34A",
    meaning: "Arrival before 8:00 AM",
  },
  Blue: {
    label: "Blue",
    fg: "#1D4ED8",
    bg: "#DBEAFE",
    border: "#BFDBFE",
    solid: "#2563EB",
    meaning: "Arrival 8:00 to 9:00 AM, offset 1:1 by Green",
  },
  Black: {
    label: "Black",
    fg: "#FFFFFF",
    bg: "#111827",
    border: "#111827",
    solid: "#111827",
    meaning: "Arrival after 9:00 AM, never cancelled",
  },
  Yellow: {
    label: "Yellow",
    fg: "#B45309",
    bg: "#FEF3C7",
    border: "#FDE68A",
    solid: "#F59E0B",
    meaning: "Recorded by HR",
  },
};

export const radius = {
  card: "14px",
  control: "10px",
  small: "8px",
  pill: 999,
};

export const layout = {
  pagePadding: 4, // theme spacing units -> 32px
  cardPadding: "24px",
  gridGap: "24px",
  sidebar: 248,
  topbar: 76,
};

export default { brand, surface, text, tone, attendanceCard, radius, layout };
