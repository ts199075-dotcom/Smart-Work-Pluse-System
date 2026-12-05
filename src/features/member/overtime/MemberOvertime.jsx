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
} from "@mui/material";

import {
  AccessTimeRounded,
  CheckCircleRounded,
  PendingActionsRounded,
  CancelRounded,
  AddRounded,
} from "@mui/icons-material";

import {
  getProjects,
  getMyOvertimeSessions,
  getMyOvertimeSummary,
  createOvertimeSession,
} from "../../../services/overtimeService";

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
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${String(remainingMinutes).padStart(2, "0")}m`;
}

function getDuration(start, end) {
  if (!start || !end) return 0;

  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);

  const startTotal = startHour * 60 + startMinute;
  const endTotal = endHour * 60 + endMinute;

  if (endTotal <= startTotal) return 0;

  return endTotal - startTotal;
}

function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatAmount(amount) {
  return `EGP ${Number(amount || 0).toLocaleString("en-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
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
    <Box mb={3}>
      <Typography
        variant="h5"
        sx={{ mb: 1, lineHeight: 1.4 }}
      >
        {title}
      </Typography>

      {subtitle && (
        <Typography
          fontSize={12}
          color="text.secondary"
          sx={{ lineHeight: 1.7 }}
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

  const [formData, setFormData] = useState({
    projectId: "",
    date: "",
    startTime: "18:00",
    endTime: "20:30",
    reason: "",
  });

  const loadOvertimeData = async () => {
    try {
      const [projectsData, sessionsData, summaryData] =
        await Promise.all([
          getProjects(),
          getMyOvertimeSessions(),
          getMyOvertimeSummary(),
        ]);

      setProjects(Array.isArray(projectsData) ? projectsData : []);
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

  const handleRetry = () => {
    setLoading(true);
    setError("");
    loadOvertimeData();
  };

  const durationMinutes = getDuration(
    formData.startTime,
    formData.endTime
  );

  const duration = formatDuration(durationMinutes);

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

    if (
      !formData.date ||
      !formData.startTime ||
      !formData.endTime ||
      !formData.reason.trim()
    ) {
      setMessage("Please complete all required fields.");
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

    if (durationMinutes <= 0) {
      setMessage("End time must be later than start time.");
      return;
    }

    const payload = {
      projectId: Number(formData.projectId),
      startedAt: `${formData.date}T${formData.startTime}:00`,
      endedAt: `${formData.date}T${formData.endTime}:00`,
      reason: formData.reason.trim(),
    };

    try {
      setSubmitting(true);

      await createOvertimeSession(payload);

      setMessage(
        "Your overtime request has been submitted successfully."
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
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="300px"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Page Header */}
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={2}
        mb={4}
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
            fontSize={13}
            sx={{ lineHeight: 1.7 }}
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

      {/* Error */}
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

      {/* Summary Cards */}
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
              <Box display="flex" alignItems="center" gap={1.5}>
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

                <Box minWidth={0}>
                  <Typography fontSize={12} color="text.secondary">
                    {card.title}
                  </Typography>

                  <Typography
                    variant="h4"
                    mt={0.3}
                    sx={{ lineHeight: 1.4, overflowWrap: "anywhere" }}
                  >
                    {card.value}
                  </Typography>
                </Box>
              </Box>

              <Typography
                fontSize={11}
                color="text.secondary"
                mt={2}
                sx={{ lineHeight: 1.6 }}
              >
                {card.description}
              </Typography>
            </Paper>
          );
        })}
      </Box>

      {/* Daily Limit */}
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

      {/* Main Content */}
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
        {/* New Overtime Request */}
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
              No projects are currently available. You need an existing
              project before submitting an overtime request.
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={handleSubmit}
            display="flex"
            flexDirection="column"
            gap={2.5}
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

            <Box>
              <Typography
                fontSize={12}
                fontWeight={600}
                color="text.secondary"
                mb={0.75}
              >
                Date
              </Typography>

              <TextField
                fullWidth
                size="small"
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "10px",
                    backgroundColor: "#FFFFFF",
                  },
                  "& input": {
                    fontSize: "13px",
                    padding: "10px 12px",
                  },
                }}
              />
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 1.5,
                mt: 2,
              }}
            >
              <TextField
                fullWidth
                size="small"
                type="time"
                label="Start time"
                name="startTime"
                value={formData.startTime}
                onChange={handleChange}
                InputLabelProps={{ shrink: true }}
                required
                sx={{
                  "& .MuiInputBase-root": {
                    minHeight: 44,
                  },
                }}
              />

              <TextField
                fullWidth
                size="small"
                type="time"
                label="End time"
                name="endTime"
                value={formData.endTime}
                onChange={handleChange}
                InputLabelProps={{ shrink: true }}
                required
                sx={{
                  "& .MuiInputBase-root": {
                    minHeight: 44,
                  },
                }}
              />
            </Box>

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
              inputProps={{ maxLength: 500 }}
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

            <Box>
              <Typography
                fontSize={11}
                color="text.secondary"
                mb={0.75}
              >
                Duration
              </Typography>

              <Typography
                fontSize={20}
                fontWeight={700}
                sx={{ lineHeight: 1.4 }}
              >
                {duration}
              </Typography>

              <Typography
                fontSize={11}
                color="text.secondary"
                mt={1}
                sx={{ lineHeight: 1.7 }}
              >
                The final duration and payment amount will be calculated
                by the server according to company settings.
              </Typography>
            </Box>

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

        {/* Overtime History */}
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
                      fontSize={10}
                      fontWeight={700}
                      color="text.secondary"
                      sx={{ lineHeight: 1.5 }}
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
                      sx={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1.5fr 0.9fr 1fr 0.9fr",
                        gap: 1,
                        alignItems: "center",
                        py: 2.5,
                        borderBottom: "1px solid",
                        borderColor: "divider",
                      }}
                    >
                      <Typography fontSize={12}>
                        {formatDate(request.startedAt)}
                      </Typography>

                      <Typography
                        fontSize={12}
                        fontWeight={600}
                        sx={{ overflowWrap: "anywhere" }}
                      >
                        {request.projectName || "—"}
                      </Typography>

                      <Typography fontSize={12} color="text.secondary">
                        {formatDuration(request.durationMinutes)}
                      </Typography>

                      <Typography
                        fontSize={12}
                        fontWeight={600}
                        sx={{ overflowWrap: "anywhere" }}
                      >
                        {formatAmount(request.amount)}
                      </Typography>

                      <Chip
                        label={status}
                        size="small"
                        sx={{
                          width: "fit-content",
                          fontSize: 10,
                          fontWeight: 600,
                          backgroundColor: style.background,
                          color: style.color,
                        }}
                      />
                    </Box>
                  );
                })
              ) : (
                <Box py={5} textAlign="center">
                  <AccessTimeRounded
                    sx={{
                      fontSize: 35,
                      color: "text.disabled",
                      mb: 1,
                    }}
                  />

                  <Typography fontSize={13} fontWeight={600}>
                    No overtime requests yet
                  </Typography>

                  <Typography
                    fontSize={11}
                    color="text.secondary"
                    mt={0.75}
                    sx={{ lineHeight: 1.6 }}
                  >
                    Your submitted requests will appear here.
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>

          <Box
            display="flex"
            alignItems="flex-start"
            gap={1.5}
            mt={2.5}
            p={2}
            borderRadius="10px"
            bgcolor="#F5F7FB"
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
              fontSize={11}
              color="text.secondary"
              sx={{ lineHeight: 1.7 }}
            >
              Only approved overtime requests are added to your payroll.
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}

export default MemberOvertime;