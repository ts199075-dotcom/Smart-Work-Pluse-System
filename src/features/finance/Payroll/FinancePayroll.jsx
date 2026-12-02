
import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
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
  Payments,
  PendingActions,
  AccountBalanceWallet,
} from "@mui/icons-material";

const currentDate = new Date();
const currentMonth = currentDate.getMonth() + 1;
const currentYear = currentDate.getFullYear();

const employees = [
  {
    id: 1,
    name: "Ahmed Mohamed",
    department: "Development",
    basicSalary: 12000,
    overtime: 1500,
    rewards: 500,
    fines: 200,
    status: "Paid",
  },
  {
    id: 2,
    name: "Sara Ali",
    department: "Human Resources",
    basicSalary: 10000,
    overtime: 800,
    rewards: 700,
    fines: 0,
    status: "Pending",
  },
  {
    id: 3,
    name: "Omar Hassan",
    department: "Finance",
    basicSalary: 14000,
    overtime: 1200,
    rewards: 1000,
    fines: 300,
    status: "Paid",
  },
  {
    id: 4,
    name: "Mariam Samir",
    department: "Marketing",
    basicSalary: 9500,
    overtime: 500,
    rewards: 300,
    fines: 100,
    status: "Pending",
  },
  {
    id: 5,
    name: "Youssef Adel",
    department: "Development",
    basicSalary: 15000,
    overtime: 2000,
    rewards: 1200,
    fines: 500,
    status: "Paid",
  },
  {
    id: 6,
    name: "Nour Ahmed",
    department: "Sales",
    basicSalary: 11000,
    overtime: 900,
    rewards: 400,
    fines: 0,
    status: "Pending",
  },
  {
    id: 7,
    name: "Karim Mostafa",
    department: "Operations",
    basicSalary: 12500,
    overtime: 700,
    rewards: 600,
    fines: 250,
    status: "Paid",
  },
].map((employee) => ({
  ...employee,
  month: currentMonth,
  year: currentYear,
}));

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(amount);

const getNetSalary = (employee) =>
  employee.basicSalary +
  employee.overtime +
  employee.rewards -
  employee.fines;

const cardStyle = {
  height: "100%",
  border: "1px solid #E2E8F0",
  borderRadius: 3,
  boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
};

export default function FinancePayroll() {
  const [payroll, setPayroll] = useState(employees);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const departments = [
    "All",
    ...new Set(payroll.map((employee) => employee.department)),
  ];

  const filteredPayroll = useMemo(() => {
    return payroll.filter((employee) => {
      const matchesSearch = employee.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesDepartment =
        departmentFilter === "All" ||
        employee.department === departmentFilter;

      const matchesStatus =
        statusFilter === "All" || employee.status === statusFilter;

      const matchesMonth =
        employee.month === Number(selectedMonth);

      const matchesYear =
        employee.year === Number(selectedYear);

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesStatus &&
        matchesMonth &&
        matchesYear
      );
    });
  }, [
    payroll,
    search,
    departmentFilter,
    statusFilter,
    selectedMonth,
    selectedYear,
  ]);

  const totalPayroll = filteredPayroll.reduce(
    (sum, employee) => sum + getNetSalary(employee),
    0
  );

  const paidAmount = filteredPayroll
    .filter((employee) => employee.status === "Paid")
    .reduce((sum, employee) => sum + getNetSalary(employee), 0);

  const pendingAmount = filteredPayroll
    .filter((employee) => employee.status === "Pending")
    .reduce((sum, employee) => sum + getNetSalary(employee), 0);

  const totalFines = filteredPayroll.reduce(
    (sum, employee) => sum + employee.fines,
    0
  );

  const handleMarkAsPaid = (id) => {
    setPayroll((previous) =>
      previous.map((employee) =>
        employee.id === id
          ? { ...employee, status: "Paid" }
          : employee
      )
    );

    setSelectedEmployee((previous) =>
      previous?.id === id
        ? { ...previous, status: "Paid" }
        : previous
    );
  };

  const handleExport = () => {
    const headers = [
      "Employee",
      "Department",
      "Basic Salary",
      "Overtime",
      "Rewards",
      "Fines",
      "Net Salary",
      "Status",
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
    ]);

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Finance-Payroll-${selectedMonth}-${selectedYear}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  };

  const summaryCards = [
    {
      title: "Total Payroll",
      value: totalPayroll,
      icon: <AccountBalanceWallet />,
      color: "#2563EB",
    },
    {
      title: "Paid Amount",
      value: paidAmount,
      icon: <CheckCircle />,
      color: "#16A34A",
    },
    {
      title: "Pending Amount",
      value: pendingAmount,
      icon: <PendingActions />,
      color: "#F59E0B",
    },
    {
      title: "Total Fines",
      value: totalFines,
      icon: <Payments />,
      color: "#DC2626",
    },
  ];

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          flexDirection: { xs: "column", sm: "row" },
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight={700}
            color="#17365D"
            gutterBottom
          >
            Payroll Management
          </Typography>

          <Typography color="text.secondary">
            Manage employee salaries and monthly payroll.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Download />}
          onClick={handleExport}
          sx={{
            bgcolor: "#17365D",
            textTransform: "none",
            borderRadius: 2,
            px: 2.5,
            "&:hover": { bgcolor: "#2563EB" },
          }}
        >
          Export CSV
        </Button>
      </Box>

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        This page currently uses demo data. Payment status changes are local
        only and are not saved to the backend.
      </Alert>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {summaryCards.map((card) => (
          <Grid item xs={12} sm={6} lg={3} key={card.title}>
            <Card sx={cardStyle}>
              <CardContent>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Typography color="text.secondary" fontWeight={500}>
                    {card.title}
                  </Typography>

                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: `${card.color}15`,
                      color: card.color,
                    }}
                  >
                    {card.icon}
                  </Box>
                </Box>

                <Typography variant="h5" fontWeight={700} color="#17365D">
                  {formatMoney(card.value)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Paper
        sx={{
          p: 2,
          mb: 3,
          border: "1px solid #E2E8F0",
          borderRadius: 3,
          boxShadow: "none",
        }}
      >
        <Typography fontWeight={700} color="#17365D" sx={{ mb: 2 }}>
          Payroll Filters
        </Typography>

        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Month</InputLabel>
              <Select
                value={selectedMonth}
                label="Month"
                onChange={(event) => setSelectedMonth(event.target.value)}
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <MenuItem key={index + 1} value={index + 1}>
                    {new Date(2000, index).toLocaleString("en", {
                      month: "long",
                    })}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Year</InputLabel>
              <Select
                value={selectedYear}
                label="Year"
                onChange={(event) => setSelectedYear(event.target.value)}
              >
                {[currentYear, currentYear - 1, currentYear - 2].map(
                  (year) => (
                    <MenuItem key={year} value={year}>
                      {year}
                    </MenuItem>
                  )
                )}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              size="small"
              label="Search employee"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Department</InputLabel>
              <Select
                value={departmentFilter}
                label="Department"
                onChange={(event) =>
                  setDepartmentFilter(event.target.value)
                }
              >
                {departments.map((department) => (
                  <MenuItem key={department} value={department}>
                    {department}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                label="Status"
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <MenuItem value="All">All</MenuItem>
                <MenuItem value="Paid">Paid</MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      <Paper
        sx={{
          border: "1px solid #E2E8F0",
          borderRadius: 3,
          overflow: "hidden",
          boxShadow: "none",
        }}
      >
        <Box sx={{ p: 2 }}>
          <Typography fontWeight={700} color="#17365D">
            Monthly Payroll
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {filteredPayroll.length} employee(s) found
          </Typography>
        </Box>

        <TableContainer>
          <Table sx={{ minWidth: 1050 }}>
            <TableHead sx={{ bgcolor: "#F5F7FB" }}>
              <TableRow>
                {[
                  "Employee",
                  "Department",
                  "Basic Salary",
                  "Overtime",
                  "Rewards",
                  "Fines",
                  "Net Salary",
                  "Status",
                  "Actions",
                ].map((heading) => (
                  <TableCell
                    key={heading}
                    sx={{ fontWeight: 700, color: "#17365D" }}
                  >
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredPayroll.map((employee) => (
                <TableRow key={employee.id} hover>
                  <TableCell>
                    <Typography fontWeight={600}>
                      {employee.name}
                    </Typography>
                  </TableCell>

                  <TableCell>{employee.department}</TableCell>
                  <TableCell>{formatMoney(employee.basicSalary)}</TableCell>
                  <TableCell>{formatMoney(employee.overtime)}</TableCell>
                  <TableCell>{formatMoney(employee.rewards)}</TableCell>
                  <TableCell>{formatMoney(employee.fines)}</TableCell>

                  <TableCell>
                    <Typography fontWeight={700} color="#17365D">
                      {formatMoney(getNetSalary(employee))}
                    </Typography>
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={employee.status}
                      size="small"
                      color={
                        employee.status === "Paid" ? "success" : "warning"
                      }
                      variant="outlined"
                    />
                  </TableCell>

                  <TableCell>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Visibility />}
                        onClick={() => setSelectedEmployee(employee)}
                        sx={{ textTransform: "none" }}
                      >
                        Details
                      </Button>

                      {employee.status === "Pending" && (
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => handleMarkAsPaid(employee.id)}
                          sx={{
                            textTransform: "none",
                            bgcolor: "#16A34A",
                            "&:hover": { bgcolor: "#15803D" },
                          }}
                        >
                          Pay
                        </Button>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}

              {filteredPayroll.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">
                      No payroll records found for the selected filters.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog
        open={Boolean(selectedEmployee)}
        onClose={() => setSelectedEmployee(null)}
        fullWidth
        maxWidth="sm"
      >
        {selectedEmployee && (
          <>
            <DialogTitle sx={{ color: "#17365D", fontWeight: 700 }}>
              Employee Payslip
            </DialogTitle>

            <DialogContent dividers>
              <Typography fontWeight={700} variant="h6">
                {selectedEmployee.name}
              </Typography>

              <Typography color="text.secondary" sx={{ mb: 2 }}>
                {selectedEmployee.department}
              </Typography>

              <Divider sx={{ mb: 2 }} />

              {[
                ["Basic Salary", selectedEmployee.basicSalary],
                ["Overtime", selectedEmployee.overtime],
                ["Rewards", selectedEmployee.rewards],
                ["Fines", -selectedEmployee.fines],
              ].map(([label, amount]) => (
                <Box
                  key={label}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    py: 1.2,
                  }}
                >
                  <Typography color="text.secondary">{label}</Typography>
                  <Typography fontWeight={600}>
                    {formatMoney(amount)}
                  </Typography>
                </Box>
              ))}

              <Divider sx={{ my: 2 }} />

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Typography fontWeight={700} color="#17365D">
                  Net Salary
                </Typography>

                <Typography
                  variant="h5"
                  fontWeight={700}
                  color="#16A34A"
                >
                  {formatMoney(getNetSalary(selectedEmployee))}
                </Typography>
              </Box>

              <Alert severity="info" sx={{ mt: 2 }}>
                Net Salary = Basic Salary + Overtime + Rewards - Fines
              </Alert>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
              <Button onClick={() => setSelectedEmployee(null)}>
                Close
              </Button>

              {selectedEmployee.status === "Pending" && (
                <Button
                  variant="contained"
                  onClick={() => handleMarkAsPaid(selectedEmployee.id)}
                  sx={{ bgcolor: "#16A34A" }}
                >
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
