import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Typography,
  Paper,
  Chip,
  MenuItem,
  TextField,
  Divider,
  Stack,
  Alert,
  CircularProgress,
} from "@mui/material";

import {
  CalendarMonthRounded,
  AccountBalanceWalletRounded,
  AccessTimeRounded,
} from "@mui/icons-material";

import { getMyProfile } from "../../../services/profileService";
import { getMyOvertimeSessions } from "../../../services/overtimeService";
import payrollService from "../../../services/payrollService";
import rewardService from "../../../services/rewardService";
import { formatCurrency } from "../../../utils/formatters";

const formatAmount = (amount) => formatCurrency(amount);

function formatDuration(minutes = 0) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${String(remainingMinutes).padStart(2, "0")}m`;
}

function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-US", {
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
      <Typography sx={{ fontSize: 13 }} color="text.secondary">
        {label}
      </Typography>

      <Typography
        color={color}
        sx={{
          whiteSpace: "nowrap",
          overflowWrap: "anywhere",
          fontSize: 13,
          fontWeight: bold ? 700 : 500,
          textAlign: "right"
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
  const [payrolls, setPayrolls] = useState([]);
  const [rewardsSummary, setRewardsSummary] = useState(null);

  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadPayslipData = async () => {
      try {
        setLoading(true);
        setError("");

        const [profileResult, overtimeResult, payrollResult, rewardResult] =
          await Promise.all([
            getMyProfile(),
            getMyOvertimeSessions(),
            payrollService.getMine().catch((payrollError) => {
              console.warn("No payroll records available:", payrollError);

              return [];
            }),
            rewardService.getMySummary().catch((rewardError) => {
              console.warn("No reward summary available:", rewardError);

              return null;
            }),
          ]);

        setProfile(profileResult);

        setOvertimeSessions(
          Array.isArray(overtimeResult) ? overtimeResult : []
        );

        setPayrolls(Array.isArray(payrollResult) ? payrollResult : []);
        setRewardsSummary(rewardResult || null);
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

    payrolls.forEach((payroll) => {
      if (!payroll?.year || !payroll?.month) return;

      months.add(
        `${payroll.year}-${String(payroll.month).padStart(2, "0")}`
      );
    });

    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [overtimeSessions, payrolls, currentMonth]);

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

  const selectedPayroll = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number);

    return (
      payrolls.find(
        (payroll) =>
          Number(payroll.year) === year && Number(payroll.month) === month
      ) || null
    );
  }, [payrolls, selectedMonth]);

  const PAYROLL_STATUS_LABELS = {
    1: "Draft",
    2: "Pending approval",
    3: "Approved",
    4: "Paid",
  };

  const hasPayroll = Boolean(selectedPayroll);

  const payrollStatusLabel = hasPayroll
    ? PAYROLL_STATUS_LABELS[Number(selectedPayroll.status)] ?? "Unknown"
    : "";

  const effectiveBasicSalary = hasPayroll
    ? Number(selectedPayroll.baseSalary || 0)
    : basicSalary;

  const effectiveOvertime = hasPayroll
    ? Number(selectedPayroll.overtimeTotal || 0)
    : overtimeSummary.totalAmount;

  const payrollOvertimeCount = Number(
    selectedPayroll?.overtimeSessionsCount || 0
  );

  const effectiveRewards = hasPayroll
    ? Number(selectedPayroll.rewardsTotal || 0)
    : Number(rewardsSummary?.totalEarned || 0);

  const effectiveDeductions = hasPayroll
    ? Number(selectedPayroll.totalDeductions || 0)
    : null;

  const effectiveNetSalary = hasPayroll
    ? Number(selectedPayroll.netSalary || 0)
    : null;

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "400px" }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, mb: 3 }}
      >
        <Box>
          <Typography variant="h3" sx={{ mb: 0.5 }}>
            My Payslip
          </Typography>

          <Typography sx={{ fontSize: 13 }} color="text.secondary">
            Review your salary information and approved overtime.
          </Typography>
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ width: { xs: "100%", sm: "auto" }, alignItems: { xs: "stretch", sm: "center" }}}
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
            slotProps={{ input: {
              startAdornment: (
                <CalendarMonthRounded
                  sx={{ color: "#64748B", mr: 1, fontSize: 19 }}
                />
              ),
            } }}
          >
            {availableMonths.map((month) => (
              <MenuItem key={month} value={month}>
                {getMonthLabel(month)}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Box>

      <Box sx={{ mb: 2.5 }}>
        <Typography variant="h5" sx={{ mb: 0.5 }}>
          Salary Overview · {getMonthLabel(selectedMonth)}
        </Typography>

        <Typography sx={{ fontSize: 13 }} color="text.secondary">
          {fullName}
        </Typography>
      </Box>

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
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}
        >
          <Box>
            <Typography sx={{ fontSize: 13, mb: 1 }}
              color="rgba(255,255,255,0.75)"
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
              {hasPayroll ? formatAmount(effectiveNetSalary) : "Not available"}
            </Typography>

            <Typography sx={{ fontSize: 12, mt: 1 }}
              color="rgba(255,255,255,0.7)"
            >
              {hasPayroll
                ? `Generated by Finance for ${getMonthLabel(selectedMonth)}.`
                : "No payroll record has been generated for this month."}
            </Typography>
          </Box>

          <Chip
            label={hasPayroll ? payrollStatusLabel : "Payroll not generated"}
            sx={{
              backgroundColor: "rgba(255,255,255,0.15)",
              color: "#FFFFFF",
              fontWeight: 600,
              px: 1,
            }}
          />
        </Box>
      </Paper>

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
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
            <AccountBalanceWalletRounded
              sx={{ color: "primary.main" }}
            />

            <Typography variant="h5">
              Earnings & Deductions
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap" }}>
            {hasPayroll ? (
              <Chip
                size="small"
                label="Live: the payslip Finance generated for this month"
                sx={{ bgcolor: "#DCFCE7", color: "#15803D", fontWeight: 700 }}
              />
            ) : (
              <>
                <Chip
                  size="small"
                  label="Live: basic salary and approved overtime"
                  sx={{ bgcolor: "#DCFCE7", color: "#15803D", fontWeight: 700 }}
                />
                <Chip
                  size="small"
                  label="No payslip generated for this month yet"
                  sx={{ bgcolor: "#F1F5F9", color: "#64748B", fontWeight: 700 }}
                />
              </>
            )}
          </Stack>

          <Typography sx={{ fontSize: 13, fontWeight: 700, mb: 0.5 }}
            color="text.secondary"
          >
            EARNINGS
          </Typography>

          <DetailRow
            label="Basic salary"
            value={
              effectiveBasicSalary !== null && effectiveBasicSalary !== undefined
                ? formatAmount(effectiveBasicSalary)
                : "Not available"
            }
          />

          <DetailRow
            label={
              hasPayroll
                ? `Approved overtime · ${payrollOvertimeCount} session${
                    payrollOvertimeCount === 1 ? "" : "s"
                  }`
                : `Approved overtime · ${formatDuration(
                    overtimeSummary.totalMinutes
                  )}`
            }
            value={
              `+${formatAmount(effectiveOvertime)}`
            }
            color="success.main"
          />

          <Divider sx={{ my: 2 }} />

          <Typography sx={{ fontSize: 13, fontWeight: 700, mb: 0.5 }}
            color="text.secondary"
          >
            OTHER PAYMENTS
          </Typography>

          <DetailRow
            label="Rewards"
            value={formatAmount(effectiveRewards)}
            color="success.main"
          />

          <Divider sx={{ my: 2 }} />

          <Typography sx={{ fontSize: 13, fontWeight: 700, mb: 0.5 }}
            color="text.secondary"
          >
            DEDUCTIONS
          </Typography>

          <DetailRow
            label="Fines and deductions"
            value={
              effectiveDeductions !== null
                ? `-${formatAmount(effectiveDeductions)}`
                : "No payslip generated yet"
            }
            color="error.main"
          />

          <Divider sx={{ my: 2 }} />

          <DetailRow
            label="Net salary"
            value={
              effectiveNetSalary !== null
                ? formatAmount(effectiveNetSalary)
                : "No payslip generated yet"
            }
            bold
          />

          <Alert
            severity="info"
            sx={{
              mt: 2,
              fontSize: 13,
              "& .MuiAlert-message": {
                lineHeight: 1.7,
              },
            }}
          >
            {hasPayroll
              ? `These figures come from the payslip Finance generated for ${getMonthLabel(
                  selectedMonth
                )}: base salary, approved overtime, rewards and fines as they stood when it was generated.`
              : "No payslip has been generated for this month yet, so this is your basic salary plus approved overtime. Finance generates the official payslip."}
          </Alert>
        </Paper>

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
          <Typography variant="h5" sx={{ mb: 2 }}>
            Salary Overview
          </Typography>

          <Box
            sx={{
              display: "flex",
              height: 12,
              borderRadius: "10px",
              overflow: "hidden",
              bgcolor: "#E2E8F0",
            }}
          >
            {effectiveBasicSalary !== null &&
              effectiveBasicSalary !== undefined &&
              Number(effectiveBasicSalary) > 0 && (
                <Box
                  sx={{
                    flex: Number(effectiveBasicSalary),
                    backgroundColor: "#17365D",
                  }}
                />
              )}

            {effectiveOvertime > 0 && (
              <Box
                sx={{
                  flex: effectiveOvertime,
                  backgroundColor: "#2563EB",
                }}
              />
            )}
          </Box>

          <Stack
            direction="row"
            spacing={2}
            useFlexGap
            sx={{ flexWrap: "wrap", mt: 1.5, mb: 3 }}
          >
            {[
              { label: "Basic Salary", color: "#17365D" },
              { label: "Approved Overtime", color: "#2563EB" },
            ].map((item) => (
              <Box
                key={item.label}
                sx={{ display: "flex", alignItems: "center", gap: 0.7 }}
              >
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: item.color,
                  }}
                />

                <Typography sx={{ fontSize: 12 }} color="text.secondary">
                  {item.label}
                </Typography>
              </Box>
            ))}
          </Stack>

          <Typography sx={{ fontSize: 13, fontWeight: 600, mb: 1.5 }}>
            {hasPayroll ? "Overtime in this payslip" : "Approved overtime details"}
          </Typography>

          {hasPayroll ? (
            payrollOvertimeCount > 0 ? (
              <Box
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
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                    {payrollOvertimeCount === 1
                      ? "1 approved session"
                      : `${payrollOvertimeCount} approved sessions`}
                  </Typography>

                  <Typography sx={{ fontSize: 12, mt: 0.5 }}
                    color="text.secondary"
                  >
                    Included when this payslip was generated.
                  </Typography>
                </Box>

                <Typography
                  sx={{ whiteSpace: "nowrap", fontSize: 13, fontWeight: 600}}
                >
                  {formatAmount(effectiveOvertime)}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ py: 4, textAlign: "center" }}>
                <AccessTimeRounded
                  sx={{
                    fontSize: 35,
                    color: "text.disabled",
                    mb: 1,
                  }}
                />

                <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                  No overtime in this payslip
                </Typography>

                <Typography sx={{ fontSize: 12, mt: 0.75 }}
                  color="text.secondary"
                >
                  This payslip was generated with no approved overtime.
                </Typography>
              </Box>
            )
          ) : selectedSessions.length > 0 ? (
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
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                    {formatDate(item.startedAt)} ·{" "}
                    {item.projectName || "Project"}
                  </Typography>

                  <Typography sx={{ fontSize: 12, mt: 0.5 }}
                    color="text.secondary"
                  >
                    {formatDuration(item.durationMinutes)}
                  </Typography>
                </Box>

                <Typography
                  sx={{ whiteSpace: "nowrap", fontSize: 13, fontWeight: 600}}
                >
                  {formatAmount(item.amount)}
                </Typography>
              </Box>
            ))
          ) : (
            <Box sx={{ py: 4, textAlign: "center" }}>
              <AccessTimeRounded
                sx={{
                  fontSize: 35,
                  color: "text.disabled",
                  mb: 1,
                }}
              />

              <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                No approved overtime
              </Typography>

              <Typography sx={{ fontSize: 12, mt: 0.75 }}
                color="text.secondary"
              >
                No approved overtime sessions were found for this month.
              </Typography>
            </Box>
          )}

          {!hasPayroll && (
            <Typography sx={{ fontSize: 12, mt: 2, lineHeight: 1.7 }}
              color="text.secondary"
            >
              Only approved overtime sessions are included. Pending and
              rejected requests are excluded.
            </Typography>
          )}
        </Paper>
      </Box>

      <Box sx={{ mt: 2.5, p: 2, borderRadius: "10px", bgcolor: "#EFF6FF" }}
      >
        <Typography sx={{ fontSize: 12 }} color="#1D4ED8">
          {hasPayroll
            ? "This is the payslip Finance generated for the month you picked. Its status shows whether it is still a draft, waiting for approval, approved or paid."
            : "No payslip has been generated for this month, so the figures above are your basic salary plus approved overtime. Finance generates the official payslip each month."}
        </Typography>
      </Box>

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