/* eslint-disable no-unused-vars */
import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Paper,
  Stack,
  Typography,
  Avatar,
  Chip,
  Button,
  TextField,
  MenuItem,
  InputAdornment,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  Divider,
  Snackbar,
  Alert,
  CircularProgress,
} from "@mui/material";

import {
  PeopleAltOutlined,
  PersonAddAlt1Outlined,
  AdminPanelSettingsOutlined,
  PersonOffOutlined,
  SearchRounded,
  EditOutlined,
  PaidOutlined,
  DeleteOutlineRounded,
  CheckCircleOutlineRounded,
  BlockOutlined,
  CloseRounded,
  RestartAlt,
} from "@mui/icons-material";

import StatCard from "../../../components/common/StatCard";
import PageHeader from "../../../components/common/PageHeader";
import EmployeeCreateForm from "../../../components/common/EmployeeCreateForm";
import adminService from "../../../services/adminService";
import {
  ROLE_TO_APP,
  ROLE_TO_BACKEND,
  mapMember,
} from "../adminMappers";

// ==============================
// Constants
// ==============================

const ROLES = [
  { value: "member", label: "Member" },
  { value: "team-leader", label: "Team Leader" },
  { value: "hr", label: "HR" },
  { value: "finance", label: "Finance" },
  { value: "admin", label: "Admin" },
];

const ROLE_MAPPING = ROLE_TO_BACKEND;

const ROLE_REVERSE_MAPPING = ROLE_TO_APP;

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  position: "",
  role: "member",
  department: "",
  status: "Active",
};

const getRoleLabel = (role) =>
  ROLES.find((item) => item.value === role)?.label ||
  ROLE_REVERSE_MAPPING[role] ||
  role;

const getRoleValue = (role) =>
  ROLE_REVERSE_MAPPING[role] || role || "member";

const getRoleColor = (role) => {
  switch (role) {
    case "admin":
    case "Admin":
      return "error";

    case "hr":
    case "HR":
      return "secondary";

    case "team-leader":
    case "Team Leader":
      return "info";

    case "finance":
    case "Finance":
      return "success";

    default:
      return "default";
  }
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const getLocalDate = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getProjectMemberIds = (project) => {
  const members =
    project.membersIds ??
    project.memberIds ??
    project.memberId ??
    [];

  if (Array.isArray(members)) return members;

  return members ? [members] : [];
};

// ==============================
// User Dialog
// ==============================

function UserDialog({
  open,
  onClose,
  onSave,
  editingUser,
  users,
}) {
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    ...(editingUser
      ? {
          ...editingUser,
          role: getRoleValue(editingUser.role),
          phone: editingUser.phone || "",
          position: editingUser.position || "",
        }
      : {}),
  }));

  const [errors, setErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const handleSubmit = () => {
    const newErrors = {};

    if (!form.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!form.email.trim()) {
      newErrors.email = "Email is required";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      newErrors.email = "Enter a valid email address";
    }

    if (!form.department.trim()) {
      newErrors.department = "Department is required";
    }

    const emailExists = users.some(
      (user) =>
        user.email.toLowerCase() ===
          form.email.trim().toLowerCase() &&
        user.id !== editingUser?.id
    );

    if (emailExists) {
      newErrors.email = "This email is already registered";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    const selectedRole = ROLE_MAPPING[form.role];

    onSave({
      ...form,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      department: form.department.trim(),
      role: selectedRole,
      position: form.position.trim() || selectedRole,
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: 3,
          p: 0.5,
        },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Box>
            <Typography
              fontSize={19}
              fontWeight={800}
              color="#17365D"
            >
              {editingUser ? "Edit User" : "Add New User"}
            </Typography>

            <Typography
              fontSize={12}
              color="text.secondary"
              sx={{ mt: 0.5 }}
            >
              {editingUser
                ? "Update the employee's information."
                : "Enter the details of the new employee."}
            </Typography>
          </Box>

          <IconButton onClick={onClose} size="small">
            <CloseRounded />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 3 }}>
        <Stack spacing={2.2}>
          <TextField
            label="Full Name"
            name="name"
            value={form.name}
            onChange={handleChange}
            fullWidth
            error={Boolean(errors.name)}
            helperText={errors.name}
          />

          <TextField
            label="Email Address"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            fullWidth
            error={Boolean(errors.email)}
            helperText={errors.email}
          />

          <TextField
            label="Phone Number"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            fullWidth
          />

          <TextField
            select
            label="Role"
            name="role"
            value={form.role}
            onChange={handleChange}
            fullWidth
            error={Boolean(errors.role)}
            helperText={errors.role || ""}
          >
            {ROLES.map((role) => (
              <MenuItem
                key={role.value}
                value={role.value}
              >
                {role.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            label="Job Position"
            name="position"
            value={form.position}
            onChange={handleChange}
            fullWidth
          />

          <TextField
            label="Department"
            name="department"
            value={form.department}
            onChange={handleChange}
            fullWidth
            error={Boolean(errors.department)}
            helperText={errors.department}
          />

          <TextField
            select
            label="Account Status"
            name="status"
            value={form.status}
            onChange={handleChange}
            fullWidth
          >
            <MenuItem value="Active">Active</MenuItem>
            <MenuItem value="Inactive">Inactive</MenuItem>
          </TextField>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button
          onClick={onClose}
          color="inherit"
          sx={{ fontWeight: 600 }}
        >
          Cancel
        </Button>

        <Button
          variant="contained"
          onClick={handleSubmit}
          sx={{
            borderRadius: 2,
            px: 3,
            fontWeight: 700,
            textTransform: "none",
          }}
        >
          {editingUser ? "Save Changes" : "Create User"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ==============================
// Main Component
// ==============================

export default function AdminUsers() {

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const loadMembers = async () => {
    setLoading(true);

    try {
      const response = await adminService.getMembers();
      const list = Array.isArray(response) ? response : [];

      setEmployees(list.map(mapMember));
      setError("");
    } catch (loadError) {
      console.error("Failed to load users:", loadError);

      setEmployees([]);
      setError(loadError.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadMembers();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // ==============================
  // Statistics
  // ==============================

  const totalUsers = loading ? "..." : employees.length;

  const activeUsers = loading
    ? "..."
    : employees.filter((user) => user.status === "Active").length;

  const inactiveUsers = loading
    ? "..."
    : employees.filter((user) => user.status === "Inactive").length;

  const adminUsers = loading
    ? "..."
    : employees.filter((user) => user.role === "admin").length;

  // ==============================
  // Project Leader Check
  // ==============================

  // ==============================
  // Search and Filters
  // ==============================

  const filteredUsers = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return employees.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search) ||
        (user.department || "")
          .toLowerCase()
          .includes(search) ||
        (user.position || "")
          .toLowerCase()
          .includes(search);

      const matchesRole =
        roleFilter === "All" ||
        getRoleValue(user.role) === roleFilter;

      const matchesStatus =
        statusFilter === "All" ||
        user.status === statusFilter;

      return (
        matchesSearch &&
        matchesRole &&
        matchesStatus
      );
    });
  }, [
    employees,
    searchTerm,
    roleFilter,
    statusFilter,
  ]);

  // ==============================
  // Add User
  // ==============================

  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const handleOpenAdd = () => {
    // Users are created through the shared registration form, in place.
    setAddDialogOpen(true);
  };

  const handleAddSuccess = () => {
    loadMembers();
  };

  // ==============================
  // Edit User
  // ==============================

  const handleOpenEdit = (user) => {
    setEditingUser(user);
    setDialogOpen(true);
  };

  // ==============================
  // Save User
  // ==============================

  const handleSaveUser = () => {
    setSnackbar({
      open: true,
      message: editingUser
        ? "Preview only: the backend has no endpoint to update a user yet, so nothing was saved."
        : "Preview only: the backend creates users through a different form, so nothing was saved.",
      severity: "info",
    });

    setDialogOpen(false);
    setEditingUser(null);
  };

  // ==============================
  // Toggle User Status
  // ==============================

  const handleToggleStatus = async (userId) => {
    const user = employees.find((employee) => employee.id === userId);

    if (!user) return;

    if (user.role === "admin") {
      setSnackbar({
        open: true,
        message: "Admin accounts cannot be locked from here.",
        severity: "warning",
      });

      return;
    }

    try {
      await adminService.lockUnlockUser(userId);

      const newStatus = user.status === "Active" ? "Inactive" : "Active";

      setEmployees((previous) =>
        previous.map((employee) =>
          employee.id === userId ? { ...employee, status: newStatus } : employee
        )
      );

      setSnackbar({
        open: true,
        message: `${user.name} is now ${newStatus}.`,
        severity: "success",
      });
    } catch (lockError) {
      console.error("Failed to change the account status:", lockError);

      setSnackbar({
        open: true,
        message:
          lockError.message || "Failed to change the account status.",
        severity: "error",
      });
    }
  };

  // ==============================
  // Basic Salary (HR and Finance only)
  // ==============================

  const [salaryUser, setSalaryUser] = useState(null);
  const [salaryAmount, setSalaryAmount] = useState("");
  const [salarySaving, setSalarySaving] = useState(false);

  const handleOpenSalary = (user) => {
    setSalaryUser(user);
    setSalaryAmount(user.basicSalary ? String(user.basicSalary) : "");
  };

  const handleSaveSalary = async () => {
    const amount = Number(salaryAmount);

    if (!salaryAmount || Number.isNaN(amount) || amount < 0) {
      setSnackbar({
        open: true,
        message: "Enter a valid salary amount.",
        severity: "error",
      });
      return;
    }

    setSalarySaving(true);

    try {
      await adminService.setBasicSalary(salaryUser.id, amount);

      setEmployees((previous) =>
        previous.map((employee) =>
          employee.id === salaryUser.id
            ? { ...employee, basicSalary: amount }
            : employee
        )
      );

      setSalaryUser(null);
      setSnackbar({
        open: true,
        message: `Basic salary for ${salaryUser.name} set to ${amount}.`,
        severity: "success",
      });
    } catch (salaryError) {
      console.error("Failed to set the basic salary:", salaryError);

      setSnackbar({
        open: true,
        message: salaryError.message || "Failed to set the basic salary.",
        severity: "error",
      });
    } finally {
      setSalarySaving(false);
    }
  };

  // ==============================
  // Delete User
  // ==============================

  const handleOpenDelete = (user) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const handleDeleteUser = () => {
    if (!selectedUser) return;

    setDeleteDialogOpen(false);
    setSelectedUser(null);

    setSnackbar({
      open: true,
      message:
        "Preview only: the backend has no endpoint to delete a user, so nothing was removed.",
      severity: "info",
    });
  };

  // ==============================
  // Render
  // ==============================

  return (
    <Box sx={{ pb: 4 }}>

      {/* Header */}

      <PageHeader
        title="Users Management"
        subtitle="Manage company employees, roles, and account status."
        action={
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              startIcon={<RestartAlt />}
              onClick={loadMembers}
              disabled={loading}
              sx={{
                borderRadius: 2,
                px: 2,
                py: 1.1,
                fontWeight: 700,
                textTransform: "none",
              }}
            >
              Refresh
            </Button>

            <Button
              variant="contained"
              startIcon={<PersonAddAlt1Outlined />}
              onClick={handleOpenAdd}
              sx={{
                borderRadius: 2,
                px: 2.5,
                py: 1.1,
                fontWeight: 700,
                textTransform: "none",
                boxShadow: "none",
              }}
            >
              Add New User
            </Button>
          </Stack>
        }
      />

      <Alert
        severity="info"
        sx={{ mb: 3, borderRadius: 2, alignItems: "center" }}
      >
        The user list and the lock/unlock action are live from the backend.
        Adding, editing and deleting a user are preview only: the backend has
        no endpoint for them yet.
      </Alert>

      {/* Statistics */}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "repeat(4, 1fr)",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <StatCard
          title="Total Users"
          value={totalUsers}
          subtitle="All registered employees"
          icon={<PeopleAltOutlined />}
          color="#2563EB"
          bgColor="#EFF6FF"
        />

        <StatCard
          title="Active Users"
          value={activeUsers}
          subtitle="Currently active accounts"
          icon={<CheckCircleOutlineRounded />}
          color="#16A34A"
          bgColor="#F0FDF4"
        />

        <StatCard
          title="Inactive Users"
          value={inactiveUsers}
          subtitle="Inactive accounts"
          icon={<PersonOffOutlined />}
          color="#D97706"
          bgColor="#FFFBEB"
        />

        <StatCard
          title="Administrators"
          value={adminUsers}
          subtitle="Accounts with Admin role"
          icon={<AdminPanelSettingsOutlined />}
          color="#7C3AED"
          bgColor="#F5F3FF"
        />
      </Box>

      {/* Users Table */}

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 2.5 },
          borderRadius: 3,
          border: "1px solid #E8EDF5",
        }}
      >
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "center" }}
          spacing={2}
          sx={{ mb: 2.5 }}
        >
          <Box>
            <Typography
              fontSize={17}
              fontWeight={700}
              color="#17365D"
            >
              All Users
            </Typography>

            <Typography
              color="text.secondary"
              fontSize={12}
              sx={{ mt: 0.5 }}
            >
              View and manage all company employees.
            </Typography>
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.2}
          >
            <TextField
              size="small"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
              sx={{
                minWidth: { xs: "100%", sm: 210 },

                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  fontSize: 13,
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded
                      fontSize="small"
                      color="action"
                    />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              select
              size="small"
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value)
              }
              sx={{
                minWidth: 135,

                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  fontSize: 13,
                },
              }}
            >
              <MenuItem value="All">All Roles</MenuItem>

              {ROLES.map((role) => (
                <MenuItem
                  key={role.value}
                  value={role.value}
                >
                  {role.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              size="small"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              sx={{
                minWidth: 135,

                "& .MuiOutlinedInput-root": {
                  borderRadius: 2,
                  fontSize: 13,
                },
              }}
            >
              <MenuItem value="All">All Statuses</MenuItem>
              <MenuItem value="Active">Active</MenuItem>
              <MenuItem value="Inactive">Inactive</MenuItem>
            </TextField>
          </Stack>
        </Stack>

        <Typography
          fontSize={12}
          color="text.secondary"
          sx={{ mb: 1.5 }}
        >
          Showing {filteredUsers.length} of {totalUsers} users
        </Typography>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 850 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                {[
                  "User",
                  "Role",
                  "Department",
                  "Status",
                  "Actions",
                ].map((heading) => (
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

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={26} sx={{ color: "#17365D" }} />

                    <Typography
                      fontSize={13}
                      color="text.secondary"
                      sx={{ mt: 1.5 }}
                    >
                      Loading users...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                    <Alert
                      severity="error"
                      sx={{ textAlign: "left" }}
                      action={
                        <Button
                          color="inherit"
                          size="small"
                          onClick={loadMembers}
                          sx={{ textTransform: "none" }}
                        >
                          Retry
                        </Button>
                      }
                    >
                      {error}
                    </Alert>
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length > 0 ? (
                filteredUsers.map((user) => {
                  return (
                    <TableRow
                      key={user.id}
                      hover
                      sx={{
                        "&:last-child td": {
                          borderBottom: 0,
                        },
                      }}
                    >
                      <TableCell sx={{ py: 1.8 }}>
                        <Stack
                          direction="row"
                          spacing={1.3}
                          alignItems="center"
                        >
                          <Avatar
                            sx={{
                              width: 38,
                              height: 38,
                              bgcolor: "#EFF6FF",
                              color: "#2563EB",
                              fontSize: 14,
                              fontWeight: 700,
                            }}
                          >
                            {getInitials(user.name)}
                          </Avatar>

                          <Box>
                            <Typography
                              fontSize={13}
                              fontWeight={700}
                              color="#17365D"
                            >
                              {user.name}
                            </Typography>

                            <Typography
                              fontSize={11}
                              color="text.secondary"
                            >
                              {user.email}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Chip
                          label={getRoleLabel(user.role)}
                          size="small"
                          color={getRoleColor(user.role)}
                          variant="outlined"
                          sx={{
                            fontSize: 11,
                            fontWeight: 600,
                            borderRadius: 1.5,
                          }}
                        />
                      </TableCell>

                      <TableCell>
                        <Typography
                          fontSize={12}
                          color="text.secondary"
                        >
                          {user.department || "Unassigned"}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Chip
                          label={user.status}
                          size="small"
                          color={
                            user.status === "Active"
                              ? "success"
                              : "default"
                          }
                          sx={{
                            fontSize: 11,
                            fontWeight: 600,
                            minWidth: 75,
                          }}
                        />
                      </TableCell>

                      <TableCell>
                        <Stack
                          direction="row"
                          alignItems="center"
                          spacing={0.5}
                        >
                          <Tooltip title="Edit User">
                            <IconButton
                              size="small"
                              onClick={() =>
                                handleOpenEdit(user)
                              }
                              sx={{ color: "#2563EB" }}
                            >
                              <EditOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip
                            title={
                              user.role === "admin"
                                ? "Admin accounts cannot be locked"
                                : user.status === "Active"
                                  ? "Deactivate User"
                                  : "Activate User"
                            }
                          >
                            <span>
                              <IconButton
                                size="small"
                                disabled={user.role === "admin"}
                                onClick={() =>
                                  handleToggleStatus(user.id)
                                }
                                sx={{
                                  color:
                                    user.status === "Active"
                                      ? "#D97706"
                                      : "#16A34A",
                                  "&.Mui-disabled": {
                                    color: "#CBD5E1",
                                  },
                                }}
                              >
                                {user.status === "Active" ? (
                                  <BlockOutlined fontSize="small" />
                                ) : (
                                  <CheckCircleOutlineRounded fontSize="small" />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>

                          {(user.role === "hr" || user.role === "finance") && (
                            <Tooltip title="Set basic salary">
                              <IconButton
                                size="small"
                                onClick={() => handleOpenSalary(user)}
                                sx={{ color: "#7C3AED" }}
                              >
                                <PaidOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}

                          <Tooltip
                            title="Delete User"
                          >
                            <span>
                              <IconButton
                                size="small"
                                onClick={() =>
                                  handleOpenDelete(user)
                                }
                                sx={{
                                  color: "#DC2626",
                                  "&.Mui-disabled": {
                                    color: "#CBD5E1",
                                  },
                                }}
                              >
                                <DeleteOutlineRounded fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    align="center"
                    sx={{ py: 6 }}
                  >
                    <PeopleAltOutlined
                      sx={{
                        fontSize: 35,
                        color: "#CBD5E1",
                        mb: 1,
                      }}
                    />

                    <Typography
                      fontSize={13}
                      color="text.secondary"
                    >
                      {employees.length === 0
                        ? "No users have been added yet."
                        : "No users found matching your search."}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Add / Edit Dialog */}

      <UserDialog
        key={`${editingUser?.id ?? "new"}-${dialogOpen}`}
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditingUser(null);
        }}
        onSave={handleSaveUser}
        editingUser={editingUser}
        users={employees}
      />

      {/* Delete Confirmation */}

      <Dialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ color: "#17365D", fontWeight: 700 }}>
          Add Employee
        </DialogTitle>
        <DialogContent dividers>
          <EmployeeCreateForm onSuccess={handleAddSuccess} />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setAddDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>


      <Dialog

        open={Boolean(salaryUser)}

        onClose={() => setSalaryUser(null)}

        maxWidth="xs"

        fullWidth

      >

        <DialogTitle>Set basic salary</DialogTitle>


        <DialogContent>

          <Typography fontSize={13} color="text.secondary" mb={2}>

            Set the basic salary for {salaryUser?.name}. Only HR and Finance

            accounts can be given a basic salary here.

          </Typography>


          <TextField

            fullWidth

            size="small"

            type="number"

            label="Basic salary"

            value={salaryAmount}

            onChange={(event) => setSalaryAmount(event.target.value)}

            inputProps={{ min: 0 }}

          />

        </DialogContent>


        <DialogActions sx={{ px: 3, pb: 2.5 }}>

          <Button onClick={() => setSalaryUser(null)}>Cancel</Button>


          <Button

            variant="contained"

            onClick={handleSaveSalary}

            disabled={salarySaving}

          >

            {salarySaving ? "Saving..." : "Save salary"}

          </Button>

        </DialogActions>

      </Dialog>


      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 },
        }}
      >
        <DialogTitle>
          <Typography
            fontWeight={800}
            color="#17365D"
            fontSize={18}
          >
            Delete Employee
          </Typography>
        </DialogTitle>

        <DialogContent>
          <Typography
            fontSize={14}
            color="text.secondary"
          >
            Are you sure you want to delete{" "}
            <strong>{selectedUser?.name}</strong>?

            <br />

            This will also remove their attendance records,
            project memberships, and task assignments.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            color="inherit"
            onClick={() => setDeleteDialogOpen(false)}
            sx={{ fontWeight: 600 }}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDeleteUser}
            sx={{
              borderRadius: 2,
              fontWeight: 700,
              textTransform: "none",
            }}
          >
            Delete Employee
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3500}
        onClose={() =>
          setSnackbar((previous) => ({
            ...previous,
            open: false,
          }))
        }
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() =>
            setSnackbar((previous) => ({
              ...previous,
              open: false,
            }))
          }
          sx={{ borderRadius: 2 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}