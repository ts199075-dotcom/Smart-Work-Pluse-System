import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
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
  AssessmentRounded,
  DownloadRounded,
  GroupsRounded,
  LightbulbOutlined,
  PictureAsPdfRounded,
  ScheduleRounded,
  TaskAltRounded,
  TrendingUpRounded,
} from "@mui/icons-material";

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
  Math.min(100, Math.max(0, Number(getValue(task, "percentComplete", "PercentComplete")) || 0));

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

const formatProjectStatus = (status) => {
  const statuses = {
    NotStarted: "Not Started",
    InProgress: "In Progress",
    Completed: "Completed",
  };

  return statuses[status] || status || "Unknown";
};

const average = (values) => {
  if (!values.length) return 0;

  return Math.round(values.reduce((total, value) => total + value, 0) / values.length);
};

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Everything on this page is calculated from the projects the signed-in
// manager leads (GET /api/Manager/ShowMYAllProject plus
// GET /api/Manager/ShowMYProjectWithDetails/{projectId}). The backend has no
// historical or per-member report endpoint, so there is no previous-period
// comparison and no period selector.
const buildReport = (projects) => {
  const allTasks = projects.flatMap((project) =>
    (getValue(project, "projectTasks", "ProjectTasks") || []).map((task) => ({
      task,
      projectName: getValue(project, "name", "Name") || "Untitled Project",
    }))
  );

  const memberMap = new Map();

  allTasks.forEach(({ task }) => {
    const name =
      getValue(task, "assignedToName", "AssignedToName") ||
      getValue(task, "assignedName", "AssignedName") ||
      "Unassigned";

    const entry = memberMap.get(name) || {
      name,
      completed: 0,
      inProgress: 0,
      overdue: 0,
      progress: [],
    };

    entry.progress.push(getTaskProgress(task));

    if (isCompletedTask(task)) {
      entry.completed += 1;
    } else {
      entry.inProgress += 1;

      if (isOverdueTask(task)) {
        entry.overdue += 1;
      }
    }

    memberMap.set(name, entry);
  });

  const members = [...memberMap.values()]
    .map((member) => ({
      name: member.name,
      completed: member.completed,
      inProgress: member.inProgress,
      overdue: member.overdue,
      productivity: average(member.progress),
    }))
    .sort((a, b) => b.productivity - a.productivity);

  const reportProjects = projects.map((project) => {
    const tasks = getValue(project, "projectTasks", "ProjectTasks") || [];

    return {
      name: getValue(project, "name", "Name") || "Untitled Project",
      progress: average(tasks.map(getTaskProgress)),
      status: formatProjectStatus(getValue(project, "status", "Status")),
    };
  });

  const completed = members.reduce((sum, member) => sum + member.completed, 0);
  const inProgress = members.reduce((sum, member) => sum + member.inProgress, 0);
  const overdue = members.reduce((sum, member) => sum + member.overdue, 0);

  return {
    members,
    projects: reportProjects,
    statistics: {
      completed,
      inProgress,
      overdue,
      totalTasks: completed + inProgress,
      productivity: average(members.map((member) => member.productivity)),
    },
  };
};

const getProgressColor = (value) => {
  if (value >= 85) return "success";
  if (value >= 70) return "info";
  return "warning";
};

function TeamLeaderReports() {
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
        console.error("Failed to load team reports:", loadError);

        setProjects([]);
        setError(loadError.message || "Failed to load your projects.");
      } finally {
        setLoading(false);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const data = useMemo(() => buildReport(projects), [projects]);
  const statistics = data.statistics;

  const insights = useMemo(() => {
    const bestMember = [...data.members].sort(
      (a, b) => b.productivity - a.productivity
    )[0];

    const bestProject = [...data.projects].sort(
      (a, b) => b.progress - a.progress
    )[0];

    return {
      bestMember,
      bestProject,
      completedProjects: data.projects.filter(
        (project) => project.status === "Completed"
      ).length,
      projectCount: data.projects.length,
    };
  }, [data]);

  const cards = [
    {
      title: "Completed Tasks",
      value: statistics.completed,
      icon: <TaskAltRounded />,
      color: "#16A34A",
      background: "#DCFCE7",
    },
    {
      title: "In Progress",
      value: statistics.inProgress,
      icon: <AssessmentRounded />,
      color: "#2563EB",
      background: "#DBEAFE",
    },
    {
      title: "Overdue Tasks",
      value: statistics.overdue,
      icon: <ScheduleRounded />,
      color: "#DC2626",
      background: "#FEE2E2",
    },
    {
      title: "Average Task Progress",
      value: `${statistics.productivity}%`,
      icon: <TrendingUpRounded />,
      color: "#9333EA",
      background: "#F3E8FF",
    },
  ];

  const exportCSV = () => {
    const rows = [
      ["Team Leader Report"],
      ["Source", "GET /api/Manager/ShowMYAllProject and /ShowMYProjectWithDetails/{projectId}"],
      ["Generated At", new Date().toLocaleString()],
      [],
      ["Task Statistics"],
      ["Completed Tasks", statistics.completed],
      ["In Progress Tasks", statistics.inProgress],
      ["Overdue Tasks", statistics.overdue],
      ["Average Task Progress", `${statistics.productivity}%`],
      [],
      ["Project Name", "Progress", "Status"],
      ...data.projects.map((project) => [
        project.name,
        `${project.progress}%`,
        project.status,
      ]),
      [],
      ["Member Name", "Completed", "In Progress", "Overdue", "Avg Progress"],
      ...data.members.map((member) => [
        member.name,
        member.completed,
        member.inProgress,
        member.overdue,
        `${member.productivity}%`,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "team-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      window.alert("Please allow pop-ups to export the PDF report.");
      return;
    }

    const projectRows = data.projects
      .map(
        (project) => `
          <tr>
            <td>${project.name}</td>
            <td>${project.progress}%</td>
            <td>${project.status}</td>
          </tr>
        `
      )
      .join("");

    const memberRows = data.members
      .map(
        (member) => `
          <tr>
            <td>${member.name}</td>
            <td>${member.completed}</td>
            <td>${member.inProgress}</td>
            <td>${member.overdue}</td>
            <td>${member.productivity}%</td>
          </tr>
        `
      )
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Team Leader Report</title>
          <meta charset="UTF-8" />
          <style>
            body {
              font-family: Arial, sans-serif;
              color: #172B4D;
              padding: 35px;
            }
            h1 { color: #17365D; margin-bottom: 5px; }
            h2 { margin-top: 30px; color: #17365D; }
            .muted { color: #64748B; font-size: 13px; }
            .stats {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 12px;
              margin-top: 25px;
            }
            .stat {
              border: 1px solid #E2E8F0;
              padding: 15px;
              border-radius: 10px;
            }
            .stat strong {
              display: block;
              font-size: 24px;
              margin-top: 8px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 15px;
            }
            th, td {
              border: 1px solid #E2E8F0;
              padding: 11px;
              text-align: left;
              font-size: 12px;
            }
            th { background: #F1F5F9; }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <h1>Team Leader Report</h1>
          <p class="muted">Generated: ${new Date().toLocaleString()}</p>

          <div class="stats">
            <div class="stat">Completed Tasks<strong>${statistics.completed}</strong></div>
            <div class="stat">In Progress<strong>${statistics.inProgress}</strong></div>
            <div class="stat">Overdue Tasks<strong>${statistics.overdue}</strong></div>
            <div class="stat">Avg Progress<strong>${statistics.productivity}%</strong></div>
          </div>

          <h2>Project Progress</h2>
          <table>
            <thead><tr><th>Project</th><th>Progress</th><th>Status</th></tr></thead>
            <tbody>${projectRows}</tbody>
          </table>

          <h2>Team Progress</h2>
          <table>
            <thead>
              <tr>
                <th>Member</th><th>Completed</th>
                <th>In Progress</th><th>Overdue</th><th>Avg Progress</th>
              </tr>
            </thead>
            <tbody>${memberRows}</tbody>
          </table>
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    printWindow.onload = () => {
      printWindow.print();
    };
  };

  return (
    <Box>
      <Alert severity="info" sx={{ mb: 3 }}>
        Live data: this report is built from the projects you lead and their
        tasks, through GET /api/Manager/ShowMYAllProject and
        GET /api/Manager/ShowMYProjectWithDetails/&#123;projectId&#125;. The
        backend has no historical report endpoint yet, so there is no period
        filter and no previous-period comparison.
      </Alert>

      {error ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      ) : null}

      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          mb: 4,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            Team Reports
          </Typography>

          <Typography sx={{ fontSize: 14 }} color="text.secondary">
            Analyze projects, tasks and team progress.
          </Typography>
        </Box>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          <Button
            variant="outlined"
            startIcon={<DownloadRounded />}
            onClick={exportCSV}
            disabled={loading}
          >
            Export CSV
          </Button>

          <Button
            variant="contained"
            startIcon={<PictureAsPdfRounded />}
            onClick={exportPDF}
            disabled={loading}
            sx={{
              backgroundColor: "#17365D",
              "&:hover": { backgroundColor: "#102945" },
            }}
          >
            Export PDF
          </Button>
        </Stack>
      </Stack>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      ) : null}

      {!loading && projects.length === 0 ? (
        <Alert severity="info" sx={{ mb: 3 }}>
          No projects are assigned to you yet. Once an admin makes you the
          leader of a project, its tasks and your team progress appear here.
        </Alert>
      ) : null}

      {/* Overview Cards */}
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
        {cards.map((card) => (
          <Card
            key={card.title}
            elevation={0}
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 3,
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 2,
                }}
              >
                <Typography sx={{ fontSize: 13 }} color="text.secondary">
                  {card.title}
                </Typography>

                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: card.background,
                    color: card.color,
                    fontSize: 23,
                  }}
                >
                  {card.icon}
                </Box>
              </Stack>

              <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>
                {card.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Report Insights */}
      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 2 }}>
            <LightbulbOutlined color="warning" />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Report Insights
            </Typography>
          </Stack>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(3, 1fr)",
              },
              gap: 2,
            }}
          >
            <Box sx={{ p: 2, borderRadius: 2, backgroundColor: "#F8FAFC" }}>
              <Typography sx={{ fontSize: 12, mb: 1 }} color="text.secondary">
                Highest Task Progress
              </Typography>
              <Typography sx={{ fontWeight: 700 }}>
                {insights.bestMember?.name ?? "No data"}
              </Typography>
              <Typography sx={{ fontSize: 13 }} color="success.main">
                {insights.bestMember?.productivity ?? 0}% average task progress
              </Typography>
            </Box>

            <Box sx={{ p: 2, borderRadius: 2, backgroundColor: "#F8FAFC" }}>
              <Typography sx={{ fontSize: 12, mb: 1 }} color="text.secondary">
                Most Advanced Project
              </Typography>
              <Typography sx={{ fontWeight: 700 }}>
                {insights.bestProject?.name ?? "No data"}
              </Typography>
              <Typography sx={{ fontSize: 13 }} color="success.main">
                {insights.bestProject?.progress ?? 0}% completed
              </Typography>
            </Box>

            <Box sx={{ p: 2, borderRadius: 2, backgroundColor: "#F8FAFC" }}>
              <Typography sx={{ fontSize: 12, mb: 1 }} color="text.secondary">
                Projects Completed
              </Typography>
              <Typography sx={{ fontWeight: 700 }}>
                {insights.completedProjects} / {insights.projectCount}
              </Typography>
              <Typography sx={{ fontSize: 13 }} color="text.secondary">
                Across the projects you lead
              </Typography>
            </Box>
          </Box>

          {statistics.overdue > 0 && (
            <Box
              sx={{
                mt: 2,
                p: 2,
                borderRadius: 2,
                backgroundColor: "#FEF2F2",
              }}
            >
              <Typography sx={{ fontSize: 13, fontWeight: 600 }} color="error.main">
                Attention: {statistics.overdue} overdue{" "}
                {statistics.overdue === 1 ? "task needs" : "tasks need"}{" "}
                follow-up.
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Task Distribution */}
      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
            Task Distribution
          </Typography>

          <Typography sx={{ fontSize: 13, mb: 3 }} color="text.secondary">
            Breakdown of the current tasks in your projects.
          </Typography>

          {[
            {
              label: "Completed",
              value: statistics.completed,
              color: "#16A34A",
            },
            {
              label: "In Progress",
              value: statistics.inProgress,
              color: "#2563EB",
            },
            {
              label: "Overdue",
              value: statistics.overdue,
              color: "#DC2626",
            },
          ].map((item) => (
            <Box key={item.label} sx={{ mb: 2.5 }}>
              <Stack
                direction="row"
                sx={{ justifyContent: "space-between", mb: 1 }}
              >
                <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                  {item.label}
                </Typography>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                  {plural(item.value, "task")}
                </Typography>
              </Stack>

              <Box
                sx={{
                  height: 14,
                  backgroundColor: "#E2E8F0",
                  borderRadius: 5,
                  overflow: "hidden",
                }}
              >
                <Box
                  sx={{
                    height: "100%",
                    width: `${
                      statistics.totalTasks
                        ? (item.value / statistics.totalTasks) * 100
                        : 0
                    }%`,
                    backgroundColor: item.color,
                    borderRadius: 5,
                    transition: "width 0.4s ease",
                  }}
                />
              </Box>
            </Box>
          ))}
        </CardContent>
      </Card>

      {/* Project Progress */}
      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
            Project Progress
          </Typography>

          <Typography sx={{ fontSize: 13, mb: 3 }} color="text.secondary">
            Current progress across the projects you lead.
          </Typography>

          <Stack spacing={3}>
            {data.projects.map((project) => (
              <Box key={project.name}>
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 1,
                    gap: 1,
                  }}
                >
                  <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                    {project.name}
                  </Typography>

                  <Chip
                    label={project.status}
                    size="small"
                    color={project.status === "Completed" ? "success" : "info"}
                  />
                </Stack>

                <Stack
                  direction="row"
                  sx={{ justifyContent: "space-between", mb: 1 }}
                >
                  <Typography sx={{ fontSize: 12 }} color="text.secondary">
                    Progress
                  </Typography>
                  <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                    {project.progress}%
                  </Typography>
                </Stack>

                <LinearProgress
                  variant="determinate"
                  value={project.progress}
                  color={project.progress === 100 ? "success" : "primary"}
                  sx={{
                    height: 9,
                    borderRadius: 5,
                    backgroundColor: "#E2E8F0",
                  }}
                />
              </Box>
            ))}
          </Stack>
        </CardContent>
      </Card>

      {/* Team Progress */}
      <Card
        elevation={0}
        sx={{
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 3,
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
            <GroupsRounded color="primary" />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Team Progress
            </Typography>
          </Stack>

          <Typography sx={{ fontSize: 13, mb: 3 }} color="text.secondary">
            Average task progress per member, from the tasks in your projects.
          </Typography>

          <Stack spacing={2.5}>
            {data.members.map((member) => (
              <Box key={member.name}>
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 1,
                  }}
                >
                  <Box>
                    <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                      {member.name}
                    </Typography>
                    <Typography sx={{ fontSize: 12 }} color="text.secondary">
                      {member.completed} completed · {member.inProgress} in
                      progress · {member.overdue} overdue
                    </Typography>
                  </Box>

                  <Typography sx={{ fontSize: 14, fontWeight: 700 }}>
                    {member.productivity}%
                  </Typography>
                </Stack>

                <LinearProgress
                  variant="determinate"
                  value={member.productivity}
                  color={getProgressColor(member.productivity)}
                  sx={{
                    height: 9,
                    borderRadius: 5,
                    backgroundColor: "#E2E8F0",
                  }}
                />
              </Box>
            ))}
          </Stack>

          <Divider sx={{ my: 3 }} />

          <Typography sx={{ fontSize: 12 }} color="text.secondary">
            {data.members.length} team members · {data.projects.length} projects
            · {plural(statistics.totalTasks, "task")}
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}

export default TeamLeaderReports;
