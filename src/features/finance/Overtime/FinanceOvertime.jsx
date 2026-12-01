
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
  AccessTime,
  CheckCircle,
  Close,
  PendingActions,
  Payments,
  Visibility,
} from "@mui/icons-material";

const initialSessions = [
  {
    id: 1,
    employee: "Ahmed Mohamed",
    department: "Development",
    project: "Smart Work Pulse",
    duration: 180,
    amount: 750,
    reason: "API development and testing",
    date: "2026-12-01",
    status: "Pending",
  },
  {
    id: 2,
    employee: "Sara Ali",
    department: "Human Resources",
    project: "HR Portal",
    duration: 120,
    amount: 500,
    reason: "Employee records update",
    date: "2026-12-01",
    status: "Approved",
  },
  {
    id: 3,
    employee: "Omar Hassan",
    department: "Finance",
    project: "Financial Reports",
    duration: 240,
    amount: 1000,
    reason: "Monthly financial reports",
    date: "2026-11-29",
    status: "Pending",
  },
  {
    id: 4,
    employee: "Mariam Samir",
    department: "Marketing",
    project: "Marketing Campaign",
    duration: 90,
    amount: 350,
    reason: "Campaign preparation",
    date: "2026-11-28",
    status: "Rejected",
  },
  {
    id: 5,
    employee: "Youssef Adel",
    department: "Development",
    project: "Smart Work Pulse",
    duration: 300,
    amount: 1250,
    reason: "Frontend development",
    date: "2026-11-27",
    status: "Approved",
  },
  {
    id: 6,
    employee: "Nour Ahmed",
    department: "Sales",
    project: "Sales Dashboard",
    duration: 150,
    amount: 600,
    reason: "Client follow-up",
    date: "2026-11-26",
    status: "Pending",
  },
  {
    id: 7,
    employee: "Karim Mostafa",
    department: "Operations",
    project: "Operations System",
    duration: 120,
    amount: 450,
    reason: "System maintenance",
    date: "2026-11-25",
    status: "Approved",
  },
];

const formatMoney = (amount) =>
  new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (!hours) return `${remainingMinutes} min`;
  if (!remainingMinutes) return `${hours} hrs`;

  return `${hours} hrs ${remainingMinutes} min`;
};

const cardStyle = {
  height: "100%",
  border: "1px solid #E2E8F0",
  borderRadius: 3,
  boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
};

export default function FinanceOvertime() {
  const [sessions, setSessions] = useState(initialSessions);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [selectedSession, setSelectedSession] = useState(null);

  const departments = [
    "All",
    ...new Set(sessions.map((session) => session.department)),
  ];

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      const matchesSearch =
        session.employee.toLowerCase().includes(search.toLowerCase()) ||
        session.project.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || session.status === statusFilter;

      const matchesDepartment =
        departmentFilter === "All" ||
        session.department === departmentFilter;

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [sessions, search, statusFilter, departmentFilter]);

  const totalAmount = filteredSessions
    .filter((session) => session.status === "Approved")
    .reduce((sum, session) => sum + session.amount, 0);

  const pendingCount = sessions.filter(
    (session) => session.status === "Pending"
  ).length;

  const approvedCount = sessions.filter(
    (session) => session.status === "Approved"
  ).length;

  const totalHours = filteredSessions
    .filter((session) => session.status === "Approved")
    .reduce((sum, session) => sum + session.duration, 0);

  const handleStatusChange = (id, status) => {
    setSessions((previous) =>
      previous.map((session) =>
        session.id === id ? { ...session, status } : session
      )
    );

    setSelectedSession((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  };

  const employeeTotals = useMemo(() => {
    const totals = {};

    filteredSessions
      .filter((session) => session.status === "Approved")
      .forEach((session) => {
        if (!totals[session.employee]) {
          totals[session.employee] = {
            employee: session.employee,
            department: session.department,
            duration: 0,
            amount: 0,
          };
        }

        totals[session.employee].duration += session.duration;
        totals[session.employee].amount += session.amount;
      });

    return Object.values(totals);
  }, [filteredSessions]);

  const summaryCards = [
    {
      title: "Approved Overtime",
      value: formatMoney(totalAmount),
      icon: <Payments />,
      color: "#16A34A",
    },
    {
      title: "Approved Sessions",
      value: approvedCount,
      icon: <CheckCircle />,
      color: "#2563EB",
    },
    {
      title: "Pending Requests",
      value: pendingCount,
      icon: <PendingActions />,
      color: "#F59E0B",
    },
    {
      title: "Approved Hours",
      value: formatDuration(totalHours),
      icon: <AccessTime />,
      color: "#7C3AED",
    },
  ];

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h4"
          fontWeight={700}
          color="#17365D"
          gutterBottom
        >
          Overtime Management
        </Typography>

        <Typography color="text.secondary">
          Review overtime sessions and monitor approved employee overtime.
        </Typography>
      </Box>

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        Demo data only. Approving or rejecting a request changes its status
        locally and does not update the backend.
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
                  {card.value}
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
          Search & Filters
        </Typography>

        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              label="Search employee or project"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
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

          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                label="Status"
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <MenuItem value="All">All Statuses</MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="Approved">Approved</MenuItem>
                <MenuItem value="Rejected">Rejected</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      <Paper
        sx={{
          mb: 3,
          border: "1px solid #E2E8F0",
          borderRadius: 3,
          overflow: "hidden",
          boxShadow: "none",
        }}
      >
        <Box sx={{ p: 2 }}>
          <Typography fontWeight={700} color="#17365D">
            Overtime Sessions
          </Typography>

          <Typography variant="body2" color="text.secondary">
            {filteredSessions.length} session(s) found
          </Typography>
        </Box>

        <TableContainer>
          <Table sx={{ minWidth: 1000 }}>
            <TableHead sx={{ bgcolor: "#F5F7FB" }}>
              <TableRow>
                {[
                  "Employee",
                  "Project",
                  "Duration",
                  "Amount",
                  "Date",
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
              {filteredSessions.map((session) => (
                <TableRow key={session.id} hover>
                  <TableCell>
                    <Typography fontWeight={600}>
                      {session.employee}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {session.department}
                    </Typography>
                  </TableCell>

                  <TableCell>{session.project}</TableCell>
                  <TableCell>{formatDuration(session.duration)}</TableCell>
                  <TableCell>{formatMoney(session.amount)}</TableCell>
                  <TableCell>{session.date}</TableCell>

                  <TableCell>
                    <Chip
                      label={session.status}
                      size="small"
                      color={
                        session.status === "Approved"
                          ? "success"
                          : session.status === "Rejected"
                            ? "error"
                            : "warning"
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
                        onClick={() => setSelectedSession(session)}
                        sx={{ textTransform: "none" }}
                      >
                        Details
                      </Button>

                      {session.status === "Pending" && (
                        <>
                          <Button
                            size="small"
                            color="success"
                            variant="contained"
                            onClick={() =>
                              handleStatusChange(session.id, "Approved")
                            }
                            sx={{ minWidth: 0, px: 1 }}
                          >
                            <CheckCircle fontSize="small" />
                          </Button>

                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            onClick={() =>
                              handleStatusChange(session.id, "Rejected")
                            }
                            sx={{ minWidth: 0, px: 1 }}
                          >
                            <Close fontSize="small" />
                          </Button>
                        </>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}

              {filteredSessions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">
                      No overtime sessions found.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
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
            Employee Overtime Summary
          </Typography>

          <Typography variant="body2" color="text.secondary">
            Approved overtime totals per employee
          </Typography>
        </Box>

        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: "#F5F7FB" }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: "#17365D" }}>
                  Employee
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#17365D" }}>
                  Department
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#17365D" }}>
                  Total Hours
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: "#17365D" }}>
                  Total Amount
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {employeeTotals.map((employee) => (
                <TableRow key={employee.employee}>
                  <TableCell>{employee.employee}</TableCell>
                  <TableCell>{employee.department}</TableCell>
                  <TableCell>{formatDuration(employee.duration)}</TableCell>
                  <TableCell>
                    <Typography fontWeight={700} color="#16A34A">
                      {formatMoney(employee.amount)}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}

              {employeeTotals.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                    No approved overtime records.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog
        open={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        fullWidth
        maxWidth="sm"
      >
        {selectedSession && (
          <>
            <DialogTitle sx={{ color: "#17365D", fontWeight: 700 }}>
              Overtime Session Details
            </DialogTitle>

            <DialogContent dividers>
              <Typography variant="h6" fontWeight={700}>
                {selectedSession.employee}
              </Typography>

              <Typography color="text.secondary">
                {selectedSession.department}
              </Typography>

              <Divider sx={{ my: 2 }} />

              {[
                ["Project", selectedSession.project],
                ["Duration", formatDuration(selectedSession.duration)],
                ["Amount", formatMoney(selectedSession.amount)],
                ["Date", selectedSession.date],
                ["Reason", selectedSession.reason],
              ].map(([label, value]) => (
                <Box
                  key={label}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 2,
                    py: 1.2,
                  }}
                >
                  <Typography color="text.secondary">{label}</Typography>
                  <Typography fontWeight={600} textAlign="right">
                    {value}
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
                <Typography fontWeight={700}>Current Status</Typography>

                <Chip
                  label={selectedSession.status}
                  color={
                    selectedSession.status === "Approved"
                      ? "success"
                      : selectedSession.status === "Rejected"
                        ? "error"
                        : "warning"
                  }
                  variant="outlined"
                />
              </Box>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
              <Button onClick={() => setSelectedSession(null)}>
                Close
              </Button>

              {selectedSession.status === "Pending" && (
                <>
                  <Button
                    color="error"
                    onClick={() =>
                      handleStatusChange(selectedSession.id, "Rejected")
                    }
                  >
                    Reject
                  </Button>

                  <Button
                    variant="contained"
                    color="success"
                    onClick={() =>
                      handleStatusChange(selectedSession.id, "Approved")
                    }
                  >
                    Approve
                  </Button>
                </>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}
