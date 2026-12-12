import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Typography,
  Paper,
  Button,
  Chip,
  TextField,
  MenuItem,
  Divider,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";

import {
  AccessTimeRounded,
  CheckCircleRounded,
  PendingActionsRounded,
  CancelRounded,
  AddRounded,
} from "@mui/icons-material";

import DetailsDialog from "../../../components/common/DetailsDialog";

import {
  getMyOvertimeSessions,
  getMyOvertimeSummary,
  getOvertimeSessionById,
  createOvertimeSession,
  cancelOvertimeSession,
  stopOvertimeSession,
} from "../../../services/overtimeService";
import { getProjects } from "../../../services/projectService";
import { getMyTasks } from "../../../services/projectTaskService";
import { formatCurrency } from "../../../utils/formatters";

const statusStyles = {
  Approved: {
    background: "#DCFCE7",
    color: "#15803D",
  },
  Pending: {
    background: "#FEF3C7",
    color: "#B45309",
  },
  Rejected: {
    background: "#FEE2E2",
    color: "#B91C1C",
  },
};

function formatDuration(minutes = 0) {
  const total = Number(minutes || 0);

  if (total <= 0) return "—";

  const hours = Math.floor(total / 60);
  const remainingMinutes = total % 60;

  return `${hours}h ${String(remainingMinutes).padStart(2, "0")}m`;
}

function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatAmount(amount) {
  return formatCurrency(amount);
}

function getStatus(status) {
  if (typeof status === "string") {
    const normalized = status.toLowerCase();

    if (normalized === "approved") return "Approved";
    if (normalized === "rejected") return "Rejected";

    return "Pending";
  }

  switch (status) {
    case 1:
      return "Approved";
    case 2:
      return "Rejected";
    default:
      return "Pending";
  }
}

function SectionTitle({ title, subtitle }) {
  return (
    <Box sx={{ mb: 3 }}>
      <Typography
        variant="h5"
        sx={{ mb: 1, lineHeight: 1.4 }}
      >
        {title}
      </Typography>

      {subtitle && (
        <Typography
          color="text.secondary"
          sx={{ lineHeight: 1.7, fontSize: 13}}
        >
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

function MemberOvertime() {
  const [projects, setProjects] = useState([]);
  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [stoppingId, setStoppingId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const [sessionDetails, setSessionDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [formData, setFormData] = useState({
    projectId: "",
    reason: "",
  });

  const loadOvertimeData = async () => {
    try {
      const [projectsData, tasksData, sessionsData, summaryData] =
        await Promise.all([
          getProjects(),
          getMyTasks(),
          getMyOvertimeSessions(),
          getMyOvertimeSummary(),
        ]);

      // GET /api/Project is not scoped to the caller, so the dropdown may only
      // offer the projects this employee actually has tasks in - the same
      // filter the Projects & Tasks screen applies. No tasks means no options.
      const allProjects = Array.isArray(projectsData) ? projectsData : [];
      const myTasks = Array.isArray(tasksData) ? tasksData : [];
      const assignedProjectIds = [
        ...new Set(myTasks.map((task) => Number(task.projectId))),
      ];
      const assignedProjects = allProjects.filter((project) =>
        assignedProjectIds.includes(Number(project.id))
      );

      setProjects(assignedProjects);

      setFormData((previous) =>
        previous.projectId &&
        !assignedProjects.some(
          (project) => String(project.id) === String(previous.projectId)
        )
          ? { ...previous, projectId: "" }
          : previous
      );

      setRequests(Array.isArray(sessionsData) ? sessionsData : []);
      setSummary(summaryData || null);

      setError("");
    } catch (err) {
      console.error("Failed to load overtime data:", err);

      setError(
        err.message || "Failed to load overtime information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadOvertimeData();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // A session is running once the manager approved it and it has not been
  // stopped yet: status 1 is Approved in OvertimeStatus.
  const isRunning = (request) =>
    Number(request.status) === 1 &&
    Boolean(request.startedAt) &&
    !request.endedAt;

  const handleStop = async (request) => {
    setStoppingId(request.id);
    setMessage("");

    try {
      await stopOvertimeSession(request.id);

      setMessage("Your overtime session was stopped and sent for payment.");

      await loadOvertimeData();
    } catch (stopError) {
      console.error("Failed to stop the overtime session:", stopError);

      setMessage(stopError.message || "Failed to stop the session.");
    } finally {
      setStoppingId(null);
    }
  };

  // Cancelling is only for a request that has not been approved yet: the
  // endpoint refuses anything that is not Pending, and it only answers for the
  // employee's own request.
  const handleCancel = async () => {
    if (!cancelTarget) return;

    setCancelling(true);
    setMessage("");

    try {
      await cancelOvertimeSession(cancelTarget.id);

      setMessage("Your overtime request was cancelled.");
      setCancelTarget(null);

      await loadOvertimeData();
    } catch (cancelError) {
      console.error("Failed to cancel the overtime request:", cancelError);

      setMessage(cancelError.message || "Failed to cancel the request.");
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const handleRetry = () => {
    setLoading(true);
    setError("");
    loadOvertimeData();
  };

  // GET /api/OvertimeSession/{id} - the full record behind one history row.
  // The endpoint only answers for the signed-in employee, so a 404 means the
  // session is gone and a 403 means the role may not read it; both stay inside
  // the dialog.
  const openSessionDetails = async (request) => {
    setSessionDetails(request);
    setDetailsLoading(true);
    setDetailsError("");

    try {
      const fullSession = await getOvertimeSessionById(request.id);

      setSessionDetails({ ...request, ...(fullSession || {}) });
    } catch (detailsLoadError) {
      console.error("Failed to load the overtime session:", detailsLoadError);

      setDetailsError(
        detailsLoadError.status === 404
          ? "This overtime session no longer exists."
          : detailsLoadError.status === 403
            ? "You are not allowed to open this session."
            : detailsLoadError.message || "Failed to load the session details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const normalizedRequests = useMemo(() => {
    return requests.map((request) => ({
      ...request,
      displayStatus: getStatus(request.status),
    }));
  }, [requests]);

  const calculatedSummary = useMemo(() => {
    const pendingSessions = normalizedRequests.filter(
      (request) => request.displayStatus === "Pending"
    );

    const rejectedSessions = normalizedRequests.filter(
      (request) => request.displayStatus === "Rejected"
    );

    const pendingDuration = pendingSessions.reduce(
      (total, request) => total + (request.durationMinutes || 0),
      0
    );

    const rejectedDuration = rejectedSessions.reduce(
      (total, request) => total + (request.durationMinutes || 0),
      0
    );

    return {
      pendingCount: pendingSessions.length,
      pendingDuration,
      rejectedCount: rejectedSessions.length,
      rejectedDuration,
    };
  }, [normalizedRequests]);

  const summaryCards = [
    {
      title: "Approved Amount",
      value: formatAmount(summary?.approvedAmount),
      description: `${formatDuration(
        summary?.totalDurationMinutes || 0
      )} recorded in total (all statuses)`,
      icon: CheckCircleRounded,
      color: "#16A34A",
      background: "#DCFCE7",
    },
    {
      title: "Pending Review",
      value: calculatedSummary.pendingCount,
      description: `${formatDuration(
        calculatedSummary.pendingDuration
      )} awaiting approval`,
      icon: PendingActionsRounded,
      color: "#D97706",
      background: "#FEF3C7",
    },
    {
      title: "Rejected",
      value: calculatedSummary.rejectedCount,
      description: `${formatDuration(
        calculatedSummary.rejectedDuration
      )} not approved`,
      icon: CancelRounded,
      color: "#DC2626",
      background: "#FEE2E2",
    },
  ];

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  };

  const resetForm = () => {
    setFormData({
      projectId: "",
      date: "",
      startTime: "18:00",
      endTime: "20:30",
      reason: "",
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setMessage("");

    if (!formData.projectId) {
      setMessage("Please select a project.");
      return;
    }

    if (!formData.reason.trim()) {
      setMessage("Please describe the extra work.");
      return;
    }

    if (formData.reason.trim().length < 5) {
      setMessage("Reason must contain at least 5 characters.");
      return;
    }

    if (formData.reason.trim().length > 500) {
      setMessage("Reason cannot exceed 500 characters.");
      return;
    }

    // CreateOvertimeSessionRequest carries only the project and the reason:
    // the backend starts the clock when the project manager approves and stops
    // it when the employee stops it, so there is no time window to send.
    const payload = {
      projectId: Number(formData.projectId),
      reason: formData.reason.trim(),
    };

    try {
      setSubmitting(true);

      await createOvertimeSession(payload);

      setMessage(
        "Your overtime request has been sent to your project manager for approval."
      );

      resetForm();

      await loadOvertimeData();
    } catch (err) {
      console.error("Failed to submit overtime request:", err);

      setMessage(
        err.message || "Failed to submit overtime request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "300px" }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, mb: 4 }}
      >
        <Box>
          <Typography
            variant="h3"
            sx={{ mb: 1, lineHeight: 1.3 }}
          >
            My Overtime
          </Typography>

          <Typography
            color="text.secondary"
            sx={{ lineHeight: 1.7, fontSize: 13}}
          >
            Submit extra hours for approval. Only approved hours are paid.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddRounded />}
          onClick={() =>
            document
              .getElementById("overtime-request-form")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          New Request
        </Button>
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={handleRetry}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
        }}
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <Paper
              key={card.title}
              elevation={0}
              sx={{
                p: 2.5,
                minHeight: 145,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: "14px",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                    borderRadius: "12px",
                    backgroundColor: card.background,
                    color: card.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon />
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 13 }} color="text.secondary">
                    {card.title}
                  </Typography>

                  <Typography
                    variant="h4"
                    sx={{ lineHeight: 1.4, overflowWrap: "anywhere", mt: 0.3}}
                  >
                    {card.value}
                  </Typography>
                </Box>
              </Box>

              <Typography
                color="text.secondary"
                sx={{ lineHeight: 1.6, fontSize: 12, mt: 2}}
              >
                {card.description}
              </Typography>
            </Paper>
          );
        })}
      </Box>

      {summary && (
        <Alert
          severity="info"
          sx={{
            mb: 3,
            "& .MuiAlert-message": {
              lineHeight: 1.8,
              fontSize: 13,
            },
          }}
        >
          Daily overtime limit:{" "}
          <strong>
            {formatDuration(summary.dailyLimitMinutes)}
          </strong>
          {" | "}
          Remaining today:{" "}
          <strong>
            {formatDuration(summary.remainingTodayMinutes)}
          </strong>
        </Alert>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(300px, 0.9fr) minmax(0, 1.5fr)",
          },
          gap: 2.5,
          alignItems: "start",
        }}
      >
        <Paper
          id="overtime-request-form"
          elevation={0}
          sx={{
            p: 3,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: "14px",
            minWidth: 0,
          }}
        >
          <SectionTitle
            title="New Overtime Request"
            subtitle="Provide the details of your extra working hours."
          />

          {projects.length === 0 && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              You have no project with a task assigned to you yet, so there is
              nothing to charge overtime to. Ask your team leader to add you to
              a project first.
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}
          >
            <TextField
              select
              fullWidth
              size="small"
              label="Charged to project"
              name="projectId"
              value={formData.projectId}
              onChange={handleChange}
              required
              disabled={projects.length === 0}
            >
              {projects.map((project) => (
                <MenuItem key={project.id} value={project.id}>
                  {project.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              fullWidth
              multiline
              minRows={3}
              maxRows={5}
              size="small"
              label="Reason"
              name="reason"
              value={formData.reason}
              onChange={handleChange}
              placeholder="Describe the extra work completed..."
              slotProps={{ htmlInput: { maxLength: 500 } }}
              required
              sx={{
                mt: 1,
                "& .MuiOutlinedInput-root": {
                  alignItems: "flex-start",
                  borderRadius: "10px",
                  padding: "10px 12px",
                },
                "& .MuiInputBase-inputMultiline": {
                  lineHeight: 1.6,
                  padding: 0,
                },
                "& .MuiInputLabel-root": {
                  lineHeight: 1.4,
                },
              }}
            />

            <Divider />

            <Alert severity="info" sx={{ lineHeight: 1.7 }}>
              A request starts empty: your project manager approves it, the
              clock starts at that moment, and you stop it from the history
              below when the extra work ends. The server works out the duration
              and the amount from the company settings.
            </Alert>

            {message && (
              <Alert
                severity={
                  message.startsWith("Your") ? "success" : "warning"
                }
                sx={{ lineHeight: 1.6 }}
              >
                {message}
              </Alert>
            )}

            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              disabled={submitting || projects.length === 0}
              sx={{ py: 1.2 }}
            >
              {submitting ? (
                <CircularProgress size={23} color="inherit" />
              ) : (
                "Submit for Approval"
              )}
            </Button>
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: 3,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: "14px",
            minWidth: 0,
          }}
        >
          <SectionTitle
            title="Overtime History"
            subtitle="Review your previous overtime requests and their status."
          />

          <Box sx={{ overflowX: "auto" }}>
            <Box sx={{ minWidth: 590 }}>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1.5fr 0.9fr 1fr 0.9fr",
                  gap: 1,
                  py: 1.5,
                  borderBottom: "1px solid",
                  borderColor: "divider",
                }}
              >
                {["DATE", "PROJECT", "DURATION", "AMOUNT", "STATUS"].map(
                  (heading) => (
                    <Typography
                      key={heading}
                      color="text.secondary"
                      sx={{ lineHeight: 1.5, fontSize: 11, fontWeight: 700}}
                    >
                      {heading}
                    </Typography>
                  )
                )}
              </Box>

              {normalizedRequests.length > 0 ? (
                normalizedRequests.map((request) => {
                  const status = request.displayStatus;
                  const style = statusStyles[status];

                  return (
                    <Box
                      key={request.id}
                      onClick={() => openSessionDetails(request)}
                      title="Open this overtime session"
                      sx={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1.5fr 0.9fr 1fr 0.9fr",
                        gap: 1,
                        alignItems: "center",
                        py: 2.5,
                        borderBottom: "1px solid",
                        borderColor: "divider",
                        cursor: "pointer",
                        "&:hover": { backgroundColor: "#F8FAFC" },
                      }}
                    >
                      <Typography sx={{ fontSize: 13 }}>
                        {formatDate(request.startedAt)}
                      </Typography>

                      <Typography
                        sx={{ overflowWrap: "anywhere", fontSize: 13, fontWeight: 600}}
                      >
                        {request.projectName || "—"}
                      </Typography>

                      <Typography sx={{ fontSize: 13 }} color="text.secondary">
                        {formatDuration(request.durationMinutes)}
                      </Typography>

                      <Typography
                        sx={{ overflowWrap: "anywhere", fontSize: 13, fontWeight: 600}}
                      >
                        {formatAmount(request.amount)}
                      </Typography>

                      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
                        <Chip
                          label={status}
                          size="small"
                          sx={{
                            width: "fit-content",
                            fontSize: 11,
                            fontWeight: 600,
                            backgroundColor: style.background,
                            color: style.color,
                          }}
                        />

                        {isRunning(request) && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="warning"
                            disabled={stoppingId === request.id}
                            onClick={(event) => {
                              // Stopping a session must not also open its details.
                              event.stopPropagation();
                              handleStop(request);
                            }}
                            sx={{
                              fontSize: 11,
                              py: 0.2,
                              px: 1,
                              minWidth: 0,
                              textTransform: "none",
                            }}
                          >
                            {stoppingId === request.id ? "Stopping..." : "Stop"}
                          </Button>
                        )}

                        {status === "Pending" && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            disabled={cancelling && cancelTarget?.id === request.id}
                            onClick={(event) => {
                              // Cancelling must not also open the details.
                              event.stopPropagation();
                              setCancelTarget(request);
                            }}
                            sx={{
                              fontSize: 11,
                              py: 0.2,
                              px: 1,
                              minWidth: 0,
                              textTransform: "none",
                            }}
                          >
                            Cancel
                          </Button>
                        )}
                      </Box>
                    </Box>
                  );
                })
              ) : (
                <Box sx={{ py: 5, textAlign: "center" }}>
                  <AccessTimeRounded
                    sx={{
                      fontSize: 35,
                      color: "text.disabled",
                      mb: 1,
                    }}
                  />

                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                    No overtime requests yet
                  </Typography>

                  <Typography
                    color="text.secondary"
                    sx={{ lineHeight: 1.6, fontSize: 12, mt: 0.75}}
                  >
                    Your submitted requests will appear here.
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>

          <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5, mt: 2.5, p: 2, borderRadius: "10px", bgcolor: "#F5F7FB" }}
          >
            <AccessTimeRounded
              sx={{
                fontSize: 18,
                color: "#64748B",
                flexShrink: 0,
                mt: 0.2,
              }}
            />

            <Typography
              color="text.secondary"
              sx={{ lineHeight: 1.7, fontSize: 12}}
            >
              Only approved overtime requests are added to your payroll.
            </Typography>
          </Box>
        </Paper>
      </Box>

      <Dialog
        open={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancelling) setCancelTarget(null);
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontSize: 18, fontWeight: 700 }}>
          Cancel this overtime request?
        </DialogTitle>

        <DialogContent>
          <Typography sx={{ fontSize: 13 }} color="text.secondary">
            {`The request for ${cancelTarget?.projectName || "this project"} has not been approved yet, so it can still be withdrawn. Cancelling removes it from the list and it cannot be brought back.`}
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setCancelTarget(null)}
            disabled={cancelling}
            sx={{ textTransform: "none" }}
          >
            Keep it
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleCancel}
            disabled={cancelling}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            {cancelling ? "Cancelling..." : "Cancel request"}
          </Button>
        </DialogActions>
      </Dialog>

      <DetailsDialog
        open={Boolean(sessionDetails)}
        onClose={() => setSessionDetails(null)}
        title="Overtime session"
        loading={detailsLoading}
        error={detailsError}
        fields={
          sessionDetails
            ? [
                { label: "Project", value: sessionDetails.projectName },
                { label: "Status", value: getStatus(sessionDetails.status) },
                { label: "Started", value: formatDateTime(sessionDetails.startedAt) },
                { label: "Ended", value: formatDateTime(sessionDetails.endedAt) },
                { label: "Duration", value: formatDuration(sessionDetails.durationMinutes) },
                { label: "Rate / minute", value: formatAmount(sessionDetails.ratePerMinute) },
                { label: "Amount", value: formatAmount(sessionDetails.amount) },
                { label: "Reason", value: sessionDetails.reason },
              ]
            : []
        }
      />
    </Box>
  );
}

export default MemberOvertime;