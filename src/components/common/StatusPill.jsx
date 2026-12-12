import { Chip } from "@mui/material";
import { tone } from "../../theme/tokens";

// Status text keeps one meaning across the product: green means approved,
// paid or on track, amber means pending, red means rejected or overdue, blue
// means in progress. Anything else stays neutral.
const TONES = [
  ["success", [
    "approved", "paid", "completed", "complete", "done", "active", "present",
    "on track", "reviewed", "settled", "available", "claimed", "resolved",
    "checked in", "green", "green card", "success", "included",
  ]],
  ["warning", [
    "pending", "needs review", "unpaid", "due soon", "late", "partly used",
    "waiting", "partial", "black", "black card", "at threshold",
  ]],
  ["error", [
    "rejected", "overdue", "absent", "failed", "very late", "at risk",
    "blocked", "unpaid absence", "cancelled", "canceled", "over balance",
  ]],
  ["info", [
    "in progress", "in review", "submitted", "selected", "in progress",
    "blue", "blue card", "scheduled", "under review",
  ]],
  ["neutral", [
    "draft", "to do", "not started", "inactive", "off", "none", "unknown",
    "not reported", "closed", "holiday",
  ]],
];

const toneFor = (status) => {
  const key = String(status || "").trim().toLowerCase();

  if (!key) return "neutral";

  const match = TONES.find(([, values]) => values.includes(key));

  return match ? match[0] : "neutral";
};

/**
 * A status badge: tinted background with the matching darker text colour, and
 * always the words themselves so the meaning never depends on colour alone.
 */
export default function StatusPill({
  status,
  label,
  size = "small",
  variant = "tint",
  sx = {},
}) {
  const value = label ?? status ?? "";
  const toneKey = toneFor(status ?? label);
  const colors = tone[toneKey];

  if (variant === "outline") {
    return (
      <Chip
        label={value}
        size={size}
        variant="outlined"
        sx={{
          color: colors.fg,
          borderColor: colors.bg,
          backgroundColor: "transparent",
          fontWeight: 600,
          ...sx,
        }}
      />
    );
  }

  return (
    <Chip
      label={value}
      size={size}
      sx={{
        color: colors.fg,
        backgroundColor: colors.bg,
        fontWeight: 600,
        ...sx,
      }}
    />
  );
}

export { toneFor };
