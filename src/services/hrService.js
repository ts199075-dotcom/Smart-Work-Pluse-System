import apiRequest from "./api";
import {
  buildQueryString,
  isEmptyListAnswer,
  unwrapPayload,
} from "./apiHelpers";

// Endpoints an HR user can call today: the HR controller's attendance records
// and cards, read only.
const HR_ENDPOINT = "/HR";

// Responses are { message, data }. A 404 with "No ... found." means an empty
// list, not a failure.
const requestHr = async (path, options) => {
  try {
    return unwrapPayload(await apiRequest(`${HR_ENDPOINT}${path}`, options));
  } catch (error) {
    if (isEmptyListAnswer(error?.message)) return [];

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
};

export default hrService;
