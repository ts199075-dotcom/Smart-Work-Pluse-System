import { useCallback, useEffect, useState } from "react";

import {
  Box,
  Card,
  Chip,
  LinearProgress,
  Stack,
  Typography,
  Divider,
  FormControl,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Snackbar,
} from "@mui/material";

import {
  FolderRounded,
  AssignmentRounded,
  WarningAmberRounded,
} from "@mui/icons-material";

import StatCard from "../../../components/common/StatCard";
import DetailsDialog from "../../../components/common/DetailsDialog";
import { formatDate } from "../../../utils/formatters";

import { getProjectById, getProjects } from "../../../services/projectService";

import {
  getMyTasks,
  getProjectTasks,
  updateTaskProgress,
} from "../../../services/projectTaskService";

// Status styles
const statusColors = {
  Active: { color: "#2563EB", bg: "#DBEAFE" },
  Completed: { color: "#15803D", bg: "#DCFCE7" },
  Done: { color: "#15803D", bg: "#DCFCE7" },
  InProgress: { color: "#2563EB", bg: "#DBEAFE" },
  ToDo: { color: "#64748B", bg: "#F1F5F9" },
  NotStarted: { color: "#64748B", bg: "#F1F5F9" },
  OnHold: { color: "#D97706", bg: "#FEF3C7" },
  Cancelled: { color: "#DC2626", bg: "#FEE2E2" },
};

const getArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const getStatusLabel = (status) => {
  const labels = {
    ToDo: "To Do",
    InProgress: "In Progress",
    Done: "Completed",
    NotStarted: "Not Started",
    OnHold: "On Hold",
    Cancelled: "Cancelled",
  };

  return labels[status] || status || "Unknown";
};

const getProgressFromStatus = (status, currentProgress = 0) => {
  switch (status) {
    case "ToDo":
      return 0;

    case "InProgress":
      return currentProgress > 0 && currentProgress < 100
        ? currentProgress
        : 50;

    case "Done":
      return 100;

    default:
      return currentProgress;
  }
};

function StatusChip({ status }) {
  const style = statusColors[status] || statusColors.Active;

  return (
    <Chip
      label={getStatusLabel(status)}
      size="small"
      sx={{
        height: 24,
        borderRadius: 1.5,
        fontSize: 11,
        fontWeight: 600,
        color: style.color,
        backgroundColor: style.bg,
      }}
    />
  );
}

function isOverdue(task) {
  if (!task.dueDate || task.status === "Done") return false;

  const deadline = new Date(task.dueDate);

  if (Number.isNaN(deadline.getTime())) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  deadline.setHours(0, 0, 0, 0);

  return deadline < today;
}

function calculateProjectProgress(tasks = []) {
  if (!tasks.length) return 0;

  const totalProgress = tasks.reduce(
    (total, task) => total + (Number(task.percentComplete) || 0),
    0
  );

  return Math.round(totalProgress / tasks.length);
}

function MemberProjectsTasks() {
  const [projects, setProjects] = useState([]);
  const [memberTasks, setMemberTasks] = useState([]);
  const [projectTasks, setProjectTasks] = useState({});

  const [loading, setLoading] = useState(true);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const [error, setError] = useState("");

  const [projectDetails, setProjectDetails] = useState(null);
  const [projectDetailsLoading, setProjectDetailsLoading] = useState(false);
  const [projectDetailsError, setProjectDetailsError] = useState("");

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Load projects and employee tasks
  const fetchData = useCallback(async () => {
    try {
      setError("");

      const [projectsResponse, tasksResponse] = await Promise.all([
        getProjects(),
        getMyTasks(),
      ]);

      const allProjects = getArray(projectsResponse);
      const myTasks = getArray(tasksResponse);

      // Only projects that have tasks assigned to this employee
      const assignedProjectIds = [
        ...new Set(myTasks.map((task) => task.projectId)),
      ];

      const assignedProjects = allProjects.filter((project) =>
        assignedProjectIds.includes(project.id)
      );

      // Get all tasks for each assigned project
      const projectTasksResponses = await Promise.all(
        assignedProjects.map(async (project) => {
          const response = await getProjectTasks(project.id);

          return {
            projectId: project.id,
            tasks: getArray(response),
          };
        })
      );

      const tasksMap = {};

      projectTasksResponses.forEach((item) => {
        tasksMap[item.projectId] = item.tasks;
      });

      setProjects(assignedProjects);
      setMemberTasks(myTasks);
      setProjectTasks(tasksMap);
    } catch (err) {
      console.error("Failed to load projects and tasks:", err);

      setError(
        "Unable to load your projects and tasks. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchData]);

  // Calculate summary
  const activeProjectsCount = projects.filter(
    (project) => project.status !== "Completed"
  ).length;
  const openTasksCount = memberTasks.filter(
    (task) => task.status !== "Done"
  ).length;

  const overdueTasksCount = memberTasks.filter(isOverdue).length;

  // GET /api/Project/{id} - the single project behind a row of the portfolio.
  // A 404 means the project is gone, a 403 means this role may not read it.
  const openProjectDetails = async (project) => {
    setProjectDetails(project);
    setProjectDetailsLoading(true);
    setProjectDetailsError("");

    try {
      const fullProject = await getProjectById(project.id);

      setProjectDetails({ ...project, ...(fullProject || {}) });
    } catch (projectError) {
      console.error("Failed to load the project:", projectError);

      setProjectDetailsError(
        projectError.status === 404
          ? "This project no longer exists."
          : projectError.status === 403
            ? "You are not allowed to open this project."
            : projectError.message || "Failed to load the project details."
      );
    } finally {
      setProjectDetailsLoading(false);
    }
  };

  // Update task status
  const handleStatusChange = async (task, newStatus) => {
    try {
      setUpdatingTaskId(task.id);

      const newProgress = getProgressFromStatus(
        newStatus,
        Number(task.percentComplete) || 0
      );

      const response = await updateTaskProgress(task.id, {
        percentComplete: newProgress,
        notes: task.notes ?? "",
      });

      const updatedTask = response?.data || response || {
        ...task,
        percentComplete: newProgress,
        status: newStatus,
      };

      // Update employee tasks
      setMemberTasks((previousTasks) =>
        previousTasks.map((item) =>
          item.id === task.id
            ? {
                ...item,
                ...updatedTask,
                percentComplete: newProgress,
                status: updatedTask.status || newStatus,
              }
            : item
        )
      );

      // Update project tasks
      setProjectTasks((previousProjects) => ({
        ...previousProjects,
        [task.projectId]: (previousProjects[task.projectId] || []).map(
          (item) =>
            item.id === task.id
              ? {
                  ...item,
                  ...updatedTask,
                  percentComplete: newProgress,
                  status: updatedTask.status || newStatus,
                }
              : item
        ),
      }));

      setSnackbar({
        open: true,
        message: "Task status updated successfully.",
        severity: "success",
      });
    } catch (err) {
      console.error("Failed to update task:", err);

      setSnackbar({
        open: true,
        message:
          err?.message || "Unable to update task status. Please try again.",
        severity: "error",
      });
    } finally {
      setUpdatingTaskId(null);
    }
  };

  // Loading state
  if (loading) {
    return (
      <Box
        sx={{
          minHeight: 300,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  // Error state
  if (error && projects.length === 0 && memberTasks.length === 0) {
    return (
      <Box sx={{ width: "100%", p: 2 }}>
        <Alert
          severity="error"
          action={
            <Chip
              label="Retry"
              clickable
              onClick={() => {
                setLoading(true);
                fetchData();
              }}
            />
          }
        >
          {error}
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Page Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h3" sx={{ fontWeight: 700, mb: 0.5 }}>
          Projects & Tasks
        </Typography>

        <Typography sx={{ fontSize: 13 }} color="text.secondary">
          Track your projects, assigned tasks, and work progress.
        </Typography>
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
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
        <StatCard
          title="Active Projects"
          value={activeProjectsCount}
          subtitle="Currently assigned"
          icon={<FolderRounded />}
          color="#2563EB"
          bg="#DBEAFE"
          iconPosition="start"
          hover={false}
        />

        <StatCard
          title="Open Tasks"
          value={openTasksCount}
          subtitle="Tasks to complete"
          icon={<AssignmentRounded />}
          color="#D97706"
          bg="#FEF3C7"
          iconPosition="start"
          hover={false}
        />

        <StatCard
          title="Overdue Tasks"
          value={overdueTasksCount}
          subtitle="Need your attention"
          icon={<WarningAmberRounded />}
          color="#DC2626"
          bg="#FEE2E2"
          iconPosition="start"
          hover={false}
        />
      </Box>

      {/* Projects and Progress */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            lg: "1.2fr 0.8fr",
          },
          gap: 2,
          mb: 3,
        }}
      >
        {/* Project Portfolio */}
        <Card
          elevation={0}
          sx={{
            p: 2.5,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2.5,
            minWidth: 0,
          }}
        >
          <Typography sx={{ fontSize: 16, fontWeight: 700, mb: 2 }}>
            Project Portfolio
          </Typography>

          <Box sx={{ overflowX: "auto" }}>
            <Box sx={{ minWidth: 480 }}>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "1.5fr 0.7fr 0.7fr 0.8fr",
                  gap: 1,
                  pb: 1.5,
                }}
              >
                {["PROJECT", "LEAD", "PROGRESS", "STATUS"].map((label) => (
                  <Typography
                    key={label} sx={{ fontSize: 10, fontWeight: 700 }}
                    color="text.secondary"
                  >
                    {label}
                  </Typography>
                ))}
              </Box>

              <Divider />

              {projects.length === 0 ? (
                <Typography sx={{ textAlign: "center", fontSize: 13, py: 4 }}
                  color="text.secondary"
                >
                  You are not assigned to any projects yet.
                </Typography>
              ) : (
                projects.map((project) => {
                  const tasks = projectTasks[project.id] || [];

                  const progress = calculateProjectProgress(tasks);

                  const projectStatus =
                    progress === 100
                      ? "Completed"
                      : project.status === "InProgress"
                        ? "Active"
                        : project.status;

                  return (
                    <Box key={project.id}>
                      <Box
                        onClick={() => openProjectDetails(project)}
                        title="Open this project"
                        sx={{
                          display: "grid",
                          gridTemplateColumns: "1.5fr 0.7fr 0.7fr 0.8fr",
                          gap: 1,
                          alignItems: "center",
                          py: 2,
                          cursor: "pointer",
                          "&:hover": { backgroundColor: "#F8FAFC" },
                        }}
                      >
                        <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                          {project.name}
                        </Typography>

                        <Typography sx={{ fontSize: 12 }}>
                          {project.leaderName || "Not assigned"}
                        </Typography>

                        <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                          {progress}%
                        </Typography>

                        <Box>
                          <StatusChip status={projectStatus} />
                        </Box>
                      </Box>

                      <Divider />
                    </Box>
                  );
                })
              )}
            </Box>
          </Box>
        </Card>

        {/* Project Progress */}
        <Card
          elevation={0}
          sx={{
            p: 2.5,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2.5,
          }}
        >
          <Typography sx={{ fontSize: 16, fontWeight: 700, mb: 2.5 }}>
            Project Progress
          </Typography>

          {projects.length === 0 ? (
            <Typography sx={{ fontSize: 13 }} color="text.secondary">
              No project progress to display.
            </Typography>
          ) : (
            <Stack spacing={3}>
              {projects.map((project) => {
                const tasks = projectTasks[project.id] || [];

                const progress = calculateProjectProgress(tasks);

                return (
                  <Box key={project.id}>
                    <Stack
                      direction="row" sx={{ justifyContent: "space-between", mb: 1 }}
                    >
                      <Typography sx={{ fontSize: 12, fontWeight: 500 }}>
                        {project.name}
                      </Typography>

                      <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                        {progress}%
                      </Typography>
                    </Stack>

                    <LinearProgress
                      variant="determinate"
                      value={progress}
                      sx={{
                        height: 8,
                        borderRadius: 5,
                        bgcolor: "#E2E8F0",
                        "& .MuiLinearProgress-bar": {
                          bgcolor: "#2563EB",
                          borderRadius: 5,
                        },
                      }}
                    />
                  </Box>
                );
              })}
            </Stack>
          )}
        </Card>
      </Box>

      {/* My Tasks */}
      <Card
        elevation={0}
        sx={{
          p: 2.5,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2.5,
        }}
      >
        <Stack
          direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}
        >
          <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
            My Tasks
          </Typography>

          <Chip
            label={`${memberTasks.length} Tasks`}
            size="small"
            sx={{
              bgcolor: "#DBEAFE",
              color: "#2563EB",
              fontWeight: 600,
            }}
          />
        </Stack>

        <Box sx={{ overflowX: "auto" }}>
          <Box sx={{ minWidth: 650 }}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1.5fr 1.2fr 1fr 0.8fr 1.1fr",
                gap: 1,
                pb: 1.5,
              }}
            >
              {["TASK", "PROJECT", "DUE DATE", "PROGRESS", "STATUS"].map(
                (label) => (
                  <Typography
                    key={label} sx={{ fontSize: 10, fontWeight: 700 }}
                    color="text.secondary"
                  >
                    {label}
                  </Typography>
                )
              )}
            </Box>

            <Divider />

            {memberTasks.length === 0 ? (
              <Typography sx={{ textAlign: "center", fontSize: 13, py: 4 }}
                color="text.secondary"
              >
                No tasks have been assigned to you yet.
              </Typography>
            ) : (
              memberTasks.map((task) => (
                <Box key={task.id}>
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: "1.5fr 1.2fr 1fr 0.8fr 1.1fr",
                      gap: 1,
                      alignItems: "center",
                      py: 1.8,
                    }}
                  >
                    <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                      {task.title}
                    </Typography>

                    <Typography sx={{ fontSize: 12 }}>
                      {task.projectName}
                    </Typography>

                    <Typography sx={{ fontSize: 11 }}>
                      {formatDate(task.dueDate, "No deadline")}
                    </Typography>

                    <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                      {task.percentComplete || 0}%
                    </Typography>

                    <FormControl size="small" fullWidth>
                      <Select
                        value={task.status || "ToDo"}
                        disabled={updatingTaskId === task.id}
                        onChange={(event) =>
                          handleStatusChange(task, event.target.value)
                        }
                        sx={{
                          fontSize: 11,
                          borderRadius: 1.5,
                          "& .MuiSelect-select": {
                            py: 0.7,
                          },
                        }}
                      >
                        <MenuItem value="ToDo">To Do</MenuItem>

                        <MenuItem value="InProgress">
                          In Progress
                        </MenuItem>

                        <MenuItem value="Done">
                          Completed
                        </MenuItem>
                      </Select>
                    </FormControl>
                  </Box>

                  <Divider />
                </Box>
              ))
            )}
          </Box>
        </Box>
      </Card>

      {/* Snackbar */}
      <DetailsDialog
        open={Boolean(projectDetails)}
        onClose={() => setProjectDetails(null)}
        title="Project details"
        loading={projectDetailsLoading}
        error={projectDetailsError}
        fields={
          projectDetails
            ? [
                { label: "Project", value: projectDetails.name },
                { label: "Team leader", value: projectDetails.leaderName },
                { label: "Status", value: projectDetails.status },
                { label: "Start", value: formatDate(projectDetails.startDate, "—") },
                { label: "Expected end", value: formatDate(projectDetails.expectedEndDate, "—") },
                { label: "Tasks", value: projectDetails.totalTasks },
                { label: "Completed tasks", value: projectDetails.completedTasks },
              ]
            : []
        }
      />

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
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default MemberProjectsTasks;