import apiRequest from "./api";

const PROJECT_ENDPOINT = "/Project";

export const getProjects = async (status = null) => {
  const query = status
    ? `?status=${encodeURIComponent(status)}`
    : "";

  return apiRequest(`${PROJECT_ENDPOINT}${query}`, {
    method: "GET",
  });
};

export const getProjectById = async (id) => {
  return apiRequest(`${PROJECT_ENDPOINT}/${id}`, {
    method: "GET",
  });
};

export const createProject = async (projectData) => {
  return apiRequest(PROJECT_ENDPOINT, {
    method: "POST",
    body: JSON.stringify({
      name: projectData.name,
      leaderId: projectData.leaderId,
      startDate: projectData.startDate,
      expectedEndDate: projectData.expectedEndDate,
    }),
  });
};

// Who is working on a project - GET /api/Project/{id}/members (Manager only).
// The backend builds it from the tasks assigned on that project.
export const getProjectMembers = async (id) => {
  return apiRequest(`${PROJECT_ENDPOINT}/${id}/members`, {
    method: "GET",
  });
};

export const updateProjectStatus = async (id, status) => {
  return apiRequest(`${PROJECT_ENDPOINT}/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({
      status,
    }),
  });
};

export const deleteProject = async (id) => {
  return apiRequest(`${PROJECT_ENDPOINT}/${id}`, {
    method: "DELETE",
  });
};