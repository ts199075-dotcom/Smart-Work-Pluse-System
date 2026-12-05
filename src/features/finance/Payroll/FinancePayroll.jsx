import { useEffect, useMemo, useState } from "react";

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
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";
import { formatCurrency } from "../../../utils/formatters";
import StatCard from "../../../components/common/StatCard";

const currentDate = new Date();
const currentMonth = currentDate.getMonth() + 1;
const currentYear = currentDate.getFullYear();

const PREVIEW_PAYROLL = [
  { id: 1, name: "Ahmed Mohamed", department: "Development", basicSalary: 12000, overtime: 1500, rewards: 500, fines: 200, status: "Paid" },
  { id: 2, name: "Sara Ali", department: "Human Resources", basicSalary: 10000, overtime: 800, rewards: 700, fines: 0, status: "Pending" },
  { id: 3, name: "Omar Hassan", department: "Finance", basicSalary: 14000, overtime: 1200, rewards: 1000, fines: 300, status: "Paid" },
  { id: 4, name: "Mariam Samir", department: "Marketing", basicSalary: 9500, overtime: 500, rewards: 300, fines: 100, status: "Pending" },
  { id: 5, name: "Youssef Adel", department: "Development", basicSalary: 15000, overtime: 2000, rewards: 1200, fines: 500, status: "Paid" },
  { id: 6, name: "Nour Ahmed", department: "Sales", basicSalary: 11000, overtime: 900, rewards: 400, fines: 0, status: "Pending" },
  { id: 7, name: "Karim Mostafa", department: "Operations", basicSalary: 12500, overtime: 700, rewards: 600, fines: 250, status: "Paid" },
].map((employee) => ({
  ...employee,
  month: currentMonth,
  year: currentYear,
}));

const getNetSalary = (employee) =>
  employee.basicSalary + employee.overtime + employee.rewards - employee.fines;

const months = Array.from({ length: 12 }, (_, index) => ({
  value: index + 1,
  label: new Date(2000, index).toLocaleString("en", { month: "long" }),
}));

function FinancePayroll() {
  const [payroll, setPayroll] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [message, setMessage] = useState(null);

  // Same shape a backend call will have. Swap the mock for the payroll
  // endpoint when it exists.
  const loadPayroll = async () => {
    setLoading(true);

    try {
      const response = await Promise.resolve(PREVIEW_PAYROLL);

      setPayroll(Array.isArray(response) ? response : []);
      setError("");
    } catch (loadError) {
      console.error("Failed to load payroll:", loadError);

      setPayroll([]);
      setError(loadError.message || "Failed to load payroll.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPayroll();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const departments = useMemo(
    () => ["All", ...new Set(payroll.map((employee) => employee.department))],
    [payroll]
  );

  const filteredPayroll = useMemo(
    () =>
      payroll.filter((employee) => {
        const matchesSearch = employee.name
          .toLowerCase()
          .includes(search.trim().toLowerCase());
        const matchesDepartment =
          departmentFilter === "All" || employee.department === departmentFilter;
        const matchesStatus =
          statusFilter === "All" || employee.status === statusFilter;
        const matchesMonth = employee.month === Number(selectedMonth);
        const matchesYear = employee.year === Number(selectedYear);

        return matchesSearch && matchesDepartment && matchesStatus && matchesMonth && matchesYear;
      }),
    [payroll, search, departmentFilter, statusFilter, selectedMonth, selectedYear]
  );

  const totalPayroll = filteredPayroll.reduce((sum, employee) => sum + getNetSalary(employee), 0);

  const paidAmount = filteredPayroll
    .filter((employee) => employee.status === "Paid")
    .reduce((sum, employee) => sum + getNetSalary(employee), 0);

  const pendingAmount = filteredPayroll
    .filter((employee) => employee.status === "Pending")
    .reduce((sum, employee) => sum + getNetSalary(employee), 0);

  const totalFines = filteredPayroll.reduce((sum, employee) => sum + employee.fines, 0);

  const handleMarkAsPaid = (id) => {
    const employee = payroll.find((item) => item.id === id);
    if (!employee || employee.status === "Paid") return;

    setPayroll((previous) =>
      previous.map((item) => item.id === id ? { ...item, status: "Paid" } : item)
    );

    setSelectedEmployee((previous) =>
      previous?.id === id ? { ...previous, status: "Paid" } : previous
    );

    setMessage({
      severity: "success",
      text: `Preview only: ${employee.name}'s payment was not saved.`,
    });
  };

  const handleExport = () => {
    if (filteredPayroll.length === 0) {
      setMessage({ severity: "warning", text: "There are no payroll records to export." });
      return;
    }

    const headers = [
      "Employee", "Department", "Basic Salary", "Overtime",
      "Rewards", "Fines", "Net Salary", "Status", "Month", "Year",
    ];

    const rows = filteredPayroll.map((employee) => [
      employee.name,
      employee.department,
      employee.basicSalary,
      employee.overtime,
      employee.rewards,
      employee.fines,
      getNetSalary(employee),
      employee.status,
      employee.month,
      employee.year,
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Finance-Payroll-${selectedMonth}-${selectedYear}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setMessage({ severity: "success", text: "Payroll CSV exported successfully." });
  };

  const summaryCards = [
    {
      title: "Total Payroll",
      value: loading ? "..." : formatCurrency(totalPayroll),
      subtitle: loading ? "Loading from the backend" : "Total net payroll amount",
      icon: <AccountBalanceWalletOutlined />,
      color: "#2563EB",
      bgColor: "#EFF6FF",
    },
    {
      title: "Paid",
      value: loading ? "..." : formatCurrency(paidAmount),
      subtitle: loading ? "Loading from the backend" : "Salaries already paid",
      icon: <CheckCircle />,
      color: "#059669",
      bgColor: "#ECFDF5",
    },
    {
      title: "Pending",
      value: loading ? "..." : formatCurrency(pendingAmount),
      subtitle: loading ? "Loading from the backend" : "Awaiting payment",
      icon: <PendingActionsOutlined />,
      color: "#D97706",
      bgColor: "#FFFBEB",
    },
    {
      title: "Fines",
      value: loading ? "..." : formatCurrency(totalFines),
      subtitle: loading ? "Loading from the backend" : "Employee deductions in this view",
      icon: <PaymentsOutlined />,
      color: "#DC2626",
      bgColor: "#FEF2F2",
    },
  ];

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      <PageHeader
        title="Payroll"
        subtitle="Review monthly payroll and track payment status."
        action={
          <Stack direction="row" spacing={1.5}>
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
              variant="contained"
              startIcon={<Download />}
              onClick={handleExport}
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
              Export CSV
            </Button>
          </Stack>
        }
      />

      {message && (
        <Alert severity={message.severity} onClose={() => setMessage(null)} sx={{ mb: 3, borderRadius: 2 }}>
          {message.text}
        </Alert>
      )}

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        Waiting on the backend: the payroll table exists in the backend but no
        endpoint exposes it yet, so this page stays on preview data.
      </Alert>

     {/* Summary Statistics */}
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
      <Paper elevation={0} sx={{ p: { xs: 2, sm: 2.5 }, mb: 3, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Box sx={{ mb: 2 }}>
          <Typography variant="h6" fontWeight={800} color="#17365D">
            Payroll Filters
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Filter payroll records by month, year, employee, department, or status.
          </Typography>
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "1.2fr 1fr 1.4fr 1.2fr 1fr",
            },
            gap: 2,
          }}
        >
          <FormControl fullWidth size="small">
            <InputLabel>Month</InputLabel>
            <Select value={selectedMonth} label="Month" onChange={(event) => setSelectedMonth(event.target.value)}>
              {months.map((month) => (
                <MenuItem key={month.value} value={month.value}>{month.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Year</InputLabel>
            <Select value={selectedYear} label="Year" onChange={(event) => setSelectedYear(event.target.value)}>
              {[currentYear, currentYear - 1, currentYear - 2].map((year) => (
                <MenuItem key={year} value={year}>{year}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            fullWidth
            size="small"
            label="Search Employee"
            placeholder="Enter employee name..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" color="action" />
                </InputAdornment>
              ),
            }}
          />

          <FormControl fullWidth size="small">
            <InputLabel>Department</InputLabel>
            <Select value={departmentFilter} label="Department" onChange={(event) => setDepartmentFilter(event.target.value)}>
              {departments.map((department) => (
                <MenuItem key={department} value={department}>{department}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Status</InputLabel>
            <Select value={statusFilter} label="Status" onChange={(event) => setStatusFilter(event.target.value)}>
              <MenuItem value="All">All</MenuItem>
              <MenuItem value="Paid">Paid</MenuItem>
              <MenuItem value="Pending">Pending</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Paper>

      <Paper elevation={0} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 3, overflow: "hidden" }}>
        <Box sx={{ p: { xs: 2, sm: 2.5 }, borderBottom: "1px solid", borderColor: "divider" }}>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }} spacing={1}>
            <Box>
              <Typography variant="h6" fontWeight={800} color="#17365D">Monthly Payroll</Typography>
              <Typography variant="body2" color="text.secondary">
                Review employee payment records and payslips.
              </Typography>
            </Box>
            <Chip label={`${filteredPayroll.length} Employees`} color="primary" variant="outlined" size="small" />
          </Stack>
        </Box>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 1100 }}>
            <TableHead sx={{ bgcolor: "#F8FAFC" }}>
              <TableRow>
                {["Employee", "Department", "Basic Salary", "Overtime", "Rewards", "Fines", "Net Salary", "Status", "Actions"].map((heading) => (
                  <TableCell key={heading} sx={{ fontWeight: 700, color: "#17365D", whiteSpace: "nowrap" }}>
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <Stack alignItems="center" spacing={1.5}>
                      <CircularProgress size={26} />

                      <Typography color="text.secondary" variant="body2">
                        Loading payroll...
                      </Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              )}

              {!loading && error && (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 5 }}>
                    <Alert
                      severity="error"
                      sx={{ mb: 2, textAlign: "left", borderRadius: 2 }}
                    >
                      {error}
                    </Alert>

                    <Button
                      size="small"
                      startIcon={<RestartAlt />}
                      onClick={loadPayroll}
                      sx={{ textTransform: "none" }}
                    >
                      Retry
                    </Button>
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                !error &&
                filteredPayroll.map((employee) => (
                <TableRow key={employee.id} hover>
                  <TableCell>
                    <Typography fontWeight={600} color="#17365D">{employee.name}</Typography>
                  </TableCell>
                  <TableCell><Typography variant="body2">{employee.department}</Typography></TableCell>
                  <TableCell>{formatCurrency(employee.basicSalary)}</TableCell>
                  <TableCell>{formatCurrency(employee.overtime)}</TableCell>
                  <TableCell><Typography color="success.main" fontWeight={600}>{formatCurrency(employee.rewards)}</Typography></TableCell>
                  <TableCell><Typography color="error.main" fontWeight={600}>{formatCurrency(employee.fines)}</Typography></TableCell>
                  <TableCell><Typography fontWeight={800} color="#17365D">{formatCurrency(getNetSalary(employee))}</Typography></TableCell>
                  <TableCell>
                    <Chip label={employee.status} size="small" color={employee.status === "Paid" ? "success" : "warning"} variant="outlined" sx={{ fontWeight: 600 }} />
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Button size="small" variant="outlined" startIcon={<Visibility />} onClick={() => setSelectedEmployee(employee)} sx={{ textTransform: "none", borderRadius: 2, whiteSpace: "nowrap" }}>
                        Details
                      </Button>
                      {employee.status === "Pending" && (
                        <Button size="small" variant="contained" onClick={() => handleMarkAsPaid(employee.id)} sx={{ textTransform: "none", borderRadius: 2, bgcolor: "#059669", whiteSpace: "nowrap", "&:hover": { bgcolor: "#047857" } }}>
                          Pay
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}

              {!loading && !error && filteredPayroll.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} align="center">
                    <Box sx={{ py: 5 }}>
                      <PaymentsOutlined sx={{ fontSize: 42, color: "#94A3B8", mb: 1 }} />
                      <Typography fontWeight={600} color="#475569">
                        {payroll.length === 0
                          ? "No payroll records yet"
                          : "No payroll records match your filters"}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {payroll.length === 0
                          ? "Payroll records will appear here once the payroll endpoint is connected."
                          : "Try changing your filters or search criteria."}
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ p: 2, borderTop: "1px solid", borderColor: "divider" }}>
          <Typography variant="body2" color="text.secondary">
            Showing {filteredPayroll.length} of {payroll.length} payroll records
          </Typography>
        </Box>
      </Paper>

      <Dialog open={Boolean(selectedEmployee)} onClose={() => setSelectedEmployee(null)} fullWidth maxWidth="sm">
        {selectedEmployee && (
          <>
            <DialogTitle sx={{ color: "#17365D", fontWeight: 800 }}>Employee Payslip</DialogTitle>
            <DialogContent dividers>
              <Box sx={{ mb: 2 }}>
                <Typography variant="h6" fontWeight={700}>{selectedEmployee.name}</Typography>
                <Typography color="text.secondary">{selectedEmployee.department}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {months.find((month) => month.value === selectedEmployee.month)?.label} {selectedEmployee.year}
                </Typography>
              </Box>

              <Divider sx={{ mb: 2 }} />

              {[
                ["Basic Salary", selectedEmployee.basicSalary],
                ["Overtime", selectedEmployee.overtime],
                ["Rewards", selectedEmployee.rewards],
                ["Fines", -selectedEmployee.fines],
              ].map(([label, amount]) => (
                <Stack key={label} direction="row" justifyContent="space-between" alignItems="center" sx={{ py: 1.3 }}>
                  <Typography color="text.secondary">{label}</Typography>
                  <Typography fontWeight={600} color={label === "Fines" ? "error.main" : "text.primary"}>
                    {formatCurrency(amount)}
                  </Typography>
                </Stack>
              ))}

              <Divider sx={{ my: 2 }} />

              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                <Typography fontWeight={800} color="#17365D">Net Salary</Typography>
                <Typography variant="h5" fontWeight={800} color="#059669">
                  {formatCurrency(getNetSalary(selectedEmployee))}
                </Typography>
              </Stack>

              <Box sx={{ mt: 2 }}>
                <Chip label={selectedEmployee.status} color={selectedEmployee.status === "Paid" ? "success" : "warning"} variant="outlined" />
              </Box>

              <Alert severity="info" sx={{ mt: 2, borderRadius: 2 }}>
                Net Salary = Basic Salary + Overtime + Rewards - Fines
              </Alert>
            </DialogContent>

            <DialogActions sx={{ p: 2.5 }}>
              <Button onClick={() => setSelectedEmployee(null)} color="inherit" sx={{ textTransform: "none" }}>
                Close
              </Button>
              {selectedEmployee.status === "Pending" && (
                <Button variant="contained" onClick={() => handleMarkAsPaid(selectedEmployee.id)} sx={{ bgcolor: "#059669", textTransform: "none", "&:hover": { bgcolor: "#047857" } }}>
                  Mark as Paid
                </Button>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}

export default FinancePayroll;