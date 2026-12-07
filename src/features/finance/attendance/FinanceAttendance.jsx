import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";

import {
  AccessTimeOutlined,
  EventAvailableOutlined,
  EventBusyOutlined,
  ScheduleOutlined,
  VisibilityOutlined,
} from "@mui/icons-material";

import AttendanceCheckInPanel from "../../../components/attendance/AttendanceCheckInPanel";
import PageHeader from "../../../components/common/PageHeader";
import StatCard from "../../../components/common/StatCard";
import {
  getAttendanceRecordById,
  getMyAttendance,
} from "../../../services/attendanceService";
import {
  formatHours,
  formatTime,
  getValue,
  normalizeAttendanceRecord,
} from "../../../utils/attendance";
import { formatDate } from "../../../utils/formatters";

// Finance had no attendance screen at all. Checkin and CheckOut on the
// backend are open to any signed-in user, so the same panel the member uses
// works here unchanged, and the summary is built from the same records.
export default function FinanceAttendance() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsRecord, setDetailsRecord] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const loadRecords = useCallback(async () => {
    setLoading(true);

    try {
      const response = await getMyAttendance();
      const list = getValue(response, "data", "Data");

      if (!Array.isArray(list)) {
        throw new Error("Invalid attendance response from server.");
      }

      setRecords(list.map(normalizeAttendanceRecord));
      setError("");
    } catch (loadError) {
      setRecords([]);
      setError(
        loadError.message || "Failed to load your attendance records."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRecords();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadRecords]);

  // GET AttendanceRecordAndCard/GetAttendanceRecordById/{id}
  const openDetails = async (record) => {
    setDetailsOpen(true);
    setDetailsRecord(record);
    setDetailsLoading(true);
    setDetailsError("");

    try {
      const response = await getAttendanceRecordById(record.id);
      const full = getValue(response, "data", "Data");

      if (!full) {
        throw new Error("Attendance record not found.");
      }

      setDetailsRecord({ ...record, ...normalizeAttendanceRecord(full) });
    } catch (detailsLoadError) {
      setDetailsError(
        detailsLoadError.message || "Failed to load the record details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDetails = () => {
    setDetailsOpen(false);
    setDetailsRecord(null);
    setDetailsError("");
  };

  const summary = useMemo(() => {
    const present = records.filter(
      (record) => record.status === "Present"
    ).length;

    const late = records.filter((record) =>
      ["Late", "Very Late"].includes(record.status)
    ).length;

    const absent = records.filter((record) =>
      ["Absent", "Unpaid Absence"].includes(record.status)
    ).length;

    const minutes = records.reduce(
      (total, record) => total + (record.workingMinutes || 0),
      0
    );

    return { present, late, absent, hours: formatHours(minutes) };
  }, [records]);

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title="My Attendance"
        subtitle="Record your own check-in and check-out for today."
      />

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        This is your own attendance. The backend has no endpoint that returns a
        finance-wide attendance view yet, so only your record is shown here.
      </Alert>

      <AttendanceCheckInPanel
        records={records}
        loading={loading}
        onChanged={loadRecords}
      />

      {error ? (
        <Alert
          severity="error"
          sx={{ borderRadius: 2 }}
          action={
            <Button color="inherit" size="small" onClick={loadRecords}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(4, minmax(0, 1fr))",
            },
            gap: 2,
            mt: 2.5,
          }}
        >
          <StatCard
            title="Present days"
            value={summary.present}
            subtitle={`Out of ${records.length} recorded days`}
            icon={<EventAvailableOutlined />}
            color="#16A34A"
            bg="#DCFCE7"
            iconPosition="start"
            hover={false}
          />

          <StatCard
            title="Late days"
            value={summary.late}
            subtitle="Late and very late arrivals"
            icon={<ScheduleOutlined />}
            color="#D97706"
            bg="#FEF3C7"
            iconPosition="start"
            hover={false}
          />

          <StatCard
            title="Absent days"
            value={summary.absent}
            subtitle="Absent and unpaid absence"
            icon={<EventBusyOutlined />}
            color="#DC2626"
            bg="#FEE2E2"
            iconPosition="start"
            hover={false}
          />

          <StatCard
            title="Total hours"
            value={summary.hours}
            subtitle="From your recorded check-in and check-out"
            icon={<AccessTimeOutlined />}
            color="#2563EB"
            bg="#DBEAFE"
            iconPosition="start"
            hover={false}
          />
        </Box>
      )}

      <Card
        elevation={0}
        sx={{
          mt: 2.5,
          p: 2.25,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2.5,
          minWidth: 0,
        }}
      >
        <Stack direction="row" sx={{ alignItems: "center", mb: 2 }} spacing={1}>
          <AccessTimeOutlined color="primary" fontSize="small" />

          <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
            My attendance records
          </Typography>
        </Stack>

        {records.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 4 }}>
            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
              No attendance records yet
            </Typography>

            <Typography sx={{ fontSize: 11, mt: 0.5 }} color="text.secondary">
              Records appear here after your first check-in.
            </Typography>
          </Box>
        ) : (
          <>
            <Box
              sx={{
                display: { xs: "none", md: "grid" },
                gridTemplateColumns: "1.2fr 1fr 1fr 1fr 60px",
                gap: 1,
                pb: 1.25,
              }}
            >
              {["DATE", "CHECK IN", "CHECK OUT", "STATUS", ""].map((label) => (
                <Typography
                  key={label} sx={{ fontSize: 10, fontWeight: 700 }}
                  color="text.secondary"
                >
                  {label}
                </Typography>
              ))}
            </Box>

            {records.map((record) => (
              <Box
                key={record.id}
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr 1fr",
                    md: "1.2fr 1fr 1fr 1fr 60px",
                  },
                  gap: 1,
                  alignItems: "center",
                  py: 1.4,
                  borderTop: "1px solid",
                  borderColor: "divider",
                }}
              >
                <Typography sx={{ fontSize: 12 }}>
                  {formatDate(record.date)}
                </Typography>

                <Typography sx={{ fontSize: 12 }}>
                  {formatTime(record.checkInTime)}
                </Typography>

                <Typography sx={{ fontSize: 12 }}>
                  {formatTime(record.checkOutTime)}
                </Typography>

                <Box>
                  <Chip
                    label={record.status}
                    size="small"
                    variant={record.status === "Not reported" ? "outlined" : "filled"}
                    color={
                      record.status === "Present"
                        ? "success"
                        : ["Absent", "Unpaid Absence"].includes(record.status)
                          ? "error"
                          : ["Late", "Very Late"].includes(record.status)
                            ? "warning"
                            : record.status === "On Leave"
                              ? "info"
                              : "default"
                    }
                    sx={{ height: 22, fontSize: 10, fontWeight: 600 }}
                  />
                </Box>

                <IconButton
                  size="small"
                  onClick={() => openDetails(record)}
                  title="View record details"
                >
                  <VisibilityOutlined fontSize="small" />
                </IconButton>
              </Box>
            ))}
          </>
        )}
      </Card>

      <Dialog open={detailsOpen} onClose={closeDetails} maxWidth="xs" fullWidth>
        <DialogTitle>Attendance record</DialogTitle>

        <DialogContent>
          {detailsLoading ? (
            <Box sx={{ py: 3, display: "flex", justifyContent: "center" }}>
              <CircularProgress size={24} />
            </Box>
          ) : detailsError ? (
            <Alert severity="error" sx={{ borderRadius: 2 }}>
              {detailsError}
            </Alert>
          ) : detailsRecord ? (
            <Stack spacing={1.2}>
              {[
                ["Date", formatDate(detailsRecord.date)],
                ["Check in", formatTime(detailsRecord.checkInTime)],
                ["Check out", formatTime(detailsRecord.checkOutTime)],
                ["Working hours", formatHours(detailsRecord.workingMinutes || 0)],
                ["Status", detailsRecord.status],
                ["Leave day", detailsRecord.isLeaveDay ? "Yes" : "No"],
              ].map(([label, value]) => (
                <Stack
                  key={label}
                  direction="row" sx={{ justifyContent: "space-between" }}
                  spacing={2}
                >
                  <Typography sx={{ fontSize: 12 }} color="text.secondary">
                    {label}
                  </Typography>

                  <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                    {value}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          ) : null}
        </DialogContent>

        <DialogActions>
          <Button onClick={closeDetails}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
