import apiRequest from "./api";

const OVERTIME_ENDPOINT = "/OvertimeSession";

export const getMyOvertimeSessions = async () => {
  return apiRequest(`${OVERTIME_ENDPOINT}/my-sessions`, {
    method: "GET",
  });
};

export const getMyOvertimeSummary = async () => {
  return apiRequest(`${OVERTIME_ENDPOINT}/my-sessions/summary`, {
    method: "GET",
  });
};

export const createOvertimeSession = async (data) => {
  return apiRequest(OVERTIME_ENDPOINT, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const getOvertimeSessionById = (id) => {
  return apiRequest(`${OVERTIME_ENDPOINT}/${id}`, {
    method: "GET",
  });
};

// Cancels a request that has not been approved yet. Employee only, and the
// backend only accepts it while the session is still Pending:
// DELETE /api/OvertimeSession/{id}/cancel.
export const cancelOvertimeSession = (id) => {
  return apiRequest(`${OVERTIME_ENDPOINT}/${id}/cancel`, {
    method: "DELETE",
  });
};

export const stopOvertimeSession = (id) => {
  return apiRequest(`${OVERTIME_ENDPOINT}/${id}/stop`, {
    method: "PUT",
  });
};

export const getAllOvertimeSessions = () => {
  return apiRequest(OVERTIME_ENDPOINT, {
    method: "GET",
  });
};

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
