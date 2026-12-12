import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  Divider,
  Button,
  Alert,
  CircularProgress,
} from "@mui/material";

import {
  CalendarMonthRounded,
  AccessTimeRounded,
  CheckCircleRounded,
  WarningRounded,
  CancelRounded,
  ScheduleRounded,
} from "@mui/icons-material";

import AttendanceCheckInPanel from "../../../components/attendance/AttendanceCheckInPanel";
import PageHeader from "../../../components/common/PageHeader";
import SectionCard from "../../../components/common/SectionCard";
import StatCard from "../../../components/common/StatCard";
import StatusPill from "../../../components/common/StatusPill";
import {
  AttendanceCardTile,
  AttendanceCardLegend,
} from "../../../components/common/AttendanceCardTile";
import { getAttendanceCardStyle } from "../../../utils/attendanceCardStyle";
import { brand, text } from "../../../theme/tokens";
import { getMyAttendance } from "../../../services/attendanceService";
import {
  formatHours,
  formatTime,
  normalizeAttendanceRecord,
  parseRecordDate,
  toAttendanceList,
} from "../../../utils/attendance";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const dayLabel = (status) => {
  switch (status) {
    case "Present":
      return "Present";
    case "Late":
    case "Very Late":
      return "Late";
    case "Absent":
    case "Unpaid Absence":
      return "Absent";
    case "On Leave":
      return "Leave";
    default:
      return "";
  }
};

const statusStyles = {
  Present: { background: "#DCFCE7", color: "#15803D" },
  Late: { background: "#FEF3C7", color: "#B45309" },
  "Very Late": { background: "#FFEDD5", color: "#C2410C" },
  Absent: { background: "#FEE2E2", color: "#B91C1C" },
  "On Leave": { background: "#DBEAFE", color: "#1D4ED8" },
  "Unpaid Absence": { background: "#F3E8FF", color: "#7E22CE" },
  "Not reported": { background: "#F1F5F9", color: "#475569" },
};

function MemberAttendance() {
  const today = new Date();

  const [attendance, setAttendance] = useState([]);

  const [selectedMonth, setSelectedMonth] = useState(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`
  );

  const [selectedDay, setSelectedDay] = useState(today.getDate());

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAttendance = useCallback(async () => {
    try {
      setError("");

      const response = await getMyAttendance();
      const records = toAttendanceList(response);

      if (!records) {
        throw new Error("Invalid attendance response from server.");
      }

      setAttendance(records.map(normalizeAttendanceRecord));

      return true;
    } catch (err) {
      setError(err.message || "Failed to load attendance records.");
      return false;
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    const fetchAttendance = async () => {
      try {
        const response = await getMyAttendance();
        const records = toAttendanceList(response);

        if (!records) {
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

  const monthCardTiles = useMemo(() => {
    const counts = monthlyAttendance.reduce((accumulator, record) => {
      (Array.isArray(record.cards) ? record.cards : []).forEach((card) => {
        const key = Number(card?.color ?? card?.Color);

        if (!key) return;

        accumulator[key] = (accumulator[key] || 0) + 1;
      });

      return accumulator;
    }, {});

    return [
      { color: "Green", value: 1, caption: "Arrival before 8:00" },
      { color: "Blue", value: 2, caption: "Arrival 8:00 to 9:00" },
      { color: "Black", value: 3, caption: "Arrival after 9:00" },
      { color: "Yellow", value: 4, caption: "Recorded by HR" },
    ]
      .filter((entry) => (counts[entry.value] || 0) > 0 || entry.value <= 3)
      .filter((entry) => entry.value !== 4 || (counts[4] || 0) > 0)
      .map((entry) => ({
        color: entry.color,
        count: counts[entry.value] || 0,
        caption: entry.caption,
      }));
  }, [monthlyAttendance]);

  const selectedRecord = attendanceByDay[selectedDay];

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
      <PageHeader
        title="My attendance"
        subtitle="Check in, check out and follow your cards for the month."
        action={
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
        }
      />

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

      <AttendanceCheckInPanel
        records={attendance}
        loading={loading}
        onChanged={loadAttendance}
      />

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
            <StatCard
              key={card.title}
              title={card.title}
              value={loading ? "--" : card.value}
              icon={<Icon />}
              color={card.color}
              bg={card.background}
              iconPosition="start"
            />
          );
        })}
      </Box>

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
        <SectionCard
          title="Monthly overview"
          subtitle="Every recorded day, with its card colour and result"
          sx={{ minWidth: 0 }}
        >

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
                key={day} sx={{ textAlign: "center", fontSize: 13, fontWeight: 600 }}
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

              const cardStyle =
                record && Array.isArray(record.cards) && record.cards.length > 0
                  ? getAttendanceCardStyle(record.cards[0]?.color)
                  : null;

              const style = record
                ? statusStyles[record.status] || statusStyles.Recorded
                : null;

              const cellLabel = cardStyle
                ? cardStyle.label
                : record
                  ? dayLabel(record.status)
                  : "";

              const cellBg = isSelected
                ? brand.blue
                : cardStyle
                  ? cardStyle.bg
                  : style
                    ? style.background
                    : "transparent";

              const cellColor = isSelected
                ? "#FFFFFF"
                : cardStyle
                  ? cardStyle.fg
                  : style
                    ? style.color
                    : text.muted;

              return (
                <Box
                  key={index}
                  onClick={() => day && setSelectedDay(day)}
                  sx={{
                    minHeight: { xs: 52, sm: 64 },
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 0.25,
                    borderRadius: "10px",
                    cursor: day ? "pointer" : "default",
                    backgroundColor: cellBg,
                    color: cellColor,
                    border: isSelected
                      ? `1px solid ${brand.blueDark}`
                      : "1px solid transparent",
                    transition: "0.2s",
                    "&:hover": day ? { borderColor: brand.blue } : {},
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: 13,
                      fontWeight: isSelected || record ? 700 : 400,
                      color: "inherit",
                      lineHeight: 1.2,
                    }}
                  >
                    {day}
                  </Typography>

                  {cellLabel ? (
                    <Typography
                      sx={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: "inherit",
                        opacity: 0.9,
                        lineHeight: 1.2,
                      }}
                    >
                      {cellLabel}
                    </Typography>
                  ) : null}
                </Box>
              );
            })}
          </Box>

          <Divider sx={{ my: 2.5 }} />

          <Typography
            sx={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: text.secondary,
              mb: 1,
            }}
          >
            Cards issued in {monthLabel}
          </Typography>

          {monthCardTiles.length > 0 ? (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(2, minmax(0, 1fr))",
                  sm: `repeat(${monthCardTiles.length}, minmax(0, 1fr))`,
                },
                gap: 1.5,
                mb: 2,
              }}
            >
              {monthCardTiles.map((tile) => (
                <AttendanceCardTile
                  key={tile.color}
                  color={tile.color}
                  count={tile.count}
                  caption={tile.caption}
                  size="sm"
                />
              ))}
            </Box>
          ) : (
            <Typography sx={{ fontSize: 13, mb: 2 }} color="text.secondary">
              No cards were recorded for this month.
            </Typography>
          )}

          <AttendanceCardLegend
            items={[
              { color: "Green", label: "Present" },
              { color: "Blue", label: "Late" },
              { color: "Black", label: "Absent" },
              { color: "Yellow", label: "Leave / other" },
            ]}
          />
        </SectionCard>

        <SectionCard
          title="Daily details"
          subtitle={`${monthLabel} · day ${selectedDay}`}
          sx={{ minWidth: 0 }}
        >

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : selectedRecord ? (
            <>
              <StatusPill
                status={selectedRecord.status}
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
                    key={item.label} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, py: 2, borderBottom: "1px solid", borderColor: "divider" }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Icon sx={{ fontSize: 19, color: "#64748B" }} />

                      <Typography sx={{ fontSize: 13 }} color="text.secondary">
                        {item.label}
                      </Typography>
                    </Box>

                    <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                      {item.value}
                    </Typography>
                  </Box>
                );
              })}
            </>
          ) : (
            <Typography color="text.secondary" sx={{ fontSize: 13 }}>
              No attendance record is available for this day.
            </Typography>
          )}

          <Box sx={{ mt: 3, p: 2, borderRadius: "10px", bgcolor: "#F5F7FB" }}>
            <Typography sx={{ fontSize: 13 }} color="text.secondary">
              Select any day from the calendar to view its attendance
              information.
            </Typography>
          </Box>
        </SectionCard>
      </Box>

    </Box>
  );
}

export default MemberAttendance;