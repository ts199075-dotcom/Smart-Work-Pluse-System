import apiRequest from "./api";

const TASK_ENDPOINT = "/ProjectTask";

export const getMyTasks = async () => {
  return apiRequest(`${TASK_ENDPOINT}/my-tasks`, {
    method: "GET",
  });
};

export const getProjectTasks = async (projectId) => {
  return apiRequest(`${TASK_ENDPOINT}/project/${projectId}`, {
    method: "GET",
  });
};

export const createProjectTask = async (taskData) => {
  return apiRequest(TASK_ENDPOINT, {
    method: "POST",
    body: JSON.stringify({
      projectId: Number(taskData.projectId),
      title: taskData.title,
      assignedToId: taskData.assignedToId,
      dueDate: taskData.dueDate || null,
    }),
  });
};

export const updateTaskProgress = async (id, data) => {
  return apiRequest(`${TASK_ENDPOINT}/${id}/progress`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
};

// The backend only lets the employee the task is assigned to delete it
// (ProjectTaskController.Delete -> ProjectTaskService.DeleteProjectTaskAsync).
export const deleteProjectTask = async (id) => {
  return apiRequest(`${TASK_ENDPOINT}/${id}`, {
    method: "DELETE",
  });
};
