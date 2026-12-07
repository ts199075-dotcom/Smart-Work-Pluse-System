import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  AssignmentRounded,
  CheckCircleRounded,
  GroupsRounded,
  ScheduleOutlined,
  TaskAltRounded,
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";
import StatCard from "../../../components/common/StatCard";
import { getMyProjectsWithTasks } from "../../../services/managerService";

const getValue = (item, ...keys) => {
  for (const key of keys) {
    if (item?.[key] !== undefined && item?.[key] !== null) {
      return item[key];
    }
  }

  return null;
};

const getTaskProgress = (task) =>
  Math.min(
    100,
    Math.max(0, Number(getValue(task, "percentComplete", "PercentComplete")) || 0)
  );

const isCompletedTask = (task) => {
  const status = getValue(task, "status", "Status");

  return status === "Done" || status === "Completed" || getTaskProgress(task) >= 100;
};

const isOverdueTask = (task) => {
  const dueDate = getValue(task, "dueDate", "DueDate");

  if (!dueDate || isCompletedTask(task)) return false;

  const due = new Date(dueDate);

  if (Number.isNaN(due.getTime())) return false;

  const today = new Date();

  due.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return due < today;
};

const formatStatus = (task) => {
  if (isCompletedTask(task)) return "Completed";

  const status = getValue(task, "status", "Status");

  const labels = {
    ToDo: "To Do",
    InProgress: "In Progress",
    Done: "Completed",
  };

  return labels[status] || status || "Unknown";
};

const formatDate = (value) => {
  if (!value) return "No due date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "No due date";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const initials = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

const average = (values) => {
  if (!values.length) return 0;

  return Math.round(values.reduce((total, value) => total + value, 0) / values.length);
};

// The manager has no endpoint that returns a team roster, so the roster is
// derived from the projects this manager leads: every task assignee is a team
// member, with their own tasks and progress.
const buildTeam = (projects) => {
  const memberMap = new Map();

  projects.forEach((project) => {
    const projectName = getValue(project, "name", "Name") || "Untitled Project";
    const tasks = getValue(project, "projectTasks", "ProjectTasks") || [];

    tasks.forEach((task) => {
      const name =
        getValue(task, "assignedToName", "AssignedToName") ||
        getValue(task, "assignedName", "AssignedName") ||
        "Unassigned";

      const entry = memberMap.get(name) || {
        name,
        tasks: [],
      };

      entry.tasks.push({
        id: getValue(task, "id", "Id"),
        title: getValue(task, "title", "Title") || "Untitled Task",
        projectName,
        status: formatStatus(task),
        progress: getTaskProgress(task),
        dueDate: getValue(task, "dueDate", "DueDate"),
        isCompleted: isCompletedTask(task),
        isOverdue: isOverdueTask(task),
      });

      memberMap.set(name, entry);
    });
  });

  return [...memberMap.values()]
    .map((member) => ({
      ...member,
      taskCount: member.tasks.length,
      completed: member.tasks.filter((task) => task.isCompleted).length,
      overdue: member.tasks.filter((task) => task.isOverdue).length,
      progress: average(member.tasks.map((task) => task.progress)),
    }))
    .sort((a, b) => b.taskCount - a.taskCount);
};

function TeamLeaderTeams() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const response = await getMyProjectsWithTasks();

        setProjects(Array.isArray(response) ? response : []);
        setError("");
      } catch (loadError) {
        console.error("Failed to load the team:", loadError);

        setProjects([]);
        setError(loadError.message || "Failed to load your projects.");
      } finally {
        setLoading(false);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const team = useMemo(() => buildTeam(projects), [projects]);

  const totals = useMemo(() => {
    const tasks = team.flatMap((member) => member.tasks);

    return {
      members: team.length,
      tasks: tasks.length,
      completed: tasks.filter((task) => task.isCompleted).length,
      overdue: tasks.filter((task) => task.isOverdue).length,
    };
  }, [team]);

  return (
    <Box sx={{ pb: 4 }}>
      <PageHeader
        title="My Team"
        subtitle="The people on the projects you lead, with their tasks and progress"
      />

      <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }}>
        The roster is built from the projects you lead: every task assignee is
        listed with their tasks and progress, through
        GET /api/Manager/ShowMYAllProject and
        GET /api/Manager/ShowMYProjectWithDetails/&#123;projectId&#125;. There is
        no manager endpoint that returns team attendance yet, so the attendance
        section below stays empty until GET
        /api/Manager/ShowMYTeamAttendance?date=&#123;yyyy-mm-dd&#125; exists.
      </Alert>

      {error ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      ) : null}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      ) : null}

      {!loading ? (
        <>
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
              title="Team Members"
              value={totals.members}
              subtitle="People with tasks in your projects"
              icon={<GroupsRounded />}
              color="#2563EB"
              bgColor="#EFF6FF"
            />
            <StatCard
              title="Tasks"
              value={totals.tasks}
              subtitle="Across your projects"
              icon={<AssignmentRounded />}
              color="#7C3AED"
              bgColor="#F5F3FF"
            />
            <StatCard
              title="Completed"
              value={totals.completed}
              subtitle="Tasks finished"
              icon={<TaskAltRounded />}
              color="#16A34A"
              bgColor="#F0FDF4"
            />
            <StatCard
              title="Overdue"
              value={totals.overdue}
              subtitle="Past their due date"
              icon={<ScheduleOutlined />}
              color="#DC2626"
              bgColor="#FEF2F2"
            />
          </Box>

          {team.length === 0 ? (
            <Alert severity="info" sx={{ mb: 3 }}>
              No tasks are assigned in the projects you lead yet, so there is no
              roster to show. Assign a task to a team member and they appear
              here.
            </Alert>
          ) : null}

          <Stack spacing={2.5} sx={{ mb: 4 }}>
            {team.map((member) => (
              <Card
                key={member.name}
                elevation={0}
                sx={{
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 3,
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={2}
                    sx={{
                      alignItems: { xs: "flex-start", sm: "center" },
                      justifyContent: "space-between",
                      mb: 2,
                    }}
                  >
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                      <Avatar
                        sx={{
                          bgcolor: "#EFF6FF",
                          color: "#2563EB",
                          fontWeight: 700,
                          width: 44,
                          height: 44,
                        }}
                      >
                        {initials(member.name)}
                      </Avatar>

                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontSize: 15, fontWeight: 800 }} color="#17365D">
                          {member.name}
                        </Typography>

                        <Typography sx={{ fontSize: 12 }} color="text.secondary">
                          {member.taskCount} task
                          {member.taskCount === 1 ? "" : "s"} · {member.completed}{" "}
                          completed · {member.overdue} overdue
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <Chip
                        label={`${member.progress}% progress`}
                        size="small"
                        color={
                          member.progress === 100
                            ? "success"
                            : member.progress >= 50
                              ? "info"
                              : "warning"
                        }
                        sx={{ fontWeight: 600 }}
                      />
                    </Stack>
                  </Stack>

                  <LinearProgress
                    variant="determinate"
                    value={member.progress}
                    color={member.progress === 100 ? "success" : "primary"}
                    sx={{ height: 8, borderRadius: 5, mb: 2 }}
                  />

                  <Divider sx={{ mb: 1.5 }} />

                  <Stack spacing={1}>
                    {member.tasks.map((task, index) => (
                      <Stack
                        key={`${member.name}-${task.projectName}-${task.title}-${index}`}
                        direction={{ xs: "column", sm: "row" }}
                        spacing={1}
                        sx={{
                          alignItems: { xs: "flex-start", sm: "center" },
                          justifyContent: "space-between",
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                            {task.title}
                          </Typography>

                          <Typography sx={{ fontSize: 11.5 }} color="text.secondary">
                            {task.projectName} · due {formatDate(task.dueDate)}
                          </Typography>
                        </Box>

                        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                          {task.isOverdue ? (
                            <Chip
                              label="Overdue"
                              size="small"
                              color="error"
                              variant="outlined"
                              sx={{ height: 22, fontSize: 10.5 }}
                            />
                          ) : null}

                          <Chip
                            label={task.status}
                            size="small"
                            color={
                              task.isCompleted
                                ? "success"
                                : task.status === "In Progress"
                                  ? "info"
                                  : "default"
                            }
                            sx={{ height: 22, fontSize: 10.5, fontWeight: 600 }}
                          />

                          <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                            {task.progress}%
                          </Typography>
                        </Stack>
                      </Stack>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>

          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 3,
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
              <CheckCircleRounded color="disabled" />
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Team attendance
              </Typography>
            </Stack>

            <Typography sx={{ fontSize: 13, mb: 2 }} color="text.secondary">
              Who is present and who is absent among your team members.
            </Typography>

            <Box
              sx={{
                p: 4,
                borderRadius: 2,
                border: "1px dashed",
                borderColor: "divider",
                textAlign: "center",
              }}
            >
              <ScheduleOutlined sx={{ fontSize: 36, color: "text.disabled" }} />

              <Typography sx={{ mt: 1 , fontSize: 14, fontWeight: 700}}>
                No attendance to show yet
              </Typography>

              <Typography color="text.secondary" sx={{ mt: 0.5 , fontSize: 12.5}}>
                The backend has no manager endpoint for team attendance. This
                table will show each member&apos;s check-in, check-out and status
                once GET /api/Manager/ShowMYTeamAttendance?date=&#123;yyyy-mm-dd&#125;
                exists.
              </Typography>
            </Box>
          </Paper>
        </>
      ) : null}
    </Box>
  );
}

export default TeamLeaderTeams;
