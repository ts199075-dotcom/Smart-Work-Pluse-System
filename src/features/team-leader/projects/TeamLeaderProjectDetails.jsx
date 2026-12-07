import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  Box,
  Paper,
  Typography,
  Button,
  Chip,
  LinearProgress,
  Stack,
  Avatar,
  Divider,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Snackbar,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
} from "@mui/material";

import {
  ArrowBackRounded,
  CalendarMonthRounded,
  PersonOutlineRounded,
  GroupsRounded,
  TaskAltRounded,
  AccessTimeRounded,
  PersonAddAlt1Rounded,
  PersonRemoveRounded,
  CloseRounded,
} from "@mui/icons-material";

import { useAuth } from "../../../contexts/AuthContext";

import { getMyProjectDetails } from "../../../services/managerService";
import { getProjectMembers } from "../../../services/projectService";

const statusStyles = {
  NotStarted: {
    label: "Planning",
    color: "#B45309",
    backgroundColor: "#FEF3C7",
  },
  InProgress: {
    label: "In Progress",
    color: "#2563EB",
    backgroundColor: "#DBEAFE",
  },
  Completed: {
    label: "Completed",
    color: "#15803D",
    backgroundColor: "#DCFCE7",
  },
};

const taskStatusStyles = {
  Completed: {
    label: "Completed",
    color: "#15803D",
    backgroundColor: "#DCFCE7",
  },
  InProgress: {
    label: "In Progress",
    color: "#2563EB",
    backgroundColor: "#DBEAFE",
  },
  ToDo: {
    label: "To Do",
    color: "#B45309",
    backgroundColor: "#FEF3C7",
  },
};

const normalizeArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const getValue = (object, ...keys) => {
  for (const key of keys) {
    if (object?.[key] !== undefined && object?.[key] !== null) {
      return object[key];
    }
  }

  return null;
};

const normalizeProjectStatus = (status) => {
  const normalized = String(status || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  if (normalized === "completed") return "Completed";
  if (normalized === "inprogress") return "InProgress";

  return "NotStarted";
};

const normalizeTaskStatus = (status) => {
  const normalized = String(status || "")
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  if (normalized === "completed") return "Completed";
  if (normalized === "inprogress") return "InProgress";

  return "ToDo";
};

const formatDate = (date) => {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return parsedDate.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getInitials = (name = "") => {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const calculateProgress = (tasks) => {
  if (!tasks.length) return 0;

  const totalProgress = tasks.reduce((total, task) => {
    const progress = Number(
      getValue(task, "percentComplete", "PercentComplete") ?? 0
    );

    return total + Math.min(100, Math.max(0, progress));
  }, 0);

  return Math.round(totalProgress / tasks.length);
};

function TeamLeaderProjectDetails() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [projectTasks, setProjectTasks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [manageTeamOpen, setManageTeamOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState("");

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showNotification = (message, severity = "success") => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  };

  const loadProjectDetails = useCallback(async () => {
    if (!projectId || !user?.id) {
      setLoading(false);
      return;
    }

    try {
      setError("");

      const projectResponse = await getMyProjectDetails(projectId);

      const tasksResponse = projectResponse
        ? projectResponse.projectTasks || projectResponse.ProjectTasks || []
        : [];

      if (!projectResponse) {
        setProject(null);
        setProjectTasks([]);
        setError("Project not found.");
        return;
      }

      // The manager endpoint already scopes this project to the caller.
      setProject(projectResponse);
      setProjectTasks(normalizeArray(tasksResponse));
    } catch (err) {
      setError(err.message || "Failed to load project details.");

      showNotification(
        err.message || "Failed to load project details.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [projectId, user?.id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProjectDetails();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadProjectDetails]);

  // GET /api/Project/{id}/members when the team dialog opens.
  useEffect(() => {
    if (!manageTeamOpen || !projectId) return undefined;

    let active = true;

    const loadMembers = async () => {
      setMembersLoading(true);
      setMembersError("");

      try {
        const response = await getProjectMembers(projectId);

        if (active) {
          setMembers(Array.isArray(response) ? response : []);
        }
      } catch (membersLoadError) {
        if (active) {
          console.error("Failed to load project members:", membersLoadError);

          setMembers([]);
          setMembersError(
            membersLoadError.message || "Failed to load the project members."
          );
        }
      } finally {
        if (active) {
          setMembersLoading(false);
        }
      }
    };

    loadMembers();

    return () => {
      active = false;
    };
  }, [manageTeamOpen, projectId]);

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: 350,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!project || error) {
    return (
      <Box>
        <Button
          startIcon={<ArrowBackRounded />}
          onClick={() => navigate("/projects")}
          sx={{ mb: 3 }}
        >
          Back to Projects
        </Button>

        <Paper
          elevation={0}
          sx={{
            p: 5,
            textAlign: "center",
            borderRadius: 3,
            border: "1px solid #E2E8F0",
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 700 }} color="#17365D">
            {!error || /not found/i.test(error)
              ? "Project Not Found"
              : "Could Not Load Project"}
          </Typography>

          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {error ||
              "This project does not exist or you don't have permission to view it."}
          </Typography>

          <Button
            variant="contained"
            onClick={loadProjectDetails}
            sx={{ mt: 3 }}
          >
            Retry
          </Button>
        </Paper>
      </Box>
    );
  }

  const projectName = getValue(project, "name", "Name") || "Untitled Project";

  const leaderName =
    getValue(project, "leaderName", "LeaderName") || user?.name || "Unknown";

  const startDate = getValue(project, "startDate", "StartDate");

  const expectedEndDate = getValue(
    project,
    "expectedEndDate",
    "ExpectedEndDate"
  );

  const projectStatus = normalizeProjectStatus(
    getValue(project, "status", "Status")
  );

  const statusStyle = statusStyles[projectStatus];

  const completedTasksFromApi = Number(
    getValue(project, "completedTasks", "CompletedTasks") ?? 0
  );

  const totalTasksFromApi = Number(
    getValue(project, "totalTasks", "TotalTasks") ?? 0
  );

  const completedTasks = projectTasks.filter((task) => {
    return (
      normalizeTaskStatus(
        getValue(task, "status", "Status")
      ) === "Completed"
    );
  }).length;

  const totalTasks =
    projectTasks.length > 0
      ? projectTasks.length
      : totalTasksFromApi;

  const completedTasksCount =
    projectTasks.length > 0
      ? completedTasks
      : completedTasksFromApi;

  const projectProgress =
    projectTasks.length > 0
      ? calculateProgress(projectTasks)
      : totalTasksFromApi > 0
        ? Math.round(
            (completedTasksFromApi / totalTasksFromApi) * 100
          )
        : 0;

  return (
    <Box>
      {/* Back Button */}
      <Button
        startIcon={<ArrowBackRounded />}
        onClick={() => navigate("/projects")}
        sx={{
          mb: 3,
          color: "#64748B",
          fontWeight: 600,
          textTransform: "none",
        }}
      >
        Back to Projects
      </Button>

      {/* Project Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ mb: 3, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }}}
      >
        <Box>
          <Typography variant="h4" sx={{ color: "#17365D", mb: 1 }}>
            {projectName}
          </Typography>

          <Typography color="text.secondary">
            Project Overview and Details
          </Typography>
        </Box>

        <Chip
          label={statusStyle.label}
          sx={{
            fontWeight: 700,
            px: 1,
            color: statusStyle.color,
            backgroundColor: statusStyle.backgroundColor,
          }}
        />
      </Stack>

      {/* Project Overview */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 3 },
          mb: 3,
          borderRadius: "14px",
          border: "1px solid #E2E8F0",
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 700 }} color="#17365D">
          Project Overview
        </Typography>

        <Typography
          color="text.secondary"
          sx={{ mt: 1.5, lineHeight: 1.8 }}
        >
          Project details are retrieved directly from the system.
        </Typography>

        <Divider sx={{ my: 3 }} />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              lg: "repeat(4, 1fr)",
            },
            gap: 3,
          }}
        >
          {[
            {
              icon: <PersonOutlineRounded />,
              title: "Team Leader",
              value: leaderName,
            },
            {
              icon: <CalendarMonthRounded />,
              title: "Start Date",
              value: formatDate(startDate),
            },
            {
              icon: <AccessTimeRounded />,
              title: "Deadline",
              value: formatDate(expectedEndDate),
            },
            {
              icon: <TaskAltRounded />,
              title: "Tasks Completed",
              value: `${completedTasksCount} / ${totalTasks}`,
            },
          ].map((item) => (
            <Box key={item.title}>
              <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
                <Box sx={{ color: "#2563EB", display: "flex" }}>
                  {item.icon}
                </Box>

                <Typography variant="caption" color="text.secondary">
                  {item.title}
                </Typography>
              </Stack>

              <Typography sx={{ mt: 1, color: "#17365D", fontWeight: 700}}>
                {item.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Paper>

      {/* Progress and Project Team */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1.2fr 1fr" },
          gap: 3,
          mb: 3,
        }}
      >
        {/* Progress */}
        <Paper
          elevation={0}
          sx={{
            p: 3,
            borderRadius: "14px",
            border: "1px solid #E2E8F0",
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 700 }} color="#17365D">
            Project Progress
          </Typography>

          <Typography
            variant="h3"
            color="#2563EB"
            sx={{ mt: 2, fontWeight: 700}}
          >
            {projectProgress}%
          </Typography>

          <LinearProgress
            variant="determinate"
            value={projectProgress}
            sx={{
              height: 10,
              borderRadius: 5,
              mt: 2,
              backgroundColor: "#E2E8F0",
              "& .MuiLinearProgress-bar": {
                borderRadius: 5,
                backgroundColor:
                  projectProgress === 100 ? "#16A34A" : "#2563EB",
              },
            }}
          />

          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            Overall project completion
          </Typography>
        </Paper>

        {/* Project Team */}
        <Paper
          elevation={0}
          sx={{
            p: 3,
            borderRadius: "14px",
            border: "1px solid #E2E8F0",
          }}
        >
          <Stack
            direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}
            spacing={1}
          >
            <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
              <GroupsRounded sx={{ color: "#2563EB" }} />

              <Typography variant="h6" sx={{ fontWeight: 700 }} color="#17365D">
                Project Team
              </Typography>
            </Stack>

            <Button
              size="small"
              variant="outlined"
              startIcon={<GroupsRounded />}
              onClick={() => setManageTeamOpen(true)}
              sx={{
                textTransform: "none",
                borderRadius: 2,
                whiteSpace: "nowrap",
              }}
            >
              Manage Team
            </Button>
          </Stack>

          <Typography color="text.secondary" sx={{ mt: 2, mb: 2 }}>
            Project members and team leader.
          </Typography>

          {/* Project Leader */}
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
            <Avatar
              sx={{
                width: 45,
                height: 45,
                bgcolor: "#DBEAFE",
                color: "#17365D",
              }}
            >
              {getInitials(leaderName)}
            </Avatar>

            <Box>
              <Typography sx={{ fontWeight: 600 }}>
                {leaderName}
              </Typography>

              <Typography variant="caption" color="text.secondary">
                Project Leader
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 2 }} />

          {/* Members Placeholder */}
          <Box
            sx={{
              minHeight: 75,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              border: "1px dashed #CBD5E1",
              borderRadius: 2,
              p: 2,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              Project members will appear here when team management is
              connected to the backend.
            </Typography>
          </Box>
        </Paper>
      </Box>

      {/* Project Tasks */}
      <Paper
        elevation={0}
        sx={{
          mb: 3,
          borderRadius: "14px",
          border: "1px solid #E2E8F0",
          overflow: "hidden",
        }}
      >
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }} color="#17365D">
            Project Tasks
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Tasks associated with this project.
          </Typography>
        </Box>

        <Box sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 650 }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                {["Task Name", "Priority", "Status", "Progress"].map(
                  (heading) => (
                    <TableCell
                      key={heading}
                      sx={{
                        color: "#64748B",
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {heading}
                    </TableCell>
                  )
                )}
              </TableRow>
            </TableHead>

            <TableBody>
              {projectTasks.map((task, index) => {
                const taskId = getValue(task, "id", "Id") ?? index;

                const taskName =
                  getValue(
                    task,
                    "title",
                    "Title",
                    "taskName",
                    "TaskName",
                    "name",
                    "Name"
                  ) || "Untitled Task";

                const taskStatus = normalizeTaskStatus(
                  getValue(task, "status", "Status")
                );

                const taskStyle = taskStatusStyles[taskStatus];

                const taskPriority =
                  getValue(task, "priority", "Priority") || "-";

                const taskProgress = Math.min(
                  100,
                  Math.max(
                    0,
                    Number(
                      getValue(
                        task,
                        "percentComplete",
                        "PercentComplete"
                      ) ?? 0
                    )
                  )
                );

                return (
                  <TableRow key={taskId}>
                    <TableCell>
                      <Typography sx={{ fontWeight: 600 }} color="#17365D">
                        {taskName}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2">
                        {taskPriority}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        label={taskStyle.label}
                        sx={{
                          fontWeight: 600,
                          color: taskStyle.color,
                          backgroundColor: taskStyle.backgroundColor,
                        }}
                      />
                    </TableCell>

                    <TableCell sx={{ minWidth: 130 }}>
                      <Stack spacing={0.5}>
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>
                          {taskProgress}%
                        </Typography>

                        <LinearProgress
                          variant="determinate"
                          value={taskProgress}
                          sx={{
                            height: 6,
                            borderRadius: 5,
                          }}
                        />
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}

              {projectTasks.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">
                      No tasks have been added to this project yet.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>
      </Paper>

      {/* Recent Activity */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          borderRadius: "14px",
          border: "1px solid #E2E8F0",
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 700 }} color="#17365D">
          Recent Activity
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 2 }}>
          Recent project activity is not currently available through the
          backend API.
        </Typography>
      </Paper>

      {/* Manage Team Dialog */}
      <Dialog
        open={manageTeamOpen}
        onClose={() => setManageTeamOpen(false)}
        fullWidth
        maxWidth="sm"
        slotProps={{ paper: {
          sx: {
            borderRadius: 3,
          },
        } }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            color: "#17365D",
            fontWeight: 700,
          }}
        >
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
            <GroupsRounded color="primary" />
            <span>Manage Project Team</span>
          </Stack>

          <IconButton
            onClick={() => setManageTeamOpen(false)}
            size="small"
          >
            <CloseRounded />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ pt: 3 }}>
          <Typography color="#17365D" sx={{ mb: 1.5, fontWeight: 700}}>
            Current Team Members
          </Typography>

          {membersLoading && (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size={26} />
            </Box>
          )}

          {!membersLoading && membersError && (
            <Alert severity="error" sx={{ borderRadius: 2 }}>
              {membersError}
            </Alert>
          )}

          {!membersLoading && !membersError && members.length > 0 && (
            <Stack spacing={1}>
              {members.map((member) => (
                <Box
                  key={member.employeeId}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 2,
                    p: 1.5,
                    borderRadius: 2,
                    border: "1px solid #E2E8F0",
                    backgroundColor: "#FFFFFF",
                  }}
                >
                  <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
                    <Box
                      sx={{
                        width: 34,
                        height: 34,
                        borderRadius: "50%",
                        bgcolor: "#EFF6FF",
                        color: "#2563EB",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {String(member.fullName || "?")
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part.charAt(0).toUpperCase())
                        .join("")}
                    </Box>

                    <Box>
                      <Typography sx={{ fontWeight: 600, fontSize: 14 }} color="#17365D">
                        {member.fullName || member.employeeId}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {member.email || member.employeeId}
                      </Typography>
                    </Box>
                  </Stack>

                  <Chip
                    size="small"
                    variant="outlined"
                    label={`${member.assignedTasksCount ?? 0} task(s)`}
                  />
                </Box>
              ))}
            </Stack>
          )}

          {!membersLoading && !membersError && members.length === 0 && (
            <Box
              sx={{
                minHeight: 120,
                border: "1px dashed #CBD5E1",
                borderRadius: 2,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                p: 3,
              }}
            >
              <GroupsRounded
                sx={{
                  fontSize: 35,
                  color: "#94A3B8",
                  mb: 1,
                }}
              />

              <Typography color="text.secondary" sx={{ fontWeight: 600 }}>
                No team members on this project yet.
              </Typography>

              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                A member appears here as soon as a task on this project is
                assigned to them.
              </Typography>
            </Box>
          )}

          <Divider sx={{ my: 3 }} />

          <Stack
            direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}
            spacing={2}
          >
            <Box>
              <Typography sx={{ fontWeight: 700 }} color="#17365D">
                Add Team Member
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Assign an employee to this project.
              </Typography>
            </Box>

            <Tooltip title="There is no add-member endpoint: membership comes from the tasks assigned on this project">
              <span>
                <Button
                  variant="contained"
                  startIcon={<PersonAddAlt1Rounded />}
                  disabled
                  sx={{
                    textTransform: "none",
                    borderRadius: 2,
                    whiteSpace: "nowrap",
                  }}
                >
                  Add Member
                </Button>
              </span>
            </Tooltip>
          </Stack>

          <Box
            sx={{
              mt: 2,
              p: 2,
              borderRadius: 2,
              backgroundColor: "#F8FAFC",
            }}
          >
            <Typography variant="body2" color="text.secondary">
              The team on this project is whoever has a task assigned here. To
              add someone, assign them a task; there is no separate membership
              endpoint.
            </Typography>
          </Box>

          {/* Reserved UI action for removing members once real member data is available */}
          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 2, alignItems: "center"}}
          >
            <Tooltip title="No remove-member endpoint exists: reassign the member's tasks instead">
              <span>
                <Button
                  color="error"
                  variant="outlined"
                  size="small"
                  startIcon={<PersonRemoveRounded />}
                  disabled
                  sx={{ textTransform: "none" }}
                >
                  Remove Member
                </Button>
              </span>
            </Tooltip>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setManageTeamOpen(false)}
            sx={{
              textTransform: "none",
              color: "#64748B",
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() =>
          setSnackbar((previous) => ({
            ...previous,
            open: false,
          }))
        }
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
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
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default TeamLeaderProjectDetails;