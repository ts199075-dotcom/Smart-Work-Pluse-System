import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Snackbar,
  Alert,
  Stack,
  Typography,
} from "@mui/material";

import { LoginRounded, LogoutRounded } from "@mui/icons-material";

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
      const list = getValue(response, "data", "Data");

      if (!Array.isArray(list)) {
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

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, md: 3 },
        mb: 3,
        border: "1px solid",
        borderColor: "divider",
        borderRadius: "14px",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, mb: 3 }}
        spacing={2}
      >
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>

          <Typography color="text.secondary" sx={{ fontSize: 13, mt: 0.5 }}>
            {subtitle}
          </Typography>
        </Box>

        <Chip
          label={
            hasCheckedOut
              ? "Day Completed"
              : hasCheckedIn
                ? "Checked In"
                : "Not Checked In"
          }
          color={hasCheckedOut ? "success" : hasCheckedIn ? "info" : "default"}
          variant="outlined"
        />
      </Stack>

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

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
          },
          gap: 2,
        }}
      >
        <Box sx={{ p: 2.5, borderRadius: 2, bgcolor: "#F0FDF4" }}>
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
            <LoginRounded sx={{ color: "#16A34A", fontSize: 28 }} />

            <Box>
              <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                Check In Time
              </Typography>

              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {formatTime(todayRecord?.checkInTime)}
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Box sx={{ p: 2.5, borderRadius: 2, bgcolor: "#EFF6FF" }}>
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
            <LogoutRounded sx={{ color: "#2563EB", fontSize: 28 }} />

            <Box>
              <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                Check Out Time
              </Typography>

              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                {formatTime(todayRecord?.checkOutTime)}
              </Typography>
            </Box>
          </Stack>
        </Box>
      </Box>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mt: 3 }}>
        <Button
          fullWidth
          variant="contained"
          color="success"
          size="large"
          startIcon={<LoginRounded />}
          disabled={loading || actionLoading || hasCheckedIn}
          onClick={() => handleAction("checkIn")}
          sx={{
            py: 1.4,
            borderRadius: 2,
            fontWeight: 700,
            textTransform: "none",
          }}
        >
          {actionLoading ? (
            <CircularProgress size={22} color="inherit" />
          ) : hasCheckedIn ? (
            "Already Checked In"
          ) : (
            "Check In"
          )}
        </Button>

        <Button
          fullWidth
          variant="contained"
          color="primary"
          size="large"
          startIcon={<LogoutRounded />}
          disabled={loading || actionLoading || !hasCheckedIn || hasCheckedOut}
          onClick={() => handleAction("checkOut")}
          sx={{
            py: 1.4,
            borderRadius: 2,
            fontWeight: 700,
            textTransform: "none",
          }}
        >
          {actionLoading ? (
            <CircularProgress size={22} color="inherit" />
          ) : hasCheckedOut ? (
            "Already Checked Out"
          ) : (
            "Check Out"
          )}
        </Button>
      </Stack>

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
    </Paper>
  );
}
