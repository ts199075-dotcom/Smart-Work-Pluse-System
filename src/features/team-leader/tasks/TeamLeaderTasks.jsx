import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Box,
  Typography,
  Card,
  CardContent,
  Stack,
  Button,
  TextField,
  MenuItem,
  Chip,
  Avatar,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  InputAdornment,
  Divider,
  Snackbar,
  Alert,
  Tooltip,
  CircularProgress,
} from "@mui/material";

import {
  AddRounded,
  SearchRounded,
  AssignmentOutlined,
  CalendarTodayOutlined,
  EditRounded,
  DeleteOutlineRounded,
  CloseRounded,
} from "@mui/icons-material";

import { useAuth } from "../../../contexts/AuthContext";

import { getMyProjects } from "../../../services/managerService";

import {
  getProjectTasks,
  createProjectTask,
  deleteProjectTask,
} from "../../../services/projectTaskService";

// --------------------------------------------------
// Constants
// --------------------------------------------------

const emptyTask = {
  title: "",
  projectId: "",
  assignedToId: "",
  dueDate: "",
};

// --------------------------------------------------
// Helper Functions
// --------------------------------------------------

function getField(object, camelCase, pascalCase) {
  return object?.[camelCase] ?? object?.[pascalCase];
}

function extractArray(response) {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.results)) return response.results;

  if (Array.isArray(response?.data?.items)) {
    return response.data.items;
  }

  return [];
}

function normalizeStatus(status) {
  switch (String(status || "").toLowerCase().replace(/\s/g, "")) {
    case "todo":
      return "To Do";

    case "inprogress":
      return "In Progress";

    case "done":
    case "completed":
      return "Completed";

    default:
      return status || "To Do";
  }
}

function getStatusColor(status) {
  switch (normalizeStatus(status)) {
    case "Completed":
      return "success";

    case "In Progress":
      return "info";

    default:
      return "default";
  }
}

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(date) {
  if (!date) return "No deadline";

  let parsedDate;

  if (/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    const [year, month, day] = date.split("-").map(Number);
    parsedDate = new Date(year, month - 1, day);
  } else {
    parsedDate = new Date(date);
  }

  if (Number.isNaN(parsedDate.getTime())) {
    return "No deadline";
  }

  return parsedDate.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// --------------------------------------------------
// Task Card
// --------------------------------------------------

function TaskCard({ task, onEdit, onDelete, canDelete, deleteReason }) {
  const progress = Math.min(
    100,
    Math.max(0, Number(task.percentComplete) || 0)
  );

  const status = normalizeStatus(task.status);

  return (
    <Card
      elevation={0}
      sx={{
        height: "100%",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 3,
        transition: "all 0.2s ease",
        "&:hover": {
          borderColor: "primary.light",
          boxShadow: "0 5px 18px rgba(0,0,0,0.06)",
          transform: "translateY(-3px)",
        },
      }}
    >
      <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
        <Stack spacing={2.5}>
          {/* Project and Actions */}

          <Stack
            direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1 }}
          >
            <Chip
              label={task.projectName || "Unknown Project"}
              size="small"
              sx={{
                backgroundColor: "#EFF6FF",
                color: "#2563EB",
                fontWeight: 600,
                maxWidth: "65%",
                "& .MuiChip-label": {
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                },
              }}
            />

            <Stack direction="row" spacing={0.5}>
              <Tooltip title="Edit Task">
                <IconButton
                  size="small"
                  color="primary"
                  onClick={() => onEdit(task)}
                  aria-label="Edit task"
                >
                  <EditRounded fontSize="small" />
                </IconButton>
              </Tooltip>

              <Tooltip title={canDelete ? "Delete Task" : deleteReason}>
                <span>
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => onDelete(task)}
                    disabled={!canDelete}
                    aria-label="Delete task"
                  >
                    <DeleteOutlineRounded fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          </Stack>

          {/* Task Information */}

          <Box>
            <Typography
              sx={{
                overflowWrap: "anywhere",
                mb: 0.7,
                fontSize: 16,
                fontWeight: 700
              }}
            >
              {task.title || "Untitled Task"}
            </Typography>

            {task.notes ? (
              <Typography
                color="text.secondary"
                sx={{
                  lineHeight: 1.6,
                  overflowWrap: "anywhere",
                  fontSize: 13
                }}
              >
                {task.notes}
              </Typography>
            ) : (
              <Typography sx={{ fontSize: 12 }} color="text.disabled">
                No additional notes
              </Typography>
            )}
          </Box>

          {/* Status */}

          <Box>
            <Chip
              label={status}
              color={getStatusColor(status)}
              size="small"
              variant="outlined"
            />
          </Box>

          {/* Progress */}

          <Box>
            <Stack
              direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}
            >
              <Typography sx={{ fontSize: 13 }} color="text.secondary">
                Task Progress
              </Typography>

              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                {progress}%
              </Typography>
            </Stack>

            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{
                height: 8,
                borderRadius: 5,
                backgroundColor: "#E2E8F0",
                "& .MuiLinearProgress-bar": {
                  borderRadius: 5,
                  backgroundColor:
                    status === "Completed" ? "#16A34A" : "#2563EB",
                },
              }}
            />
          </Box>

          <Divider />

          {/* Assigned Employee and Deadline */}

          <Stack
            direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 1.5 }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{ minWidth: 0, flex: 1, alignItems: "center"}}
            >
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  fontSize: 12,
                  fontWeight: 600,
                  backgroundColor: "#DBEAFE",
                  color: "#17365D",
                }}
              >
                {getInitials(task.assignedToName || "Unknown")}
              </Avatar>

              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 12, fontWeight: 600 }} noWrap>
                  {task.assignedToName || "Unknown Employee"}
                </Typography>

                <Typography sx={{ fontSize: 11 }} color="text.secondary">
                  Assigned Employee
                </Typography>
              </Box>
            </Stack>

            <Stack
              direction="row"
              spacing={0.7}
              sx={{ flexShrink: 0, alignItems: "center"}}
            >
              <CalendarTodayOutlined
                sx={{ fontSize: 14, color: "text.secondary" }}
              />

              <Typography sx={{ fontSize: 11 }} color="text.secondary">
                {formatDate(task.dueDate)}
              </Typography>
            </Stack>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

// --------------------------------------------------
// Main Page
// --------------------------------------------------

function TeamLeaderTasks() {
  const { user } = useAuth();
  const userId = user?.id;

  const [projects, setProjects] = useState([]);
  const [allTasks, setAllTasks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [creatingTask, setCreatingTask] = useState(false);

  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deletingTask, setDeletingTask] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [openDialog, setOpenDialog] = useState(false);
  const [newTask, setNewTask] = useState(emptyTask);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  const showMessage = useCallback((message, severity = "success") => {
    setSnackbar({
      open: true,
      message,
      severity,
    });
  }, []);

  // --------------------------------------------------
  // Leader Projects
  // --------------------------------------------------

  // The manager endpoint already returns only the projects this leader owns
  // (the list has no leaderId field to filter on).
  const leaderProjects = useMemo(() => {
    if (!userId) return [];

    return projects;
  }, [projects, userId]);

  // --------------------------------------------------
  // Load Projects and Tasks
  // --------------------------------------------------

  const loadTasks = useCallback(async () => {
    // Defer execution so the effect does not trigger
    // synchronous state updates during its own execution.
    await Promise.resolve();

    if (!userId) {
      setProjects([]);
      setAllTasks([]);
      setLoading(false);
      return;
    }

    try {
      const projectsResponse = await getMyProjects();
      const projectsList = extractArray(projectsResponse);

      setProjects(projectsList);

      // The manager endpoint already returns only this leader's projects.
      const myProjects = projectsList;

      const tasksResults = await Promise.allSettled(
        myProjects.map(async (project) => {
          const projectId = getField(project, "id", "Id");

          const response = await getProjectTasks(projectId);
          const tasks = extractArray(response);

          return tasks.map((task) => ({
            ...task,

            id: getField(task, "id", "Id"),

            projectId:
              getField(task, "projectId", "ProjectId") ?? projectId,

            projectName:
              getField(task, "projectName", "ProjectName") ||
              getField(project, "name", "Name") ||
              "Unknown Project",

            title: getField(task, "title", "Title") || "",

            assignedToId: getField(
              task,
              "assignedToId",
              "AssignedToId"
            ),

            assignedToName:
              getField(task, "assignedToName", "AssignedToName") || "",

            status: getField(task, "status", "Status") || "ToDo",

            percentComplete: Number(
              getField(task, "percentComplete", "PercentComplete") || 0
            ),

            notes: getField(task, "notes", "Notes") || "",

            dueDate: getField(task, "dueDate", "DueDate") || null,
          }));
        })
      );

      const loadedTasks = [];

      tasksResults.forEach((result) => {
        if (result.status === "fulfilled") {
          loadedTasks.push(...result.value);
        } else {
          console.error(
            "Failed to load project tasks:",
            result.reason
          );
        }
      });

      setAllTasks(loadedTasks);

      if (tasksResults.some((result) => result.status === "rejected")) {
        showMessage(
          "Some project tasks could not be loaded.",
          "warning"
        );
      }
    } catch (error) {
      console.error("Failed to load tasks:", error);

      showMessage(
        error.message || "Failed to load projects and tasks.",
        "error"
      );

      setProjects([]);
      setAllTasks([]);
    } finally {
      setLoading(false);
    }
  }, [userId, showMessage]);

  // --------------------------------------------------
  // Initial Load
  // --------------------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTasks();
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [loadTasks]);

  // --------------------------------------------------
  // Search and Filters
  // --------------------------------------------------

  const filteredTasks = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return allTasks.filter((task) => {
      const matchesSearch =
        (task.title || "").toLowerCase().includes(searchTerm) ||
        (task.projectName || "").toLowerCase().includes(searchTerm) ||
        (task.assignedToName || "").toLowerCase().includes(searchTerm);

      const normalizedStatus = normalizeStatus(task.status);

      const matchesStatus =
        statusFilter === "All" || normalizedStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [allTasks, search, statusFilter]);

  // --------------------------------------------------
  // Summary
  // --------------------------------------------------

  const totalTasks = allTasks.length;

  const completedTasks = allTasks.filter(
    (task) => normalizeStatus(task.status) === "Completed"
  ).length;

  const inProgressTasks = allTasks.filter(
    (task) => normalizeStatus(task.status) === "In Progress"
  ).length;

  const todoTasks = allTasks.filter(
    (task) => normalizeStatus(task.status) === "To Do"
  ).length;

  const summaryCards = [
    {
      title: "Total Tasks",
      value: totalTasks,
      color: "#2563EB",
      background: "#DBEAFE",
    },
    {
      title: "To Do",
      value: todoTasks,
      color: "#64748B",
      background: "#F1F5F9",
    },
    {
      title: "In Progress",
      value: inProgressTasks,
      color: "#D97706",
      background: "#FEF3C7",
    },
    {
      title: "Completed",
      value: completedTasks,
      color: "#16A34A",
      background: "#DCFCE7",
    },
  ];

  // --------------------------------------------------
  // Create Task
  // --------------------------------------------------

  const selectedProject = leaderProjects.find(
    (project) =>
      String(getField(project, "id", "Id")) === String(newTask.projectId)
  );

  const handleOpenCreateDialog = () => {
    setNewTask({
      ...emptyTask,
      projectId: leaderProjects[0]
        ? String(getField(leaderProjects[0], "id", "Id"))
        : "",
    });

    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    if (creatingTask) return;

    setOpenDialog(false);
    setNewTask(emptyTask);
  };

  const handleSaveTask = async () => {
    const title = newTask.title.trim();
    const assignedToId = newTask.assignedToId.trim();

    if (!title || !newTask.projectId || !assignedToId) {
      showMessage(
        "Please enter the task title, project and employee ID.",
        "error"
      );
      return;
    }

    if (title.length < 3 || title.length > 100) {
      showMessage(
        "Task title must be between 3 and 100 characters.",
        "error"
      );
      return;
    }

    if (!selectedProject) {
      showMessage("Please select a valid project.", "error");
      return;
    }

    setCreatingTask(true);

    try {
      await createProjectTask({
        projectId: Number(newTask.projectId),
        title,
        assignedToId,
        dueDate: newTask.dueDate || null,
      });

      showMessage("Task created successfully.");

      setOpenDialog(false);
      setNewTask(emptyTask);

      // Refresh after successful creation.
      setLoading(true);
      await loadTasks();
    } catch (error) {
      console.error("Failed to create task:", error);

      showMessage(
        error.message || "Failed to create task.",
        "error"
      );
    } finally {
      setCreatingTask(false);
    }
  };

  // --------------------------------------------------
  // Edit and Delete
  // --------------------------------------------------

  const handleEditTask = (task) => {
    showMessage(
      `Edit endpoint is not available yet. Task ID: ${task.id}`,
      "info"
    );
  };

  // Deleting is a real request now (ProjectTaskController gained
  // [HttpDelete("{id:int}")]), and the backend only accepts it from the
  // employee the task is assigned to.
  const handleDeleteTask = (task) => {
    setTaskToDelete(task);
  };

  const handleCancelDelete = () => {
    if (deletingTask) return;
    setTaskToDelete(null);
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;

    setDeletingTask(true);

    try {
      await deleteProjectTask(taskToDelete.id);

      showMessage("Task deleted.");
      setTaskToDelete(null);

      // Refresh after a successful delete.
      setLoading(true);
      await loadTasks();
    } catch (error) {
      console.error("Failed to delete task:", error);

      showMessage(error.message || "Failed to delete task.", "error");
      setTaskToDelete(null);
    } finally {
      setDeletingTask(false);
    }
  };

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <Box>
      {/* Page Header */}

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2} sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, mb: 4 }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            Tasks Management
          </Typography>

          <Typography color="text.secondary" sx={{ fontSize: 14 }}>
            Manage tasks, assign team members and track progress.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<AddRounded />}
          onClick={handleOpenCreateDialog}
          disabled={leaderProjects.length === 0 || loading}
          sx={{
            backgroundColor: "#17365D",
            borderRadius: 2,
            px: 2.5,
            py: 1.2,
            "&:hover": {
              backgroundColor: "#102945",
            },
          }}
        >
          Create New Task
        </Button>
      </Stack>

      {!loading && !userId && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Unable to identify the logged-in user. Please sign in again.
        </Alert>
      )}

      {!loading && userId && leaderProjects.length === 0 && (
        <Alert severity="info" sx={{ mb: 3 }}>
          No projects are currently assigned to you as a project leader.
        </Alert>
      )}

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
        {summaryCards.map((item) => (
          <Card
            key={item.title}
            elevation={0}
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Stack
                direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}
              >
                <Box>
                  <Typography sx={{ fontSize: 13, mb: 1 }} color="text.secondary">
                    {item.title}
                  </Typography>

                  <Typography variant="h4" sx={{ fontWeight: 700 }}>
                    {loading ? "—" : item.value}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    backgroundColor: item.background,
                    color: item.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <AssignmentOutlined />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Search and Filters */}

      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 2.5 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "2fr 1fr",
              },
              gap: 2,
            }}
          >
            <TextField
              fullWidth
              size="small"
              placeholder="Search tasks, projects or members..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              slotProps={{ input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded color="action" />
                  </InputAdornment>
                ),
              } }}
            />

            <TextField
              select
              fullWidth
              size="small"
              label="Filter by Status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <MenuItem value="All">All Statuses</MenuItem>

              {["To Do", "In Progress", "Completed"].map((status) => (
                <MenuItem key={status} value={status}>
                  {status}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        </CardContent>
      </Card>

      {/* Tasks List Header */}

      <Stack
        direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}
      >
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          All Tasks
        </Typography>

        <Typography sx={{ fontSize: 13 }} color="text.secondary">
          {loading ? "Loading..." : `${filteredTasks.length} tasks found`}
        </Typography>
      </Stack>

      {/* Tasks List */}

      {loading ? (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            py: 7,
          }}
        >
          <CircularProgress />
        </Box>
      ) : filteredTasks.length > 0 ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "repeat(2, 1fr)",
              xl: "repeat(3, 1fr)",
            },
            gap: 2.5,
            alignItems: "stretch",
          }}
        >
          {filteredTasks.map((task) => (
            <TaskCard
              key={`${task.projectId}-${task.id}`}
              task={task}
              onEdit={handleEditTask}
              onDelete={handleDeleteTask}
              canDelete={Boolean(userId) && task.assignedToId === userId}
              deleteReason={
                userId
                  ? "Only the employee this task is assigned to can delete it."
                  : "Sign in again to manage tasks."
              }
            />
          ))}
        </Box>
      ) : (
        <Card
          elevation={0}
          sx={{
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 3,
            textAlign: "center",
            py: 6,
            px: 2,
          }}
        >
          <AssignmentOutlined
            sx={{
              fontSize: 42,
              color: "text.disabled",
              mb: 1,
            }}
          />

          <Typography sx={{ fontWeight: 600, mb: 1 }}>
            No tasks found
          </Typography>

          <Typography color="text.secondary" sx={{ fontSize: 14 }}>
            {search || statusFilter !== "All"
              ? "Try changing your search or filter options."
              : "Create a new task to get started."}
          </Typography>
        </Card>
      )}

      {/* Create Task Dialog */}

      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack
            direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Create New Task
              </Typography>

              <Typography sx={{ fontSize: 13 }} color="text.secondary">
                Add a task to one of your projects.
              </Typography>
            </Box>

            <IconButton
              onClick={handleCloseDialog}
              disabled={creatingTask}
              aria-label="Close dialog"
            >
              <CloseRounded />
            </IconButton>
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField
              fullWidth
              required
              label="Task Title"
              placeholder="Enter task title"
              value={newTask.title}
              slotProps={{ htmlInput: {
                maxLength: 100,
              } }}
              onChange={(event) =>
                setNewTask((previous) => ({
                  ...previous,
                  title: event.target.value,
                }))
              }
              helperText={`${newTask.title.trim().length}/100 characters. Minimum 3 characters.`}
            />

            <TextField
              select
              fullWidth
              required
              label="Project"
              value={newTask.projectId}
              onChange={(event) =>
                setNewTask((previous) => ({
                  ...previous,
                  projectId: event.target.value,
                }))
              }
            >
              {leaderProjects.map((project) => {
                const projectId = getField(project, "id", "Id");
                const projectName = getField(project, "name", "Name");

                return (
                  <MenuItem key={projectId} value={String(projectId)}>
                    {projectName}
                  </MenuItem>
                );
              })}
            </TextField>

            <TextField
              fullWidth
              required
              label="Assigned Employee ID"
              placeholder="Enter employee ID"
              value={newTask.assignedToId}
              onChange={(event) =>
                setNewTask((previous) => ({
                  ...previous,
                  assignedToId: event.target.value,
                }))
              }
              helperText="Enter the ID of an active employee with the Employee role."
            />

            {/* Due Date */}

            <Box>
              <Typography
                variant="body2"
                sx={{ mb: 1, fontWeight: 600}}
              >
                Due Date
              </Typography>

              <TextField
                fullWidth
                type="date"
                value={newTask.dueDate}
                onChange={(event) =>
                  setNewTask((previous) => ({
                    ...previous,
                    dueDate: event.target.value,
                  }))
                }
                sx={{
                  "& input": {
                    cursor: "pointer",
                  },
                }}
              />
            </Box>

            <Alert severity="info">
              New tasks start with To Do status and 0% progress. Task priority
              and description are not currently supported by the backend API.
            </Alert>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2.5 }}>
          <Button
            color="inherit"
            onClick={handleCloseDialog}
            disabled={creatingTask}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSaveTask}
            disabled={
              creatingTask ||
              newTask.title.trim().length < 3 ||
              newTask.title.trim().length > 100 ||
              !newTask.projectId ||
              !newTask.assignedToId.trim()
            }
            sx={{
              minWidth: 125,
              backgroundColor: "#17365D",
              "&:hover": {
                backgroundColor: "#102945",
              },
            }}
          >
            {creatingTask ? (
              <CircularProgress size={22} color="inherit" />
            ) : (
              "Create Task"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirmation */}

      <Dialog
        open={Boolean(taskToDelete)}
        onClose={handleCancelDelete}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ pb: 1 }}>Delete task</DialogTitle>

        <DialogContent>
          <Typography sx={{ fontSize: 14 }}>
            {`Delete "${taskToDelete?.title || "this task"}"? It is removed for everyone and cannot be undone.`}
          </Typography>

          <Typography color="text.secondary" sx={{ fontSize: 12, mt: 1 }}>
            The backend only lets the assigned employee delete a task.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleCancelDelete} disabled={deletingTask}>
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDelete}
            disabled={deletingTask}
            sx={{ minWidth: 110 }}
          >
            {deletingTask ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              "Delete"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}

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

export default TeamLeaderTasks;