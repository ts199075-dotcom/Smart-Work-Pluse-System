import { useEffect, useState } from "react";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  LinearProgress,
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
  TaskAltOutlined,
  WarningAmberOutlined,
  WorkOffOutlined,
  ArrowForwardRounded,
  CalendarTodayOutlined,
  RefreshRounded,
  AssignmentOutlined,
} from "@mui/icons-material";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { getTeamLeaderDashboardData } from "../../../services/teamLeaderDashboardService";

// Shared Card Style
const cardStyle = {
  p: 2.5,
  border: "1px solid",
  borderColor: "divider",
  borderRadius: 3,
  boxShadow: "0 2px 8px rgba(23, 54, 93, 0.025)",
};

// Section Header
function SectionHeader({ title, subtitle, action }) {
  return (
    <Stack
      direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2.5 }}
      spacing={2}
    >
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
          {title}
        </Typography>

        <Typography variant="body2" color="text.secondary">
          {subtitle}
        </Typography>
      </Box>

      {action}
    </Stack>
  );
}

// Overview Card
function OverviewCard({ item }) {
  return (
    <Paper
      elevation={0}
      sx={{
        ...cardStyle,
        height: "100%",
        transition: "all 0.2s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 8px 24px rgba(23, 54, 93, 0.08)",
        },
      }}
    >
      <Stack direction="row" sx={{ justifyContent: "space-between", mb: 2 }}>
        <Avatar
          sx={{
            width: 46,
            height: 46,
            bgcolor: item.background,
            color: item.color,
            borderRadius: 2.5,
          }}
        >
          {item.icon}
        </Avatar>
      </Stack>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
        {item.title}
      </Typography>

      <Typography
        sx={{
          fontSize: 28,
          fontWeight: 700,
          color: "text.primary",
          lineHeight: 1.3,
          mb: 1,
        }}
      >
        {item.value}
      </Typography>

      <Typography variant="caption" color="text.secondary">
        {item.description}
      </Typography>
    </Paper>
  );
}

// Project Card
function ProjectCard({ project }) {
  const statusColor =
    project.status === "Completed"
      ? "success"
      : project.status === "In Progress"
        ? "info"
        : "default";

  return (
    <Box sx={{ py: 2 }}>
      <Stack
        direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start", mb: 1.5 }}
        spacing={1}
      >
        <Box>
          <Typography sx={{ fontWeight: 600, fontSize: 14, mb: 0.5 }}>
            {project.name}
          </Typography>

          <Typography variant="caption" color="text.secondary">
            {project.tasks.length} Tasks
          </Typography>
        </Box>

        <Typography sx={{ fontWeight: 700 }} color="primary.main">
          {project.progress}%
        </Typography>
      </Stack>

      <LinearProgress
        variant="determinate"
        value={project.progress}
        sx={{
          height: 8,
          borderRadius: 5,
          bgcolor: "#E2E8F0",
          "& .MuiLinearProgress-bar": {
            borderRadius: 5,
          },
        }}
      />

      <Stack
        direction="row" sx={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1, mt: 1.5 }}
      >
        <Typography variant="caption" color="text.secondary">
          <CalendarTodayOutlined
            sx={{
              fontSize: 13,
              verticalAlign: "middle",
              mr: 0.5,
            }}
          />
          {project.deadline
            ? new Date(project.deadline).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "No deadline"}
        </Typography>

        <Chip
          label={project.status}
          size="small"
          color={statusColor}
          variant="outlined"
        />
      </Stack>
    </Box>
  );
}

// Tasks Table
function TasksTable({ tasks }) {
  const getStatusColor = (task) => {
    if (task.isOverdue) return "error";

    const colors = {
      "In Progress": "info",
      "To Do": "warning",
      Completed: "success",
    };

    return colors[task.status] || "default";
  };

  if (!tasks.length) {
    return (
      <Box sx={{ textAlign: "center", py: 5 }}>
        <AssignmentOutlined
          sx={{ fontSize: 42, color: "text.disabled", mb: 1 }}
        />

        <Typography sx={{ fontWeight: 600 }}>
          No tasks found
        </Typography>

        <Typography variant="body2" color="text.secondary">
          There are no tasks in your projects yet.
        </Typography>
      </Box>
    );
  }

  return (
    <TableContainer>
      <Table sx={{ minWidth: 650 }}>
        <TableHead>
          <TableRow
            sx={{
              bgcolor: "#F8FAFC",
              "& th": {
                color: "text.secondary",
                fontWeight: 600,
                fontSize: 12,
                whiteSpace: "nowrap",
                borderBottom: "1px solid #E2E8F0",
              },
            }}
          >
            <TableCell>Task</TableCell>
            <TableCell>Assignee</TableCell>
            <TableCell>Due Date</TableCell>
            <TableCell>Status</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {tasks.slice(0, 10).map((task, index) => (
            <TableRow
              key={`${task.projectName}-${task.title}-${index}`}
              hover
              sx={{
                "& td": {
                  borderBottom: "1px solid #F1F5F9",
                  py: 2,
                },
              }}
            >
              <TableCell>
                <Typography sx={{ fontWeight: 600, fontSize: 13 }}>
                  {task.title}
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  {task.projectName}
                </Typography>
              </TableCell>

              <TableCell>
                <Typography sx={{ fontSize: 13 }}>
                  {task.assignee}
                </Typography>
              </TableCell>

              <TableCell>
                <Typography sx={{ fontSize: 12 }}
                  color={task.isOverdue ? "error.main" : "text.secondary"}
                >
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "No deadline"}
                </Typography>
              </TableCell>

              <TableCell>
                <Chip
                  label={task.isOverdue ? "Overdue" : task.status}
                  color={getStatusColor(task)}
                  size="small"
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// Empty State
function EmptyState({ title, description }) {
  return (
    <Box sx={{ textAlign: "center", py: 5 }}>
      <AssignmentOutlined
        sx={{ fontSize: 42, color: "text.disabled", mb: 1 }}
      />

      <Typography sx={{ fontWeight: 600 }}>
        {title}
      </Typography>

      <Typography variant="body2" color="text.secondary">
        {description}
      </Typography>
    </Box>
  );
}

// Main Dashboard
function TeamLeaderDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    if (!user?.id) {
      setError("Unable to identify the current Manager.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await getTeamLeaderDashboardData(user.id);

      setDashboardData(data);
    } catch (err) {
      setError(
        err.message || "Failed to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    Promise.resolve()
      .then(() => {
        if (!user?.id) {
          throw new Error("Unable to identify the current Manager.");
        }

        return getTeamLeaderDashboardData(user.id);
      })
      .then((data) => {
        if (isMounted) {
          setDashboardData(data);
          setError("");
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message || "Failed to load dashboard data.");
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const overviewData = dashboardData
    ? [
        {
          title: "Active Projects",
          value: dashboardData.overview.activeProjects,
          description: "Projects currently in progress",
          icon: <WorkOffOutlined />,
          color: "#16A34A",
          background: "#DCFCE7",
        },
        {
          title: "Total Tasks",
          value: dashboardData.overview.totalTasks,
          description: "Tasks across your projects",
          icon: <GroupsOutlined />,
          color: "#2563EB",
          background: "#DBEAFE",
        },
        {
          title: "Completed Tasks",
          value: dashboardData.overview.completedTasks,
          description: "Successfully completed tasks",
          icon: <TaskAltOutlined />,
          color: "#7C3AED",
          background: "#EDE9FE",
        },
        {
          title: "Overdue Tasks",
          value: dashboardData.overview.overdueTasks,
          description: "Tasks past their due date",
          icon: <WarningAmberOutlined />,
          color: "#DC2626",
          background: "#FEE2E2",
        },
      ]
    : [];

  return (
    <Box sx={{ width: "100%" }}>
      {/* Welcome Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, mb: 3 }}
        spacing={2}
      >
        <Box>
          <Typography
            sx={{
              fontSize: { xs: 23, md: 27 },
              fontWeight: 700,
              color: "#17365D",
              mb: 0.5,
            }}
          >
            Welcome back, {user?.name || "Team Leader"}
          </Typography>

          <Typography color="text.secondary" sx={{ fontSize: 14 }}>
            Here's what's happening with your projects.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Button
            variant="outlined"
            startIcon={<RefreshRounded />}
            onClick={loadDashboard}
            disabled={loading}
            sx={{
              height: 38,
              textTransform: "none",
            }}
          >
            Refresh
          </Button>

          <Button
            variant="contained"
            endIcon={<ArrowForwardRounded />}
            onClick={() => navigate("/reports")}
            sx={{
              height: 38,
              px: 2,
              whiteSpace: "nowrap",
            }}
          >
            View Reports
          </Button>
        </Stack>
      </Stack>

      {/* Error State */}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={loadDashboard}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <Paper elevation={0} sx={{ ...cardStyle, mb: 3 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Loading your dashboard data...
          </Typography>

          <LinearProgress />
        </Paper>
      )}

      {/* Dashboard Content */}
      {!loading && dashboardData && (
        <>
          {/* Overview Cards */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, minmax(0, 1fr))",
                xl: "repeat(4, minmax(0, 1fr))",
              },
              gap: 2,
              mb: 3,
            }}
          >
            {overviewData.map((item) => (
              <OverviewCard key={item.title} item={item} />
            ))}
          </Box>

          {/* Projects Progress */}
          <Paper
            elevation={0}
            sx={{ ...cardStyle, mb: 3 }}
          >
            <SectionHeader
              title="Projects Progress"
              subtitle="Track the progress of your projects."
              action={
                <Button
                  size="small"
                  endIcon={<ArrowForwardRounded />}
                  onClick={() => navigate("/projects")}
                  sx={{ whiteSpace: "nowrap" }}
                >
                  View All
                </Button>
              }
            />

            {dashboardData.projects.length > 0 ? (
              dashboardData.projects.map((project, index) => (
                <Box key={project.id}>
                  <ProjectCard project={project} />

                  {index !== dashboardData.projects.length - 1 && (
                    <Divider />
                  )}
                </Box>
              ))
            ) : (
              <EmptyState
                title="No projects assigned"
                description="You don't have any projects assigned as a Team Leader yet."
              />
            )}
          </Paper>

          {/* Tasks Overview */}
          <Paper
            elevation={0}
            sx={{ ...cardStyle, mb: 3 }}
          >
            <SectionHeader
              title="Tasks Overview"
              subtitle="Monitor tasks and deadlines across your projects."
              action={
                <Button
                  size="small"
                  endIcon={<ArrowForwardRounded />}
                  onClick={() => navigate("/tasks")}
                  sx={{ whiteSpace: "nowrap" }}
                >
                  View All
                </Button>
              }
            />

            <TasksTable tasks={dashboardData.tasks} />
          </Paper>
        </>
      )}
    </Box>
  );
}

export default TeamLeaderDashboard;