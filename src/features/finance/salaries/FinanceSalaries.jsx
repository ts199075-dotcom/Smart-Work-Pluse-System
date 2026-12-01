
import { useMemo, useState } from "react";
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
  AccountBalanceWallet,
  Edit,
  Search,
  Save,
  People,
} from "@mui/icons-material";

import financeService from "../services/financeService";

const initialEmployees = [
  { id: 1, name: "Ahmed Mohamed", department: "Development", salary: 12000 },
  { id: 2, name: "Sara Ali", department: "HR", salary: 9500 },
  { id: 3, name: "Omar Hassan", department: "Marketing", salary: 10000 },
  { id: 4, name: "Mariam Samir", department: "Development", salary: 14000 },
  { id: 5, name: "Youssef Adel", department: "Finance", salary: 11000 },
];

function FinanceSalaries() {
  const [employees, setEmployees] = useState(initialEmployees);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");

  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [editedSalary, setEditedSalary] = useState("");

  const [userId, setUserId] = useState("");
  const [basicSalary, setBasicSalary] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const departments = [
    "All",
    ...new Set(employees.map((employee) => employee.department)),
  ];

  const filteredEmployees = useMemo(() => {
    return employees.filter((employee) => {
      const matchesSearch = employee.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesDepartment =
        department === "All" || employee.department === department;

      return matchesSearch && matchesDepartment;
    });
  }, [employees, search, department]);

  const openEditDialog = (employee) => {
    setSelectedEmployee(employee);
    setEditedSalary(String(employee.salary));
  };

  const handleLocalUpdate = () => {
    const salary = Number(editedSalary);

    if (!salary || salary <= 0) return;

    setEmployees((previous) =>
      previous.map((employee) =>
        employee.id === selectedEmployee.id
          ? { ...employee, salary }
          : employee
      )
    );

    setSelectedEmployee(null);
    setMessage({
      severity: "info",
      text: "Demo employee updated locally. This change is not saved to the database.",
    });
  };

  const handleRealSalaryUpdate = async (event) => {
    event.preventDefault();
    setMessage(null);

    if (!userId.trim() || !basicSalary || Number(basicSalary) <= 0) {
      setMessage({
        severity: "warning",
        text: "Please enter a valid User ID and salary amount.",
      });
      return;
    }

    try {
      setLoading(true);

      await financeService.updateBasicSalary(
        userId.trim(),
        Number(basicSalary)
      );

      setMessage({
        severity: "success",
        text: "Basic salary updated successfully.",
      });

      setUserId("");
      setBasicSalary("");
    } catch (error) {
      setMessage({
        severity: "error",
        text: error.message || "Failed to update basic salary.",
      });
    } finally {
      setLoading(false);
    }
  };

  const totalSalary = employees.reduce(
    (total, employee) => total + employee.salary,
    0
  );

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: "#F5F7FB", minHeight: "100%" }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={800} color="#17365D">
          Manage Salaries
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          View employee salaries and manage basic salary information.
        </Typography>
      </Box>

      {message && (
        <Alert
          severity={message.severity}
          onClose={() => setMessage(null)}
          sx={{ mb: 3 }}
        >
          {message.text}
        </Alert>
      )}

      <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mb: 3 }}>
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            flex: 1,
            border: "1px solid #E2E8F0",
            borderRadius: 3,
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <People sx={{ color: "#2563EB", fontSize: 32 }} />
            <Box>
              <Typography variant="body2" color="text.secondary">
                Employees
              </Typography>
              <Typography variant="h5" fontWeight={800} color="#17365D">
                {employees.length}
              </Typography>
            </Box>
          </Stack>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            flex: 1,
            border: "1px solid #E2E8F0",
            borderRadius: 3,
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <AccountBalanceWallet sx={{ color: "#16A34A", fontSize: 32 }} />
            <Box>
              <Typography variant="body2" color="text.secondary">
                Total Basic Salaries
              </Typography>
              <Typography variant="h5" fontWeight={800} color="#17365D">
                {totalSalary.toLocaleString()} EGP
              </Typography>
            </Box>
          </Stack>
        </Paper>
      </Stack>

      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          mb: 3,
          border: "1px solid #E2E8F0",
          borderRadius: 3,
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          justifyContent="space-between"
        >
          <TextField
            placeholder="Search employee..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ flex: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />

          <FormControl sx={{ minWidth: { xs: "100%", sm: 200 } }}>
            <InputLabel>Department</InputLabel>
            <Select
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

      <Paper
        elevation={0}
        sx={{
          border: "1px solid #E2E8F0",
          borderRadius: 3,
          overflow: "hidden",
          mb: 4,
        }}
      >
        <Box sx={{ p: 2.5 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
          >
            <Typography variant="h6" fontWeight={700} color="#17365D">
              Employee Salary List
            </Typography>
            <Chip label="Demo Data" color="warning" size="small" />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Sample employees for the frontend preview.
          </Typography>
        </Box>

        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: "#F8FAFC" }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Employee</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Department</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Basic Salary</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  Action
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredEmployees.map((employee) => (
                <TableRow key={employee.id} hover>
                  <TableCell>
                    <Typography fontWeight={600}>
                      {employee.name}
                    </Typography>
                  </TableCell>

                  <TableCell>{employee.department}</TableCell>

                  <TableCell>
                    <Typography fontWeight={700} color="#17365D">
                      {employee.salary.toLocaleString()} EGP
                    </Typography>
                  </TableCell>

                  <TableCell align="right">
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<Edit />}
                      onClick={() => openEditDialog(employee)}
                      sx={{ textTransform: "none" }}
                    >
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}

              {filteredEmployees.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                    No employees found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          maxWidth: 720,
          p: { xs: 2.5, md: 3 },
          border: "1px solid #E2E8F0",
          borderRadius: 3,
        }}
      >
        <Typography variant="h6" fontWeight={700} color="#17365D">
          Update Real Employee Salary
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Use the actual employee User ID to update the salary in the backend.
        </Typography>

        <Box component="form" onSubmit={handleRealSalaryUpdate}>
          <Stack spacing={2.5}>
            <TextField
              fullWidth
              required
              label="Employee User ID"
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              placeholder="Enter actual employee User ID"
            />

            <TextField
              fullWidth
              required
              type="number"
              label="Basic Salary"
              value={basicSalary}
              onChange={(event) => setBasicSalary(event.target.value)}
              inputProps={{ min: 0, step: "0.01" }}
              placeholder="Enter salary amount"
            />

            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              startIcon={
                loading ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <Save />
                )
              }
              sx={{
                py: 1.3,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 700,
                alignSelf: "flex-start",
                px: 3,
                bgcolor: "#17365D",
              }}
            >
              {loading ? "Saving..." : "Update Basic Salary"}
            </Button>
          </Stack>
        </Box>
      </Paper>

      <Dialog
        open={Boolean(selectedEmployee)}
        onClose={() => setSelectedEmployee(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle fontWeight={700}>Edit Basic Salary</DialogTitle>

        <DialogContent>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            {selectedEmployee?.name}
          </Typography>

          <TextField
            fullWidth
            autoFocus
            type="number"
            label="Basic Salary"
            value={editedSalary}
            onChange={(event) => setEditedSalary(event.target.value)}
            inputProps={{ min: 0, step: "0.01" }}
            sx={{ mt: 1 }}
          />

          <Alert severity="info" sx={{ mt: 2 }}>
            This is demo data. The change will not be saved to the backend.
          </Alert>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setSelectedEmployee(null)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleLocalUpdate}
            disabled={!editedSalary || Number(editedSalary) <= 0}
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default FinanceSalaries;
