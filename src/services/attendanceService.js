import apiRequest from "./api";

const ATTENDANCE_ENDPOINT = "/AttendanceRecordAndCard";

export const getMyAttendance = async () => {
  return apiRequest(
    `${ATTENDANCE_ENDPOINT}/GetAllAttendanceRecords`,
    {
      method: "GET",
    }
  );
};

// One of the caller's own records. The backend scopes this to the signed-in
// user, so it can only return your own row.
export const getAttendanceRecordById = async (id) => {
  return apiRequest(`${ATTENDANCE_ENDPOINT}/GetAttendanceRecordById/${id}`, {
    method: "GET",
  });
};

export const checkIn = async () => {
  return apiRequest(
    `${ATTENDANCE_ENDPOINT}/Checkin`,
    {
      method: "POST",
    }
  );
};

export const checkOut = async () => {
  return apiRequest(
    `${ATTENDANCE_ENDPOINT}/CheckOut`,
    {
      method: "POST",
    }
  );
};