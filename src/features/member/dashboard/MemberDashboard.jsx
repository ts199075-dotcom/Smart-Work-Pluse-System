import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Typography,
  Paper,
  Chip,
  LinearProgress,
  Stack,
  Avatar,
  Divider,
  Alert,
  Button,
  CircularProgress,
} from "@mui/material";

import {
  FolderRounded,
  AssignmentRounded,
  WarningAmberRounded,
  CheckCircleRounded,
  AccessTimeRounded,
  EventAvailableRounded,
} from "@mui/icons-material";

import {
  getMyProfile,
} from "../../../services/profileService";

import {
  getMyAttendance,
} from "../../../services/attendanceService";

import {
  getProjects,
} from "../../../services/projectService";

import {
  getMyTasks,
  getProjectTasks,
} from "../../../services/projectTaskService";

import StatCard from "../../../components/common/StatCard";
import { formatDate } from "../../../utils/formatters";

const attendanceStatus = {
  1: "Present",
  2: "Absent",
  3: "Late",
  4: "Very Late",
  5: "On Leave",
  6: "Unpaid Absence",
};

const statusColors = {
  "In Progress": {
    bg: "#DBEAFE",
    color: "#1D4ED8",
  },
  Completed: {
    bg: "#DCFCE7",
    color: "#15803D",
  },
  "To Do": {
    bg: "#F1F5F9",
    color: "#475569",
  },
};

const getValue = (object, ...keys) => {
  for (const key of keys) {
    if (object?.[key] !== undefined && object?.[key] !== null) {
      return object[key];
    }
  }

  return null;
};

const getArray = (response) => {
  if (Array.isArray(response)) return response;

  const data = getValue(response, "data", "Data");

  return Array.isArray(data) ? data : [];
};

const normalizeTaskStatus = (status) => {
  const normalized = String(status || "")
    .replace(/[\s_-]/g, "")
    .toLowerCase();

  if (["done", "completed", "complete"].includes(normalized)) {
    return "Completed";
  }

  if (["inprogress", "progress"].includes(normalized)) {
    return "In Progress";
  }

  return "To Do";
};

const getTaskProgress = (task) => {
  const value = Number(
    getValue(task, "percentComplete", "PercentComplete")
  );

  if (Number.isNaN(value)) return 0;

  return Math.min(100, Math.max(0, value));
};

const isTaskCompleted = (task) => {
  return (
    getTaskProgress(task) >= 100 ||
    normalizeTaskStatus(getValue(task, "status", "Status")) === "Completed"
  );
};

const getTaskDueDate = (task) => {
  return getValue(task, "dueDate", "DueDate", "deadline", "Deadline");
};

const parseDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const isOverdue = (task) => {
  if (isTaskCompleted(task)) return false;

  const deadline = parseDate(getTaskDueDate(task));

  if (!deadline) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  deadline.setHours(0, 0, 0, 0);

  return deadline < today;
};

const formatHours = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}h ${minutes}m`;
};

const getWorkingMinutes = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;

  const start = new Date(checkIn);
  const end = new Date(checkOut);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    return 0;
  }

  return Math.floor((end - start) / 60000);
};

const normalizeAttendanceRecord = (record) => {
  const rawStatus = getValue(record, "statusRecord", "StatusRecord");

  return {
    id: getValue(record, "id", "Id"),
    date: getValue(record, "date", "Date"),
    checkInTime: getValue(record, "checkInTime", "CheckInTime"),
    checkOutTime: getValue(record, "checkOutTime", "CheckOutTime"),
    status:
      attendanceStatus[rawStatus] ||
      (typeof rawStatus === "string" ? rawStatus : "Recorded"),
  };
};

const getProjectId = (project) => {
  return getValue(project, "id", "Id");
};

const getProjectStatus = (project) => {
  return String(getValue(project, "status", "Status") || "")
    .replace(/[\s_-]/g, "")
    .toLowerCase();
};

const isActiveProject = (project) => {
  const status = getProjectStatus(project);

  return !["completed", "cancelled", "canceled"].includes(status);
};

function StatusChip({ status }) {
  const normalizedStatus = normalizeTaskStatus(status);
  const style = statusColors[normalizedStatus] || statusColors["To Do"];

  return (
    <Chip
      label={normalizedStatus}
      size="small"
      sx={{
        width: "fit-content",
        fontSize: 10,
        fontWeight: 600,
        bgcolor: style.bg,
        color: style.color,
      }}
    />
  );
}

function SectionHeader({ title }) {
  return (
    <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
      {title}
    </Typography>
  );
}

function MemberDashboard() {
  const [profile, setProfile] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [projectProgress, setProjectProgress] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchDashboardData = async () => {
      try {
        setError("");

        const [
          profileResponse,
          attendanceResponse,
          projectsResponse,
          tasksResponse,
        ] = await Promise.all([
          getMyProfile(),
          getMyAttendance(),
          getProjects(),
          getMyTasks(),
        ]);

        if (ignore) return;

        const profileData =
          getValue(profileResponse, "data", "Data") || profileResponse;

        const attendanceRecords = getArray(
          getValue(attendanceResponse, "data", "Data") ||
            attendanceResponse
        );

        const projectRecords = getArray(projectsResponse);
        const taskRecords = getArray(tasksResponse);

        setProfile(profileData);
        setAttendance(attendanceRecords.map(normalizeAttendanceRecord));
        setProjects(projectRecords);
        setTasks(taskRecords);

        // الموظف مرتبط بالمشروع من خلال الـ Tasks المسندة إليه.
        const memberProjectIds = [
          ...new Set(
            taskRecords
              .map((task) => getValue(task, "projectId", "ProjectId"))
              .filter((id) => id !== null)
          ),
        ];

        const memberProjectRecords = projectRecords.filter((project) =>
          memberProjectIds.includes(getProjectId(project))
        );

        // نحسب تقدم المشروع من كل الـ Tasks الخاصة بالمشروع.
        const progressResults = await Promise.allSettled(
          memberProjectRecords.map(async (project) => {
            const projectId = getProjectId(project);
            const response = await getProjectTasks(projectId);

            return {
              projectId,
              projectTasks: getArray(response),
            };
          })
        );

        if (ignore) return;

        const progressMap = {};

        progressResults.forEach((result) => {
          if (result.status !== "fulfilled") return;

          const { projectId, projectTasks } = result.value;
          const totalTasks = projectTasks.length;
          const completedCount = projectTasks.filter(isTaskCompleted).length;

          progressMap[projectId] =
            totalTasks > 0
              ? Math.round((completedCount / totalTasks) * 100)
              : 0;
        });

        setProjectProgress(progressMap);
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load dashboard data.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      ignore = true;
    };
  }, []);

  const today = new Date();

  const currentMonth = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}`;

  const memberName =
    getValue(profile, "fullName", "FullName", "name", "Name") || "Member";

  const memberPosition =
    getValue(
      profile,
      "department",
      "Department",
      "position",
      "Position"
    ) || "Team Member";

  const monthlyAttendance = useMemo(() => {
    return attendance.filter((record) => {
      if (!record.date) return false;

      const datePart = String(record.date).split("T")[0];
      return datePart.startsWith(currentMonth);
    });
  }, [attendance, currentMonth]);

  const attendanceSummary = useMemo(() => {
    const present = monthlyAttendance.filter(
      (record) => record.status === "Present"
    ).length;

    const late = monthlyAttendance.filter(
      (record) =>
        record.status === "Late" || record.status === "Very Late"
    ).length;

    const absent = monthlyAttendance.filter(
      (record) =>
        record.status === "Absent" || record.status === "Unpaid Absence"
    ).length;

    const totalMinutes = monthlyAttendance.reduce(
      (total, record) =>
        total +
        getWorkingMinutes(record.checkInTime, record.checkOutTime),
      0
    );

    return {
      present,
      late,
      absent,
      totalMinutes,
    };
  }, [monthlyAttendance]);

  const memberProjectIds = [
    ...new Set(
      tasks
        .map((task) => getValue(task, "projectId", "ProjectId"))
        .filter((id) => id !== null)
    ),
  ];

  const memberProjects = projects.filter((project) =>
    memberProjectIds.includes(getProjectId(project))
  );

  const openTasks = tasks.filter((task) => !isTaskCompleted(task));
  const completedTasks = tasks.filter(isTaskCompleted);
  const overdueTasks = tasks.filter(isOverdue);

  const activeProjects = memberProjects.filter(isActiveProject);

  const greeting =
    today.getHours() < 12
      ? "Good morning"
      : today.getHours() < 17
        ? "Good afternoon"
        : "Good evening";

  const formattedDate = today.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "50vh" }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => window.location.reload()}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Welcome Section */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", md: "center" },
          flexWrap: "wrap",
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h3" sx={{ mb: 0.5, fontWeight: 700 }}>
            {greeting}, {memberName.split(" ")[0]}
          </Typography>

          <Typography color="text.secondary" sx={{ fontSize: 13 }}>
            {formattedDate}
          </Typography>
        </Box>

        <Chip
          label={memberPosition}
          color="primary"
          variant="outlined"
          size="small"
        />
      </Box>

      {/* Attendance Overview */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "14px",
          mb: 3,
        }}
      >
        <Stack direction="row" sx={{ alignItems: "center", mb: 1.5 }} spacing={2}>
          <Avatar
            variant="rounded"
            sx={{
              bgcolor: "#DBEAFE",
              color: "#2563EB",
              borderRadius: 1.5,
            }}
          >
            <EventAvailableRounded />
          </Avatar>

          <Box>
            <Typography sx={{ fontWeight: 700 }}>
              Attendance Overview
            </Typography>

            <Typography sx={{ fontSize: 12 }} color="text.secondary">
              Your recorded attendance information
            </Typography>
          </Box>
        </Stack>

        <Divider sx={{ mb: 2 }} />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              md: "repeat(4, minmax(0, 1fr))",
            },
            gap: 2,
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 12 }} color="text.secondary">
              Present Days
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700 }} color="success.main">
              {attendanceSummary.present}
            </Typography>
          </Box>

          <Box>
            <Typography sx={{ fontSize: 12 }} color="text.secondary">
              Late Days
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700 }} color="warning.main">
              {attendanceSummary.late}
            </Typography>
          </Box>

          <Box>
            <Typography sx={{ fontSize: 12 }} color="text.secondary">
              Absent Days
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700 }} color="error.main">
              {attendanceSummary.absent}
            </Typography>
          </Box>

          <Box>
            <Typography sx={{ fontSize: 12 }} color="text.secondary">
              Total Working Hours
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {formatHours(attendanceSummary.totalMinutes)}
            </Typography>
          </Box>
        </Box>

        {monthlyAttendance.length === 0 && (
          <Typography sx={{ fontSize: 12, mt: 2 }} color="text.secondary">
            No attendance records available for this month.
          </Typography>
        )}
      </Paper>

      {/* Statistics Cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <StatCard
          title="Active Projects"
          value={activeProjects.length}
          description="Currently assigned"
          icon={<FolderRounded />}
          color="#2563EB"
          bg="#DBEAFE"
          iconPosition="start"
          hover={false}
        />

        <StatCard
          title="Open Tasks"
          value={openTasks.length}
          description="Tasks to complete"
          icon={<AssignmentRounded />}
          color="#D97706"
          bg="#FEF3C7"
          iconPosition="start"
          hover={false}
        />

        <StatCard
          title="Completed Tasks"
          value={completedTasks.length}
          description="Successfully completed"
          icon={<CheckCircleRounded />}
          color="#16A34A"
          bg="#DCFCE7"
          iconPosition="start"
          hover={false}
        />

        <StatCard
          title="Overdue Tasks"
          value={overdueTasks.length}
          description="Need your attention"
          icon={<WarningAmberRounded />}
          color="#DC2626"
          bg="#FEE2E2"
          iconPosition="start"
          hover={false}
        />
      </Box>

      {/* Tasks and Projects */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(0, 1.7fr) minmax(280px, 1fr)",
          },
          gap: 2,
          alignItems: "stretch",
        }}
      >
        {/* My Tasks */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            minWidth: 0,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: "14px",
          }}
        >
          <SectionHeader title="My Tasks" />

          <Box sx={{ width: "100%", overflowX: "auto" }}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns:
                  "minmax(180px, 2fr) minmax(130px, 1.5fr) minmax(75px, 0.8fr) minmax(100px, 1fr)",
                minWidth: 550,
              }}
            >
              {["TASK", "PROJECT", "DUE", "STATUS"].map((heading) => (
                <Box
                  key={heading}
                  sx={{
                    py: 1.5,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Typography sx={{ fontSize: 10, fontWeight: 700 }}
                    color="text.secondary"
                  >
                    {heading}
                  </Typography>
                </Box>
              ))}

              {tasks.length === 0 ? (
                <Box
                  sx={{
                    gridColumn: "1 / -1",
                    py: 5,
                    textAlign: "center",
                  }}
                >
                  <Typography sx={{ fontSize: 13 }} color="text.secondary">
                    No tasks have been assigned to you yet.
                  </Typography>
                </Box>
              ) : (
                tasks.slice(0, 5).map((task) => {
                  const taskId = getValue(task, "id", "Id");
                  const title = getValue(task, "title", "Title");
                  const projectName = getValue(
                    task,
                    "projectName",
                    "ProjectName"
                  );
                  const dueDate = getTaskDueDate(task);
                  const status = getValue(task, "status", "Status");

                  return (
                    <Box key={taskId} sx={{ display: "contents" }}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          py: 1.7,
                          pr: 1,
                          borderBottom: "1px solid",
                          borderColor: "divider",
                        }}
                      >
                        <Typography sx={{ fontSize: 12, fontWeight: 600 }}>
                          {title}
                        </Typography>
                      </Box>

                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          py: 1.7,
                          pr: 1,
                          borderBottom: "1px solid",
                          borderColor: "divider",
                        }}
                      >
                        <Typography sx={{ fontSize: 11 }} color="text.secondary">
                          {projectName || "—"}
                        </Typography>
                      </Box>

                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          py: 1.7,
                          borderBottom: "1px solid",
                          borderColor: "divider",
                        }}
                      >
                        <Typography sx={{ fontSize: 11 }} color="text.secondary">
                          {dueDate
                            ? formatDate(dueDate, "No deadline")
                            : "No deadline"}
                        </Typography>
                      </Box>

                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          py: 1.7,
                          borderBottom: "1px solid",
                          borderColor: "divider",
                        }}
                      >
                        <StatusChip status={status} />
                      </Box>
                    </Box>
                  );
                })
              )}
            </Box>
          </Box>

          {tasks.length > 5 && (
            <Typography sx={{ fontSize: 11, textAlign: "center", mt: 2 }}
              color="text.secondary"
            >
              Showing 5 of {tasks.length} assigned tasks.
            </Typography>
          )}
        </Paper>

        {/* Project Progress */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            minWidth: 0,
            border: "1px solid",
            borderColor: "divider",
            borderRadius: "14px",
          }}
        >
          <SectionHeader title="My Projects" />

          {memberProjects.length === 0 ? (
            <Typography sx={{ fontSize: 13 }} color="text.secondary">
              You are not assigned to any projects yet.
            </Typography>
          ) : (
            <Stack spacing={3}>
              {memberProjects.map((project) => {
                const projectId = getProjectId(project);
                const projectName = getValue(project, "name", "Name");
                const progress = projectProgress[projectId] ?? 0;

                return (
                  <Box key={projectId}>
                    <Stack
                      direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}
                      spacing={1}
                    >
                      <Typography
                        sx={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          fontSize: 12,
                          fontWeight: 600
                        }}
                      >
                        {projectName}
                      </Typography>

                      <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                        {progress}%
                      </Typography>
                    </Stack>

                    <LinearProgress
                      variant="determinate"
                      value={progress}
                      sx={{
                        height: 7,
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

          <Divider sx={{ my: 2.5 }} />

          {/* Working Hours */}
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
            <Avatar
              variant="rounded"
              sx={{
                bgcolor: "#FEF3C7",
                color: "#D97706",
                borderRadius: 1.5,
              }}
            >
              <AccessTimeRounded />
            </Avatar>

            <Box>
              <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                Total Working Hours
              </Typography>

              <Typography sx={{ fontSize: 13 }} color="text.secondary">
                {formatHours(attendanceSummary.totalMinutes)} recorded
              </Typography>
            </Box>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}

export default MemberDashboard;