import apiRequest from "./api";

const PROJECT_ENDPOINT = "/Project";

export const getProjects = async () => {
  return apiRequest(PROJECT_ENDPOINT, {
    method: "GET",
  });
};

export const getProjectById = async (id) => {
  return apiRequest(`${PROJECT_ENDPOINT}/${id}`, {
    method: "GET",
  });
};