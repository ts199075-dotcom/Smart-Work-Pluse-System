import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Box,
  Typography,
  Paper,
  Chip,
  Select,
  MenuItem,
  FormControl,
  Divider,
  Button,
  Stack,
  Alert,
  CircularProgress,
  Snackbar,
} from "@mui/material";

import {
  CalendarMonthRounded,
  AccessTimeRounded,
  CheckCircleRounded,
  WarningRounded,
  CancelRounded,
  ScheduleRounded,
  LoginRounded,
  LogoutRounded,
} from "@mui/icons-material";

import {
  getMyAttendance,
  checkIn,
  checkOut,
} from "../../../services/attendanceService";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const attendanceStatus = {
  1: "Present",
  2: "Absent",
  3: "Late",
  4: "Very Late",
  5: "On Leave",
  6: "Unpaid Absence",
};

const statusStyles = {
  Present: { background: "#DCFCE7", color: "#15803D" },
  Late: { background: "#FEF3C7", color: "#B45309" },
  "Very Late": { background: "#FFEDD5", color: "#C2410C" },
  Absent: { background: "#FEE2E2", color: "#B91C1C" },
  "On Leave": { background: "#DBEAFE", color: "#1D4ED8" },
  "Unpaid Absence": { background: "#F3E8FF", color: "#7E22CE" },
  Recorded: { background: "#F1F5F9", color: "#475569" },
};

const getValue = (object, ...keys) => {
  for (const key of keys) {
    if (object?.[key] !== undefined && object?.[key] !== null) {
      return object[key];
    }
  }

  return null;
};

const parseRecordDate = (dateValue) => {
  if (!dateValue) return null;

  const datePart = String(dateValue).split("T")[0];
  const [year, month, day] = datePart.split("-").map(Number);

  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
};

const formatTime = (dateValue) => {
  if (!dateValue) return "--";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "--";

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getWorkingMinutes = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;

  const start = new Date(checkIn);
  const end = new Date(checkOut);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    return 0;
  }

  return Math.floor((end - start) / 60000);
};

function formatHours(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}m`;
}

const normalizeAttendanceRecord = (record) => {
  const date = getValue(record, "date", "Date");
  const checkInTime = getValue(record, "checkInTime", "CheckInTime");
  const checkOutTime = getValue(record, "checkOutTime", "CheckOutTime");

  const rawStatus = getValue(record, "statusRecord", "StatusRecord");

  const status =
    attendanceStatus[rawStatus] ||
    (typeof rawStatus === "string" ? rawStatus : "Recorded");

  return {
    id: getValue(record, "id", "Id"),
    date,
    checkInTime,
    checkOutTime,
    status,
    isLeaveDay: getValue(record, "isLeaveDay", "IsLeaveDay") ?? false,
    cards: getValue(record, "cards", "Cards") || [],
    workingMinutes: getWorkingMinutes(checkInTime, checkOutTime),
  };
};

function MemberAttendance() {
  const today = new Date();

  const [attendance, setAttendance] = useState([]);

  const [selectedMonth, setSelectedMonth] = useState(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`
  );

  const [selectedDay, setSelectedDay] = useState(today.getDate());

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const [notification, setNotification] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showNotification = (message, severity = "success") => {
    setNotification({ open: true, message, severity });
  };

  // Used after Check In / Check Out
  const loadAttendance = useCallback(async () => {
    try {
      setError("");

      const response = await getMyAttendance();
      const records = getValue(response, "data", "Data");

      if (!Array.isArray(records)) {
        throw new Error("Invalid attendance response from server.");
      }

      setAttendance(records.map(normalizeAttendanceRecord));

      return true;
    } catch (err) {
      setError(err.message || "Failed to load attendance records.");
      return false;
    }
  }, []);

  // Initial API request
  useEffect(() => {
    let ignore = false;

    const fetchAttendance = async () => {
      try {
        const response = await getMyAttendance();
        const records = getValue(response, "data", "Data");

        if (!Array.isArray(records)) {
          throw new Error("Invalid attendance response from server.");
        }

        if (!ignore) {
          setAttendance(records.map(normalizeAttendanceRecord));
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load attendance records.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchAttendance();

    return () => {
      ignore = true;
    };
  }, []);

  const handleAttendanceAction = async (action) => {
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

      await loadAttendance();

      showNotification(warning || message, warning ? "warning" : "success");
    } catch (err) {
      showNotification(err.message || "Something went wrong.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const [year, month] = selectedMonth.split("-").map(Number);
  const monthDate = new Date(year, month - 1, 1);

  const monthLabel = monthDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const daysInMonth = new Date(year, month, 0).getDate();
  const startingOffset = (monthDate.getDay() + 6) % 7;

  const monthlyAttendance = useMemo(() => {
    return attendance.filter((record) => {
      const recordDate = parseRecordDate(record.date);

      if (!recordDate) return false;

      const recordMonth = `${recordDate.getFullYear()}-${String(
        recordDate.getMonth() + 1
      ).padStart(2, "0")}`;

      return recordMonth === selectedMonth;
    });
  }, [attendance, selectedMonth]);

  const attendanceByDay = useMemo(() => {
    return monthlyAttendance.reduce((result, record) => {
      const recordDate = parseRecordDate(record.date);

      if (recordDate) {
        result[recordDate.getDate()] = record;
      }

      return result;
    }, {});
  }, [monthlyAttendance]);

  const summary = useMemo(() => {
    const presentDays = monthlyAttendance.filter(
      (record) => record.status === "Present"
    ).length;

    const lateDays = monthlyAttendance.filter(
      (record) =>
        record.status === "Late" || record.status === "Very Late"
    ).length;

    const absentDays = monthlyAttendance.filter(
      (record) =>
        record.status === "Absent" || record.status === "Unpaid Absence"
    ).length;

    const totalMinutes = monthlyAttendance.reduce(
      (total, record) => total + record.workingMinutes,
      0
    );

    return { presentDays, lateDays, absentDays, totalMinutes };
  }, [monthlyAttendance]);

  const selectedRecord = attendanceByDay[selectedDay];

  const todayKey = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const todayRecord = attendance.find((record) => {
    const recordDate = parseRecordDate(record.date);

    if (!recordDate) return false;

    const recordKey = `${recordDate.getFullYear()}-${String(
      recordDate.getMonth() + 1
    ).padStart(2, "0")}-${String(recordDate.getDate()).padStart(2, "0")}`;

    return recordKey === todayKey;
  });

  const hasCheckedIn = Boolean(todayRecord?.checkInTime);
  const hasCheckedOut = Boolean(todayRecord?.checkOutTime);

  const calendarDays = [
    ...Array(startingOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  while (calendarDays.length % 7 !== 0) {
    calendarDays.push(null);
  }

  const summaryCards = [
    {
      title: "Present Days",
      value: summary.presentDays,
      icon: CheckCircleRounded,
      color: "#16A34A",
      background: "#DCFCE7",
    },
    {
      title: "Late Days",
      value: summary.lateDays,
      icon: WarningRounded,
      color: "#D97706",
      background: "#FEF3C7",
    },
    {
      title: "Absent Days",
      value: summary.absentDays,
      icon: CancelRounded,
      color: "#DC2626",
      background: "#FEE2E2",
    },
    {
      title: "Total Hours",
      value: formatHours(summary.totalMinutes),
      icon: AccessTimeRounded,
      color: "#2563EB",
      background: "#DBEAFE",
    },
  ];

  const selectedStatusStyle =
    statusStyles[selectedRecord?.status] || statusStyles.Recorded;

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Page Header */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={2}
        mb={3}
      >
        <Box>
          <Typography variant="h3" mb={0.5} fontWeight={700}>
            My Attendance
          </Typography>

          <Typography color="text.secondary" fontSize={13}>
            Track your monthly attendance and working hours.
          </Typography>
        </Box>

        <FormControl size="small" sx={{ minWidth: 170 }}>
          <Select
            value={selectedMonth}
            onChange={(event) => {
              setSelectedMonth(event.target.value);
              setSelectedDay(1);
            }}
            startAdornment={
              <CalendarMonthRounded
                sx={{ color: "#64748B", mr: 1, fontSize: 20 }}
              />
            }
            sx={{
              backgroundColor: "#FFFFFF",
              borderRadius: "10px",
              fontSize: 13,
            }}
          >
            {Array.from({ length: 12 }, (_, index) => {
              const date = new Date(today.getFullYear(), index, 1);

              const value = `${date.getFullYear()}-${String(
                date.getMonth() + 1
              ).padStart(2, "0")}`;

              return (
                <MenuItem key={value} value={value}>
                  {date.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" onClick={loadAttendance}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Today's Attendance and Actions */}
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
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
          mb={3}
        >
          <Box>
            <Typography variant="h5" fontWeight={700}>
              Today's Attendance
            </Typography>

            <Typography color="text.secondary" fontSize={13} mt={0.5}>
              Manage your daily check-in and check-out.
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
            color={
              hasCheckedOut ? "success" : hasCheckedIn ? "info" : "default"
            }
            variant="outlined"
          />
        </Stack>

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
          <Box p={2.5} borderRadius={2} bgcolor="#F0FDF4">
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <LoginRounded sx={{ color: "#16A34A", fontSize: 28 }} />

              <Box>
                <Typography color="text.secondary" fontSize={12}>
                  Check In Time
                </Typography>

                <Typography variant="h5" fontWeight={700}>
                  {formatTime(todayRecord?.checkInTime)}
                </Typography>
              </Box>
            </Stack>
          </Box>

          <Box p={2.5} borderRadius={2} bgcolor="#EFF6FF">
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <LogoutRounded sx={{ color: "#2563EB", fontSize: 28 }} />

              <Box>
                <Typography color="text.secondary" fontSize={12}>
                  Check Out Time
                </Typography>

                <Typography variant="h5" fontWeight={700}>
                  {formatTime(todayRecord?.checkOutTime)}
                </Typography>
              </Box>
            </Stack>
          </Box>
        </Box>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} mt={3}>
          <Button
            fullWidth
            variant="contained"
            color="success"
            size="large"
            startIcon={<LoginRounded />}
            disabled={loading || actionLoading || hasCheckedIn}
            onClick={() => handleAttendanceAction("checkIn")}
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
            disabled={
              loading || actionLoading || !hasCheckedIn || hasCheckedOut
            }
            onClick={() => handleAttendanceAction("checkOut")}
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
      </Paper>

      {/* Summary Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            md: "repeat(4, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
        }}
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <Paper
              key={card.title}
              elevation={0}
              sx={{
                p: 2.5,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: "14px",
              }}
            >
              <Box display="flex" alignItems="center" gap={1.5}>
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: "12px",
                    backgroundColor: card.background,
                    color: card.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon />
                </Box>

                <Box minWidth={0}>
                  <Typography fontSize={12} color="text.secondary">
                    {card.title}
                  </Typography>

                  <Typography variant="h4" mt={0.3}>
                    {loading ? "--" : card.value}
                  </Typography>
                </Box>
              </Box>
            </Paper>
          );
        })}
      </Box>

      {/* Calendar and Daily Details */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(0, 1.6fr) minmax(280px, 1fr)",
          },
          gap: 2,
          alignItems: "start",
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 3 },
            border: "1px solid",
            borderColor: "divider",
            borderRadius: "14px",
            minWidth: 0,
          }}
        >
          <Typography variant="h5" mb={3}>
            Monthly Overview
          </Typography>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
              gap: 1,
              mb: 1.5,
            }}
          >
            {weekdays.map((day) => (
              <Typography
                key={day}
                textAlign="center"
                fontSize={12}
                fontWeight={600}
                color="text.secondary"
              >
                {day}
              </Typography>
            ))}
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
              gap: 1,
            }}
          >
            {calendarDays.map((day, index) => {
              const record = day ? attendanceByDay[day] : null;
              const isSelected = day === selectedDay;

              const style = record
                ? statusStyles[record.status] || statusStyles.Recorded
                : null;

              return (
                <Box
                  key={index}
                  onClick={() => day && setSelectedDay(day)}
                  sx={{
                    minHeight: { xs: 42, sm: 58 },
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "10px",
                    cursor: day ? "pointer" : "default",
                    backgroundColor: isSelected
                      ? "#2563EB"
                      : style
                        ? style.background
                        : "transparent",
                    color: isSelected
                      ? "#FFFFFF"
                      : style
                        ? style.color
                        : "#64748B",
                    border: isSelected
                      ? "2px solid #1D4ED8"
                      : "1px solid transparent",
                    fontWeight: isSelected || record ? 700 : 400,
                    fontSize: 13,
                    transition: "0.2s",
                    "&:hover": day ? { borderColor: "#2563EB" } : {},
                  }}
                >
                  {day}
                </Box>
              );
            })}
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box display="flex" flexWrap="wrap" gap={2}>
            {Object.entries(statusStyles)
              .filter(([key]) => key !== "Recorded")
              .map(([key, item]) => (
                <Box
                  key={key}
                  display="flex"
                  alignItems="center"
                  gap={0.8}
                >
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: item.color,
                    }}
                  />

                  <Typography fontSize={11} color="text.secondary">
                    {key}
                  </Typography>
                </Box>
              ))}
          </Box>
        </Paper>

        {/* Daily Details */}
        <Paper
          elevation={0}
          sx={{
            p: 3,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: "14px",
            minWidth: 0,
          }}
        >
          <Typography variant="h5" mb={1}>
            Daily Details
          </Typography>

          <Typography fontSize={12} color="text.secondary" mb={2.5}>
            {monthLabel} · {selectedDay}
          </Typography>

          {loading ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress size={28} />
            </Box>
          ) : selectedRecord ? (
            <>
              <Chip
                label={selectedRecord.status}
                size="small"
                sx={{
                  mb: 3,
                  backgroundColor: selectedStatusStyle.background,
                  color: selectedStatusStyle.color,
                  fontWeight: 600,
                }}
              />

              {[
                {
                  label: "Check-in",
                  value: formatTime(selectedRecord.checkInTime),
                  icon: ScheduleRounded,
                },
                {
                  label: "Check-out",
                  value: formatTime(selectedRecord.checkOutTime),
                  icon: AccessTimeRounded,
                },
                {
                  label: "Working Hours",
                  value: formatHours(selectedRecord.workingMinutes),
                  icon: CalendarMonthRounded,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <Box
                    key={item.label}
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    gap={1}
                    py={2}
                    borderBottom="1px solid"
                    borderColor="divider"
                  >
                    <Box display="flex" alignItems="center" gap={1}>
                      <Icon sx={{ fontSize: 19, color: "#64748B" }} />

                      <Typography fontSize={13} color="text.secondary">
                        {item.label}
                      </Typography>
                    </Box>

                    <Typography fontSize={13} fontWeight={600}>
                      {item.value}
                    </Typography>
                  </Box>
                );
              })}
            </>
          ) : (
            <Typography color="text.secondary" fontSize={13}>
              No attendance record is available for this day.
            </Typography>
          )}

          <Box mt={3} p={2} borderRadius="10px" bgcolor="#F5F7FB">
            <Typography fontSize={12} color="text.secondary">
              Select any day from the calendar to view its attendance
              information.
            </Typography>
          </Box>
        </Paper>
      </Box>

      {/* Notifications */}
      <Snackbar
        open={notification.open}
        autoHideDuration={5000}
        onClose={() =>
          setNotification((previous) => ({
            ...previous,
            open: false,
          }))
        }
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert
          severity={notification.severity}
          variant="filled"
          onClose={() =>
            setNotification((previous) => ({
              ...previous,
              open: false,
            }))
          }
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default MemberAttendance;