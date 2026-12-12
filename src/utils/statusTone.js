import { tone } from "../theme/tokens";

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
    "in progress", "in review", "submitted", "selected", "blue", "blue card",
    "scheduled", "under review",
  ]],
  ["neutral", [
    "draft", "to do", "not started", "inactive", "off", "none", "unknown",
    "not reported", "closed", "holiday",
  ]],
];

export const toneFor = (status) => {
  const key = String(status || "").trim().toLowerCase();

  if (!key) return "neutral";

  const match = TONES.find(([, values]) => values.includes(key));

  return match ? match[0] : "neutral";
};

export const toneColorsFor = (status) => tone[toneFor(status)] || tone.neutral;
