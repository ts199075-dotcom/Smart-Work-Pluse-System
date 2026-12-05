import apiRequest from "./api";

// Endpoints an HR user can call today. The HR controller only exposes
// notifications, attendance records and cards (read only). Cards can be
// cancelled through the Card controller, and overtime sessions can be
// approved or rejected by id.
const HR_ENDPOINT = "/HR";

const buildQueryString = (params) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    const normalizedValue = String(value).trim();

    if (!normalizedValue) return;

    searchParams.set(key, normalizedValue);
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
};

// Responses are { message, data }. A 404 with "No ... found." means an empty
// list, not a failure.
const unwrap = (response) => {
  if (response === null || response === undefined) return null;

  if (Array.isArray(response)) return response;

  if (typeof response === "object" && "data" in response) {
    return response.data;
  }

  return response;
};

const isEmptyAnswer = (message) => /^No .+ found\.$/i.test(message || "");

const requestHr = async (path, options) => {
  try {
    return unwrap(await apiRequest(`${HR_ENDPOINT}${path}`, options));
  } catch (error) {
    if (isEmptyAnswer(error?.message)) return [];

    throw error;
  }
};

const hrService = {
  // { id, username, date, checkInTime, checkOutTime, status, isLeaveDay,
  //   isDeleted, cards: [] }
  getAttendanceRecords: ({ username, date, isLeaveDay } = {}) =>
    requestHr(
      `/ShowAllAttendanceRecords${buildQueryString({
        username,
        date,
        isLeaveDay,
      })}`,
      { method: "GET" }
    ),

  // { id, userName, color, source, status, issuedAt }
  getCards: ({ username, color, status, date } = {}) =>
    requestHr(
      `/ShowAllCards${buildQueryString({ username, color, status, date })}`,
      { method: "GET" }
    ),

  getAttendanceRecordById: (id) =>
    requestHr(`/ShowAttendanceRecordById/${id}`, { method: "GET" }),

  getCardById: (id) => requestHr(`/ShowCardById/${id}`, { method: "GET" }),

  cancelCard: (cardId) =>
    apiRequest(`/Card/cancel/${cardId}`, { method: "PUT" }),

  // Needs a session id, which no HR endpoint can list yet.
  approveOvertimeSession: (sessionId) =>
    apiRequest(`/OvertimeSession/${sessionId}/approve`, { method: "PUT" }),

  rejectOvertimeSession: (sessionId) =>
    apiRequest(`/OvertimeSession/${sessionId}/reject`, { method: "PUT" }),
};

export default hrService;
