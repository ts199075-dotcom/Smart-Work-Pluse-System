import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import {
  Download,
  Visibility,
  CheckCircle,
  PaymentsOutlined,
  PendingActionsOutlined,
  AccountBalanceWalletOutlined,
  Refresh,
  RestartAlt,
  Search,
  PlaylistAddCheck,
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";
import StatCard from "../../../components/common/StatCard";
import payrollService from "../../../services/payrollService";
import { formatCurrency, formatDate } from "../../../utils/formatters";

const today = new Date();
const currentMonth = today.getMonth() + 1;
const currentYear = today.getFullYear();

// PayrollStatus in SmartWorkSpaseADL/Entities/Payroll.cs
const STATUS_META = {
  1: { label: "Draft", color: "default" },
  2: { label: "Pending approval", color: "warning" },
  3: { label: "Approved", color: "info" },
  4: { label: "Paid", color: "success" },
};

const getStatusMeta = (status) =>
  STATUS_META[Number(status)] ?? { label: "Unknown", color: "default" };

const months = Array.from({ length: 12 }, (_, index) => ({
  value: index + 1,
  label: new Date(2000, index).toLocaleString("en", { month: "long" }),
}));

const years = [currentYear, currentYear - 1, currentYear - 2];

const toNumber = (value) => Number(value || 0);

function FinancePayroll() {
  const [payroll, setPayroll] = useState([]);
  const [summary, setSummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [generateOpen, setGenerateOpen] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [busyId, setBusyId] = useState(null);

  const loadPayroll = useCallback(async () => {
    setLoading(true);

    try {
      const [list, periodSummary] = await Promise.all([
        payrollService.getAll({ year: selectedYear, month: selectedMonth }),
        payrollService.getSummary(selectedYear, selectedMonth).catch(() => null),
      ]);

      setPayroll(Array.isArray(list) ? list : []);
      setSummary(periodSummary ?? null);
      setError("");
    } catch (loadError) {
      console.error("Failed to load payroll:", loadError);

      setPayroll([]);
      setSummary(null);
      setError(loadError.message || "Failed to load payroll.");
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPayroll();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadPayroll]);

  const filteredPayroll = useMemo(
    () =>
      payroll.filter((row) => {
        const matchesSearch = String(row.employeeName || "")
          .toLowerCase()
          .includes(search.trim().toLowerCase());
        const matchesStatus =
          statusFilter === "All" ||
          getStatusMeta(row.status).label === statusFilter;

        return matchesSearch && matchesStatus;
      }),
    [payroll, search, statusFilter]
  );

  const totals = useMemo(() => {
    return filteredPayroll.reduce(
      (result, row) => ({
        net: result.net + toNumber(row.netSalary),
        paid:
          result.paid +
          (Number(row.status) === 4 ? toNumber(row.netSalary) : 0),
        waiting:
          result.waiting +
          (Number(row.status) === 2 || Number(row.status) === 3
            ? toNumber(row.netSalary)
            : 0),
        deductions: result.deductions + toNumber(row.totalDeductions),
      }),
      { net: 0, paid: 0, waiting: 0, deductions: 0 }
    );
  }, [filteredPayroll]);

  const summaryCards = [
    {
      title: "Total Net Payroll",
      value: loading ? "..." : formatCurrency(totals.net),
      subtitle: loading
        ? "Loading from the backend"
        : `${filteredPayroll.length} employee payslip(s) in ${months[selectedMonth - 1].label} ${selectedYear}`,
      icon: <AccountBalanceWalletOutlined />,
      color: "#2563EB",
      bgColor: "#EFF6FF",
    },
    {
      title: "Paid",
      value: loading ? "..." : formatCurrency(totals.paid),
      subtitle: loading
        ? "Loading from the backend"
        : summary
          ? `${summary.paidCount ?? 0} payslip(s) marked paid`
          : "Salaries already paid",
      icon: <CheckCircle />,
      color: "#059669",
      bgColor: "#ECFDF5",
    },
    {
      title: "Awaiting payment",
      value: loading ? "..." : formatCurrency(totals.waiting),
      subtitle: loading
        ? "Loading from the backend"
        : summary
          ? `${summary.pendingApprovalCount ?? 0} pending approval · ${summary.approvedCount ?? 0} approved`
          : "Pending approval or approved",
      icon: <PendingActionsOutlined />,
      color: "#D97706",
      bgColor: "#FFFBEB",
    },
    {
      title: "Deductions",
      value: loading ? "..." : formatCurrency(totals.deductions),
      subtitle: loading
        ? "Loading from the backend"
        : summary
          ? `${formatCurrency(summary.totalFines)} fines · ${formatCurrency(summary.totalAttendanceDeductions)} attendance`
          : "Fines and attendance deductions",
      icon: <PaymentsOutlined />,
      color: "#DC2626",
      bgColor: "#FEF2F2",
    },
  ];

  const openDetails = async (row) => {
    setSelectedEmployee(row);
    setDetailsLoading(true);
    setDetailsError("");

    try {
      const full = await payrollService.getById(row.id);

      setSelectedEmployee({ ...row, ...(full || {}) });
    } catch (detailsLoadError) {
      setDetailsError(
        detailsLoadError.message || "Failed to load this payslip."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const runAction = async (row, action) => {
    setBusyId(row.id);
    setMessage(null);

    try {
      if (action === "submit") {
        await payrollService.submitForApproval(row.id);
      } else if (action === "approve") {
        await payrollService.approve(row.id);
      } else {
        await payrollService.markAsPaid(row.id);
      }

      const labels = {
        submit: "sent for approval",
        approve: "approved",
        "mark-paid": "marked as paid",
      };

      setMessage({
        severity: "success",
        text: `${row.employeeName}'s ${months[row.month - 1]?.label ?? ""} payslip was ${labels[action]}.`,
      });

      await loadPayroll();
    } catch (actionError) {
      console.error(`Payroll action ${action} failed:`, actionError);

      setMessage({
        severity: "error",
        text: actionError.message || "The payroll action failed.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setMessage(null);

    try {
      const created = await payrollService.generate(selectedYear, selectedMonth);
      const createdCount = Array.isArray(created) ? created.length : 0;

      setMessage({
        severity: createdCount > 0 ? "success" : "info",
        text:
          createdCount > 0
            ? `${createdCount} payslip(s) generated for ${months[selectedMonth - 1].label} ${selectedYear}, pulling in approved overtime, unused rewards and unpaid fines.`
            : `Every employee already has a ${months[selectedMonth - 1].label} ${selectedYear} payslip, so nothing new was generated.`,
      });

      setGenerateOpen(false);
      await loadPayroll();
    } catch (generateError) {
      console.error("Payroll generation failed:", generateError);

      setMessage({
        severity: "error",
        text: generateError.message || "Payroll generation failed.",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleExport = () => {
    if (filteredPayroll.length === 0) {
      setMessage({
        severity: "warning",
        text: "There are no payroll records to export.",
      });
      return;
    }

    const headers = [
      "Employee",
      "Month",
      "Year",
      "Base Salary",
      "Overtime",
      "Rewards",
      "Gross",
      "Fines",
      "Attendance Deductions",
      "Total Deductions",
      "Net Salary",
      "Status",
    ];

    const rows = filteredPayroll.map((row) => [
      row.employeeName,
      row.month,
      row.year,
      row.baseSalary,
      row.overtimeTotal,
      row.rewardsTotal,
      row.grossSalary,
      row.finesTotal,
      row.attendanceDeductions,
      row.totalDeductions,
      row.netSalary,
      getStatusMeta(row.status).label,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Finance-Payroll-${selectedMonth}-${selectedYear}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setMessage({ severity: "success", text: "Payroll CSV exported." });
  };

  const renderRowAction = (row) => {
    const status = Number(row.status);
    const busy = busyId === row.id;

    if (status === 1) {
      return (
        <Button
          size="small"
          variant="outlined"
          disabled={busy}
          onClick={() => runAction(row, "submit")}
          sx={{ textTransform: "none", fontWeight: 600, whiteSpace: "nowrap" }}
        >
          Submit
        </Button>
      );
    }

    if (status === 2) {
      return (
        <Button
          size="small"
          variant="outlined"
          color="success"
          disabled={busy}
          onClick={() => runAction(row, "approve")}
          sx={{ textTransform: "none", fontWeight: 600, whiteSpace: "nowrap" }}
        >
          Approve
        </Button>
      );
    }

    if (status === 3) {
      return (
        <Button
          size="small"
          variant="contained"
          color="success"
          disabled={busy}
          onClick={() => runAction(row, "mark-paid")}
          sx={{ textTransform: "none", fontWeight: 600, whiteSpace: "nowrap" }}
        >
          Mark paid
        </Button>
      );
    }

    return (
      <Typography variant="caption" color="text.secondary">
        Paid
      </Typography>
    );
  };

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      <PageHeader
        title="Payroll"
        subtitle="Generate monthly payroll, approve it and mark it paid."
        action={
          <Stack direction="row" spacing={1.5} sx={{ flexWrap: "wrap", rowGap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={loadPayroll}
              disabled={loading}
              sx={{ textTransform: "none", borderRadius: 2 }}
            >
              Refresh
            </Button>

            <Button
              variant="outlined"
              startIcon={<Download />}
              onClick={handleExport}
              sx={{ textTransform: "none", borderRadius: 2 }}
            >
              Export CSV
            </Button>

            <Button
              variant="contained"
              startIcon={<PlaylistAddCheck />}
              onClick={() => setGenerateOpen(true)}
              sx={{
                bgcolor: "#17365D",
                textTransform: "none",
                borderRadius: 2,
                px: 2.5,
                py: 1.2,
                fontWeight: 700,
                "&:hover": { bgcolor: "#102A4C" },
              }}
            >
              Generate payroll
            </Button>
          </Stack>
        }
      />

      {message && (
        <Alert
          severity={message.severity}
          onClose={() => setMessage(null)}
          sx={{ mb: 3, borderRadius: 2 }}
        >
          {message.text}
        </Alert>
      )}

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 2 }}
          action={
            <Button
              size="small"
              startIcon={<RestartAlt />}
              onClick={loadPayroll}
              sx={{ textTransform: "none", color: "inherit" }}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        Live data from <strong>GET /api/Payroll</strong>. Generating a month
        pulls in approved overtime, rewards not yet in a payroll and unpaid
        fines for that month, then moves each payslip Draft → Pending approval
        → Approved → Paid.
      </Alert>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: 2,
          mb: 3,
          width: "100%",
          alignItems: "stretch",
        }}
      >
        {summaryCards.map((card) => (
          <StatCard
            key={card.title}
            title={card.title}
            value={card.value}
            subtitle={card.subtitle}
            icon={card.icon}
            color={card.color}
            bgColor={card.bgColor}
            sx={{
              width: "100%",
              minWidth: 0,
              minHeight: 140,
              p: 3,

              "& > .MuiStack-root": {
                width: "100%",
                height: "100%",
                justifyContent: "space-between",
                gap: 1,
              },

              "& > .MuiStack-root > .MuiBox-root": {
                flex: 1,
                minWidth: 0,
              },

              "& .MuiAvatar-root": {
                width: 58,
                height: 58,
                fontSize: 30,
              },

              "& .MuiTypography-h4": {
                fontSize: {
                  md: "1.35rem",
                  lg: "1.6rem",
                  xl: "1.8rem",
                },
                fontWeight: 800,
                lineHeight: 1.4,
                whiteSpace: "nowrap",
              },

              "& .MuiTypography-root": {
                overflowWrap: "break-word",
              },
            }}
          />
        ))}
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 2.5 },
          mb: 3,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
        }}
      >
        <Box sx={{ mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }} color="#17365D">
            Payroll period
          </Typography>
          <Typography variant="body2" color="text.secondary">
            The list, the summary cards and generation all follow the month and
            year below.
          </Typography>
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "1fr 1fr 1.6fr 1fr",
            },
            gap: 2,
          }}
        >
          <FormControl fullWidth size="small">
            <InputLabel>Month</InputLabel>
            <Select
              value={selectedMonth}
              label="Month"
              onChange={(event) => setSelectedMonth(Number(event.target.value))}
            >
              {months.map((month) => (
                <MenuItem key={month.value} value={month.value}>
                  {month.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Year</InputLabel>
            <Select
              value={selectedYear}
              label="Year"
              onChange={(event) => setSelectedYear(Number(event.target.value))}
            >
              {years.map((year) => (
                <MenuItem key={year} value={year}>
                  {year}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            fullWidth
            size="small"
            label="Search employee"
            placeholder="Enter employee name..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" color="action" />
                  </InputAdornment>
                ),
              },
            }}
          />

          <FormControl fullWidth size="small">
            <InputLabel>Status</InputLabel>
            <Select
              value={statusFilter}
              label="Status"
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <MenuItem value="All">All</MenuItem>
              <MenuItem value="Draft">Draft</MenuItem>
              <MenuItem value="Pending approval">Pending approval</MenuItem>
              <MenuItem value="Approved">Approved</MenuItem>
              <MenuItem value="Paid">Paid</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            p: { xs: 2, sm: 2.5 },
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Stack
            spacing={1}
            sx={{
              flexDirection: { xs: "column", sm: "row" },
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", sm: "center" },
            }}
          >
            <Box>
              <Typography sx={{ fontWeight: 800 }} color="#17365D">
                Payroll records
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {loading
                  ? "Loading payroll from the backend..."
                  : `${filteredPayroll.length} payslip(s) for ${months[selectedMonth - 1].label} ${selectedYear}`}
              </Typography>
            </Box>

            {summary && !loading && (
              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 1 }}>
                <Chip
                  size="small"
                  label={`${summary.totalEmployees ?? 0} employees`}
                  sx={{ height: 24, fontWeight: 700, borderRadius: 1.5 }}
                />
                <Chip
                  size="small"
                  label={`${formatCurrency(summary.totalNetSalary)} net`}
                  sx={{
                    height: 24,
                    fontWeight: 700,
                    borderRadius: 1.5,
                    color: "#1D4ED8",
                    bgcolor: "#DBEAFE",
                  }}
                />
              </Stack>
            )}
          </Stack>
        </Box>

        <TableContainer>
          <Table sx={{ minWidth: 1000 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F5F7FB" }}>
                {[
                  "Employee",
                  "Base salary",
                  "Overtime",
                  "Rewards",
                  "Fines",
                  "Net salary",
                  "Status",
                  "Actions",
                ].map((heading) => (
                  <TableCell
                    key={heading}
                    align={heading === "Actions" ? "right" : "left"}
                    sx={{
                      fontWeight: 700,
                      color: "#17365D",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <Stack spacing={1.5} sx={{ alignItems: "center" }}>
                      <CircularProgress size={26} />
                      <Typography color="text.secondary" variant="body2">
                        Loading payroll...
                      </Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                filteredPayroll.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell>
                      <Typography sx={{ fontWeight: 600 }} color="#17365D">
                        {row.employeeName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.rewardsCount ?? 0} reward(s) ·{" "}
                        {row.overtimeSessionsCount ?? 0} overtime ·{" "}
                        {row.finesCount ?? 0} fine(s)
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {formatCurrency(row.baseSalary)}
                    </TableCell>

                    <TableCell sx={{ whiteSpace: "nowrap", color: "#059669" }}>
                      +{formatCurrency(row.overtimeTotal)}
                    </TableCell>

                    <TableCell sx={{ whiteSpace: "nowrap", color: "#059669" }}>
                      +{formatCurrency(row.rewardsTotal)}
                    </TableCell>

                    <TableCell sx={{ whiteSpace: "nowrap", color: "#DC2626" }}>
                      -{formatCurrency(row.finesTotal)}
                    </TableCell>

                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <Typography sx={{ fontWeight: 700 }} color="#17365D">
                        {formatCurrency(row.netSalary)}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        variant="outlined"
                        color={getStatusMeta(row.status).color}
                        label={getStatusMeta(row.status).label}
                      />
                    </TableCell>

                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ justifyContent: "flex-end", alignItems: "center" }}
                      >
                        <Button
                          size="small"
                          startIcon={<Visibility fontSize="small" />}
                          onClick={() => openDetails(row)}
                          sx={{ textTransform: "none" }}
                        >
                          View
                        </Button>

                        {renderRowAction(row)}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}

              {!loading && !error && filteredPayroll.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary" sx={{ mb: 1 }}>
                      {payroll.length === 0
                        ? `No payroll for ${months[selectedMonth - 1].label} ${selectedYear} yet. Generate it to create one payslip per employee.`
                        : "No payslip matches this search or status filter."}
                    </Typography>

                    {payroll.length === 0 && (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<PlaylistAddCheck />}
                        onClick={() => setGenerateOpen(true)}
                        sx={{ textTransform: "none" }}
                      >
                        Generate {months[selectedMonth - 1].label} payroll
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Generate payroll for the selected period */}
      <Dialog
        open={generateOpen}
        onClose={() => (generating ? null : setGenerateOpen(false))}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 800, color: "#17365D", pb: 1 }}>
          Generate payroll?
        </DialogTitle>

        <DialogContent dividers>
          <Typography sx={{ fontSize: 13 }} color="text.secondary">
            POST /api/Payroll/generate creates one payslip per employee for{" "}
            <strong>
              {months[selectedMonth - 1].label} {selectedYear}
            </strong>
            . Employees who already have one for that month are skipped, so it
            is safe to run twice.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={() => setGenerateOpen(false)}
            disabled={generating}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={generating}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              bgcolor: "#17365D",
              "&:hover": { bgcolor: "#102A4C" },
            }}
          >
            {generating ? "Generating..." : "Generate"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* One payslip in full - GET /api/Payroll/{id} */}
      <Dialog
        open={Boolean(selectedEmployee)}
        onClose={() => setSelectedEmployee(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 800, color: "#17365D", pb: 1 }}>
          {selectedEmployee?.employeeName} ·{" "}
          {selectedEmployee?.month &&
            months[selectedEmployee.month - 1]?.label}{" "}
          {selectedEmployee?.year}
        </DialogTitle>

        <DialogContent dividers>
          {detailsLoading && (
            <Stack spacing={1.5} sx={{ alignItems: "center", py: 3 }}>
              <CircularProgress size={24} />
              <Typography variant="body2" color="text.secondary">
                Loading the payslip...
              </Typography>
            </Stack>
          )}

          {detailsError && <Alert severity="error">{detailsError}</Alert>}

          {selectedEmployee && !detailsLoading && (
            <Stack spacing={1.2}>
              {[
                ["Base salary", formatCurrency(selectedEmployee.baseSalary)],
                ["Overtime", formatCurrency(selectedEmployee.overtimeTotal)],
                ["Rewards", formatCurrency(selectedEmployee.rewardsTotal)],
                ["Gross salary", formatCurrency(selectedEmployee.grossSalary)],
                ["Fines", formatCurrency(selectedEmployee.finesTotal)],
                [
                  "Attendance deductions",
                  formatCurrency(selectedEmployee.attendanceDeductions),
                ],
                [
                  "Total deductions",
                  formatCurrency(selectedEmployee.totalDeductions),
                ],
              ].map(([label, value]) => (
                <Box
                  key={label}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 2,
                  }}
                >
                  <Typography sx={{ fontSize: 13 }} color="text.secondary">
                    {label}
                  </Typography>
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                    {value}
                  </Typography>
                </Box>
              ))}

              <Divider />

              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                <Typography sx={{ fontWeight: 800 }} color="#17365D">
                  Net salary
                </Typography>
                <Typography sx={{ fontWeight: 800 }} color="#17365D">
                  {formatCurrency(selectedEmployee.netSalary)}
                </Typography>
              </Box>

              <Divider />

              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                <Typography sx={{ fontSize: 13 }} color="text.secondary">
                  Status
                </Typography>
                <Chip
                  size="small"
                  variant="outlined"
                  color={getStatusMeta(selectedEmployee.status).color}
                  label={getStatusMeta(selectedEmployee.status).label}
                />
              </Box>

              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                <Typography sx={{ fontSize: 13 }} color="text.secondary">
                  Generated
                </Typography>
                <Typography sx={{ fontSize: 13 }}>
                  {formatDate(selectedEmployee.createdAt)}
                </Typography>
              </Box>

              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                <Typography sx={{ fontSize: 13 }} color="text.secondary">
                  Approved
                </Typography>
                <Typography sx={{ fontSize: 13 }}>
                  {selectedEmployee.approvedAt
                    ? formatDate(selectedEmployee.approvedAt)
                    : "—"}
                </Typography>
              </Box>

              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                <Typography sx={{ fontSize: 13 }} color="text.secondary">
                  Paid
                </Typography>
                <Typography sx={{ fontSize: 13 }}>
                  {selectedEmployee.paidAt
                    ? formatDate(selectedEmployee.paidAt)
                    : "—"}
                </Typography>
              </Box>
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            onClick={() => setSelectedEmployee(null)}
            sx={{ textTransform: "none" }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default FinancePayroll;
