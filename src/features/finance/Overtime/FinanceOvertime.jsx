import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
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
  AccessTime,
  CheckCircle,
  Close,
  PendingActions,
  Payments,
  Visibility,
  Refresh,
  Search,
  RestartAlt,
} from "@mui/icons-material";

import { formatCurrency, formatDate } from "../../../utils/formatters";

const PREVIEW_OVERTIME = [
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

const formatHours = (hours) => (hours === 1 ? "hr" : "hrs");

const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (!hours) return `${remainingMinutes} min`;
  if (!remainingMinutes) return `${hours} ${formatHours(hours)}`;

  return `${hours} ${formatHours(hours)} ${remainingMinutes} min`;
};

const getStatusColor = (status) => {
  switch (status) {
    case "Approved":
      return "success";
    case "Rejected":
      return "error";
    default:
      return "warning";
  }
};

const panelStyle = {
  border: "1px solid #E2E8F0",
  borderRadius: 3,
  boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
};

const summaryColors = {
  green: {
    color: "#16A34A",
    background: "#DCFCE7",
  },
  blue: {
    color: "#2563EB",
    background: "#DBEAFE",
  },
  orange: {
    color: "#D97706",
    background: "#FEF3C7",
  },
  purple: {
    color: "#7C3AED",
    background: "#EDE9FE",
  },
};

export default function FinanceOvertime() {
  const [sessions, setSessions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [selectedSession, setSelectedSession] = useState(null);
  const [message, setMessage] = useState("");

  // Same shape a backend call will have. Swap the mock for the finance
  // overtime endpoint when it exists.
  const loadSessions = async () => {
    setLoading(true);

    try {
      const response = await Promise.resolve(PREVIEW_OVERTIME);

      setSessions(Array.isArray(response) ? response : []);
      setError("");
    } catch (loadError) {
      console.error("Failed to load overtime sessions:", loadError);

      setSessions([]);
      setError(loadError.message || "Failed to load overtime sessions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSessions();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const departments = useMemo(
    () => [
      "All",
      ...new Set(sessions.map((session) => session.department)),
    ],
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      const searchValue = search.toLowerCase();

      const matchesSearch =
        session.employee.toLowerCase().includes(searchValue) ||
        session.project.toLowerCase().includes(searchValue) ||
        session.department.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "All" || session.status === statusFilter;

      const matchesDepartment =
        departmentFilter === "All" ||
        session.department === departmentFilter;

      return matchesSearch && matchesStatus && matchesDepartment;
    });
  }, [sessions, search, statusFilter, departmentFilter]);

  // Summary statistics are calculated from all sessions.
  const approvedSessions = sessions.filter(
    (session) => session.status === "Approved"
  );

  const totalAmount = approvedSessions.reduce(
    (sum, session) => sum + session.amount,
    0
  );

  const approvedCount = approvedSessions.length;

  const pendingCount = sessions.filter(
    (session) => session.status === "Pending"
  ).length;

  const totalHours = approvedSessions.reduce(
    (sum, session) => sum + session.duration,
    0
  );

  const handleStatusChange = (id, status) => {
    setSessions((previous) =>
      previous.map((session) =>
        session.id === id ? { ...session, status } : session
      )
    );

    setSelectedSession((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );

    setMessage(
      `Preview only: the request was marked ${status.toLowerCase()} on this screen and was not saved.`
    );
  };

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setDepartmentFilter("All");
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
      title: "Approved Amount",
      value: loading ? "..." : formatCurrency(totalAmount),
      icon: <Payments />,
      colors: summaryColors.green,
    },
    {
      title: "Approved Sessions",
      value: loading ? "..." : approvedCount,
      icon: <CheckCircle />,
      colors: summaryColors.blue,
    },
    {
      title: "Pending Requests",
      value: loading ? "..." : pendingCount,
      icon: <PendingActions />,
      colors: summaryColors.orange,
    },
    {
      title: "Approved Hours",
      value: loading ? "..." : Math.round(totalHours / 6) / 10,
      icon: <AccessTime />,
      colors: summaryColors.purple,
    },
  ];

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Page Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight={800}
            color="#17365D"
            sx={{ mb: 0.7 }}
          >
            Overtime
          </Typography>

          <Typography color="text.secondary">
            Review overtime sessions and approved employee amounts.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={loadSessions}
          disabled={loading}
          sx={{ textTransform: "none", borderRadius: 2, alignSelf: { xs: "flex-start", sm: "center" } }}
        >
          Refresh
        </Button>
      </Stack>

      <Alert
        severity="info"
        sx={{
          mb: 3,
          borderRadius: 2,
          alignItems: "center",
        }}
      >
        Waiting on the backend: Finance cannot read overtime sessions yet, so
        this page stays on preview data.
      </Alert>

      {message && (
        <Alert
          severity="info"
          onClose={() => setMessage("")}
          sx={{ mb: 3, borderRadius: 2 }}
        >
          {message}
        </Alert>
      )}

      {/* Summary Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
          width: "100%",
        }}
      >
        {summaryCards.map((card) => (
          <Card
            key={card.title}
            sx={{
              ...panelStyle,
              minWidth: 0,
              height: 145,
              display: "flex",
              alignItems: "center",
              transition: "all 0.2s ease",
              "&:hover": {
                transform: "translateY(-3px)",
                boxShadow: "0 8px 20px rgba(15, 23, 42, 0.08)",
              },
            }}
          >
            <CardContent
              sx={{
                width: "100%",
                p: 2.5,
                "&:last-child": { pb: 2.5 },
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={1}
                sx={{ mb: 2 }}
              >
                <Typography
                  color="text.secondary"
                  fontWeight={600}
                  fontSize={13}
                >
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
                    bgcolor: card.colors.background,
                    color: card.colors.color,
                    flexShrink: 0,
                  }}
                >
                  {card.icon}
                </Box>
              </Stack>

              <Typography
                variant="h5"
                fontWeight={800}
                color="#17365D"
                sx={{
                  overflowWrap: "anywhere",
                  fontSize: { xs: 21, sm: 23 },
                }}
              >
                {card.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Search and Filters */}
      <Paper sx={{ ...panelStyle, p: 2.5, mb: 3 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={1}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography fontWeight={700} color="#17365D">
              Search & Filters
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Find overtime requests by employee, project, or department.
            </Typography>
          </Box>

          <Button
            size="small"
            startIcon={<RestartAlt />}
            onClick={handleResetFilters}
            sx={{ textTransform: "none" }}
          >
            Reset Filters
          </Button>
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "repeat(3, minmax(0, 1fr))",
            },
            gap: 2,
          }}
        >
          <TextField
            fullWidth
            size="small"
            label="Search employee or project"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            InputProps={{
              startAdornment: (
                <Search
                  sx={{ color: "text.secondary", mr: 1, fontSize: 20 }}
                />
              ),
            }}
          />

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
                  {department === "All" ? "All Departments" : department}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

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
        </Box>
      </Paper>

      {/* Overtime Sessions Table */}
      <Paper sx={{ ...panelStyle, mb: 3, overflow: "hidden" }}>
        <Box sx={{ p: 2.5 }}>
          <Typography fontWeight={700} color="#17365D">
            Overtime Sessions
          </Typography>

          <Typography variant="body2" color="text.secondary">
            {filteredSessions.length} session(s) found
          </Typography>
        </Box>

        <Divider />

        <TableContainer>
          <Table sx={{ minWidth: 950 }}>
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
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Stack alignItems="center" spacing={1.5}>
                      <CircularProgress size={26} />

                      <Typography color="text.secondary" variant="body2">
                        Loading overtime sessions...
                      </Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              )}

              {!loading && error && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <Alert
                      severity="error"
                      sx={{ mb: 2, textAlign: "left", borderRadius: 2 }}
                    >
                      {error}
                    </Alert>

                    <Button
                      size="small"
                      startIcon={<RestartAlt />}
                      onClick={loadSessions}
                      sx={{ textTransform: "none" }}
                    >
                      Retry
                    </Button>
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                !error &&
                filteredSessions.map((session) => (
                <TableRow key={session.id} hover>
                  <TableCell>
                    <Typography fontWeight={600} color="#17365D">
                      {session.employee}
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                      {session.department}
                    </Typography>
                  </TableCell>

                  <TableCell>{session.project}</TableCell>

                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    {formatDuration(session.duration)}
                  </TableCell>

                  <TableCell sx={{ whiteSpace: "nowrap", fontWeight: 600 }}>
                    {formatCurrency(session.amount)}
                  </TableCell>

                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    {formatDate(session.date, "—")}
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={session.status}
                      size="small"
                      color={getStatusColor(session.status)}
                      variant="outlined"
                    />
                  </TableCell>

                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Visibility />}
                        onClick={() => setSelectedSession(session)}
                        sx={{
                          textTransform: "none",
                          whiteSpace: "nowrap",
                        }}
                      >
                        Details
                      </Button>

                      {session.status === "Pending" && (
                        <>
                          <Button
                            size="small"
                            color="success"
                            variant="contained"
                            aria-label="Approve overtime request"
                            onClick={() =>
                              handleStatusChange(session.id, "Approved")
                            }
                            sx={{ minWidth: 34, px: 1 }}
                          >
                            <CheckCircle fontSize="small" />
                          </Button>

                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            aria-label="Reject overtime request"
                            onClick={() =>
                              handleStatusChange(session.id, "Rejected")
                            }
                            sx={{ minWidth: 34, px: 1 }}
                          >
                            <Close fontSize="small" />
                          </Button>
                        </>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}

              {!loading && !error && filteredSessions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">
                      {sessions.length === 0
                        ? "No overtime sessions yet. They will appear here once the overtime endpoint is connected."
                        : "No overtime sessions match your filters."}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Employee Overtime Summary */}
      <Paper sx={{ ...panelStyle, overflow: "hidden" }}>
        <Box sx={{ p: 2.5 }}>
          <Typography fontWeight={700} color="#17365D">
            Employee Overtime Summary
          </Typography>

          <Typography variant="body2" color="text.secondary">
            Approved overtime totals per employee based on the current filters.
          </Typography>
        </Box>

        <Divider />

        <TableContainer>
          <Table sx={{ minWidth: 600 }}>
            <TableHead sx={{ bgcolor: "#F5F7FB" }}>
              <TableRow>
                {[
                  "Employee",
                  "Department",
                  "Total Hours",
                  "Total Amount",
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
              {employeeTotals.map((employee) => (
                <TableRow key={employee.employee} hover>
                  <TableCell>
                    <Typography fontWeight={600}>
                      {employee.employee}
                    </Typography>
                  </TableCell>

                  <TableCell>{employee.department}</TableCell>

                  <TableCell>
                    {formatDuration(employee.duration)}
                  </TableCell>

                  <TableCell>
                    <Typography fontWeight={700} color="#16A34A">
                      {formatCurrency(employee.amount)}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}

              {!loading && !error && employeeTotals.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">
                      {sessions.length === 0
                        ? "No approved overtime yet."
                        : "No approved overtime records match your filters."}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Session Details Dialog */}
      <Dialog
        open={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        fullWidth
        maxWidth="sm"
      >
        {selectedSession && (
          <>
            <DialogTitle
              sx={{
                color: "#17365D",
                fontWeight: 700,
                pb: 1,
              }}
            >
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
                ["Amount", formatCurrency(selectedSession.amount)],
                ["Date", selectedSession.date],
                ["Reason", selectedSession.reason],
              ].map(([label, value]) => (
                <Box
                  key={label}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 2,
                    py: 1.2,
                  }}
                >
                  <Typography color="text.secondary">{label}</Typography>

                  <Typography
                    fontWeight={600}
                    textAlign="right"
                    sx={{ maxWidth: "65%", overflowWrap: "anywhere" }}
                  >
                    {value}
                  </Typography>
                </Box>
              ))}

              <Divider sx={{ my: 2 }} />

              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography fontWeight={700}>Current Status</Typography>

                <Chip
                  label={selectedSession.status}
                  color={getStatusColor(selectedSession.status)}
                  variant="outlined"
                />
              </Stack>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
              <Button
                onClick={() => setSelectedSession(null)}
                sx={{ textTransform: "none" }}
              >
                Close
              </Button>

              {selectedSession.status === "Pending" && (
                <>
                  <Button
                    color="error"
                    onClick={() =>
                      handleStatusChange(selectedSession.id, "Rejected")
                    }
                    sx={{ textTransform: "none" }}
                  >
                    Reject
                  </Button>

                  <Button
                    variant="contained"
                    color="success"
                    onClick={() =>
                      handleStatusChange(selectedSession.id, "Approved")
                    }
                    sx={{ textTransform: "none" }}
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