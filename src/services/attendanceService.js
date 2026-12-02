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