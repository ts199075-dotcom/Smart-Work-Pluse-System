import { Box, LinearProgress, Paper, Stack, Typography } from "@mui/material";
import { brand, surface, text, tone as toneTokens } from "../../theme/tokens";

/**
 * Shared KPI tile used across Admin, HR, Member, Team Leader and Finance.
 * Aliases kept so existing call sites migrate with no changes:
 * - subtitle | description
 * - bgColor | bg | background
 *
 * The tile shows a small label, the number, an optional caption and an
 * optional progress bar, which is how the design system draws a metric.
 */
function StatCard({
  title,
  value,
  subtitle,
  description,
  icon,
  color = brand.blue,
  bgColor,
  bg,
  background,
  progress,
  progressColor,
  tone,
  iconPosition = "end",
  hover = false,
  sx = {},
}) {
  const resolvedSubtitle = subtitle ?? description ?? "";
  const resolvedBg = bgColor || bg || background || brand.blueTint;
  const isStart = iconPosition === "start";
  const toneColors = toneTokens[tone] || null;

  const iconNode = icon ? (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: isStart ? 36 : 30,
        height: isStart ? 36 : 30,
        borderRadius: "10px",
        backgroundColor: resolvedBg,
        color: toneColors?.fg || color,
        flexShrink: 0,
        "& svg": { fontSize: isStart ? 20 : 17 },
      }}
    >
      {icon}
    </Box>
  ) : null;

  const hasProgress = progress !== undefined && progress !== null;

  return (
    <Paper
      elevation={0}
      sx={{
        p: "20px",
        borderRadius: "14px",
        border: `1px solid ${surface.border}`,
        backgroundColor: surface.card,
        height: "100%",
        minWidth: 0,
        transition: hover ? "border-color 0.2s ease" : undefined,
        ...(hover
          ? { "&:hover": { borderColor: surface.borderControl } }
          : {}),
        ...sx,
      }}
    >
      <Stack
        direction="row"
        sx={{
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 1.5,
          height: "100%",
        }}
      >
        {isStart && iconNode}

        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            sx={{
              fontSize: 13,
              fontWeight: 500,
              color: text.secondary,
              lineHeight: 1.4,
            }}
          >
            {title}
          </Typography>

          {/* The KPI value is not a heading: the page title is. */}
          <Typography
            component="p"
            sx={{
              mt: 0.75,
              fontSize: 24,
              fontWeight: 700,
              lineHeight: 1.2,
              color: brand.navy,
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {value}
          </Typography>

          {hasProgress ? (
            <LinearProgress
              variant="determinate"
              value={Math.max(0, Math.min(100, Number(progress) || 0))}
              sx={{
                mt: 1.25,
                mb: 0.25,
                "& .MuiLinearProgress-bar": {
                  backgroundColor: progressColor || brand.blue,
                },
              }}
            />
          ) : null}

          {resolvedSubtitle ? (
            <Typography
              sx={{
                mt: hasProgress ? 0.75 : 1,
                fontSize: 13,
                color: text.secondary,
                lineHeight: 1.4,
              }}
            >
              {resolvedSubtitle}
            </Typography>
          ) : null}
        </Box>

        {!isStart && iconNode}
      </Stack>
    </Paper>
  );
}

export default StatCard;
