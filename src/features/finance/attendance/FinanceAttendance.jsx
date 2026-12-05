import { useCallback, useEffect, useMemo, useState } from "react";

import { Alert, Box, Button } from "@mui/material";

import {
  AccessTimeOutlined,
  EventAvailableOutlined,
  EventBusyOutlined,
  ScheduleOutlined,
} from "@mui/icons-material";

import AttendanceCheckInPanel from "../../../components/attendance/AttendanceCheckInPanel";
import PageHeader from "../../../components/common/PageHeader";
import StatCard from "../../../components/common/StatCard";
import { getMyAttendance } from "../../../services/attendanceService";
import {
  formatHours,
  getValue,
  normalizeAttendanceRecord,
} from "../../../utils/attendance";

// Finance had no attendance screen at all. Checkin and CheckOut on the
// backend are open to any signed-in user, so the same panel the member uses
// works here unchanged, and the summary is built from the same records.
export default function FinanceAttendance() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
    </Box>
  );
}
