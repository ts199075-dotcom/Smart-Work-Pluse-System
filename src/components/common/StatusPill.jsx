import { Chip } from "@mui/material";
import { toneColorsFor } from "../../utils/statusTone";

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
  const colors = toneColorsFor(status ?? label);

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
