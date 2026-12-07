import apiRequest from "./api";

const PROJECT_ENDPOINT = "/Project";

// Get all projects
export const getProjects = async (status = null) => {
  const query = status
    ? `?status=${encodeURIComponent(status)}`
    : "";

  return apiRequest(`${PROJECT_ENDPOINT}${query}`, {
    method: "GET",
  });
};

// Get project by ID
export const getProjectById = async (id) => {
  return apiRequest(`${PROJECT_ENDPOINT}/${id}`, {
    method: "GET",
  });
};

// Create project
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

// Update project status
export const updateProjectStatus = async (id, status) => {
  return apiRequest(`${PROJECT_ENDPOINT}/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({
      status,
    }),
  });
};

// Delete project
export const deleteProject = async (id) => {
  return apiRequest(`${PROJECT_ENDPOINT}/${id}`, {
    method: "DELETE",
  });
};