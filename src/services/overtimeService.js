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

// One session of the signed-in employee - GET /api/OvertimeSession/{id}
export const getOvertimeSessionById = (id) => {
  return apiRequest(`${OVERTIME_ENDPOINT}/${id}`, {
    method: "GET",
  });
};

// Stops the signed-in employee's running session - PUT /api/OvertimeSession/{id}/stop
export const stopOvertimeSession = (id) => {
  return apiRequest(`${OVERTIME_ENDPOINT}/${id}/stop`, {
    method: "PUT",
  });
};

// Every session in the company - Admin and HR only.
export const getAllOvertimeSessions = () => {
  return apiRequest(OVERTIME_ENDPOINT, {
    method: "GET",
  });
};

// One employee's sessions - Admin and HR only.
export const getOvertimeSessionsByEmployee = (employeeId) => {
  return apiRequest(`${OVERTIME_ENDPOINT}/member/${employeeId}`, {
    method: "GET",
  });
};

// The sessions charged to the projects the signed-in team leader leads -
// GET /api/OvertimeSession/my-team, Manager role only. Until that action is
// deployed the route answers 404, and the caller treats that as "not there
// yet" rather than as a failure.
export const getMyTeamOvertimeSessions = () => {
  return apiRequest(`${OVERTIME_ENDPOINT}/my-team`, {
    method: "GET",
  });
};

// Approve or reject a session. Both are Manager-only in
// OvertimeSessionController.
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
