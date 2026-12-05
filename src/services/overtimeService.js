import apiRequest from "./api";

const OVERTIME_ENDPOINT = "/OvertimeSession";
const PROJECT_ENDPOINT = "/Project";

// Get all projects
export const getProjects = async () => {
  return apiRequest(PROJECT_ENDPOINT, {
    method: "GET",
  });
};

// Get current member's overtime sessions
export const getMyOvertimeSessions = async () => {
  return apiRequest(`${OVERTIME_ENDPOINT}/my-sessions`, {
    method: "GET",
  });
};

// Get current member's overtime summary
export const getMyOvertimeSummary = async () => {
  return apiRequest(`${OVERTIME_ENDPOINT}/my-sessions/summary`, {
    method: "GET",
  });
};

// Create a new overtime session
export const createOvertimeSession = async (data) => {
  return apiRequest(OVERTIME_ENDPOINT, {
    method: "POST",
    body: JSON.stringify(data),
  });
};
// Admin, Manager and HR can approve or reject a session by id
// (OvertimeSessionController.cs:129 and :158). There is still no endpoint that
// lists other employees' sessions, so these two are only usable once the
// caller holds a real session id.
export const approveOvertimeSession = (id) => {
  return apiRequest(`${OVERTIME_ENDPOINT}/${id}/approve`, {
    method: "PUT",
  });
};

export const rejectOvertimeSession = (id) => {
  return apiRequest(`${OVERTIME_ENDPOINT}/${id}/reject`, {
    method: "PUT",
  });
};
