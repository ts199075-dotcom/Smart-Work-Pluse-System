import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Paper,
  Stack,
  Typography,
  Avatar,
  Chip,
  TextField,
  MenuItem,
  InputAdornment,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  Button,
  CircularProgress,
} from "@mui/material";

import {
  FolderOutlined,
  CheckCircleOutlineRounded,
  PendingActionsOutlined,
  WarningAmberRounded,
  SearchRounded,
  BusinessCenterOutlined,
  GroupsOutlined,
  AssignmentOutlined,
  CalendarMonthOutlined,
  RestartAlt,
} from "@mui/icons-material";

import adminService from "../../../services/adminService";
import { mapProject } from "../adminMappers";
import StatCard from "../../../components/common/StatCard";
import { formatDate } from "../../../utils/formatters";

const getProjectStatus = (status, progress) => {
  const normalizedStatus = status?.toLowerCase();

  switch (normalizedStatus) {
    case "completed":
      return { label: "Completed", color: "success" };

    case "in progress":
      return { label: "In Progress", color: "info" };

    case "on hold":
      return { label: "On Hold", color: "warning" };

    case "planning":
      return { label: "Planning", color: "default" };

    default:
      if (progress === 100) {
        return { label: "Completed", color: "success" };
      }

      return { label: status || "Active", color: "info" };
  }
};

const calculateProgress = (tasks = []) => {
  if (!tasks.length) return 0;

  const completedTasks = tasks.filter(
    (task) => task.status?.toLowerCase() === "completed"
  ).length;

  return Math.round((completedTasks / tasks.length) * 100);
};

const isOverdue = (project, progress) => {
  if (progress === 100 || !project.endDate) return false;

  const endDate = new Date(project.endDate);

  if (Number.isNaN(endDate.getTime())) return false;

  endDate.setHours(23, 59, 59, 999);

  return endDate < new Date();
};

export default function AdminProjects() {
  const [projects, setProjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const safeProjects = useMemo(
    () => (Array.isArray(projects) ? projects : []),
    [projects]
  );

  const loadProjects = async () => {
    setLoading(true);

    try {
      const response = await adminService.getProjectsWithTasks();

      setProjects((Array.isArray(response) ? response : []).map(mapProject));
      setError("");
    } catch (loadError) {
      console.error("Failed to load projects:", loadError);

      setProjects([]);
      setError(loadError.message || "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProjects();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const enrichedProjects = useMemo(() => {
    return safeProjects.map((project) => {
      const tasks = Array.isArray(project.tasks) ? project.tasks : [];

      const progress = calculateProgress(tasks);

      return {
        ...project,
        tasks,
        progress,
        leaderName: project.leaderName || "Not assigned",
        memberCount: project.memberCount ?? null,
        completedTasks: tasks.filter(
          (task) => task.status?.toLowerCase() === "completed"
        ).length,
        overdue: isOverdue(project, progress),
      };
    });
  }, [safeProjects]);

  const totalProjects = enrichedProjects.length;

  const completedProjects = enrichedProjects.filter(
    (project) => project.progress === 100
  ).length;

  const inProgressProjects = enrichedProjects.filter(
    (project) =>
      project.progress > 0 && project.progress < 100
  ).length;

  const overdueProjects = enrichedProjects.filter(
    (project) => project.overdue
  ).length;

  const averageProgress =
    totalProjects > 0
      ? Math.round(
          enrichedProjects.reduce(
            (total, project) => total + project.progress,
            0
          ) / totalProjects
        )
      : 0;

  const filteredProjects = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return enrichedProjects.filter((project) => {
      const matchesSearch =
        project.name?.toLowerCase().includes(search) ||
        project.leaderName.toLowerCase().includes(search) ||
        project.description?.toLowerCase().includes(search);

      const status = getProjectStatus(
        project.status,
        project.progress
      ).label;

      const matchesStatus =
        statusFilter === "All" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [enrichedProjects, searchTerm, statusFilter]);

  return (
    <Box sx={{ pb: 4 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ mb: 3, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }}}
      >
        <Box>
          <Typography
            variant="h3"
            color="#17365D"
            sx={{ fontSize: { xs: 24, md: 30 }, fontWeight: 800}}
          >
            Projects Overview
          </Typography>

          <Typography
            color="text.secondary"
            sx={{ mt: 0.7, fontSize: 14}}
          >
            Monitor all company projects, progress, and team performance.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Chip
            icon={<BusinessCenterOutlined />}
            label="Company-wide View"
            color="primary"
            variant="outlined"
            sx={{ fontWeight: 700, borderRadius: "10px" }}
          />

          <Button
            variant="outlined"
            startIcon={<RestartAlt />}
            onClick={loadProjects}
            disabled={loading}
            sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 700 }}
          >
            Refresh
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: "10px", alignItems: "center" }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={loadProjects}
              sx={{ textTransform: "none" }}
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
            sm: "repeat(2, 1fr)",
            lg: "repeat(4, 1fr)",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <StatCard
          title="Total Projects"
          value={loading ? "..." : totalProjects}
          subtitle={loading ? "Loading..." : "All company projects"}
          icon={<FolderOutlined />}
          color="#2563EB"
          bgColor="#EFF6FF"
        />

        <StatCard
          title="In Progress"
          value={loading ? "..." : inProgressProjects}
          subtitle={
            loading ? "Loading..." : "Currently active projects"
          }
          icon={<PendingActionsOutlined />}
          color="#0891B2"
          bgColor="#ECFEFF"
        />

        <StatCard
          title="Completed"
          value={loading ? "..." : completedProjects}
          subtitle={loading ? "Loading..." : "Successfully completed"}
          icon={<CheckCircleOutlineRounded />}
          color="#16A34A"
          bgColor="#F0FDF4"
        />

        <StatCard
          title="Overdue Projects"
          value={loading ? "..." : overdueProjects}
          subtitle={loading ? "Loading..." : "Passed their due date"}
          icon={<WarningAmberRounded />}
          color="#DC2626"
          bgColor="#FEF2F2"
        />
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          borderRadius: "14px",
          border: "1px solid #E8EDF5",
          mb: 3,
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          sx={{ mb: 1.5, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }}}
        >
          <Box>
            <Typography sx={{ fontSize: 16, fontWeight: 800 }} color="#17365D">
              Overall Project Progress
            </Typography>

            <Typography color="text.secondary" sx={{ mt: 0.4, fontSize: 13}}>
              Average completion across all company projects.
            </Typography>
          </Box>

          <Typography sx={{ fontSize: 22, fontWeight: 800 }} color="#2563EB">
            {averageProgress}%
          </Typography>
        </Stack>

        <LinearProgress
          variant="determinate"
          value={averageProgress}
          sx={{
            height: 10,
            borderRadius: 999,
            bgcolor: "#E2E8F0",
            "& .MuiLinearProgress-bar": {
              borderRadius: 999,
              bgcolor: "#2563EB",
            },
          }}
        />
      </Paper>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 2.5 },
          borderRadius: "14px",
          border: "1px solid #E8EDF5",
        }}
      >
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          sx={{ mb: 2.5, justifyContent: "space-between", alignItems: { xs: "stretch", md: "center" }}}
        >
          <Box>
            <Typography sx={{ fontSize: 17, fontWeight: 800 }} color="#17365D">
              All Projects
            </Typography>

            <Typography color="text.secondary" sx={{ mt: 0.5, fontSize: 13}}>
              Track project ownership, progress, and deadlines.
            </Typography>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2}>
            <TextField
              size="small"
              placeholder="Search projects or leaders..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              sx={{
                minWidth: { xs: "100%", sm: 240 },
                "& .MuiOutlinedInput-root": {
                  borderRadius: "10px",
                  fontSize: 13,
                },
              }}
              slotProps={{ input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded fontSize="small" color="action" />
                  </InputAdornment>
                ),
              } }}
            />

            <TextField
              select
              size="small"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              sx={{
                minWidth: 150,
                "& .MuiOutlinedInput-root": {
                  borderRadius: "10px",
                  fontSize: 13,
                },
              }}
            >
              <MenuItem value="All">All Statuses</MenuItem>
              <MenuItem value="Planning">Planning</MenuItem>
              <MenuItem value="In Progress">In Progress</MenuItem>
              <MenuItem value="On Hold">On Hold</MenuItem>
              <MenuItem value="Completed">Completed</MenuItem>
            </TextField>
          </Stack>
        </Stack>

        <Typography color="text.secondary" sx={{ mb: 1.5, fontSize: 13}}>
          Showing {filteredProjects.length} of {totalProjects} projects
        </Typography>

        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 1050 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F8FAFC" }}>
                {[
                  "Project",
                  "Team Leader",
                  "Team",
                  "Tasks",
                  "Progress",
                  "Status",
                  "Due Date",
                ].map((heading) => (
                  <TableCell
                    key={heading}
                    sx={{
                      fontWeight: 700,
                      fontSize: 13,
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
                  <TableCell colSpan={7} align="center" sx={{ py: 7 }}>
                    <CircularProgress size={26} sx={{ color: "#17365D" }} />

                    <Typography
                      color="text.secondary"
                      sx={{ mt: 1.5, fontSize: 13}}
                    >
                      Loading projects...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <Alert severity="error" sx={{ textAlign: "left" }}>
                      {error}
                    </Alert>
                  </TableCell>
                </TableRow>
              ) : filteredProjects.length > 0 ? (
                filteredProjects.map((project) => {
                  const status = getProjectStatus(
                    project.status,
                    project.progress
                  );

                  return (
                    <TableRow
                      key={project.id}
                      hover
                      sx={{
                        "&:last-child td": { borderBottom: 0 },
                      }}
                    >
                      <TableCell sx={{ py: 2 }}>
                        <Stack direction="row" spacing={1.2} sx={{ alignItems: "center" }}>
                          <Avatar
                            variant="rounded"
                            sx={{
                              width: 38,
                              height: 38,
                              bgcolor: "#EFF6FF",
                              color: "#2563EB",
                            }}
                          >
                            <FolderOutlined fontSize="small" />
                          </Avatar>

                          <Box sx={{ minWidth: 150 }}>
                            <Typography sx={{ fontSize: 13, fontWeight: 700 }}
                              color="#17365D"
                            >
                              {project.name}
                            </Typography>

                            <Typography
                              color="text.secondary"
                              sx={{
                                maxWidth: 190,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                fontSize: 12
                              }}
                            >
                              {project.description || "No description"}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                          <Avatar
                            sx={{
                              width: 30,
                              height: 30,
                              bgcolor: "#F1F5F9",
                              color: "#475569",
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          >
                            {project.leaderName.charAt(0).toUpperCase()}
                          </Avatar>

                          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                            {project.leaderName}
                          </Typography>
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Stack direction="row" spacing={0.7} sx={{ alignItems: "center" }}>
                          <GroupsOutlined
                            fontSize="small"
                            sx={{ color: "#64748B" }}
                          />

                          <Typography sx={{ fontSize: 13 }} color="text.secondary">
                            {project.memberCount === null
                              ? "—"
                              : `${project.memberCount} Members`}
                          </Typography>
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Stack spacing={0.4}>
                          <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                            {project.completedTasks} / {project.tasks.length}
                          </Typography>

                          <Typography sx={{ fontSize: 11 }} color="text.secondary">
                            Completed
                          </Typography>
                        </Stack>
                      </TableCell>

                      <TableCell sx={{ minWidth: 150 }}>
                        <Stack spacing={0.7}>
                          <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                            {project.progress}%
                          </Typography>

                          <LinearProgress
                            variant="determinate"
                            value={project.progress}
                            sx={{
                              height: 7,
                              borderRadius: 999,
                              bgcolor: "#E2E8F0",
                              "& .MuiLinearProgress-bar": {
                                borderRadius: 999,
                                bgcolor:
                                  project.progress === 100
                                    ? "#16A34A"
                                    : "#2563EB",
                              },
                            }}
                          />
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Stack spacing={0.6} sx={{ alignItems: "flex-start" }}>
                          <Chip
                            label={status.label}
                            color={status.color}
                            size="small"
                            variant="outlined"
                            sx={{ fontSize: 11, fontWeight: 700 }}
                          />

                          {project.overdue && (
                            <Typography sx={{ fontSize: 11, fontWeight: 700 }}
                              color="error.main"
                            >
                              Overdue
                            </Typography>
                          )}
                        </Stack>
                      </TableCell>

                      <TableCell>
                        <Stack direction="row" spacing={0.7} sx={{ alignItems: "center" }}>
                          <CalendarMonthOutlined
                            fontSize="small"
                            sx={{
                              color: project.overdue ? "#DC2626" : "#64748B",
                            }}
                          />

                          <Typography sx={{ fontSize: 13, fontWeight: project.overdue ? 700 : 500 }}
                            color={
                              project.overdue
                                ? "error.main"
                                : "text.secondary"
                            }
                          >
                            {formatDate(project.endDate)}
                          </Typography>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 7 }}>
                    <BusinessCenterOutlined
                      sx={{ fontSize: 38, color: "#CBD5E1", mb: 1 }}
                    />

                    <Typography sx={{ fontSize: 13 }} color="text.secondary">
                      {safeProjects.length === 0
                        ? "No projects have been created yet."
                        : "No projects found matching your search."}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Stack
        direction="row"
        spacing={1}
        sx={{ mt: 2, alignItems: "center"}}
      >
        <AssignmentOutlined sx={{ fontSize: 16, color: "#94A3B8" }} />

        <Typography sx={{ fontSize: 12 }} color="text.secondary">
          Project information is displayed for monitoring purposes.
          Project management remains under the Team Leader's responsibility.
        </Typography>
      </Stack>
    </Box>
  );
}