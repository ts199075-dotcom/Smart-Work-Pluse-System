import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Typography,
  Paper,
  Button,
  Chip,
  MenuItem,
  TextField,
  Divider,
  Stack,
  Alert,
  CircularProgress,
} from "@mui/material";

import {
  DownloadRounded,
  CalendarMonthRounded,
  AccountBalanceWalletRounded,
  AccessTimeRounded,
} from "@mui/icons-material";

import { getMyProfile } from "../../../services/profileService";
import { getMyOvertimeSessions } from "../../../services/overtimeService";

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const formatAmount = (amount) => `EGP ${formatMoney(amount)}`;

function formatDuration(minutes = 0) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${String(remainingMinutes).padStart(2, "0")}m`;
}

function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getMonthKey(date) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return null;

  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function getMonthLabel(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);

  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function getStatus(status) {
  if (typeof status === "string") {
    const normalized = status.toLowerCase();

    if (normalized === "approved") return "Approved";
    if (normalized === "rejected") return "Rejected";

    return "Pending";
  }

  switch (status) {
    case 1:
      return "Approved";
    case 2:
      return "Rejected";
    default:
      return "Pending";
  }
}

function DetailRow({
  label,
  value,
  color = "text.primary",
  bold = false,
}) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 2,
        py: 1.2,
        width: "100%",
      }}
    >
      <Typography fontSize={13} color="text.secondary">
        {label}
      </Typography>

      <Typography
        fontSize={13}
        fontWeight={bold ? 700 : 500}
        color={color}
        textAlign="right"
        sx={{
          whiteSpace: "nowrap",
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

function MemberPayslip() {
  const currentMonth = getMonthKey(new Date());

  const [profile, setProfile] = useState(null);
  const [overtimeSessions, setOvertimeSessions] = useState([]);

  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPayslipData = async () => {
      try {
        setLoading(true);
        setError("");

        const [profileResult, overtimeResult] = await Promise.all([
          getMyProfile(),
          getMyOvertimeSessions(),
        ]);

        setProfile(profileResult);

        setOvertimeSessions(
          Array.isArray(overtimeResult) ? overtimeResult : []
        );
      } catch (err) {
        console.error("Failed to load payslip information:", err);

        setError(
          err.message || "Failed to load salary information."
        );
      } finally {
        setLoading(false);
      }
    };

    loadPayslipData();
  }, []);

  const fullName =
    profile?.fullName ??
    profile?.FullName ??
    "Employee";

  const basicSalary =
    profile?.basicSalary ?? profile?.BasicSalary ?? null;

  const availableMonths = useMemo(() => {
    const months = new Set([currentMonth]);

    overtimeSessions.forEach((session) => {
      const month = getMonthKey(session.startedAt);

      if (month) {
        months.add(month);
      }
    });

    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [overtimeSessions, currentMonth]);

  const selectedSessions = useMemo(() => {
    return overtimeSessions.filter((session) => {
      const sessionMonth = getMonthKey(session.startedAt);

      return (
        sessionMonth === selectedMonth &&
        getStatus(session.status) === "Approved"
      );
    });
  }, [overtimeSessions, selectedMonth]);

  const overtimeSummary = useMemo(() => {
    return selectedSessions.reduce(
      (result, session) => ({
        totalAmount: result.totalAmount + Number(session.amount || 0),
        totalMinutes:
          result.totalMinutes + Number(session.durationMinutes || 0),
      }),
      {
        totalAmount: 0,
        totalMinutes: 0,
      }
    );
  }, [selectedSessions]);

  const handleDownload = () => {
    window.print();
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={3}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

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
          <Typography variant="h3" mb={0.5}>
            My Payslip
          </Typography>

          <Typography fontSize={13} color="text.secondary">
            Review your salary information and approved overtime.
          </Typography>
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          alignItems={{ xs: "stretch", sm: "center" }}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          <TextField
            select
            size="small"
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
            sx={{
              minWidth: 190,
              backgroundColor: "#FFFFFF",
              borderRadius: "10px",
            }}
            InputProps={{
              startAdornment: (
                <CalendarMonthRounded
                  sx={{ color: "#64748B", mr: 1, fontSize: 19 }}
                />
              ),
            }}
          >
            {availableMonths.map((month) => (
              <MenuItem key={month} value={month}>
                {getMonthLabel(month)}
              </MenuItem>
            ))}
          </TextField>

          <Button
            variant="contained"
            startIcon={<DownloadRounded />}
            onClick={handleDownload}
          >
            Download PDF
          </Button>
        </Stack>
      </Box>

      {/* Payslip Information */}
      <Box mb={2.5}>
        <Typography variant="h5" mb={0.5}>
          Salary Overview · {getMonthLabel(selectedMonth)}
        </Typography>

        <Typography fontSize={12} color="text.secondary">
          {fullName}
        </Typography>
      </Box>

      {/* Net Salary Card */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          mb: 3,
          borderRadius: "14px",
          backgroundColor: "#17365D",
          color: "#FFFFFF",
        }}
      >
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={2}
        >
          <Box>
            <Typography
              fontSize={13}
              color="rgba(255,255,255,0.75)"
              mb={1}
            >
              Net salary
            </Typography>

            <Typography
              sx={{
                fontSize: { xs: 27, sm: 34 },
                fontWeight: 700,
                letterSpacing: "-0.5px",
              }}
            >
              Not available
            </Typography>

            <Typography
              fontSize={11}
              color="rgba(255,255,255,0.7)"
              mt={1}
            >
              No payroll record has been generated for this month.
            </Typography>
          </Box>

          <Chip
            label="Payroll not generated"
            sx={{
              backgroundColor: "rgba(255,255,255,0.15)",
              color: "#FFFFFF",
              fontWeight: 600,
              px: 1,
            }}
          />
        </Box>
      </Paper>

      {/* Salary Breakdown */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "repeat(2, minmax(0, 1fr))",
          },
          gap: 2,
          alignItems: "start",
        }}
      >
        {/* Earnings and Deductions */}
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
          <Box display="flex" alignItems="center" gap={1} mb={2}>
            <AccountBalanceWalletRounded
              sx={{ color: "primary.main" }}
            />

            <Typography variant="h5">
              Earnings & Deductions
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} mb={2} flexWrap="wrap">
            <Chip
              size="small"
              label="Live: basic salary and approved overtime"
              sx={{ bgcolor: "#DCFCE7", color: "#15803D", fontWeight: 700 }}
            />
            <Chip
              size="small"
              label="Preview: rewards, fines and net salary"
              sx={{ bgcolor: "#F1F5F9", color: "#64748B", fontWeight: 700 }}
            />
          </Stack>

          <Typography
            fontSize={12}
            fontWeight={700}
            color="text.secondary"
            mb={0.5}
          >
            EARNINGS
          </Typography>

          <DetailRow
            label="Basic salary"
            value={
              basicSalary !== null && basicSalary !== undefined
                ? formatAmount(basicSalary)
                : "Not available"
            }
          />

          <DetailRow
            label={`Approved overtime · ${formatDuration(
              overtimeSummary.totalMinutes
            )}`}
            value={
              `+${formatAmount(overtimeSummary.totalAmount)}`
            }
            color="success.main"
          />

          <Divider sx={{ my: 2 }} />

          <Typography
            fontSize={12}
            fontWeight={700}
            color="text.secondary"
            mb={0.5}
          >
            OTHER PAYMENTS
          </Typography>

          <DetailRow
            label="Rewards"
            value="Not available"
          />

          <Divider sx={{ my: 2 }} />

          <Typography
            fontSize={12}
            fontWeight={700}
            color="text.secondary"
            mb={0.5}
          >
            DEDUCTIONS
          </Typography>

          <DetailRow
            label="Fines and deductions"
            value="Not available"
          />

          <Divider sx={{ my: 2 }} />

          <DetailRow
            label="Net salary"
            value="Not available"
            bold
          />

          <Alert
            severity="info"
            sx={{
              mt: 2,
              fontSize: 12,
              "& .MuiAlert-message": {
                lineHeight: 1.7,
              },
            }}
          >
            The final salary breakdown will be available once payroll
            records are generated.
          </Alert>
        </Paper>

        {/* How It Adds Up */}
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
          <Typography variant="h5" mb={2}>
            Salary Overview
          </Typography>

          {/* Salary Composition */}
          <Box
            display="flex"
            height={12}
            borderRadius={10}
            overflow="hidden"
            bgcolor="#E2E8F0"
          >
            {basicSalary !== null &&
              basicSalary !== undefined &&
              Number(basicSalary) > 0 && (
                <Box
                  sx={{
                    flex: Number(basicSalary),
                    backgroundColor: "#17365D",
                  }}
                />
              )}

            {overtimeSummary.totalAmount > 0 && (
              <Box
                sx={{
                  flex: overtimeSummary.totalAmount,
                  backgroundColor: "#2563EB",
                }}
              />
            )}
          </Box>

          {/* Legend */}
          <Stack
            direction="row"
            spacing={2}
            flexWrap="wrap"
            useFlexGap
            mt={1.5}
            mb={3}
          >
            {[
              { label: "Basic Salary", color: "#17365D" },
              { label: "Approved Overtime", color: "#2563EB" },
            ].map((item) => (
              <Box
                key={item.label}
                display="flex"
                alignItems="center"
                gap={0.7}
              >
                <Box
                  width={8}
                  height={8}
                  borderRadius="50%"
                  bgcolor={item.color}
                />

                <Typography fontSize={11} color="text.secondary">
                  {item.label}
                </Typography>
              </Box>
            ))}
          </Stack>

          <Typography fontSize={13} fontWeight={600} mb={1.5}>
            Approved overtime details
          </Typography>

          {selectedSessions.length > 0 ? (
            selectedSessions.map((item) => (
              <Box
                key={item.id}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 2,
                  py: 1.5,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                  width: "100%",
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography fontSize={12} fontWeight={600}>
                    {formatDate(item.startedAt)} ·{" "}
                    {item.projectName || "Project"}
                  </Typography>

                  <Typography
                    fontSize={11}
                    color="text.secondary"
                    mt={0.5}
                  >
                    {formatDuration(item.durationMinutes)}
                  </Typography>
                </Box>

                <Typography
                  fontSize={12}
                  fontWeight={600}
                  sx={{ whiteSpace: "nowrap" }}
                >
                  {formatAmount(item.amount)}
                </Typography>
              </Box>
            ))
          ) : (
            <Box py={4} textAlign="center">
              <AccessTimeRounded
                sx={{
                  fontSize: 35,
                  color: "text.disabled",
                  mb: 1,
                }}
              />

              <Typography fontSize={13} fontWeight={600}>
                No approved overtime
              </Typography>

              <Typography
                fontSize={11}
                color="text.secondary"
                mt={0.75}
              >
                No approved overtime sessions were found for this month.
              </Typography>
            </Box>
          )}

          <Typography
            fontSize={11}
            color="text.secondary"
            mt={2}
            lineHeight={1.7}
          >
            Only approved overtime sessions are included. Pending and
            rejected requests are excluded.
          </Typography>
        </Paper>
      </Box>

      {/* Information Notice */}
      <Box
        mt={2.5}
        p={2}
        borderRadius="10px"
        bgcolor="#EFF6FF"
      >
        <Typography fontSize={11} color="#1D4ED8">
          Your basic salary and approved overtime are retrieved from
          available employee records. Full payslip details will appear
          when the payroll system generates monthly records.
        </Typography>
      </Box>

      {/* Print Styles */}
      <Box
        sx={{
          "@media print": {
            "& .MuiButton-root": {
              display: "none",
            },
            "& .MuiPaper-root": {
              breakInside: "avoid",
              boxShadow: "none",
            },
          },
        }}
      />
    </Box>
  );
}

export default MemberPayslip;