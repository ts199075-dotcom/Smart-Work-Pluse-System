import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Typography,
  Card,
  Stack,
  Chip,
  Avatar,
  TextField,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  InputAdornment,
  LinearProgress,
  IconButton,
  Alert,
} from "@mui/material";

import {
  CalendarMonthRounded,
  CheckCircleRounded,
  CancelRounded,
  ScheduleRounded,
  ChevronLeftRounded,
  ChevronRightRounded,
  DownloadRounded,
  SearchRounded,
  LoginRounded,
  LogoutRounded,
} from "@mui/icons-material";

import StatCard from "../../../components/common/StatCard";
import { useAuth } from "../../../contexts/AuthContext";
import { getMyAttendance } from "../../../services/attendanceService";

const statusStyles = {
  Present: { color: "#15803D", background: "#DCFCE7" },
  Late: { color: "#1D4ED8", background: "#DBEAFE" },
  "Very Late": { color: "#B45309", background: "#FEF3C7" },
  Absent: { color: "#DC2626", background: "#FEE2E2" },
  "On Leave": { color: "#7C3AED", background: "#EDE9FE" },
  "Unpaid Absence": { color: "#DC2626", background: "#FEE2E2" },
  Unknown: { color: "#475569", background: "#F1F5F9" },
};

const statusOptions = [
  "Present",
  "Late",
  "Very Late",
  "Absent",
  "On Leave",
  "Unpaid Absence",
  "Unknown",
];

// Convert backend AttendanceStatus enum to readable status
const normalizeStatus = (status, isLeaveDay) => {
  if (status === undefined || status === null) {
    return isLeaveDay ? "On Leave" : "Unknown";
  }

  const numericStatus = Number(status);

  if (!Number.isNaN(numericStatus) && numericStatus !== 0) {
    const statusMap = {
      1: "Present",
      2: "Absent",
      3: "Late",
      4: "Very Late",
      5: "On Leave",
      6: "Unpaid Absence",
    };

    return statusMap[numericStatus] || "Unknown";
  }

  const normalized = String(status).toLowerCase().replace(/[_\s-]/g, "");

  const stringStatusMap = {
    present: "Present",
    absent: "Absent",
    late: "Late",
    verylate: "Very Late",
    onleave: "On Leave",
    unpaidabsence: "Unpaid Absence",
  };

  return stringStatusMap[normalized] || "Unknown";
};

// Get date key without timezone shifting
const getDateKey = (dateValue) => {
  if (!dateValue) return null;

  const dateString = String(dateValue);

  if (/^\d{4}-\d{2}-\d{2}/.test(dateString)) {
    return dateString.substring(0, 10);
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return null;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getRecordDate = (dateKey) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(year, month - 1, day);
};

const getMonthLabel = (date) => {
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
};

const isSameMonth = (date1, date2) => {
  return (
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear()
  );
};

const formatTime = (timeValue) => {
  if (!timeValue) return "--";

  const date = new Date(timeValue);

  if (Number.isNaN(date.getTime())) return "--";

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const calculateWorkingHours = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return "--";

  const start = new Date(checkIn);
  const end = new Date(checkOut);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    return "--";
  }

  const totalMinutes = Math.floor((end - start) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}h ${minutes}m`;
};

// Merge records belonging to the same date.
// This also handles the current backend behavior if check-in and check-out
// are returned as separate records for the same day.
const prepareAttendanceRecords = (records) => {
  if (!Array.isArray(records)) return [];

  const groupedRecords = new Map();

  records.forEach((record) => {
    const dateValue = record.date ?? record.Date;
    const dateKey = getDateKey(dateValue);

    if (!dateKey) return;

    const checkInTime = record.checkInTime ?? record.CheckInTime ?? null;
    const checkOutTime = record.checkOutTime ?? record.CheckOutTime ?? null;

    const rawStatus =
      record.statusRecord ?? record.StatusRecord ??
      record.status ?? record.Status;

    const isLeaveDay = record.isLeaveDay ?? record.IsLeaveDay ?? false;

    const currentStatus = normalizeStatus(rawStatus, isLeaveDay);

    if (!groupedRecords.has(dateKey)) {
      groupedRecords.set(dateKey, {
        id: record.id ?? record.Id ?? dateKey,
        dateKey,
        checkInTime,
        checkOutTime,
        status: currentStatus,
      });

      return;
    }

    const existing = groupedRecords.get(dateKey);

    if (checkInTime && !existing.checkInTime) {
      existing.checkInTime = checkInTime;

      // Prefer the status of the record containing the check-in time.
      existing.status = currentStatus;
    }

    if (checkOutTime && !existing.checkOutTime) {
      existing.checkOutTime = checkOutTime;
    }

    if (
      !existing.checkInTime &&
      currentStatus !== "Unknown" &&
      existing.status === "Unknown"
    ) {
      existing.status = currentStatus;
    }
  });

  return Array.from(groupedRecords.values())
    .map((record) => {
      const date = getRecordDate(record.dateKey);

      return {
        ...record,
        date: date.toLocaleDateString("en-US", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        day: date.toLocaleDateString("en-US", {
          weekday: "long",
        }),
        checkIn: formatTime(record.checkInTime),
        checkOut: formatTime(record.checkOutTime),
        hours: calculateWorkingHours(
          record.checkInTime,
          record.checkOutTime
        ),
      };
    })
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
};

function StatusChip({ status }) {
  const style = statusStyles[status] || statusStyles.Unknown;

  return (
    <Chip
      label={status}
      size="small"
      sx={{
        color: style.color,
        backgroundColor: style.background,
        fontWeight: 600,
        minWidth: 82,
        borderRadius: 2,
      }}
    />
  );
}

function TeamLeaderAttendance() {
  const { user } = useAuth();

  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedStatus, setSelectedStatus] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const [selectedMonthDate, setSelectedMonthDate] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  // Fetch attendance records from backend
  useEffect(() => {
    let isMounted = true;

    const loadAttendance = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getMyAttendance();

        const records =
          Array.isArray(response)
            ? response
            : Array.isArray(response?.data)
              ? response.data
              : Array.isArray(response?.Data)
                ? response.Data
                : [];

        if (isMounted) {
          setAttendanceRecords(prepareAttendanceRecords(records));
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err?.response?.data?.message ||
            err?.response?.data?.Message ||
            err?.message ||
            "Failed to load attendance records."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadAttendance();

    return () => {
      isMounted = false;
    };
  }, []);

  const currentMonthDate = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
  );

  const isCurrentMonth = isSameMonth(
    selectedMonthDate,
    currentMonthDate
  );

  // Navigate to previous month
  const handlePreviousMonth = () => {
    setSelectedMonthDate(
      (previous) =>
        new Date(
          previous.getFullYear(),
          previous.getMonth() - 1,
          1
        )
    );
  };

  // Navigate to next month without going beyond current month
  const handleNextMonth = () => {
    if (isCurrentMonth) return;

    setSelectedMonthDate(
      (previous) =>
        new Date(
          previous.getFullYear(),
          previous.getMonth() + 1,
          1
        )
    );
  };

  // Records belonging to the selected month
  const monthRecords = useMemo(() => {
    return attendanceRecords.filter((record) =>
      isSameMonth(getRecordDate(record.dateKey), selectedMonthDate)
    );
  }, [attendanceRecords, selectedMonthDate]);

  // Monthly attendance summary
  const summary = useMemo(() => {
    const eligibleRecords = monthRecords.filter(
      (record) =>
        record.status !== "On Leave" &&
        record.status !== "Unknown"
    );

    const total = eligibleRecords.length;

    const present = monthRecords.filter(
      (record) => record.status === "Present"
    ).length;

    const late = monthRecords.filter(
      (record) =>
        record.status === "Late" ||
        record.status === "Very Late"
    ).length;

    const absent = monthRecords.filter(
      (record) =>
        record.status === "Absent" ||
        record.status === "Unpaid Absence"
    ).length;

    const attended = present + late;

    const attendanceRate =
      total > 0 ? ((attended / total) * 100).toFixed(1) : "0.0";

    return {
      total,
      present,
      late,
      absent,
      attendanceRate,
    };
  }, [monthRecords]);

  // Filter records by status and search
  const filteredRecords = useMemo(() => {
    return monthRecords.filter((record) => {
      const matchesStatus =
        selectedStatus === "All" || record.status === selectedStatus;

      const matchesSearch =
        `${record.date} ${record.day} ${record.status}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      return matchesStatus && matchesSearch;
    });
  }, [monthRecords, selectedStatus, searchTerm]);

  // Find today's attendance record
  const todayRecord = attendanceRecords.find(
    (record) => record.dateKey === getDateKey(new Date().toISOString())
  );

  // Employee information from AuthContext
  const employeeName =
    user?.name ||
    user?.fullName ||
    user?.email ||
    "Employee";

  const employeeInitials = employeeName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const employeeRole =
    user?.role === "Manager"
      ? "Team Leader"
      : user?.role || "Team Leader";

  // Export filtered records as CSV
  const handleExportCSV = () => {
    const headers = [
      "Date",
      "Day",
      "Check In",
      "Check Out",
      "Working Hours",
      "Status",
    ];

    const rows = filteredRecords.map((record) => [
      record.date,
      record.day,
      record.checkIn,
      record.checkOut,
      record.hours,
      record.status,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `attendance-report-${getMonthLabel(selectedMonthDate)
      .replace(" ", "-")
      .toLowerCase()}.csv`;

    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Box>
      {/* Scope notice */}
      <Alert severity="info" sx={{ mb: 3 }}>
        These are your own attendance records. The backend has no endpoint that
        returns a team&apos;s attendance yet, so a team view is not available.
      </Alert>
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          mb: 4,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            My Attendance
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.7 }}>
            Track your attendance, check-in and check-out records.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} alignItems="center">
          <IconButton
            onClick={handlePreviousMonth}
            aria-label="Previous month"
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 2,
            }}
          >
            <ChevronLeftRounded />
          </IconButton>

          <Chip
            icon={<CalendarMonthRounded />}
            label={getMonthLabel(selectedMonthDate)}
            sx={{
              backgroundColor: "#DBEAFE",
              color: "#1D4ED8",
              fontWeight: 600,
              borderRadius: 2,
              minWidth: 155,
            }}
          />

          <IconButton
            onClick={handleNextMonth}
            disabled={isCurrentMonth}
            aria-label="Next month"
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 2,
            }}
          >
            <ChevronRightRounded />
          </IconButton>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {loading && <LinearProgress sx={{ mb: 3, borderRadius: 2 }} />}

      {/* Employee Information */}
      <Card
        elevation={0}
        sx={{
          p: 2.5,
          mb: 3,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{
            alignItems: { xs: "flex-start", sm: "center" },
          }}
        >
          <Avatar
            sx={{
              width: 54,
              height: 54,
              backgroundColor: "#E0E7FF",
              color: "#3730A3",
              fontWeight: 700,
            }}
          >
            {employeeInitials}
          </Avatar>

          <Box>
            <Typography fontWeight={700}>{employeeName}</Typography>

            <Typography color="text.secondary" fontSize={13}>
              {employeeRole}
              {user?.email ? ` · ${user.email}` : ""}
            </Typography>
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          <Chip
            icon={<CheckCircleRounded />}
            label="Attendance Active"
            color="success"
            variant="outlined"
          />
        </Stack>
      </Card>

      {/* Summary Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "repeat(4, 1fr)",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <StatCard
          title="Present Days"
          value={summary.present}
          subtitle={`Out of ${summary.total} recorded days`}
          icon={<CheckCircleRounded />}
          color="#16A34A"
          background="#DCFCE7"
        />

        <StatCard
          title="Late Days"
          value={summary.late}
          subtitle="Late and very late arrivals"
          icon={<ScheduleRounded />}
          color="#2563EB"
          background="#DBEAFE"
        />

        <StatCard
          title="Absent Days"
          value={summary.absent}
          subtitle="Days not attended"
          icon={<CancelRounded />}
          color="#DC2626"
          background="#FEE2E2"
        />

        <Card
          elevation={0}
          sx={{
            p: 2.5,
            height: "100%",
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 3,
          }}
        >
          <Stack
            direction="row"
            sx={{
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <Box sx={{ width: "100%" }}>
              <Typography color="text.secondary" fontSize={13} fontWeight={500}>
                Attendance Rate
              </Typography>

              <Typography variant="h4" fontWeight={700} sx={{ mt: 1 }}>
                {summary.attendanceRate}%
              </Typography>

              <LinearProgress
                variant="determinate"
                value={Number(summary.attendanceRate)}
                sx={{
                  mt: 2,
                  height: 7,
                  borderRadius: 5,
                  backgroundColor: "#EDE9FE",
                  "& .MuiLinearProgress-bar": {
                    backgroundColor: "#7C3AED",
                    borderRadius: 5,
                  },
                }}
              />

              <Typography color="text.secondary" fontSize={12} sx={{ mt: 1 }}>
                Based on recorded attendance
              </Typography>
            </Box>
          </Stack>
        </Card>
      </Box>

      {/* Today's Attendance */}
      <Card
        elevation={0}
        sx={{
          p: 3,
          mb: 3,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            mb: 3,
          }}
        >
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Today's Attendance
            </Typography>

            <Typography color="text.secondary" fontSize={13}>
              Your check-in and check-out information for today.
            </Typography>
          </Box>

          <Chip
            label={todayRecord?.status || "No Attendance"}
            color={
              todayRecord?.status === "Present"
                ? "success"
                : todayRecord?.status === "Late" ||
                    todayRecord?.status === "Very Late"
                  ? "warning"
                  : "default"
            }
          />
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 2,
          }}
        >
          <Box
            sx={{
              p: 2.5,
              borderRadius: 2,
              backgroundColor: "#F0FDF4",
            }}
          >
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: "center" }}
            >
              <LoginRounded sx={{ color: "#16A34A", fontSize: 28 }} />

              <Box>
                <Typography color="text.secondary" fontSize={12}>
                  Check In
                </Typography>

                <Typography variant="h5" fontWeight={700}>
                  {todayRecord?.checkIn || "--"}
                </Typography>
              </Box>
            </Stack>
          </Box>

          <Box
            sx={{
              p: 2.5,
              borderRadius: 2,
              backgroundColor: "#EFF6FF",
            }}
          >
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: "center" }}
            >
              <LogoutRounded sx={{ color: "#2563EB", fontSize: 28 }} />

              <Box>
                <Typography color="text.secondary" fontSize={12}>
                  Check Out
                </Typography>

                <Typography variant="h5" fontWeight={700}>
                  {todayRecord?.checkOut || "--"}
                </Typography>
              </Box>
            </Stack>
          </Box>

          <Box
            sx={{
              gridColumn: { xs: "auto", sm: "1 / -1" },
              p: 2,
              borderRadius: 2,
              backgroundColor: "#F8FAFC",
            }}
          >
            <Typography color="text.secondary" fontSize={12}>
              Total Working Hours
            </Typography>

            <Typography variant="h5" fontWeight={700}>
              {todayRecord?.hours || "--"}
            </Typography>
          </Box>
        </Box>
      </Card>

      {/* Attendance Rules */}
      <Card
        elevation={0}
        sx={{
          p: 3,
          mb: 3,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
        }}
      >
        <Typography fontWeight={700} sx={{ mb: 2 }}>
          Attendance Time Rules
        </Typography>

        <Stack spacing={2}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                backgroundColor: "#16A34A",
              }}
            />

            <Box sx={{ flexGrow: 1 }}>
              <Typography fontSize={13} fontWeight={600}>
                Before 8:00 AM
              </Typography>

              <Typography fontSize={12} color="text.secondary">
                Early arrival.
              </Typography>
            </Box>

            <Chip label="Early" size="small" color="success" />
          </Stack>

          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center" }}
          >
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                backgroundColor: "#2563EB",
              }}
            />

            <Box sx={{ flexGrow: 1 }}>
              <Typography fontSize={13} fontWeight={600}>
                8:00 AM – 9:00 AM
              </Typography>

              <Typography fontSize={12} color="text.secondary">
                Allowed arrival window with a 1:1 offset.
              </Typography>
            </Box>

            <Chip label="On Time" size="small" color="info" />
          </Stack>

          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center" }}
          >
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                backgroundColor: "#111827",
              }}
            />

            <Box sx={{ flexGrow: 1 }}>
              <Typography fontSize={13} fontWeight={600}>
                After 9:00 AM
              </Typography>

              <Typography fontSize={12} color="text.secondary">
                Late arrival. The late status is not cancelled.
              </Typography>
            </Box>

            <Chip
              label="Late"
              size="small"
              sx={{ backgroundColor: "#E5E7EB", color: "#111827" }}
            />
          </Stack>
        </Stack>
      </Card>

      {/* Attendance History */}
      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <Box sx={{ p: 3 }}>
          <Stack
            direction={{ xs: "column", lg: "row" }}
            spacing={2}
            sx={{
              justifyContent: "space-between",
              alignItems: { xs: "stretch", lg: "center" },
            }}
          >
            <Box>
              <Typography variant="h6" fontWeight={700}>
                Attendance History
              </Typography>

              <Typography color="text.secondary" fontSize={13} sx={{ mt: 0.5 }}>
                Your daily attendance records for {getMonthLabel(selectedMonthDate)}.
              </Typography>
            </Box>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
            >
              <TextField
                size="small"
                placeholder="Search records..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                sx={{ minWidth: 180 }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchRounded fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <TextField
                select
                size="small"
                label="Status"
                value={selectedStatus}
                onChange={(event) => setSelectedStatus(event.target.value)}
                sx={{ minWidth: 140 }}
              >
                <MenuItem value="All">All Records</MenuItem>

                {statusOptions.map((status) => (
                  <MenuItem key={status} value={status}>
                    {status}
                  </MenuItem>
                ))}
              </TextField>

              <Button
                variant="contained"
                startIcon={<DownloadRounded />}
                onClick={handleExportCSV}
                disabled={filteredRecords.length === 0}
                sx={{ whiteSpace: "nowrap" }}
              >
                Export CSV
              </Button>
            </Stack>
          </Stack>
        </Box>

        <TableContainer component={Paper} elevation={0}>
          <Table sx={{ minWidth: 750 }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Check In</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Check Out</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Working Hours</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredRecords.length > 0 ? (
                filteredRecords.map((record) => (
                  <TableRow key={record.id} hover>
                    <TableCell>
                      <Typography fontSize={13} fontWeight={600}>
                        {record.date}
                      </Typography>

                      <Typography fontSize={11} color="text.secondary">
                        {record.day}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography fontSize={13}>
                        {record.checkIn}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography fontSize={13}>
                        {record.checkOut}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography fontSize={13} fontWeight={600}>
                        {record.hours}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <StatusChip status={record.status} />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Box sx={{ py: 5, textAlign: "center" }}>
                      <Typography fontWeight={600}>
                        {loading
                          ? "Loading attendance records..."
                          : "No attendance records found"}
                      </Typography>

                      <Typography color="text.secondary" fontSize={13}>
                        Try selecting another month or status.
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ p: 2, backgroundColor: "#FAFBFC" }}>
          <Typography fontSize={12} color="text.secondary">
            Showing {filteredRecords.length} of {monthRecords.length} records
          </Typography>
        </Box>
      </Card>
    </Box>
  );
}

export default TeamLeaderAttendance;