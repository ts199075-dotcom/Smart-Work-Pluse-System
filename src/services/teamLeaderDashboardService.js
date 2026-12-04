import { getProjects } from "./projectService";
import { getProjectTasks } from "./projectTaskService";

const getValue = (item, ...keys) => {
  for (const key of keys) {
    if (item?.[key] !== undefined && item?.[key] !== null) {
      return item[key];
    }
  }

  return null;
};

const normalizeArray = (response) => {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.data)) return response.data;

  if (Array.isArray(response?.items)) return response.items;

  return [];
};

const isCompletedTask = (task) => {
  const status = getValue(task, "status", "Status");
  const progress = Number(
    getValue(task, "percentComplete", "PercentComplete") ?? 0
  );

  return status === "Done" || progress >= 100;
};

const isOverdueTask = (task) => {
  const dueDate = getValue(task, "dueDate", "DueDate");

  if (!dueDate || isCompletedTask(task)) return false;

  const due = new Date(dueDate);
  const today = new Date();

  if (Number.isNaN(due.getTime())) return false;

  due.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return due < today;
};

const getProjectProgress = (tasks) => {
  if (!tasks.length) return 0;

  const totalProgress = tasks.reduce((total, task) => {
    const progress = Number(
      getValue(task, "percentComplete", "PercentComplete") ?? 0
    );

    return total + Math.min(100, Math.max(0, progress));
  }, 0);

  return Math.round(totalProgress / tasks.length);
};

const formatProjectStatus = (status) => {
  const statuses = {
    NotStarted: "Not Started",
    InProgress: "In Progress",
    Completed: "Completed",
  };

  return statuses[status] || status || "Unknown";
};

const formatTaskStatus = (task) => {
  if (isCompletedTask(task)) return "Completed";

  const status = getValue(task, "status", "Status");

  const statuses = {
    ToDo: "To Do",
    InProgress: "In Progress",
    Done: "Completed",
  };

  return statuses[status] || status || "Unknown";
};

export const getTeamLeaderDashboardData = async (managerId) => {
  if (!managerId) {
    throw new Error("Manager ID is not available.");
  }

  // Get projects and filter by the current Manager.
  const projectsResponse = await getProjects();
  const allProjects = normalizeArray(projectsResponse);

  const managerProjects = allProjects.filter((project) => {
    const leaderId = getValue(project, "leaderId", "LeaderId");

    return String(leaderId) === String(managerId);
  });

  // Get tasks only for the current Manager's projects.
  const projectsWithTasks = await Promise.all(
    managerProjects.map(async (project) => {
      const projectId = getValue(project, "id", "Id");

      const tasksResponse = await getProjectTasks(projectId);
      const projectTasks = normalizeArray(tasksResponse);

      return {
        id: projectId,
        name: getValue(project, "name", "Name") || "Untitled Project",
        status: getValue(project, "status", "Status"),
        startDate: getValue(project, "startDate", "StartDate"),
        deadline: getValue(
          project,
          "expectedEndDate",
          "ExpectedEndDate"
        ),
        progress: getProjectProgress(projectTasks),
        tasks: projectTasks.map((task) => ({
          id: getValue(task, "id", "Id"),
          title: getValue(task, "title", "Title") || "Untitled Task",
          projectName:
            getValue(task, "projectName", "ProjectName") ||
            getValue(project, "name", "Name") ||
            "Untitled Project",
          assignee:
            getValue(task, "assignedToName", "AssignedToName") ||
            "Unassigned",
          dueDate: getValue(task, "dueDate", "DueDate"),
          status: formatTaskStatus(task),
          isCompleted: isCompletedTask(task),
          isOverdue: isOverdueTask(task),
        })),
      };
    })
  );

  const allTasks = projectsWithTasks.flatMap((project) => project.tasks);

  const completedTasks = allTasks.filter(
    (task) => task.isCompleted
  ).length;

  const overdueTasks = allTasks.filter(
    (task) => task.isOverdue
  ).length;

  const activeProjects = projectsWithTasks.filter(
    (project) => project.status === "InProgress"
  ).length;

  return {
    overview: {
      activeProjects,
      completedTasks,
      totalTasks: allTasks.length,
      overdueTasks,
    },

    projects: projectsWithTasks.map((project) => ({
      ...project,
      status: formatProjectStatus(project.status),
    })),

    tasks: allTasks.sort((a, b) => {
      if (a.isOverdue !== b.isOverdue) {
        return a.isOverdue ? -1 : 1;
      }

      return 0;
    }),
  };
};