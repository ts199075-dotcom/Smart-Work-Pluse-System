/* eslint-disable no-unused-vars */
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Typography,
  Card,
  Stack,
  Button,
  TextField,
  InputAdornment,
  Chip,
  Avatar,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Divider,
  MenuItem,
  LinearProgress,
} from "@mui/material";

import StatCard from "../../../components/common/StatCard";
import {
  approveOvertimeSession,
  getMyTeamOvertimeSessions,
  rejectOvertimeSession,
} from "../../../services/overtimeService";
import { getProjectMembers } from "../../../services/projectService";

import {
  AccessTimeRounded,
  GroupsRounded,
  CheckCircleRounded,
  CancelRounded,
  PendingActionsRounded,
  SearchRounded,
  VisibilityRounded,
  CloseRounded,
  CalendarTodayRounded,
  WorkOutlined,
  PersonOutlined,
} from "@mui/icons-material";

// The list endpoint answers with the raw session: a status number, the
// duration in minutes and an employee id, but no employee name. Everything the
// table shows is derived from those fields here, and the name is looked up from
// the project members endpoint rather than invented.
const STATUS_BY_VALUE = { 0: "Pending", 1: "Approved", 2: "Rejected" };

const formatHours = (minutes) => {
  const total = Number(minutes || 0);

  if (!total) return 0;

  return total % 60 === 0 ? total / 60 : Number((total / 60).toFixed(1));
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const initialsOf = (name, fallback) => {
  const words = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return String(fallback || "?").slice(0, 2).toUpperCase();
  }

  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
};

// Sessions carry the employee id only, so the names come from the members of
// the projects those sessions belong to (GET /api/Project/{id}/members, which
// a team leader may read). A member that cannot be read falls back to the id.
const loadEmployeeNames = async (sessions) => {
  const projectIds = [
    ...new Set(
      sessions
        .map((session) => Number(session?.projectId ?? session?.ProjectId))
        .filter((id) => Number.isFinite(id) && id > 0)
    ),
  ];

  const results = await Promise.allSettled(
    projectIds.map((projectId) => getProjectMembers(projectId))
  );

  const names = new Map();

  results.forEach((result) => {
    if (result.status !== "fulfilled" || !Array.isArray(result.value)) return;

    result.value.forEach((member) => {
      const id = member?.employeeId ?? member?.EmployeeId;
      const fullName = member?.fullName ?? member?.FullName;

      if (id && fullName) names.set(String(id), fullName);
    });
  });

  return names;
};

const toRequestRow = (session, names) => {
  const sessionId = session?.id ?? session?.Id;
  const employeeId = String(session?.employeeId ?? session?.EmployeeId ?? "");
  const fullName = names.get(employeeId) || "";
  const status = Number(session?.status ?? session?.Status);

  return {
    id: sessionId,
    sessionId,
    employee: fullName || employeeId || "Unknown employee",
    avatar: initialsOf(fullName, employeeId),
    project: session?.projectName ?? session?.ProjectName ?? "—",
    date: formatDate(session?.startedAt ?? session?.StartedAt ?? session?.endedAt ?? session?.EndedAt),
    hours: formatHours(session?.durationMinutes ?? session?.DurationMinutes),
    status: STATUS_BY_VALUE[status] || "Pending",
    reason: session?.reason ?? session?.Reason ?? "",
  };
};

const statusStyles = {
  Pending: {
    color: "#D97706",
    backgroundColor: "#FEF3C7",
  },
  Approved: {
    color: "#15803D",
    backgroundColor: "#DCFCE7",
  },
  Rejected: {
    color: "#DC2626",
    backgroundColor: "#FEE2E2",
  },
};

function StatusChip({ status }) {
  const style = statusStyles[status];

  return (
    <Chip
      label={status}
      size="small"
      sx={{
        color: style.color,
        backgroundColor: style.backgroundColor,
        fontWeight: 600,
        fontSize: 12,
        borderRadius: 2,
        minWidth: 85,
      }}
    />
  );
}

function TeamLeaderOvertime() {
  const [requests, setRequests] = useState([]);
  const [activeTab, setActiveTab] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [decidingId, setDecidingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // A 404 means the listing endpoint is not deployed yet, which is not an
  // error to shout about: the page says so in its empty state instead.
  const [listingMissing, setListingMissing] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);

    try {
      const response = await getMyTeamOvertimeSessions();
      const sessions = Array.isArray(response) ? response : [];
      const names = await loadEmployeeNames(sessions);

      setRequests(sessions.map((session) => toRequestRow(session, names)));
      setListingMissing(false);
      setLoadError("");
    } catch (requestError) {
      setRequests([]);

      if (requestError?.status === 404) {
        // The listing action is not deployed yet. That is the state the empty
        // copy describes, so it is not logged or shown as a failure.
        setListingMissing(true);
        setLoadError("");
      } else {
        console.error("Failed to load team overtime:", requestError);

        setListingMissing(false);
        setLoadError(
          requestError?.message || "Failed to load the team overtime requests."
        );
      }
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

  const summary = useMemo(() => {
    return {
      total: requests.length,
      pending: requests.filter((request) => request.status === "Pending").length,
      approved: requests.filter((request) => request.status === "Approved").length,
      rejected: requests.filter((request) => request.status === "Rejected").length,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const matchesTab =
        activeTab === "All" || request.status === activeTab;

      const searchValue = searchTerm.toLowerCase();

      const matchesSearch =
        request.employee.toLowerCase().includes(searchValue) ||
        request.project.toLowerCase().includes(searchValue) ||
        request.role.toLowerCase().includes(searchValue);

      return matchesTab && matchesSearch;
    });
  }, [requests, activeTab, searchTerm]);

  // Approve and reject call the real endpoints, and every row now carries the
  // backend session id the list endpoint returned.
  const handleDecision = async (request, approve) => {
    if (!request?.sessionId) return;

    setDecidingId(request.sessionId);

    try {
      if (approve) {
        await approveOvertimeSession(request.sessionId);
      } else {
        await rejectOvertimeSession(request.sessionId);
      }

      const status = approve ? "Approved" : "Rejected";

      setRequests((currentRequests) =>
        currentRequests.map((row) =>
          row.sessionId === request.sessionId ? { ...row, status } : row
        )
      );

      setSelectedRequest((currentRequest) =>
        currentRequest?.sessionId === request.sessionId
          ? { ...currentRequest, status }
          : currentRequest
      );

      setFeedback({
        severity: "success",
        text: approve ? "Overtime approved." : "Overtime rejected.",
      });
    } catch (decisionError) {
      setFeedback({
        severity: "error",
        text: decisionError.message || "The decision was not saved.",
      });
    } finally {
      setDecidingId(null);
    }
  };

  const handleCloseDetails = () => {
    setSelectedRequest(null);
  };

  const totalHours = requests.reduce(
    (total, request) => total + request.hours,
    0
  );

  return (
    <Box>
      {feedback && (
        <Alert
          severity={feedback.severity}
          onClose={() => setFeedback(null)}
          sx={{ mb: 3 }}
        >
          {feedback.text}
        </Alert>
      )}
      {/* Page Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ mb: 4, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }}}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Overtime Requests
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 0.7 }}>
            Review and manage your team members' overtime requests.
          </Typography>
        </Box>

        <Chip
          icon={<AccessTimeRounded />}
          label={`${totalHours} Total Requested Hours`}
          sx={{
            backgroundColor: "#DBEAFE",
            color: "#1D4ED8",
            fontWeight: 600,
            borderRadius: 2,
          }}
        />
      </Stack>

      {/* Summary Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "repeat(4, 1fr)",
          },
          gap: 2,
          mb: 4,
        }}
      >
        <StatCard
          title="Total Requests"
          value={summary.total}
          subtitle="All overtime requests"
          icon={<GroupsRounded />}
          color="#2563EB"
          background="#DBEAFE"
        />

        <StatCard
          title="Pending Requests"
          value={summary.pending}
          subtitle="Waiting for your review"
          icon={<PendingActionsRounded />}
          color="#D97706"
          background="#FEF3C7"
        />

        <StatCard
          title="Approved Requests"
          value={summary.approved}
          subtitle="Successfully approved"
          icon={<CheckCircleRounded />}
          color="#16A34A"
          background="#DCFCE7"
        />

        <StatCard
          title="Rejected Requests"
          value={summary.rejected}
          subtitle="Requests not approved"
          icon={<CancelRounded />}
          color="#DC2626"
          background="#FEE2E2"
        />
      </Box>

      {loadError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {loadError}
        </Alert>
      )}

      {/* Requests Section */}
      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <Box sx={{ p: 3 }}>
          <Stack
            direction={{ xs: "column", md: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", md: "center" } }}
            spacing={2}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Team Overtime Requests
              </Typography>

              <Typography color="text.secondary" sx={{ mt: 0.5, fontSize: 13}}>
                Track and review overtime requests from your team.
              </Typography>
            </Box>

            <TextField
              size="small"
              placeholder="Search employee or project..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              sx={{ width: { xs: "100%", md: 290 } }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchRounded fontSize="small" />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Stack>

          {/* Tabs */}
          <Box sx={{ borderBottom: 1, borderColor: "divider", mt: 3 }}>
            <Tabs
              value={activeTab}
              onChange={(_, newValue) => setActiveTab(newValue)}
              variant="scrollable"
              scrollButtons="auto"
            >
              <Tab label={`All (${summary.total})`} value="All" />
              <Tab label={`Pending (${summary.pending})`} value="Pending" />
              <Tab label={`Approved (${summary.approved})`} value="Approved" />
              <Tab label={`Rejected (${summary.rejected})`} value="Rejected" />
            </Tabs>
          </Box>
        </Box>

        {/* Requests Table */}
        <TableContainer component={Paper} elevation={0}>
          <Table sx={{ minWidth: 850 }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                <TableCell sx={{ fontWeight: 700 }}>Employee</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Project</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Hours</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} sx={{ py: 4 }}>
                    <LinearProgress />
                  </TableCell>
                </TableRow>
              ) : filteredRequests.length > 0 ? (
                filteredRequests.map((request) => (
                  <TableRow
                    key={request.id}
                    hover
                    sx={{ "&:last-child td": { borderBottom: 0 } }}
                  >
                    <TableCell>
                      <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
                        <Avatar
                          sx={{
                            width: 38,
                            height: 38,
                            fontSize: 13,
                            fontWeight: 600,
                            backgroundColor: "#E0E7FF",
                            color: "#3730A3",
                          }}
                        >
                          {request.avatar}
                        </Avatar>

                        <Box>
                          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                            {request.employee}
                          </Typography>

                        </Box>
                      </Stack>
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontSize: 13, fontWeight: 500 }}>
                        {request.project}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontSize: 13 }} color="text.secondary">
                        {request.date}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                        {request.hours} hrs
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <StatusChip status={request.status} />
                    </TableCell>

                    <TableCell align="center">
                      <Stack
                        direction="row"
                        spacing={0.5}
                        sx={{
                            justifyContent: "center",
                            alignItems: "center",
                        }}
                     >
                        <IconButton
                          size="small"
                          onClick={() => setSelectedRequest(request)}
                          title="View details"
                        >
                          <VisibilityRounded fontSize="small" />
                        </IconButton>

                        {request.status === "Pending" && (
                          <>
                            <IconButton
                              size="small"
                              color="success"
                              disabled={
                                !request.sessionId ||
                                decidingId === request.sessionId
                              }
                              onClick={() => handleDecision(request, true)}
                              title={
                                request.sessionId
                                  ? "Approve this overtime session"
                                  : "This session has no id to approve"
                              }
                            >
                              <CheckCircleRounded fontSize="small" />
                            </IconButton>

                            <IconButton
                              size="small"
                              color="error"
                              disabled={
                                !request.sessionId ||
                                decidingId === request.sessionId
                              }
                              onClick={() => handleDecision(request, false)}
                              title={
                                request.sessionId
                                  ? "Reject this overtime session"
                                  : "This session has no id to reject"
                              }
                            >
                              <CancelRounded fontSize="small" />
                            </IconButton>
                          </>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6}>
                    <Box sx={{ py: 6, textAlign: "center" }}>
                      <AccessTimeRounded
                        sx={{ fontSize: 40, color: "text.disabled", mb: 1 }}
                      />

                      <Typography sx={{ fontWeight: 600 }}>
                        No team overtime to show yet
                      </Typography>

                      <Typography
                        color="text.secondary"
                        sx={{ fontSize: 13, maxWidth: 470, mx: "auto" }}
                      >
                        {listingMissing
                          ? "You can approve or reject a session, but the backend has no endpoint that lists a manager's team sessions yet, so nothing appears here until it lands."
                          : "No overtime session has been charged to the projects you lead yet."}
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Divider />

        <Box sx={{ p: 2, backgroundColor: "#FAFBFC" }}>
          <Typography sx={{ fontSize: 12 }} color="text.secondary">
            Showing {filteredRequests.length} of {requests.length} requests
          </Typography>
        </Box>
      </Card>

      {/* Request Details Dialog */}
      <Dialog
        open={Boolean(selectedRequest)}
        onClose={handleCloseDetails}
        fullWidth
        maxWidth="sm"
      >
        {selectedRequest && (
          <>
            <DialogTitle sx={{ pb: 1 }}>
              <Stack
                direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}
              >
                <Typography sx={{ fontWeight: 700 }} variant="h6">
                  Overtime Request Details
                </Typography>

                <IconButton onClick={handleCloseDetails} size="small">
                  <CloseRounded />
                </IconButton>
              </Stack>
            </DialogTitle>

            <DialogContent>
              <Stack spacing={2.5} sx={{ mt: 1 }}>
                <Stack direction="row" sx={{ alignItems: "center" }} spacing={2}>
                  <Avatar
                    sx={{
                      width: 52,
                      height: 52,
                      backgroundColor: "#E0E7FF",
                      color: "#3730A3",
                    }}
                  >
                    {selectedRequest.avatar}
                  </Avatar>

                  <Box>
                    <Typography sx={{ fontWeight: 700 }}>
                      {selectedRequest.employee}
                    </Typography>

                  </Box>
                </Stack>

                <Divider />

                <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
                  <WorkOutlined color="action" />

                  <Box>
                    <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                      Project
                    </Typography>

                    <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
                      {selectedRequest.project}
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
                  <CalendarTodayRounded color="action" />

                  <Box>
                    <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                      Overtime Date
                    </Typography>

                    <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
                      {selectedRequest.date}
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
                  <AccessTimeRounded color="action" />

                  <Box>
                    <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                      Requested Hours
                    </Typography>

                    <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
                      {selectedRequest.hours} Hours
                    </Typography>
                  </Box>
                </Stack>

                <Box>
                  <Typography color="text.secondary" sx={{ fontSize: 12, mb: 1 }}>
                    Reason
                  </Typography>

                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      backgroundColor: "#F8FAFC",
                    }}
                  >
                    <Typography sx={{ fontSize: 13 }}>
                      {selectedRequest.reason || "No reason was given."}
                    </Typography>
                  </Box>
                </Box>

                <Stack
                  direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}
                >
                  <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                    Request Status
                  </Typography>

                  <StatusChip status={selectedRequest.status} />
                </Stack>
              </Stack>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 3 }}>
              {selectedRequest.status === "Pending" ? (
                <>
                  <Button
                    color="error"
                    variant="outlined"
                    disabled={
                      !selectedRequest.sessionId ||
                      decidingId === selectedRequest.sessionId
                    }
                    onClick={() => handleDecision(selectedRequest, false)}
                  >
                    Reject
                  </Button>

                  <Button
                    variant="contained"
                    color="success"
                    disabled={
                      !selectedRequest.sessionId ||
                      decidingId === selectedRequest.sessionId
                    }
                    onClick={() => handleDecision(selectedRequest, true)}
                  >
                    Approve Request
                  </Button>
                </>
              ) : (
                <Button variant="contained" onClick={handleCloseDetails}>
                  Close
                </Button>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}

export default TeamLeaderOvertime;