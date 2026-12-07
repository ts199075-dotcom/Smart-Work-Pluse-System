import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Typography,
  Alert,
  Card,
  CardContent,
  Grid,
  TextField,
  MenuItem,
  Chip,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Stack,
} from "@mui/material";

import AccessTime from "@mui/icons-material/AccessTime";
import CheckCircle from "@mui/icons-material/CheckCircle";
import PendingActions from "@mui/icons-material/PendingActions";
import Search from "@mui/icons-material/Search";
import RestartAlt from "@mui/icons-material/RestartAlt";

import PageHeader from "../../../components/common/PageHeader";
import {
  getAllOvertimeSessions,
  getOvertimeSessionsByEmployee,
} from "../../../services/overtimeService";
import { formatCurrency, formatDate } from "../../../utils/formatters";

// OvertimeStatus in the backend: 0 Pending, 1 Approved, 2 Rejected.
const STATUS_META = {
  0: { label: "Pending", color: "warning" },
  1: { label: "Approved", color: "success" },
  2: { label: "Rejected", color: "error" },
};

const getStatusMeta = (status) =>
  STATUS_META[Number(status)] ?? { label: "Unknown", color: "default" };

const shortId = (value) =>
  value ? `${String(value).slice(0, 8)}…` : "—";

const formatTime = (value) => {
  if (!value) return "—";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatHours = (minutes) => {
  const total = Number(minutes || 0);

  return `${(total / 60).toFixed(total % 60 === 0 ? 0 : 1)} hrs`;
};

export default function HROvertime() {
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // One employee's sessions, loaded from
  // GET /api/OvertimeSession/member/{employeeId}.
  const [employeeFilter, setEmployeeFilter] = useState("All");
  const [employeeSessions, setEmployeeSessions] = useState([]);
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [employeeError, setEmployeeError] = useState("");

  // GET /api/OvertimeSession - Admin and HR. The response carries the employee
  // id, the project and the money, but no employee name.
  const loadRequests = useCallback(async () => {
    setLoading(true);

    try {
      const response = await getAllOvertimeSessions();
      const list = Array.isArray(response) ? response : [];

      setRequests(list);
      setError("");
    } catch (loadError) {
      console.error("Failed to load overtime sessions:", loadError);

      setRequests([]);
      setError(loadError.message || "Failed to load overtime sessions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRequests();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadRequests]);

  // The employee ids present in the company list, for the employee picker.
  const employeeIds = useMemo(
    () => [...new Set(requests.map((row) => row.employeeId).filter(Boolean))],
    [requests]
  );

  const handleEmployeeChange = async (event) => {
    const employeeId = event.target.value;

    setEmployeeFilter(employeeId);
    setEmployeeError("");

    if (employeeId === "All") {
      setEmployeeSessions([]);
      return;
    }

    setEmployeeLoading(true);

    try {
      const response = await getOvertimeSessionsByEmployee(employeeId);

      setEmployeeSessions(Array.isArray(response) ? response : []);
    } catch (loadError) {
      console.error("Failed to load the employee's overtime sessions:", loadError);

      setEmployeeSessions([]);
      setEmployeeError(
        loadError.status === 404
          ? "This employee has no overtime sessions."
          : loadError.status === 403
            ? "Your role is not allowed to read this employee's sessions."
            : loadError.message || "Failed to load this employee's sessions."
      );
    } finally {
      setEmployeeLoading(false);
    }
  };

  const pending = requests.filter((r) => Number(r.status) === 0).length;

  const approved = requests.filter((r) => Number(r.status) === 1).length;

  const totalHours = requests
    .filter((r) => Number(r.status) === 1)
    .reduce((sum, r) => sum + Number(r.durationMinutes || 0) / 60, 0);

  const approvedAmount = requests
    .filter((r) => Number(r.status) === 1)
    .reduce((sum, r) => sum + Number(r.amount || 0), 0);

  // Picking an employee swaps the table to that employee's sessions.
  const sourceRows = employeeFilter === "All" ? requests : employeeSessions;

  const tableLoading = loading || employeeLoading;

  const filtered = sourceRows.filter((row) => {
    const needle = search.trim().toLowerCase();
    const matchesSearch =
      !needle ||
      String(row.employeeId || "").toLowerCase().includes(needle) ||
      String(row.projectName || "").toLowerCase().includes(needle) ||
      String(row.reason || "").toLowerCase().includes(needle);

    const matchesStatus =
      statusFilter === "All" || getStatusMeta(row.status).label === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const cards = [
    {
      title: "Total Sessions",
      value: requests.length,
      icon: <AccessTime />,
      color: "#2563EB",
    },
    {
      title: "Pending",
      value: pending,
      icon: <PendingActions />,
      color: "#D97706",
    },
    {
      title: "Approved",
      value: approved,
      icon: <CheckCircle />,
      color: "#16A34A",
    },
    {
      title: "Approved Amount",
      value: formatCurrency(approvedAmount),
      icon: <AccessTime />,
      color: "#2563EB",
    },
  ];

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title="Overtime"
        subtitle="Every overtime session in the company, with the hours and money it carries"
        action={
          <Button
            variant="outlined"
            startIcon={<RestartAlt />}
            onClick={loadRequests}
            disabled={loading}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Refresh
          </Button>
        }
      />

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2, alignItems: "center" }}>
        Live data from <strong>GET /api/OvertimeSession</strong>. Deciding on a
        session is the project manager&apos;s job: PUT
        /api/OvertimeSession/&#123;id&#125;/approve and /reject are Manager-only,
        and there is still no endpoint that lists a manager&apos;s sessions, so
        HR and Admin see them read-only here.
      </Alert>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 2 }}
          action={
            <Button
              size="small"
              onClick={loadRequests}
              sx={{ textTransform: "none", color: "inherit" }}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Statistics */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {cards.map((card) => (
          <Grid size={{ xs: 12, sm: 6, md: 3 }} key={card.title}>
            <Card
              elevation={0}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
                height: "100%",
              }}
            >
              <CardContent>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      {card.title}
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 700, mt: 1 }}>
                      {card.value}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      bgcolor: `${card.color}18`,
                      color: card.color,
                      width: 48,
                      height: 48,
                      borderRadius: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {card.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Filters */}
      <Card
        elevation={0}
        sx={{ border: "1px solid", borderColor: "divider", borderRadius: 3, mb: 3 }}
      >
        <CardContent>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search employee id, project or reason..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <Search sx={{ mr: 1, color: "text.secondary" }} />
                    ),
                  },
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Session Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <MenuItem value="All">All sessions</MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="Approved">Approved</MenuItem>
                <MenuItem value="Rejected">Rejected</MenuItem>
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, md: 3 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Employee"
                value={employeeFilter}
                onChange={handleEmployeeChange}
                helperText="Loads one employee's sessions"
              >
                <MenuItem value="All">All employees</MenuItem>

                {employeeIds.map((employeeId) => (
                  <MenuItem key={employeeId} value={employeeId}>
                    {shortId(employeeId)}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Sessions table */}
      <Card elevation={0} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Box
          sx={{
            p: 2.5,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Overtime Sessions
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {tableLoading
                ? "Loading from the backend..."
                : `${filtered.length} session(s) · ${totalHours.toFixed(1)} approved hour(s)`}
            </Typography>
          </Box>

          <Chip label={`${filtered.length} Sessions`} variant="outlined" />
        </Box>

        <TableContainer component={Paper} elevation={0}>
          <Table sx={{ minWidth: 900 }}>
            <TableHead>
              <TableRow>
                <TableCell>Employee</TableCell>
                <TableCell>Project</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Time</TableCell>
                <TableCell>Hours</TableCell>
                <TableCell>Amount</TableCell>
                <TableCell>Reason</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {tableLoading && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <Stack spacing={1.5} sx={{ alignItems: "center" }}>
                      <CircularProgress size={26} />
                      <Typography color="text.secondary" variant="body2">
                        Loading overtime sessions...
                      </Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              )}

              {!tableLoading &&
                filtered.map((request) => (
                  <TableRow key={request.id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {shortId(request.employeeId)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {request.employeeId || "—"}
                      </Typography>
                    </TableCell>

                    <TableCell>{request.projectName || "—"}</TableCell>
                    <TableCell>{formatDate(request.startedAt)}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {formatTime(request.startedAt)} - {formatTime(request.endedAt)}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={formatHours(request.durationMinutes)}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {formatCurrency(request.amount)}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 240 }}>{request.reason || "—"}</TableCell>

                    <TableCell>
                      <Chip
                        label={getStatusMeta(request.status).label}
                        color={getStatusMeta(request.status).color}
                        size="small"
                      />
                    </TableCell>
                  </TableRow>
                ))}

              {!tableLoading && filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 5 }}>
                    {employeeError
                      ? employeeError
                      : employeeFilter !== "All"
                        ? "This employee has no overtime session yet."
                        : requests.length === 0
                          ? "No overtime session has been created yet."
                          : "No session matches this search or status filter."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </Box>
  );
}
