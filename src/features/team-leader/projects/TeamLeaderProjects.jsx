
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  InputAdornment,
  Chip,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  Stack,
  IconButton,
  Menu,
  Alert,
  Snackbar,
  CircularProgress,
} from "@mui/material";

import {
  AddRounded,
  SearchRounded,
  MoreHorizRounded,
  FolderOutlined,
} from "@mui/icons-material";

import { useAuth } from "../../../contexts/AuthContext";
import {
  createProject,
  updateProjectStatus,
  deleteProject,
} from "../../../services/projectService";
import { getMyProjectsWithTasks } from "../../../services/managerService";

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
  OnHold: {
    label: "On Hold",
    color: "#7C3AED",
    backgroundColor: "#EDE9FE",
  },
  Cancelled: {
    label: "Cancelled",
    color: "#B91C1C",
    backgroundColor: "#FEE2E2",
  },
};

const emptyProject = {
  name: "",
  startDate: "",
  endDate: "",
};

const normalizeArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const getValue = (object, camelCase, pascalCase) => {
  return object?.[camelCase] ?? object?.[pascalCase];
};

const normalizeStatus = (status) => {
  if (!status) return "NotStarted";

  const normalized = String(status).toLowerCase().replace(/[\s_-]/g, "");

  if (normalized === "completed") return "Completed";
  if (normalized === "inprogress") return "InProgress";
  if (normalized === "onhold") return "OnHold";
  if (normalized === "cancelled" || normalized === "canceled") {
    return "Cancelled";
  }

  return "NotStarted";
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

function TeamLeaderProjects() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const currentLeaderId = user?.id;

  const [projects, setProjects] = useState([]);
  const [projectProgress, setProjectProgress] = useState({});

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");

  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState(emptyProject);

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  const [deleteDialog, setDeleteDialog] = useState(false);
  const [statusDialog, setStatusDialog] = useState(false);
  const [newStatus, setNewStatus] = useState("NotStarted");

  const [notification, setNotification] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showNotification = (message, severity = "success") => {
    setNotification({
      open: true,
      message,
      severity,
    });
  };

  // Load projects and their tasks
  const loadProjects = useCallback(async () => {
    if (!currentLeaderId) {
      setLoading(false);
      return;
    }

    try {
      // Scoped to this leader by the backend.
      const response = await getMyProjectsWithTasks();
      const leaderProjects = normalizeArray(response);

      setProjects(leaderProjects);

      const progressResults = leaderProjects.map((project) => {
        const projectId = getValue(project, "id", "Id");
        const tasks = normalizeArray(
          getValue(project, "projectTasks", "ProjectTasks")
        );

        return [projectId, calculateProgress(tasks)];
      });

      setProjectProgress(Object.fromEntries(progressResults));
    } catch (error) {
      showNotification(
        error.message || "Failed to load projects.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [currentLeaderId]);

    useEffect(() => {
    const timer = setTimeout(() => {
      loadProjects();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadProjects]);

  const myProjects = useMemo(() => {
    return projects;
  }, [projects]);

  // Search and tabs
  const filteredProjects = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return myProjects.filter((project) => {
      const name = getValue(project, "name", "Name") || "";
      const status = normalizeStatus(
        getValue(project, "status", "Status")
      );

      const matchesSearch = name.toLowerCase().includes(searchValue);

      const matchesTab =
        activeTab === "All" ||
        (activeTab === "Active" &&
          status !== "Completed" &&
          status !== "Cancelled") ||
        (activeTab === "Completed" && status === "Completed");

      return matchesSearch && matchesTab;
    });
  }, [myProjects, search, activeTab]);

  const activeCount = myProjects.filter(
    (project) => {
      const status = normalizeStatus(getValue(project, "status", "Status"));

      return status !== "Completed" && status !== "Cancelled";
    }
  ).length;

  const completedCount = myProjects.filter(
    (project) =>
      normalizeStatus(getValue(project, "status", "Status")) ===
      "Completed"
  ).length;

  const closeDialog = () => {
    setOpenDialog(false);
    setForm(emptyProject);
  };

  const openAddDialog = () => {
    if (!currentLeaderId) {
      showNotification("Team leader information is missing.", "error");
      return;
    }

    setForm(emptyProject);
    setOpenDialog(true);
  };

  // Create project
  const handleCreateProject = async () => {
    if (
      !form.name.trim() ||
      !form.startDate ||
      !form.endDate ||
      form.endDate < form.startDate
    ) {
      showNotification(
        "Please enter valid project information.",
        "error"
      );
      return;
    }

    if (!currentLeaderId) {
      showNotification("Team leader information is missing.", "error");
      return;
    }

    setSubmitting(true);

    try {
      await createProject({
        name: form.name.trim(),
        leaderId: currentLeaderId,
        startDate: form.startDate,
        expectedEndDate: form.endDate,
      });

      closeDialog();

      showNotification("Project created successfully.");

      await loadProjects();
    } catch (error) {
      showNotification(
        error.message || "Failed to create project.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Update project status
  const handleUpdateStatus = async () => {
    if (!selectedProject) return;

    const projectId = getValue(selectedProject, "id", "Id");

    setSubmitting(true);

    try {
      await updateProjectStatus(projectId, newStatus);

      setStatusDialog(false);
      setMenuAnchor(null);
      setSelectedProject(null);

      showNotification("Project status updated successfully.");

      await loadProjects();
    } catch (error) {
      showNotification(
        error.message || "Failed to update project status.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Delete project
  const handleDeleteProject = async () => {
    if (!selectedProject) return;

    const projectId = getValue(selectedProject, "id", "Id");

    setSubmitting(true);

    try {
      await deleteProject(projectId);

      setProjects((previous) =>
        previous.filter(
          (project) =>
            String(getValue(project, "id", "Id")) !== String(projectId)
        )
      );

      setProjectProgress((previous) => {
        const updated = { ...previous };
        delete updated[projectId];
        return updated;
      });

      setDeleteDialog(false);
      setMenuAnchor(null);
      setSelectedProject(null);

      showNotification("Project deleted successfully.");
    } catch (error) {
      showNotification(
        error.message || "Failed to delete project.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openProjectMenu = (event, project) => {
    event.stopPropagation();

    setSelectedProject(project);
    setMenuAnchor(event.currentTarget);
  };

  const openStatusDialog = () => {
    if (!selectedProject) return;

    setNewStatus(
      normalizeStatus(getValue(selectedProject, "status", "Status"))
    );

    setMenuAnchor(null);
    setStatusDialog(true);
  };

  const getProjectProgress = (project) => {
    const projectId = getValue(project, "id", "Id");

    return projectProgress[projectId] ?? 0;
  };

  const getProjectLeaderName = (project) => {
    return getValue(project, "leaderName", "LeaderName") || "Unknown";
  };

  return (
    <Box>
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={2}
        sx={{ mb: 4 }}
      >
        <Box>
          <Typography variant="h4" sx={{ color: "#17365D", mb: 0.5 }}>
            Projects
          </Typography>

          <Typography variant="body2" color="text.secondary">
            Manage your projects and track their progress.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddRounded />}
          onClick={openAddDialog}
          sx={{
            backgroundColor: "#2563EB",
            borderRadius: "10px",
            px: 2.5,
            py: 1.2,
            "&:hover": { backgroundColor: "#1D4ED8" },
          }}
        >
          New Project
        </Button>
      </Stack>

      {/* Summary */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
          gap: 2,
          mb: 3,
        }}
      >
        {[
          {
            title: "Total Projects",
            value: myProjects.length,
            color: "#2563EB",
          },
          {
            title: "Active Projects",
            value: activeCount,
            color: "#D97706",
          },
          {
            title: "Completed Projects",
            value: completedCount,
            color: "#16A34A",
          },
        ].map((item) => (
          <Paper
            key={item.title}
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: "14px",
              border: "1px solid #E2E8F0",
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {item.title}
            </Typography>

            <Typography
              variant="h4"
              sx={{ mt: 1, color: item.color, fontWeight: 700 }}
            >
              {item.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      {/* Projects Table */}
      <Paper
        elevation={0}
        sx={{
          borderRadius: "14px",
          border: "1px solid #E2E8F0",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            p: 2.5,
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            justifyContent: "space-between",
            alignItems: { xs: "stretch", md: "center" },
            gap: 2,
          }}
        >
          <Tabs
            value={activeTab}
            onChange={(_, value) => setActiveTab(value)}
            variant="scrollable"
            sx={{
              minHeight: 42,
              "& .MuiTab-root": {
                minHeight: 42,
                textTransform: "none",
                fontWeight: 600,
              },
            }}
          >
            <Tab label="All Projects" value="All" />
            <Tab label="Active" value="Active" />
            <Tab label="Completed" value="Completed" />
          </Tabs>

          <TextField
            size="small"
            placeholder="Search projects..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{
              width: { xs: "100%", md: 260 },
              "& .MuiOutlinedInput-root": { borderRadius: "10px" },
            }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded color="action" />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>

        {loading ? (
          <Box sx={{ py: 7, display: "flex", justifyContent: "center" }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TableContainer sx={{ overflowX: "auto" }}>
              <Table sx={{ minWidth: 850 }}>
                <TableHead>
                  <TableRow sx={{ backgroundColor: "#F8FAFC" }}>
                    {[
                      "Project Name",
                      "Team Leader",
                      "Status",
                      "Start Date",
                      "End Date",
                      "Progress",
                      "",
                    ].map((heading) => (
                      <TableCell
                        key={heading}
                        sx={{
                          color: "#64748B",
                          fontWeight: 600,
                          fontSize: "12px",
                          whiteSpace: "nowrap",
                          py: 2,
                        }}
                      >
                        {heading}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {filteredProjects.map((project) => {
                    const projectId = getValue(project, "id", "Id");
                    const projectName = getValue(project, "name", "Name");
                    const rawStatus = normalizeStatus(
                      getValue(project, "status", "Status")
                    );
                    const statusStyle = statusStyles[rawStatus];
                    const progress = getProjectProgress(project);

                    return (
                      <TableRow
                        key={projectId}
                        hover
                        onClick={() => navigate(`/projects/${projectId}`)}
                        sx={{
                          cursor: "pointer",
                          "&:last-child td": { borderBottom: 0 },
                        }}
                      >
                        <TableCell sx={{ py: 2.2 }}>
                          <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1.5}
                          >
                            <Box
                              sx={{
                                width: 38,
                                height: 38,
                                borderRadius: "10px",
                                backgroundColor: "#EFF6FF",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#2563EB",
                              }}
                            >
                              <FolderOutlined />
                            </Box>

                            <Typography
                              sx={{
                                fontSize: "14px",
                                fontWeight: 600,
                                color: "#17365D",
                              }}
                            >
                              {projectName}
                            </Typography>
                          </Stack>
                        </TableCell>

                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          <Typography variant="body2" fontWeight={500}>
                            {getProjectLeaderName(project)}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          <Chip
                            label={statusStyle.label}
                            size="small"
                            sx={{
                              fontWeight: 600,
                              fontSize: "11px",
                              borderRadius: "6px",
                              color: statusStyle.color,
                              backgroundColor: statusStyle.backgroundColor,
                            }}
                          />
                        </TableCell>

                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          <Typography variant="body2">
                            {formatDate(
                              getValue(project, "startDate", "StartDate")
                            )}
                          </Typography>
                        </TableCell>

                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          <Typography variant="body2">
                            {formatDate(
                              getValue(
                                project,
                                "expectedEndDate",
                                "ExpectedEndDate"
                              )
                            )}
                          </Typography>
                        </TableCell>

                        <TableCell sx={{ minWidth: 150 }}>
                          <Stack spacing={0.8}>
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                            >
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                Progress
                              </Typography>

                              <Typography
                                variant="caption"
                                fontWeight={700}
                                color="#17365D"
                              >
                                {progress}%
                              </Typography>
                            </Stack>

                            <LinearProgress
                              variant="determinate"
                              value={progress}
                              sx={{
                                height: 7,
                                borderRadius: 5,
                                backgroundColor: "#E2E8F0",
                                "& .MuiLinearProgress-bar": {
                                  borderRadius: 5,
                                  backgroundColor:
                                    progress === 100 ? "#16A34A" : "#2563EB",
                                },
                              }}
                            />
                          </Stack>
                        </TableCell>

                        <TableCell align="right">
                          <IconButton
                            size="small"
                            onClick={(event) => openProjectMenu(event, project)}
                          >
                            <MoreHorizRounded />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {filteredProjects.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                        <Typography color="text.secondary">
                          {myProjects.length === 0
                            ? "You don't have any projects yet."
                            : "No projects found."}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <Box
              sx={{
                px: 2.5,
                py: 2,
                borderTop: "1px solid #E2E8F0",
              }}
            >
              <Typography variant="caption" color="text.secondary">
                Showing {filteredProjects.length} of {myProjects.length}{" "}
                projects
              </Typography>
            </Box>
          </>
        )}
      </Paper>

      {/* Actions Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={() => setMenuAnchor(null)}
      >
        <MenuItem
          onClick={() => {
            if (selectedProject) {
              const projectId = getValue(selectedProject, "id", "Id");
              navigate(`/projects/${projectId}`);
            }

            setMenuAnchor(null);
          }}
        >
          View Details
        </MenuItem>

        <MenuItem onClick={openStatusDialog}>
          Update Status
        </MenuItem>

        <MenuItem
          sx={{ color: "#DC2626" }}
          onClick={() => {
            setMenuAnchor(null);
            setDeleteDialog(true);
          }}
        >
          Delete Project
        </MenuItem>
      </Menu>

      {/* Create Project Dialog */}
      <Dialog
        open={openDialog}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 700, color: "#17365D" }}>
          Create New Project
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Project Name"
              fullWidth
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
            />

            <TextField
              label="Start Date"
              type="date"
              fullWidth
              value={form.startDate}
              onChange={(event) =>
                setForm({ ...form, startDate: event.target.value })
              }
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              label="Expected End Date"
              type="date"
              fullWidth
              value={form.endDate}
              onChange={(event) =>
                setForm({ ...form, endDate: event.target.value })
              }
              slotProps={{
                inputLabel: { shrink: true },
                htmlInput: { min: form.startDate || undefined },
              }}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={closeDialog} color="inherit" disabled={submitting}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleCreateProject}
            disabled={
              submitting ||
              !form.name.trim() ||
              !form.startDate ||
              !form.endDate ||
              form.endDate < form.startDate
            }
          >
            {submitting ? "Creating..." : "Create Project"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Update Status Dialog */}
      <Dialog
        open={statusDialog}
        onClose={() => setStatusDialog(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Update Project Status
        </DialogTitle>

        <DialogContent>
          <TextField
            label="Status"
            select
            fullWidth
            value={newStatus}
            onChange={(event) => setNewStatus(event.target.value)}
            sx={{ mt: 1 }}
          >
            <MenuItem value="NotStarted">Planning</MenuItem>
            <MenuItem value="InProgress">In Progress</MenuItem>
            <MenuItem value="Completed">Completed</MenuItem>
            <MenuItem value="OnHold">On Hold</MenuItem>
            <MenuItem value="Cancelled">Cancelled</MenuItem>
          </TextField>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setStatusDialog(false)}
            color="inherit"
            disabled={submitting}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleUpdateStatus}
            disabled={submitting}
          >
            {submitting ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog
        open={deleteDialog}
        onClose={() => !submitting && setDeleteDialog(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Delete Project?
        </DialogTitle>

        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete "
            {getValue(selectedProject, "name", "Name")}"? This action cannot
            be undone.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => {
              setDeleteDialog(false);
              setSelectedProject(null);
            }}
            color="inherit"
            disabled={submitting}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDeleteProject}
            disabled={submitting}
          >
            {submitting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notifications */}
      <Snackbar
        open={notification.open}
        autoHideDuration={3000}
        onClose={() =>
          setNotification((previous) => ({
            ...previous,
            open: false,
          }))
        }
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity={notification.severity}
          variant="filled"
          onClose={() =>
            setNotification((previous) => ({
              ...previous,
              open: false,
            }))
          }
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default TeamLeaderProjects;
