import { Box, Stack, Typography } from "@mui/material";
import { brand, text } from "../../theme/tokens";

/**
 * Shared page title row: the page title at 32/700, an optional one-line
 * subtitle and an optional action slot on the right.
 */
function PageHeader({ title, subtitle, action, eyebrow, sx = {} }) {
  return (
    <Stack
      spacing={2}
      sx={{
        flexDirection: { xs: "column", sm: "row" },
        justifyContent: "space-between",
        alignItems: { xs: "flex-start", sm: "center" },
        mb: 3,
        gap: 2,
        ...sx,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        {eyebrow ? (
          <Typography
            sx={{
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: text.secondary,
              mb: 0.75,
            }}
          >
            {eyebrow}
          </Typography>
        ) : null}

        <Typography
          component="h1"
          sx={{
            fontSize: { xs: 26, md: 32 },
            fontWeight: 700,
            lineHeight: 1.2,
            letterSpacing: "-0.01em",
            color: brand.navy,
          }}
        >
          {title}
        </Typography>

        {subtitle ? (
          <Typography
            sx={{ mt: 0.75, fontSize: 14, color: text.secondary, lineHeight: 1.5 }}
          >
            {subtitle}
          </Typography>
        ) : null}
      </Box>

      {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
    </Stack>
  );
}

export default PageHeader;
