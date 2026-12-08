// Shared attendance helpers used by every screen that reads
// AttendanceRecordAndCard/GetAllAttendanceRecords. Keeping the shape and the
// date handling in one place means the member, the team leader, HR, Finance
// and Admin all read the same record the same way.

export const ATTENDANCE_STATUS = {
  1: "Present",
  2: "Absent",
  3: "Late",
  4: "Very Late",
  5: "On Leave",
  6: "Unpaid Absence",
};

// The backend declares StatusRecord on AttendanceRecordResponse but never
// assigns it, so the field arrives as 0 on every row. 0 is not a status, and
// the screen says so instead of inventing one.
export const STATUS_NOT_REPORTED = "Not reported";

export const getValue = (object, ...keys) => {
  for (const key of keys) {
    if (object?.[key] !== undefined && object?.[key] !== null) {
      return object[key];
    }
  }

  return null;
};

// The endpoint answers { success, message, data }. A bare array is accepted too,
// so a change in the envelope does not break every attendance screen. Anything
// else is null, which the caller reports as a failure.
export const toAttendanceList = (response) => {
  const list = Array.isArray(response)
    ? response
    : getValue(response, "data", "Data");

  return Array.isArray(list) ? list : null;
};

export const parseRecordDate = (dateValue) => {
  if (!dateValue) return null;

  const datePart = String(dateValue).split("T")[0];
  const [year, month, day] = datePart.split("-").map(Number);

  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
};

export const toDayKey = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
};

export const formatTime = (dateValue) => {
  if (!dateValue) return "--";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "--";

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const getWorkingMinutes = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;

  const start = new Date(checkIn);
  const end = new Date(checkOut);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    return 0;
  }

  return Math.floor((end - start) / 60000);
};

export const formatHours = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}m`;
};

export const getStatusLabel = (rawStatus) => {
  if (typeof rawStatus === "string" && rawStatus.trim()) {
    return rawStatus;
  }

  const numericStatus = Number(rawStatus);

  if (ATTENDANCE_STATUS[numericStatus]) {
    return ATTENDANCE_STATUS[numericStatus];
  }

  return STATUS_NOT_REPORTED;
};

export const normalizeAttendanceRecord = (record) => {
  const checkInTime = getValue(record, "checkInTime", "CheckInTime");
  const checkOutTime = getValue(record, "checkOutTime", "CheckOutTime");

  const rawStatus = getValue(record, "statusRecord", "StatusRecord");

  return {
    id: getValue(record, "id", "Id"),
    date: getValue(record, "date", "Date"),
    checkInTime,
    checkOutTime,
    status: getStatusLabel(rawStatus),
    isLeaveDay: getValue(record, "isLeaveDay", "IsLeaveDay") ?? false,
    cards: getValue(record, "cards", "Cards") || [],
    workingMinutes: getWorkingMinutes(checkInTime, checkOutTime),
  };
};

// A day can hold more than one record: a check-in row and a separate
// check-out row. Merge today's rows into one so the panel shows both times.
export const findTodayRecord = (records) => {
  if (!Array.isArray(records)) return null;

  const todayKey = toDayKey(new Date());

  const todayRecords = records.filter(
    (record) => toDayKey(parseRecordDate(record.date)) === todayKey
  );

  if (todayRecords.length === 0) return null;

  const latest = (values) => {
    const present = values.filter(Boolean).sort();

    return present.length > 0 ? present[present.length - 1] : null;
  };

  const checkInTime = latest(todayRecords.map((record) => record.checkInTime));
  const checkOutTime = latest(
    todayRecords.map((record) => record.checkOutTime)
  );

  const primary = todayRecords.find((record) => record.checkInTime) ||
    todayRecords[0];

  return {
    ...primary,
    checkInTime,
    checkOutTime,
    workingMinutes: getWorkingMinutes(checkInTime, checkOutTime),
  };
};
