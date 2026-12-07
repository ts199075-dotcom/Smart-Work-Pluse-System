import { Box, Stack, Typography } from "@mui/material";

/**
 * Shared page title row: title, optional subtitle, optional action slot.
 */
function PageHeader({ title, subtitle, action, sx = {} }) {
  return (
    <Stack
      spacing={2}
      sx={{
        flexDirection: { xs: "column", sm: "row" },
        justifyContent: "space-between",
        alignItems: { xs: "flex-start", sm: "center" },
        mb: 3,
        ...sx,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="h4"
          color="#17365D"
          sx={{ fontSize: { xs: 24, md: 30 }, fontWeight: 800}}
        >
          {title}
        </Typography>

        {subtitle ? (
          <Typography
            color="text.secondary"
            sx={{ mt: 0.7 , fontSize: 14}}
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
