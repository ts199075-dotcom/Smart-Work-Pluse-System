import { useCallback, useEffect, useState } from "react";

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
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import {
  GroupsOutlined,
  PersonAddAltOutlined,
  Refresh,
  RestartAlt,
} from "@mui/icons-material";

import EmployeeCreateForm from "../../../components/common/EmployeeCreateForm";
import PageHeader from "../../../components/common/PageHeader";
import { listEmployees } from "../../../services/employeeDirectoryService";

const panelStyle = {
  border: "1px solid #E8EDF5",
  borderRadius: 3,
};

// The member list comes from the shared directory reader, which tries
// /api/Directory/members, then /api/HR/members, then the Admin controller's
// ShowAllMembers. Whichever answers, the backend decides which roles may read
// it: when this account is allowed the table fills, and a 403 is shown as a
// permission answer rather than an empty company.
export default function HREmployees() {
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const loadEmployees = useCallback(async () => {
    setLoading(true);

    const result = await listEmployees();

    setEmployees(
      result.employees.map((employee) => ({
        id: employee.id,
        fullName: employee.fullName || "Unnamed employee",
        email: employee.email || "",
        department: employee.department || "—",
        role: employee.role || "—",
        isActive: Boolean(employee.isActive),
      }))
    );
    setForbidden(result.forbidden);
    setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEmployees();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadEmployees]);

  const handleAdd = () => {
    setAddDialogOpen(true);
  };

  // Adding an employee creates the account for real, so the list is read again
  // when the form closes.
  const handleCloseAdd = () => {
    setAddDialogOpen(false);
    loadEmployees();
  };

  const renderTableBody = () => {
    if (loading) {
      return (
        <TableRow>
          <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
            <Stack sx={{ alignItems: "center" }} spacing={1.5}>
              <CircularProgress size={26} />

              <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                Loading employees...
              </Typography>
            </Stack>
          </TableCell>
        </TableRow>
      );
    }

    if (error) {
      return (
        <TableRow>
          <TableCell colSpan={4} align="center" sx={{ py: 5 }}>
            <Alert severity="error" sx={{ mb: 2, textAlign: "left", borderRadius: 2 }}>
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
      );
    }

    if (forbidden) {
      return (
        <TableRow>
          <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
            <GroupsOutlined sx={{ fontSize: 35, color: "#CBD5E1", mb: 1 }} />

            <Typography sx={{ fontSize: 13, fontWeight: 600 }} color="#475569">
              HR is not allowed to read the employee list yet
            </Typography>

            <Typography sx={{ fontSize: 12, mt: 0.5 }} color="text.secondary">
              The backend refused the employee list for this account (403).
              Adding an employee below still works.
            </Typography>
          </TableCell>
        </TableRow>
      );
    }

    if (employees.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
            <GroupsOutlined sx={{ fontSize: 35, color: "#CBD5E1", mb: 1 }} />

            <Typography sx={{ fontSize: 13 }} color="text.secondary">
              No employees found.
            </Typography>
          </TableCell>
        </TableRow>
      );
    }

    return employees.map((employee) => (
      <TableRow key={employee.id} hover>
        <TableCell>
          <Typography sx={{ fontSize: 13, fontWeight: 700 }} color="#17365D">
            {employee.fullName}
          </Typography>

          <Typography sx={{ fontSize: 11.5 }} color="text.secondary">
            {employee.email}
          </Typography>
        </TableCell>

        <TableCell>
          <Chip
            label={employee.department}
            size="small"
            sx={{ bgcolor: "#F1F5F9", color: "#475569", fontWeight: 600 }}
          />
        </TableCell>

        <TableCell>
          <Typography sx={{ fontSize: 13 }} color="#17365D">
            {employee.role}
          </Typography>
        </TableCell>

        <TableCell>
          <Chip
            label={employee.isActive ? "Active" : "Inactive"}
            size="small"
            sx={{
              bgcolor: employee.isActive ? "#DCFCE7" : "#FEE2E2",
              color: employee.isActive ? "#15803D" : "#B91C1C",
              fontWeight: 700,
            }}
          />
        </TableCell>
      </TableRow>
    ));
  };

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title="Employees"
        subtitle="Create employee accounts and review your workforce."
        action={
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={loadEmployees}
              disabled={loading}
              sx={{ borderRadius: 2, textTransform: "none" }}
            >
              Refresh
            </Button>

            <Button
              variant="contained"
              startIcon={<PersonAddAltOutlined />}
              onClick={handleAdd}
              sx={{ borderRadius: 2, textTransform: "none", fontWeight: 700 }}
            >
              Add Employee
            </Button>
          </Stack>
        }
      />

      {!loading && !error && !forbidden && (
        <Alert severity="info" sx={{ mb: 3, borderRadius: 2, alignItems: "center" }}>
          The directory is read from the backend member list. Editing and
          deleting employees still have no endpoint; Add Employee creates the
          account for real.
        </Alert>
      )}

      <Paper elevation={0} sx={{ ...panelStyle, p: { xs: 2, md: 2.5 } }}>
        <Stack sx={{ mb: 2 }}>
          <Typography sx={{ fontSize: 16, fontWeight: 800 }} color="#17365D">
            Employee Directory
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.3, fontSize: 12 }}>
            {loading
              ? "Reading the member list from the backend."
              : forbidden
                ? "The employee list is not available for this account."
                : error
                  ? "The employee list could not be loaded."
                  : `${employees.length} employee${employees.length === 1 ? "" : "s"} in the company.`}
          </Typography>
        </Stack>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 720 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                {["Employee", "Department", "Role", "Status"].map((heading) => (
                  <TableCell
                    key={heading}
                    sx={{
                      fontWeight: 700,
                      fontSize: 12,
                      color: "#64748B",
                      borderBottom: "none",
                      py: 1.8,
                    }}
                  >
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>{renderTableBody()}</TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog
        open={addDialogOpen}
        onClose={handleCloseAdd}
        maxWidth="md"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: 3 } } }}
      >
        <DialogTitle sx={{ color: "#17365D", fontWeight: 700 }}>
          Add Employee
        </DialogTitle>

        <DialogContent dividers>
          <EmployeeCreateForm />
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={handleCloseAdd}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
