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

export const updateTaskProgress = async (id, data) => {
  return apiRequest(`${TASK_ENDPOINT}/${id}/progress`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
};