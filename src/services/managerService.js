import apiRequest from "./api";

// Endpoints a signed-in Manager (Team Leader) can call. The backend scopes the
// list and the details to the projects whose LeaderId is the caller.
const MANAGER_ENDPOINT = "/Manager";

const buildQueryString = (params) => {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    const text = String(value).trim();

    if (text === "") return;

    search.append(key, text);
  });

  const query = search.toString();

  return query ? `?${query}` : "";
};

export const getMyProjects = async ({
  projectName,
  projectManagerName,
  status,
} = {}) => {
  const query = buildQueryString({
    ProjectName: projectName,
    ProjectManagerName: projectManagerName,
    Status: status,
  });

  return apiRequest(`${MANAGER_ENDPOINT}/ShowMYAllProject${query}`, {
    method: "GET",
  });
};

// Returns null when the project does not exist or is not led by this manager.
export const getMyProjectDetails = async (projectId) => {
  return apiRequest(
    `${MANAGER_ENDPOINT}/ShowMYProjectWithDetails/${projectId}`,
    { method: "GET" }
  );
};

// The list endpoint does not include tasks, so every project is read again
// through the details endpoint and its projectTasks are merged in.
export const getMyProjectsWithTasks = async (filters = {}) => {
  const response = await getMyProjects(filters);
  const projects = Array.isArray(response) ? response : [];

  const details = await Promise.allSettled(
    projects.map((project) => getMyProjectDetails(project.id ?? project.Id))
  );

  return projects.map((project, index) => {
    const result = details[index];
    const tasks =
      result.status === "fulfilled"
        ? result.value?.projectTasks ?? result.value?.ProjectTasks
        : null;

    return { ...project, projectTasks: Array.isArray(tasks) ? tasks : [] };
  });
};
