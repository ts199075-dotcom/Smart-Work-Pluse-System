import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
  AccountBalanceWalletOutlined,
  EditOutlined,
  Refresh,
  RestartAlt,
  Search,
  People,
  TrendingUpOutlined,
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";
import StatCard from "../../../components/common/StatCard";
import financeService from "../../../services/financeService";
import { listEmployees } from "../../../services/employeeDirectoryService";
import { formatCurrency } from "../../../utils/formatters";

function FinanceSalaries() {
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");

  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [editedSalary, setEditedSalary] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  const [salaryUserId, setSalaryUserId] = useState("");
  const [salaryAmount, setSalaryAmount] = useState("");
  const [salarySaving, setSalarySaving] = useState(false);

  // Live: GET /api/Finance/AddBasicSalaryToUser?userId=&basicSalary= for the
  // employee picked above (the controller route is a GET with query values).
  const handleSaveSalary = async () => {
    const amount = Number(salaryAmount);

    if (!salaryUserId.trim()) {
      setMessage({ severity: "warning", text: "Pick an employee first." });
      return;
    }

    if (!salaryAmount.trim() || !Number.isFinite(amount) || amount < 0) {
      setMessage({
        severity: "warning",
        text: "Enter a valid salary amount.",
      });
      return;
    }

    setSalarySaving(true);

    try {
      await financeService.updateBasicSalary(salaryUserId.trim(), amount);

      setMessage({
        severity: "success",
        text: `Basic salary set to ${formatCurrency(amount)} for ${
          employees.find((employee) => employee.id === salaryUserId)?.name ||
          "the selected employee"
        }.`,
      });
      setSalaryUserId("");
      setSalaryAmount("");
    } catch (salaryError) {
      setMessage({
        severity: "error",
        text: salaryError.message || "Failed to set the basic salary.",
      });
    } finally {
      setSalarySaving(false);
    }
  };

  const [message, setMessage] = useState(null);

  // Live: GET /api/Admin/ShowAllMembers. The member list is the only company
  // directory the backend exposes, and each row carries the employee's basic
  // salary, so the table and the picker below both read it.
  const loadEmployees = async () => {
    setLoading(true);

    try {
      const result = await listEmployees();

      setEmployees(
        result.employees.map((employee) => ({
          id: employee.id,
          name: employee.fullName || "Unnamed employee",
          email: employee.email || "",
          department: employee.department || "-",
          role: employee.role || "-",
          salary: Number(employee.basicSalary) || 0,
        }))
      );
      setForbidden(result.forbidden);
      setError(result.error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEmployees();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const departments = useMemo(
    () => [
      "All",
      ...new Set(employees.map((employee) => employee.department)),
    ],
    [employees]
  );

  const filteredEmployees = useMemo(() => {
    return employees.filter((employee) => {
      const matchesSearch = employee.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesDepartment =
        department === "All" || employee.department === department;

      return matchesSearch && matchesDepartment;
    });
  }, [employees, search, department]);

  const totalSalary = employees.reduce(
    (total, employee) => total + employee.salary,
    0
  );

  const averageSalary =
    employees.length > 0 ? totalSalary / employees.length : 0;

  const openEditDialog = (employee) => {
    setSelectedEmployee(employee);
    setEditedSalary(String(employee.salary));
    setMessage(null);
  };

  const closeEditDialog = () => {
    setSelectedEmployee(null);
    setEditedSalary("");
  };

  // Live: GET /api/Finance/AddBasicSalaryToUser?userId=&basicSalary= for the
  // row that was opened.
  const handleLocalUpdate = async () => {
    const salary = Number(editedSalary);

    if (!editedSalary.trim() || !Number.isFinite(salary) || salary <= 0) {
      setMessage({
        severity: "warning",
        text: "Please enter a valid salary amount greater than zero.",
      });
      return;
    }

    if (!selectedEmployee?.id) {
      setMessage({
        severity: "warning",
        text: "This row came back without an employee id, so its salary cannot be saved.",
      });
      return;
    }

    setEditSaving(true);

    try {
      await financeService.updateBasicSalary(selectedEmployee.id, salary);

      setMessage({
        severity: "success",
        text: `${selectedEmployee.name}'s basic salary is now ${formatCurrency(salary)}.`,
      });

      closeEditDialog();
      await loadEmployees();
    } catch (saveError) {
      setMessage({
        severity: "error",
        text: saveError.message || "Failed to set the basic salary.",
      });
    } finally {
      setEditSaving(false);
    }
  };

  const stats = [
    {
      title: "Total Employees",
      value: loading ? "..." : employees.length,
      subtitle: loading
        ? "Loading from the backend"
        : "Employees in the current list",
      icon: <People />,
      color: "#2563EB",
      bgColor: "#EFF6FF",
    },
    {
      title: "Total Basic Salaries",
      value: loading ? "..." : formatCurrency(totalSalary),
      subtitle: loading
        ? "Loading from the backend"
        : "Combined monthly basic salaries",
      icon: <AccountBalanceWalletOutlined />,
      color: "#059669",
      bgColor: "#ECFDF5",
    },
    {
      title: "Average Salary",
      value: loading ? "..." : formatCurrency(averageSalary),
      subtitle: loading
        ? "Loading from the backend"
        : "Average basic salary per employee",
      icon: <TrendingUpOutlined />,
      color: "#7C3AED",
      bgColor: "#F5F3FF",
    },
  ];

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Page Header */}
      <PageHeader
        title="Salaries"
        subtitle="View and update employee basic salaries."
        action={
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={loadEmployees}
            disabled={loading}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Refresh
          </Button>
        }
      />

      {/* Feedback Message */}
      {message && (
        <Alert
          severity={message.severity}
          onClose={() => setMessage(null)}
          sx={{ mb: 3, borderRadius: 2 }}
        >
          {message.text}
        </Alert>
      )}

      {forbidden ? (
        <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
          Finance is not allowed to read the employee list yet:
          GET /api/Admin/ShowAllMembers answered 403 for this account. Setting a
          basic salary still works if you pick the employee once the backend
          allows the list.
        </Alert>
      ) : (
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
          The table and the picker read GET /api/Admin/ShowAllMembers, which
          carries each employee&apos;s basic salary. Setting a basic salary
          calls GET /api/Finance/AddBasicSalaryToUser with the employee id and
          the new salary as query values.
        </Alert>
      )}

      {/* Live: set a basic salary by user id */}
      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          mb: 3,
          border: "1px solid #E2E8F0",
          borderRadius: 3,
        }}
      >
        <Stack direction="row" sx={{ alignItems: "center", mb: 0.5 }} spacing={1}>
          <Typography variant="h6" sx={{ fontWeight: 700, fontSize: 15 }}>
            Set basic salary
          </Typography>

          <Chip
            label="Live"
            size="small"
            color="success"
            variant="outlined"
            sx={{ height: 20, fontSize: 10 }}
          />
        </Stack>

        <Typography sx={{ fontSize: 12, mb: 2 }} color="text.secondary">
          Calls the backend directly for the employee you pick from the list.
        </Typography>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <Autocomplete
            fullWidth
            size="small"
            options={employees}
            value={
              employees.find((employee) => employee.id === salaryUserId) || null
            }
            getOptionLabel={(option) =>
              option.email ? `${option.name} (${option.email})` : option.name
            }
            isOptionEqualToValue={(option, value) => option.id === value.id}
            noOptionsText={
              forbidden
                ? "The employee list is not available to Finance yet"
                : "No employees found"
            }
            onChange={(event, option) => {
              setSalaryUserId(option ? option.id : "");

              if (option) {
                setSalaryAmount(String(option.salary || ""));
              }
            }}
            renderInput={(params) => (
              <TextField {...params} label="Employee" placeholder="Search by name" />
            )}
          />

          <TextField
            fullWidth
            size="small"
            type="number"
            label="Basic salary"
            value={salaryAmount}
            onChange={(event) => setSalaryAmount(event.target.value)}
            slotProps={{ htmlInput: { min: 0 } }}
          />

          <Button
            variant="contained"
            onClick={handleSaveSalary}
            disabled={salarySaving}
            sx={{
              textTransform: "none",
              borderRadius: 2,
              whiteSpace: "nowrap",
              px: 3,
            }}
          >
            {salarySaving ? "Saving..." : "Save salary"}
          </Button>
        </Stack>
      </Paper>

      {/* Statistics */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2.5,
          mb: 3,
        }}
      >
        {stats.map((stat) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            subtitle={stat.subtitle}
            icon={stat.icon}
            color={stat.color}
            bgColor={stat.bgColor}
          />
        ))}
      </Box>

      {/* Search and Filters */}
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
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2} sx={{ alignItems: { sm: "center" } }}
        >
          <TextField
            fullWidth
            placeholder="Search by employee name..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            slotProps={{ input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search color="action" />
                </InputAdornment>
              ),
            } }}
          />

          <FormControl
            sx={{
              width: { xs: "100%", sm: 220 },
              flexShrink: 0,
            }}
          >
            <InputLabel id="department-filter-label">
              Department
            </InputLabel>

            <Select
              labelId="department-filter-label"
              value={department}
              label="Department"
              onChange={(event) => setDepartment(event.target.value)}
            >
              {departments.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      {/* Employee Salary Table */}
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
            direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" } }}
            spacing={1}
          >
            <Box>
              <Typography
                variant="h6" sx={{ fontWeight: 800 }}
                color="#17365D"
              >
                Employee Salary List
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                Manage and review employee basic salaries.
              </Typography>
            </Box>

          </Stack>
        </Box>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 650 }}>
            <TableHead sx={{ bgcolor: "#F8FAFC" }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>
                  Employee
                </TableCell>

                <TableCell sx={{ fontWeight: 700 }}>
                  Department
                </TableCell>

                <TableCell sx={{ fontWeight: 700 }}>
                  Basic Salary
                </TableCell>

                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  Action
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
                    <Stack sx={{ alignItems: "center" }} spacing={1.5}>
                      <CircularProgress size={26} />

                      <Typography color="text.secondary" variant="body2">
                        Loading salaries...
                      </Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              )}

              {!loading && error && (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 5 }}>
                    <Alert
                      severity="error"
                      sx={{ mb: 2, textAlign: "left", borderRadius: 2 }}
                    >
                      {error}
                    </Alert>

                    <Button
                      size="small"
                      startIcon={<RestartAlt />}
                      onClick={loadEmployees}
                      sx={{ textTransform: "none" }}
                    >
                      Retry
                    </Button>
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                !error &&
                filteredEmployees.map((employee) => (
                <TableRow key={employee.id} hover>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600 }} color="#17365D">
                      {employee.name}
                    </Typography>
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={employee.department}
                      size="small"
                      sx={{
                        bgcolor: "#F1F5F9",
                        color: "#475569",
                        fontWeight: 600,
                      }}
                    />
                  </TableCell>

                  <TableCell>
                    <Typography sx={{ fontWeight: 700 }} color="#17365D">
                      {formatCurrency(employee.salary)}
                    </Typography>
                  </TableCell>

                  <TableCell align="right">
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<EditOutlined />}
                      onClick={() => openEditDialog(employee)}
                      sx={{
                        textTransform: "none",
                        borderRadius: 2,
                      }}
                    >
                      Edit Salary
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

              {!loading && !error && filteredEmployees.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center">
                    <Box sx={{ py: 5 }}>
                      <People
                        sx={{
                          fontSize: 42,
                          color: "#94A3B8",
                          mb: 1,
                        }}
                      />

                      <Typography sx={{ fontWeight: 600 }} color="#475569">
                        {employees.length === 0
                          ? "No salary records yet"
                          : "No employees match your filters"}                      </Typography>

                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mt: 0.5 }}
                      >
                        {employees.length === 0
                          ? forbidden
                            ? "The backend does not allow Finance to read the employee list yet."
                            : "The member list came back empty."
                          : "Try changing your search or department filter."}
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Box
          sx={{
            p: 2,
            borderTop: "1px solid",
            borderColor: "divider",
          }}
        >
          <Typography variant="body2" color="text.secondary">
            Showing {filteredEmployees.length} of {employees.length} employees
          </Typography>
        </Box>
      </Paper>

      {/* Edit Salary Dialog */}
      <Dialog
        open={Boolean(selectedEmployee)}
        onClose={closeEditDialog}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle
          sx={{
            fontWeight: 800,
            color: "#17365D",
            pb: 1,
          }}
        >
          Edit Basic Salary
        </DialogTitle>

        <DialogContent>
          <Typography
            color="text.secondary"
            variant="body2"
            sx={{ mb: 2 }}
          >
            Update the basic salary for{" "}
            <strong>{selectedEmployee?.name}</strong>.
          </Typography>

          <TextField
            fullWidth
            autoFocus
            type="number"
            label="Basic Salary (EGP)"
            value={editedSalary}
            onChange={(event) => setEditedSalary(event.target.value)}
            slotProps={{ htmlInput: {
              min: 0,
              step: "0.01",
            } }}
            sx={{ mt: 1 }}
          />

          <Alert
            severity="info"
            sx={{ mt: 2, borderRadius: 2 }}
          >
            This saves for real through
            GET /api/Finance/AddBasicSalaryToUser?userId=&amp;basicSalary=.
          </Alert>
        </DialogContent>

        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button
            onClick={closeEditDialog}
            color="inherit"
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleLocalUpdate}
            disabled={
              editSaving ||
              !editedSalary.trim() ||
              !Number.isFinite(Number(editedSalary)) ||
              Number(editedSalary) <= 0
            }
            sx={{
              textTransform: "none",
              borderRadius: 2,
              bgcolor: "#17365D",
              "&:hover": {
                bgcolor: "#102A4C",
              },
            }}
          >
            Save Changes          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default FinanceSalaries;