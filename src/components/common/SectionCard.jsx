import { Box, Paper, Stack, Typography } from "@mui/material";
import { brand, surface, text } from "../../theme/tokens";

/**
 * A white surface with a card title, an optional action on the right and the
 * content underneath. Every panel on a page uses this so padding, radius and
 * title weight stay the same from screen to screen.
 */
function SectionCard({
  title,
  subtitle,
  action,
  icon,
  children,
  contentSx = {},
  sx = {},
  dense = false,
}) {
  const hasHeader = Boolean(title || subtitle || action);

  return (
    <Paper
      elevation={0}
      sx={{
        border: `1px solid ${surface.border}`,
        borderRadius: "14px",
        backgroundColor: surface.card,
        p: dense ? "20px" : "24px",
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        ...sx,
      }}
    >
      {hasHeader ? (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{
            alignItems: { xs: "flex-start", sm: "center" },
            justifyContent: "space-between",
            mb: 2,
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
            {icon ? (
              <Box sx={{ display: "flex", color: text.secondary }}>{icon}</Box>
            ) : null}

            <Box sx={{ minWidth: 0 }}>
              {title ? (
                <Typography
                  component="h2"
                  sx={{
                    fontSize: 16,
                    fontWeight: 600,
                    color: brand.navy,
                    lineHeight: 1.4,
                  }}
                >
                  {title}
                </Typography>
              ) : null}

              {subtitle ? (
                <Typography
                  sx={{ fontSize: 13, color: text.secondary, mt: 0.25 }}
                >
                  {subtitle}
                </Typography>
              ) : null}
            </Box>
          </Stack>

          {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
        </Stack>
      ) : null}

      <Box sx={{ minWidth: 0, ...contentSx }}>{children}</Box>
    </Paper>
  );
}

export default SectionCard;
