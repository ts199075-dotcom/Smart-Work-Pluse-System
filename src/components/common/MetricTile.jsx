import { Box, Typography } from "@mui/material";
import { brand, surface, text, tone } from "../../theme/tokens";

/**
 * A quiet inner tile for one number: the label in small caps, the value below.
 * Used inside a card when a screen shows a few figures side by side without
 * giving each one a card of its own.
 */
export function MetricTile({ label, value, hint, tone: toneKey, sx = {} }) {
  const colors = tone[toneKey] || null;

  return (
    <Box
      sx={{
        backgroundColor: surface.sunken,
        border: `1px solid ${surface.borderSoft}`,
        borderRadius: "10px",
        px: 1.75,
        py: 1.25,
        minWidth: 0,
        ...sx,
      }}
    >
      <Typography
        sx={{
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          color: text.secondary,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {label}
      </Typography>

      <Typography
        component="p"
        sx={{
          mt: 0.5,
          fontSize: 20,
          fontWeight: 700,
          lineHeight: 1.2,
          color: colors?.fg || brand.navy,
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {value}
      </Typography>

      {hint ? (
        <Typography sx={{ mt: 0.25, fontSize: 12, color: text.secondary }}>
          {hint}
        </Typography>
      ) : null}
    </Box>
  );
}

export function MetricTileRow({ items = [], columns = 4, sx = {} }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          md: `repeat(${columns}, minmax(0, 1fr))`,
        },
        gap: 1.5,
        ...sx,
      }}
    >
      {items.map((item) => (
        <MetricTile key={item.label} {...item} />
      ))}
    </Box>
  );
}

export default MetricTile;
