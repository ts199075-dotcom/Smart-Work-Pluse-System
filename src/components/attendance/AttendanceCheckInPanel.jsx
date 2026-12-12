import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Box,
  Button,
  CircularProgress,
  Snackbar,
  Alert,
  Stack,
  Typography,
} from "@mui/material";

import { LoginRounded, LogoutRounded } from "@mui/icons-material";

import SectionCard from "../common/SectionCard";
import StatusPill from "../common/StatusPill";
import { brand, text } from "../../theme/tokens";

import {
  checkIn,
  checkOut,
  getMyAttendance,
} from "../../services/attendanceService";
import {
  findTodayRecord,
  formatTime,
  getValue,
  normalizeAttendanceRecord,
  toAttendanceList,
} from "../../utils/attendance";

// One check-in / check-out panel for every role. The endpoints behind it
// (POST AttendanceRecordAndCard/Checkin and /CheckOut) accept any signed-in
// user, so the same panel serves the member, the team leader, HR, Finance and
// Admin.
//
// Pass `records` when the page already loaded its own attendance list; the
// panel then reads today's row from it and asks the page to reload through
// `onChanged` after an action. Leave `records` out and the panel loads its own.
export default function AttendanceCheckInPanel({
  records = null,
  loading: hostLoading = false,
  onChanged = null,
  title = "Today's Attendance",
  subtitle = "Manage your daily check-in and check-out.",
}) {
  const controlled = Array.isArray(records);

  const [ownRecords, setOwnRecords] = useState([]);
  const [ownLoading, setOwnLoading] = useState(!controlled);
  const [ownError, setOwnError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const source = controlled ? records : ownRecords;
  const loading = controlled ? hostLoading : ownLoading;

  const showNotification = (message, severity = "success") => {
    setNotification({ open: true, message, severity });
  };

  const loadOwnRecords = useCallback(async () => {
    setOwnLoading(true);

    try {
      const response = await getMyAttendance();
      const list = toAttendanceList(response);

      if (!list) {
        throw new Error("Invalid attendance response from server.");
      }

      setOwnRecords(list.map(normalizeAttendanceRecord));
      setOwnError("");

      return true;
    } catch (error) {
      setOwnError(error.message || "Failed to load your attendance.");
      return false;
    } finally {
      setOwnLoading(false);
    }
  }, []);

  useEffect(() => {
    if (controlled) return undefined;

    const timer = setTimeout(() => {
      loadOwnRecords();
    }, 0);

    return () => clearTimeout(timer);
  }, [controlled, loadOwnRecords]);

  const todayRecord = useMemo(() => findTodayRecord(source), [source]);

  const hasCheckedIn = Boolean(todayRecord?.checkInTime);
  const hasCheckedOut = Boolean(todayRecord?.checkOutTime);

  const refresh = useCallback(async () => {
    if (onChanged) {
      await onChanged();
      return;
    }

    if (!controlled) {
      await loadOwnRecords();
    }
  }, [controlled, loadOwnRecords, onChanged]);

  const handleAction = async (action) => {
    try {
      setActionLoading(true);

      const response =
        action === "checkIn" ? await checkIn() : await checkOut();

      const success = getValue(response, "success", "Success");

      if (success === false) {
        throw new Error(
          getValue(response, "message", "Message") ||
            "Attendance operation failed."
        );
      }

      const message =
        getValue(response, "message", "Message") ||
        (action === "checkIn"
          ? "Check In completed successfully."
          : "Check Out completed successfully.");

      const warning = getValue(response, "warningMessage", "WarningMessage");

      await refresh();

      showNotification(warning || message, warning ? "warning" : "success");
    } catch (error) {
      showNotification(error.message || "Something went wrong.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const statusLabel = hasCheckedOut
    ? "Day completed"
    : hasCheckedIn
      ? "Checked in"
      : "Not checked in";

  return (
    <SectionCard
      title={title}
      subtitle={subtitle}
      sx={{ mb: 3 }}
      action={<StatusPill status={statusLabel} />}
    >
      {ownError && (
        <Alert
          severity="error"
          sx={{ mb: 2.5 }}
          action={
            <Button color="inherit" size="small" onClick={loadOwnRecords}>
              Retry
            </Button>
          }
        >
          {ownError}
        </Alert>
      )}

      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={3}
        sx={{
          alignItems: { xs: "flex-start", md: "center" },
          justifyContent: "space-between",
          gap: 3,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: text.secondary,
            }}
          >
            Check-in time
          </Typography>

          <Typography
            component="p"
            sx={{
              mt: 0.5,
              fontSize: 32,
              fontWeight: 700,
              lineHeight: 1.15,
              color: brand.navy,
            }}
          >
            {formatTime(todayRecord?.checkInTime)}
          </Typography>

          <Typography sx={{ mt: 0.75, fontSize: 13, color: text.secondary }}>
            {hasCheckedIn
              ? `Checked in today · Check-out ${
                  hasCheckedOut ? "recorded" : "available now"
                }`
              : "You have not checked in today."}
          </Typography>
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          <Button
            variant={hasCheckedIn ? "outlined" : "contained"}
            size="large"
            startIcon={<LoginRounded />}
            disabled={loading || actionLoading || hasCheckedIn}
            onClick={() => handleAction("checkIn")}
            sx={{ minWidth: 140 }}
          >
            {actionLoading ? (
              <CircularProgress size={20} color="inherit" />
            ) : hasCheckedIn ? (
              "Checked in"
            ) : (
              "Check in"
            )}
          </Button>

          <Button
            variant={hasCheckedIn ? "contained" : "outlined"}
            size="large"
            startIcon={<LogoutRounded />}
            disabled={loading || actionLoading || !hasCheckedIn || hasCheckedOut}
            onClick={() => handleAction("checkOut")}
            sx={{ minWidth: 140 }}
          >
            {actionLoading ? (
              <CircularProgress size={20} color="inherit" />
            ) : hasCheckedOut ? (
              "Checked out"
            ) : (
              "Check out"
            )}
          </Button>
        </Stack>
      </Stack>

      <Box
        sx={{
          mt: 3,
          pt: 2.5,
          borderTop: `1px solid ${text.border}`,
          display: "flex",
          flexWrap: "wrap",
          gap: 2.5,
        }}
      >
        {[
          { label: "Check-in", value: formatTime(todayRecord?.checkInTime) },
          { label: "Check-out", value: formatTime(todayRecord?.checkOutTime) },
          {
            label: "Card rule",
            value: "Before 8:00 Green · 8:00–9:00 Blue · after 9:00 Black",
          },
        ].map((item) => (
          <Box key={item.label} sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: text.secondary,
              }}
            >
              {item.label}
            </Typography>

            <Typography sx={{ fontSize: 13, fontWeight: 600, mt: 0.25 }}>
              {item.value}
            </Typography>
          </Box>
        ))}
      </Box>

      <Snackbar
        open={notification.open}
        autoHideDuration={5000}
        onClose={() =>
          setNotification((previous) => ({ ...previous, open: false }))
        }
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity={notification.severity}
          variant="filled"
          onClose={() =>
            setNotification((previous) => ({ ...previous, open: false }))
          }
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </SectionCard>
  );
}
