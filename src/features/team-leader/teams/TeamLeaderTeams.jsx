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
  Stack,
  Typography,
} from "@mui/material";

import {
  AssignmentRounded,
  CardMembershipRounded,
  GroupsRounded,
  ScheduleOutlined,
  TaskAltRounded,
} from "@mui/icons-material";

import PageHeader from "../../../components/common/PageHeader";
import SectionCard from "../../../components/common/SectionCard";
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

          <SectionCard
            title="Team attendance cards"
            subtitle="The cards each person on your team collected from attendance."
            icon={<CardMembershipRounded />}
            sx={{ mb: 3 }}
          >
            <Box
              sx={{
                border: "1px dashed",
                borderColor: "divider",
                borderRadius: "10px",
                p: 2.5,
                textAlign: "center",
              }}
            >
              <Typography sx={{ fontSize: 13, fontWeight: 600, mb: 0.5 }}>
                Your team's cards are not available yet
              </Typography>

              <Typography
                sx={{ fontSize: 13, maxWidth: 560, mx: "auto" }}
                color="text.secondary"
              >
                A card belongs to the employee it was issued to, and the backend
                only returns the cards of the signed-in user
                (GET /api/Card/GetAllCards). There is no route a team leader can
                call for a team member's cards, so they cannot be listed here
                yet. The members themselves are the ones with tasks on your
                projects, listed below.
              </Typography>
            </Box>
          </SectionCard>

          <Stack spacing={2.5} sx={{ mb: 4 }}>
            {team.map((member) => (
              <Card
                key={member.name}
                elevation={0}
                sx={{
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: "14px",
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

                        <Typography sx={{ fontSize: 13 }} color="text.secondary">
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
                    sx={{ height: 8, borderRadius: 999, mb: 2 }}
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

                          <Typography sx={{ fontSize: 12.5 }} color="text.secondary">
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
                              sx={{ height: 22, fontSize: 11.5 }}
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
                            sx={{ height: 22, fontSize: 11.5, fontWeight: 600 }}
                          />

                          <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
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

        </>
      ) : null}
    </Box>
  );
}

export default TeamLeaderTeams;
