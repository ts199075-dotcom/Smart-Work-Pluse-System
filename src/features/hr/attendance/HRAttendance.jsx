import AdminAttendance from "../../admin/attendance/AdminAttendance";
import hrService from "../../../services/hrService";

// Same screen as the Admin attendance page, read only and fed by the HR
// endpoint.
export default function HRAttendance() {
  return (
    <AdminAttendance
      title="Attendance"
      subtitle="Review employee attendance records and statuses."
      notice="Records come from the backend. HR can record their own check-in and check-out and can view every employee record, but cannot delete records."
      fetchRecords={hrService.getAttendanceRecords}
      fetchRecordById={hrService.getAttendanceRecordById}
      allowDelete={false}
    />
  );
}
