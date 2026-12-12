import { Box, Stack, Typography } from "@mui/material";
import { attendanceCard, radius, surface } from "../../theme/tokens";

const normalizeColor = (color) => {
  if (typeof color === "number" || /^\d+$/.test(String(color ?? ""))) {
    return (
      {
        1: "Green",
        2: "Blue",
        3: "Black",
        4: "Yellow",
      }[Number(color)] || "Green"
    );
  }

  const key = String(color || "Green").trim().toLowerCase();

  return key.charAt(0).toUpperCase() + key.slice(1);
};

export const getAttendanceCardStyle = (color) =>
  attendanceCard[normalizeColor(color)] || attendanceCard.Green;

/**
 * One attendance card drawn as a real coloured card: the colour, the card
 * name and its number, with the rule that gave it always written next to it.
 */
export function AttendanceCardTile({
  color = "Green",
  count,
  caption,
  size = "md",
  selected = false,
  onClick,
  sx = {},
}) {
  const style = getAttendanceCardStyle(color);
  const isLarge = size === "lg";
  const isSmall = size === "sm";

  return (
    <Box
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onClick(event);
              }
            }
          : undefined
      }
      sx={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: isSmall ? 0.25 : 0.75,
        minWidth: 0,
        px: isSmall ? 1.25 : 1.75,
        py: isSmall ? 1 : 1.5,
        borderRadius: radius.card,
        border: `1px solid ${selected ? style.solid : style.border}`,
        backgroundColor: style.bg,
        color: style.fg,
        cursor: onClick ? "pointer" : "default",
        transition: "transform 0.15s ease, box-shadow 0.15s ease",
        ...(selected ? { boxShadow: `0 0 0 2px ${style.solid}33` } : {}),
        ...(onClick
          ? {
              "&:hover": { transform: "translateY(-1px)" },
              "&:focus-visible": { outline: `2px solid ${style.solid}` },
            }
          : {}),
        ...sx,
      }}
    >
      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
        <Box
          sx={{
            width: isSmall ? 8 : 10,
            height: isSmall ? 8 : 10,
            borderRadius: "50%",
            backgroundColor: style.fg,
            flexShrink: 0,
          }}
        />

        <Typography
          sx={{
            fontSize: isSmall ? 11 : 12,
            fontWeight: 700,
            letterSpacing: "0.02em",
            color: style.fg,
            whiteSpace: "nowrap",
          }}
        >
          {style.label} card
        </Typography>
      </Stack>

      {count !== undefined && count !== null ? (
        <Typography
          component="p"
          sx={{
            fontSize: isLarge ? 30 : isSmall ? 18 : 24,
            fontWeight: 700,
            lineHeight: 1.1,
            color: style.fg,
          }}
        >
          {count}
        </Typography>
      ) : null}

      {caption ? (
        <Typography
          sx={{
            fontSize: isSmall ? 10 : 11,
            lineHeight: 1.35,
            color: style.fg,
            opacity: 0.85,
          }}
        >
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}

/**
 * The month's card balance as a row of coloured tiles, each carrying its
 * colour name and number.
 */
export function AttendanceCardTiles({ items = [], size = "md", sx = {} }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          sm: `repeat(${Math.min(items.length || 1, 4)}, minmax(0, 1fr))`,
        },
        gap: 1.5,
        ...sx,
      }}
    >
      {items.map((item) => (
        <AttendanceCardTile
          key={`${item.color}-${item.label ?? ""}`}
          color={item.color}
          count={item.count}
          caption={item.caption}
          size={size}
          selected={item.selected}
          onClick={item.onClick}
        />
      ))}
    </Box>
  );
}

/**
 * A single issued card, drawn as a small card rather than a text row.
 */
export function IssuedCardTile({ color, status, source, issuedAt, onClick, sx = {} }) {
  const style = getAttendanceCardStyle(color);

  return (
    <Box
      onClick={onClick}
      sx={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        minHeight: 84,
        px: 1.75,
        py: 1.5,
        borderRadius: radius.card,
        border: `1px solid ${style.border}`,
        backgroundColor: style.bg,
        color: style.fg,
        minWidth: 0,
        ...sx,
      }}
    >
      <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
        <Box
          sx={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            backgroundColor: style.fg,
            flexShrink: 0,
          }}
        />

        <Typography sx={{ fontSize: 13, fontWeight: 700, color: style.fg }}>
          {style.label} card
        </Typography>
      </Stack>

      <Typography sx={{ fontSize: 12, color: style.fg, opacity: 0.9 }}>
        {[source, issuedAt].filter(Boolean).join(" · ")}
      </Typography>

      {status ? (
        <Typography sx={{ fontSize: 12, fontWeight: 600, color: style.fg }}>
          {status}
        </Typography>
      ) : null}
    </Box>
  );
}

/**
 * Small colour key used under a calendar: the same tiles, in a compact size.
 */
export function AttendanceCardLegend({ items = [], sx = {} }) {
  return (
    <Stack
      direction="row"
      sx={{ flexWrap: "wrap", gap: 1, ...sx }}
      useFlexGap
    >
      {items.map((item) => {
        const style = getAttendanceCardStyle(item.color);

        return (
          <Stack
            key={item.color}
            direction="row"
            spacing={0.6}
            sx={{
              alignItems: "center",
              px: 1,
              py: 0.4,
              borderRadius: radius.small,
              border: `1px solid ${surface.border}`,
              backgroundColor: surface.card,
            }}
          >
            <Box
              sx={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: style.fg,
              }}
            />

            <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
              {item.label ?? style.label}
            </Typography>
          </Stack>
        );
      })}
    </Stack>
  );
}

export default AttendanceCardTile;
